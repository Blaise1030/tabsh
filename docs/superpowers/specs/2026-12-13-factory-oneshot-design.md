# Factory: one-shot requests skip the spec and plan

- Status: draft
- Tracker: #476
- Amends: the factory spec, [`2026-12-12-factory-design.md`](2026-12-12-factory-design.md). Flow ids F1–F14, rules R1–R14 and S1–S3, and terms such as card, live, lane, drawer, slot, writer and the loop are defined there.
- Areas: `src/factory/` (`rules.rs`, `poll.rs`, `snapshot.rs`, `request.rs`), `src/cli/factory.rs` (the optional label), `web/src/app/factory/` (`model.ts`, `view.tsx`, `request.tsx`), `web/e2e/` (new `factory-oneshot.spec.ts`), `docs/architecture.md` (the `factory/` row)
- Cost: unknown · model Opus 5.5 · review Opus 5.5 (1 fresh-eyes pass, 19 findings, resolved below) · generated 2026-12-13

## Problem

Issue #476: "For small requests, don't need specing and planning just 1 shot it." Today every factory request takes the full path (`decide` in `src/factory/rules.rs`): a spec card, a spec gate, a plan card, a plan gate, a track card that files slice issues, a build card per slice, then a verify card and a verify gate. For a one-line fix, that is five cards and three approvals around what `/buildit` alone does in one pull request. The developer has no way to tell the factory "this is small, just build it".

`/buildit` already guards against misuse. When an orchestrator runs it on an item that is not a shipit slice, it does the full size check. If the item has more than one shippable outcome, it ends `BLOCKED: too big … run /shipit #<n>` and writes no code (`~/.claude/skills/buildit/SKILL.md`, § Under an orchestrator).

## The change in one picture

```
full path   request → spec → spec gate → plan → plan gate → track → slices build → verify → verify gate → closed
one shot    oneshot → build card (/buildit #<n>) → PR in review → you merge → closed
```

A developer marks a request **one shot** with a new label, `tabsh:factory:oneshot`, used instead of `tabsh:factory:request`. The factory then builds the issue as **its own single slice**: one build card running `/buildit`, the same slice labels (`building`, then `in-review`), and the issue closes when that card's PR merges. There is no spec, plan or verify gate: the developer's merge is the one gate.

## Flows

### F15: A one-shot request is built straight away
`developer labels an issue oneshot (on GitHub or with New request) → sees one build card take it to a PR, and the issue close when they merge it`

- F15.1: Given an open issue labelled `oneshot` whose latest `labeled` event for it is by a writer, with no `spec`, `plan`, `building`, `verifying`, `in-review` or `blocked` label and no build card, and fewer than 3 live build cards across all repos (F4.1), when the loop polls, then it runs `git fetch origin main`, starts one worktree card cut from `origin/main` with `factory_issue=<the issue>` and `factory_stage=build`, In progress, then adds `building` and removes `request` if present. `oneshot` stays on the issue.
- F15.2: Given F15.1 holds except that no build slot is free, then the loop starts nothing and changes no label. The issue starts on a later poll when a slot frees. A one-shot build card counts against the limit of 3 like a slice's.
- F15.3: Given `oneshot` was last added by someone without write permission, then the loop starts nothing for the issue, even with a writer's `request` on it, and comments once (marker `untrusted-oneshot`) saying a writer must add `oneshot`, or remove it so `request` takes the full path. An issue with `oneshot` never gets a spec card.
- F15.4: Given a build card for the issue exists but the issue has no `building` or `in-review` (a crash between the card and the label write), then the loop starts no second card and only adds `building`.
- F15.5: The card's prompt is the build prompt every build card gets (F2.2), whose phase now reads `build: build the issue as one pull request and stop at its merge gate, with a draft pull request` for slices and one shots alike. For any other provider, the plain-words form of F11.3 and F11.4. Neither contains the issue's title or body.
- F15.6: Given the issue is `oneshot` + `building` and its newest build card has a PR attached, then the loop adds `in-review` and removes `building`, as S2 does for a slice.
- F15.7: Given that PR is merged and the issue is still open, then the loop closes the issue, as S3 closes a slice. (The PR's `Closes #<n>` usually closes it first.) No verify card starts and no verify gate opens.
- F15.8: Given the issue is `oneshot` + `building`, not `blocked`, and its newest build card is archived or Completed with **no PR attached**, then the issue gets `blocked` and one comment (marker `blocked-build cards=<n>`, `n` being how many build cards the issue has had, as F5.2). The comment links the card and says what to do from the card's last line:
  - `BLOCKED: too big …`: remove `oneshot`, `building` and `blocked`, and add `request`, to take the full spec-and-plan path;
  - `BLOCKED: criteria unclear …`: edit the issue to state the expected outcome, then remove `blocked`;
  - anything else: fix the cause, then remove `blocked`.
- F15.9: Given the `blocked-build cards=<n>` comment for the newest card is posted and a collaborator removed `blocked`, then the loop starts a new build card for the issue, waiting for a free slot as F15.2 says. The issue keeps `building`. (This is how the loop tells a retry from a new block: as for spec and verify, the marker for that card count is already posted.)
- F15.10: Given `oneshot` + `building` with no build card at all (state was reset), then the loop starts one, as R14 does for the other stages.
- F15.11: Given `oneshot` sits on an issue that also has `spec`, `plan` or `verifying`, or has `building` and a track card (a full-path feature), then R1 applies: the loop changes nothing and comments once (marker `conflict`).
- F15.12: A one-shot build card in Needs input is normal and never blocks the issue (F5.1).

### F16: The Factory page shows a one shot as one
`developer opens the Factory page → sees a one-shot lane as request → build, with its PR`

- F16.1: Given a one-shot feature, its lane draws only the `request` and `build` nodes (no spec, plan or gate nodes), carries a `one shot` tag and shows no slice counts.
- F16.2: The snapshot gives a one shot exactly one slice, the issue itself, with its slice state (F6.2's `building`, `in_review`, `merged`, `blocked`) and its build card's PR when that matches the PR URL shape. The lane draws it with the existing slice node: its state, its PR link, and a click that opens the build card in the drawer.
- F16.3: The lane's stage reads `request` while it waits for a slot, `build` while building, and `in review` once the PR is attached.
- F16.4: A one-shot lane waits on `blocked` while the issue has `blocked`, `you` while its card is in Needs input, else `a card`.

### F17: New request can ask for a one shot
`developer ticks One shot in New request and submits → sees the issue created with the oneshot label`

- F17.1: Given the New request dialog is open (F12.1), then it has a checkbox `One shot: skip the spec and plan`, unticked when the dialog opens.
- F17.2: Given the box is ticked when they submit, then the daemon runs F12.2's command with `--label tabsh:factory:oneshot` in place of `--label tabsh:factory:request`, and the sidebar says `Requested #<n> in <repo> as a one shot: the factory starts it on its next poll`. Unticked, nothing changes from F12.2.
- F17.3: `POST /api/factory/request` takes an optional boolean `oneshot` (missing means `false`). A non-boolean value is refused with `400` before `gh` runs. F12.3 and F12.4 still apply.
- F17.4: Given the repo has no `oneshot` label, a ticked request fails with `gh`'s own message in the dialog, which keeps what was typed (F12.2).

### F18: The oneshot label is optional
`developer upgrades and runs tabsh factory → sees it start as before, and a hint to enable one shots`

- F18.1: Given a repo with the ten labels of today but not `oneshot`, when `tabsh factory` runs, then it starts as before and prints one line: `one-shot requests are off: run tabsh factory labels to create tabsh:factory:oneshot`.
- F18.2: When `tabsh factory labels` runs, then it creates `oneshot` too if it is missing, and prints it.
- F18.3: The ten labels of F1.3 stay required. Every card prompt's `Labels:` line lists all eleven names.

## Approach

**Chosen: an entry label, and the issue as its own single slice.** `oneshot` is an eleventh role in `ROLES`, used instead of `request` and kept on the issue so every later poll knows the issue is a one shot. For a `oneshot` issue, the loop runs the existing slice step (`decide_slices`, S1–S3) on the issue itself, passed as one `SliceFact`. Two differences from a slice: the entry is `oneshot` by a writer instead of `ready` (no `ready` label is added), and R7's other steps (verify, track) do not run. So the build limit, `slice_pr`, the merge lookup, the card columns, worktree cleanup (F10.8) and providers (F11) are reused, not copied.

Rejected:
- *`oneshot` as a modifier added with `request`:* the two labels then have to mean something together and apart (`oneshot` alone, `request` alone, both by different people). One entry label states one intent.
- *An agent decides what is small (the spec card triages):* still spends a spec card per request, and moves a gate decision from the developer to an agent. `/buildit`'s size check already stops work that is too big.
- *A one-shot sub-issue built as a slice of the request:* adds a tracker item per request and a verify round for a single PR.
- *Fall back to the spec path on its own when the build card ends without a PR:* the loop does not read the agent's last line, so it cannot tell "too big" from any other failure. F15.8 hands that choice to the developer.
- *Make the new label required, or create it at startup:* required would stop every existing factory until someone runs `tabsh factory labels`; creating it at startup is a write F1.3 keeps behind an explicit command.

**Rules.** In `decide`, R1 runs first as today; then, for an issue with `oneshot`, the one-shot rules below in this order, and R2–R14 do not run.

| # | Issue state | Cards for the issue | Action |
|---|---|---|---|
| R1 (CHANGED) | as before, or `oneshot` with `spec`, `plan` or `verifying`, or with `building` and a track card | any | Do nothing; comment once (marker `conflict`) |
| R15 (NEW) | `oneshot` not by a writer | any | Comment once (marker `untrusted-oneshot`); nothing else |
| R16 (NEW, = S3) | `building` or `in-review` | newest build card's PR is merged | Close the issue |
| R17 (NEW, = S2) | `building` | newest build card has a PR | Add `in-review`, remove `building` |
| R18 (NEW) | `building`, no `blocked` | newest build card archived or Completed, no PR | Add `blocked`; comment once (F15.8) |
| R19 (NEW) | `building`, no `blocked`, its `blocked-build cards=<n>` comment posted | newest build card archived or Completed, no PR | Start a build card when a slot is free (F15.9) |
| R20 (NEW, = S1) | no `building`, `in-review` or `blocked` | none | Start a build card when a slot is free; add `building`, remove `request` (F15.1) |
| | `building` | none | Start a build card when a slot is free (F15.10) |
| | no `building` or `in-review` | one exists | Add `building`, remove `request` (F15.4) |

R18 and R19 are F5.2's block-and-retry: R19 matches only once R18's comment for that card count exists, so a removed `blocked` means retry.

**Shapes.**

```rust
// src/factory/rules.rs
pub(crate) const ROLES: [&str; 11] = [/* the ten, then */ "oneshot"];        // (CHANGED)
pub(crate) const REQUIRED_ROLES: usize = 10;  // the ten F1.3 requires        // (NEW)

// src/factory/snapshot.rs
struct Feature { /* …existing… */ oneshot: bool }   // slices: the issue itself  (CHANGED)

// POST /api/factory/request                                                  (CHANGED)
{ "repo": "owner/name", "title": "…", "body": "…", "oneshot": false }   // oneshot optional
```

`Facts` gains whether the latest `oneshot` label was added by a writer, looked up only when the issue has `oneshot` and no build card yet. It is the same lookup as `request_by_writer` (the label's latest `labeled` event, then the actor's permission), so `poll.rs` makes that one lookup take the label's name.

**Trust.** The architecture's threat model and the factory spec's Trust section hold. What changes:
- The `oneshot` label's actor is checked as `request`'s is. A non-writer's `oneshot` starts nothing (F15.3), so it cannot make a writer's request skip the spec gate; the comment says why the issue is stuck.
- The build card reads the issue body, as a slice's build card reads its slice. On the full path a human reads the spec and plan written from that body before anything is built; on the one-shot path nobody does. Text by the issue's author, who may not be a writer and may edit the body after the label goes on, steers the build card directly. The controls are the owner's review and merge of the PR, and buildit's size check. The writer who adds `oneshot` vouches for the body. A stricter option is Open question 4.
- New request's write is still one `gh issue create` with one factory label; it only chooses which.
- New route input and changed `gh` argv mean the `security-review` skill runs on the implementation ([REVIEW.md](../../../REVIEW.md) item 3).

**Factory spec flows this amends.** The Model's label table (`oneshot` on a feature issue; `building` and `in-review` also on a one-shot feature issue, as on a slice), the rule table (R1, R15–R20), F1.1 (the start lists eleven names and the one-shot hint), F2.2 and F11.3 (the `Labels:` line and the build phase), F6.1 (the one-shot lane), F12.1 to F12.3 (the checkbox and the field). F1.3 and F12.5 still hold.

**Existing tests that change.**
- `f1_3_there_are_ten_labels_and_only_the_missing_ones_are_named` (`src/factory/rules.rs`) asserts `labels().len() == 10`. It changes to eleven labels, of which the ten are required.
- Tests that assert a prompt's whole `Labels:` line gain the eleventh name. No test asserts the build phase text (`build the slice …`).
- The F12 tests in `request.rs` and `web/e2e/factory-sidebar.spec.ts` stay: an unticked box sends `request`, as today.
- The factory e2e specs that require labels keep working, since `oneshot` is optional.

**Proving test.** `web/e2e/factory-oneshot.spec.ts`, against the fake `gh` and fake agent:
- a writer's `oneshot` issue gets exactly one build card and no spec card, and its lane shows `request → build` with `one shot`;
- a PR attached moves it to `in review`; the PR merged closes it, with no verify card;
- a card that completes with no PR blocks it with the F15.8 comment, and removing `blocked` starts a second card;
- New request with the box ticked files the issue with `oneshot`.

## Out of scope

- Choosing one shot automatically (triage by an agent or by issue size).
- Turning a running full-path feature into a one shot, or a one shot into a full path, other than the relabel F15.8 names.
- A verify pass or verify gate for a one shot.
- Building on another unmerged PR, and slices of a one shot: a one shot is exactly one PR.
- Changes to `/buildit` or `/shipit` themselves.

## Open questions

This draft takes each answer below as recommended. To change one, comment on the PR before approving.

1. **Who marks a request small?** ➡️ The developer, with the `oneshot` label or the New request checkbox. Skipping two gates is a gate decision, and buildit's size check catches a wrong call. (Alternative: an agent triages every request.)
2. **Verify after a one shot?** ➡️ No. Verify checks several slices together on `main`; buildit already runs every required check on the one PR, and the merge is the developer's.
3. **When the build card stops without a PR?** ➡️ Block and say how to retry or take the full path (F15.8). An automatic fall-back to spec cannot tell "too big" from a crash.
4. **Issue bodies by non-writers.** ➡️ Accept the risk in Trust: the writer who adds `oneshot` vouches, and the owner's merge is the control. Stricter: take the one-shot path only when the issue's author is also a writer; this stops one-shotting an outside bug report.

## Release notes

Small requests no longer need a spec and plan: label an issue `tabsh:factory:oneshot` (or tick **One shot** in New request) and the factory builds it straight away as one pull request, then closes the issue when you merge it. Run `tabsh factory labels` once to turn it on in an existing repo.
