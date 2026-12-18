# Card tags in the daemon, and from the CLI

## Why

An agent working in a card wants to hand work to new cards, tagged so they
land in the right group and view, and sometimes started at once. Starting at
once already works (`tabsh new --status in_progress`). Tags don't: they live
only in one browser's `localStorage` (`tabsh.tags`), so the CLI can neither
set nor read them, and another browser or the phone never sees them.

## Goals

- `tabsh new --tag <t>` (repeatable, or a comma list) creates a card with
  those tags, with `--status in_progress` or without.
- `tabsh tag add <t>…` / `tabsh tag remove <t>…` change the tags of this
  terminal's card (`TABSH_SESSION_ID`); `--card <id>` names another card.
- `tabsh list` shows each card's tags (text: after the title; `--json`: a
  `tags` array), so an agent can copy them when asked.
- The board shows a CLI change live, as it does `tabsh pr add`.
- Tags are the same in every browser and on the phone.

## Non-goals

- A new card does **not** copy its origin card's tags. Whether to copy them is
  the user's preference, given in the prompt; the agent passes `--tag`.
- No change to how tags look, group, filter or are picked in the UI.

## Anti-goals

- Losing tags someone already set in their browser.
- A CLI change and a board change overwriting each other.

## Approaches

| | Trade-off |
|---|---|
| **A. Tags in the database, per card (picked)** | Most work (CLI, server, page), one place for tags, live updates, follows `tabsh pr add`'s pattern. |
| B. Browser keeps tags; CLI leaves pending tags the page folds in | Cheaper; two places tags live, agents can't read them, other browsers never see them. |
| C. Tags as one entry in `/api/settings` | No schema change; the page saves settings whole, so a CLI write and a page write can clobber each other. |

Joanne picked A on 18 Dec 2026.

## Design

**Store.** A `card_tags (session_id, tag, position)` table, primary key
`(session_id, tag)`, rows deleted with the card (as `card_prs`). `SessionInfo`
gains `tags: Vec<String>` (in order), filled wherever `prs` is.

**Cleaning, same as the page's `cleanTag`.** Trimmed, cut to 24 characters,
blanks and repeats dropped, order kept. Control characters are refused (400),
so a tag can't break a line in `tabsh list`. At most 32 tags a card.

**API.**
- `PUT /api/sessions/{id}/tags {tags: [...]}` sets the whole list (what the
  page's Tags submenu sends).
- `PATCH /api/sessions/{id}/tags {add: [...], remove: [...]}` changes it under
  one lock, so the CLI never races the page.
- `POST /api/sessions` takes an optional `tags`.
- Each answers the card's tags; 404 for no such card. All go through the
  existing guard (token required); nothing new is exposed.

**Live update.** A `BoardEvent::Tags { tags: {session, tags} }`, as `Pr`.
Pages apply it to that card; older pages ignore it.

**Page.** `sessions/tags.tsx` reads tags from the card's `tags` field and the
event, and `setTags` sends `PUT`. `usedTags` is the union over the cards.
The New card dialog sends its tags in the create request.

**Moving the browser's tags up (once).** On load, if `tabsh.tags` holds
tags, the page sends each one whose card still exists **and has no tags on
the daemon** with `PUT`, then removes `tabsh.tags`. A second browser's old tags
fill only cards the first left untagged, so nothing is overwritten.

**CLI.** `src/cli/cards.rs` (`new --tag`, `list` tags) and a new
`src/cli/tags.rs` (`tabsh tag add|remove [--card <id>] <tag>…`, printing the
card's tags after). `USAGE`, `NEW_HELP`, `tabsh setup`'s guide and
`docs/architecture.md` are updated.

## Left to the builder

Where exactly the event is sent from, test layout, and the e2e spec for the
migration, following the repo's conventions.
