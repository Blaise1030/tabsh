#!/usr/bin/env python3
"""A stateful fake `gh` for the factory's end-to-end specs (TABSH_GH).

State is one JSON file, FAKE_GH_STATE, changed under a lock so the loop, the
daemon and a spec can use it at once. It answers what the factory asks of
GitHub, as `gh` would, and records every call in `log`:

  auth status [--hostname H]            ok for github.com
  label list|create                     the repo's labels
  issue list|edit|comment|view          issues, their labels and comments
  api repos/R/issues/N/events           labeled/unlabeled events, with actors
  api repos/R/issues/N/comments         comments (id, body, user, html_url, updated_at)
  issue close N                         closes the issue
  issue create -R R --title=T --body=B --label L   a new open issue, labelled by
                                        the login; prints its URL
  api repos/R/issues/N/sub_issues       the issue's sub-issues, with title, labels, state
  api repos/R/collaborators/L/permission   admin | write | read
  pr view [--json F] [--jq .X] -- URL   a PR (or by branch name)
  pr list                               PRs
  pr create --head B ...                prints a new PR's URL
  api repos/R/git/ref/heads/B           a branch's tip, or `HTTP 404` on stderr
  api repos/R/git/commits/SHA           a commit (its tree and parents)
  api -X POST repos/R/git/blobs|trees|commits --input -
                                        stores the JSON read on stdin, prints a new SHA
  api -X POST repos/R/git/refs --input -     creates a ref (refused if it exists)
  api -X PATCH repos/R/git/refs/heads/B --input -
                                        moves it: refused if `force` is set or the new
                                        commit's parent is not the tip
  The Git Data objects are kept in `git` (a blob as its decoded size only).

A spec drives the fake through `fake-gh.py __admin__ <op> ...` (same lock):
  add-issue N [title]          label N LABEL [ACTOR]      unlabel N LABEL [ACTOR]
  add-sub-issue PARENT N TITLE BODY   (a slice: BODY, then the slice marker)
  set-pr URL KEY=VALUE...      dump                       calls
  set-permission LOGIN LEVEL   fail-next N                (the next N calls fail)
  hang-next N                  (the next N calls hang for a minute, then fail)
  fail-create N                (the next N `issue create` calls fail; other calls run)
  fail-api N                   (the next N `api` POST or PATCH calls fail; reads run)
  slow-api SECS                (the next Git Data call waits SECS seconds first)
"""
import base64
import hashlib
import fcntl
import json
import os
import subprocess
import sys
import time

STATE = os.environ["FAKE_GH_STATE"]
REPO = os.environ.get("FAKE_GH_REPO", "acme/app")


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


# `gh api` flags that take a value: the path is the first argument that is neither a flag nor one of these values.
VALUE_FLAGS = {"-X", "--method", "--input", "--jq", "-q", "-H", "--header", "-f", "-F", "--field",
               "--raw-field", "--hostname", "-t", "--template", "--cache"}


def api_path(args):
    skip = False
    for a in args[1:]:
        if skip:
            skip = False
        elif a in VALUE_FLAGS:
            skip = True
        elif not a.startswith("-"):
            return a
    return ""


def new_sha(st, obj):
    st["next_sha"] = st.get("next_sha", 0) + 1
    return hashlib.sha1((json.dumps(obj, sort_keys=True) + str(st["next_sha"])).encode()).hexdigest()


def api_error(message, status):
    """A failed `gh api` call as `gh` makes it: GitHub's JSON error on stdout, its line on stderr."""
    print(json.dumps({"message": message, "documentation_url": "https://docs.github.com/rest", "status": str(status)}))
    print(f"gh: {message} (HTTP {status})", file=sys.stderr)
    return 1


def git_data(st, args, path, rest):
    """The Git Data API, as the daemon's New request uses it."""
    g = st.setdefault("git", {"blobs": {}, "trees": {}, "commits": {}, "refs": {}})
    method = (flag_values(args, "-X") or ["GET"])[0]
    body = json.loads(sys.stdin.read()) if flag_values(args, "--input") == ["-"] else None
    if st.get("slow_api"):
        time.sleep(st.pop("slow_api"))
    if method in ("POST", "PATCH") and st.get("fail_api", 0) > 0:
        st["fail_api"] -= 1
        return api_error("simulated api failure", 502)
    kind = rest[1:]
    if method == "GET" and kind[:2] == ["ref", "heads"]:
        name = "refs/heads/" + "/".join(kind[2:])
        if name not in g["refs"]:
            return api_error("Not Found", 404)
        print(json.dumps({"ref": name, "object": {"sha": g["refs"][name], "type": "commit"}}))
        return 0
    if method == "GET" and kind[:1] == ["commits"] and len(kind) == 2:
        c = g["commits"].get(kind[1])
        if c is None:
            return api_error("Not Found", 404)
        print(json.dumps({"sha": kind[1], "message": c["message"], "tree": {"sha": c["tree"]},
                          "parents": [{"sha": p} for p in c["parents"]]}))
        return 0
    if method == "POST" and kind == ["blobs"]:
        sha = new_sha(st, body)
        g["blobs"][sha] = {"size": len(base64.b64decode(body["content"], validate=True))}
        print(json.dumps({"sha": sha}))
        return 0
    if method == "POST" and kind == ["trees"]:
        sha = new_sha(st, body)
        g["trees"][sha] = {"base_tree": body.get("base_tree"), "tree": body["tree"]}
        print(json.dumps({"sha": sha}))
        return 0
    if method == "POST" and kind == ["commits"]:
        sha = new_sha(st, body)
        g["commits"][sha] = {"message": body["message"], "tree": body["tree"], "parents": body["parents"]}
        print(json.dumps({"sha": sha}))
        return 0
    if method == "POST" and kind == ["refs"]:
        if body["ref"] in g["refs"]:
            return api_error("Reference already exists", 422)
        g["refs"][body["ref"]] = body["sha"]
        print(json.dumps({"ref": body["ref"], "object": {"sha": body["sha"]}}))
        return 0
    if method == "PATCH" and kind[:2] == ["refs", "heads"]:
        name = "refs/heads/" + "/".join(kind[2:])
        tip = g["refs"].get(name)
        new = g["commits"].get(body["sha"], {})
        if tip is None or body.get("force") or new.get("parents") != [tip]:
            return api_error("Update is not a fast forward", 422)
        g["refs"][name] = body["sha"]
        print(json.dumps({"ref": name, "object": {"sha": body["sha"]}}))
        return 0
    print("gh: no such git route " + method + " " + path, file=sys.stderr)
    return 1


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
    op, rest = args[0], args[1:]
    if op == "add-issue":
        new_issue(st, int(rest[0]), rest[1] if len(rest) > 1 else "A feature")
    elif op == "label":
        issue = st["issues"][rest[0]]
        if rest[1] not in issue["labels"]:
            issue["labels"].append(rest[1])
        label_event(st, issue, "labeled", rest[1], rest[2] if len(rest) > 2 else None)
    elif op == "unlabel":
        issue = st["issues"][rest[0]]
        issue["labels"] = [l for l in issue["labels"] if l != rest[1]]
        label_event(st, issue, "unlabeled", rest[1], rest[2] if len(rest) > 2 else None)
    elif op == "add-sub-issue":
        parent, n, title, body = rest[0], int(rest[1]), rest[2], rest[3]
        slice_issue = new_issue(st, n, title)
        slice_issue["body"] = body + "\n<!-- tabsh-factory:slice -->"
        st["issues"][parent]["sub_issues"].append(n)
    elif op == "set-pr":
        pr = st["prs"][rest[0]]
        for kv in rest[1:]:
            k, v = kv.split("=", 1)
            pr[k] = [f for f in v.split(",") if f] if k == "files" else v
    elif op == "set-permission":
        st["collaborators"][rest[0]] = rest[1]
    elif op == "fail-next":
        st["fail_next"] = int(rest[0])
    elif op == "fail-create":
        st["fail_create"] = int(rest[0])
    elif op == "fail-api":
        st["fail_api"] = int(rest[0])
    elif op == "slow-api":
        st["slow_api"] = float(rest[0])
    elif op == "hang-next":
        st["hang_next"] = int(rest[0])
    elif op == "dump":
        print(json.dumps({k: v for k, v in st.items() if k != "log"}))
    elif op == "calls":
        print(json.dumps(st["log"]))
    else:
        sys.exit("unknown admin op " + op)
    return True


def main():
    args = sys.argv[1:]
    hang = False
    with open(STATE, "a+") as f:
        fcntl.flock(f, fcntl.LOCK_EX)
        st = load(f)
        if args and args[0] == "__admin__":
            admin(st, args[1:])
            save(f, st)
            return 0
        st["log"].append(args)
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
            return code
    # Hung outside the lock, so the spec and the daemon can still use the state.
    if hang:
        time.sleep(60)
        print("gh: simulated hang", file=sys.stderr)
        return 1


def run(st, args):
    cmd = args[:2]
    last = args[-1] if args else ""
    if cmd == ["auth", "status"]:
        host = (flag_values(args, "--hostname") or ["github.com"])[0]
        if host == "github.com":
            return 0
        print("not logged in to " + host, file=sys.stderr)
        return 1
    if cmd == ["label", "list"]:
        print(json.dumps([{"name": n} for n in st["labels"]]))
        return 0
    if cmd == ["label", "create"]:
        if args[2] in st["labels"]:
            print("label already exists", file=sys.stderr)
            return 1
        st["labels"].append(args[2])
        print(args[2])
        return 0
    if cmd == ["issue", "list"]:
        state = (flag_values(args, "--state") or ["open"])[0]
        rows = [i for i in st["issues"].values() if state == "all" or i["state"] == state]
        print(json.dumps([{"number": i["number"], "title": i["title"], "state": i["state"].upper(),
                           "labels": [{"name": l} for l in i["labels"]]} for i in rows]))
        return 0
    if cmd == ["issue", "edit"]:
        issue = st["issues"].get(args[2])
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
        if st.get("fail_create", 0) > 0:
            st["fail_create"] -= 1
            print("HTTP 403: Resource not accessible by integration", file=sys.stderr)
            return 1
        # Only the `--flag=value` spelling the daemon uses: a value is never a flag of its own.
        joined = lambda flag: [a[len(flag) + 1:] for a in args if a.startswith(flag + "=")]
        title, body = joined("--title"), joined("--body")
        if not title or not body:
            print("gh: --title and --body are required when not running interactively", file=sys.stderr)
            return 1
        labels = flag_values(args, "--label")
        missing = [l for l in labels if l not in st["labels"]]
        if missing:
            print("could not add label: '%s' not found" % missing[0], file=sys.stderr)
            return 1
        n = max([int(k) for k in st["issues"]] + [st.get("next_issue", 100) - 1]) + 1
        st["next_issue"] = n + 1
        issue = new_issue(st, n, title[0])
        issue["body"] = body[0]
        for l in labels:
            issue["labels"].append(l)
            label_event(st, issue, "labeled", l, None)
        repo = (flag_values(args, "-R") or [REPO])[0]
        print(f"https://github.com/{repo}/issues/{n}")
        return 0
    if cmd == ["issue", "close"]:
        issue = st["issues"].get(args[2])
        if not issue:
            print("issue not found", file=sys.stderr)
            return 1
        issue["state"] = "closed"
        return 0
    if cmd == ["issue", "comment"]:
        issue = st["issues"][args[2]]
        cid = st["next_comment"]
        issue["comments"].append({"id": cid, "body": flag_values(args, "--body")[0],
                                  "user": {"login": st["login"]},
                                  "html_url": f"https://github.com/{REPO}/issues/{args[2]}#issuecomment-{cid}",
                                  "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())})
        st["next_comment"] += 1
        return 0
    if cmd == ["issue", "view"]:
        issue = st["issues"].get(args[2])
        if not issue:
            return 1
        out({"number": issue["number"], "state": issue["state"].upper(), "title": issue["title"],
             "labels": [{"name": l} for l in issue["labels"]],
             "closedByPullRequestsReferences": issue["closedBy"]}, args)
        return 0
    if cmd[0] == "api":
        path = api_path(args)
        parts = path.split("/")  # repos R_OWNER R_NAME ...
        rest = parts[3:] if parts[0] == "repos" else []
        if rest[:1] == ["git"]:
            return git_data(st, args, path, rest)
        paged = has(args, "--slurp")
        wrap = (lambda v: [v]) if paged else (lambda v: v)
        if path == "user":
            out({"login": st["login"]}, args)
            return 0
        if rest[0] == "issues" and rest[2:] == ["events"]:
            print(json.dumps(wrap(st["issues"][rest[1]]["events"])))
            return 0
        if rest[0] == "issues" and rest[2:] == ["comments"]:
            print(json.dumps(wrap(st["issues"][rest[1]]["comments"])))
            return 0
        if rest[0] == "issues" and rest[2:] == ["sub_issues"]:
            subs = [st["issues"][str(n)] for n in st["issues"][rest[1]]["sub_issues"]]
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
    if cmd == ["pr", "view"]:
        pr_url = None
        if "--" in args:
            target = args[args.index("--") + 1]
        else:
            target = last
        for url, pr in st["prs"].items():
            if target in (url, url + "/", pr["headRefName"]):
                pr_url = url
        if pr_url is None:
            print("GraphQL: Could not resolve to a PullRequest", file=sys.stderr)
            return 1
        out(pr_object(pr_url, st["prs"][pr_url]), args)
        return 0
    if cmd == ["pr", "list"]:
        print(json.dumps([pr_object(u, p) for u, p in st["prs"].items()]))
        return 0
    if cmd == ["pr", "create"]:
        head = flag_values(args, "--head")[0]
        base = (flag_values(args, "--base") or ["main"])[0]
        number = st["next_pr"]
        st["next_pr"] += 1
        url = f"https://github.com/{REPO}/pull/{number}"
        sha = subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
        files = subprocess.run(["git", "diff", "--name-only", f"origin/{base}...HEAD"],
                               capture_output=True, text=True).stdout.split()
        st["prs"][url] = {"number": number, "state": "OPEN", "title": (flag_values(args, "--title") or [""])[0],
                          "headRefName": head, "baseRefName": base, "headRefOid": sha, "files": files}
        print(url)
        return 0
    print("gh: unsupported: " + " ".join(args), file=sys.stderr)
    return 1


sys.exit(main())
