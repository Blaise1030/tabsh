# Images in the Factory's New request: slice plan

- Status: approved (2026-12-13), revision 2, for spec revision 2 (`gh issue create --attach`). Revision 1 was approved earlier the same day; its slice 1, PR #488, is reworked before merge
- Spec: [2026-12-13-factory-request-images-design.md](../specs/2026-12-13-factory-request-images-design.md) (revision 2, approved 2026-12-13)
- Parent: #474
- Cost: $unknown · model claude-opus-5-5 · review claude-opus-5-5 · generated 2026-12-13

Two slices: slice 2 needs slice 1 merged.

1. **Create files the issue with an attached image** (the walking skeleton): Attach images → Create → the issue holds the uploaded images, with every daemon check (F3) and every failure path (F2.4 to F2.6).
2. **Paste, drop and the dialog's hints**: the browser side only. Unchanged from revision 1.

F2.5 and F2.6 stay in slice 1, though slice 1 is meant to be the thinnest version: a merged slice can reach a release, and without F2.5 a partial upload would file the issue twice. Each is a few lines once the URL is kept (spec § Approach).

**Order and the tracker.** The #488 rework starts only after spec revision 2 and this plan are approved. At approval, issue #480's body is rewritten from this slice, and #488's description is rewritten: its questions about the private-repo check and permanent commits no longer apply.

**Reworking PR #488.** Slice 1 is rebuilt on #488's branch (`feat/factory-request-images`), not from scratch. These parts stay: the dialog (F1.1, F1.4, F1.6, F1.7); `images::check` and the name cleaning (F3.1, F3.2); the 14 MB body limit (F3.3); the request checks (F3.5); the prompt test (F3.6); `AttachButton`'s `accept`; and `sendRequest`'s images. These parts go, with their tests: `images::commit`; `gh_write_with_input` and `run_with_input` (with its two `F3.4 (request images)` tests in `wait.rs`); the `repo_turn` lock, which only kept two requests from racing on the branch (with `f2_4_two_image_requests_to_one_repo_take_turns` and `f2_5_a_failed_issue_create_after_the_commit…`); the clock seam; and the Git Data calls in the fake `gh`. They're replaced by F2.1's staging and `--attach`.

**Already checked** (spec § Problem, 2026-12-13, `gh` 2.107.0, a private repo): `--attach` rewrote a `./1.png` reference in place, also when run from the staging folder with relative paths, and the link answers 404 when signed out. So the owner doesn't need to run a risk check before slice 1. A partial upload failure (F2.5) wasn't triggered against real GitHub. The fake `gh` models only what `gh issue create --help` says: the issue is filed, the URL printed, and the exit code is non-zero. Nothing reads the body back.

**Test seams** (slice 1 builds them):
- **Fake `gh`, e2e** (`web/e2e/helpers/fake-gh.py`) learns:
  - `issue create --body-file=<file> --attach=<path> …`, with paths relative to its working folder: it reads the body file, rewrites each `./<file>` reference to `https://github.com/user-attachments/assets/<a new uuid>` (as real `gh` does), keeps the issue and records the argv, the working folder and the attached files' bytes.
  - `partial-attach N`, an admin command: the next N issue creates with attachments still file the issue, print its URL and exit 1.
  - `old-gh N`, an admin command: the next N issue creates with `--attach` fail with `unknown flag: --attach` and print no URL, as a `gh` older than 2.99.0 does.
- **Fake `gh`, Rust** (`FakeGh` in `src/factory/gh.rs` tests) gains a script of answers, one per call, each with stdout, stderr and exit code, so a non-zero exit can still print a URL. Its current constructors and their tests stay unchanged. (#488 already has most of this.)
- Any slice that changes `web/src` also rebuilds and commits `src/app.html` and `src/app-assets/` in the same commit ([verification.md](../../conventions/verification.md)).

## Slice 1: Create files the issue with an attached image

- Tracker: #480
- Depends on: none
- Flow: developer clicks **Attach images** in New request, picks a PNG, clicks Create → sees the issue on GitHub with the image under the description; if `gh` fails, sees its message with the text and images kept; if only some images upload, sees which ones didn't
- Acceptance criteria:
  - F1.1: Given the New request dialog is open, when the developer clicks **Attach images**, then the file picker offers PNG, JPEG, GIF and WebP files only, and each file picked appears under the description as an attachment with its thumbnail, its name and a Remove action, in the order added.
  - F1.4: Given an attachment, when the developer clicks its Remove action, then it is gone from the dialog and its thumbnail URL is revoked.
  - F1.6: Given images are attached, when the developer clicks Cancel or Create succeeds, then the next time the dialog opens it has no attachments. When Create fails, the dialog keeps the attachments, as it keeps the text (factory F12.2).
  - F1.7: Given a request with no images, the dialog behaves as it does today: `web/e2e/factory-sidebar.spec.ts` and the `requestProblem`, `requestHint` and `requestNote` tests in `web/src/app/factory/model.test.ts` pass unchanged.
  - F2.1: Given a request with images, when the developer clicks Create, then the daemon makes a new staging folder (Approach) holding the images as `<k>-<name>` (`k` counting from 1, `name` as F3.2 makes it) and a `body.md`: the description, a blank line, and one line per image in order, `![<name>](./<k>-<name>)`. It runs the factory F12.2 `gh issue create` with its working folder set to the staging folder, `--body-file=./body.md` in place of `--body=`, and one `--attach=./<k>-<name>` per image in order. The title, repo and label are as today. The staging folder is removed afterwards, whether the call worked, failed or timed out.
  - F2.2: Then the issue's body is the description, a blank line, and one `![<name>](https://github.com/user-attachments/assets/<id>)` line per image, in order.
  - F2.3: Given a request with no images, the daemon makes no call besides the F12.2 `gh issue create`, with the same argv as today: `f12_2_a_request_runs_one_fixed_argv_issue_create_with_the_request_label` in `src/factory/request.rs` passes unchanged.
  - F2.4: Given `gh issue create` exits non-zero without printing an issue URL, then the dialog shows `gh`'s own message and keeps the text and the images (F1.6). Nothing retries by itself. Given the call is stopped at its time limit (F3.4), the message also says the issue may have been filed, so check the repo before clicking Create again.
  - F2.5: Given `gh issue create` exits non-zero but printed an issue URL (some uploads failed), then the request counts as created: the reply carries the URL with `partial: true`, the dialog closes as F12.2 says, and the sidebar's note reads `Requested #<n> in <repo>. Some images may not have uploaded: check the issue.` Clicking Create can't file it again, because the dialog is closed and empty.
  - F2.6: Given `gh` fails with `unknown flag: --attach` (a `gh` older than 2.99.0), then the dialog shows `Attaching images needs gh 2.99.0 or later.` in place of `gh`'s message, and keeps the text and the images. The daemon runs no `gh --version`.
  - F3.1: `POST /api/factory/request` takes an optional `images` list, each `{name, data}` with `data` the file's bytes in standard base64. It is refused with `400` before any `gh` call when: there are more than 5 images; any image decodes to more than 5 MB; all of them decode to more than 10 MB in total; any `data` is not valid base64; or any image's first bytes are not a PNG, JPEG, GIF or WebP signature (so an SVG, or HTML renamed `.png`, is refused).
  - F3.2: The stored name is the sent name cleaned as `src/upload.rs` cleans a dropped file's name today (its last path part; each character outside `A–Z a–z 0–9 . _ -` becomes `_`), with its own extension dropped, cut to 60 characters, and the extension of the type its bytes show added (`.png`, `.jpg`, `.gif`, `.webp`). An empty result is `image`. So `../../.github/workflows/x.yml` holding PNG bytes is stored as `<k>-x.png` in the request's folder.
  - F3.3: The route's body limit is 14 MB (axum's default, 2 MB, applies today): enough for 10 MB of images in base64 plus the text. A larger body is refused with `413` before it is read.
  - F3.4: The daemon creates or moves no git ref. Every call is a fixed argv in the snapshot's repo (the F12.3 key, never the request's text), never through a shell. The images and body file exist only in F2.1's staging folder, under the names F3.2 makes, and only for the length of the call. Making or removing that folder never follows a symlink, and never removes anything outside it. The `gh issue create` with images is stopped after 120 s (other writes keep 30 s), since it uploads up to 10 MB.
  - F3.5: The F12.3 and F12.4 checks (polled repo, title and description limits, browser Origin, no device token) and the in-flight 409 run first and are unchanged: every existing test in `src/factory/request.rs` passes unchanged. The description's 16 KB limit counts the typed text only, not the image lines F2.1 adds.
  - F3.6: Image bytes and names never enter a card prompt: the spec card the loop starts gets the prompt of factory F2.2, unchanged.
- End-to-end test: `web/e2e/factory-request-images.spec.ts`, with the factory sidebar spec's setup: a clone, a running loop, and the stateful fake `gh` as `TABSH_GH`.
  1. Open New request and click **Attach images**: the picker's `accept` is the four types. Pick two PNGs and a JPEG: three attachments in order, with names and thumbnails. Remove the second: two are left, and its `blob:` URL is revoked. Cancel and reopen: none.
  2. Attach two PNGs, fill in the title and description, set `fail-create 1`, and click Create: `gh`'s message shows, and the text and both attachments are kept.
  3. Click Create again. The log has one `issue create`, run in a folder beside the database (not `/tmp`), with `--body-file=./body.md`, two `--attach=./<k>-<name>` entries in order, and the same title, repo and label as today. The issue's body is the description, a blank line, and two `![<name>](https://github.com/user-attachments/assets/<uuid>)` lines in order. The dialog closes, and reopened it has no attachments. No staging folder is left.
  4. Set `partial-attach 1`, attach two PNGs and click Create: the dialog closes, and the sidebar says `Requested #<n> in <repo>. Some images may not have uploaded: check the issue.` The log has exactly one `issue create`.
  5. Set `old-gh 1`, attach a PNG and click Create: `Attaching images needs gh 2.99.0 or later.` shows, and the text and image are kept. Clear the images and click Create: the issue is filed as today.
  6. Post 9 MB of images through `page.request` (a body over axum's 2 MB default): `201`. Post a body over 14 MB: `413`, and no new `gh` call.
  7. Once the loop starts the spec card, its prompt holds no image name.
- Unit tests: one per criterion, by id. They run in Rust, in `src/factory/images.rs`, `src/factory/request.rs` and `src/factory/gh.rs` (`#[cfg(test)]`, with the scripted `FakeGh`):
  - F2.1: the staged files' names and order; the body file's text; the argv (`--body-file=./body.md`, one `--attach=./<k>-<name>` per image in order, no `--body=`) and the working folder; the folder's mode is `0700`, with a random name under `request-images/` beside the database; it's removed after success, after failure and after a timeout.
  - F2.2: the request answers the URL `gh` printed. The rewrite itself is `gh`'s, and the end-to-end test checks it through the fake.
  - F2.3: the existing test passes unchanged: no `--body-file`, no `--attach`, no working folder.
  - F2.4: non-zero with no URL → `502` with `gh`'s message; a timeout → the message says the issue may have been filed.
  - F2.5: non-zero with a URL → `201` with that URL and `partial: true`, and one call in all.
  - F2.6: `unknown flag: --attach` on stderr → the version message; no `--version` call.
  - F3.1 to F3.3, F3.5, F3.6: as #488 tests them today, with F3.3 checking `413`.
  - F3.4: a file name or title holding `../`, `#` or a ref still stages only `<k>-<name>` files; a symlink planted at the staging folder's name or inside `request-images/` is neither followed nor removed, and staging fails instead; the start-up cleanup removes leftover children and nothing outside; the call with attachments is stopped at 120 s, and other writes at 30 s.
  - Web: F1.7 by the existing `model.test.ts` and `factory-sidebar.spec.ts`, unchanged. F1.1, F1.4 and F1.6 are behaviour in `request.tsx`, not a pure module, so the end-to-end test is their test. If F2.5's sidebar note and F2.6's message are built in `model.ts`, they get `model.test.ts` cases.
- Touches:
  - Daemon: `src/factory/images.rs` (`stage` replaces `commit`), `src/factory/request.rs` (the call with attachments, F2.5's `partial` and F2.6's message), `src/factory/gh.rs` (`gh_write_within` takes a working folder and keeps stdout on failure; the scripted `FakeGh`; `gh_write_with_input` removed), `src/factory/wait.rs` (`run_with_input` and its tests removed), and the daemon's start-up (clearing leftover staging folders)
  - Web: `web/src/app/factory/request.tsx` and `state.ts` (F2.5's sidebar note, F2.6's message), plus #488's web changes as they are
  - Tests: `web/e2e/helpers/fake-gh.py`, `web/e2e/factory-request-images.spec.ts`
  - Docs: `docs/architecture.md` (the daemon's `factory/` row: `images.rs`, `--attach`, the 14 MB limit and the `gh` 2.99.0 requirement for images; no new write); `docs/superpowers/specs/2026-12-12-factory-design.md` (F6.4: New request's `gh issue create` may carry attachments); `README.md` (requirements: `gh` 2.99.0 or later to attach images)
- Builds: `images::stage` and the start-up cleanup, `gh_write_within`'s working folder and kept stdout, F2.5's note, F2.6's message, and the fake `gh`'s `--attach`, `partial-attach` and `old-gh`. The rest is kept from #488.
- Existing tests that change: none of the ones the spec pins (`src/factory/request.rs`'s tests, `model.test.ts`'s request tests and `factory-sidebar.spec.ts`). #488's own tests for the removed code (listed above) go with it.
- Security: the `security-review` skill runs on this slice: uploaded bytes on disk for one call, and new `gh` arguments (SDLC § Security).
- Owner: one maintainer (not set)  ·  Shared seams: none
- Not in this slice: paste, drop, the type hint and the dialog's limit hint (slice 2). Until slice 2, the daemon still refuses images over the limits (F3.1), in its own words.
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 2: Paste, drop and the dialog's hints

- Tracker: #481
- Depends on: 1
- Flow: developer pastes a screenshot into the description, or drops files on the dialog → sees the images attached, other files left out with a hint, and Create disabled while a limit is passed
- Acceptance criteria:
  - F1.2: Given the description has focus, when the developer pastes an image, then it is added as in F1.1 and the description's text is unchanged. Pasting text still inserts the text.
  - F1.3: Given the dialog is open, when the developer drops or pastes files, then PNG, JPEG, GIF and WebP files are added as in F1.1; any other file (an SVG, a PDF, a HEIC photo) is left out and the hint says `Only PNG, JPEG, GIF and WebP images can be attached.`
  - F1.5: Given more than 5 images, or one image over 5 MB, or images totalling over 10 MB, then the hint names the limit passed (`at most 5 images`, `<name> is over 5 MB`, `the images are over 10 MB in total`) and Create is disabled until it is met.
- End-to-end test: `web/e2e/factory-request-images.spec.ts` (a new test):
  1. Paste a PNG into the description (a synthetic `ClipboardEvent` with a `DataTransfer`): it is attached and the text is unchanged. Paste text: it is typed.
  2. Drop a PNG, an SVG and a PDF on the dialog: one attachment, and the type hint.
  3. Attach six small images: `at most 5 images`, Create disabled. Remove one: Create enabled.
  4. Attach one 6 MB image: `<name> is over 5 MB`. Attach three 4 MB images: `the images are over 10 MB in total`.
- Unit tests: one per criterion, by id.
  - F1.3, in `web/src/app/factory/model.test.ts`: a pure `requestImages(files)` splits files into kept and left out by `REQUEST_IMAGE_TYPES`; `image/svg+xml`, `application/pdf` and `image/heic` are left out.
  - F1.5, in `web/src/app/factory/model.test.ts`: `imageProblem` gives each of the three messages one past its limit, and null at each limit.
  - F1.2 is the paste handler in `request.tsx`, not a pure module, so the end-to-end test is its test.
- Touches: `web/src/app/factory/request.tsx` (paste on the description, drop on the dialog, the hint, Create's disabled state), `web/src/app/factory/model.ts` (`imageProblem`, `requestImages`), `web/src/app/factory/model.test.ts`, `web/e2e/factory-request-images.spec.ts`, the embedded app rebuild, `docs/architecture.md` (paste, drop and the hint)
- Builds: `imageProblem`, `requestImages`
- Existing tests that change: none (`requestProblem` and `requestHint` keep their signatures and tests).
- Owner: one maintainer (not set)  ·  Shared seams: none
- Not in this slice: nothing left in the spec
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Criteria coverage

| Criterion | Slice | Criterion | Slice | Criterion | Slice |
|---|---|---|---|---|---|
| F1.1 | 1 | F1.7 | 1 | F3.1 | 1 |
| F1.2 | 2 | F2.1 | 1 | F3.2 | 1 |
| F1.3 | 2 | F2.2 | 1 | F3.3 | 1 |
| F1.4 | 1 | F2.3 | 1 | F3.4 | 1 |
| F1.5 | 2 | F2.4 | 1 | F3.5 | 1 |
| F1.6 | 1 | F2.5 | 1 | F3.6 | 1 |
|  |  | F2.6 | 1 |  |  |

19 criteria, each in exactly one slice.

## Deployment

Merge only: merging into `main` updates the release PR, and merging that builds and publishes everything through `.github/workflows/release.yml` (SDLC § Deployment). There is no migration, config or flag. Attaching images needs `gh` 2.99.0 or later on the machine running the daemon (F2.6); the README says so.
