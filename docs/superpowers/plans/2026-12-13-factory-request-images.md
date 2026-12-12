# Images in the Factory's New request: slice plan

- Status: draft
- Spec: [2026-12-13-factory-request-images-design.md](../specs/2026-12-13-factory-request-images-design.md) (approved 2026-12-13)
- Parent: #474
- Cost: $unknown · model claude-opus-5-5 · review claude-opus-5-5 · generated 2026-12-13

Two slices: slice 2 needs slice 1 merged.

1. **Create files the issue with an attached image** (the walking skeleton): Attach images → Create → the issue holds the image lines, with every daemon check that guards the new write (F3.1 to F3.4) and both failure paths (F2.4, F2.5). A merged slice reaches the release PR, so it must never store unchecked bytes or names, and its route must take the images its checks allow.
2. **Paste, drop and the dialog's hints**: the browser side only.

## Risk check: before slice 1, done by the owner

Spec § Approach: do `blob/<sha>/<path>?raw=true` images show on a **private** repo's issue page for a signed-in reader? Only a signed-in browser can tell, so the owner runs this before approving the plan, in a private repo they can write (`R=<owner>/<repo>`; `shot.png` any image of about 5 MB). It needs no tabsh code and makes one throwaway branch and issue:

```sh
R=<owner>/<private repo>
B64=$(base64 -i shot.png | tr -d '\n')
time BLOB=$(printf '{"content":"%s","encoding":"base64"}' "$B64" | gh api -X POST repos/$R/git/blobs --input - -q .sha)
TREE=$(printf '{"tree":[{"path":"requests/check/1-shot.png","mode":"100644","type":"blob","sha":"%s"}]}' "$BLOB" | gh api -X POST repos/$R/git/trees --input - -q .sha)
COMMIT=$(printf '{"message":"image check [skip ci]","tree":"%s","parents":[]}' "$TREE" | gh api -X POST repos/$R/git/commits --input - -q .sha)
gh api -X POST repos/$R/git/refs -f ref=refs/heads/tabsh-attachments-check -f sha=$COMMIT
gh issue create -R $R --title "image check" --body "![shot](https://github.com/$R/blob/$COMMIT/requests/check/1-shot.png?raw=true)"
# Open the printed issue signed in: is the image shown? Then clean up:
gh api -X DELETE repos/$R/git/refs/heads/tabsh-attachments-check
```

- **Shown:** approve the plan. The slice 1 builder records the answer and the blob's upload time in the [trial log](../retros/trial-log.md).
- **Not shown:** don't approve. The spec goes back to its gate with the fallback in its Open question 1.
- **The blob step took over about 20 s:** say so at approval. Each `gh` call is stopped after 30 s (`GH_TIMEOUT`), so 5 MB images would fail on that link.

**Test seams** (slice 1 builds them; slice 2 uses them):
- **Fake `gh`, e2e** (`web/e2e/helpers/fake-gh.py`) learns the Git Data calls. It finds the `api` path as the first argument that isn't a flag or a flag's value (today it reads `args[1]`, which is `-X` here). The calls:
  - `api repos/R/git/ref/heads/B`: `HTTP 404` on stderr when the branch is missing.
  - `api -X POST repos/R/git/blobs|trees|commits --input -`: reads the JSON on stdin, records it, prints a new SHA.
  - The ref create (`POST repos/R/git/refs`) and update (`PATCH repos/R/git/refs/heads/B`): the update is refused unless `force` is false and the new commit's parent is the tip the fake holds.
  - It records each body so the e2e can assert the paths, the `[skip ci]` message and the parent.
  - A `fail-api N` admin command makes the next N `api` POST or PATCH calls fail, as `fail-create` does for `issue create`. The loop's `api` reads don't use it up.
- **Fake `gh`, Rust** (`FakeGh` in `src/factory/gh.rs` tests) gains, without changing its current constructors or their tests:
  - a script of answers, one per call (stdout and exit code, with `HTTP 404` or another message on stderr);
  - failing at call N only;
  - each call's standard input recorded beside its argv.
- **A clock** passed to `images::commit`, so unit tests fix the folder name.
- Any slice that changes `web/src` also rebuilds and commits `src/app.html` and `src/app-assets/` in the same commit ([verification.md](../../conventions/verification.md)).

## Slice 1: Create files the issue with an attached image

- Tracker: <filled in when tracked>
- Depends on: none
- Flow: developer clicks **Attach images** in New request, picks a PNG, clicks Create → sees the issue on GitHub with the image under the description; if a `gh` call fails, sees `gh`'s message with the text and images kept
- Acceptance criteria:
  - F1.1: Given the New request dialog is open, when the developer clicks **Attach images**, then the file picker offers PNG, JPEG, GIF and WebP files only, and each file picked appears under the description as an attachment with its thumbnail, its name and a Remove action, in the order added.
  - F1.4: Given an attachment, when the developer clicks its Remove action, then it is gone from the dialog and its thumbnail URL is revoked.
  - F1.6: Given images are attached, when the developer clicks Cancel or Create succeeds, then the next time the dialog opens it has no attachments. When Create fails, the dialog keeps the attachments, as it keeps the text (factory F12.2).
  - F1.7: Given a request with no images, the dialog behaves as it does today: `web/e2e/factory-sidebar.spec.ts` and the `requestProblem`, `requestHint` and `requestNote` tests in `web/src/app/factory/model.test.ts` pass unchanged.
  - F2.1: Given a request with images, when the developer clicks Create, then before filing the issue the daemon adds all of its images in one commit to the repo's branch `tabsh-factory-attachments`:
    - each image at `requests/<YYYY-MM-DD-HHMMSS>/<k>-<name>`: the commit's UTC time, `k` counting from 1, `name` as F3.2 makes it;
    - the commit message ends `[skip ci]`, so GitHub Actions don't run on it;
    - if the branch does not exist, the commit has no parent and creates it; otherwise its parent is the branch's tip.
  - F2.2: Then the daemon runs the factory F12.2 `gh issue create`, with `--body=` holding the description, a blank line, and one line per image in order: `![<name>](https://github.com/<repo>/blob/<commit sha>/<path>?raw=true)`. The link names the commit, so it keeps working whatever later happens to the branch.
  - F2.3: Given a request with no images, the daemon makes no call besides the F12.2 `gh issue create`, with the same argv as today: `f12_2_a_request_runs_one_fixed_argv_issue_create_with_the_request_label` in `src/factory/request.rs` passes unchanged.
  - F2.4: Given any `gh` call for the images fails, including a branch update GitHub refuses because the tip moved meanwhile, the daemon files no issue and the dialog shows `gh`'s own message, keeping the text and the images (F1.6). Nothing retries by itself; clicking Create again starts over.
  - F2.5: Given the images were committed and `gh issue create` then fails, the dialog shows `gh`'s message. The committed images stay on the branch; a retry commits them again in a new folder.
  - F3.1: `POST /api/factory/request` takes an optional `images` list, each `{name, data}` with `data` the file's bytes in standard base64. It is refused with `400` before any `gh` call when: there are more than 5 images; any image decodes to more than 5 MB; all of them decode to more than 10 MB in total; any `data` is not valid base64; or any image's first bytes are not a PNG, JPEG, GIF or WebP signature (so an SVG, or HTML renamed `.png`, is refused).
  - F3.2: The stored name is the sent name cleaned as `src/upload.rs` cleans a dropped file's name today (its last path part; each character outside `A–Z a–z 0–9 . _ -` becomes `_`), with its own extension dropped, cut to 60 characters, and the extension of the type its bytes show added (`.png`, `.jpg`, `.gif`, `.webp`). An empty result is `image`. So `../../.github/workflows/x.yml` holding PNG bytes is stored as `<k>-x.png` in the request's folder.
  - F3.3: The route's body limit is 14 MB (axum's default, 2 MB, applies today): enough for 10 MB of images in base64 plus the text. A larger body is refused before it is read.
  - F3.4: The only ref the daemon creates or moves is `refs/heads/tabsh-factory-attachments`, in the snapshot's repo (the F12.3 key, never the request's text), and it never forces an update. Every call is a fixed argv; JSON bodies go to `gh` on its standard input (`--input -`), never through a shell or a file.
  - F3.5: The F12.3 and F12.4 checks (polled repo, title and description limits, browser Origin, no device token) and the in-flight 409 run first and are unchanged: every existing test in `src/factory/request.rs` passes unchanged. The description's 16 KB limit counts the typed text only, not the image lines F2.2 adds.
  - F3.6: Image bytes and names never enter a card prompt: the spec card the loop starts gets the prompt of factory F2.2, unchanged.
- How the plan reads two spec phrases:
  - **"The commit's UTC time" (F2.1)** is the daemon's clock when it builds the commit. GitHub stamps the commit a few seconds later at most.
  - **"In a new folder" (F2.5)** holds for a retry a second or more later. A retry in the same second reuses the folder, and the new commit's files replace the old ones at the branch tip. Each issue's links still name their own commit, so every issue shows its own images. Tests compare commit SHAs, not folder names.
- End-to-end test: `web/e2e/factory-request-images.spec.ts` (NEW), with the factory sidebar spec's setup (a clone, a running loop, the stateful fake `gh` as `TABSH_GH`):
  1. Open New request, click **Attach images**: the picker's `accept` is the four types. Pick two PNGs and a JPEG: three attachments in order, with names and thumbnails. Remove the second: two left, its `blob:` URL revoked. Cancel and reopen: none.
  2. Attach two PNGs, fill title and description, set `fail-api 1`, click Create: `gh`'s message shows, the text and both attachments are kept, and the log has no `issue create`.
  3. Set `fail-create 1`, click Create: `gh`'s message shows, everything is kept. The log has, in order: the ref read (404), two blobs, a tree, a commit with no parent and a message ending `[skip ci]`, a ref create for `refs/heads/tabsh-factory-attachments`, and the failed `issue create`.
  4. Click Create again: a new commit whose parent is the first, a ref update without `force`, then `issue create` whose `--body=` is the description, a blank line, and two `![…](https://github.com/<repo>/blob/<that commit's sha>/requests/<time>/<k>-<name>?raw=true)` lines. The dialog closes; reopened, it has no attachments.
  5. Post 9 MB of images through `page.request` (a body over axum's 2 MB default): `201`. Post a body over 14 MB: refused, and no new `gh` call.
  6. Once the loop starts the spec card, its prompt holds no image name.
- Unit tests: one per criterion, by id.
  - Rust, in `src/factory/images.rs`, `src/factory/request.rs`, `src/factory/gh.rs` and `src/factory/wait.rs` (`#[cfg(test)]`, with the scripted `FakeGh` and a fixed clock):
    - F2.1: the paths, `[skip ci]`, one commit for all images; no parent when the ref read answers `HTTP 404`, the tip as parent otherwise.
    - F2.2: the body is the description, a blank line, then one line per image in order, naming the commit's SHA.
    - F2.3: the existing test, unchanged, and no `api` call.
    - F2.4: a failure at each step (ref read other than 404, blob, tree, commit, ref update) answers `502` with `gh`'s message and makes no later call; a refused update is not retried.
    - F2.5: the commit succeeds and `issue create` fails: `502` with `gh`'s message; a second request makes a new commit.
    - F3.1: one case for each of the five refusals, each with no `gh` call; the limits themselves pass.
    - F3.2: the traversal name; a name of only bad characters → `image`; a 70-character name cut to 60; a `.jpeg` name holding PNG bytes → `.png`.
    - F3.3: a body just under 14 MB reaches the checks; one over is refused and no `gh` call runs.
    - F3.4: every ref call names `refs/heads/tabsh-factory-attachments` in the snapshot key's repo, even when a name or the title holds another ref; no body has `"force": true`; each JSON body is on stdin, never in argv; a `gh` that never reads its stdin is still stopped at the limit.
    - F3.5: every existing request test passes unchanged; a 16 KB description with images is accepted.
    - F3.6: the prompt builder's existing test passes unchanged. The builder takes no issue text, so image lines can't reach it; the end-to-end test checks the started card's prompt.
  - Web: F1.7 by the existing `model.test.ts` and `factory-sidebar.spec.ts`, unchanged. F1.1, F1.4 and F1.6 are UI behaviour in `request.tsx`, not a pure module, so the end-to-end test is their test.
- Touches:
  - Daemon: `src/factory/images.rs` (NEW), `src/factory/request.rs` (`images`; `DefaultBodyLimit::max(14 MB)` on the route, as `src/upload.rs` does), `src/factory/gh.rs` (`gh_write_with_input`; the scripted `FakeGh`), `src/factory/wait.rs` (`run_with_timeout` takes an optional stdin and writes it from its own thread, so a `gh` that stalls is still killed at the limit), `src/factory/mod.rs`.
  - `src/upload.rs`: the shared helper does only what both callers share (the last path part, then the character map). Each caller keeps its own length cap: 100 there, 60 for images. A new test pins the upload name cleaning before the change.
  - `Cargo.toml`: `base64 = "0.22"` as a direct dependency. It's already in `Cargo.lock` through `axum`, so no second version comes in.
  - Web: `web/src/app/factory/request.tsx`, `web/src/app/factory/state.ts` (`sendRequest` takes `images: File[]` and base64-encodes them), `web/src/app/factory/model.ts` (`REQUEST_IMAGE_TYPES`), `web/src/app/chat/attach.tsx` (`AttachButton` takes `accept`), the embedded app rebuild.
  - Tests: `web/e2e/helpers/fake-gh.py`, `web/e2e/factory-request-images.spec.ts` (NEW).
  - Docs: `docs/architecture.md` (the daemon's `factory/` row: `images.rs`, the third write and the 14 MB limit; the web `factory/` row: the dialog's images), `docs/superpowers/specs/2026-12-12-factory-design.md` (F6.4: its writes gain the images commit, under New request), the trial log (the risk check's answer and blob time).
- Builds: `Request.images`, `Image`, `images::check`, `images::commit`, `gh_write_with_input`, the route's body limit, `REQUEST_IMAGE_TYPES`, `AttachButton`'s `accept`, `sendRequest`'s `images`; the dialog's `syncSignal<PendingImage[]>` shown with `Attachments`; the test seams
- Existing tests that change: none. The spec requires these to pass unchanged: `src/factory/request.rs`'s tests, `model.test.ts`'s request tests and `factory-sidebar.spec.ts`. `src/upload.rs`'s and `src/factory/wait.rs`'s tests, and the chat composer's attach tests in `chat-ui.spec.ts`, pass unchanged too: `accept` defaults to `image/*`.
- Security: the `security-review` skill runs on this slice (a new GitHub write, uploaded bytes and a larger body; SDLC § Security).
- Owner: one maintainer (not set)  ·  Shared seams: none
- Not in this slice: paste, drop, the type hint and the dialog's limit hint (slice 2). Until slice 2, the daemon still refuses images over the limits (F3.1), in its own words.
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, the trial log has the risk check's answer, and the PR links this item

## Slice 2: Paste, drop and the dialog's hints

- Tracker: <filled in when tracked>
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

18 criteria, each in exactly one slice.

## Deployment

Merge only: merging into `main` updates the release PR, and merging that builds and publishes everything through `.github/workflows/release.yml` (SDLC § Deployment). No migration, config or flag; the daemon makes the `tabsh-factory-attachments` branch on first use.
