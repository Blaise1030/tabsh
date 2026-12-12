# Images in the Factory's New request

- Status: approved (2026-12-13)
- Tracker: #474
- Areas: `web/src/app/factory/` (`request.tsx`, `state.ts`, `model.ts`), `web/src/app/chat/attach.tsx` (`AttachButton` takes an `accept` list), `src/factory/` (`request.rs`, `gh.rs`; NEW `images.rs`), `src/upload.rs` (its name cleaning becomes a shared helper), `Cargo.toml` (NEW dependency: a base64 decoder, such as the `base64` crate; none is there today), `docs/architecture.md` (the `factory/` row), `docs/superpowers/specs/2026-12-12-factory-design.md` (its paragraph on the daemon's GitHub writes). The `security-review` skill runs on this work: it adds a GitHub write and takes uploaded bytes.
- Cost: $unknown · model claude-opus-5-5 · review claude-opus-5-5 · generated 2026-12-13

**What changes for you**

- New request takes up to 5 images (PNG, JPEG, GIF, WebP): attach, paste or drop them. They show on the GitHub issue under the description.
- To host them, the daemon commits them to a branch of their own, `tabsh-factory-attachments`, in the feature's repo. The branch appears in each repo that gets a request with images, and grows; nothing deletes old images yet.
- The daemon gains a third GitHub write (after Approve and New request), bounded to that one branch, and the request route accepts bodies up to 14 MB.

The one open decision, where the images live, is answered: a branch of their own (Open questions).

## Problem

The Factory page's New request dialog (`web/src/app/factory/request.tsx`, factory spec F12) takes a repo, a title and a text description, and the daemon files them with one `gh issue create` (`src/factory/request.rs`). A request often needs a screenshot or a mockup. Today the only way to add one is to open the issue on GitHub afterwards and drag it into a comment, and by then the factory may have started the spec card without it: the loop takes a request on its next poll (factory F2.1). The owner asked for image upload in the dialog (#474).

GitHub has no public API for issue attachments, and `gh` has no command for them: images dragged into an issue on github.com go through a private upload endpoint that needs a browser session. So the daemon has to store the images somewhere it can write, and link them from the issue body.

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
- F2.1: Given a request with images, when the developer clicks Create, then before filing the issue the daemon adds all of its images in one commit to the repo's branch `tabsh-factory-attachments`:
  - each image at `requests/<YYYY-MM-DD-HHMMSS>/<k>-<name>`: the commit's UTC time, `k` counting from 1, `name` as F3.2 makes it;
  - the commit message ends `[skip ci]`, so GitHub Actions don't run on it;
  - if the branch does not exist, the commit has no parent and creates it; otherwise its parent is the branch's tip.
- F2.2: Then the daemon runs the factory F12.2 `gh issue create`, with `--body=` holding the description, a blank line, and one line per image in order: `![<name>](https://github.com/<repo>/blob/<commit sha>/<path>?raw=true)`. The link names the commit, so it keeps working whatever later happens to the branch.
- F2.3: Given a request with no images, the daemon makes no call besides the F12.2 `gh issue create`, with the same argv as today: `f12_2_a_request_runs_one_fixed_argv_issue_create_with_the_request_label` in `src/factory/request.rs` passes unchanged.
- F2.4: Given any `gh` call for the images fails, including a branch update GitHub refuses because the tip moved meanwhile, the daemon files no issue and the dialog shows `gh`'s own message, keeping the text and the images (F1.6). Nothing retries by itself; clicking Create again starts over.
- F2.5: Given the images were committed and `gh issue create` then fails, the dialog shows `gh`'s message. The committed images stay on the branch; a retry commits them again in a new folder.

### F3: The daemon refuses bad images before any write
`a caller sends images the daemon must not store → gets 400, and nothing reaches GitHub`

Acceptance criteria:
- F3.1: `POST /api/factory/request` takes an optional `images` list, each `{name, data}` with `data` the file's bytes in standard base64. It is refused with `400` before any `gh` call when: there are more than 5 images; any image decodes to more than 5 MB; all of them decode to more than 10 MB in total; any `data` is not valid base64; or any image's first bytes are not a PNG, JPEG, GIF or WebP signature (so an SVG, or HTML renamed `.png`, is refused).
- F3.2: The stored name is the sent name cleaned as `src/upload.rs` cleans a dropped file's name today (its last path part; each character outside `A–Z a–z 0–9 . _ -` becomes `_`), with its own extension dropped, cut to 60 characters, and the extension of the type its bytes show added (`.png`, `.jpg`, `.gif`, `.webp`). An empty result is `image`. So `../../.github/workflows/x.yml` holding PNG bytes is stored as `<k>-x.png` in the request's folder.
- F3.3: The route's body limit is 14 MB (axum's default, 2 MB, applies today): enough for 10 MB of images in base64 plus the text. A larger body is refused before it is read.
- F3.4: The only ref the daemon creates or moves is `refs/heads/tabsh-factory-attachments`, in the snapshot's repo (the F12.3 key, never the request's text), and it never forces an update. Every call is a fixed argv; JSON bodies go to `gh` on its standard input (`--input -`), never through a shell or a file.
- F3.5: The F12.3 and F12.4 checks (polled repo, title and description limits, browser Origin, no device token) and the in-flight 409 run first and are unchanged: every existing test in `src/factory/request.rs` passes unchanged. The description's 16 KB limit counts the typed text only, not the image lines F2.2 adds.
- F3.6: Image bytes and names never enter a card prompt: the spec card the loop starts gets the prompt of factory F2.2, unchanged.

## Approach

The daemon stores the images in the feature's own repo, on a branch of their own, through GitHub's Git Data API (`gh api`, fixed argv), and links them from the issue body by commit SHA. Anyone who can read the repo sees them on the issue page, and an agent working the issue can fetch them with `gh api`. The dialog reuses the chat composer's attachment pieces.

The `gh` calls, in order: read the branch's tip (or learn there is none); create one blob per image; create a tree on the tip's tree; create the commit; move the branch (no force), or create it; then the F12.2 `gh issue create`. Each runs through `gh_write`, stopped after 30 s; `gh_write` gains an optional standard input for the JSON bodies.

The loop only takes a request labelled by a writer (factory R2), so the `gh` user filing it can already push this branch: the write adds no reach that user lacks.

**Risk, checked first:** whether `blob/<sha>/<path>?raw=true` images show on a **private** repo's issue page for a signed-in reader. The walking-skeleton slice checks this by hand on a private repo and records the result in the [trial log](../retros/trial-log.md). If they don't show, the build stops and this spec comes back to its gate with the fallback in Open questions.

Rejected:
- **GitHub's own issue attachments:** no public API, no `gh` command; they need a github.com browser session the daemon doesn't have.
- **Release assets:** would add a release to the repo's Releases page and collide with release tooling such as this repo's `release.yml`.
- **Files on the daemon's disk** (as `/api/uploads` does for terminals): the owner reading the issue on GitHub, and agents on other machines, would not see them.
- **The default branch:** puts unrelated files in `main` and runs its CI.
- **`data:` URIs in the body:** GitHub strips them, and a body is capped at 65,536 characters.
- **File the issue unlabelled, attach on GitHub, then label it:** see Open questions.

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
/// F3.1, F3.2: decode, sniff and name every image, or refuse; before any `gh` call.
pub(crate) fn check(images: Vec<Image>) -> Result<Vec<Checked>, Refusal>;
/// F2.1: one commit on `tabsh-factory-attachments`; answers each image's line for the body (F2.2).
pub(crate) async fn commit(repo: &str, images: Vec<Checked>) -> Result<Vec<String>, String>;

// src/factory/gh.rs (CHANGED): a write may carry a standard input
pub(super) async fn gh_write_with_input(args: Vec<String>, stdin: Vec<u8>) -> Result<String, String>;
```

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
- Deleting old images from `tabsh-factory-attachments`, or images whose issue was never filed (F2.5).
- Changing the card prompt so the agent fetches the images: it stays as factory F2.2 says. The agent reads the issue with `gh`, and each link names the repo, commit and path that `gh api` fetches.
- Images on Approve, on gate comments, or on any write other than New request.
- An automated test that GitHub shows the images: the private-repo check above is done by hand, once.

## Open questions

1. **Where do the images go?** (a) A branch of their own in the feature's repo, as this spec says. (b) The dialog files the issue **without** the request label and opens it on github.com; the developer drags the images in there, then adds the `tabsh:factory:request` label, and the factory starts. (b) needs no new branch, no uploaded bytes through the daemon and no new GitHub write, but the images aren't in the dialog, and the developer leaves tabsh and labels the issue by hand.
   Why it matters: (a) is this spec; (b) is a much smaller one.
   **Answered (2026-12-13, by the owner): (a).** #474 asks for the upload in the dialog, and (a) keeps the request one step. (b) stays the fallback if the private-repo check fails.

## Release notes

New request on the Factory page now takes images: attach, paste or drop screenshots and mockups, and they appear on the GitHub issue under your description.
