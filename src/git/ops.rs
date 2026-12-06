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

fn default_branch(root: &str) -> Result<String, GitError> {
    if let Ok(b) = run_git(&[
        "-C",
        root,
        "symbolic-ref",
        "--short",
        "refs/remotes/origin/HEAD",
    ]) && let Some(b) = b.strip_prefix("origin/")
    {
        return Ok(b.to_owned());
    }
    if let Ok(b) = run_git(&["-C", root, "symbolic-ref", "--short", "HEAD"])
        && !b.is_empty()
    {
        return Ok(b);
    }
    Err(GitError(
        "could not determine the repository's default branch (detached HEAD)".into(),
    ))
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

pub(crate) fn create_worktree(
    repo_root: &Path,
    worktree: &Path,
    branch: &str,
    base: &str,
) -> Result<(), GitError> {
    if let Some(parent) = worktree.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| GitError(format!("could not create {}: {e}", parent.display())))?;
    }
    let root_s = repo_root.to_string_lossy().into_owned();
    let wt_s = worktree.to_string_lossy().into_owned();
    match run_git(&["-C", &root_s, "worktree", "add", "-b", branch, &wt_s, base]) {
        Ok(_) => Ok(()),
        Err(e) => {
            // Remove any partial worktree and branch git left behind.
            if worktree.is_dir() {
                let _ = std::fs::remove_dir_all(worktree);
            } else if worktree.exists() {
                let _ = std::fs::remove_file(worktree);
            }
            let _ = run_git(&["-C", &root_s, "worktree", "prune"]);
            let _ = run_git(&["-C", &root_s, "branch", "-D", branch]);
            Err(e)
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
