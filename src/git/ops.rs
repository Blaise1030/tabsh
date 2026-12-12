//! Git operations for worktree cards: fixed argv, never a shell string.

#[cfg(test)]
use std::{collections::HashMap, time::Instant};
use std::{
    fmt,
    path::{Path, PathBuf},
    process::{Command, Stdio},
    time::Duration,
};

#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct GitError(pub(crate) String);
impl fmt::Display for GitError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.0)
    }
}
impl std::error::Error for GitError {}

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub(crate) struct RepoInfo {
    pub(crate) root: String,
    pub(crate) default_branch: String,
}

/// Runs git and returns its stdout as is (NUL-separated output keeps its
/// whitespace); an error is git's own message.
fn run_git_raw(args: &[&str]) -> Result<String, GitError> {
    let out = Command::new("git")
        .args(args)
        .output()
        .map_err(|e| GitError(format!("could not run git: {e}")))?;
    if out.status.success() {
        Ok(String::from_utf8_lossy(&out.stdout).into_owned())
    } else {
        let msg = String::from_utf8_lossy(&out.stderr).trim().to_owned();
        Err(GitError(if msg.is_empty() {
            format!("git {} failed", args.join(" "))
        } else {
            msg
        }))
    }
}

fn run_git(args: &[&str]) -> Result<String, GitError> {
    run_git_raw(args).map(|s| s.trim().to_owned())
}

/// The `gh` program: `TABSH_GH` when set, else `gh` on `PATH`.
pub(crate) fn gh_path() -> PathBuf {
    std::env::var_os("TABSH_GH")
        .filter(|v| !v.is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("gh"))
}

/// A pull request as the card shows it: its URL and lowercase state
/// (`open | merged | closed`, mapped from `gh`'s uppercase).
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct PrInfo {
    pub(crate) url: String,
    pub(crate) state: String,
}

/// Full `gh pr view` payload: what a card shows of a PR (URL, number, title,
/// head branch, state) and what merge cleanup needs (base, head OID).
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct PrView {
    pub(crate) url: String,
    pub(crate) number: u64,
    pub(crate) title: String,
    /// The PR's head branch (`headRefName`).
    pub(crate) head_ref: String,
    pub(crate) state: String,
    pub(crate) base_ref: String,
    pub(crate) head_oid: String,
}

impl PrView {
    /// The PR as a card holds it.
    pub(crate) fn card_pr(&self) -> crate::sessions::CardPr {
        crate::sessions::CardPr {
            url: self.url.clone(),
            number: self.number,
            title: self.title.clone(),
            head: self.head_ref.clone(),
            state: self.state.clone(),
        }
    }
}

/// The fields every `gh pr view` asks for.
pub(crate) const PR_VIEW_FIELDS: &str = "state,url,number,title,headRefName,baseRefName,headRefOid";

/// Which PR `gh pr view` reads.
enum PrSelector<'a> {
    /// The one for the branch `dir` has checked out.
    Current,
    /// The one for this branch, whatever `dir` has checked out.
    Branch(&'a str),
    /// This PR, by its URL.
    Url(&'a str),
}

impl From<PrView> for PrInfo {
    fn from(v: PrView) -> Self {
        Self {
            url: v.url,
            state: v.state,
        }
    }
}

/// Result of a merge-triggered cleanup attempt on one worktree.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum MergeCleanupOutcome {
    /// Worktree removed and local branch deleted.
    Removed,
    /// Eligible for remove, but the Slice 3 gate kept it (with reason).
    Kept(String),
    /// PR not merged into default / commits not included — leave alone.
    Untouched,
}

/// Per-card throttle window for merge-cleanup `gh` checks (F4.3).
pub(crate) const MERGE_CLEANUP_THROTTLE: Duration = Duration::from_secs(5 * 60);

/// Records `now` for `id` and returns whether a check should run. A second
/// call inside `window` returns false; a process restart clears the map.
/// Production stamps the map in `check_merged_cleanups` after an outcome.
#[cfg(test)]
pub(crate) fn throttle_allows(
    map: &mut HashMap<String, Instant>,
    id: &str,
    now: Instant,
    window: Duration,
) -> bool {
    if let Some(last) = map.get(id)
        && now.duration_since(*last) < window
    {
        return false;
    }
    map.insert(id.to_owned(), now);
    true
}

fn run_gh(gh: &Path, dir: &Path, args: &[String]) -> Result<String, GitError> {
    let out = Command::new(gh)
        .args(args)
        .current_dir(dir)
        .output()
        .map_err(|e| GitError(format!("could not run gh: {e}")))?;
    if out.status.success() {
        Ok(String::from_utf8_lossy(&out.stdout).trim().to_owned())
    } else {
        let msg = String::from_utf8_lossy(&out.stderr).trim().to_owned();
        Err(GitError(if msg.is_empty() {
            format!("gh {} failed", args.join(" "))
        } else {
            msg
        }))
    }
}

/// Pushes `branch` from `worktree` to `origin`, tracking it. A rejected
/// push (or no remote) is the caller's error to show, never a fallback.
pub(crate) fn push_branch(worktree: &Path, branch: &str) -> Result<(), GitError> {
    if !valid_branch(branch) {
        return Err(GitError(format!("invalid branch name: {branch}")));
    }
    let wt_s = worktree.to_string_lossy().into_owned();
    run_git(&["-C", &wt_s, "push", "-u", "origin", branch])?;
    Ok(())
}

/// Creates the branch's PR with one fixed `gh pr create` call and parses
/// the URL `gh` prints. When `gh` says a PR already exists, the existing
/// one is read back with `gh pr view` and returned instead of an error.
pub(crate) fn create_pr(
    gh: &Path,
    worktree: &Path,
    title: &str,
    body: &str,
    draft: bool,
) -> Result<PrInfo, GitError> {
    let mut args: Vec<String> = vec![
        "pr".into(),
        "create".into(),
        "--title".into(),
        title.to_owned(),
        "--body".into(),
        body.to_owned(),
    ];
    if draft {
        args.push("--draft".into());
    }
    match run_gh(gh, worktree, &args) {
        Ok(out) => {
            let url = out
                .lines()
                .rev()
                .find(|l| l.starts_with("http"))
                .ok_or_else(|| GitError(format!("gh pr create printed no PR URL: {out}")))?;
            Ok(PrInfo {
                url: url.trim().to_owned(),
                state: "open".into(),
            })
        }
        Err(e) if e.0.contains("already exists") => Ok(pr_view(gh, worktree)?.into()),
        Err(e) => Err(e),
    }
}

/// The checked-out branch's existing PR, from `gh pr view` (includes base
/// and head OID).
pub(crate) fn pr_view(gh: &Path, worktree: &Path) -> Result<PrView, GitError> {
    pr_view_of(gh, worktree, PrSelector::Current)
}

/// `branch`'s PR (`gh pr view <branch>`), whatever `dir` has checked out.
/// Merge cleanup uses this: a branch-less view from the main checkout would
/// read another branch's PR (#246).
pub(crate) fn pr_view_branch(gh: &Path, dir: &Path, branch: &str) -> Result<PrView, GitError> {
    if !valid_branch(branch) {
        return Err(GitError(format!("invalid branch name: {branch}")));
    }
    pr_view_of(gh, dir, PrSelector::Branch(branch))
}

/// The PR at `url` (`gh pr view -- <url>`), run from no repo: attaching a PR
/// to a card. `gh` decides whether it can view it; its error is the answer.
pub(crate) fn pr_view_url(gh: &Path, url: &str) -> Result<PrView, GitError> {
    pr_view_of(gh, Path::new("/"), PrSelector::Url(url))
}

/// Whether `gh` is logged in to `host` (`gh auth status --hostname <host>`,
/// run from no repo). `gh` sends a GitHub Enterprise token to whatever host it
/// views, so a URL is viewed only on a host this says yes to.
pub(crate) fn gh_logged_in(gh: &Path, host: &str) -> bool {
    run_gh(
        gh,
        Path::new("/"),
        &[
            "auth".into(),
            "status".into(),
            "--hostname".into(),
            host.into(),
        ],
    )
    .is_ok()
}

fn pr_view_of(gh: &Path, dir: &Path, which: PrSelector) -> Result<PrView, GitError> {
    let mut args: Vec<String> = vec!["pr".into(), "view".into()];
    if let PrSelector::Branch(b) = which {
        args.push(b.into());
    }
    args.push("--json".into());
    args.push(PR_VIEW_FIELDS.into());
    if let PrSelector::Url(u) = which {
        args.push("--".into());
        args.push(u.into());
    }
    let out = run_gh(gh, dir, &args)?;
    let v: serde_json::Value = serde_json::from_str(&out)
        .map_err(|e| GitError(format!("could not parse gh pr view output: {e}")))?;
    let url = v["url"]
        .as_str()
        .filter(|u| !u.is_empty())
        .ok_or_else(|| GitError("gh pr view printed no PR URL".into()))?;
    let state = match v["state"].as_str() {
        Some("OPEN") => "open",
        Some("MERGED") => "merged",
        Some("CLOSED") => "closed",
        Some(s) => return Err(GitError(format!("unknown PR state from gh: {s}"))),
        None => return Err(GitError("gh pr view printed no PR state".into())),
    };
    let base_ref = v["baseRefName"]
        .as_str()
        .filter(|b| !b.is_empty())
        .ok_or_else(|| GitError("gh pr view printed no baseRefName".into()))?;
    let head_oid = v["headRefOid"]
        .as_str()
        .filter(|h| !h.is_empty())
        .ok_or_else(|| GitError("gh pr view printed no headRefOid".into()))?;
    let text = |k: &str| v[k].as_str().unwrap_or_default().to_owned();
    Ok(PrView {
        url: url.to_owned(),
        number: v["number"]
            .as_u64()
            .unwrap_or_else(|| crate::sessions::pr_number(url)),
        title: text("title"),
        head_ref: text("headRefName"),
        state: state.to_owned(),
        base_ref: base_ref.to_owned(),
        head_oid: head_oid.to_owned(),
    })
}

/// True when `commit` is an ancestor of `refname` (`git merge-base --is-ancestor`).
pub(crate) fn is_ancestor(repo: &Path, commit: &str, refname: &str) -> Result<bool, GitError> {
    let root_s = repo.to_string_lossy().into_owned();
    let out = Command::new("git")
        .args([
            "-C",
            &root_s,
            "merge-base",
            "--is-ancestor",
            commit,
            refname,
        ])
        .output()
        .map_err(|e| GitError(format!("could not run git: {e}")))?;
    match out.status.code() {
        Some(0) => Ok(true),
        Some(1) => Ok(false),
        _ => {
            let msg = String::from_utf8_lossy(&out.stderr).trim().to_owned();
            Err(GitError(if msg.is_empty() {
                "git merge-base --is-ancestor failed".into()
            } else {
                msg
            }))
        }
    }
}

/// HEAD OID of a worktree (or any git directory).
pub(crate) fn head_oid(dir: &Path) -> Result<String, GitError> {
    let dir_s = dir.to_string_lossy().into_owned();
    run_git(&["-C", &dir_s, "rev-parse", "HEAD"])
}

/// The local branch's tip, or `None` when the branch doesn't exist.
pub(crate) fn branch_oid(repo: &Path, branch: &str) -> Result<Option<String>, GitError> {
    if !valid_branch(branch) {
        return Err(GitError(format!("invalid branch name: {branch}")));
    }
    let root_s = repo.to_string_lossy().into_owned();
    if run_git(&["-C", &root_s, "branch", "--list", branch])?.is_empty() {
        return Ok(None);
    }
    let refname = format!("refs/heads/{branch}");
    run_git(&["-C", &root_s, "rev-parse", "--verify", &refname]).map(Some)
}

/// True when deleting `branch` loses nothing: it's absent, its tip is the
/// merged PR's head, or its tip is already in `origin_default`.
pub(crate) fn branch_tip_merged(
    repo: &Path,
    branch: &str,
    pr_head: &str,
    origin_default: &str,
) -> Result<bool, GitError> {
    Ok(match branch_oid(repo, branch)? {
        None => true,
        Some(tip) => tip == pr_head || is_ancestor(repo, &tip, origin_default).unwrap_or(false),
    })
}

/// Deletes a local branch (`git branch -D`). Fixed argv; never `--force` on
/// the worktree remove path — that stays in `remove_worktree`.
pub(crate) fn delete_local_branch(repo: &Path, branch: &str) -> Result<(), GitError> {
    if !valid_branch(branch) {
        return Err(GitError(format!("invalid branch name: {branch}")));
    }
    let root_s = repo.to_string_lossy().into_owned();
    if run_git(&["-C", &root_s, "branch", "--list", branch])?.is_empty() {
        return Ok(());
    }
    run_git(&["-C", &root_s, "branch", "-D", branch])?;
    Ok(())
}

/// Whether a PR view qualifies for merge cleanup (F4.1 / F4.2).
/// Ancestry alone is not enough when the worktree tip has local-only
/// commits: those would be lost by `branch -D`. Squash/rebase still
/// qualifies when the worktree sits exactly at `headRefOid`.
pub(crate) fn merge_qualifies(
    view: &PrView,
    default_branch: &str,
    included_in_default: bool,
    worktree_at_pr_head: bool,
    worktree_tip_in_default: bool,
) -> bool {
    if view.state != "merged" {
        return false;
    }
    if view.base_ref != default_branch {
        return false;
    }
    if worktree_at_pr_head {
        return true;
    }
    included_in_default && worktree_tip_in_default
}

/// Merge-triggered cleanup from an already-fetched `pr view`. Decides
/// eligibility, then passes through the Slice 3 gate. A passing `Remove`
/// also deletes the local branch.
pub(crate) fn try_merge_cleanup_from_view(
    view: &PrView,
    repo: &Path,
    worktree: &Path,
    branch: &str,
    default_branch: &str,
    active: bool,
    managed_root: &Path,
) -> Result<MergeCleanupOutcome, GitError> {
    let origin_default = format!("origin/{default_branch}");
    let included = is_ancestor(repo, &view.head_oid, &origin_default).unwrap_or(false);
    let wt_head = head_oid(worktree).unwrap_or_default();
    let at_head = !wt_head.is_empty() && wt_head == view.head_oid;
    let tip_in_default =
        !wt_head.is_empty() && is_ancestor(repo, &wt_head, &origin_default).unwrap_or(false);
    if !merge_qualifies(view, default_branch, included, at_head, tip_in_default) {
        return Ok(MergeCleanupOutcome::Untouched);
    }
    // The worktree may sit on another commit than the card's branch; the
    // branch is deleted below, so its own tip must be merged too (#246).
    if !branch_tip_merged(repo, branch, &view.head_oid, &origin_default)? {
        return Ok(MergeCleanupOutcome::Kept(format!(
            "kept: branch has commits not in {origin_default}"
        )));
    }
    let dirty = worktree_dirty(worktree).unwrap_or(true);
    match cleanup_decision(dirty, active, true, worktree, managed_root) {
        CleanupDecision::Keep(reason) => Ok(MergeCleanupOutcome::Kept(reason.as_str().to_owned())),
        CleanupDecision::Remove => {
            if worktree.exists() {
                remove_worktree(repo, worktree)?;
            }
            delete_local_branch(repo, branch)?;
            Ok(MergeCleanupOutcome::Removed)
        }
    }
}

/// Merge-triggered cleanup: view the PR, then [`try_merge_cleanup_from_view`].
/// Tests use this end-to-end; production already holds a `PrView`.
#[cfg(test)]
pub(crate) fn try_merge_cleanup(
    gh: &Path,
    repo: &Path,
    worktree: &Path,
    branch: &str,
    default_branch: &str,
    active: bool,
    managed_root: &Path,
) -> Result<MergeCleanupOutcome, GitError> {
    let view = pr_view(gh, worktree)?;
    try_merge_cleanup_from_view(
        &view,
        repo,
        worktree,
        branch,
        default_branch,
        active,
        managed_root,
    )
}

pub(crate) fn repo_info(path: &Path) -> Result<Option<RepoInfo>, GitError> {
    let path_s = path.to_string_lossy().into_owned();
    let root = match run_git(&["-C", &path_s, "rev-parse", "--show-toplevel"]) {
        Ok(r) => r,
        Err(e) if e.0.contains("not a git repository") => return Ok(None),
        Err(e) => return Err(e),
    };
    let default_branch = default_branch(&root)?;
    Ok(Some(RepoInfo {
        root,
        default_branch,
    }))
}

/// A branch name safe to pass as a git positional: a valid refname that
/// cannot be read as an option.
pub(crate) fn valid_branch(name: &str) -> bool {
    !name.is_empty()
        && !name.starts_with('-')
        && !name.starts_with('/')
        && !name.ends_with('/')
        && !name.ends_with(".lock")
        && !name.contains("..")
        && !name.contains("//")
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.' | '/'))
}

pub(crate) fn default_branch(root: &str) -> Result<String, GitError> {
    let mut candidate: Option<String> = None;
    if let Ok(b) = run_git(&[
        "-C",
        root,
        "symbolic-ref",
        "--short",
        "refs/remotes/origin/HEAD",
    ]) && let Some(b) = b.strip_prefix("origin/")
    {
        candidate = Some(b.to_owned());
    }
    if candidate.is_none()
        && let Ok(b) = run_git(&["-C", root, "symbolic-ref", "--short", "HEAD"])
        && !b.is_empty()
    {
        candidate = Some(b);
    }
    let branch = candidate.filter(|b| valid_branch(b)).ok_or_else(|| {
        GitError("could not determine the repository's default branch (detached HEAD)".into())
    })?;
    // The branch must name a commit: an unborn branch has nothing to branch from.
    let local = format!("refs/heads/{branch}");
    let remote = format!("refs/remotes/origin/{branch}");
    if run_git(&["-C", root, "rev-parse", "--verify", &local]).is_err()
        && run_git(&["-C", root, "rev-parse", "--verify", &remote]).is_err()
    {
        return Err(GitError(format!(
            "the repository's default branch {branch} has no commits yet"
        )));
    }
    Ok(branch)
}

/// The most files the Pull request tab lists; the rest are counted, not sent.
pub(crate) const CHANGES_LIMIT: usize = 500;

/// One file the branch changed. `status` is `A`, `M`, `D` or `R`; `from` is
/// a rename's old path. Paths are relative to the worktree.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub(crate) struct ChangedFile {
    pub(crate) path: String,
    pub(crate) status: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub(crate) from: Option<String>,
}

/// What a worktree changed since its branch left the default branch.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct Changes {
    /// The ref the branch is measured from: `origin/<default>`, or the local
    /// default branch when there is no remote one.
    pub(crate) base: String,
    pub(crate) files: Vec<ChangedFile>,
    /// How many more changed files than `CHANGES_LIMIT` there were.
    pub(crate) truncated: usize,
    /// The unified diff of the files above, in path order, for those that fit
    /// `PATCH_BUDGET` and are shown.
    pub(crate) patch: String,
    /// Files the patch leaves out for a reason, in path order.
    pub(crate) skipped: Vec<Skipped>,
}

/// A changed file with no lines in `patch`, and why.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub(crate) struct Skipped {
    pub(crate) path: String,
    pub(crate) reason: SkipReason,
}

/// Why a changed file has no lines in `patch`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "kebab-case")]
pub(crate) enum SkipReason {
    /// Git or the file's own bytes say it is not text.
    Binary,
    /// Over `PATCH_FILE_LIMIT`.
    TooLarge,
    /// Past the 2 MB budget, in path order.
    Budget,
    /// Not a regular file: a symlink, a FIFO, a socket, a device or a directory (a
    /// nested repository).
    NotAFile,
}

/// The most bytes one file's section may have.
pub(crate) const PATCH_FILE_LIMIT: usize = 256 * 1024;

/// What a file's metadata (from `symlink_metadata`, so a link is not followed) says
/// about showing it: why it is left out, or `None` when it is a regular file within
/// `PATCH_FILE_LIMIT`.
fn classify(meta: &std::fs::Metadata) -> Option<SkipReason> {
    if !meta.file_type().is_file() {
        Some(SkipReason::NotAFile)
    } else if meta.len() > PATCH_FILE_LIMIT as u64 {
        Some(SkipReason::TooLarge)
    } else {
        None
    }
}

/// What `untracked_section` made of one untracked file.
#[derive(Debug, PartialEq, Eq)]
enum Untracked {
    /// The file as an all-added section.
    Section(String),
    /// A file `classify` leaves out.
    Skipped(SkipReason),
    /// No section and no reason: the file is gone, or its name can't be written in a header.
    Nothing,
}

/// Whether git would quote `path` in a diff header (a control character, a `"` or a `\`),
/// which this writer's plain header can't say.
fn needs_quoting(path: &str) -> bool {
    path.chars()
        .any(|c| c.is_control() || c == '"' || c == '\\')
}

/// The section for the untracked file `path` of `worktree`: every line added. Only a
/// regular file within `PATCH_FILE_LIMIT` is read, judged from `symlink_metadata` before
/// it is opened (a symlink is never followed, a FIFO never opened); the open itself
/// refuses a link and does not wait on a pipe, and what was opened is judged again, in
/// case the path changed in between.
fn untracked_section(worktree: &Path, path: &str, room: usize) -> Untracked {
    use std::io::Read;
    use std::os::unix::fs::{OpenOptionsExt, PermissionsExt};
    if needs_quoting(path)
        || Path::new(path)
            .components()
            .any(|c| !matches!(c, std::path::Component::Normal(_)))
    {
        return Untracked::Nothing;
    }
    let full = worktree.join(path);
    let Ok(meta) = std::fs::symlink_metadata(&full) else {
        return Untracked::Nothing;
    };
    if let Some(reason) = classify(&meta) {
        return Untracked::Skipped(reason);
    }
    let Ok(mut file) = std::fs::OpenOptions::new()
        .read(true)
        .custom_flags(libc::O_NOFOLLOW | libc::O_NONBLOCK)
        .open(&full)
    else {
        return Untracked::Nothing;
    };
    let Ok(opened) = file.metadata() else {
        return Untracked::Nothing;
    };
    if let Some(reason) = classify(&opened) {
        return Untracked::Skipped(reason);
    }
    // The head first: like git, a NUL byte in the first 8000 bytes makes it binary, whatever
    // room is left, and a binary file is not read further.
    let mut bytes = Vec::new();
    if file
        .by_ref()
        .take(HEAD_BYTES)
        .read_to_end(&mut bytes)
        .is_err()
    {
        return Untracked::Nothing;
    }
    if bytes.contains(&0) {
        return Untracked::Skipped(SkipReason::Binary);
    }
    // A file longer than what is left of the budget is not read further.
    if opened.len() > room as u64 {
        return Untracked::Skipped(SkipReason::Budget);
    }
    // One byte past the limit tells a file that grew since the check.
    let more = PATCH_FILE_LIMIT as u64 + 1 - bytes.len() as u64;
    if file.take(more).read_to_end(&mut bytes).is_err() {
        return Untracked::Nothing;
    }
    if bytes.len() > PATCH_FILE_LIMIT {
        return Untracked::Skipped(SkipReason::TooLarge);
    }
    let mode = if opened.permissions().mode() & 0o111 != 0 {
        "100755"
    } else {
        "100644"
    };
    Untracked::Section(added_section(path, mode, &String::from_utf8_lossy(&bytes)))
}

/// How much of a file is looked at for a NUL byte (git's own number).
const HEAD_BYTES: u64 = 8000;

/// A new file's section: its header, and each line of `text` added.
fn added_section(path: &str, mode: &str, text: &str) -> String {
    let mut out = format!("diff --git a/{path} b/{path}\nnew file mode {mode}\n");
    let lines = text.split_inclusive('\n').count();
    if lines == 0 {
        return out;
    }
    let range = if lines == 1 {
        "1".to_owned()
    } else {
        format!("1,{lines}")
    };
    out.push_str(&format!(
        "--- /dev/null\n+++ b/{path}\n@@ -0,0 +{range} @@\n"
    ));
    for line in text.split_inclusive('\n') {
        out.push('+');
        out.push_str(line);
    }
    if !text.ends_with('\n') {
        out.push_str("\n\\ No newline at end of file\n");
    }
    out
}

/// The most bytes of diff the Pull request tab is sent (and of git's output the
/// daemon reads for it).
pub(crate) const PATCH_BUDGET: usize = 2 * 1024 * 1024;

/// Reads `cmd`'s stdout, at most `cap` bytes, and stops the command if it has more
/// (closing its pipe, then killing it, and waiting for it): the bytes read, and whether
/// there was more. A command that fails on its own gives an error: its stderr (the first
/// `STDERR_LIMIT` bytes, trimmed) when it printed any.
pub(crate) fn capped_output(cmd: &mut Command, cap: usize) -> std::io::Result<(Vec<u8>, bool)> {
    use std::io::Read;
    let mut child = cmd
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()?;
    // Drained on its own thread so a command that fills the stderr pipe never stalls.
    let mut err_pipe = child.stderr.take().expect("stderr is piped");
    let errs = std::thread::spawn(move || {
        let mut head = Vec::new();
        let _ = (&mut err_pipe)
            .take(STDERR_LIMIT as u64)
            .read_to_end(&mut head);
        let _ = std::io::copy(&mut err_pipe, &mut std::io::sink());
        head
    });
    let mut out = Vec::new();
    let mut pipe = child.stdout.take().expect("stdout is piped");
    // One byte past the cap tells "exactly the cap" from "more".
    let read = (&mut pipe).take(cap as u64 + 1).read_to_end(&mut out);
    drop(pipe);
    let more = out.len() > cap;
    if more {
        out.truncate(cap);
        let _ = child.kill();
    }
    let status = child.wait()?;
    read?;
    if !more && !status.success() {
        // Only a failure waits for stderr; otherwise its thread ends with the pipe.
        let msg = String::from_utf8_lossy(&errs.join().unwrap_or_default())
            .trim()
            .to_owned();
        return Err(std::io::Error::other(if msg.is_empty() {
            format!("{cmd:?} exited with {status}")
        } else {
            msg
        }));
    }
    Ok((out, more))
}

/// The most bytes of a failed command's stderr `capped_output` keeps for its error.
const STDERR_LIMIT: usize = 4096;

/// A diff cut into its files' sections, each from its `diff --git ` line. Only a line that
/// starts with that text begins one: a changed line holding it starts with ` `, `+` or `-`.
fn split_sections(text: &str) -> Vec<&str> {
    let mut starts: Vec<usize> = Vec::new();
    if text.starts_with("diff --git ") {
        starts.push(0);
    }
    starts.extend(text.match_indices("\ndiff --git ").map(|(i, _)| i + 1));
    let ends = starts.iter().skip(1).copied().chain([text.len()]);
    starts
        .iter()
        .copied()
        .zip(ends)
        .map(|(s, e)| &text[s..e])
        .collect()
}

/// The path a patch section is for, from the text after its `diff --git `: the new name
/// of a rename, else the name both sides share. `None` for a name git quoted.
fn section_path(section: &str) -> Option<String> {
    let head = section.lines().next()?;
    if let Some(to) = section.lines().find_map(|l| l.strip_prefix("rename to ")) {
        return Some(to.to_owned());
    }
    let rest = head.strip_prefix("a/")?;
    let n = rest.len().checked_sub(3)? / 2;
    let (left, right) = (rest.get(..n)?, rest.get(n..)?);
    (right.strip_prefix(" b/") == Some(left)).then(|| left.to_owned())
}

/// The unified diff of the tracked changes since `fork`, as one section per file in
/// `files`, by path. Git is read through `PATCH_BUDGET`; a section the cap cuts is dropped,
/// and so is every later one. Git is told not to run an external diff, a `textconv` or
/// `fsmonitor` command, and to ignore the user's prefix and blank-line diff settings. A
/// clean or smudge filter a repo's config names is not disabled (as for the calls above),
/// and a path git quotes (a tab, a `"`, a `\`) has no section here.
fn tracked_patch(
    worktree: &Path,
    fork: &str,
    files: &[ChangedFile],
) -> std::io::Result<TrackedPatch> {
    let mut cmd = Command::new("git");
    cmd.args(["--no-pager", "--no-optional-locks", "-C"])
        .arg(worktree)
        .args(["-c", "core.fsmonitor=false", "-c", "core.quotePath=false"])
        // Whatever the user's config says about prefixes and blank context lines.
        .args([
            "-c",
            "diff.suppressBlankEmpty=false",
            "-c",
            "diff.mnemonicPrefix=false",
        ])
        .args([
            "diff",
            "--no-ext-diff",
            "--no-textconv",
            "--no-color",
            "--src-prefix=a/",
            "--dst-prefix=b/",
            "-M",
            fork,
            "--",
        ]);
    patch_from(&mut cmd, files)
}

/// The tracked part of the patch: each wanted file's section by path, and the section the
/// cap cut, if it did.
struct TrackedPatch {
    sections: std::collections::HashMap<String, String>,
    /// The cut section's path (`None` when its header was cut too) and how many bytes of it
    /// were read.
    cut: Option<(Option<String>, usize)>,
    /// Whether git had more than the cap: files with no section may be past it.
    more: bool,
}

/// The sections of the diff `cmd` prints, read through `PATCH_BUDGET`, for `files`.
fn patch_from(cmd: &mut Command, files: &[ChangedFile]) -> std::io::Result<TrackedPatch> {
    let (bytes, more) = capped_output(cmd, PATCH_BUDGET)?;
    let text = String::from_utf8_lossy(&bytes);
    let mut parts = split_sections(&text);
    let path_of = |s: &str| section_path(s.strip_prefix("diff --git ")?);
    let cut = if more {
        parts.pop().map(|s| (path_of(s), s.len()))
    } else {
        None
    };
    let wanted: std::collections::HashSet<&str> = files.iter().map(|f| f.path.as_str()).collect();
    let sections = parts
        .into_iter()
        .filter_map(|s| Some((path_of(s)?, s.to_owned())))
        .filter(|(p, _)| wanted.contains(p.as_str()))
        .collect();
    Ok(TrackedPatch {
        sections,
        cut,
        more,
    })
}

/// Why a tracked file's section is not shown: git says it is binary, or it is over
/// `PATCH_FILE_LIMIT`. A changed line can't say "Binary files": every line of a hunk starts
/// with ` `, `+`, `-` or `\`, so only a header line can.
fn tracked_reason(section: &str) -> Option<SkipReason> {
    let header = section.lines().skip(1).take_while(|l| !l.starts_with("@@"));
    if header.into_iter().any(|l| l.starts_with("Binary files ")) {
        Some(SkipReason::Binary)
    } else if section.len() > PATCH_FILE_LIMIT {
        Some(SkipReason::TooLarge)
    } else {
        None
    }
}

/// `git diff --name-status -z -M` as files. A rename is `R`; a copy, a type
/// change and an unmerged path count as `M`.
pub(crate) fn parse_name_status(raw: &str) -> Vec<ChangedFile> {
    let mut fields = raw.split('\0');
    let mut files = Vec::new();
    while let Some(code) = fields.next() {
        let Some(letter) = code.chars().next() else {
            continue;
        };
        let two = matches!(letter, 'R' | 'C');
        let Some(first) = fields.next() else { break };
        let (path, from) = if two {
            let Some(second) = fields.next() else { break };
            (second, Some(first))
        } else {
            (first, None)
        };
        let (status, from) = match letter {
            'A' => ("A", None),
            'D' => ("D", None),
            'R' => ("R", from.map(str::to_owned)),
            _ => ("M", None),
        };
        files.push(ChangedFile {
            path: path.to_owned(),
            status,
            from,
        });
    }
    files
}

/// `git ls-files -z --others` as added files.
pub(crate) fn parse_untracked(raw: &str) -> Vec<ChangedFile> {
    raw.split('\0')
        .filter(|p| !p.is_empty())
        .map(|p| ChangedFile {
            path: p.to_owned(),
            status: "A",
            from: None,
        })
        .collect()
}

/// At most `CHANGES_LIMIT` files, in path order, and how many were left out.
pub(crate) fn cap_changes(mut files: Vec<ChangedFile>) -> (Vec<ChangedFile>, usize) {
    files.sort_by(|a, b| a.path.cmp(&b.path));
    let left_out = files.len().saturating_sub(CHANGES_LIMIT);
    files.truncate(CHANGES_LIMIT);
    (files, left_out)
}

/// The files `worktree` changed since its branch left the default branch of
/// `repo_root`, committed and not, untracked ones included. Fixed argv, read
/// only (`--no-optional-locks`: no index refresh written back).
pub(crate) fn changed_files(repo_root: &Path, worktree: &Path) -> Result<Changes, GitError> {
    let root_s = repo_root.to_string_lossy().into_owned();
    let wt_s = worktree.to_string_lossy().into_owned();
    let default = default_branch(&root_s)?;
    let remote = format!("refs/remotes/origin/{default}");
    let base = if run_git(&["-C", &root_s, "rev-parse", "--verify", "-q", &remote]).is_ok() {
        format!("origin/{default}")
    } else {
        default
    };
    let fork = run_git(&[
        "--no-optional-locks",
        "-C",
        &wt_s,
        "-c",
        "core.fsmonitor=false",
        "merge-base",
        "HEAD",
        &base,
    ])?;
    let diff = run_git_raw(&[
        "--no-optional-locks",
        "-C",
        &wt_s,
        "-c",
        "core.fsmonitor=false",
        "diff",
        "--name-status",
        "-z",
        "-M",
        &fork,
        "--",
    ])?;
    let untracked = run_git_raw(&[
        "--no-optional-locks",
        "-C",
        &wt_s,
        "-c",
        "core.fsmonitor=false",
        "ls-files",
        "-z",
        "--others",
        "--exclude-standard",
    ])?;
    let untracked = parse_untracked(&untracked);
    let untracked_paths: std::collections::HashSet<String> =
        untracked.iter().map(|f| f.path.clone()).collect();
    let mut files = parse_name_status(&diff);
    files.extend(untracked);
    let (files, truncated) = cap_changes(files);
    let mut tracked =
        tracked_patch(worktree, &fork, &files).map_err(|e| GitError(e.to_string()))?;
    // One pass over the files in path order spends the budget on both kinds: a section
    // is kept if it fits what is left, and the first that does not (and every regular,
    // small file after it) is named as past the budget. Files that are not text, or are
    // too big for one section, are named for that reason and cost nothing.
    let mut patch = String::new();
    let mut skipped = Vec::new();
    let mut spent = false;
    for f in &files {
        let mut skip = |reason| {
            skipped.push(Skipped {
                path: f.path.clone(),
                reason,
            })
        };
        let room = if spent { 0 } else { PATCH_BUDGET - patch.len() };
        if f.status == "A" && untracked_paths.contains(&f.path) {
            match untracked_section(worktree, &f.path, room) {
                Untracked::Section(s) if s.len() <= room => patch.push_str(&s),
                Untracked::Section(_) => {
                    spent = true;
                    skip(SkipReason::Budget);
                }
                Untracked::Skipped(reason) => {
                    spent |= reason == SkipReason::Budget;
                    skip(reason);
                }
                Untracked::Nothing => {}
            }
        } else if let Some(section) = tracked.sections.remove(&f.path) {
            match tracked_reason(&section) {
                Some(reason) => skip(reason),
                None if section.len() <= room => patch.push_str(&section),
                None => {
                    spent = true;
                    skip(SkipReason::Budget);
                }
            }
        } else if let Some((_, len)) = tracked
            .cut
            .as_ref()
            .filter(|(c, _)| c.as_ref() == Some(&f.path))
        {
            // The section the cap cut: too big for one file, or the one the budget ran out in.
            spent = true;
            skip(if *len > PATCH_FILE_LIMIT {
                SkipReason::TooLarge
            } else {
                SkipReason::Budget
            });
        } else if tracked.more {
            // Past what git was read for.
            spent = true;
            skip(SkipReason::Budget);
        }
    }
    Ok(Changes {
        base,
        files,
        truncated,
        patch,
        skipped,
    })
}

/// A pull request's changes, from `gh pr diff`, in the shape of `Changes`
/// (no base: the PR's own base is GitHub's). Paths are the repo's.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub(crate) struct PrChanges {
    /// The files the read patch has sections for, in path order, at most
    /// `CHANGES_LIMIT`.
    pub(crate) files: Vec<ChangedFile>,
    /// How many more files than `CHANGES_LIMIT` the read patch had.
    pub(crate) truncated: usize,
    /// The sections of the files above that fit `PATCH_BUDGET` and are shown,
    /// in path order.
    pub(crate) patch: String,
    /// Files with no lines in `patch`, and why, in path order.
    pub(crate) skipped: Vec<Skipped>,
    /// Whether `gh` printed more than `PATCH_BUDGET`: files after the cut
    /// section are neither listed nor counted.
    pub(crate) partial: bool,
}

/// A section's status (`A`, `M`, `D`, `R`) and a rename's old path, from its
/// header lines (those before its first hunk or `--- ` line). A copy, a mode
/// change and anything else are `M`.
fn section_status(section: &str) -> (&'static str, Option<String>) {
    let header = section
        .lines()
        .skip(1)
        .take_while(|l| !l.starts_with("@@") && !l.starts_with("--- "));
    for line in header {
        if line.starts_with("new file mode ") {
            return ("A", None);
        }
        if line.starts_with("deleted file mode ") {
            return ("D", None);
        }
        if let Some(from) = line.strip_prefix("rename from ") {
            return ("R", Some(git_name(from)));
        }
    }
    ("M", None)
}

/// The path a section is for: a rename's or a copy's new name, else the
/// header's `b/` name. GitHub quotes a name as git does by default (`"…"`, with
/// C escapes and non-ASCII as octal bytes); it is decoded, as the diff view
/// decodes it.
fn pr_section_path(section: &str) -> Option<String> {
    if let Some(to) = section.lines().find_map(|l| {
        l.strip_prefix("copy to ")
            .or_else(|| l.strip_prefix("rename to "))
    }) {
        return Some(git_name(to));
    }
    let head = section.strip_prefix("diff --git ")?.lines().next()?;
    if !head.contains('"') {
        return section_path(section.strip_prefix("diff --git ")?);
    }
    // One side quoted at least: the `b/` side is the last token.
    let b = if head.ends_with('"') {
        let mut start = None;
        let bytes = head.as_bytes();
        let mut i = bytes.len() - 1;
        while i > 0 {
            i -= 1;
            if bytes[i] == b'"' && !escaped(bytes, i) {
                start = Some(i);
                break;
            }
        }
        unquote(&head[start?..])?
    } else {
        head.rsplit_once(" b/").map(|(_, p)| format!("b/{p}"))?
    };
    b.strip_prefix("b/").map(str::to_owned)
}

/// Whether the byte at `i` follows an odd run of `\`.
fn escaped(bytes: &[u8], i: usize) -> bool {
    bytes[..i].iter().rev().take_while(|&&c| c == b'\\').count() % 2 == 1
}

/// A name as a header line gives it: decoded when git quoted it.
fn git_name(text: &str) -> String {
    unquote(text).unwrap_or_else(|| text.to_owned())
}

/// A C-quoted name (`"caf\303\251"`) decoded, or `None` when `text` is not one.
fn unquote(text: &str) -> Option<String> {
    let inner = text.strip_prefix('"')?.strip_suffix('"')?;
    let mut out = Vec::new();
    let mut it = inner.bytes().peekable();
    while let Some(c) = it.next() {
        if c != b'\\' {
            out.push(c);
            continue;
        }
        let e = it.next()?;
        out.push(match e {
            b'a' => 7,
            b'b' => 8,
            b't' => b'\t',
            b'n' => b'\n',
            b'v' => 11,
            b'f' => 12,
            b'r' => b'\r',
            b'0'..=b'7' => {
                let mut v = u32::from(e - b'0');
                for _ in 0..2 {
                    match it.peek() {
                        Some(d @ b'0'..=b'7') => {
                            v = v * 8 + u32::from(d - b'0');
                            it.next();
                        }
                        _ => break,
                    }
                }
                u8::try_from(v).ok()?
            }
            other => other,
        });
    }
    Some(String::from_utf8_lossy(&out).into_owned())
}

/// `text`, a pull request's unified diff as `gh pr diff` prints it, as the
/// Pull requests tab's answer. `more` says `gh` printed more than was read:
/// the last section, which the cap cut, is dropped and named. The files come
/// from the sections' headers, in path order, capped at `CHANGES_LIMIT`; the
/// patch spends `PATCH_BUDGET` on their sections in that order, and names
/// what it leaves out as `changed_files` does. A section whose path git
/// quoted (a tab, a `"`, a `\`) is not listed.
pub(crate) fn pr_changes_of(text: &str, more: bool) -> PrChanges {
    let mut parts = split_sections(text);
    let cut = if more { parts.pop() } else { None };
    let mut all: Vec<(ChangedFile, Result<&str, SkipReason>)> = parts
        .into_iter()
        .filter_map(|s| {
            let path = pr_section_path(s)?;
            let (status, from) = section_status(s);
            let file = ChangedFile { path, status, from };
            Some((file, tracked_reason(s).map_or(Ok(s), Err)))
        })
        .collect();
    if let Some(s) = cut
        && let Some(path) = pr_section_path(s)
    {
        let (status, from) = section_status(s);
        let reason = if s.len() > PATCH_FILE_LIMIT {
            SkipReason::TooLarge
        } else {
            SkipReason::Budget
        };
        all.push((ChangedFile { path, status, from }, Err(reason)));
    }
    all.sort_by(|a, b| a.0.path.cmp(&b.0.path));
    let truncated = all.len().saturating_sub(CHANGES_LIMIT);
    all.truncate(CHANGES_LIMIT);
    let mut patch = String::new();
    let mut skipped = Vec::new();
    let mut spent = false;
    for (f, section) in &all {
        let reason = match section {
            Err(reason) => Some(*reason),
            Ok(s) if !spent && s.len() <= PATCH_BUDGET - patch.len() => {
                patch.push_str(s);
                None
            }
            Ok(_) => {
                spent = true;
                Some(SkipReason::Budget)
            }
        };
        if let Some(reason) = reason {
            skipped.push(Skipped {
                path: f.path.clone(),
                reason,
            });
        }
    }
    PrChanges {
        files: all.into_iter().map(|(f, _)| f).collect(),
        truncated,
        patch,
        skipped,
        partial: more,
    }
}

/// The changes of the PR at `url`, from one fixed `gh pr diff --color=never --
/// <url>` run from `/` (never a shell; `gh` does not page into a pipe). Its
/// output is read through `capped_output` at `PATCH_BUDGET`, `gh` stopped past
/// it. A `gh` failure is its own message. The caller checks first that the
/// card holds `url` and that `gh` is logged in to its host.
pub(crate) fn pr_diff(gh: &Path, url: &str) -> Result<PrChanges, GitError> {
    let mut cmd = Command::new(gh);
    cmd.args(["pr", "diff", "--color=never", "--", url])
        .current_dir("/")
        .env("GH_PROMPT_DISABLED", "1");
    let (bytes, more) =
        capped_output(&mut cmd, PATCH_BUDGET).map_err(|e| GitError(e.to_string()))?;
    Ok(pr_changes_of(&String::from_utf8_lossy(&bytes), more))
}

/// The most bytes of `gh pr view --json body`'s output the daemon reads for a
/// PR's description.
pub(crate) const BODY_LIMIT: usize = 1024 * 1024;

/// The description of the PR at `url`, from one fixed `gh pr view --json body --
/// <url>` run from `/` (never a shell). Its output is read through `capped_output`
/// at `BODY_LIMIT`, `gh` stopped past it, and a longer one is refused rather than
/// cut (cut JSON does not parse). A `gh` failure is its own message. The caller
/// checks first that the card holds `url` and that `gh` is logged in to its host.
pub(crate) fn pr_body(gh: &Path, url: &str) -> Result<String, GitError> {
    #[derive(serde::Deserialize)]
    struct Body {
        #[serde(default)]
        body: Option<String>,
    }
    let mut cmd = Command::new(gh);
    cmd.args(["pr", "view", "--json", "body", "--", url])
        .current_dir("/")
        .env("GH_PROMPT_DISABLED", "1");
    let (bytes, more) = capped_output(&mut cmd, BODY_LIMIT).map_err(|e| GitError(e.to_string()))?;
    if more {
        return Err(GitError("the description is over 1 MB".into()));
    }
    let parsed: Body = serde_json::from_slice(&bytes)
        .map_err(|e| GitError(format!("gh pr view printed no description: {e}")))?;
    Ok(parsed.body.unwrap_or_default())
}

/// Merges the PR at `url` with a merge commit (`gh pr merge --merge -- <url>`),
/// fixed argv from no repo, never a shell, prompts off. `gh`'s own stderr is the
/// error (a draft, failing checks, a branch rule, a conflict).
pub(crate) fn pr_merge(gh: &Path, url: &str) -> Result<(), GitError> {
    let mut cmd = Command::new(gh);
    cmd.args(["pr", "merge", "--merge", "--", url])
        .current_dir("/")
        .env("GH_PROMPT_DISABLED", "1");
    let out = cmd
        .output()
        .map_err(|e| GitError(format!("could not run gh: {e}")))?;
    if out.status.success() {
        return Ok(());
    }
    let msg = String::from_utf8_lossy(&out.stderr).trim().to_owned();
    Err(GitError(if msg.is_empty() {
        "gh pr merge failed".into()
    } else {
        msg
    }))
}

/// Where worktree cards' checkouts live: beside the database, as an
/// absolute path even when `TABSH_DB` is relative, so a card's worktree
/// never lands under some session's cwd (#269).
pub(crate) fn worktrees_dir(db_path: &str) -> PathBuf {
    if db_path == ":memory:" {
        return std::env::temp_dir().join("tabsh-memory-worktrees");
    }
    let dir = match Path::new(db_path)
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
    {
        Some(p) => p.join("worktrees"),
        None => PathBuf::from("worktrees"),
    };
    std::path::absolute(&dir).unwrap_or(dir)
}

/// Removes a worktree this daemon just created (rollback): the worktree,
/// then its branch. Used only for artifacts `create_worktree` made.
pub(crate) fn remove_created_worktree(
    repo_root: &Path,
    worktree: &Path,
    branch: &str,
) -> Result<(), GitError> {
    let root_s = repo_root.to_string_lossy().into_owned();
    let wt_s = worktree.to_string_lossy().into_owned();
    if worktree.exists()
        && run_git(&["-C", &root_s, "worktree", "remove", "--force", &wt_s]).is_err()
    {
        std::fs::remove_dir_all(worktree)
            .map_err(|e| GitError(format!("could not remove {}: {e}", worktree.display())))?;
        run_git(&["-C", &root_s, "worktree", "prune"])?;
    }
    if !run_git(&["-C", &root_s, "branch", "--list", branch])?.is_empty() {
        run_git(&["-C", &root_s, "branch", "-D", branch])?;
    }
    Ok(())
}

/// Why a worktree was kept instead of removed.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum KeepReason {
    LocalChanges,
    SessionActive,
    NotTabshManaged,
}

impl KeepReason {
    pub(crate) fn as_str(self) -> &'static str {
        match self {
            Self::LocalChanges => "kept: local changes",
            Self::SessionActive => "kept: session active",
            Self::NotTabshManaged => "kept: not tabsh-managed",
        }
    }
}

/// The cleanup gate's pure decision: remove only when managed, idle, and clean.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum CleanupDecision {
    Remove,
    Keep(KeepReason),
}

/// True when `worktree_path` is the managed root, including after
/// canonicalize so `/var` vs `/private/var` (and relative vs absolute) match.
pub(crate) fn same_managed_path(worktree_path: &Path, managed_root: &Path) -> bool {
    if worktree_path == managed_root {
        return true;
    }
    match (
        std::fs::canonicalize(worktree_path),
        std::fs::canonicalize(managed_root),
    ) {
        (Ok(a), Ok(b)) => a == b,
        _ => false,
    }
}

/// Pure cleanup gate. `managed_root` is `{data_dir}/worktrees/{id}`; a path
/// that is not that directory is not tabsh-managed. `active` is re-checked
/// under the session's starting turn after stop (a restart race keeps it).
pub(crate) fn cleanup_decision(
    dirty: bool,
    active: bool,
    has_worktree: bool,
    worktree_path: &Path,
    managed_root: &Path,
) -> CleanupDecision {
    if !has_worktree {
        return CleanupDecision::Keep(KeepReason::NotTabshManaged);
    }
    if !same_managed_path(worktree_path, managed_root) {
        return CleanupDecision::Keep(KeepReason::NotTabshManaged);
    }
    if active {
        return CleanupDecision::Keep(KeepReason::SessionActive);
    }
    if dirty {
        return CleanupDecision::Keep(KeepReason::LocalChanges);
    }
    CleanupDecision::Remove
}

/// `git status --porcelain`: tracked or untracked changes are dirty;
/// ignored files do not count.
pub(crate) fn worktree_dirty(worktree: &Path) -> Result<bool, GitError> {
    let wt_s = worktree.to_string_lossy().into_owned();
    let out = run_git(&["-C", &wt_s, "status", "--porcelain"])?;
    Ok(!out.is_empty())
}

/// Removes a tabsh-managed worktree without `--force`, then prunes.
/// The branch is kept. A dirty tree fails and is left in place.
pub(crate) fn remove_worktree(repo_root: &Path, worktree: &Path) -> Result<(), GitError> {
    let root_s = repo_root.to_string_lossy().into_owned();
    let wt_s = worktree.to_string_lossy().into_owned();
    run_git(&["-C", &root_s, "worktree", "remove", &wt_s])?;
    run_git(&["-C", &root_s, "worktree", "prune"])?;
    Ok(())
}

/// Recreates `{worktree}` on `branch` when the directory is gone. The
/// branch must already exist (cleanup keeps it). A missing repo or branch
/// is a typed error — never a fallback checkout elsewhere.
pub(crate) fn ensure_worktree(
    repo_root: &Path,
    worktree: &Path,
    branch: &str,
) -> Result<(), GitError> {
    if !valid_branch(branch) {
        return Err(GitError(format!("invalid branch name: {branch}")));
    }
    if !repo_root.is_dir() {
        return Err(GitError(format!(
            "repo missing: {} no longer resolves",
            repo_root.display()
        )));
    }
    if worktree.is_dir() {
        return Ok(());
    }
    let root_s = repo_root.to_string_lossy().into_owned();
    if run_git(&["-C", &root_s, "branch", "--list", branch])?.is_empty() {
        return Err(GitError(format!(
            "branch missing: {branch} is gone; cannot recreate the worktree"
        )));
    }
    if let Some(parent) = worktree.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| GitError(format!("could not create {}: {e}", parent.display())))?;
    }
    let wt_s = worktree.to_string_lossy().into_owned();
    run_git(&["-C", &root_s, "worktree", "add", "--", &wt_s, branch])?;
    Ok(())
}

pub(crate) fn create_worktree(
    repo_root: &Path,
    worktree: &Path,
    branch: &str,
    base: &str,
) -> Result<(), GitError> {
    if !valid_branch(branch) || !valid_branch(base) {
        return Err(GitError(format!("invalid branch name: {branch} or {base}")));
    }
    // Refuse to touch anything that already exists: cleanup below may only
    // remove what this call creates.
    if worktree.exists() {
        return Err(GitError(format!(
            "worktree path {} already exists",
            worktree.display()
        )));
    }
    let root_s = repo_root.to_string_lossy().into_owned();
    if !run_git(&["-C", &root_s, "branch", "--list", branch])?.is_empty() {
        return Err(GitError(format!("branch {branch} already exists")));
    }
    if let Some(parent) = worktree.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| GitError(format!("could not create {}: {e}", parent.display())))?;
    }
    let wt_s = worktree.to_string_lossy().into_owned();
    // `--` keeps the path and base positional even if a value looks like a flag.
    match run_git(&[
        "-C", &root_s, "worktree", "add", "-b", branch, "--", &wt_s, base,
    ]) {
        Ok(_) => Ok(()),
        Err(e) => {
            // Remove any partial worktree and branch this attempt created.
            let cleanup = remove_created_worktree(repo_root, worktree, branch);
            match cleanup {
                Ok(()) => Err(e),
                Err(c) => Err(GitError(format!("{e}; cleanup failed: {c}"))),
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn git(dir: &Path, args: &[&str]) {
        let out = Command::new("git")
            .args(args)
            .current_dir(dir)
            .output()
            .unwrap();
        assert!(
            out.status.success(),
            "git {:?}: {}",
            args,
            String::from_utf8_lossy(&out.stderr)
        );
    }
    fn make_repo() -> PathBuf {
        let dir = crate::test_support::scratch();
        git(&dir, &["init", "-q", "-b", "main"]);
        git(&dir, &["config", "user.email", "t@t.t"]);
        git(&dir, &["config", "user.name", "T"]);
        std::fs::write(dir.join("f.txt"), "hi\n").unwrap();
        git(&dir, &["add", "."]);
        git(&dir, &["commit", "-qm", "init"]);
        dir
    }
    fn cf(path: &str, status: &'static str, from: Option<&str>) -> ChangedFile {
        ChangedFile {
            path: path.into(),
            status,
            from: from.map(Into::into),
        }
    }
    #[test]
    fn name_status_z_maps_each_letter_to_one_of_four_statuses() {
        // NUL-separated: a rename and a copy carry two paths, the rest one.
        let raw = "A\0new.txt\0M\0src/a b.rs\0D\0gone.txt\0R087\0old.txt\0moved.txt\0\
                   C100\0src.txt\0copy.txt\0T\0link\0U\0clash\0";
        assert_eq!(
            parse_name_status(raw),
            vec![
                cf("new.txt", "A", None),
                cf("src/a b.rs", "M", None),
                cf("gone.txt", "D", None),
                cf("moved.txt", "R", Some("old.txt")),
                cf("copy.txt", "M", None),
                cf("link", "M", None),
                cf("clash", "M", None),
            ]
        );
        assert_eq!(parse_name_status(""), vec![]);
    }
    #[test]
    fn untracked_z_lists_each_path_as_added_even_with_odd_names() {
        assert_eq!(
            parse_untracked("a.txt\0dir/b c.txt\0 lead\0\u{e9}.txt\0"),
            vec![
                cf("a.txt", "A", None),
                cf("dir/b c.txt", "A", None),
                cf(" lead", "A", None),
                cf("\u{e9}.txt", "A", None),
            ]
        );
    }
    #[test]
    fn cap_changes_keeps_the_limit_in_path_order_and_counts_the_rest() {
        let files: Vec<ChangedFile> = (0..CHANGES_LIMIT + 3)
            .rev()
            .map(|i| cf(&format!("f{i:04}"), "A", None))
            .collect();
        let (kept, left_out) = cap_changes(files);
        assert_eq!(kept.len(), CHANGES_LIMIT);
        assert_eq!(left_out, 3);
        assert_eq!(kept[0].path, "f0000");
        assert_eq!(
            kept[CHANGES_LIMIT - 1].path,
            format!("f{:04}", CHANGES_LIMIT - 1)
        );
        let (all, none) = cap_changes(vec![cf("a", "A", None)]);
        assert_eq!((all.len(), none), (1, 0));
    }
    #[test]
    fn changed_files_lists_committed_edited_deleted_renamed_and_untracked() {
        let repo = make_repo();
        // On main when the branch leaves it: the base has them.
        std::fs::write(repo.join("staged-gone.txt"), "s\n").unwrap();
        std::fs::write(repo.join("plain-gone.txt"), "p\n").unwrap();
        std::fs::write(repo.join("old.txt"), "a long enough body\nto be a rename\n").unwrap();
        git(&repo, &["add", "."]);
        git(&repo, &["commit", "-qm", "more"]);
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/x", "main").unwrap();
        // Then main moves on without the branch: its new file is not the branch's change.
        std::fs::write(repo.join("main-only.txt"), "m\n").unwrap();
        git(&repo, &["add", "."]);
        git(&repo, &["commit", "-qm", "main moves"]);
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        // Committed on the branch, so it differs from the base.
        std::fs::write(wt.join("committed.txt"), "c\n").unwrap();
        git(&wt, &["add", "committed.txt"]);
        git(&wt, &["commit", "-qm", "c"]);
        // Uncommitted: an edit, a staged delete, a plain delete, a rename, an edit of a
        // file the branch added, and untracked files.
        std::fs::write(wt.join("f.txt"), "hi\nedited\n").unwrap();
        git(&wt, &["rm", "-q", "staged-gone.txt"]);
        std::fs::remove_file(wt.join("plain-gone.txt")).unwrap();
        git(&wt, &["mv", "old.txt", "new.txt"]);
        std::fs::write(wt.join("committed.txt"), "c\nmore\n").unwrap();
        std::fs::write(wt.join("loose.txt"), "u\n").unwrap();
        std::fs::write(wt.join(".gitignore"), "ignored.txt\n").unwrap();
        std::fs::write(wt.join("ignored.txt"), "x\n").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        assert_eq!(c.base, "origin/main");
        assert_eq!(c.truncated, 0);
        assert_eq!(
            c.files,
            vec![
                cf(".gitignore", "A", None),
                cf("committed.txt", "A", None),
                cf("f.txt", "M", None),
                cf("loose.txt", "A", None),
                cf("new.txt", "R", Some("old.txt")),
                cf("plain-gone.txt", "D", None),
                cf("staged-gone.txt", "D", None),
            ]
        );
    }
    /// A repo with a branch worktree `wt` (made from `main` with `origin/main` set), for
    /// the patch tests.
    fn repo_and_worktree(prep: impl FnOnce(&Path)) -> (PathBuf, PathBuf) {
        let repo = make_repo();
        prep(&repo);
        git(&repo, &["add", "."]);
        git(&repo, &["commit", "-qm", "base", "--allow-empty"]);
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/p", "main").unwrap();
        (repo, wt)
    }
    /// The sections of a patch, each without its leading `diff --git `.
    fn sections(patch: &str) -> Vec<&str> {
        let mut starts: Vec<usize> = patch
            .match_indices("diff --git ")
            .map(|(i, _)| i)
            .filter(|&i| i == 0 || patch.as_bytes()[i - 1] == b'\n')
            .collect();
        starts.push(patch.len());
        starts
            .windows(2)
            .map(|w| &patch[w[0] + "diff --git ".len()..w[1]])
            .collect()
    }
    #[test]
    fn the_patch_holds_each_tracked_files_diff_in_path_order() {
        let (repo, wt) = repo_and_worktree(|r| {
            std::fs::write(r.join("plain-gone.txt"), "p\n").unwrap();
            std::fs::write(r.join("old.txt"), "a long enough body\nto be a rename\n").unwrap();
        });
        std::fs::write(wt.join("committed.txt"), "c\n").unwrap();
        git(&wt, &["add", "committed.txt"]);
        git(&wt, &["commit", "-qm", "c"]);
        std::fs::write(wt.join("f.txt"), "hi\nedited\n").unwrap();
        std::fs::remove_file(wt.join("plain-gone.txt")).unwrap();
        git(&wt, &["mv", "old.txt", "new.txt"]);
        std::fs::write(wt.join("loose.txt"), "u\n").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        let heads: Vec<&str> = sections(&c.patch)
            .into_iter()
            .map(|s| s.lines().next().unwrap())
            .collect();
        assert_eq!(
            heads,
            vec![
                "a/committed.txt b/committed.txt",
                "a/f.txt b/f.txt",
                "a/loose.txt b/loose.txt",
                "a/old.txt b/new.txt",
                "a/plain-gone.txt b/plain-gone.txt",
            ]
        );
        assert!(c.patch.contains("\nnew file mode 100644\n"));
        assert!(
            c.patch.contains("\n@@ -1 +1,2 @@\n hi\n+edited\n"),
            "{}",
            c.patch
        );
        assert!(
            c.patch
                .contains("\nrename from old.txt\nrename to new.txt\n")
        );
        assert!(c.patch.contains("\ndeleted file mode 100644\n"));
        // An untracked file has its section too, among the others in path order.
        assert!(c.patch.contains("\n+++ b/loose.txt\n@@ -0,0 +1 @@\n+u\n"));
    }
    #[test]
    fn a_changed_line_that_mentions_a_diff_header_does_not_split_its_file() {
        let (repo, wt) = repo_and_worktree(|r| {
            std::fs::write(r.join("doc.txt"), "x\n").unwrap();
            std::fs::write(r.join("zzz.txt"), "z\n").unwrap();
        });
        // Added lines holding the header text, mid-line and as a whole line.
        std::fs::write(
            wt.join("doc.txt"),
            "x\nsee diff --git a/zzz.txt b/zzz.txt now\ndiff --git a/forged b/forged\nlast\n",
        )
        .unwrap();
        std::fs::write(wt.join("zzz.txt"), "z\nmore\n").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        let parts = sections(&c.patch);
        let heads: Vec<&str> = parts.iter().map(|s| s.lines().next().unwrap()).collect();
        assert_eq!(
            heads,
            vec!["a/doc.txt b/doc.txt", "a/zzz.txt b/zzz.txt"],
            "{}",
            c.patch
        );
        // doc.txt's section keeps every added line, to its last.
        assert!(parts[0].contains("\n+see diff --git a/zzz.txt b/zzz.txt now\n"));
        assert!(parts[0].contains("\n+diff --git a/forged b/forged\n"));
        assert!(parts[0].trim_end().ends_with("+last"), "{}", parts[0]);
        assert!(parts[1].trim_end().ends_with("+more"));
    }
    #[test]
    fn the_patch_does_not_depend_on_the_users_diff_config() {
        let (repo, wt) =
            repo_and_worktree(|r| std::fs::write(r.join("f.txt"), "a\n\nb\n").unwrap());
        for (key, value) in [
            ("diff.noprefix", "true"),
            ("diff.mnemonicPrefix", "true"),
            ("diff.suppressBlankEmpty", "true"),
        ] {
            git(&repo, &["config", key, value]);
        }
        std::fs::write(wt.join("f.txt"), "a\n\nb\nc\n").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        // The a/ and b/ prefixes, and a blank context line written as a lone space.
        assert!(
            c.patch.starts_with("diff --git a/f.txt b/f.txt\n"),
            "{}",
            c.patch
        );
        assert!(c.patch.contains("\n a\n \n b\n+c\n"), "{:?}", c.patch);
    }
    #[test]
    fn git_runs_no_driver_the_repo_names_to_make_the_patch() {
        use std::os::unix::fs::PermissionsExt;
        let (repo, wt) = repo_and_worktree(|_| {});
        let dir = crate::test_support::scratch();
        let script = |name: &str| {
            let marker = dir.join(format!("{name}.ran"));
            let path = dir.join(format!("{name}.sh"));
            std::fs::write(
                &path,
                format!(
                    "#!/bin/sh\ntouch {}\ncat \"$1\" 2>/dev/null\n",
                    marker.display()
                ),
            )
            .unwrap();
            std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o755)).unwrap();
            (path, marker)
        };
        let (ext, ext_ran) = script("ext");
        let (conv, conv_ran) = script("textconv");
        let (fsm, fsm_ran) = script("fsmonitor");
        git(&repo, &["config", "diff.external", ext.to_str().unwrap()]);
        git(
            &repo,
            &["config", "diff.marker.textconv", conv.to_str().unwrap()],
        );
        git(&repo, &["config", "core.fsmonitor", fsm.to_str().unwrap()]);
        std::fs::write(wt.join(".gitattributes"), "*.txt diff=marker\n").unwrap();
        std::fs::write(wt.join("f.txt"), "hi\nedited\n").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        // The diff is made (so the drivers had their chance to run)...
        assert!(c.patch.contains("\n+edited\n"), "{}", c.patch);
        // ...and none of them did.
        for ran in [ext_ran, conv_ran, fsm_ran] {
            assert!(!ran.exists(), "{} ran", ran.display());
        }
    }
    #[test]
    fn capped_output_returns_what_a_short_command_printed_whole() {
        let (bytes, more) = capped_output(Command::new("echo").arg("hi"), 1000).unwrap();
        assert_eq!((bytes.as_slice(), more), (&b"hi\n"[..], false));
    }
    #[test]
    fn capped_output_stops_a_command_that_never_ends() {
        let (tx, rx) = std::sync::mpsc::channel();
        std::thread::spawn(move || {
            tx.send(capped_output(&mut Command::new("yes"), 1000))
                .unwrap();
        });
        // `yes` prints forever: only a reader that stops it (and waits for it) returns.
        let (bytes, more) = rx
            .recv_timeout(std::time::Duration::from_secs(10))
            .expect("capped_output did not return")
            .unwrap();
        assert_eq!((bytes.len(), more), (1000, true));
    }
    #[test]
    fn a_patch_over_the_budget_keeps_the_whole_sections_that_fit_and_no_more() {
        let (repo, wt) = repo_and_worktree(|r| {
            for i in 0..30 {
                std::fs::write(r.join(format!("big{i:02}.txt")), "base\n").unwrap();
            }
        });
        // About 100 KB of new lines in each of 30 files: 3 MB in all, none over a file's own limit.
        let body = "x".repeat(79) + "\n";
        for i in 0..30 {
            let mut text = String::from("base\n");
            text.push_str(&body.repeat(1300));
            text.push_str(&format!("END big{i:02}\n"));
            std::fs::write(wt.join(format!("big{i:02}.txt")), text).unwrap();
        }
        let c = changed_files(&repo, &wt).unwrap();
        assert_eq!(c.files.len(), 30);
        assert!(c.patch.len() <= 2 * 1024 * 1024, "{} bytes", c.patch.len());
        let kept = sections(&c.patch);
        assert!((15..30).contains(&kept.len()), "{} sections", kept.len());
        // The first ones in path order, each whole.
        for (i, s) in kept.iter().enumerate() {
            assert!(
                s.starts_with(&format!("a/big{i:02}.txt b/big{i:02}.txt\n")),
                "section {i}"
            );
            assert!(
                s.trim_end().ends_with(&format!("+END big{i:02}")),
                "section {i} is cut"
            );
        }
        // Every file after them, the one the cap cut included, is named as past the budget.
        let want: Vec<(String, SkipReason)> = (kept.len()..30)
            .map(|i| (format!("big{i:02}.txt"), SkipReason::Budget))
            .collect();
        let got: Vec<(String, SkipReason)> = c
            .skipped
            .iter()
            .map(|s| (s.path.clone(), s.reason))
            .collect();
        assert_eq!(got, want);
    }
    #[test]
    fn a_single_changed_file_of_3_mb_gives_no_cut_section_and_a_small_answer() {
        let (repo, wt) =
            repo_and_worktree(|r| std::fs::write(r.join("huge.txt"), "base\n").unwrap());
        let line = "y".repeat(99) + "\n";
        std::fs::write(wt.join("huge.txt"), line.repeat(31_000)).unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        // Over the budget on its own: its section is dropped whole, not cut in half...
        assert_eq!(c.patch, "");
        // ...and the file is still named in the list, with its reason.
        assert_eq!(c.files, vec![cf("huge.txt", "M", None)]);
        assert_eq!(reasons(&c), [("huge.txt", SkipReason::TooLarge)]);
    }
    #[test]
    fn the_patch_is_read_through_the_cap_whatever_git_is_run() {
        let (tx, rx) = std::sync::mpsc::channel();
        std::thread::spawn(move || {
            // A diff that never ends: only a reader with a cap, which stops it, returns.
            tx.send(patch_from(&mut Command::new("yes"), &[])).unwrap();
        });
        let patch = rx
            .recv_timeout(std::time::Duration::from_secs(10))
            .expect("patch_from did not return")
            .unwrap();
        assert!(patch.sections.is_empty() && patch.cut.is_none());
    }
    /// A FIFO, a socket and a symlink in `dir`, as `ls-files --others` lists them.
    fn mkfifo(path: &Path) {
        let out = Command::new("mkfifo").arg(path).output().unwrap();
        assert!(out.status.success(), "mkfifo {}", path.display());
    }
    /// Runs `f` on another thread and waits up to 10 s: a regression that opens a FIFO
    /// blocks forever, and this fails the test instead of hanging the run.
    fn within_ten_seconds<T: Send + 'static>(f: impl FnOnce() -> T + Send + 'static) -> T {
        let (tx, rx) = std::sync::mpsc::channel();
        std::thread::spawn(move || tx.send(f()).unwrap());
        rx.recv_timeout(std::time::Duration::from_secs(10))
            .expect("did not return (it blocked)")
    }
    #[test]
    fn classify_names_a_symlink_a_fifo_a_socket_and_a_directory_as_not_a_file() {
        let dir = crate::test_support::scratch();
        // A link to a file outside the folder: its own metadata, not the target's.
        let outside = crate::test_support::scratch().join("secret.txt");
        std::fs::write(&outside, "secret\n").unwrap();
        std::os::unix::fs::symlink(&outside, dir.join("link")).unwrap();
        mkfifo(&dir.join("pipe"));
        let _socket = std::os::unix::net::UnixListener::bind(dir.join("sock")).unwrap();
        std::fs::create_dir(dir.join("nested")).unwrap();
        for name in ["link", "pipe", "sock", "nested"] {
            let meta = std::fs::symlink_metadata(dir.join(name)).unwrap();
            assert_eq!(classify(&meta), Some(SkipReason::NotAFile), "{name}");
        }
    }
    #[test]
    fn a_device_is_not_a_file_and_is_never_read() {
        // /dev/null is a character device: it reads as empty, so only its kind names it.
        let meta = std::fs::symlink_metadata("/dev/null").unwrap();
        assert_eq!(classify(&meta), Some(SkipReason::NotAFile));
        assert_eq!(
            untracked_section(Path::new("/dev"), "null", PATCH_BUDGET),
            Untracked::Skipped(SkipReason::NotAFile)
        );
    }
    #[test]
    fn classify_names_a_file_over_the_limit_too_large_and_lets_a_regular_one_through() {
        let dir = crate::test_support::scratch();
        let sized = |name: &str, len: usize| {
            let file = std::fs::File::create(dir.join(name)).unwrap();
            file.set_len(len as u64).unwrap(); // sparse: quick
            classify(&std::fs::symlink_metadata(dir.join(name)).unwrap())
        };
        assert_eq!(sized("big", 300 * 1024), Some(SkipReason::TooLarge));
        assert_eq!(
            sized("one-over", PATCH_FILE_LIMIT + 1),
            Some(SkipReason::TooLarge)
        );
        assert_eq!(sized("at-limit", PATCH_FILE_LIMIT), None);
        // The limit is 256 KB: 262,144 bytes is in, one more is out.
        assert_eq!(sized("lit-at", 262_144), None);
        assert_eq!(sized("lit-over", 262_145), Some(SkipReason::TooLarge));
        assert_eq!(sized("small", 12), None);
        assert_eq!(sized("empty", 0), None);
    }
    #[test]
    fn an_untracked_fifo_is_named_not_opened() {
        let dir = crate::test_support::scratch();
        mkfifo(&dir.join("pipe"));
        // Opening a FIFO to read blocks until someone writes: only a writer that looks at
        // the file's kind first returns.
        let d = dir.clone();
        let got = within_ten_seconds(move || untracked_section(&d, "pipe", PATCH_BUDGET));
        assert_eq!(got, Untracked::Skipped(SkipReason::NotAFile));
    }
    #[test]
    fn an_untracked_file_is_written_as_an_all_added_section() {
        let dir = crate::test_support::scratch();
        std::fs::write(dir.join("two.txt"), "one\ntwo\n").unwrap();
        std::fs::write(dir.join("no-eol.txt"), "a\nb").unwrap();
        std::fs::write(dir.join("empty.txt"), "").unwrap();
        std::fs::write(dir.join("sp ace.txt"), "x\n").unwrap();
        let section = |p: &str| match untracked_section(&dir, p, PATCH_BUDGET) {
            Untracked::Section(s) => s,
            other => panic!("{p}: {other:?}"),
        };
        assert_eq!(
            section("two.txt"),
            "diff --git a/two.txt b/two.txt\nnew file mode 100644\n--- /dev/null\n+++ b/two.txt\n@@ -0,0 +1,2 @@\n+one\n+two\n"
        );
        assert_eq!(
            section("no-eol.txt"),
            "diff --git a/no-eol.txt b/no-eol.txt\nnew file mode 100644\n--- /dev/null\n+++ b/no-eol.txt\n@@ -0,0 +1,2 @@\n+a\n+b\n\\ No newline at end of file\n"
        );
        assert_eq!(
            section("empty.txt"),
            "diff --git a/empty.txt b/empty.txt\nnew file mode 100644\n"
        );
        assert!(section("sp ace.txt").starts_with("diff --git a/sp ace.txt b/sp ace.txt\n"));
        // Gone, or a name a header can't hold: no section, no reason.
        assert_eq!(
            untracked_section(&dir, "missing.txt", PATCH_BUDGET),
            Untracked::Nothing
        );
        for odd in ["tab\there", "quo\"te", "back\\slash"] {
            std::fs::write(dir.join(odd), "x\n").unwrap();
            assert_eq!(
                untracked_section(&dir, odd, PATCH_BUDGET),
                Untracked::Nothing,
                "{odd}"
            );
        }
    }
    #[test]
    fn the_patch_has_a_section_for_an_added_a_deleted_a_renamed_and_an_untracked_file() {
        let (repo, wt) = repo_and_worktree(|r| {
            std::fs::write(r.join("gone.txt"), "bye\nnow\n").unwrap();
            std::fs::write(r.join("old.txt"), "a long enough body\nto be a rename\n").unwrap();
        });
        std::fs::write(wt.join("added.txt"), "new\nfile\n").unwrap();
        git(&wt, &["add", "added.txt"]);
        git(&wt, &["commit", "-qm", "added"]);
        std::fs::remove_file(wt.join("gone.txt")).unwrap();
        git(&wt, &["mv", "old.txt", "renamed.txt"]);
        std::fs::write(wt.join("loose.txt"), "u1\nu2\n").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        let parts = sections(&c.patch);
        let by = |head: &str| {
            parts
                .iter()
                .find(|s| s.starts_with(head))
                .unwrap_or_else(|| panic!("no section {head}: {}", c.patch))
        };
        let lines = |s: &str| -> Vec<String> {
            s.lines()
                .skip_while(|l| !l.starts_with("@@"))
                .skip(1)
                .map(str::to_owned)
                .collect()
        };
        assert_eq!(lines(by("a/added.txt b/added.txt\n")), ["+new", "+file"]);
        assert_eq!(lines(by("a/gone.txt b/gone.txt\n")), ["-bye", "-now"]);
        assert_eq!(lines(by("a/loose.txt b/loose.txt\n")), ["+u1", "+u2"]);
        // A rename with no edits: its header, and not one line.
        let renamed = by("a/old.txt b/renamed.txt\n");
        assert!(renamed.contains("\nrename from old.txt\nrename to renamed.txt\n"));
        assert!(!renamed.contains("@@"), "{renamed}");
        let heads: Vec<&str> = parts.iter().map(|s| s.lines().next().unwrap()).collect();
        assert_eq!(
            heads,
            [
                "a/added.txt b/added.txt",
                "a/gone.txt b/gone.txt",
                "a/loose.txt b/loose.txt",
                "a/old.txt b/renamed.txt",
            ],
            "tracked and untracked sections are in path order together"
        );
        assert_eq!(c.skipped, vec![]);
    }
    #[test]
    fn of_502_changed_files_the_sections_are_the_first_500_in_path_order() {
        let (repo, wt) = repo_and_worktree(|_| {});
        // Untracked, written out of order, with one tracked edit among them.
        for i in (0..501).rev() {
            std::fs::write(wt.join(format!("n{i:04}.txt")), "x\n").unwrap();
        }
        std::fs::write(wt.join("f.txt"), "hi\nedited\n").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        // 502 files in all: f.txt and n0000 to n0500.
        assert_eq!(c.files.len(), 500);
        assert_eq!(c.truncated, 2);
        let heads: Vec<String> = sections(&c.patch)
            .iter()
            .map(|s| s.lines().next().unwrap().to_owned())
            .collect();
        let want: Vec<String> = c
            .files
            .iter()
            .map(|f| format!("a/{0} b/{0}", f.path))
            .collect();
        assert_eq!(heads, want);
        assert_eq!(heads[0], "a/f.txt b/f.txt");
        assert_eq!(heads[499], "a/n0498.txt b/n0498.txt");
    }
    #[test]
    fn an_untracked_symlink_and_nested_repo_are_named_and_have_no_lines() {
        let (repo, wt) = repo_and_worktree(|_| {});
        let outside = crate::test_support::scratch().join("outside.txt");
        std::fs::write(&outside, "TOP SECRET\n").unwrap();
        std::os::unix::fs::symlink(&outside, wt.join("a-link")).unwrap();
        mkfifo(&wt.join("b-pipe"));
        let _socket = std::os::unix::net::UnixListener::bind(wt.join("c-sock")).unwrap();
        std::fs::create_dir(wt.join("d-nested")).unwrap();
        git(&wt.join("d-nested"), &["init", "-q"]);
        std::fs::write(wt.join("d-nested/in.txt"), "inside\n").unwrap();
        std::fs::write(wt.join("e-plain.txt"), "plain\n").unwrap();
        let (r, w) = (repo.clone(), wt.clone());
        let c = within_ten_seconds(move || changed_files(&r, &w).unwrap());
        let not_files: Vec<&str> = c.skipped.iter().map(|s| s.path.as_str()).collect();
        // A nested repository is listed by `ls-files --others` as `d-nested/`. A FIFO and
        // a socket are not listed at all (git only lists files, links and directories):
        // the writer's own FIFO test covers the one that could be swapped in after.
        assert_eq!(not_files, ["a-link", "d-nested/"]);
        assert!(c.skipped.iter().all(|s| s.reason == SkipReason::NotAFile));
        assert!(
            !c.files
                .iter()
                .any(|f| f.path == "b-pipe" || f.path == "c-sock")
        );
        // The listed files still name them; only the plain file has lines.
        assert_eq!(c.files.len(), 3);
        let heads: Vec<&str> = sections(&c.patch)
            .iter()
            .map(|s| s.lines().next().unwrap())
            .collect();
        assert_eq!(heads, ["a/e-plain.txt b/e-plain.txt"]);
        assert!(!c.patch.contains("TOP SECRET") && !c.patch.contains("inside"));
    }
    #[test]
    fn an_untracked_file_over_the_limit_is_named_too_large_and_never_read() {
        let (repo, wt) = repo_and_worktree(|_| {});
        let big = std::fs::File::create(wt.join("big.bin")).unwrap();
        big.set_len(300 * 1024).unwrap();
        std::fs::write(wt.join("small.txt"), "s\n").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        assert_eq!(
            c.skipped,
            vec![Skipped {
                path: "big.bin".into(),
                reason: SkipReason::TooLarge
            }]
        );
        assert!(!c.patch.contains("big.bin"), "{}", c.patch);
        assert!(c.patch.contains("+++ b/small.txt\n"));
    }
    #[test]
    fn untracked_sections_are_read_within_the_budget_and_whole() {
        let (repo, wt) = repo_and_worktree(|_| {});
        // 12 files of about 200 KB: ten fit the 2 MB budget, the rest have no section.
        let line = "z".repeat(99) + "\n";
        for i in 0..12 {
            std::fs::write(wt.join(format!("u{i:02}.txt")), line.repeat(2000)).unwrap();
        }
        let c = changed_files(&repo, &wt).unwrap();
        assert_eq!(c.files.len(), 12);
        assert!(c.patch.len() <= PATCH_BUDGET, "{} bytes", c.patch.len());
        let kept = sections(&c.patch);
        assert_eq!(kept.len(), 10);
        for (i, s) in kept.iter().enumerate() {
            assert!(
                s.starts_with(&format!("a/u{i:02}.txt b/u{i:02}.txt\n")),
                "{i}"
            );
            assert_eq!(s.matches("\n+z").count(), 2000, "section {i} is whole");
        }
    }
    /// `n` bytes of numbered 99-character lines, ending in a newline.
    fn lines_of(n: usize, tag: &str) -> String {
        let line = |i: usize| format!("{tag}{i:05} {}\n", "x".repeat(90));
        let mut out = String::new();
        let mut i = 0;
        while out.len() < n {
            out.push_str(&line(i));
            i += 1;
        }
        out
    }
    fn reasons(c: &Changes) -> Vec<(&str, SkipReason)> {
        c.skipped
            .iter()
            .map(|s| (s.path.as_str(), s.reason))
            .collect()
    }
    #[test]
    fn a_changed_binary_file_is_named_binary_and_has_no_section() {
        let (repo, wt) = repo_and_worktree(|r| {
            std::fs::write(r.join("b-tracked.bin"), b"old\0bytes\n").unwrap();
        });
        // Tracked (edited), tracked (added) and untracked binaries, and one text file.
        std::fs::write(wt.join("b-tracked.bin"), b"new\0other bytes\n").unwrap();
        std::fs::write(wt.join("c-added.bin"), b"\0\x01\x02").unwrap();
        git(&wt, &["add", "c-added.bin"]);
        std::fs::write(wt.join("d-loose.bin"), b"\x89PNG\r\n\0\0data").unwrap();
        std::fs::write(wt.join("e-text.txt"), "hello\n").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        assert_eq!(
            reasons(&c),
            [
                ("b-tracked.bin", SkipReason::Binary),
                ("c-added.bin", SkipReason::Binary),
                ("d-loose.bin", SkipReason::Binary),
            ]
        );
        let heads: Vec<&str> = sections(&c.patch)
            .iter()
            .map(|s| s.lines().next().unwrap())
            .collect();
        assert_eq!(heads, ["a/e-text.txt b/e-text.txt"]);
        // The file list still names all four.
        assert_eq!(c.files.len(), 4);
    }
    #[test]
    fn a_changed_line_that_says_binary_files_does_not_make_its_file_binary() {
        let (repo, wt) = repo_and_worktree(|r| std::fs::write(r.join("t.txt"), "a\n").unwrap());
        std::fs::write(wt.join("t.txt"), "a\nBinary files a/x and b/x differ\n").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        assert_eq!(c.skipped, vec![]);
        assert!(c.patch.contains("\n+Binary files a/x and b/x differ\n"));
    }
    #[test]
    fn a_tracked_change_over_256_kb_is_named_too_large_and_a_smaller_one_is_shown() {
        let (repo, wt) = repo_and_worktree(|r| {
            std::fs::write(r.join("a-big.txt"), "base\n").unwrap();
            std::fs::write(r.join("b-fits.txt"), "base\n").unwrap();
        });
        std::fs::write(wt.join("a-big.txt"), lines_of(300_000, "big")).unwrap();
        std::fs::write(wt.join("b-fits.txt"), lines_of(240_000, "fit")).unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        assert_eq!(reasons(&c), [("a-big.txt", SkipReason::TooLarge)]);
        let heads: Vec<&str> = sections(&c.patch)
            .iter()
            .map(|s| s.lines().next().unwrap())
            .collect();
        assert_eq!(heads, ["a/b-fits.txt b/b-fits.txt"]);
        // Whole, and itself under the limit.
        assert!(c.patch.len() < PATCH_FILE_LIMIT, "{}", c.patch.len());
        assert_eq!(
            c.patch.matches("\n+fit").count(),
            lines_of(240_000, "fit").lines().count()
        );
    }
    #[test]
    fn files_past_the_budget_are_named_in_path_order_tracked_and_untracked_together() {
        // 12 files with a patch of about 200 KB each, a tracked one and an untracked one in
        // turn by path: the first ten fit in 2 MB, the last two do not.
        let (repo, wt) = repo_and_worktree(|r| {
            for i in (0..12).step_by(2) {
                std::fs::write(r.join(format!("f{i:02}.txt")), "base\n").unwrap();
            }
        });
        for i in 0..12 {
            // Even ones edit a tracked file, odd ones are new untracked files.
            let text = lines_of(200_000, &format!("f{i:02}-"));
            std::fs::write(wt.join(format!("f{i:02}.txt")), text).unwrap();
        }
        let c = changed_files(&repo, &wt).unwrap();
        assert_eq!(c.files.len(), 12);
        let heads: Vec<String> = sections(&c.patch)
            .iter()
            .map(|s| s.lines().next().unwrap().to_owned())
            .collect();
        let want: Vec<String> = (0..10)
            .map(|i| format!("a/f{i:02}.txt b/f{i:02}.txt"))
            .collect();
        assert_eq!(heads, want);
        assert!(c.patch.len() <= PATCH_BUDGET);
        assert_eq!(
            reasons(&c),
            [
                ("f10.txt", SkipReason::Budget),
                ("f11.txt", SkipReason::Budget)
            ]
        );
    }
    #[test]
    fn after_the_budget_is_spent_an_untracked_link_is_still_named_not_a_file() {
        let (repo, wt) = repo_and_worktree(|_| {});
        for i in 0..12 {
            std::fs::write(wt.join(format!("u{i:02}.txt")), lines_of(200_000, "u")).unwrap();
        }
        std::os::unix::fs::symlink("/etc/hosts", wt.join("zz-link")).unwrap();
        let big = std::fs::File::create(wt.join("zz-big")).unwrap();
        big.set_len(300 * 1024).unwrap();
        std::fs::write(wt.join("zz-small.txt"), "s\n").unwrap();
        std::fs::write(wt.join("zz-small.bin"), b"\0png").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        assert_eq!(
            reasons(&c),
            [
                ("u10.txt", SkipReason::Budget),
                ("u11.txt", SkipReason::Budget),
                ("zz-big", SkipReason::TooLarge),
                ("zz-link", SkipReason::NotAFile),
                ("zz-small.bin", SkipReason::Binary),
                ("zz-small.txt", SkipReason::Budget),
            ]
        );
    }
    #[test]
    fn an_untracked_file_is_not_read_when_the_room_left_is_smaller_than_it() {
        let dir = crate::test_support::scratch();
        std::fs::write(dir.join("t.txt"), "twelve bytes").unwrap();
        // Over the room: named without opening it (a FIFO-free proof: it is a plain file, so
        // only the length can have decided).
        assert_eq!(
            untracked_section(&dir, "t.txt", 11),
            Untracked::Skipped(SkipReason::Budget)
        );
        assert!(matches!(
            untracked_section(&dir, "t.txt", 12),
            Untracked::Section(_)
        ));
        // A binary file costs the budget nothing, so no room left still names it binary.
        std::fs::write(dir.join("b.bin"), b"\0\x01 plenty of bytes").unwrap();
        assert_eq!(
            untracked_section(&dir, "b.bin", 0),
            Untracked::Skipped(SkipReason::Binary)
        );
    }
    #[test]
    fn an_untracked_file_with_a_nul_byte_in_its_first_8000_bytes_is_binary() {
        let dir = crate::test_support::scratch();
        let mut late = vec![b'a'; 9000];
        late.push(0);
        std::fs::write(dir.join("early.bin"), b"abc\0def").unwrap();
        std::fs::write(dir.join("late.txt"), &late).unwrap();
        assert_eq!(
            untracked_section(&dir, "early.bin", PATCH_BUDGET),
            Untracked::Skipped(SkipReason::Binary)
        );
        // Like git, only the start is looked at.
        assert!(matches!(
            untracked_section(&dir, "late.txt", PATCH_BUDGET),
            Untracked::Section(_)
        ));
    }
    #[test]
    fn changed_files_with_nothing_changed_is_empty_and_uses_the_local_default_without_a_remote() {
        let repo = make_repo();
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/y", "main").unwrap();
        let c = changed_files(&repo, &wt).unwrap();
        assert_eq!(c.base, "main");
        assert!(c.files.is_empty());
    }
    #[test]
    fn changed_files_of_a_missing_worktree_is_gits_own_error() {
        let repo = make_repo();
        let err = changed_files(&repo, &repo.join("gone")).unwrap_err();
        assert!(err.0.contains("gone"), "{err}");
    }
    #[test]
    fn subfolder_resolves_to_root() {
        let repo = make_repo();
        std::fs::create_dir_all(repo.join("a/b")).unwrap();
        let info = repo_info(&repo.join("a/b")).unwrap().unwrap();
        // macOS temp may be symlinked; compare canonical
        assert_eq!(
            Path::new(&info.root).canonicalize().unwrap(),
            repo.canonicalize().unwrap()
        );
        assert_eq!(info.default_branch, "main");
    }
    #[test]
    fn non_repo_is_none() {
        let dir = crate::test_support::scratch();
        assert_eq!(repo_info(&dir).unwrap(), None);
    }
    #[test]
    fn detached_head_is_an_error() {
        let repo = make_repo();
        git(&repo, &["checkout", "-q", "--detach", "HEAD"]);
        assert!(
            repo_info(&repo).is_err(),
            "detached HEAD must be a typed error"
        );
    }
    #[test]
    fn create_lands_on_new_branch_from_default() {
        let repo = make_repo();
        let head = run_git(&["-C", &repo.to_string_lossy(), "rev-parse", "HEAD"]).unwrap();
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/abc123", "main").unwrap();
        assert_eq!(
            run_git(&["-C", &wt.to_string_lossy(), "branch", "--show-current"]).unwrap(),
            "tabsh/abc123"
        );
        assert_eq!(
            run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap(),
            head
        );
    }
    #[test]
    fn unborn_repo_is_an_error() {
        let dir = crate::test_support::scratch();
        git(&dir, &["init", "-q", "-b", "main"]);
        let err = repo_info(&dir).unwrap_err();
        assert!(err.0.contains("no commits"), "{err}");
    }
    #[test]
    fn create_branches_from_default_not_from_checked_out_head() {
        let repo = make_repo();
        // origin/HEAD names main as default; HEAD moves to dev with a newer commit.
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        git(
            &repo,
            &[
                "symbolic-ref",
                "refs/remotes/origin/HEAD",
                "refs/remotes/origin/main",
            ],
        );
        git(&repo, &["checkout", "-qb", "dev"]);
        std::fs::write(repo.join("dev.txt"), "dev\n").unwrap();
        git(&repo, &["add", "."]);
        git(&repo, &["commit", "-qm", "dev"]);
        let info = repo_info(&repo).unwrap().unwrap();
        assert_eq!(info.default_branch, "main");
        let main_head = run_git(&["-C", &repo.to_string_lossy(), "rev-parse", "main"]).unwrap();
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/frommain", &info.default_branch).unwrap();
        assert_eq!(
            run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap(),
            main_head
        );
    }
    #[test]
    fn dash_led_and_existing_targets_are_refused_untouched() {
        let repo = make_repo();
        assert!(
            create_worktree(
                &repo,
                &crate::test_support::scratch().join("w"),
                "tabsh/x",
                "--force"
            )
            .is_err()
        );
        let wt = crate::test_support::scratch().join("wt");
        std::fs::create_dir_all(&wt).unwrap();
        std::fs::write(wt.join("keep.txt"), "keep").unwrap();
        assert!(create_worktree(&repo, &wt, "tabsh/keep", "main").is_err());
        assert_eq!(
            std::fs::read_to_string(wt.join("keep.txt")).unwrap(),
            "keep",
            "pre-existing dir untouched"
        );
    }
    #[test]
    fn remove_created_worktree_removes_dir_and_branch() {
        let repo = make_repo();
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/gone", "main").unwrap();
        remove_created_worktree(&repo, &wt, "tabsh/gone").unwrap();
        assert!(!wt.exists());
        assert!(
            run_git(&[
                "-C",
                &repo.to_string_lossy(),
                "branch",
                "--list",
                "tabsh/gone"
            ])
            .unwrap()
            .is_empty()
        );
    }
    static GH_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());
    /// A fake `gh` script in `dir`, recording every call's argv (one arg per
    /// line under a `---` header) to `log`; its behaviour comes from `body`.
    fn fake_gh(dir: &Path, body: &str) -> (PathBuf, PathBuf) {
        use std::os::unix::fs::PermissionsExt;
        let log = dir.join("gh.log");
        let gh = dir.join("gh");
        std::fs::write(
            &gh,
            format!(
                "#!/bin/sh\n{{ echo ---; for a in \"$@\"; do echo \"$a\"; done; }} >> '{}'\n{body}\n",
                log.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        (gh, log)
    }
    fn gh_calls(log: &Path) -> Vec<Vec<String>> {
        let text = std::fs::read_to_string(log).unwrap_or_default();
        text.split("---\n")
            .filter(|c| !c.trim().is_empty())
            .map(|c| c.lines().map(str::to_owned).collect())
            .collect()
    }
    #[test]
    fn create_pr_parses_the_url_and_records_one_fixed_call() {
        let _g = GH_LOCK.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = fake_gh(
            &dir,
            "if [ \"$1\" = pr ] && [ \"$2\" = create ]; then echo https://github.com/o/r/pull/7; exit 0; fi\nexit 1",
        );
        let pr = create_pr(&gh, &dir, "My title", "My body", true).unwrap();
        assert_eq!(
            pr,
            PrInfo {
                url: "https://github.com/o/r/pull/7".into(),
                state: "open".into()
            }
        );
        assert_eq!(
            gh_calls(&log),
            vec![vec![
                "pr", "create", "--title", "My title", "--body", "My body", "--draft"
            ]]
        );
    }
    #[test]
    fn create_pr_ready_omits_draft_and_existing_pr_is_linked_via_view() {
        let _g = GH_LOCK.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = fake_gh(
            &dir,
            "if [ \"$2\" = create ]; then echo 'a pull request for branch \"tabsh/x\" already exists' >&2; exit 1; fi\nif [ \"$2\" = view ]; then echo '{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/9\",\"baseRefName\":\"main\",\"headRefOid\":\"abc\"}'; exit 0; fi\nexit 1",
        );
        let pr = create_pr(&gh, &dir, "T", "", false).unwrap();
        assert_eq!(pr.url, "https://github.com/o/r/pull/9");
        assert_eq!(pr.state, "merged", "gh's uppercase state maps to lowercase");
        let calls = gh_calls(&log);
        assert_eq!(calls.len(), 2);
        assert_eq!(calls[0], vec!["pr", "create", "--title", "T", "--body", ""]);
        assert_eq!(calls[1], vec!["pr", "view", "--json", PR_VIEW_FIELDS]);
    }
    /// F1.1: a URL is viewed as one argv entry after `--`, from no repo, and
    /// what `gh` reports (its URL, number, title, head) is the answer.
    #[test]
    fn pr_view_url_passes_the_url_after_a_double_dash_and_reads_what_gh_reports() {
        let _g = GH_LOCK.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = fake_gh(
            &dir,
            "pwd > \"$(dirname \"$0\")/cwd\"\nif [ \"$2\" = view ]; then echo '{\"state\":\"CLOSED\",\"url\":\"https://github.com/o/r/pull/7\",\"number\":7,\"title\":\"Fix it\",\"headRefName\":\"fix/it\",\"baseRefName\":\"main\",\"headRefOid\":\"abc\"}'; exit 0; fi\nexit 1",
        );
        let view = pr_view_url(&gh, "https://github.com/o/r/pull/7/").unwrap();
        assert_eq!(
            (
                view.url.as_str(),
                view.number,
                view.title.as_str(),
                view.head_ref.as_str(),
                view.state.as_str()
            ),
            (
                "https://github.com/o/r/pull/7",
                7,
                "Fix it",
                "fix/it",
                "closed"
            )
        );
        assert_eq!(
            gh_calls(&log),
            vec![vec![
                "pr",
                "view",
                "--json",
                PR_VIEW_FIELDS,
                "--",
                "https://github.com/o/r/pull/7/"
            ]]
        );
        let cwd = std::fs::read_to_string(dir.join("cwd")).unwrap();
        assert_eq!(cwd.trim(), "/", "run from no repo");
    }
    /// An older `gh` (or a fake) that leaves out number, title or head: the
    /// number comes from the URL, the rest stay empty.
    #[test]
    fn pr_view_without_number_title_or_head_reads_the_number_from_the_url() {
        let _g = GH_LOCK.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, _log) = fake_gh(
            &dir,
            "echo '{\"state\":\"OPEN\",\"url\":\"https://github.com/o/r/pull/42\",\"baseRefName\":\"main\",\"headRefOid\":\"abc\"}'",
        );
        let view = pr_view_branch(&gh, &dir, "tabsh/x").unwrap();
        assert_eq!(
            (view.number, view.title.as_str(), view.head_ref.as_str()),
            (42, "", "")
        );
    }
    #[test]
    fn missing_and_unauthenticated_gh_are_typed_errors() {
        let _g = GH_LOCK.lock().unwrap();
        let dir = crate::test_support::scratch();
        let missing = dir.join("no-gh");
        let err = create_pr(&missing, &dir, "T", "", false).unwrap_err();
        assert!(err.0.contains("could not run gh"), "{err}");
        let (gh, _log) = fake_gh(
            &dir,
            "echo 'You are not logged into any GitHub hosts. Run gh auth login' >&2; exit 1",
        );
        let err = create_pr(&gh, &dir, "T", "", false).unwrap_err();
        assert!(err.0.contains("gh auth login"), "{err}");
        // pr_view maps CLOSED too, and a view failure is an error, not a PR.
        let pr = pr_view(&gh, &dir).unwrap_err();
        assert!(pr.0.contains("gh auth login"), "{pr}");
    }
    #[test]
    fn push_branch_uses_fixed_argv_and_reports_rejection() {
        let repo = make_repo();
        let bare = crate::test_support::scratch().join("bare.git");
        let out = Command::new("git")
            .args(["init", "-q", "--bare", &bare.to_string_lossy()])
            .output()
            .unwrap();
        assert!(out.status.success());
        git(&repo, &["remote", "add", "origin", &bare.to_string_lossy()]);
        push_branch(&repo, "main").unwrap();
        let err = push_branch(&repo, "no-such-branch").unwrap_err();
        assert!(!err.0.is_empty(), "a rejected push must surface: {err}");
        assert!(
            push_branch(&repo, "--force").is_err(),
            "dash-led branch refused"
        );
    }
    #[test]
    fn failed_create_removes_partial_path() {
        let repo = make_repo();
        let base = crate::test_support::scratch();
        let wt = base.join("wt");
        // Invalid base: git may create the directory before failing.
        let err = create_worktree(&repo, &wt, "tabsh/bad1", "no-such-ref").unwrap_err();
        assert!(!err.0.is_empty());
        assert!(!wt.exists(), "partial worktree must be removed");
        // Branch must not linger either.
        assert!(
            run_git(&[
                "-C",
                &repo.to_string_lossy(),
                "branch",
                "--list",
                "tabsh/bad1"
            ])
            .unwrap()
            .is_empty()
        );
    }

    #[test]
    fn worktree_dirty_tracked_untracked_and_ignored_only() {
        let repo = make_repo();
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/dirty", "main").unwrap();
        assert!(!worktree_dirty(&wt).unwrap(), "fresh worktree is clean");
        // Ignored files do not count as dirty.
        std::fs::write(wt.join(".gitignore"), "noise\n").unwrap();
        git(&wt, &["add", ".gitignore"]);
        git(&wt, &["commit", "-qm", "ignore"]);
        std::fs::write(wt.join("noise"), "x\n").unwrap();
        assert!(!worktree_dirty(&wt).unwrap(), "ignored-only is clean");
        // Untracked counts.
        std::fs::write(wt.join("new.txt"), "u\n").unwrap();
        assert!(worktree_dirty(&wt).unwrap(), "untracked is dirty");
        std::fs::remove_file(wt.join("new.txt")).unwrap();
        assert!(!worktree_dirty(&wt).unwrap());
        // Tracked modification counts.
        std::fs::write(wt.join("f.txt"), "changed\n").unwrap();
        assert!(worktree_dirty(&wt).unwrap(), "tracked change is dirty");
    }

    #[test]
    fn cleanup_decision_covers_each_keep_reason_and_remove() {
        let managed = PathBuf::from("/data/worktrees/abc");
        let other = PathBuf::from("/elsewhere/wt");
        assert_eq!(
            cleanup_decision(false, true, true, &managed, &managed),
            CleanupDecision::Keep(KeepReason::SessionActive),
            "active wins even when clean and managed"
        );
        assert_eq!(
            cleanup_decision(false, false, true, &other, &managed),
            CleanupDecision::Keep(KeepReason::NotTabshManaged),
        );
        assert_eq!(
            cleanup_decision(true, false, true, &managed, &managed),
            CleanupDecision::Keep(KeepReason::LocalChanges),
        );
        assert_eq!(
            cleanup_decision(false, false, true, &managed, &managed),
            CleanupDecision::Remove,
        );
        assert_eq!(KeepReason::LocalChanges.as_str(), "kept: local changes");
        assert_eq!(KeepReason::SessionActive.as_str(), "kept: session active");
        assert_eq!(
            KeepReason::NotTabshManaged.as_str(),
            "kept: not tabsh-managed"
        );
        // Canonical path identity: same directory via symlink / alt spelling.
        let root = crate::test_support::scratch();
        let real = root.join("worktrees").join("abc");
        std::fs::create_dir_all(&real).unwrap();
        let via_dot = root.join("worktrees").join(".").join("abc");
        assert!(
            same_managed_path(&via_dot, &real),
            "canonicalize equates managed path spellings"
        );
    }

    #[test]
    fn remove_worktree_keeps_the_branch_and_never_uses_force() {
        let repo = make_repo();
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/keep-branch", "main").unwrap();
        remove_worktree(&repo, &wt).unwrap();
        assert!(!wt.exists(), "worktree directory is gone");
        assert!(
            !run_git(&[
                "-C",
                &repo.to_string_lossy(),
                "branch",
                "--list",
                "tabsh/keep-branch"
            ])
            .unwrap()
            .is_empty(),
            "branch must remain"
        );
        let listed = run_git(&["-C", &repo.to_string_lossy(), "worktree", "list"]).unwrap();
        assert!(
            !listed.contains(wt.to_string_lossy().as_ref()),
            "prune must drop the registration: {listed}"
        );
        // A dirty worktree refuses remove (no --force).
        let wt2 = crate::test_support::scratch().join("wt2");
        create_worktree(&repo, &wt2, "tabsh/dirty-rm", "main").unwrap();
        std::fs::write(wt2.join("x.txt"), "x\n").unwrap();
        let err = remove_worktree(&repo, &wt2).unwrap_err();
        assert!(!err.0.is_empty());
        assert!(wt2.exists(), "dirty worktree kept without --force");
    }

    #[test]
    fn ignored_only_worktree_is_removed_by_cleanup_decision() {
        let repo = make_repo();
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/ign", "main").unwrap();
        std::fs::write(wt.join(".gitignore"), "noise\n").unwrap();
        git(&wt, &["add", ".gitignore"]);
        git(&wt, &["commit", "-qm", "ignore"]);
        std::fs::write(wt.join("noise"), "x\n").unwrap();
        assert!(!worktree_dirty(&wt).unwrap());
        let managed = wt.clone();
        assert_eq!(
            cleanup_decision(false, false, true, &wt, &managed),
            CleanupDecision::Remove,
            "ignored-only must be removable"
        );
        remove_worktree(&repo, &wt).unwrap();
        assert!(!wt.exists());
    }

    #[test]
    fn ensure_worktree_recreates_from_branch_and_reports_missing() {
        let repo = make_repo();
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/ensure", "main").unwrap();
        // Remove the directory as cleanup would, keeping the branch.
        remove_worktree(&repo, &wt).unwrap();
        assert!(!wt.exists());
        ensure_worktree(&repo, &wt, "tabsh/ensure").unwrap();
        assert!(wt.is_dir());
        assert_eq!(
            run_git(&["-C", &wt.to_string_lossy(), "branch", "--show-current"]).unwrap(),
            "tabsh/ensure"
        );
        // Branch gone → typed error, no wrong directory.
        remove_worktree(&repo, &wt).unwrap();
        run_git(&[
            "-C",
            &repo.to_string_lossy(),
            "branch",
            "-D",
            "tabsh/ensure",
        ])
        .unwrap();
        let err = ensure_worktree(&repo, &wt, "tabsh/ensure").unwrap_err();
        assert!(err.0.contains("branch"), "{err}");
        assert!(!wt.exists(), "must not create a wrong directory");
        // Repo gone → typed error.
        let gone = crate::test_support::scratch().join("vanished");
        let err = ensure_worktree(&gone, &wt, "tabsh/x").unwrap_err();
        assert!(
            err.0.contains("repo") || err.0.contains("repository"),
            "{err}"
        );
    }

    /// Break: a merged PR whose head is in origin/<default> must remove the
    /// worktree and delete the local branch (F4.1). The worktree is reset to
    /// an older ancestor of origin/main so only the ancestry path qualifies
    /// (not squash-at-head), without local-only commits that would be lost.
    #[test]
    fn merged_and_included_removes_worktree_and_deletes_branch() {
        let _g = GH_LOCK.lock().unwrap();
        let repo = make_repo();
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/m1", "main").unwrap();
        std::fs::write(wt.join("f.txt"), "work\n").unwrap();
        git(&wt, &["add", "."]);
        git(&wt, &["commit", "-qm", "work"]);
        let head = run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap();
        let parent = run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD~1"]).unwrap();
        // Merge the tip into origin/main (as a merged PR's commits land).
        git(&repo, &["merge", "-q", "--ff-only", "tabsh/m1"]);
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        // Leave the worktree at the parent: still in origin/main, not at headRefOid.
        git(&wt, &["reset", "--hard", &parent]);
        let wt_head = run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap();
        assert_ne!(wt_head, head, "worktree must not still sit at headRefOid");
        let (gh, log) = fake_gh(
            &crate::test_support::scratch(),
            &format!(
                "if [ \"$2\" = view ]; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/1\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1"
            ),
        );
        let outcome = try_merge_cleanup(&gh, &repo, &wt, "tabsh/m1", "main", false, &wt).unwrap();
        assert_eq!(outcome, MergeCleanupOutcome::Removed);
        assert!(!wt.exists(), "worktree directory must be gone");
        assert!(
            run_git(&[
                "-C",
                &repo.to_string_lossy(),
                "branch",
                "--list",
                "tabsh/m1"
            ])
            .unwrap()
            .is_empty(),
            "local branch must be deleted"
        );
        assert_eq!(
            gh_calls(&log),
            vec![vec!["pr", "view", "--json", PR_VIEW_FIELDS]]
        );
    }

    /// Break: PR head is in origin/main but the worktree has local-only
    /// commits ahead — must keep so `branch -D` does not destroy them.
    #[test]
    fn merged_with_local_only_commits_ahead_is_untouched() {
        let _g = GH_LOCK.lock().unwrap();
        let repo = make_repo();
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/ahead", "main").unwrap();
        std::fs::write(wt.join("f.txt"), "pr\n").unwrap();
        git(&wt, &["add", "."]);
        git(&wt, &["commit", "-qm", "pr"]);
        let head = run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap();
        git(&repo, &["merge", "-q", "--ff-only", "tabsh/ahead"]);
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        std::fs::write(wt.join("f.txt"), "local-only\n").unwrap();
        git(&wt, &["add", "."]);
        git(&wt, &["commit", "-qm", "local only"]);
        let (gh, _log) = fake_gh(
            &crate::test_support::scratch(),
            &format!(
                "if [ \"$2\" = view ]; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/11\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1"
            ),
        );
        let outcome =
            try_merge_cleanup(&gh, &repo, &wt, "tabsh/ahead", "main", false, &wt).unwrap();
        assert_eq!(outcome, MergeCleanupOutcome::Untouched);
        assert!(wt.is_dir());
    }

    /// Break: MERGED into a non-default base must not remove (F4.1).
    #[test]
    fn merged_into_non_default_base_is_untouched() {
        let _g = GH_LOCK.lock().unwrap();
        let repo = make_repo();
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/base", "main").unwrap();
        let head = run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap();
        let (gh, _log) = fake_gh(
            &crate::test_support::scratch(),
            &format!(
                "if [ \"$2\" = view ]; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/6\",\"baseRefName\":\"develop\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1"
            ),
        );
        let outcome = try_merge_cleanup(&gh, &repo, &wt, "tabsh/base", "main", false, &wt).unwrap();
        assert_eq!(outcome, MergeCleanupOutcome::Untouched);
        assert!(wt.is_dir());
    }

    /// Break: an active session under a merged PR must keep with the gate reason.
    #[test]
    fn active_session_under_merged_pr_is_kept_with_reason() {
        let _g = GH_LOCK.lock().unwrap();
        let repo = make_repo();
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/act", "main").unwrap();
        let head = run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap();
        git(&repo, &["merge", "-q", "--ff-only", "tabsh/act"]);
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let (gh, _log) = fake_gh(
            &crate::test_support::scratch(),
            &format!(
                "if [ \"$2\" = view ]; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/7\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1"
            ),
        );
        let outcome = try_merge_cleanup(&gh, &repo, &wt, "tabsh/act", "main", true, &wt).unwrap();
        assert_eq!(
            outcome,
            MergeCleanupOutcome::Kept(KeepReason::SessionActive.as_str().to_owned())
        );
        assert!(wt.is_dir());
    }

    /// Break: a non-tabsh-managed path under a merged PR must keep.
    #[test]
    fn not_managed_worktree_under_merged_pr_is_kept() {
        let _g = GH_LOCK.lock().unwrap();
        let repo = make_repo();
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/nm", "main").unwrap();
        let head = run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap();
        git(&repo, &["merge", "-q", "--ff-only", "tabsh/nm"]);
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let managed = crate::test_support::scratch().join("other-managed");
        std::fs::create_dir_all(&managed).unwrap();
        let (gh, _log) = fake_gh(
            &crate::test_support::scratch(),
            &format!(
                "if [ \"$2\" = view ]; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/8\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1"
            ),
        );
        let outcome =
            try_merge_cleanup(&gh, &repo, &wt, "tabsh/nm", "main", false, &managed).unwrap();
        assert_eq!(
            outcome,
            MergeCleanupOutcome::Kept(KeepReason::NotTabshManaged.as_str().to_owned())
        );
        assert!(wt.is_dir());
    }

    /// Break: squash/rebase merge leaves the PR head out of the default
    /// branch tip ancestry, but the worktree still sitting at headRefOid
    /// still qualifies (F4.1 squash path).
    #[test]
    fn merged_squash_at_head_removes_worktree() {
        let _g = GH_LOCK.lock().unwrap();
        let repo = make_repo();
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/sq", "main").unwrap();
        std::fs::write(wt.join("f.txt"), "squash\n").unwrap();
        git(&wt, &["add", "."]);
        git(&wt, &["commit", "-qm", "squash work"]);
        let head = run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap();
        // origin/main deliberately does NOT include head (squash case).
        let (gh, _log) = fake_gh(
            &crate::test_support::scratch(),
            &format!(
                "if [ \"$2\" = view ]; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/2\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1"
            ),
        );
        let outcome = try_merge_cleanup(&gh, &repo, &wt, "tabsh/sq", "main", false, &wt).unwrap();
        assert_eq!(outcome, MergeCleanupOutcome::Removed);
        assert!(!wt.exists());
        assert!(
            run_git(&[
                "-C",
                &repo.to_string_lossy(),
                "branch",
                "--list",
                "tabsh/sq"
            ])
            .unwrap()
            .is_empty()
        );
    }

    /// Break: a merely closed PR must not remove anything (F4.2).
    #[test]
    fn closed_pr_keeps_worktree_and_branch() {
        let _g = GH_LOCK.lock().unwrap();
        let repo = make_repo();
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/cl", "main").unwrap();
        let head = run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap();
        let (gh, _log) = fake_gh(
            &crate::test_support::scratch(),
            &format!(
                "if [ \"$2\" = view ]; then echo '{{\"state\":\"CLOSED\",\"url\":\"https://github.com/o/r/pull/3\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1"
            ),
        );
        let outcome = try_merge_cleanup(&gh, &repo, &wt, "tabsh/cl", "main", false, &wt).unwrap();
        assert_eq!(outcome, MergeCleanupOutcome::Untouched);
        assert!(wt.is_dir());
        assert!(
            !run_git(&[
                "-C",
                &repo.to_string_lossy(),
                "branch",
                "--list",
                "tabsh/cl"
            ])
            .unwrap()
            .is_empty()
        );
    }

    /// Break: MERGED but commits not in default and worktree moved off the
    /// PR head must keep the worktree (F4.2).
    #[test]
    fn merged_but_not_included_keeps_worktree() {
        let _g = GH_LOCK.lock().unwrap();
        let repo = make_repo();
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/ni", "main").unwrap();
        std::fs::write(wt.join("f.txt"), "ahead\n").unwrap();
        git(&wt, &["add", "."]);
        git(&wt, &["commit", "-qm", "ahead"]);
        let old_head = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
        let (gh, _log) = fake_gh(
            &crate::test_support::scratch(),
            &format!(
                "if [ \"$2\" = view ]; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/4\",\"baseRefName\":\"main\",\"headRefOid\":\"{old_head}\"}}'; exit 0; fi\nexit 1"
            ),
        );
        let outcome = try_merge_cleanup(&gh, &repo, &wt, "tabsh/ni", "main", false, &wt).unwrap();
        assert_eq!(outcome, MergeCleanupOutcome::Untouched);
        assert!(wt.is_dir());
        assert!(
            !run_git(&[
                "-C",
                &repo.to_string_lossy(),
                "branch",
                "--list",
                "tabsh/ni"
            ])
            .unwrap()
            .is_empty(),
            "branch must remain when not included"
        );
    }

    /// Break: a dirty worktree under a merged PR must keep with the same
    /// cleanup reason as delete (F4.1 gate unchanged).
    #[test]
    fn dirty_worktree_under_merged_pr_is_kept_with_reason() {
        let _g = GH_LOCK.lock().unwrap();
        let repo = make_repo();
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        let wt = crate::test_support::scratch().join("wt");
        create_worktree(&repo, &wt, "tabsh/di", "main").unwrap();
        let head = run_git(&["-C", &wt.to_string_lossy(), "rev-parse", "HEAD"]).unwrap();
        git(&repo, &["merge", "-q", "--ff-only", "tabsh/di"]);
        git(&repo, &["update-ref", "refs/remotes/origin/main", "main"]);
        std::fs::write(wt.join("dirt.txt"), "x\n").unwrap();
        let (gh, _log) = fake_gh(
            &crate::test_support::scratch(),
            &format!(
                "if [ \"$2\" = view ]; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/5\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1"
            ),
        );
        let outcome = try_merge_cleanup(&gh, &repo, &wt, "tabsh/di", "main", false, &wt).unwrap();
        assert_eq!(
            outcome,
            MergeCleanupOutcome::Kept(KeepReason::LocalChanges.as_str().to_owned())
        );
        assert!(wt.is_dir());
        assert!(
            !run_git(&[
                "-C",
                &repo.to_string_lossy(),
                "branch",
                "--list",
                "tabsh/di"
            ])
            .unwrap()
            .is_empty()
        );
    }

    /// Break: a second check inside the five-minute window must not re-run
    /// `gh`; after the window it must (F4.3).
    #[test]
    fn merge_cleanup_throttle_skips_inside_window_then_allows() {
        use std::time::{Duration, Instant};
        let mut map = std::collections::HashMap::new();
        let t0 = Instant::now();
        assert!(
            throttle_allows(&mut map, "card-a", t0, MERGE_CLEANUP_THROTTLE),
            "first check runs"
        );
        assert!(
            !throttle_allows(
                &mut map,
                "card-a",
                t0 + Duration::from_secs(60),
                MERGE_CLEANUP_THROTTLE
            ),
            "inside five minutes must skip"
        );
        assert!(
            throttle_allows(
                &mut map,
                "card-a",
                t0 + Duration::from_secs(301),
                MERGE_CLEANUP_THROTTLE
            ),
            "after the window it runs again"
        );
        assert!(
            throttle_allows(
                &mut map,
                "card-b",
                t0 + Duration::from_secs(60),
                MERGE_CLEANUP_THROTTLE
            ),
            "a different card is not blocked"
        );
    }

    /// #269 break: a relative `TABSH_DB` must not put worktrees under the cwd
    /// of whoever asks; the path is absolute, beside the database.
    #[test]
    fn worktrees_dir_is_absolute_for_a_relative_db() {
        let dir = worktrees_dir("target/dev/state.db");
        assert!(dir.is_absolute(), "{dir:?}");
        assert!(dir.ends_with("target/dev/worktrees"), "{dir:?}");
        assert_eq!(
            worktrees_dir("/home/me/.tabsh/state.db"),
            std::path::Path::new("/home/me/.tabsh/worktrees")
        );
    }

    /// One file's section of a `gh pr diff`, with `header` lines after its
    /// `diff --git ` line and one hunk of `body` lines.
    fn gh_section(path: &str, header: &str, body: &str) -> String {
        format!(
            "diff --git a/{path} b/{path}\n{header}--- a/{path}\n+++ b/{path}\n@@ -1 +1 @@\n{body}"
        )
    }

    /// #388: each status comes from its section's header: a new file is `A`,
    /// a deleted one `D`, a rename `R` with its old path, a copy and a mode
    /// change `M`, anything else `M`. Files and sections are in path order.
    #[test]
    fn pr_changes_read_each_files_status_from_its_header_in_path_order() {
        let text = [
            gh_section("z.txt", "index 1..2 100644\n", "-a\n+b\n"),
            "diff --git a/old.txt b/new.txt\nsimilarity index 90%\nrename from old.txt\nrename to new.txt\n--- a/old.txt\n+++ b/new.txt\n@@ -1 +1 @@\n-a\n+b\n".into(),
            gh_section("added.txt", "new file mode 100644\nindex 0..1\n", "+x\n"),
            gh_section("gone.txt", "deleted file mode 100644\nindex 1..0\n", "-x\n"),
            "diff --git a/src.txt b/copy.txt\nsimilarity index 100%\ncopy from src.txt\ncopy to copy.txt\n".into(),
            "diff --git a/run.sh b/run.sh\nold mode 100644\nnew mode 100755\n".into(),
        ]
        .concat();
        let c = pr_changes_of(&text, false);
        assert_eq!(
            c.files,
            vec![
                cf("added.txt", "A", None),
                cf("copy.txt", "M", None),
                cf("gone.txt", "D", None),
                cf("new.txt", "R", Some("old.txt")),
                cf("run.sh", "M", None),
                cf("z.txt", "M", None),
            ]
        );
        let order: Vec<&str> = split_sections(&c.patch)
            .into_iter()
            .map(|s| s.lines().next().unwrap())
            .collect();
        assert_eq!(
            order,
            [
                "diff --git a/added.txt b/added.txt",
                "diff --git a/src.txt b/copy.txt",
                "diff --git a/gone.txt b/gone.txt",
                "diff --git a/old.txt b/new.txt",
                "diff --git a/run.sh b/run.sh",
                "diff --git a/z.txt b/z.txt",
            ]
        );
        assert_eq!(c.patch.len(), text.len());
        assert!(c.skipped.is_empty() && c.truncated == 0 && !c.partial);
    }

    /// #388: GitHub quotes a path git would (non-ASCII as octal bytes, a `"`, a tab): the
    /// file is listed by its real name, as the diff view decodes it, and so is a rename's.
    #[test]
    fn a_prs_quoted_paths_are_listed_by_their_real_names() {
        let text = [
            "diff --git \"a/caf\\303\\251.txt\" \"b/caf\\303\\251.txt\"\nnew file mode 100644\n--- /dev/null\n+++ \"b/caf\\303\\251.txt\"\n@@ -0,0 +1 @@\n+x\n",
            "diff --git a/plain.txt \"b/tab\\there.txt\"\nsimilarity index 100%\nrename from plain.txt\nrename to \"tab\\there.txt\"\n",
            "diff --git \"a/q\\\"uote.txt\" \"b/q\\\"uote.txt\"\n--- \"a/q\\\"uote.txt\"\n+++ \"b/q\\\"uote.txt\"\n@@ -1 +1 @@\n-a\n+b\n",
        ]
        .concat();
        let c = pr_changes_of(&text, false);
        assert_eq!(
            c.files,
            vec![
                cf("café.txt", "A", None),
                cf("q\"uote.txt", "M", None),
                cf("tab\there.txt", "R", Some("plain.txt")),
            ]
        );
        assert_eq!(c.patch.len(), text.len());
    }

    /// #388: a failed command's error is its own stderr, the first 4 KB of it, trimmed;
    /// a command that floods stderr is still drained, so it never stalls.
    #[test]
    fn capped_output_errors_with_the_commands_own_stderr() {
        let err = capped_output(
            Command::new("sh").args(["-c", "echo ' no such PR ' >&2; exit 1"]),
            1000,
        )
        .unwrap_err();
        assert_eq!(err.to_string(), "no such PR");
        let flood = within_ten_seconds(|| {
            capped_output(
                Command::new("sh")
                    .args(["-c", "head -c 1000000 /dev/zero | tr '\\0' e >&2; exit 1"]),
                1000,
            )
            .unwrap_err()
            .to_string()
        });
        assert_eq!(flood.len(), STDERR_LIMIT);
        let ok = capped_output(
            Command::new("sh").args(["-c", "echo noise >&2; echo hi"]),
            1000,
        )
        .unwrap();
        assert_eq!(ok, (b"hi\n".to_vec(), false));
    }

    /// #388: a changed line that holds a diff header stays in its file's section.
    #[test]
    fn a_pr_line_that_mentions_a_diff_header_does_not_split_its_file() {
        let text = gh_section("a.txt", "", "-x\n+diff --git a/b.txt b/b.txt\n");
        let c = pr_changes_of(&text, false);
        assert_eq!(c.files, vec![cf("a.txt", "M", None)]);
        assert_eq!(c.patch, text);
    }

    /// #388: a binary file and a section over `PATCH_FILE_LIMIT` are listed
    /// and named with their reason, with no lines; the rest are shown.
    #[test]
    fn a_prs_binary_and_too_large_files_are_named_with_no_lines() {
        let big = format!("+{}\n", "x".repeat(PATCH_FILE_LIMIT));
        let small = gh_section("c.txt", "", "-a\n+b\n");
        let text = [
            "diff --git a/a.png b/a.png\nnew file mode 100644\nindex 0..1\nBinary files /dev/null and b/a.png differ\n".into(),
            gh_section("b.txt", "", &big),
            small.clone(),
        ]
        .concat();
        let c = pr_changes_of(&text, false);
        assert_eq!(
            c.files,
            vec![
                cf("a.png", "A", None),
                cf("b.txt", "M", None),
                cf("c.txt", "M", None)
            ]
        );
        assert_eq!(
            c.skipped,
            vec![
                Skipped {
                    path: "a.png".into(),
                    reason: SkipReason::Binary
                },
                Skipped {
                    path: "b.txt".into(),
                    reason: SkipReason::TooLarge
                },
            ]
        );
        assert_eq!(c.patch, small);
    }

    /// #388: when `gh` had more than was read, the section the cap cut is
    /// dropped and named (`budget`, or `too-large` past the file limit), and
    /// the answer says later files may be missing.
    #[test]
    fn a_pr_diff_cut_by_the_cap_drops_and_names_its_last_section() {
        let whole = gh_section("a.txt", "", "-a\n+b\n");
        let text = format!("{whole}{}", gh_section("b.txt", "", "-a\n+b"));
        let c = pr_changes_of(&text, true);
        assert_eq!(
            c.files,
            vec![cf("a.txt", "M", None), cf("b.txt", "M", None)]
        );
        assert_eq!(
            c.skipped,
            vec![Skipped {
                path: "b.txt".into(),
                reason: SkipReason::Budget
            }]
        );
        assert_eq!(c.patch, whole);
        assert!(c.partial);
        let big = format!(
            "{whole}{}",
            gh_section("b.txt", "", &"+x\n".repeat(PATCH_FILE_LIMIT))
        );
        let c = pr_changes_of(&big, true);
        assert_eq!(c.skipped[0].reason, SkipReason::TooLarge);
        assert_eq!(c.patch, whole);
    }

    /// #388: of 502 files, the first 500 in path order are listed and have
    /// sections; the other two are counted.
    #[test]
    fn of_a_prs_502_files_the_first_500_in_path_order_are_listed() {
        let text: String = (0..502)
            .rev()
            .map(|i| gh_section(&format!("f{i:03}.txt"), "", "-a\n+b\n"))
            .collect();
        let c = pr_changes_of(&text, false);
        assert_eq!(c.files.len(), CHANGES_LIMIT);
        assert_eq!(c.truncated, 2);
        assert_eq!(c.files[0].path, "f000.txt");
        assert_eq!(c.files[499].path, "f499.txt");
        assert_eq!(split_sections(&c.patch).len(), 500);
        assert!(!c.patch.contains("f500.txt") && !c.patch.contains("f501.txt"));
    }

    /// #388: `gh pr diff` runs as one fixed argv from `/`, the URL after
    /// `--`, its output read through the cap (a `gh` that never stops is
    /// stopped), and a failing `gh`'s own message is the error.
    #[test]
    fn pr_diff_runs_fixed_argv_from_root_through_the_cap_and_reports_gh_s_message() {
        use std::os::unix::fs::PermissionsExt;
        let dir = crate::test_support::scratch();
        let gh = dir.join("gh");
        let log = dir.join("log");
        std::fs::write(
            &gh,
            format!(
                "#!/bin/sh\n{{ pwd; for a in \"$@\"; do echo \"$a\"; done; }} > '{}'\n\
                 for last; do :; done\n\
                 case \"$last\" in\n\
                 *forever*) echo 'diff --git a/a b/a'; yes '+x';;\n\
                 *ok*) printf 'diff --git a/a b/a\\n--- a/a\\n+++ b/a\\n@@ -1 +1 @@\\n-a\\n+b\\n';;\n\
                 *) echo 'no pull requests found' >&2; exit 1;;\n\
                 esac\n",
                log.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        let ok = pr_diff(&gh, "https://github.com/o/ok/pull/1").unwrap();
        assert_eq!(ok.files, vec![cf("a", "M", None)]);
        assert_eq!(
            std::fs::read_to_string(&log).unwrap(),
            "/\npr\ndiff\n--color=never\n--\nhttps://github.com/o/ok/pull/1\n"
        );
        let gh2 = gh.clone();
        let forever =
            within_ten_seconds(move || pr_diff(&gh2, "https://github.com/o/forever/pull/1"))
                .unwrap();
        assert!(forever.partial);
        assert_eq!(
            forever.skipped,
            vec![Skipped {
                path: "a".into(),
                reason: SkipReason::TooLarge
            }]
        );
        assert_eq!(forever.patch, "");
        let err = pr_diff(&gh, "https://github.com/o/no/pull/1").unwrap_err();
        assert_eq!(err.0, "no pull requests found");
    }

    /// #388: the cap is `PATCH_BUDGET` (2 MB): a diff of exactly that many bytes is read
    /// whole, one byte more is cut and `partial`.
    #[test]
    fn pr_diff_reads_exactly_2_mb_whole_and_cuts_one_byte_more() {
        use std::os::unix::fs::PermissionsExt;
        let dir = crate::test_support::scratch();
        let small = gh_section("a.txt", "", "-a\n+b\n");
        let head = format!("{small}diff --git a/b.txt b/b.txt\n");
        let fill = |n: usize| format!("{head}{}", "x".repeat(n - head.len() - 1) + "\n");
        assert_eq!(PATCH_BUDGET, 2 * 1024 * 1024);
        std::fs::write(dir.join("whole"), fill(PATCH_BUDGET)).unwrap();
        std::fs::write(dir.join("over"), fill(PATCH_BUDGET + 1)).unwrap();
        let gh = dir.join("gh");
        std::fs::write(
            &gh,
            format!(
                "#!/bin/sh\nfor last; do :; done\ncat '{}'/\"${{last##*/}}\"\n",
                dir.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        let whole = pr_diff(&gh, "https://github.com/o/r/pull/whole").unwrap();
        assert!(!whole.partial);
        assert_eq!(whole.files.len(), 2);
        let over = pr_diff(&gh, "https://github.com/o/r/pull/over").unwrap();
        assert!(over.partial);
        assert_eq!(over.patch, small);
        assert_eq!(over.skipped[0].path, "b.txt");
    }

    /// #403: a PR's description comes from one fixed `gh pr view --json body
    /// -- <url>` run from `/`: the body `gh` reports, a failing `gh`'s own
    /// message as the error, and a `gh` that never stops is stopped at the cap.
    #[test]
    fn pr_body_runs_fixed_argv_from_root_and_reports_gh_s_message() {
        use std::os::unix::fs::PermissionsExt;
        let dir = crate::test_support::scratch();
        let gh = dir.join("gh");
        let log = dir.join("log");
        std::fs::write(
            &gh,
            format!(
                "#!/bin/sh\n{{ pwd; for a in \"$@\"; do echo \"$a\"; done; }} > '{}'\n\
                 for last; do :; done\n\
                 case \"$last\" in\n\
                 *forever*) yes 'x';;\n\
                 *empty*) echo '{{\"body\":\"\"}}';;\n\
                 *ok*) printf '%s\\n' '{{\"body\":\"# Why\\n\\n- one\"}}';;\n\
                 *) echo 'no pull requests found' >&2; exit 1;;\n\
                 esac\n",
                log.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        let ok = pr_body(&gh, "https://github.com/o/ok/pull/1").unwrap();
        assert_eq!(ok, "# Why\n\n- one");
        assert_eq!(
            std::fs::read_to_string(&log).unwrap(),
            "/\npr\nview\n--json\nbody\n--\nhttps://github.com/o/ok/pull/1\n"
        );
        assert_eq!(
            pr_body(&gh, "https://github.com/o/empty/pull/1").unwrap(),
            ""
        );
        let gh2 = gh.clone();
        let forever =
            within_ten_seconds(move || pr_body(&gh2, "https://github.com/o/forever/pull/1"))
                .unwrap_err();
        assert_eq!(forever.0, "the description is over 1 MB");
        let err = pr_body(&gh, "https://github.com/o/no/pull/1").unwrap_err();
        assert_eq!(err.0, "no pull requests found");
    }

    /// #403: the cap is `BODY_LIMIT` (1 MB) of `gh`'s output: exactly that many
    /// bytes are read whole, one byte more is refused.
    #[test]
    fn pr_body_reads_exactly_1_mb_whole_and_refuses_one_byte_more() {
        use std::os::unix::fs::PermissionsExt;
        let dir = crate::test_support::scratch();
        assert_eq!(BODY_LIMIT, 1024 * 1024);
        // `{"body":"` and `"}` are 11 bytes.
        let fill = |n: usize| format!("{{\"body\":\"{}\"}}", "x".repeat(n - 11));
        std::fs::write(dir.join("whole"), fill(BODY_LIMIT)).unwrap();
        std::fs::write(dir.join("over"), fill(BODY_LIMIT + 1)).unwrap();
        let gh = dir.join("gh");
        std::fs::write(
            &gh,
            format!(
                "#!/bin/sh\nfor last; do :; done\ncat '{}'/\"${{last##*/}}\"\n",
                dir.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        let whole = pr_body(&gh, "https://github.com/o/r/pull/whole").unwrap();
        assert_eq!(whole.len(), BODY_LIMIT - 11);
        let over = pr_body(&gh, "https://github.com/o/r/pull/over").unwrap_err();
        assert_eq!(over.0, "the description is over 1 MB");
    }
}
