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
}
