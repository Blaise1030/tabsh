#!/usr/bin/env python3
"""A fake terminal agent for the factory's end-to-end specs (TABSH_FACTORY_AGENT).

The factory starts it as a card's agent: `python3 fake-factory-agent.py "$TABSH_PROMPT"`,
in the card's worktree. It reads the issue number from the prompt, commits a
spec, pushes it, opens a PR through the fake `gh`, attaches it with `tabsh pr
add` and marks the card Completed with `tabsh status completed` (no Claude hook
does that here). With FAKE_AGENT_MODE=no-pr it completes without a PR; with `blocked` it prints
the line shipit ends a run with when it cannot settle a question (BLOCKED) and
completes without a PR. FAKE_AGENT_MODE_FILE, when set, holds the mode and is
read when the agent runs, so a spec can change it between cards.

Needs: TABSH_BIN (the tabsh binary), TABSH_GH (the fake gh), git.
"""
import os
import re
import subprocess
import sys

prompt = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("TABSH_PROMPT", "")
m = re.search(r"#(\d+)", prompt)
issue = m.group(1) if m else "0"
tabsh = os.environ["TABSH_BIN"]
gh = os.environ["TABSH_GH"]


plan = "Phase: plan" in prompt
track = "Phase: track" in prompt
verify = "Phase: verify" in prompt
build = prompt.startswith("/buildit")
round_match = re.search(r"round=(\d+)", prompt)
verify_round = round_match.group(1) if round_match else "0"

# A spec reads the prompt the card was given from here (the card forgets it once the agent starts).
if os.environ.get("FAKE_AGENT_PROMPT_DIR"):
    suffix = '-plan' if plan else '-track' if track else '-build' if build else f'-verify-{verify_round}' if verify else ''
    with open(os.path.join(os.environ["FAKE_AGENT_PROMPT_DIR"], f"{issue}{suffix}.txt"), "w") as f:
        f.write(prompt)


def run(*cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True).stdout.strip()


mode = os.environ.get("FAKE_AGENT_MODE", "")
if os.environ.get("FAKE_AGENT_MODE_FILE") and os.path.exists(os.environ["FAKE_AGENT_MODE_FILE"]):
    mode = open(os.environ["FAKE_AGENT_MODE_FILE"]).read().strip()
if mode == "blocked" and not (track or build):
    print(f"BLOCKED: a question about #{issue} I cannot settle", flush=True)

# A track card writes the plan's slices as sub-issues (FAKE_AGENT_SLICES="8:First;9:Second;11:Fourth:8" is
# number:title[:blocked-by]); a build card waits for FAKE_AGENT_HOLD_DIR/<issue>.go, then opens its PR.
if track:
    for spec in os.environ.get("FAKE_AGENT_SLICES", "").split(";"):
        if not spec:
            continue
        number, title, *blocker = spec.split(":")
        body = f"Build {title}." + (f"\nBlocked by: #{blocker[0]}" if blocker else "")
        run(gh, "__admin__", "add-sub-issue", issue, number, title, body)
    run(tabsh, "status", "completed", "--note", f"fake track agent done with #{issue}")
    sys.exit(0)
# A verify card checks main and reports once (FAKE_AGENT_VERIFY_FILE holds `pass`, or `fail:<n>` to open
# regression slice #n, carrying the slice marker and `ready`, before the report). It changes no code.
if verify:
    result = "pass"
    if os.environ.get("FAKE_AGENT_VERIFY_FILE") and os.path.exists(os.environ["FAKE_AGENT_VERIFY_FILE"]):
        result = open(os.environ["FAKE_AGENT_VERIFY_FILE"]).read().strip()
    if result.startswith("fail:"):
        n = result.split(":", 1)[1]
        run(gh, "__admin__", "add-sub-issue", issue, n, f"Fix the failure of round {verify_round}", "A check failed on main.")
        run(gh, "issue", "edit", n, "--add-label", "tabsh:factory:ready")
    sha = run("git", "rev-parse", "HEAD")
    verdict = "every check passed" if result == "pass" else "a check failed"
    body = (f"<!-- tabsh-factory:verify-report {sha} round={verify_round} -->\n"
            f"Verify round {verify_round} on {sha}: {verdict}.\n\nRelease PR: ready for the human to merge.")
    run(gh, "issue", "comment", issue, "--body", body)
    run(tabsh, "status", "completed", "--note", f"fake verify agent done with #{issue}")
    sys.exit(0)
if build:
    import time

    # FAKE_AGENT_SUBTASK: hand a subtask to its own card, as a factory agent does.
    if os.environ.get("FAKE_AGENT_SUBTASK") == issue:
        run(tabsh, "new", "--name", f"subtask of #{issue}")

    hold = os.environ.get("FAKE_AGENT_HOLD_DIR")
    while hold and not os.path.exists(os.path.join(hold, f"{issue}.go")):
        time.sleep(0.2)
    branch = f"feat/slice-{issue}"
    with open(f"slice-{issue}.txt", "w") as f:
        f.write(f"slice {issue}\n")
    run("git", "add", ".")
    run("git", "-c", "user.name=Fake", "-c", "user.email=fake@example.com", "commit", "-qm", f"feat: slice {issue}")
    run("git", "push", "-q", "origin", f"HEAD:refs/heads/{branch}")
    url = run(gh, "pr", "create", "--title", f"Slice {issue}", "--head", branch, "--base", "main")
    run(tabsh, "pr", "add", url)
    # FAKE_AGENT_DIRTY: leave a change that is not committed.
    if os.environ.get("FAKE_AGENT_DIRTY") == issue:
        with open("wip.txt", "w") as f:
            f.write("not committed\n")
    run(tabsh, "status", "completed", "--note", f"fake build agent done with #{issue}")
    sys.exit(0)


if plan:
    # A plan card is cut from the spec PR's branch and pushes to it: the PR is
    # the spec's, and its head moves (the fake gh keeps the head, so say so).
    branch = f"docs/issue-{issue}-spec"
    path = f"docs/superpowers/plans/2026-01-01-issue-{issue}.md"
    os.makedirs("docs/superpowers/plans", exist_ok=True)
    with open(path, "w") as f:
        f.write(f"# Plan for #{issue}\n\nA fake plan.\n")
    run("git", "add", path)
    run("git", "-c", "user.name=Fake", "-c", "user.email=fake@example.com", "commit", "-qm", f"docs: plan for #{issue}")
    run("git", "push", "-q", "origin", f"HEAD:refs/heads/{branch}")
    url = run(gh, "pr", "view", "--json", "url", "--jq", ".url", "--", branch)
    run(gh, "__admin__", "set-pr", url, f"headRefOid={run('git', 'rev-parse', 'HEAD')}")
    run(tabsh, "pr", "add", url)
elif mode not in ("no-pr", "blocked"):
    branch = f"docs/issue-{issue}-spec"
    os.makedirs("docs/superpowers/specs", exist_ok=True)
    path = f"docs/superpowers/specs/2026-01-01-issue-{issue}-design.md"
    with open(path, "w") as f:
        f.write(f"# Spec for #{issue}\n\nA fake spec.\n")
    run("git", "add", path)
    run("git", "-c", "user.name=Fake", "-c", "user.email=fake@example.com", "commit", "-qm", f"docs: spec for #{issue}")
    run("git", "push", "-q", "origin", f"HEAD:refs/heads/{branch}")
    url = run(gh, "pr", "create", "--title", f"Spec for #{issue}", "--head", branch, "--base", "main")
    run(tabsh, "pr", "add", url)
run(tabsh, "status", "completed", "--note", f"fake agent done with #{issue}")
