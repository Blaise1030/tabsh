# Pull requests on any card, several per card

- Status: approved (2026-12-09); F1.1 and F1.3 amended at the plan gate (stored URL is the one `gh` reports); URL host rule tightened during S1 review (hosts `gh` is logged in to only)
- Tracker: none yet (filed with the plan)
- Areas: `src/sessions/` (store, `SessionInfo`), `src/git/` (attach and detach routes, the merge-state poll), `src/board/` (the `Pr` event), `src/cli/` (`tabsh pr`), `web/src/app/board/` (badges, events, card menu), `web/src/app/panel/` (the Pull requests tab, the Panel menu), `web/src/app/sessions/store.ts`, `docs/architecture.md`

Terms (see `docs/architecture.md`): a **worktree card** has its own git worktree and branch, made by tabsh; a **plain card** runs in a folder you chose, with no branch of its own. A **side terminal** is an extra terminal inside a card. The **Panel menu** adds tabs to the panel beside the agent. **Merge cleanup** removes a worktree card's worktree once its branch's PR merges. **The guard** is the token and origin check every daemon route sits behind.

## Problem

A card can hold one pull request, and only a worktree card can get one: `POST /api/sessions/{id}/pr` answers a card without a worktree and branch with 400 "not a worktree card: it has no branch to push" (`src/git/mod.rs`, `create_pr_blocking`). The Panel menu offers the Pull request tab only for a worktree card or while that tab is already open (`isWorktree(branch)`, `web/src/app/panel/model.ts`), and the merge-state poll reads only cards with `worktree_path IS NOT NULL AND pr_url IS NOT NULL` (`check_merged_cleanups`). The card stores one `pr_url` and one `pr_state` (`src/sessions/store.rs`).

So a plain card (an agent working in your main checkout, which is how most work here runs) cannot show the PR its agent opened, and a card whose work spans several PRs (a feature split into slices, a fix plus its docs PR) can show at most one. You track those PRs outside tabsh.

## Flows

### F1: The agent attaches the PR it opened
`agent in a card's terminal runs tabsh pr add <url> → the card shows that PR's badge on the board and in its Pull requests tab`

Acceptance criteria:
- F1.1: Given a plain card's terminal (`TABSH_SESSION_ID` set) and a PR URL `gh` can view, when `tabsh pr add <url>` runs, then it exits 0 and the card's `prs` holds one entry with the URL `gh pr view` reports for it (never the typed text, so `…/pull/7/` and `…/pull/7` are one PR), its number, title, head branch and state (`open`, `merged` or `closed`).
- F1.2: Given F1.1, then every open page receives a `pr` board event carrying the card's full `prs` list, and the card shows the PR's state badge without a reload.
- F1.3: Given a card that already holds a PR, when `tabsh pr add` names the same PR again (any URL `gh` reports as the same PR, such as one with a trailing `/`), then the card still holds it once, in its original place, with its state and title refreshed.
- F1.4: Given a card holding one PR, when `tabsh pr add` names a second PR, then the card holds both, in the order they were added.
- F1.5: Given a URL `gh pr view` cannot view (no such PR, no access, not GitHub), when `tabsh pr add` runs, then the route answers 400 with `gh`'s reason, the CLI prints that reason and exits 1, and the card's `prs` is unchanged.
- F1.6: Given an argument that is not an `https://` URL whose path is exactly `/<owner>/<repo>/pull/<digits>` (optional trailing `/`, no query or fragment), when `tabsh pr add` runs, then the route answers 400 "not a pull request URL" without running `gh`, and the CLI prints it and exits 1.
- F1.7: Given no `TABSH_SESSION_ID`, when `tabsh pr add <url>` runs, then it prints "not inside a tabsh terminal (TABSH_SESSION_ID is not set)" and exits 1, as `tabsh status` does.
- F1.8: Given a side terminal's `TABSH_SESSION_ID`, when `tabsh pr add` runs, then the PR is attached to that side terminal's card.

### F2: The user attaches a PR in the Pull requests tab
`user opens any card's Pull requests tab, pastes a PR link, presses Attach → the PR appears in the tab's list and on the card`

Acceptance criteria:
- F2.1: Given a plain card, when the user opens the Panel menu, then it offers "Pull requests".
- F2.2: Given the Pull requests tab of any card, then it shows a field labelled "Pull request link" and an Attach button.
- F2.3: Given a viewable PR URL in the field, when the user presses Attach or Enter, then the PR is added as in F1.1–F1.2 and the field clears.
- F2.4: Given a URL refused as in F1.5 or F1.6, when the user presses Attach, then the tab shows the daemon's reason under the field, the field keeps its text, and nothing is added.
- F2.5: While an attach is in flight, the Attach button is disabled.

### F3: A card shows every PR it holds
`user looks at a card holding several PRs → sees each one's state on the board, and each listed in the Pull requests tab`

Acceptance criteria:
- F3.1: Given a card holding PRs, when its Pull requests tab shows, then each PR is one row in added order: its state badge, `#<number>`, its title (omitted when empty), and an "Open pull request" link to its URL in a new tab.
- F3.2: Given a card holding 1 to 3 PRs, then the board card shows one badge per PR, each reading `#<number> <State>` (e.g. `#376 Open`) and linking to its PR, in added order.
- F3.3: Given a card holding more than 3 PRs, then the board card shows the first 3 badges and a "+N" mark, N being the rest, whose title lists their numbers.
- F3.4: The panel tab's label is `#<number>` for one PR, `<count> PRs` for two or more, and "Pull requests" for none (today: "Pull request" / `#<number>`).
- F3.5: Given a worktree card holding PRs, then the tab still shows its Branch line and changed-files list below the PR rows, as today.

### F4: Detaching a PR
`user presses × on a PR row, or the agent runs tabsh pr remove <url> → the PR leaves the card`

Acceptance criteria:
- F4.1: Given a card holding a PR, when the user presses that row's × ("Detach pull request #<number>"), then the PR leaves the card's `prs`, a `pr` event carries the new list, and the board card drops its badge. The PR on GitHub is untouched.
- F4.2: Given a card holding a PR, when `tabsh pr remove <url>` runs in its terminal, then the same happens and it exits 0.
- F4.3: Given a URL the card does not hold, when `tabsh pr remove <url>` runs, then the route answers 404 "not attached to this card", the CLI prints it and exits 1, and nothing changes.

### F5: States stay current
`a PR attached to any card is merged or closed on GitHub → the card's badge changes without the user doing anything`

The merge-state poll runs as today: at daemon startup and on each session sync (`GET /api/sessions`, which every open page makes), at most once per card per 5 minutes (`MERGE_CLEANUP_THROTTLE`). The throttle stays per card and covers all of that card's PRs.

Acceptance criteria:
- F5.1: Given a plain card holding an open PR, when that PR is merged on GitHub, then on the next poll of that card that its throttle allows, the PR's state becomes `merged`, a `pr` event carries it, and the badge reads `#<number> Merged`.
- F5.2: Given the same for a closed PR, then its state becomes `closed`.
- F5.3: The poll views a PR only when its stored state is `open`, or when it is a worktree card's branch PR (F6.3) and the card still has its worktree, so a kept worktree is retried as today. A view refreshes the row's state, title and head. Any other merged or closed PR is refreshed only by attaching it again (F1.3).
- F5.5: The poll and merge cleanup only update rows that already exist; only attach (F1, F2) and Create PR (F6.1) add a row. Given a PR detached, or its card deleted, while the poll's `gh` call runs, then afterwards the row is still gone.
- F5.4: Given a `gh` failure viewing one PR, the poll logs it, does not stamp the card's throttle, and still checks the card's other PRs and the other cards.

### F6: Worktree cards and mixed versions keep working
`user does what they do today on a worktree card → sees what they see today`

Acceptance criteria:
- F6.1: Given a worktree card, when the user presses Create PR, then the PR is created as today and appended to the card's `prs` with head set to the card's branch, number parsed from the URL and title the one Create PR sent.
- F6.2: Given a worktree card, then Create PR (tab buttons and card menu) is offered while no PR it holds is `open` or `merged` with the card's branch as its head; holding only other PRs, or a closed one from that branch, does not hide it.
- F6.3: A worktree card's **branch PRs** are the PRs it holds whose head is the card's branch. When the poll runs, merge cleanup views `gh pr view <branch>` as today, and continues only when the URL `gh` returns equals one of the card's branch PRs; that row then takes the state, title and head `gh` reported. The check guards both of today's paths: removing the worktree (`try_merge_cleanup_from_view`) and, when the worktree folder is already gone, deleting the local branch (`delete_local_branch`). A test covers each path with a mismatched URL, and the worktree and branch are kept.
- F6.4: Given a worktree card holding no branch PR (never created, or detached with ×), when the poll runs, then merge cleanup does nothing for it and adds no PR to it (today the poll writes whatever `gh pr view <branch>` returns into `pr_url`).
- F6.5: Given a card from before this change with `pr_url` and `pr_state` set, when the daemon starts, then the card's `prs` holds that one PR, and `sessions.pr_url` / `pr_state` are set to NULL in the same transaction, so the copy happens once (a PR detached afterwards stays detached across restarts; a test restarts and checks). The copied PR has: number parsed from the URL; head set to the card's branch if it is a worktree card, else empty; title empty until the poll or an attach refreshes it.
- F6.6: Given a card holding PRs, then `SessionInfo` and the `pr` event still carry `pr_url` and `pr_state`, set from the first PR in `prs` (null in `SessionInfo`, empty strings in the event, when `prs` is empty), so a page loaded before the upgrade keeps showing a badge.
- F6.7: Given a page from this change talking to an older daemon (the hosted site serves new pages to any daemon), when a session or `pr` event has no `prs` but has `pr_url`, then the page treats it as a one-PR list from `pr_url` and `pr_state`.
- F6.8: `POST /api/sessions/{id}/pr` (Create PR) still answers a plain card with 400; attaching an existing PR is the new route.

## Approach

Store PRs in a new `card_prs` table, one row per attached PR, keyed by card and URL. A migration moves `sessions.pr_url` / `pr_state` into it and clears them (F6.5); after that nothing reads or writes those columns, and the `pr_url` / `pr_state` on the wire are computed from `prs[0]`. `store::set_pr` is replaced by two calls: `add_pr` (insert or refresh by URL; attach and Create PR only) and `update_pr` (refresh an existing row; the poll only, a no-op when the row is gone, F5.5). New routes attach and detach a PR by URL; the CLI and the tab both call them. The merge-state poll views the rows F5.3 names, and merge cleanup acts only on a branch PR the card holds (F6.3).

| Rejected | Why |
|---|---|
| A JSON array in the `sessions` row | The poll would parse every card's JSON to find open PRs; a table is one query, and add or remove is one row |
| Detecting a PR from the card folder's current branch | The checkout switches branches under the card, so the link would change silently. Could come later as a "Detect" button |
| One panel tab per PR | Crowds the tab strip, which already holds terminals and files |

```sql
-- (NEW) src/sessions/store.rs migration; filled once from sessions.pr_url / pr_state
CREATE TABLE IF NOT EXISTS card_prs (
  session_id TEXT NOT NULL,          -- foreign keys are off: deleting a card deletes its rows (below)
  url        TEXT NOT NULL,
  number     INTEGER NOT NULL,
  title      TEXT NOT NULL DEFAULT '',
  head       TEXT NOT NULL DEFAULT '', -- the PR's head branch (gh headRefName)
  state      TEXT NOT NULL,          -- open | merged | closed
  added_at   INTEGER NOT NULL,       -- unix ms; list order
  PRIMARY KEY (session_id, url)
);
```

```rust
// (NEW) src/sessions/mod.rs
pub(crate) struct CardPr { url: String, number: u64, title: String, head: String, state: String }
// (CHANGED) SessionInfo gains `prs: Vec<CardPr>`; `pr_url` / `pr_state` are derived from prs[0]
// (CHANGED) src/board/mod.rs PrEvent gains `prs: Vec<CardPr>`; `pr_url` / `pr_state` derived as above
// (CHANGED) src/git/ops.rs: pr_view_of takes a selector (none, a branch, or a URL) and also reads
//           number, title and headRefName; pr_view_url(gh, url) is its URL form, run from no repo,
//           the URL one argv entry after `--`, never through a shell
// (NEW)     store::delete_card(db, id): the one place a card row is deleted, with its card_prs rows
//           in the same transaction; the five raw `DELETE FROM sessions` in src/sessions/mod.rs call it
```

```
(NEW)  POST   /api/sessions/{id}/prs          {"url": "<pr url>"} → 200 SessionInfo | 400 {error}
(NEW)  DELETE /api/sessions/{id}/prs?url=<url>                    → 200 SessionInfo | 404 {error}
       Behind the guard; a side terminal's id resolves to its card.
(NEW)  tabsh pr add <url> | tabsh pr remove <url>   (TABSH_SESSION_ID and the token file, as tabsh status)
```

```ts
// (CHANGED) web/src/app/sessions/store.ts, board/model.ts
type CardPr = { url: string; number: number; title: string; head: string; state: 'open' | 'merged' | 'closed' };
// SessionInfo.prs?: CardPr[]; Card.prs: CardPr[] replaces Card.prUrl / Card.prState,
// built from pr_url / pr_state when prs is missing (F6.7)
```

The host must be one `gh` is logged in to (`gh auth status`); any other host is refused with 400 "not a GitHub host gh is logged in to" before `gh pr view` runs, because `gh` sends a GitHub Enterprise token (`GH_ENTERPRISE_TOKEN`) to any host other than github.com. A logged-in GitHub Enterprise host works.

Tests that assert today's behaviour and change:
- `web/src/app/panel/model.test.ts`: `menuEntries(false)` returns the plain list without the PR entry → every card's list has "Pull requests" (F2.1); the PR entry's label and `prLabel` cases change to F3.4's labels. The `isWorktree` cases stay.
- `src/board/mod.rs` `Pr` event serialization test → asserts `prs` plus the derived `pr_url` / `pr_state` (F6.6).
- `src/git/mod.rs` merge-cleanup tests that seed `pr_url` on a worktree card → seed a `card_prs` branch-PR row; their expectations stay (F6.3). The case where `gh pr view <branch>` returns a different URL and the poll overwrites `pr_url` → now changes nothing (F6.4).
- `src/sessions/mod.rs` plain-card info test (`pr_url` null) → also asserts `prs` is `[]`.

Tests that assert today's behaviour and stay: `create_pr_route_pushes_links_and_records_and_plain_card_is_400` (F6.8), `changes_route_refuses_what_has_no_worktree_and_reports_a_missing_one` (plain cards show no file list in this version), `check_merged_cleanups_throttles_gh_per_card` (F5).

## Out of scope

- Changed files and diffs for a plain card's PR (from `gh pr diff`). A later spec; this version shows rows only.
- Detecting a PR from the card folder's branch.
- Create PR for a plain card (pushing from your main checkout).
- Reordering PRs, or choosing which one the old `pr_url` reports.
- Review state, checks or CI status in the badge.
- Refreshing merged or closed PRs on the poll, other than a worktree card's branch PR (F5.3); a reopened PR updates when attached again.
- Non-GitHub hosts (GitLab, Bitbucket): `gh pr view` fails and they are refused (F1.5).

## Open questions

None. Decided in chat on 2026-12-09: attach by `tabsh pr add` and by pasting in the tab; × and `tabsh pr remove` detach; `gh pr view` checks a link before attaching; one Pull requests tab listing every PR; link and state only for plain cards' PRs in this version; up to 3 badges then "+N"; the poll keeps every attached PR's state current (it views the open ones; only those can still change, F5.3).

## Release notes

Any card can now show its pull requests, not just worktree cards, and a card can hold several. Agents attach the PR they opened with `tabsh pr add <url>`, or paste a link in the Pull requests tab.
