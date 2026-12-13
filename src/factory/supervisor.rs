//! The daemon's side of an added repo (autostart F1.5, F1.8, F2.1, F2.5): it
//! clones the repo into the repos folder, then runs `tabsh factory --supervised`
//! there as a process of its own. The loop's stdin is a pipe only this holds,
//! so the loop exits when the daemon does, however it ends.
//!
//! Paths: `<repos folder>/<owner>/<name>`, built from the two parts
//! `valid_repo` checked, with no level under the repos folder a symlink. A
//! clone lands in `<repos folder>/.cloning/<owner>/<name>` first (a GitHub
//! owner never starts with `.`), and that is the only folder this ever deletes.

use std::{
    collections::{HashMap, HashSet},
    os::unix::process::CommandExt,
    path::{Path, PathBuf},
    process::{ChildStdin, Command, Stdio},
    sync::{
        Arc, Mutex,
        atomic::{AtomicU64, Ordering},
    },
    time::Duration,
};

/// How long a clone may take before it is stopped (F1.5).
pub(crate) const CLONE_LIMIT: Duration = Duration::from_secs(15 * 60);

/// Where an added repo stands (F4.1).
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) enum RepoState {
    Cloning,
    /// `gh`'s message, or why the clone could not land.
    CloneFailed(String),
    Running,
    /// Why it is not running.
    Stopped(String),
}

impl RepoState {
    /// The state's name in `GET /api/factory`.
    pub(crate) fn name(&self) -> &'static str {
        match self {
            RepoState::Cloning => "cloning",
            RepoState::CloneFailed(_) => "clone_failed",
            RepoState::Running => "running",
            RepoState::Stopped(_) => "stopped",
        }
    }
    pub(crate) fn reason(&self) -> Option<&str> {
        match self {
            RepoState::CloneFailed(r) | RepoState::Stopped(r) => Some(r),
            _ => None,
        }
    }
}

struct Entry {
    state: RepoState,
    /// Bumped each time the repo starts cloning: a clone whose number is no
    /// longer the repo's (removed, or added again) is dropped.
    generation: u64,
    /// The write end of the loop's stdin: dropping it ends the loop (F2.5).
    stdin: Option<ChildStdin>,
    /// The clone's or the loop's process group, so it can be stopped.
    group: Option<i32>,
}

/// The added repos' clones and loops, in the daemon's memory.
pub(crate) struct Supervisor {
    repos_dir: PathBuf,
    /// The loop's binary: this daemon's own.
    program: PathBuf,
    /// What the loop needs beyond the daemon's environment to find this daemon.
    env: Vec<(&'static str, String)>,
    clone_limit: Duration,
    /// Off in tests that only check the routes: a clone is recorded, never run.
    live: bool,
    generations: AtomicU64,
    repos: Mutex<HashMap<String, Entry>>,
    /// The repos a `POST /api/factory/repos` is adding now.
    in_flight: Mutex<HashSet<String>>,
    /// How many clones are under way: only the last one out clears `.cloning`.
    cloning: Mutex<usize>,
}

impl Supervisor {
    /// The supervisor of the daemon whose database is `db_path`, at `self_url`.
    pub(crate) fn new(data_dir: &Path, program: PathBuf, self_url: &str, db_path: &str) -> Self {
        Supervisor {
            repos_dir: data_dir.join("repos"),
            program,
            env: vec![
                ("TABSH_URL", self_url.to_owned()),
                ("TABSH_DB", db_path.to_owned()),
            ],
            clone_limit: CLONE_LIMIT,
            live: true,
            generations: AtomicU64::new(0),
            repos: Mutex::default(),
            in_flight: Mutex::default(),
            cloning: Mutex::default(),
        }
    }

    /// The daemon's own: the repos folder beside its database (as an absolute
    /// path, since a loop runs in its clone), and this binary as the loop.
    pub(crate) fn for_daemon(db_path: &str, self_url: &str) -> Self {
        let db = Path::new(db_path);
        let dir = db
            .parent()
            .filter(|p| !p.as_os_str().is_empty())
            .unwrap_or(Path::new("."));
        let dir = std::fs::canonicalize(dir).unwrap_or_else(|_| dir.to_path_buf());
        let db = db
            .file_name()
            .map_or_else(|| db.to_path_buf(), |f| dir.join(f));
        let program = std::env::current_exe().unwrap_or_else(|_| PathBuf::from("tabsh"));
        Supervisor::new(&dir, program, self_url, &db.display().to_string())
    }

    /// One that records what it is asked and runs nothing: for route tests.
    #[cfg(test)]
    pub(crate) fn inert() -> Self {
        Supervisor {
            live: false,
            ..Supervisor::new(
                &std::env::temp_dir().join("tabsh-test-inert"),
                PathBuf::from("/nonexistent"),
                "http://127.0.0.1:7681",
                ":memory:",
            )
        }
    }

    /// `<repos folder>/<owner>/<name>`.
    pub(crate) fn path_of(&self, repo: &str) -> PathBuf {
        let (owner, name) = repo.split_once('/').unwrap_or((repo, ""));
        self.repos_dir.join(owner).join(name)
    }

    /// The repo's state, if this daemon has started its clone.
    pub(crate) fn state(&self, repo: &str) -> Option<RepoState> {
        self.repos
            .lock()
            .unwrap()
            .get(repo)
            .map(|e| e.state.clone())
    }

    /// Sets `repo`'s state, as if a clone had got there.
    #[cfg(test)]
    pub(crate) fn set(&self, repo: &str, state: RepoState) {
        let mut all = self.repos.lock().unwrap();
        let e = all.entry(repo.to_owned()).or_insert_with(|| Entry {
            state: RepoState::Cloning,
            generation: 0,
            stdin: None,
            group: None,
        });
        e.state = state;
    }

    /// Claims `repo` for one add; None while another add of it runs, in any case.
    pub(crate) fn claim(self: &Arc<Self>, repo: &str) -> Option<Claim> {
        let key = repo.to_ascii_lowercase();
        self.in_flight
            .lock()
            .unwrap()
            .insert(key.clone())
            .then(|| Claim(self.clone(), key))
    }

    /// Marks `repo` cloning, under a new generation, and clones it on a thread
    /// of its own; once cloned, its loop starts (F1.5, F2.1).
    pub(crate) fn begin_clone(self: &Arc<Self>, repo: &str) {
        let generation = self.generations.fetch_add(1, Ordering::SeqCst) + 1;
        self.repos.lock().unwrap().insert(
            repo.to_owned(),
            Entry {
                state: RepoState::Cloning,
                generation,
                stdin: None,
                group: None,
            },
        );
        if !self.live {
            return;
        }
        let me = self.clone();
        let repo = repo.to_owned();
        std::thread::spawn(move || me.clone_repo(&repo, generation));
    }

    /// Kills every clone under way, as the daemon shuts down: a clone's time
    /// limit lives in the daemon, so a clone left running would have none (F1.5).
    pub(crate) fn stop_clones(&self) {
        for e in self.repos.lock().unwrap().values() {
            if let (RepoState::Cloning, Some(group)) = (&e.state, e.group) {
                // SAFETY: a plain kill(2) of the process group the clone started in.
                unsafe { libc::kill(-group, libc::SIGKILL) };
            }
        }
    }

    /// Clones `repo` and starts its loop, or marks it clone failed (F1.5, F1.8).
    /// Dropped, with its `.cloning` folder, when `generation` is no longer the repo's.
    fn clone_repo(self: &Arc<Self>, repo: &str, generation: u64) {
        let current = || {
            self.repos
                .lock()
                .unwrap()
                .get(repo)
                .is_some_and(|e| e.generation == generation)
        };
        let landed = self.clone_into_place(repo, generation, &current);
        let mut all = self.repos.lock().unwrap();
        let Some(entry) = all.get_mut(repo).filter(|e| e.generation == generation) else {
            return;
        };
        entry.group = None;
        match landed {
            Err(why) => entry.state = RepoState::CloneFailed(why),
            Ok(clone) => {
                drop(all);
                if let Err(why) = self.start_loop(repo, generation, &clone) {
                    self.set_state(repo, generation, RepoState::Stopped(why));
                }
            }
        }
    }

    fn set_state(&self, repo: &str, generation: u64, state: RepoState) {
        if let Some(e) = self
            .repos
            .lock()
            .unwrap()
            .get_mut(repo)
            .filter(|e| e.generation == generation)
        {
            e.state = state;
        }
    }

    /// Clones into `.cloning/<owner>/<name>` and moves it to `<owner>/<name>`, or says
    /// why not. Whatever happens, its `.cloning` folder is gone afterwards.
    fn clone_into_place(
        &self,
        repo: &str,
        generation: u64,
        current: &dyn Fn() -> bool,
    ) -> Result<PathBuf, String> {
        let (owner, name) = repo
            .split_once('/')
            .filter(|_| super::valid_repo(repo))
            .ok_or_else(|| format!("{repo} is not owner/name"))?;
        std::fs::create_dir_all(&self.repos_dir)
            .map_err(|e| format!("can't make {}: {e}", self.repos_dir.display()))?;
        let cloning = self.repos_dir.join(".cloning");
        let staging = cloning.join(owner).join(name);
        let _under_way = {
            // Made and counted under one lock, so a clone that ends meanwhile keeps them.
            let mut n = self.cloning.lock().unwrap();
            plain_dir(&cloning)?;
            plain_dir(&cloning.join(owner))?;
            *n += 1;
            UnderWay(self)
        };
        // A clone the daemon left behind: only ever under `.cloning`.
        remove_staging(&staging)?;
        let out = super::wait::run_with_timeout_in(
            clone_command(repo, &staging),
            self.clone_limit,
            |group| {
                if let Some(e) = self
                    .repos
                    .lock()
                    .unwrap()
                    .get_mut(repo)
                    .filter(|e| e.generation == generation)
                {
                    e.group = Some(group);
                }
            },
        );
        let landed = match out {
            Err(e) => Err(format!("gh repo clone: {e}")),
            Ok(o) if !o.status.success() => {
                let msg = String::from_utf8_lossy(&o.stderr).trim().to_owned();
                Err(if msg.is_empty() {
                    "gh repo clone failed".to_owned()
                } else {
                    msg
                })
            }
            Ok(_) if !current() => Err("dropped: the repo was removed or added again".into()),
            Ok(_) => self.move_into_place(owner, name, &staging),
        };
        let _ = remove_staging(&staging);
        landed
    }

    fn move_into_place(&self, owner: &str, name: &str, staging: &Path) -> Result<PathBuf, String> {
        not_a_link(staging)?;
        plain_dir(&self.repos_dir.join(owner))?;
        let dest = self.repos_dir.join(owner).join(name);
        if dest.symlink_metadata().is_ok() {
            return Err(format!("{} already exists", dest.display()));
        }
        std::fs::rename(staging, &dest)
            .map_err(|e| format!("can't move the clone to {}: {e}", dest.display()))?;
        Ok(dest)
    }

    /// Starts `tabsh factory --supervised` in `clone`: its cwd, its own process
    /// group, the daemon's environment, and a stdin only this holds (F2.1, F2.5).
    fn start_loop(
        self: &Arc<Self>,
        repo: &str,
        generation: u64,
        clone: &Path,
    ) -> Result<(), String> {
        // Under the lock from check to record: a repo removed or added again
        // since its clone began gets no loop (and no entry back).
        let mut all = self.repos.lock().unwrap();
        let Some(entry) = all.get_mut(repo).filter(|e| e.generation == generation) else {
            return Ok(());
        };
        let mut cmd = Command::new(&self.program);
        cmd.args(["factory", "--supervised"])
            .current_dir(clone)
            .envs(self.env.iter().map(|(k, v)| (*k, v)))
            // The loop is not a card's process.
            .env_remove("TABSH_SESSION_ID")
            .stdin(Stdio::piped())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .process_group(0);
        let mut child = cmd
            .spawn()
            .map_err(|e| format!("can't start tabsh factory: {e}"))?;
        entry.state = RepoState::Running;
        entry.stdin = child.stdin.take();
        let group = child.id() as i32;
        entry.group = Some(group);
        // Reaped when it exits, and its group forgotten, since its id may be
        // reused; it keeps its last state until slice 2's restart.
        // Weak: the supervisor, and so the loop's stdin, must not outlive the daemon's hold on it.
        let me = Arc::downgrade(self);
        let repo = repo.to_owned();
        std::thread::spawn(move || {
            let _ = child.wait();
            let Some(me) = me.upgrade() else { return };
            if let Some(e) = me
                .repos
                .lock()
                .unwrap()
                .get_mut(&repo)
                .filter(|e| e.generation == generation && e.group == Some(group))
            {
                e.group = None;
                e.stdin = None;
            }
        });
        Ok(())
    }
}

/// A clone under way; the last one to end clears the empty `.cloning` folders.
struct UnderWay<'a>(&'a Supervisor);

impl Drop for UnderWay<'_> {
    fn drop(&mut self) {
        let mut n = self.0.cloning.lock().unwrap();
        *n -= 1;
        if *n > 0 {
            return;
        }
        let cloning = self.0.repos_dir.join(".cloning");
        if not_a_link(&cloning).is_err() {
            return;
        }
        // Empty folders only: `remove_dir` neither follows a symlink nor deletes what holds files.
        for owner in std::fs::read_dir(&cloning).into_iter().flatten().flatten() {
            let _ = std::fs::remove_dir(owner.path());
        }
        let _ = std::fs::remove_dir(&cloning);
    }
}

/// A held claim on adding one repo; dropping it lets the repo be added again.
pub(crate) struct Claim(Arc<Supervisor>, String);

impl Drop for Claim {
    fn drop(&mut self) {
        self.0.in_flight.lock().unwrap().remove(&self.1);
    }
}

/// `gh repo clone <owner/name> <dest>`: fixed argv, no prompt, no stdin (F1.5).
pub(crate) fn clone_command(repo: &str, dest: &Path) -> Command {
    super::gh::gh_command(&[
        "repo".to_owned(),
        "clone".to_owned(),
        repo.to_owned(),
        dest.display().to_string(),
    ])
}

/// Refuses a symlink at `path`, which nothing here may follow.
fn not_a_link(path: &Path) -> Result<(), String> {
    match path.symlink_metadata() {
        Ok(m) if m.is_symlink() => Err(format!("{} is a symlink", path.display())),
        _ => Ok(()),
    }
}

/// `path` as a real folder (made if missing), never a symlink.
fn plain_dir(path: &Path) -> Result<(), String> {
    not_a_link(path)?;
    match std::fs::create_dir(path) {
        Ok(()) => {}
        Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => {}
        Err(e) => return Err(format!("can't make {}: {e}", path.display())),
    }
    not_a_link(path)?;
    if path.is_dir() {
        Ok(())
    } else {
        Err(format!("{} is not a folder", path.display()))
    }
}

/// Deletes a `.cloning/<owner>/<name>` folder, the only kind this deletes; a symlink there is refused, not followed.
fn remove_staging(staging: &Path) -> Result<(), String> {
    not_a_link(staging)?;
    match std::fs::remove_dir_all(staging) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(format!("can't clear {}: {e}", staging.display())),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::factory::gh::tests::FakeGh;
    use crate::test_support::scratch;
    use std::os::unix::fs::{PermissionsExt, symlink};
    use std::time::Instant;

    /// A loop stand-in: it writes what it was started with to `seen`, then reads stdin until EOF.
    fn fake_loop(dir: &Path) -> (PathBuf, PathBuf) {
        let seen = dir.join("seen");
        let program = dir.join("fake-tabsh");
        std::fs::write(
            &program,
            format!(
                "#!/bin/sh\n{{ pwd -P; echo \"$@\"; ps -o pgid= -p $$; echo $$; echo \"$TABSH_URL\"; echo \"$TABSH_DB\"; echo \"${{TABSH_SESSION_ID-unset}}\"; }} > '{seen}.tmp'\nmv '{seen}.tmp' '{seen}'\nexec cat\n",
                seen = seen.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&program, std::fs::Permissions::from_mode(0o755)).unwrap();
        (program, seen)
    }

    fn supervisor(dir: &Path) -> (Arc<Supervisor>, PathBuf) {
        let (program, seen) = fake_loop(dir);
        let sup = Supervisor::new(
            &dir.join("data"),
            program,
            "http://127.0.0.1:4242",
            "/x/state.db",
        );
        (Arc::new(sup), seen)
    }

    /// Clones `repo` as the route does, waiting for the result.
    fn clone_now(sup: &Arc<Supervisor>, repo: &str) -> RepoState {
        let generation = sup.generations.fetch_add(1, Ordering::SeqCst) + 1;
        sup.repos.lock().unwrap().insert(
            repo.to_owned(),
            Entry {
                state: RepoState::Cloning,
                generation,
                stdin: None,
                group: None,
            },
        );
        sup.clone_repo(repo, generation);
        sup.state(repo).unwrap()
    }

    /// A fake `gh` whose clone makes the folder it is given and a README in it.
    const CLONES: &str = "mkdir -p \"$4\" && echo hi > \"$4/README.md\"";

    fn wait_for(path: &Path) -> String {
        let start = Instant::now();
        while start.elapsed() < Duration::from_secs(5) {
            if let Ok(s) = std::fs::read_to_string(path) {
                return s;
            }
            std::thread::sleep(Duration::from_millis(20));
        }
        panic!("{} never appeared", path.display());
    }

    // F1.5: the clone lands in .cloning, then moves to <repos>/<owner>/<name>; nothing is left in .cloning.
    #[test]
    fn f1_5_a_clone_moves_from_cloning_to_owner_name() {
        let dir = scratch();
        // The clone that runs records its prompt setting and whether stdin held anything.
        let env = dir.join("clone-env");
        let gh = FakeGh::with(
            false,
            "",
            &format!(
                "{CLONES}; {{ echo \"prompt=$GH_PROMPT_DISABLED\"; if read -r _; then echo stdin=data; else echo stdin=none; fi; }} > '{}'",
                env.display()
            ),
        );
        let (sup, _) = supervisor(&dir);
        let repos = dir.join("data/repos");
        assert_eq!(clone_now(&sup, "acme/app"), RepoState::Running);
        assert_eq!(
            gh.argv(),
            [vec![
                "repo".to_owned(),
                "clone".to_owned(),
                "acme/app".to_owned(),
                repos.join(".cloning/acme/app").display().to_string(),
            ]]
        );
        assert!(repos.join("acme/app/README.md").is_file());
        assert_eq!(
            std::fs::read_to_string(&env).unwrap(),
            "prompt=1\nstdin=none\n"
        );
        assert!(!repos.join(".cloning").exists());
        assert_eq!(sup.path_of("acme/app"), repos.join("acme/app"));
    }

    // F1.5: the clone is one fixed argv, with GH_PROMPT_DISABLED=1, no stdin, and a 15-minute limit.
    #[test]
    fn f1_5_the_clone_is_a_fixed_argv_with_no_prompt_and_a_15_minute_limit() {
        let _gh = FakeGh::new(false);
        let cmd = clone_command("acme/app", Path::new("/r/.cloning/acme/app"));
        let args: Vec<_> = cmd.get_args().map(|a| a.to_str().unwrap()).collect();
        assert_eq!(args, ["repo", "clone", "acme/app", "/r/.cloning/acme/app"]);
        assert!(
            cmd.get_envs()
                .any(|(k, v)| k == "GH_PROMPT_DISABLED" && v.is_some_and(|v| v == "1"))
        );
        assert_eq!(CLONE_LIMIT, Duration::from_secs(900));
        let sup = Supervisor::new(Path::new("/d"), PathBuf::from("/t"), "u", "d");
        assert_eq!(sup.clone_limit, Duration::from_secs(900));
    }

    // F1.8: a failed clone reads clone failed with gh's message, and only its own .cloning folder goes.
    #[test]
    fn f1_8_a_failed_clone_reads_clone_failed_and_deletes_only_its_cloning_folder() {
        let _gh = FakeGh::with(true, "", "mkdir -p \"$4\" && touch \"$4/partial\"");
        let dir = scratch();
        let (sup, _) = supervisor(&dir);
        let repos = dir.join("data/repos");
        for keep in [".cloning/acme/other/keep", "acme/web/keep"] {
            std::fs::create_dir_all(repos.join(keep).parent().unwrap()).unwrap();
            std::fs::write(repos.join(keep), "").unwrap();
        }
        assert_eq!(
            clone_now(&sup, "acme/app"),
            RepoState::CloneFailed("HTTP 403: Resource not accessible".into())
        );
        assert!(!repos.join(".cloning/acme/app").exists());
        assert!(!repos.join("acme/app").exists());
        assert!(repos.join(".cloning/acme/other/keep").exists());
        assert!(repos.join("acme/web/keep").exists());
    }

    // F1.8: a clone past its limit is stopped, and reads clone failed.
    #[test]
    fn f1_8_a_clone_past_its_limit_reads_clone_failed() {
        let _gh = FakeGh::with(false, "", "mkdir -p \"$4\"; sleep 5");
        let dir = scratch();
        let (program, _) = fake_loop(&dir);
        let sup = Arc::new(Supervisor {
            clone_limit: Duration::from_millis(300),
            ..Supervisor::new(&dir.join("data"), program, "u", "d")
        });
        let start = Instant::now();
        let state = clone_now(&sup, "acme/app");
        assert!(start.elapsed() < Duration::from_secs(4));
        assert!(
            matches!(&state, RepoState::CloneFailed(m) if m.contains("timed out")),
            "{state:?}"
        );
        assert!(!dir.join("data/repos/.cloning/acme/app").exists());
    }

    // F1.5: the daemon's shutdown kills a clone under way, whose limit would otherwise die with it.
    #[test]
    fn f1_5_stopping_the_clones_kills_a_clone_under_way() {
        let dir = scratch();
        let pid_file = dir.join("clone-pid");
        let _gh = FakeGh::with(
            false,
            "",
            &format!(
                "mkdir -p \"$4\"; echo $$ > '{f}.tmp'; mv '{f}.tmp' '{f}'; exec sleep 30",
                f = pid_file.display()
            ),
        );
        let (sup, _) = supervisor(&dir);
        sup.begin_clone("acme/app");
        let pid: i32 = wait_for(&pid_file).trim().parse().unwrap();
        sup.stop_clones();
        let start = Instant::now();
        // SAFETY: kill(2) with signal 0 only asks whether the process exists.
        while unsafe { libc::kill(pid, 0) } == 0 {
            assert!(
                start.elapsed() < Duration::from_secs(5),
                "the clone outlived stop_clones"
            );
            std::thread::sleep(Duration::from_millis(20));
        }
    }

    // F1.8: a clone that ends leaves the `.cloning` folders another clone under way made;
    // the last one out clears them.
    #[test]
    fn f1_8_a_clone_that_ends_leaves_the_folders_of_one_under_way() {
        let dir = scratch();
        let started = dir.join("started");
        let _gh = FakeGh::with(
            false,
            "",
            &format!(
                "if [ \"$3\" = acme/slow ]; then touch '{}'; sleep 1; {CLONES}; else echo nope >&2; exit 1; fi",
                started.display()
            ),
        );
        let (sup, _) = supervisor(&dir);
        let repos = dir.join("data/repos");
        sup.begin_clone("acme/slow");
        wait_for(&started);
        assert_eq!(
            clone_now(&sup, "acme/app"),
            RepoState::CloneFailed("nope".into())
        );
        assert!(
            repos
                .join(".cloning/acme")
                .symlink_metadata()
                .is_ok_and(|m| m.is_dir()),
            "the clone under way lost its folder"
        );
        let start = Instant::now();
        while sup.state("acme/slow") == Some(RepoState::Cloning) {
            assert!(start.elapsed() < Duration::from_secs(5));
            std::thread::sleep(Duration::from_millis(20));
        }
        assert_eq!(sup.state("acme/slow"), Some(RepoState::Running));
        assert!(repos.join("acme/slow/README.md").is_file());
        assert!(
            !repos.join(".cloning").exists(),
            "the last one out clears them"
        );
    }

    // F1.8: a symlink at any level under the repos folder fails the clone, and nothing is written through it.
    #[test]
    fn f1_8_a_symlink_at_any_level_fails_the_clone_and_follows_nothing() {
        for level in [
            ".cloning",
            ".cloning/acme",
            ".cloning/acme/app",
            "acme",
            "acme/app",
        ] {
            let _gh = FakeGh::with(false, "", CLONES);
            let dir = scratch();
            let (sup, _) = supervisor(&dir);
            let repos = dir.join("data/repos");
            // What the link points at already holds data, at each depth a path under it could reach.
            let outside = dir.join("outside");
            std::fs::create_dir_all(outside.join("app")).unwrap();
            std::fs::write(outside.join("keep"), "mine").unwrap();
            std::fs::write(outside.join("app/keep"), "mine").unwrap();
            let link = repos.join(level);
            std::fs::create_dir_all(link.parent().unwrap()).unwrap();
            symlink(&outside, &link).unwrap();
            let state = clone_now(&sup, "acme/app");
            for keep in ["keep", "app/keep"] {
                assert_eq!(
                    std::fs::read_to_string(outside.join(keep)).ok().as_deref(),
                    Some("mine"),
                    "{level}: {keep} lost"
                );
            }
            let mut there: Vec<_> = std::fs::read_dir(&outside)
                .unwrap()
                .map(|e| e.unwrap().file_name())
                .collect();
            there.sort();
            assert_eq!(there, ["app", "keep"], "{level}: written through");
            assert_eq!(
                std::fs::read_dir(outside.join("app")).unwrap().count(),
                1,
                "{level}: written through"
            );
            assert!(
                matches!(&state, RepoState::CloneFailed(m) if m.contains(&link.display().to_string())),
                "{level}: {state:?}"
            );
            assert!(
                link.symlink_metadata().unwrap().is_symlink(),
                "{level}: the link stays"
            );
        }
    }

    // F1.8: a clone never replaces the repo's folder: it fails, and what the folder holds stays.
    #[test]
    fn f1_8_a_clone_onto_an_existing_folder_fails_and_keeps_it() {
        let _gh = FakeGh::with(false, "", CLONES);
        let dir = scratch();
        let (sup, _) = supervisor(&dir);
        let repos = dir.join("data/repos");
        std::fs::create_dir_all(repos.join("acme/app")).unwrap();
        std::fs::write(repos.join("acme/app/keep"), "mine").unwrap();
        let state = clone_now(&sup, "acme/app");
        assert!(
            matches!(&state, RepoState::CloneFailed(m) if m.ends_with("already exists")),
            "{state:?}"
        );
        assert_eq!(
            std::fs::read_to_string(repos.join("acme/app/keep")).unwrap(),
            "mine"
        );
        assert!(!repos.join("acme/app/README.md").exists());
        assert!(!repos.join(".cloning").exists());
    }

    // F1.5: a clone whose repo was removed or added again meanwhile is dropped: no move, no state write.
    #[test]
    fn f1_5_a_clone_of_an_older_generation_is_dropped() {
        let _gh = FakeGh::with(false, "", CLONES);
        let dir = scratch();
        let (sup, _) = supervisor(&dir);
        let repos = dir.join("data/repos");
        sup.repos.lock().unwrap().insert(
            "acme/app".into(),
            Entry {
                state: RepoState::Cloning,
                generation: 7,
                stdin: None,
                group: None,
            },
        );
        sup.clone_repo("acme/app", 6);
        assert_eq!(sup.state("acme/app"), Some(RepoState::Cloning));
        assert!(!repos.join("acme/app").exists());
        assert!(!repos.join(".cloning/acme/app").exists());
    }

    // F1.5: a loop for a repo removed or added again since its clone began never starts.
    #[test]
    fn f1_5_a_loop_of_an_older_generation_never_starts() {
        let dir = scratch();
        let (sup, seen) = supervisor(&dir);
        let clone = dir.join("clone");
        std::fs::create_dir_all(&clone).unwrap();
        sup.repos.lock().unwrap().insert(
            "acme/app".into(),
            Entry {
                state: RepoState::Cloning,
                generation: 7,
                stdin: None,
                group: None,
            },
        );
        sup.start_loop("acme/app", 6, &clone).unwrap();
        sup.start_loop("acme/gone", 6, &clone).unwrap();
        std::thread::sleep(Duration::from_millis(500));
        assert!(!seen.exists(), "a loop started");
        assert_eq!(sup.state("acme/app"), Some(RepoState::Cloning));
        assert_eq!(sup.state("acme/gone"), None, "a removed repo came back");
    }

    // F2.5: once the loop exits, its process group is forgotten: its id may be reused.
    #[test]
    fn f2_5_a_loop_that_exits_lets_go_of_its_group() {
        let dir = scratch();
        let (sup, seen) = supervisor(&dir);
        let clone = dir.join("clone");
        std::fs::create_dir_all(&clone).unwrap();
        sup.set("acme/app", RepoState::Cloning);
        sup.start_loop("acme/app", 0, &clone).unwrap();
        wait_for(&seen);
        let group = || sup.repos.lock().unwrap()["acme/app"].group;
        assert!(group().is_some());
        // The loop's stdin ends, so it exits.
        sup.repos.lock().unwrap().get_mut("acme/app").unwrap().stdin = None;
        let start = Instant::now();
        while group().is_some() {
            assert!(
                start.elapsed() < Duration::from_secs(5),
                "the exited loop's group is still held"
            );
            std::thread::sleep(Duration::from_millis(20));
        }
    }

    // F2.1: the loop is `<program> factory --supervised`, in the clone, in its own process group,
    // with the daemon's address and database; F2.5: dropping the daemon's end of stdin ends it.
    #[test]
    fn f2_1_the_loop_runs_supervised_in_the_clone_in_its_own_group() {
        let dir = scratch();
        let (sup, seen) = supervisor(&dir);
        let clone = dir.join("clone");
        std::fs::create_dir_all(&clone).unwrap();
        sup.set("acme/app", RepoState::Cloning);
        sup.start_loop("acme/app", 0, &clone).unwrap();
        let seen = wait_for(&seen);
        let lines: Vec<&str> = seen.lines().map(str::trim).collect();
        assert_eq!(
            lines[0],
            std::fs::canonicalize(&clone).unwrap().to_str().unwrap()
        );
        assert_eq!(lines[1], "factory --supervised");
        assert_eq!(lines[2], lines[3], "its own process group");
        assert_eq!(lines[4], "http://127.0.0.1:4242");
        assert_eq!(lines[5], "/x/state.db");
        assert_eq!(lines[6], "unset", "not inside a card");
        assert_eq!(sup.state("acme/app"), Some(RepoState::Running));
        let pid: i32 = lines[3].parse().unwrap();
        drop(sup);
        let start = Instant::now();
        // SAFETY: kill(2) with signal 0 only asks whether the process exists.
        while unsafe { libc::kill(pid, 0) } == 0 {
            assert!(
                start.elapsed() < Duration::from_secs(5),
                "the loop outlived its stdin"
            );
            std::thread::sleep(Duration::from_millis(20));
        }
    }
}
