//! Git operations for worktree cards: fixed argv, never a shell string.

use std::{
    fmt,
    path::{Path, PathBuf},
    process::Command,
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

fn run_git(args: &[&str]) -> Result<String, GitError> {
    let out = Command::new("git")
        .args(args)
        .output()
        .map_err(|e| GitError(format!("could not run git: {e}")))?;
    if out.status.success() {
        Ok(String::from_utf8_lossy(&out.stdout).trim().to_owned())
    } else {
        let msg = String::from_utf8_lossy(&out.stderr).trim().to_owned();
        Err(GitError(if msg.is_empty() {
            format!("git {} failed", args.join(" "))
        } else {
            msg
        }))
    }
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
        Err(e) if e.0.contains("already exists") => pr_view(gh, worktree),
        Err(e) => Err(e),
    }
}

/// The branch's existing PR, from `gh pr view`.
pub(crate) fn pr_view(gh: &Path, worktree: &Path) -> Result<PrInfo, GitError> {
    let args: Vec<String> = vec![
        "pr".into(),
        "view".into(),
        "--json".into(),
        "state,url,baseRefName,headRefOid".into(),
    ];
    let out = run_gh(gh, worktree, &args)?;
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
    Ok(PrInfo {
        url: url.to_owned(),
        state: state.to_owned(),
    })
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

fn default_branch(root: &str) -> Result<String, GitError> {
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

pub(crate) fn worktrees_dir(db_path: &str) -> PathBuf {
    if db_path == ":memory:" {
        return std::env::temp_dir().join("tabsh-memory-worktrees");
    }
    match Path::new(db_path)
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
    {
        Some(p) => p.join("worktrees"),
        None => PathBuf::from("worktrees"),
    }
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
        assert_eq!(
            calls[1],
            vec!["pr", "view", "--json", "state,url,baseRefName,headRefOid"]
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
}
