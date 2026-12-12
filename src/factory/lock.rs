//! One factory per repo (F1.4): a lock file beside the daemon's token file.

use std::{
    fs::{File, OpenOptions},
    io::{Read, Seek, Write},
    os::unix::{fs::OpenOptionsExt, io::AsRawFd},
    path::{Path, PathBuf},
};

/// The lock a running factory holds; the lock goes when it is dropped or the process dies.
pub(crate) struct Lock {
    _file: File,
}

/// `factory.<owner>-<repo>.lock` in `dir`.
pub(crate) fn lock_path(dir: &Path, repo: &str) -> PathBuf {
    dir.join(format!("factory.{}.lock", repo.replace('/', "-")))
}

impl Lock {
    /// Takes the lock for `repo`, or says which pid holds it.
    pub(crate) fn take(dir: &Path, repo: &str) -> Result<Lock, String> {
        let path = lock_path(dir, repo);
        let mut file = OpenOptions::new()
            .read(true)
            .write(true)
            .create(true)
            .truncate(false)
            .mode(0o600)
            .custom_flags(libc::O_NOFOLLOW)
            .open(&path)
            .map_err(|e| format!("can't open {}: {e}", path.display()))?;
        // SAFETY: flock(2) on a descriptor this function owns. The kernel drops
        // the lock when the process dies, so a dead holder never blocks us.
        if unsafe { libc::flock(file.as_raw_fd(), libc::LOCK_EX | libc::LOCK_NB) } != 0 {
            let mut held = String::new();
            let _ = file.read_to_string(&mut held);
            let pid = held.trim();
            return Err(format!(
                "another tabsh factory already runs for {repo} (pid {})",
                if pid.is_empty() { "unknown" } else { pid }
            ));
        }
        file.set_len(0)
            .and_then(|()| file.rewind())
            .and_then(|()| writeln!(file, "{}", std::process::id()))
            .map_err(|e| format!("can't write {}: {e}", path.display()))?;
        Ok(Lock { _file: file })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::os::unix::fs::symlink;

    fn dir(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("tabsh-lock-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    // F1.4: the name, and a second taker is refused with the first's pid.
    #[test]
    fn f1_4_a_second_factory_for_the_repo_is_refused_naming_the_first_pid() {
        let d = dir("second");
        assert_eq!(
            lock_path(&d, "acme/app").file_name().unwrap(),
            "factory.acme-app.lock"
        );
        let first = Lock::take(&d, "acme/app").unwrap();
        let err = Lock::take(&d, "acme/app").err().expect("refused");
        assert!(err.contains(&std::process::id().to_string()), "{err}");
        assert!(err.contains("acme/app"), "{err}");
        drop(first);
        assert!(
            Lock::take(&d, "acme/app").is_ok(),
            "free again once dropped"
        );
    }

    #[test]
    fn f1_4_two_repos_never_block_each_other() {
        let d = dir("repos");
        let _a = Lock::take(&d, "acme/app").unwrap();
        assert!(Lock::take(&d, "acme/other").is_ok());
    }

    // F1.4: a lock file left by a dead process is taken over, and now holds our pid.
    #[test]
    fn f1_4_a_lock_whose_pid_is_dead_is_taken_over() {
        let d = dir("stale");
        std::fs::write(lock_path(&d, "acme/app"), "999999999\n").unwrap();
        let _lock = Lock::take(&d, "acme/app").expect("taken over");
        let text = std::fs::read_to_string(lock_path(&d, "acme/app")).unwrap();
        assert_eq!(text.trim(), std::process::id().to_string());
    }

    // F1.4: the file is opened O_NOFOLLOW, so a planted symlink is not written through.
    #[test]
    fn f1_4_a_symlink_in_place_of_the_lock_file_is_refused() {
        let d = dir("link");
        let target = d.join("victim");
        std::fs::write(&target, "keep me").unwrap();
        symlink(&target, lock_path(&d, "acme/app")).unwrap();
        assert!(Lock::take(&d, "acme/app").is_err());
        assert_eq!(std::fs::read_to_string(&target).unwrap(), "keep me");
    }
}
