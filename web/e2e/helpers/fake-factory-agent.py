#!/usr/bin/env python3
"""A fake terminal agent for the factory's end-to-end specs (TABSH_FACTORY_AGENT).

The factory starts it as a card's agent: `python3 fake-factory-agent.py "$TABSH_PROMPT"`,
in the card's worktree. It reads the issue number from the prompt, commits a
spec, pushes it, opens a PR through the fake `gh`, attaches it with `tabsh pr
add` and marks the card Completed with `tabsh status completed` (no Claude hook
does that here). With FAKE_AGENT_MODE=no-pr it completes without a PR.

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

# A spec reads the prompt the card was given from here (the card forgets it once the agent starts).
if os.environ.get("FAKE_AGENT_PROMPT_DIR"):
    with open(os.path.join(os.environ["FAKE_AGENT_PROMPT_DIR"], f"{issue}{'-plan' if plan else ''}.txt"), "w") as f:
        f.write(prompt)


def run(*cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True).stdout.strip()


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
elif os.environ.get("FAKE_AGENT_MODE") != "no-pr":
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
