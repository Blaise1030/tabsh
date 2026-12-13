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
        mpsc,
    },
    time::{Duration, Instant},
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
    /// When a stopped loop starts again, in unix milliseconds (F2.4).
    retry_at: Option<u64>,
    /// How many times in a row the loop exited before a 5-minute run (F2.4).
    exits: u32,
}

impl Entry {
    fn new(state: RepoState, generation: u64) -> Self {
        Entry {
            state,
            generation,
            stdin: None,
            group: None,
            retry_at: None,
            exits: 0,
        }
    }
}

/// The added repos' clones and loops, in the daemon's memory.
pub(crate) struct Supervisor {
    repos_dir: PathBuf,
    /// The loop's binary: this daemon's own.
    program: PathBuf,
    /// What the loop needs beyond the daemon's environment to find this daemon.
    env: Vec<(&'static str, String)>,
    clone_limit: Duration,
    /// Where each loop's log goes: `<data folder>/factory` (F2.6).
    log_dir: PathBuf,
    /// One second of the restart's wait and of the 5-minute run that resets it (F2.4); shorter in tests.
    restart_unit: Duration,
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
            log_dir: data_dir.join("factory"),
            restart_unit: Duration::from_secs(1),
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

    /// The repo's state, and when a stopped loop starts again (unix ms), if this daemon has started its clone.
    pub(crate) fn status(&self, repo: &str) -> Option<(RepoState, Option<u64>)> {
        self.repos
            .lock()
            .unwrap()
            .get(repo)
            .map(|e| (e.state.clone(), e.retry_at))
    }

    /// On daemon start (F2.2): deletes a `.cloning` folder a stopped daemon left, and starts the
    /// loop of each added repo whose clone is ready. A repo with no clone reads clone failed, so
    /// Retry clones it again (F1.8).
    pub(crate) fn start_all(self: &Arc<Self>, added: &[String]) {
        // Only ever `.cloning`, and never through a symlink.
        let cloning = self.repos_dir.join(".cloning");
        if not_a_link(&cloning).is_ok() {
            let _ = std::fs::remove_dir_all(&cloning);
        }
        for repo in added {
            let generation = self.generations.fetch_add(1, Ordering::SeqCst) + 1;
            let path = self.path_of(repo);
            let ready = self.ready_clone(repo, &path);
            let state = match &ready {
                Ok(()) => RepoState::Running,
                Err(why) => RepoState::CloneFailed(why.clone()),
            };
            self.repos
                .lock()
                .unwrap()
                .insert(repo.clone(), Entry::new(state, generation));
            if ready.is_ok() && self.live {
                self.start_loop(repo, &path, generation);
            }
        }
    }

    /// `path`, `repo`'s clone, is a folder with no symlink on the way from the repos folder.
    fn ready_clone(&self, repo: &str, path: &Path) -> Result<(), String> {
        let owner = repo
            .split_once('/')
            .filter(|_| super::valid_repo(repo))
            .map(|(o, _)| o)
            .ok_or_else(|| format!("{repo} is not owner/name"))?;
        not_a_link(&self.repos_dir.join(owner))?;
        not_a_link(path)?;
        if path.is_dir() {
            Ok(())
        } else {
            Err(format!("no clone at {}", path.display()))
        }
    }

    /// Sets `repo`'s state, as if a clone had got there.
    #[cfg(test)]
    pub(crate) fn set(&self, repo: &str, state: RepoState) {
        let mut all = self.repos.lock().unwrap();
        let e = all
            .entry(repo.to_owned())
            .or_insert_with(|| Entry::new(RepoState::Cloning, 0));
        e.state = state;
    }

    /// Sets `repo` stopped, starting again at `retry_at` (unix ms).
    #[cfg(test)]
    pub(crate) fn set_stopped(&self, repo: &str, why: &str, retry_at: u64) {
        let mut all = self.repos.lock().unwrap();
        let e = all
            .entry(repo.to_owned())
            .or_insert_with(|| Entry::new(RepoState::Cloning, 0));
        e.state = RepoState::Stopped(why.to_owned());
        e.retry_at = Some(retry_at);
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
        self.repos
            .lock()
            .unwrap()
            .insert(repo.to_owned(), Entry::new(RepoState::Cloning, generation));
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
                self.start_loop(repo, &clone, generation);
            }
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
    /// When it exits, or can't start, the repo reads stopped and it starts again
    /// after the restart's wait (F2.4), while `generation` is still the repo's.
    fn start_loop(self: &Arc<Self>, repo: &str, clone: &Path, generation: u64) {
        let started = Instant::now();
        // Under the lock from check to record: a repo removed or added again
        // since its clone began, or since its loop stopped, gets no loop (and no entry back).
        let mut all = self.repos.lock().unwrap();
        let Some(entry) = all.get_mut(repo).filter(|e| e.generation == generation) else {
            return;
        };
        let mut run = match self.spawn_loop(repo, clone) {
            Ok(run) => run,
            Err(why) => {
                drop(all);
                return self.exited(repo, clone, generation, why, Duration::ZERO);
            }
        };
        entry.state = RepoState::Running;
        entry.retry_at = None;
        entry.stdin = run.child.stdin.take();
        entry.group = Some(run.child.id() as i32);
        drop(all);
        // A weak hold: a supervisor dropped (in tests) drops its loops' stdin too.
        let me = Arc::downgrade(self);
        let (repo, clone) = (repo.to_owned(), clone.to_path_buf());
        let group = run.child.id() as libc::pid_t;
        std::thread::spawn(move || {
            let status = run.child.wait();
            // What it started dies with it, so no orphaned `gh` runs beside the loop that replaces it.
            // SAFETY: a plain kill(2) of the process group the loop led; the group outlives its leader
            // only while it has members, so its id can't be another's yet.
            unsafe { libc::kill(-group, libc::SIGKILL) };
            // What it wrote to stderr last, once the pipe ends.
            let _ = run.stderr_done.recv_timeout(Duration::from_secs(1));
            let why = why_it_stopped(run.last_line.lock().unwrap().take(), status);
            if let Some(me) = me.upgrade() {
                me.exited(&repo, &clone, generation, why, started.elapsed());
            }
        });
    }

    /// The loop of `repo` stopped (F2.4): it reads stopped with `why` and the time it starts again,
    /// then starts again, unless the repo was removed or added again meanwhile.
    fn exited(
        self: &Arc<Self>,
        repo: &str,
        clone: &Path,
        generation: u64,
        why: String,
        ran_for: Duration,
    ) {
        let delay = {
            let mut all = self.repos.lock().unwrap();
            let Some(e) = all.get_mut(repo).filter(|e| e.generation == generation) else {
                return;
            };
            // In seconds of `restart_unit`, so a test can make 5 minutes short.
            let ran = Duration::from_secs_f64(ran_for.div_duration_f64(self.restart_unit));
            let (wait, exits) = restart_wait(e.exits, ran);
            e.exits = exits;
            let delay = self.restart_unit.saturating_mul(wait as u32);
            e.state = RepoState::Stopped(why);
            e.retry_at = Some(unix_ms().saturating_add(delay.as_millis() as u64));
            e.stdin = None;
            e.group = None;
            delay
        };
        let me = Arc::downgrade(self);
        let (repo, clone) = (repo.to_owned(), clone.to_path_buf());
        std::thread::spawn(move || {
            std::thread::sleep(delay);
            let Some(me) = me.upgrade() else { return };
            let due = me.repos.lock().unwrap().get(&repo).is_some_and(|e| {
                e.generation == generation && matches!(e.state, RepoState::Stopped(_))
            });
            if due {
                me.start_loop(&repo, &clone, generation);
            }
        });
    }

    /// Spawns the loop with its output piped to its log (F2.6): stderr's last line is kept for the row.
    fn spawn_loop(&self, repo: &str, clone: &Path) -> Result<Run, String> {
        let log = self.open_log(repo)?;
        let mut cmd = Command::new(&self.program);
        cmd.args(["factory", "--supervised"])
            .current_dir(clone)
            .envs(self.env.iter().map(|(k, v)| (*k, v)))
            // The loop is not a card's process.
            .env_remove("TABSH_SESSION_ID")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .process_group(0);
        let mut child = cmd
            .spawn()
            .map_err(|e| format!("can't start tabsh factory: {e}"))?;
        let last_line = Arc::new(Mutex::new(None));
        let (done, stderr_done) = mpsc::channel();
        if let Some(out) = child.stdout.take() {
            let log = log.try_clone().ok();
            std::thread::spawn(move || copy_lines(out, log, |_| {}));
        }
        if let Some(err) = child.stderr.take() {
            let last = last_line.clone();
            std::thread::spawn(move || {
                copy_lines(err, Some(log), |line| {
                    let line = line.trim();
                    // Rust prints this after a panic's message: the message is the reason.
                    if !line.is_empty() && !line.starts_with("note: run with `RUST_BACKTRACE=") {
                        *last.lock().unwrap() = Some(reason_of(line));
                    }
                });
                let _ = done.send(());
            });
        }
        Ok(Run {
            child,
            last_line,
            stderr_done,
        })
    }

    /// `<data folder>/factory/<owner>/<name>.log`, opened afresh; the last one moves to `.log.1`,
    /// replacing an older one (F2.6). No folder on the way may be a symlink.
    fn open_log(&self, repo: &str) -> Result<std::fs::File, String> {
        let (owner, name) = repo
            .split_once('/')
            .filter(|_| super::valid_repo(repo))
            .ok_or_else(|| format!("{repo} is not owner/name"))?;
        if let Some(data) = self.log_dir.parent() {
            std::fs::create_dir_all(data)
                .map_err(|e| format!("can't make {}: {e}", data.display()))?;
        }
        private_dir(&self.log_dir)?;
        let dir = self.log_dir.join(owner);
        private_dir(&dir)?;
        let log = dir.join(format!("{name}.log"));
        // rename(2) moves a symlink itself, never what it points at.
        match std::fs::rename(&log, dir.join(format!("{name}.log.1"))) {
            Ok(()) => {}
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => {}
            Err(e) => return Err(format!("can't move {}: {e}", log.display())),
        }
        open_log_file(&log).map_err(|e| format!("can't open {}: {e}", log.display()))
    }
}

/// A loop that was started: the process, and what its stderr said last.
struct Run {
    child: std::process::Child,
    /// Stderr's last line, as the row shows it.
    last_line: Arc<Mutex<Option<String>>>,
    /// Sent once stderr ends.
    stderr_done: mpsc::Receiver<()>,
}

/// The most of a stderr line the row keeps.
const REASON_LIMIT: usize = 500;

/// A stderr line as the row reads it: without the loop's own `tabsh factory: ` prefix, at most
/// [`REASON_LIMIT`] characters.
fn reason_of(line: &str) -> String {
    let line = line.strip_prefix("tabsh factory: ").unwrap_or(line);
    line.chars().take(REASON_LIMIT).collect()
}

/// Why a loop stopped, as its row reads it (F2.4): the last line it wrote to stderr, with the
/// signal when one ended it; else how it ended.
fn why_it_stopped(
    last_line: Option<String>,
    status: std::io::Result<std::process::ExitStatus>,
) -> String {
    use std::os::unix::process::ExitStatusExt;
    match (last_line, status.as_ref().ok().and_then(|s| s.signal())) {
        (Some(line), Some(sig)) => format!("{line} (killed by signal {sig})"),
        (Some(line), None) => line,
        (None, _) => how_it_ended(status),
    }
}

/// How a loop that wrote nothing to stderr ended.
fn how_it_ended(status: std::io::Result<std::process::ExitStatus>) -> String {
    use std::os::unix::process::ExitStatusExt;
    match status {
        Ok(s) => match (s.code(), s.signal()) {
            (Some(code), _) => format!("exited with status {code}"),
            (None, Some(sig)) => format!("killed by signal {sig}"),
            _ => "exited".to_owned(),
        },
        Err(e) => format!("can't tell how it ended: {e}"),
    }
}

/// Copies `from`, line by line, to `log` (when there is one), handing each line to `each`.
fn copy_lines(from: impl std::io::Read, log: Option<std::fs::File>, mut each: impl FnMut(&str)) {
    use std::io::{BufRead, Write};
    let mut from = std::io::BufReader::new(from);
    let mut line = Vec::new();
    loop {
        line.clear();
        match from.read_until(b'\n', &mut line) {
            Ok(0) | Err(_) => return,
            Ok(_) => {}
        }
        if let Some(mut log) = log.as_ref() {
            let _ = log.write_all(&line);
        }
        each(&String::from_utf8_lossy(&line));
    }
}

fn unix_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_millis() as u64)
}

/// The first wait before a restart, in seconds (F2.4).
const RESTART_BASE_SECS: u64 = 5;
/// A run this long starts the count of exits in a row again (F2.4).
const STEADY_RUN: Duration = Duration::from_secs(5 * 60);

/// After a loop exits: how many seconds until it starts again, and the count of exits in a row
/// after this one (F2.4). `next_wait(5, n)` for the n exits before this one: 5 s doubling to 5
/// minutes; a run of 5 minutes or more starts the count again.
pub(crate) fn restart_wait(exits: u32, ran_for: Duration) -> (u64, u32) {
    let exits = if ran_for >= STEADY_RUN { 0 } else { exits };
    (
        super::wait::next_wait(RESTART_BASE_SECS, exits),
        exits.saturating_add(1),
    )
}

/// Opens a loop's log for appending, mode 0600: always a new file (the last one was moved
/// aside), so neither a symlink nor a hard link put in its place is written through (F2.6).
pub(crate) fn open_log_file(path: &Path) -> std::io::Result<std::fs::File> {
    use std::os::unix::fs::OpenOptionsExt;
    std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .mode(0o600)
        // Appending: the stdout and stderr copies share it, and neither overwrites the other.
        .custom_flags(libc::O_NOFOLLOW | libc::O_APPEND)
        .open(path)
}

/// `path` as a real folder only the user can read (made 0700 if missing), never a symlink.
fn private_dir(path: &Path) -> Result<(), String> {
    use std::os::unix::fs::DirBuilderExt;
    not_a_link(path)?;
    match std::fs::DirBuilder::new().mode(0o700).create(path) {
        Ok(()) => {}
        Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => {}
        Err(e) => return Err(format!("can't make {}: {e}", path.display())),
    }
    plain_dir(path)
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
        sup.repos
            .lock()
            .unwrap()
            .insert(repo.to_owned(), Entry::new(RepoState::Cloning, generation));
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
        sup.repos
            .lock()
            .unwrap()
            .insert("acme/app".into(), Entry::new(RepoState::Cloning, 7));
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
        sup.repos
            .lock()
            .unwrap()
            .insert("acme/app".into(), Entry::new(RepoState::Cloning, 7));
        sup.start_loop("acme/app", &clone, 6);
        sup.start_loop("acme/gone", &clone, 6);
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
        sup.start_loop("acme/app", &clone, 0);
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
        let clone = run_in_clone(&sup, &dir, "acme/app");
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

    /// A loop stand-in whose body is `script`, started with `restart_unit` 20 ms, so a restart's
    /// 5 s wait is 100 ms here.
    fn quick(dir: &Path, script: &str) -> Arc<Supervisor> {
        let program = dir.join("fake-loop");
        std::fs::write(&program, format!("#!/bin/sh\n{script}\n")).unwrap();
        std::fs::set_permissions(&program, std::fs::Permissions::from_mode(0o755)).unwrap();
        Arc::new(Supervisor {
            restart_unit: Duration::from_millis(20),
            ..Supervisor::new(
                &dir.join("data"),
                program,
                "http://127.0.0.1:4242",
                "/x/state.db",
            )
        })
    }

    /// Starts `repo`'s loop in `dir/clone` as a clone that just landed does.
    fn run_in_clone(sup: &Arc<Supervisor>, dir: &Path, repo: &str) -> PathBuf {
        let clone = dir.join("clone");
        std::fs::create_dir_all(&clone).unwrap();
        let generation = sup.generations.fetch_add(1, Ordering::SeqCst) + 1;
        sup.repos
            .lock()
            .unwrap()
            .insert(repo.to_owned(), Entry::new(RepoState::Cloning, generation));
        sup.start_loop(repo, &clone, generation);
        clone
    }

    fn until(what: &str, limit: Duration, mut ok: impl FnMut() -> bool) {
        let start = Instant::now();
        while !ok() {
            assert!(start.elapsed() < limit, "{what}: not within {limit:?}");
            std::thread::sleep(Duration::from_millis(10));
        }
    }

    fn now_ms() -> u64 {
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_millis() as u64
    }

    // F2.4: the restart waits next_wait(5, exits in a row): 5 s doubling to 5 minutes; a run of
    // 5 minutes or more starts the count again.
    #[test]
    fn f2_4_the_restart_waits_5_s_doubling_to_5_minutes_and_resets_after_a_5_minute_run() {
        let short = Duration::from_secs(3);
        let mut exits = 0;
        let mut waits = vec![];
        for _ in 0..8 {
            let (wait, next) = restart_wait(exits, short);
            waits.push(wait);
            exits = next;
        }
        assert_eq!(waits, [5, 10, 20, 40, 80, 160, 300, 300]);
        assert_eq!(exits, 8);
        assert_eq!(
            restart_wait(8, Duration::from_secs(300)),
            (5, 1),
            "a 5-minute run resets the count"
        );
        assert_eq!(restart_wait(8, Duration::from_secs(299)), (300, 9));
        assert_eq!(restart_wait(u32::MAX, short).0, 300, "no overflow");
    }

    // F2.4: a loop that exits reads stopped, with the last line it wrote to stderr and when it
    // tries again; it starts again after the wait, which doubles while it keeps exiting.
    #[test]
    fn f2_4_a_loop_that_exits_reads_stopped_with_its_last_stderr_line_then_starts_again() {
        let dir = scratch();
        let starts = dir.join("starts");
        let sup = quick(
            &dir,
            &format!(
                "perl -MTime::HiRes=time -e 'printf \"%d\\n\", time*1000' >> '{}'\necho 'tabsh factory: gh not found' >&2\necho 'tabsh factory: label tabsh:factory:request is missing' >&2\necho fine\nexit 1",
                starts.display()
            ),
        );
        let before = now_ms();
        run_in_clone(&sup, &dir, "acme/app");
        until("stopped", Duration::from_secs(5), || {
            matches!(sup.state("acme/app"), Some(RepoState::Stopped(_)))
        });
        let (state, retry_at) = sup.status("acme/app").unwrap();
        assert_eq!(
            state,
            RepoState::Stopped("label tabsh:factory:request is missing".into())
        );
        let retry_at = retry_at.expect("a stopped loop says when it tries again");
        // The first wait is 5 units: 100 ms here.
        assert!(retry_at >= before + 100, "{retry_at} vs {before}");
        assert!(retry_at <= now_ms() + 100, "{retry_at}");
        // Started again, and again: at least 5, then 10, then 20 units (100, 200, 400 ms) between starts.
        until("four starts", Duration::from_secs(5), || {
            std::fs::read_to_string(&starts).is_ok_and(|s| s.lines().count() >= 4)
        });
        let at: Vec<u64> = std::fs::read_to_string(&starts)
            .unwrap()
            .lines()
            .map(|l| l.trim().parse().unwrap())
            .collect();
        let gaps: Vec<u64> = at.windows(2).take(3).map(|w| w[1] - w[0]).collect();
        for (gap, least) in gaps.iter().zip([100, 200, 400]) {
            assert!(*gap >= least, "gaps {gaps:?}: one under {least} ms");
        }
    }

    // F2.4: a run of 5 minutes or more starts the count of exits in a row again. With a 1 ms
    // unit, 5 minutes is 300 ms: three quick exits, one 500 ms run, then a loop that stays.
    #[test]
    fn f2_4_a_run_of_5_minutes_starts_the_count_of_exits_again() {
        let dir = scratch();
        let n = dir.join("n");
        let program = dir.join("fake-loop");
        std::fs::write(
            &program,
            format!(
                "#!/bin/sh\necho x >> '{n}'\nrun=$(wc -l < '{n}' | tr -d ' ')\n[ \"$run\" -le 3 ] && exit 1\n[ \"$run\" -eq 4 ] && {{ sleep 0.5; exit 1; }}\nexec cat\n",
                n = n.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&program, std::fs::Permissions::from_mode(0o755)).unwrap();
        let sup = Arc::new(Supervisor {
            restart_unit: Duration::from_millis(1),
            ..Supervisor::new(&dir.join("data"), program, "u", "/x/state.db")
        });
        run_in_clone(&sup, &dir, "acme/app");
        until("the fifth run", Duration::from_secs(5), || {
            std::fs::read_to_string(&n).is_ok_and(|s| s.lines().count() >= 5)
                && sup.state("acme/app") == Some(RepoState::Running)
        });
        assert_eq!(
            sup.repos.lock().unwrap()["acme/app"].exits,
            1,
            "the long run reset the count; its own exit is the one"
        );
    }

    // F2.4: the row's reason is the last line the loop wrote to stderr, even when a signal ended it.
    #[test]
    fn f2_4_a_loop_killed_after_writing_to_stderr_reads_that_line() {
        let dir = scratch();
        let sup = quick(
            &dir,
            "echo 'tabsh factory: poll failed: HTTP 502' >&2\necho $$ > \"$PWD/pid\"\nexec cat",
        );
        let clone = run_in_clone(&sup, &dir, "acme/app");
        let pid: i32 = wait_for(&clone.join("pid")).trim().parse().unwrap();
        // SAFETY: a plain kill(2) of the fake loop this test started.
        unsafe { libc::kill(pid, libc::SIGKILL) };
        until("stopped", Duration::from_secs(5), || {
            matches!(sup.state("acme/app"), Some(RepoState::Stopped(_)))
        });
        assert_eq!(
            sup.state("acme/app"),
            Some(RepoState::Stopped(
                "poll failed: HTTP 502 (killed by signal 9)".into()
            ))
        );
    }

    // F2.4: a loop that panics reads its panic message, not the backtrace note Rust prints after it.
    #[test]
    fn f2_4_a_loop_that_panics_reads_its_message_not_the_backtrace_note() {
        let dir = scratch();
        let sup = quick(
            &dir,
            "echo \"thread 'main' panicked at src/cli/factory.rs:1:1:\" >&2\necho 'the snapshot would not parse' >&2\necho 'note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace' >&2\nexit 101",
        );
        run_in_clone(&sup, &dir, "acme/app");
        until("stopped", Duration::from_secs(5), || {
            matches!(sup.state("acme/app"), Some(RepoState::Stopped(_)))
        });
        assert_eq!(
            sup.state("acme/app"),
            Some(RepoState::Stopped("the snapshot would not parse".into()))
        );
    }

    // F2.4: what a loop started in its process group dies with it, so no orphaned `gh` runs beside
    // the loop that replaces it.
    #[test]
    fn f2_4_what_a_loop_started_dies_when_it_exits() {
        let dir = scratch();
        let orphan = dir.join("orphan");
        let sup = quick(
            &dir,
            &format!(
                "sleep 30 &\necho $! > '{o}.tmp'; mv '{o}.tmp' '{o}'\nexit 1",
                o = orphan.display()
            ),
        );
        run_in_clone(&sup, &dir, "acme/app");
        let pid: i32 = wait_for(&orphan).trim().parse().unwrap();
        let start = Instant::now();
        // SAFETY: kill(2) with signal 0 only asks whether the process exists.
        while unsafe { libc::kill(pid, 0) } == 0 {
            assert!(
                start.elapsed() < Duration::from_secs(5),
                "what the loop started outlived it"
            );
            std::thread::sleep(Duration::from_millis(20));
        }
    }

    // F2.4: a loop that wrote nothing to stderr reads how it ended; while it runs it has no retry time.
    #[test]
    fn f2_4_a_loop_killed_without_a_word_reads_how_it_ended() {
        let dir = scratch();
        let sup = quick(&dir, "echo $$ > \"$PWD/pid\"\nexec cat");
        let clone = run_in_clone(&sup, &dir, "acme/app");
        let pid_file = clone.join("pid");
        until("its pid", Duration::from_secs(5), || pid_file.is_file());
        assert_eq!(sup.status("acme/app"), Some((RepoState::Running, None)));
        let pid: i32 = wait_for(&pid_file).trim().parse().unwrap();
        // SAFETY: a plain kill(2) of the fake loop this test started.
        unsafe { libc::kill(pid, libc::SIGKILL) };
        until("stopped", Duration::from_secs(5), || {
            matches!(sup.state("acme/app"), Some(RepoState::Stopped(_)))
        });
        assert_eq!(
            sup.state("acme/app"),
            Some(RepoState::Stopped("killed by signal 9".into()))
        );
    }

    // F2.6: stdout and stderr go to <data>/factory/<owner>/<name>.log, mode 0600; each start
    // moves the last log to .log.1, replacing an older one.
    #[test]
    fn f2_6_the_loop_s_output_is_logged_0600_and_each_start_moves_the_last_log_to_log_1() {
        let dir = scratch();
        let n = dir.join("n");
        let sup = quick(
            &dir,
            &format!(
                "echo x >> '{n}'\nrun=$(wc -l < '{n}' | tr -d ' ')\necho \"out $run\"\necho \"err $run\" >&2\n[ \"$run\" -lt 4 ] && exit 1\nexec cat",
                n = n.display()
            ),
        );
        let logs = dir.join("data/factory/acme");
        run_in_clone(&sup, &dir, "acme/app");
        until("four starts", Duration::from_secs(5), || {
            std::fs::read_to_string(&n).is_ok_and(|s| s.lines().count() >= 4)
        });
        // The fourth run stays: its log is the newest, the third's is .log.1, and nothing older is kept.
        until("the fourth run's log", Duration::from_secs(5), || {
            std::fs::read_to_string(logs.join("app.log"))
                .is_ok_and(|s| s.contains("out 4") && s.contains("err 4"))
        });
        let mut log: Vec<String> = std::fs::read_to_string(logs.join("app.log"))
            .unwrap()
            .lines()
            .map(str::to_owned)
            .collect();
        let mut old: Vec<String> = std::fs::read_to_string(logs.join("app.log.1"))
            .unwrap()
            .lines()
            .map(str::to_owned)
            .collect();
        // Two pipes: their lines may land in either order.
        log.sort();
        old.sort();
        assert_eq!(log, ["err 4", "out 4"]);
        assert_eq!(old, ["err 3", "out 3"]);
        assert_eq!(
            std::fs::read_dir(&logs).unwrap().count(),
            2,
            "only .log and .log.1"
        );
        for f in ["app.log", "app.log.1"] {
            let mode = std::fs::metadata(logs.join(f))
                .unwrap()
                .permissions()
                .mode();
            assert_eq!(mode & 0o777, 0o600, "{f}");
        }
        // Their folders are the user's alone.
        for d in ["data/factory", "data/factory/acme"] {
            let mode = std::fs::metadata(dir.join(d)).unwrap().permissions().mode();
            assert_eq!(mode & 0o777, 0o700, "{d}");
        }
    }

    // F2.6: the log is opened O_NOFOLLOW: a symlink in its place is refused, never written through.
    #[test]
    fn f2_6_the_log_follows_no_symlink() {
        let dir = scratch();
        let outside = dir.join("outside");
        std::fs::write(&outside, "").unwrap();
        let link = dir.join("app.log");
        symlink(&outside, &link).unwrap();
        assert!(open_log_file(&link).is_err());
        assert_eq!(std::fs::read_to_string(&outside).unwrap(), "");
        // A hard link put in its place after the rotation is refused too: the log is always a new file.
        let theirs = dir.join("theirs");
        std::fs::write(&theirs, "keep").unwrap();
        let hard = dir.join("hard.log");
        std::fs::hard_link(&theirs, &hard).unwrap();
        assert!(open_log_file(&hard).is_err());
        assert_eq!(std::fs::read_to_string(&theirs).unwrap(), "keep");
        // A symlinked folder on the way is refused too: the loop reads stopped, and nothing is written there.
        let sup = quick(&dir, "echo hi; echo oops >&2; exit 1");
        let away = dir.join("away");
        std::fs::create_dir_all(&away).unwrap();
        std::fs::create_dir_all(dir.join("data/factory")).unwrap();
        symlink(&away, dir.join("data/factory/acme")).unwrap();
        run_in_clone(&sup, &dir, "acme/app");
        until(
            "stopped",
            Duration::from_secs(5),
            || matches!(sup.state("acme/app"), Some(RepoState::Stopped(m)) if m.contains("symlink")),
        );
        assert_eq!(std::fs::read_dir(&away).unwrap().count(), 0);
    }

    // F2.6: a symlink where the supervisor's log goes is never written through: it is moved aside
    // like a log, and a fresh file takes its place.
    #[test]
    fn f2_6_a_symlink_at_the_log_s_path_is_not_written_through() {
        let dir = scratch();
        let outside = dir.join("outside");
        std::fs::write(&outside, "").unwrap();
        let logs = dir.join("data/factory/acme");
        std::fs::create_dir_all(&logs).unwrap();
        symlink(&outside, logs.join("app.log")).unwrap();
        let sup = quick(&dir, "echo hi\necho oops >&2\nexec cat");
        run_in_clone(&sup, &dir, "acme/app");
        until("the log", Duration::from_secs(5), || {
            std::fs::read_to_string(logs.join("app.log")).is_ok_and(|s| s.contains("oops"))
        });
        assert!(
            !logs
                .join("app.log")
                .symlink_metadata()
                .unwrap()
                .is_symlink()
        );
        assert_eq!(std::fs::read_to_string(&outside).unwrap(), "");
    }

    // F2.2: on start-up the daemon starts each added repo whose clone is ready, deletes a leftover
    // .cloning folder, and marks a missing clone (or a symlink in its place) clone failed.
    #[test]
    fn f2_2_start_up_starts_ready_repos_deletes_cloning_and_marks_a_missing_clone() {
        let dir = scratch();
        let seen = dir.join("seen");
        let sup = quick(&dir, &format!("pwd -P >> '{}'\nexec cat", seen.display()));
        let repos = dir.join("data/repos");
        std::fs::create_dir_all(repos.join("acme/app")).unwrap();
        std::fs::create_dir_all(repos.join(".cloning/acme/old")).unwrap();
        std::fs::write(repos.join(".cloning/acme/old/partial"), "").unwrap();
        let outside = dir.join("outside");
        std::fs::create_dir_all(&outside).unwrap();
        std::fs::write(outside.join("keep"), "").unwrap();
        symlink(&outside, repos.join("acme/linked")).unwrap();
        sup.start_all(&["acme/app".into(), "acme/gone".into(), "acme/linked".into()]);
        assert_eq!(sup.state("acme/app"), Some(RepoState::Running));
        let seen = wait_for(&seen);
        assert_eq!(
            seen.lines().collect::<Vec<_>>(),
            [std::fs::canonicalize(repos.join("acme/app"))
                .unwrap()
                .to_str()
                .unwrap()],
            "one loop, in the ready clone"
        );
        assert_eq!(
            sup.state("acme/gone"),
            Some(RepoState::CloneFailed(format!(
                "no clone at {}",
                repos.join("acme/gone").display()
            )))
        );
        assert!(
            matches!(sup.state("acme/linked"), Some(RepoState::CloneFailed(m)) if m.contains("symlink")),
            "{:?}",
            sup.state("acme/linked")
        );
        assert!(!repos.join(".cloning").exists());
        assert!(outside.join("keep").exists(), "nothing followed");
        assert!(repos.join("acme/app").is_dir());
    }

    // F2.2: a symlink where .cloning was is not followed: what it points at stays.
    #[test]
    fn f2_2_a_symlinked_cloning_folder_is_not_followed() {
        let dir = scratch();
        let (sup, _) = supervisor(&dir);
        let repos = dir.join("data/repos");
        let outside = dir.join("outside");
        std::fs::create_dir_all(&outside).unwrap();
        std::fs::write(outside.join("keep"), "").unwrap();
        std::fs::create_dir_all(&repos).unwrap();
        symlink(&outside, repos.join(".cloning")).unwrap();
        sup.start_all(&[]);
        assert!(outside.join("keep").exists());
    }
}
