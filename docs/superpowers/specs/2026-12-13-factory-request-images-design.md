# Images in the Factory's New request

- Status: approved (2026-12-13), revision 2: images upload with `gh issue create --attach`. Revision 1, approved earlier the same day, stored them on a `tabsh-factory-attachments` branch; its slice 1, PR #488, is reworked before merge
- Tracker: #474
- Areas: `web/src/app/factory/` (`request.tsx`, `state.ts`, `model.ts`), `web/src/app/chat/attach.tsx` (`AttachButton` takes an `accept` list), `src/factory/` (`request.rs`; `gh.rs`: `--body-file` and `--attach`, a URL kept when `gh` exits non-zero; NEW `images.rs`), `src/upload.rs` (its name cleaning becomes a shared helper), `Cargo.toml` (`base64` as a direct dependency; it's already in `Cargo.lock` through `axum`), `docs/architecture.md` (the `factory/` row), `docs/superpowers/specs/2026-12-12-factory-design.md` (F12's bounds on New request's write, see Approach), `README.md` (requirements). The `security-review` skill runs on this work: it takes uploaded bytes, writes them to disk for the length of one call, and spawns `gh` with new arguments.
- Cost: $unknown · model claude-opus-5-5 · review claude-opus-5-5 · generated 2026-12-13

**What changes for you**

- New request takes up to 5 images (PNG, JPEG, GIF, WebP): attach, paste or drop them. They show on the GitHub issue under the description.
- The daemon uploads them with `gh issue create --attach`, the same call that files the issue, so they're stored as GitHub stores an image dragged into an issue. No branch, no commit, and no new kind of GitHub write.
- Attaching images needs `gh` 2.99.0 or later, the release that added `--attach` (its release notes, 2026-09-01). An older `gh` refuses the flag before it writes anything, and the dialog says which version is needed. A request without images works as today.
- The request route accepts bodies up to 14 MB.

The one open decision, where the images live, is answered: GitHub's own attachments, through `gh --attach` (Open questions).

## Problem

The Factory page's New request dialog (`web/src/app/factory/request.tsx`, F12 of the [factory spec](2026-12-12-factory-design.md), which this spec calls "factory F…") takes a repo, a title and a text description, and the daemon files them with one `gh issue create` (`src/factory/request.rs`). A request often needs a screenshot or a mockup. Today the only way to add one is to open the issue on GitHub afterwards and drag it into a comment, and by then the factory may have started the spec card without it: the loop takes a request on its next poll (factory F2.1). The owner asked for image upload in the dialog (#474).

Since v2.99.0 (2026-09-01), `gh` can upload images into an issue (`--attach`). Revision 1 of this spec said it couldn't, and stored the images on a branch; that made each screenshot permanent git history, which every clone downloads and which only a history rewrite removes.

**What was checked (2026-12-13, `gh` 2.107.0, a throwaway private repo):**
- `gh issue create --body-file <folder>/body.md --attach <folder>/1.png`, run from another folder with absolute paths, where the body says `![alt](./1.png)`: `gh` rewrote that line in place to `https://github.com/user-attachments/assets/<id>`, and appended nothing.
- A signed-out request for that link answers 404. `gh api <link>` with the owner's login returns the image's bytes.
- Run with its working folder set to the staging folder, whose absolute path held a `#`, and relative paths (`--body-file=./body.md --attach=./1-red.png`): the same in-place rewrite. So a `#` in the data folder's path never reaches `gh`, which reads the text after `#` in `--attach` as alt text.
- From `gh issue create --help`: an attachment the body doesn't reference is appended to the body, and if some uploads fail, the issue is still created with the ones that worked, its URL printed, and `gh` exits non-zero. Partial failure was not triggered in the check, and `--help` doesn't say what a failed image's line looks like afterwards, so nothing here depends on it.

## Flows

### F1: Attach images in the dialog
`developer adds images to a New request (button, paste or drop) → sees each as a thumbnail they can remove`

Acceptance criteria:
- F1.1: Given the New request dialog is open, when the developer clicks **Attach images**, then the file picker offers PNG, JPEG, GIF and WebP files only, and each file picked appears under the description as an attachment with its thumbnail, its name and a Remove action, in the order added.
- F1.2: Given the description has focus, when the developer pastes an image, then it is added as in F1.1 and the description's text is unchanged. Pasting text still inserts the text.
- F1.3: Given the dialog is open, when the developer drops or pastes files, then PNG, JPEG, GIF and WebP files are added as in F1.1; any other file (an SVG, a PDF, a HEIC photo) is left out and the hint says `Only PNG, JPEG, GIF and WebP images can be attached.`
- F1.4: Given an attachment, when the developer clicks its Remove action, then it is gone from the dialog and its thumbnail URL is revoked.
- F1.5: Given more than 5 images, or one image over 5 MB, or images totalling over 10 MB, then the hint names the limit passed (`at most 5 images`, `<name> is over 5 MB`, `the images are over 10 MB in total`) and Create is disabled until it is met.
- F1.6: Given images are attached, when the developer clicks Cancel or Create succeeds, then the next time the dialog opens it has no attachments. When Create fails, the dialog keeps the attachments, as it keeps the text (factory F12.2).
- F1.7: Given a request with no images, the dialog behaves as it does today: `web/e2e/factory-sidebar.spec.ts` and the `requestProblem`, `requestHint` and `requestNote` tests in `web/src/app/factory/model.test.ts` pass unchanged.

### F2: Create files the issue with the images in it
`developer clicks Create with images attached → sees the issue on GitHub with the images under the description`

Acceptance criteria:
- F2.1: Given a request with images, when the developer clicks Create, then the daemon makes a new staging folder (Approach) holding the images as `<k>-<name>` (`k` counting from 1, `name` as F3.2 makes it) and a `body.md`: the description, a blank line, and one line per image in order, `![<name>](./<k>-<name>)`. It runs the factory F12.2 `gh issue create` with its working folder set to the staging folder, `--body-file=./body.md` in place of `--body=`, and one `--attach=./<k>-<name>` per image in order. The title, repo and label are as today. The staging folder is removed afterwards, whether the call worked, failed or timed out.
- F2.2: Then the issue's body is the description, a blank line, and one `![<name>](https://github.com/user-attachments/assets/<id>)` line per image, in order.
- F2.3: Given a request with no images, the daemon makes no call besides the F12.2 `gh issue create`, with the same argv as today: `f12_2_a_request_runs_one_fixed_argv_issue_create_with_the_request_label` in `src/factory/request.rs` passes unchanged.
- F2.4: Given `gh issue create` exits non-zero without printing an issue URL, then the dialog shows `gh`'s own message and keeps the text and the images (F1.6). Nothing retries by itself. Given the call is stopped at its time limit (F3.4), the message also says the issue may have been filed, so check the repo before clicking Create again.
- F2.5: Given `gh issue create` exits non-zero but printed an issue URL (some uploads failed), then the request counts as created: the reply carries the URL with `partial: true`, the dialog closes as F12.2 says, and the sidebar's note reads `Requested #<n> in <repo>. Some images may not have uploaded: check the issue.` Clicking Create can't file it again, because the dialog is closed and empty.
- F2.6: Given `gh` fails with `unknown flag: --attach` (a `gh` older than 2.99.0), then the dialog shows `Attaching images needs gh 2.99.0 or later.` in place of `gh`'s message, and keeps the text and the images. The daemon runs no `gh --version`.

### F3: The daemon refuses bad images before any write
`a caller sends images the daemon must not store → gets 400, and nothing reaches GitHub`

Acceptance criteria:
- F3.1: `POST /api/factory/request` takes an optional `images` list, each `{name, data}` with `data` the file's bytes in standard base64. It is refused with `400` before any `gh` call when: there are more than 5 images; any image decodes to more than 5 MB; all of them decode to more than 10 MB in total; any `data` is not valid base64; or any image's first bytes are not a PNG, JPEG, GIF or WebP signature (so an SVG, or HTML renamed `.png`, is refused).
- F3.2: The stored name is the sent name cleaned as `src/upload.rs` cleans a dropped file's name today (its last path part; each character outside `A–Z a–z 0–9 . _ -` becomes `_`), with its own extension dropped, cut to 60 characters, and the extension of the type its bytes show added (`.png`, `.jpg`, `.gif`, `.webp`). An empty result is `image`. So `../../.github/workflows/x.yml` holding PNG bytes is stored as `<k>-x.png` in the request's folder.
- F3.3: The route's body limit is 14 MB (axum's default, 2 MB, applies today): enough for 10 MB of images in base64 plus the text. A larger body is refused with `413` before it is read.
- F3.4: The daemon creates or moves no git ref. Every call is a fixed argv in the snapshot's repo (the F12.3 key, never the request's text), never through a shell. The images and body file exist only in F2.1's staging folder, under the names F3.2 makes, and only for the length of the call. Making or removing that folder never follows a symlink, and never removes anything outside it. The `gh issue create` with images is stopped after 120 s (other writes keep 30 s), since it uploads up to 10 MB.
- F3.5: The F12.3 and F12.4 checks (polled repo, title and description limits, browser Origin, no device token) and the in-flight 409 run first and are unchanged: every existing test in `src/factory/request.rs` passes unchanged. The description's 16 KB limit counts the typed text only, not the image lines F2.1 adds.
- F3.6: Image bytes and names never enter a card prompt: the spec card the loop starts gets the prompt of factory F2.2, unchanged.

## Approach

The daemon checks and names the images (F3), writes them and a body file to a staging folder, and files the issue with one `gh issue create --body-file … --attach …` run from that folder (F2.1). `gh` uploads the images to GitHub's attachment storage and rewrites each `./<k>-<name>` line to its link. Anyone who can read the repo sees them on the issue page, and an agent working the issue can fetch them with `gh api <link>`. The dialog reuses the chat composer's attachment pieces.

**The staging folder** lives beside the database, as `/api/uploads`' folder does, never in the shared `/tmp`. Its parent, `request-images/`, is created with mode `0700`. Each request makes one child with a random name, created in one step with mode `0700`, and the step fails if the name already exists. At start, the daemon removes children left behind by a crash, without following symlinks. An in-memory database (tests) uses a test-only folder, as `uploads_dir` does (#270).

**`gh`'s output on failure.** `gh_write_within(args, limit)` already runs a write with a time limit. Its result keeps `gh`'s stdout when it exits non-zero, so the request can tell F2.4 (no URL) from F2.5 (a URL). `run_with_timeout` already returns the output whatever the exit code; today `gh_run` drops it.

**The time limit** for the call with attachments is 120 s; other writes keep 30 s. A kill at the limit after GitHub filed the issue leaves an issue the dialog can't see. F2.4's message warns of that rather than looking it up.

**The factory spec's bounds on New request's write** (factory § Security, the paragraph that begins "New request (F12) is the daemon's second `gh` write") change from "title and body each one argv entry joined to its flag" to: the title joined to its flag as today, and with images, the body as `--body-file=./body.md` plus `--attach=./<k>-<name>` entries, all relative to the staging folder, which holds only files the daemon wrote. It is still one `gh issue create` with the one request label, and no new kind of write.

Rejected:
- **A branch of its own, `tabsh-factory-attachments`, through the Git Data API** (revision 1, built as PR #488): every screenshot becomes permanent git history that each clone downloads and only a history rewrite removes, and the daemon gains a new kind of GitHub write. It did work with any `gh`, which `--attach` doesn't.
- **Release assets:** would add a release to the repo's Releases page and collide with release tooling such as this repo's `release.yml`.
- **Files on the daemon's disk** (as `/api/uploads` does for terminals): the owner reading the issue on GitHub, and agents on other machines, would not see them.
- **The default branch:** puts unrelated files in `main` and runs its CI.
- **`data:` URIs in the body:** GitHub strips them, and a body is capped at 65,536 characters.
- **File the issue unlabelled, attach on GitHub, then label it:** the images aren't in the dialog, and the developer leaves tabsh (Open questions).

Shapes:

```rust
// src/factory/request.rs (CHANGED)
#[derive(Deserialize)]
struct Request {
    repo: String,
    title: String,
    body: String,
    #[serde(default)]
    images: Vec<Image>, // NEW
}

#[derive(Deserialize)]
struct Image {    // NEW
    name: String, // as sent; F3.2 makes the stored name
    data: String, // standard base64 of the file's bytes
}

// src/factory/images.rs (NEW)
pub(crate) struct Checked { name: String /* F3.2's stored name, with its k- prefix */, bytes: Vec<u8> }
/// F3.1, F3.2: decode, sniff and name every image, or refuse with 400; before any `gh` call.
pub(crate) fn check(images: Vec<Image>) -> Result<Vec<Checked>, Refusal>;
/// F2.1: the staging folder with `<k>-<name>` files and body.md. Dropping it removes the folder.
pub(crate) struct Staged { dir: std::path::PathBuf, files: Vec<String> /* ./<k>-<name> */ }
pub(crate) fn stage(parent: &std::path::Path, body: &str, images: &[Checked]) -> std::io::Result<Staged>;

// src/factory/gh.rs (CHANGED): a write's result keeps gh's stdout on a non-zero exit
pub(super) enum WriteError { Failed { message: String, stdout: String }, TimedOut }
async fn gh_write_within(args: Vec<String>, cwd: Option<&Path>, limit: Duration) -> Result<String, WriteError>;
```

The `201` reply (CHANGED): `{ "url": "<issue url>", "partial": true }`, with `partial` only on F2.5. `sendRequest` passes `partial` to the sidebar note.

```ts
// web/src/app/factory/state.ts (CHANGED)
export async function sendRequest(repo: string, title: string, body: string, images: File[] = []): Promise<string | null>;

// web/src/app/factory/model.ts (CHANGED: new exports; requestProblem and requestHint keep their signatures)
export const REQUEST_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
/** F1.5: the limit the attached images pass, in the hint's words, or null. */
export const imageProblem = (images: { name: string; size: number }[]): string | null;

// web/src/app/chat/attach.tsx (CHANGED): AttachButton takes `accept` (default 'image/*', as today)
export function AttachButton(props: { onAdd: (files: FileList | File[]) => void; accept?: string }): JSX.Element;
```

The dialog keeps its pending images in a `syncSignal<PendingImage[]>` beside the title and body, and shows them with `Attachments` from `attach.tsx`. Thumbnails are `blob:` URLs, which the CSP already allows (`img-src … blob:` in `APP_CSP` and `web/public/_headers`), so the CSP does not change.

## Out of scope

- Files other than PNG, JPEG, GIF and WebP (PDFs, videos, SVG, HEIC).
- Placing images inside the description text; they go after it, in the order added.
- Deleting uploaded images: GitHub keeps them, as it keeps images dragged into an issue.
- Changing the card prompt so the agent fetches the images: it stays as factory F2.2 says. The agent reads the issue with `gh`, and `gh api <link>` fetches each image.
- Images on Approve, on gate comments, or on any write other than New request.
- An automated test against the real GitHub: the checks in Problem were done by hand, once.

## Open questions

1. **Where do the images go?** Answered on 2026-12-13 by the owner, first as (a), a branch of their own (revision 1). Changed the same day to GitHub's own attachments through `gh --attach` (revision 2), once `gh` 2.99.0's `--attach` was found and checked on a private repo. The rejected options are in Approach.

## Release notes

New request on the Factory page now takes images: attach, paste or drop screenshots and mockups, and they appear on the GitHub issue under your description.
