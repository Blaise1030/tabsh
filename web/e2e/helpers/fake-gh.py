#!/usr/bin/env python3
"""A stateful fake `gh` for the factory's end-to-end specs (TABSH_GH).

State is one JSON file, FAKE_GH_STATE, changed under a lock so the loop, the
daemon and a spec can use it at once. It answers what the factory asks of
GitHub, as `gh` would, and records every call in `log`:

  auth status [--hostname H]            ok for github.com
  label list|create|delete              the repo's labels (create keeps --color and --description)
  api -X DELETE repos/R/labels/NAME     deletes the label too
  issue list|edit|comment|view          issues, their labels and comments
  api repos/R/issues/N/events           labeled/unlabeled events, with actors
  api repos/R/issues/N/comments         comments (id, body, user, html_url, updated_at)
  issue close N                         closes the issue
  issue create -R R --title=T --body=B --label L   a new open issue, labelled by
                                        the login; prints its URL
  issue create … --body-file=F --attach=P …   as gh 2.99.0+: F and each P are read
                                        from the working folder; each `(P)` in the body
                                        becomes `(https://github.com/user-attachments/assets/<uuid>)`,
                                        an unreferenced P is appended as an image line; the
                                        argv, working folder and each file's size and sha256
                                        are kept in `creates`
  api repos/R/issues/N/sub_issues       the issue's sub-issues, with title, labels, state
  api repos/R/collaborators/L/permission   admin | write | read
  pr view [--json F] [--jq .X] -- URL   a PR (or by branch name)
  pr list                               PRs
  pr create --head B ...                prints a new PR's URL
  api user/repos?…&per_page=P&page=N   page N of the account's repos (set-user-repos)
  repo clone OWNER/NAME DIR             a `git clone` of FAKE_GH_REMOTES/OWNER/NAME.git

One world (labels, issues, PRs) per repo. With FAKE_GH_REPO set, every call is
that one repo's, as the specs that run one loop per state file expect. Without
it (a daemon whose supervised loops share one environment), a call's repo is its
`-R`, its `repos/OWNER/NAME/...` path, its PR URL, its clone argument, or else
the cwd's `origin`; `__admin__ --repo OWNER/NAME <op>` picks the world an op changes.

A spec drives the fake through `fake-gh.py __admin__ <op> ...` (same lock):
  add-issue N [title]          label N LABEL [ACTOR]      unlabel N LABEL [ACTOR]
  add-sub-issue PARENT N TITLE BODY   (a slice: BODY, then the slice marker)
  set-pr URL KEY=VALUE...      dump                       calls
  set-permission LOGIN LEVEL   fail-next N                (the next N calls fail)
  hang-next N                  (the next N calls hang for a minute, then fail)
  fail-create N                (the next N `issue create` calls fail; other calls run)
  partial-attach N             (the next N `issue create` calls with `--attach` file the
                               issue and print its URL, then fail as a partial upload does)
  old-gh N                     (the next N `issue create` calls with `--attach` fail as a
                               gh before 2.99.0 does: `unknown flag: --attach`, no URL)
  slow-create SECS             (the next `issue create` waits SECS after filing, outside the lock)
  set-user-repos JSON          (what `api user/repos` lists: [{full_name, private, permissions}])
  set-labels NAME...           (the repo's labels)
  fail-clone N                 (the repo's next N clones fail)
  fail-label-create K          (the repo's K-th next `label create` fails; the ones before it run)
  slow-label-create SECS       (the repo's `label create` calls wait SECS first)
  sign-out | sign-in           (signed out, every call fails as a signed-out `gh` does)
  slow-clone SECS              (the repo's clones wait SECS first)
  hang-clone SECS              (the repo's next clone makes its folder with a `partial`
                               file, hangs SECS, then clones; killing it leaves the folder)
"""
import fcntl
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
import uuid

STATE = os.environ["FAKE_GH_STATE"]
# Set: one repo's world, at the top of the state (the specs that run one loop per state file).
PINNED = os.environ.get("FAKE_GH_REPO")
REPO = PINNED or "acme/app"


# What `gh` says when no account is signed in (it exits 4).
SIGNED_OUT = "To get started with GitHub CLI, please run:  gh auth login\nAlternatively, populate the GH_TOKEN environment variable with a GitHub API authentication token."


def fresh_world():
    return {"labels": ["bug"], "issues": {}, "prs": {}, "next_pr": 1, "next_comment": 1}


def load(f):
    f.seek(0)
    text = f.read()
    if text.strip():
        return json.loads(text)
    return {
        "login": "owner",
        "collaborators": {"owner": "admin", "reader": "read"},
        "labels": ["bug"],
        "issues": {},
        "prs": {},
        "next_pr": 1,
        "next_comment": 1,
        "fail_next": 0,
        "hang_next": 0,
        "log": [],
    }


def save(f, st):
    f.seek(0)
    f.truncate()
    json.dump(st, f, indent=1)
    f.flush()


def world(st, repo):
    """The repo's labels, issues and PRs: the state itself when pinned, else its own entry."""
    if PINNED:
        return st
    return st.setdefault("repos", {}).setdefault(repo, fresh_world())


def origin_repo():
    """`owner/name` of the cwd's `origin`: its last two path segments, without `.git`."""
    url = subprocess.run(["git", "remote", "get-url", "origin"], capture_output=True, text=True).stdout.strip()
    parts = re.split(r"[/:]", url.rstrip("/").removesuffix(".git"))
    return "/".join(parts[-2:]) if len(parts) >= 2 and all(parts[-2:]) else None


def repo_of(args):
    """The repo a call is about (see the module's note)."""
    if PINNED:
        return PINNED
    if flag_values(args, "-R"):
        return flag_values(args, "-R")[0]
    api_path = next((a for a in args[1:] if not a.startswith("-")), "") if args[:1] == ["api"] else ""
    if api_path.startswith("repos/"):
        return "/".join(api_path.split("/")[1:3])
    if args[:2] == ["repo", "clone"]:
        return args[2]
    for a in args:
        m = re.match(r"https://github\.com/([^/]+/[^/]+)/pull/", a)
        if m:
            return m.group(1)
    return origin_repo() or REPO


def label_event(st, issue, kind, label, actor):
    issue["events"].append({"event": kind, "label": {"name": label}, "actor": {"login": actor or st["login"]}})


def new_issue(st, n, title="A feature"):
    st["issues"][str(n)] = {
        "number": n, "title": title, "state": "open", "labels": [], "comments": [],
        "events": [], "sub_issues": [], "closedBy": [], "body": "SECRET-BODY",
    }
    return st["issues"][str(n)]


def flag_values(args, flag):
    return [args[i + 1] for i, a in enumerate(args) if a == flag and i + 1 < len(args)]


def has(args, flag):
    return flag in args


def out(value, args):
    """`--jq .field` prints that field raw; otherwise the JSON."""
    jq = flag_values(args, "--jq")
    if jq and jq[0] == ".files[].path" and isinstance(value, dict):
        print("\n".join(f["path"] for f in value.get("files", [])))
    elif jq and jq[0] == ".closedByPullRequestsReferences[].url" and isinstance(value, dict):
        print("\n".join(p["url"] for p in value.get("closedByPullRequestsReferences", [])))
    elif jq and jq[0].startswith(".") and isinstance(value, dict):
        v = value.get(jq[0][1:])
        print(v if isinstance(v, str) else json.dumps(v))
    else:
        print(json.dumps(value))


def pr_object(url, pr):
    return {
        "url": url, "number": pr["number"], "state": pr["state"], "title": pr["title"],
        "headRefName": pr["headRefName"], "baseRefName": pr["baseRefName"],
        "headRefOid": pr["headRefOid"], "files": [{"path": p} for p in pr.get("files", [])],
    }


def admin(st, args):
    repo = REPO
    if args[:1] == ["--repo"]:
        repo, args = args[1], args[2:]
    w = world(st, repo)
    op, rest = args[0], args[1:]
    if op == "add-issue":
        new_issue(w, int(rest[0]), rest[1] if len(rest) > 1 else "A feature")
    elif op == "label":
        issue = w["issues"][rest[0]]
        if rest[1] not in issue["labels"]:
            issue["labels"].append(rest[1])
        label_event(st, issue, "labeled", rest[1], rest[2] if len(rest) > 2 else None)
    elif op == "unlabel":
        issue = w["issues"][rest[0]]
        issue["labels"] = [l for l in issue["labels"] if l != rest[1]]
        label_event(st, issue, "unlabeled", rest[1], rest[2] if len(rest) > 2 else None)
    elif op == "add-sub-issue":
        parent, n, title, body = rest[0], int(rest[1]), rest[2], rest[3]
        slice_issue = new_issue(w, n, title)
        slice_issue["body"] = body + "\n<!-- tabsh-factory:slice -->"
        w["issues"][parent]["sub_issues"].append(n)
    elif op == "set-pr":
        pr = w["prs"][rest[0]]
        for kv in rest[1:]:
            k, v = kv.split("=", 1)
            pr[k] = [f for f in v.split(",") if f] if k == "files" else v
    elif op == "set-permission":
        st["collaborators"][rest[0]] = rest[1]
    elif op == "fail-next":
        st["fail_next"] = int(rest[0])
    elif op == "fail-create":
        w["fail_create"] = int(rest[0])
    elif op == "partial-attach":
        w["partial_attach"] = int(rest[0])
    elif op == "old-gh":
        w["old_gh"] = int(rest[0])
    elif op == "slow-create":
        w["create_delay"] = float(rest[0])
    elif op == "hang-next":
        st["hang_next"] = int(rest[0])
    elif op == "set-user-repos":
        st["user_repos"] = json.loads(rest[0])
    elif op == "set-labels":
        w["labels"] = list(rest)
    elif op == "fail-clone":
        w["fail_clone"] = int(rest[0])
    elif op == "fail-label-create":
        w["fail_label_create"] = int(rest[0])
    elif op == "slow-label-create":
        w["label_create_delay"] = float(rest[0])
    elif op == "sign-out":
        st["signed_out"] = True
    elif op == "sign-in":
        st["signed_out"] = False
    elif op == "slow-clone":
        w["clone_delay"] = float(rest[0])
    elif op == "hang-clone":
        w["clone_hang"] = float(rest[0])
    elif op == "dump":
        shown = {k: v for k, v in st.items() if k not in ("log", "repos")}
        print(json.dumps(shown if PINNED else {**shown, **w}))
    elif op == "calls":
        print(json.dumps(st["log"]))
    else:
        sys.exit("unknown admin op " + op)
    return True


def main():
    args = sys.argv[1:]
    hang = False
    code = None
    with open(STATE, "a+") as f:
        fcntl.flock(f, fcntl.LOCK_EX)
        st = load(f)
        if args and args[0] == "__admin__":
            admin(st, args[1:])
            save(f, st)
            return 0
        st["log"].append(args)
        if st.get("signed_out"):
            save(f, st)
            print(SIGNED_OUT, file=sys.stderr)
            return 4
        if st.get("hang_next", 0) > 0:
            st["hang_next"] -= 1
            hang = True
            save(f, st)
        elif st["fail_next"] > 0:
            st["fail_next"] -= 1
            save(f, st)
            print("gh: simulated failure", file=sys.stderr)
            return 1
        else:
            code = run(st, args)
            save(f, st)
            if not isinstance(code, tuple):
                return code
    if isinstance(code, tuple) and code[0] == "sleep":
        # A slow call waits outside the lock, so it holds up no other call.
        time.sleep(code[1])
        return code[2]
    if isinstance(code, tuple):
        # A clone runs outside the lock, so a slow one holds up no other call.
        _, delay, src, dest, hang = code
        if hang:
            # As a real clone part way through: its folder holds something, then it stalls.
            os.makedirs(dest, exist_ok=True)
            open(os.path.join(dest, "partial"), "w").close()
            time.sleep(hang)
            shutil.rmtree(dest, ignore_errors=True)
        time.sleep(delay)
        done = subprocess.run(["git", "clone", "-q", src, dest], capture_output=True, text=True)
        sys.stderr.write(done.stderr)
        return done.returncode
    # Hung outside the lock, so the spec and the daemon can still use the state.
    if hang:
        time.sleep(60)
        print("gh: simulated hang", file=sys.stderr)
        return 1


def run(st, args):
    repo = repo_of(args)
    w = world(st, repo)
    cmd = args[:2]
    last = args[-1] if args else ""
    if cmd == ["auth", "status"]:
        host = (flag_values(args, "--hostname") or ["github.com"])[0]
        if host == "github.com":
            return 0
        print("not logged in to " + host, file=sys.stderr)
        return 1
    if cmd == ["label", "list"]:
        print(json.dumps([{"name": n} for n in w["labels"]]))
        return 0
    if cmd == ["label", "create"]:
        if w.get("fail_label_create", 0) > 0:
            w["fail_label_create"] -= 1
            if w["fail_label_create"] == 0:
                print("HTTP 422: Validation Failed (https://api.github.com/repos/%s/labels)" % repo, file=sys.stderr)
                return 1
        if args[2] in w["labels"]:
            print("label already exists", file=sys.stderr)
            return 1
        w["labels"].append(args[2])
        meta = {"color": (flag_values(args, "--color") or [""])[0],
                "description": (flag_values(args, "--description") or [""])[0]}
        w.setdefault("label_meta", {})[args[2]] = meta
        print(args[2])
        return ("sleep", w["label_create_delay"], 0) if w.get("label_create_delay") else 0
    if cmd == ["label", "delete"]:
        w["labels"] = [l for l in w["labels"] if l != args[2]]
        return 0
    if cmd == ["issue", "list"]:
        state = (flag_values(args, "--state") or ["open"])[0]
        rows = [i for i in w["issues"].values() if state == "all" or i["state"] == state]
        print(json.dumps([{"number": i["number"], "title": i["title"], "state": i["state"].upper(),
                           "labels": [{"name": l} for l in i["labels"]]} for i in rows]))
        return 0
    if cmd == ["issue", "edit"]:
        issue = w["issues"].get(args[2])
        if not issue:
            print("issue not found", file=sys.stderr)
            return 1
        for l in flag_values(args, "--add-label"):
            if l not in issue["labels"]:
                issue["labels"].append(l)
            label_event(st, issue, "labeled", l, None)
        for l in flag_values(args, "--remove-label"):
            issue["labels"] = [x for x in issue["labels"] if x != l]
            label_event(st, issue, "unlabeled", l, None)
        return 0
    if cmd == ["issue", "create"]:
        if w.get("fail_create", 0) > 0:
            w["fail_create"] -= 1
            print("HTTP 403: Resource not accessible by integration", file=sys.stderr)
            return 1
        # Only the `--flag=value` spelling the daemon uses: a value is never a flag of its own.
        joined = lambda flag: [a[len(flag) + 1:] for a in args if a.startswith(flag + "=")]
        title, body, attach = joined("--title"), joined("--body"), joined("--attach")
        if attach and w.get("old_gh", 0) > 0:
            w["old_gh"] -= 1
            print("unknown flag: --attach\n\nUsage:  gh issue create [flags]\n", file=sys.stderr)
            return 1
        body_file = joined("--body-file")
        if body_file:
            # Relative to the working folder, as gh reads it.
            with open(body_file[0], encoding="utf-8") as bf:
                body = [bf.read()]
        files = {}
        for a in attach:
            with open(a, "rb") as af:
                data = af.read()
            files[a] = {"size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
            link = f"https://github.com/user-attachments/assets/{uuid.uuid4()}"
            if f"({a})" in body[0]:
                body[0] = body[0].replace(f"({a})", f"({link})")
            else:
                body[0] += f"\n\n![{os.path.basename(a)}]({link})"
        if attach or body_file:
            w.setdefault("creates", []).append({"argv": args, "cwd": os.getcwd(), "files": files})
        if not title or not body:
            print("gh: --title and --body are required when not running interactively", file=sys.stderr)
            return 1
        labels = flag_values(args, "--label")
        missing = [l for l in labels if l not in w["labels"]]
        if missing:
            print("could not add label: '%s' not found" % missing[0], file=sys.stderr)
            return 1
        n = max([int(k) for k in w["issues"]] + [w.get("next_issue", 100) - 1]) + 1
        w["next_issue"] = n + 1
        issue = new_issue(w, n, title[0])
        issue["body"] = body[0]
        for l in labels:
            issue["labels"].append(l)
            label_event(st, issue, "labeled", l, None)
        print(f"https://github.com/{repo}/issues/{n}")
        if attach and w.get("partial_attach", 0) > 0:
            # As `gh issue create --help` says: the issue is created with the uploads that worked,
            # its URL printed, and gh exits non-zero.
            w["partial_attach"] -= 1
            print(f"failed to upload {attach[-1]}: HTTP 502", file=sys.stderr)
            return 1
        delay = w.pop("create_delay", 0)
        return ("sleep", delay, 0) if delay else 0
    if cmd == ["issue", "close"]:
        issue = w["issues"].get(args[2])
        if not issue:
            print("issue not found", file=sys.stderr)
            return 1
        issue["state"] = "closed"
        return 0
    if cmd == ["issue", "comment"]:
        issue = w["issues"][args[2]]
        cid = w["next_comment"]
        issue["comments"].append({"id": cid, "body": flag_values(args, "--body")[0],
                                  "user": {"login": st["login"]},
                                  "html_url": f"https://github.com/{repo}/issues/{args[2]}#issuecomment-{cid}",
                                  "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())})
        w["next_comment"] += 1
        return 0
    if cmd == ["issue", "view"]:
        issue = w["issues"].get(args[2])
        if not issue:
            return 1
        out({"number": issue["number"], "state": issue["state"].upper(), "title": issue["title"],
             "labels": [{"name": l} for l in issue["labels"]],
             "closedByPullRequestsReferences": issue["closedBy"]}, args)
        return 0
    if cmd[0] == "api":
        path = next(a for a in args[1:] if not a.startswith("-"))
        parts = path.split("/")  # repos R_OWNER R_NAME ...
        rest = parts[3:] if parts[0] == "repos" else []
        paged = has(args, "--slurp")
        wrap = (lambda v: [v]) if paged else (lambda v: v)
        if path == "user":
            out({"login": st["login"]}, args)
            return 0
        if rest[:1] == ["labels"] and flag_values(args, "-X") == ["DELETE"]:
            w["labels"] = [l for l in w["labels"] if l != "/".join(rest[1:])]
            return 0
        if path.split("?")[0] == "user/repos":
            q = dict(kv.split("=", 1) for kv in path.split("?", 1)[1].split("&")) if "?" in path else {}
            page, per = int(q.get("page", "1")), int(q.get("per_page", "30"))
            print(json.dumps(wrap(st.get("user_repos", [])[(page - 1) * per:page * per])))
            return 0
        if rest[0] == "issues" and rest[2:] == ["events"]:
            print(json.dumps(wrap(w["issues"][rest[1]]["events"])))
            return 0
        if rest[0] == "issues" and rest[2:] == ["comments"]:
            print(json.dumps(wrap(w["issues"][rest[1]]["comments"])))
            return 0
        if rest[0] == "issues" and rest[2:] == ["sub_issues"]:
            subs = [w["issues"][str(n)] for n in w["issues"][rest[1]]["sub_issues"]]
            print(json.dumps(wrap([{"number": s["number"], "state": s["state"], "body": s["body"],
                                    "title": s["title"], "labels": [{"name": l} for l in s["labels"]],
                                    "user": {"login": st["login"]}} for s in subs])))
            return 0
        if rest[0] == "collaborators" and rest[2:] == ["permission"]:
            level = st["collaborators"].get(rest[1])
            if level is None:
                print("Not Found", file=sys.stderr)
                return 1
            out({"permission": level}, args)
            return 0
        print("gh: no such route " + path, file=sys.stderr)
        return 1
    if cmd == ["repo", "clone"]:
        if w.get("fail_clone", 0) > 0:
            w["fail_clone"] -= 1
            # As a real clone that fails part way: it leaves a partial folder.
            os.makedirs(args[3], exist_ok=True)
            open(os.path.join(args[3], "partial"), "w").close()
            print(f"GraphQL: Could not resolve to a Repository with the name '{repo}'. (repository)", file=sys.stderr)
            return 1
        src = os.path.join(os.environ["FAKE_GH_REMOTES"], repo + ".git")
        return ("clone", w.get("clone_delay", 0), src, args[3], w.pop("clone_hang", 0))
    if cmd == ["pr", "view"]:
        pr_url = None
        if "--" in args:
            target = args[args.index("--") + 1]
        else:
            target = last
        for url, pr in w["prs"].items():
            if target in (url, url + "/", pr["headRefName"]):
                pr_url = url
        if pr_url is None:
            print("GraphQL: Could not resolve to a PullRequest", file=sys.stderr)
            return 1
        out(pr_object(pr_url, w["prs"][pr_url]), args)
        return 0
    if cmd == ["pr", "list"]:
        print(json.dumps([pr_object(u, p) for u, p in w["prs"].items()]))
        return 0
    if cmd == ["pr", "create"]:
        head = flag_values(args, "--head")[0]
        base = (flag_values(args, "--base") or ["main"])[0]
        number = w["next_pr"]
        w["next_pr"] += 1
        url = f"https://github.com/{repo}/pull/{number}"
        sha = subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
        files = subprocess.run(["git", "diff", "--name-only", f"origin/{base}...HEAD"],
                               capture_output=True, text=True).stdout.split()
        w["prs"][url] = {"number": number, "state": "OPEN", "title": (flag_values(args, "--title") or [""])[0],
                          "headRefName": head, "baseRefName": base, "headRefOid": sha, "files": files}
        print(url)
        return 0
    print("gh: unsupported: " + " ".join(args), file=sys.stderr)
    return 1


sys.exit(main())
