//! `tabsh factory`: the loop that runs each stage of a feature as a card
//! (see `crate::factory`), and `tabsh factory labels`, which creates the
//! labels it needs. The rules are in `factory/rules.rs` and the poll in
//! `factory/poll.rs`; this file is the checks before it starts, the real
//! `gh` and board behind those traits, and the wait between polls.

use super::{
    cards,
    daemon::{Env, request},
};
use crate::factory::{
    cleanup::{Worktree, worktrees_from},
    lock::Lock,
    poll::{Board, Gh, IssueRef, SliceIssue, issues_from, poll_once, slices_from, snapshot_of},
    rules::{self, Card},
    valid_repo,
    wait::{next_wait, run_with_timeout},
};
use std::{
    path::{Path, PathBuf},
    process::Command,
    time::Duration,
};

pub(super) const HELP: &str = "usage: tabsh factory [labels]

Run in a clone of a GitHub repository. `tabsh factory` watches the repo's issues
for the factory labels and runs each stage of a feature as a tabsh card in its
own worktree: label an issue tabsh:factory:request and a card writes its spec,
then the issue waits for your approval. It polls every 60 seconds until stopped
and keeps no state of its own: labels, comments, PRs and cards are the state.

`tabsh factory labels` creates the labels the factory needs that the repo lacks.

Needs: the tabsh daemon, `gh` signed in, and the /shipit and /buildit skills
under ~/.claude/skills.";

/// Build cards live at once, across repos.
const CONCURRENCY: u32 = rules::MAX_BUILDS;
/// Seconds between polls. `TABSH_FACTORY_POLL_SECS` replaces it, for tests.
const POLL_SECS: u64 = 60;

/// A label's colour and what it means, by role.
fn label_meta(role: &str) -> (&'static str, &'static str) {
    match role {
        "request" => ("0e8a16", "Ask the factory to take this feature"),
        "spec" | "plan" | "building" | "verifying" => {
            ("1d76db", "The factory's stage for this feature")
        }
        "awaiting-approval" => ("fbca04", "A stage is ready; the owner decides"),
        "approved" => ("0e8a16", "The owner approves the current gate"),
        "ready" => ("c2e0c6", "A slice that may be built now"),
        "in-review" => ("bfd4f2", "A slice whose PR is open"),
        _ => ("d93f0b", "The factory stopped; remove this label to retry"),
    }
}

/// What the checks before the loop look at.
trait Probe {
    fn daemon_up(&self) -> bool;
    fn gh_signed_in(&self) -> bool;
    /// `owner/name` of the clone's `origin`, if it is a clone of a repo.
    fn repo(&self) -> Option<String>;
    fn skill(&self, name: &str) -> bool;
}

/// The repo, or each check that failed (F1.1, F1.2).
fn preflight(p: &dyn Probe) -> Result<String, Vec<String>> {
    let mut failed = Vec::new();
    if !p.daemon_up() {
        failed.push("the tabsh daemon is not running (or refused this tabsh's token)".to_owned());
    }
    if !p.gh_signed_in() {
        failed.push("gh is not signed in (run `gh auth login`)".to_owned());
    }
    let repo = p.repo();
    if repo.is_none() {
        failed.push(
            "this folder is not a clone of a GitHub repository (no usable `origin`)".to_owned(),
        );
    }
    for skill in ["shipit", "buildit"] {
        if !p.skill(skill) {
            failed.push(format!("the /{skill} skill is not under ~/.claude/skills"));
        }
    }
    match repo {
        Some(r) if failed.is_empty() => Ok(r),
        _ => Err(failed),
    }
}

/// What `tabsh factory` prints when it starts.
fn banner(repo: &str, poll_secs: u64) -> String {
    format!(
        "tabsh factory: watching {repo}\nlabels: {}\nconcurrency limit: {CONCURRENCY}\npoll interval: {poll_secs} s",
        rules::labels().join(", ")
    )
}

/// `owner/name` from an `origin` URL: its last two path segments, without `.git`
/// (`git@github.com:o/n.git`, `https://github.com/o/n`, or a local `…/o/n.git`).
fn repo_of_url(url: &str) -> Option<String> {
    let url = url.trim().trim_end_matches('/');
    let url = url.strip_suffix(".git").unwrap_or(url);
    let mut parts = url.rsplit(['/', ':']);
    let (name, owner) = (parts.next()?, parts.next()?);
    let repo = format!("{owner}/{name}");
    valid_repo(&repo).then_some(repo)
}

/// The labels a repo has and can be given.
trait Labels {
    fn existing(&self) -> Result<Vec<String>, String>;
    fn create(&self, name: &str, color: &str, description: &str) -> Result<(), String>;
}

/// Creates the labels the repo lacks and returns their names (F1.3).
fn ensure_labels(l: &dyn Labels) -> Result<Vec<String>, String> {
    let missing = rules::missing(&l.existing()?, &rules::labels());
    for name in &missing {
        let role = rules::role_of(name).unwrap_or("blocked");
        let (color, description) = label_meta(role);
        l.create(name, color, description)?;
    }
    Ok(missing)
}

/// Names the factory labels the repo lacks, as an error; Ok when it has them all.
fn require_labels(l: &dyn Labels) -> Result<(), String> {
    let missing = rules::missing(&l.existing()?, &rules::labels());
    if missing.is_empty() {
        return Ok(());
    }
    Err(format!(
        "the repo lacks these labels: {} (run `tabsh factory labels`)",
        missing.join(", ")
    ))
}

// ---- the real thing ----

/// Seconds a `gh` call may take. `TABSH_FACTORY_GH_TIMEOUT_SECS` replaces it, for tests.
const GH_TIMEOUT_SECS: u64 = 30;

/// The folder of the daemon's token file, where the lock lives: `TABSH_DB`'s
/// folder, else `~/.tabsh` (as `Env::from_process` finds the token).
fn lock_dir(db: Option<&str>, home: Option<&str>) -> PathBuf {
    match db {
        Some(db) => Path::new(db)
            .parent()
            .unwrap_or(Path::new("."))
            .to_path_buf(),
        None => Path::new(home.unwrap_or(".")).join(".tabsh"),
    }
}

/// A `gh` call: fixed argv, never a shell string, and a time limit (F1.5).
fn gh(args: &[&str]) -> Result<String, String> {
    let limit = std::env::var("TABSH_FACTORY_GH_TIMEOUT_SECS")
        .ok()
        .and_then(|s| s.parse().ok())
        .filter(|s| *s > 0)
        .unwrap_or(GH_TIMEOUT_SECS);
    let mut cmd = Command::new(crate::git::ops::gh_path());
    cmd.args(args)
        .env("GH_PROMPT_DISABLED", "1")
        .stdin(std::process::Stdio::null());
    let out = run_with_timeout(cmd, Duration::from_secs(limit))
        .map_err(|e| format!("gh {}: {e}", args.first().unwrap_or(&"")))?;
    if out.status.success() {
        Ok(String::from_utf8_lossy(&out.stdout).into_owned())
    } else {
        let err = String::from_utf8_lossy(&out.stderr);
        Err(format!(
            "gh {}: {}",
            args.first().unwrap_or(&""),
            err.trim()
        ))
    }
}

fn json(text: &str) -> Result<serde_json::Value, String> {
    serde_json::from_str(text).map_err(|e| format!("gh answered something odd: {e}"))
}

/// `gh api --paginate --slurp` answers a list of pages; this is their items.
fn flatten(pages: serde_json::Value) -> Vec<serde_json::Value> {
    pages
        .as_array()
        .into_iter()
        .flatten()
        .flat_map(|p| p.as_array().cloned().unwrap_or_else(|| vec![p.clone()]))
        .collect()
}

struct RealProbe<'a> {
    env: &'a Env,
    here: &'a Path,
}

impl Probe for RealProbe<'_> {
    fn daemon_up(&self) -> bool {
        request(self.env, "GET", "/api/sessions?scope=factory", None).is_ok_and(|a| a.code == 200)
    }
    fn gh_signed_in(&self) -> bool {
        gh(&["auth", "status"]).is_ok()
    }
    fn repo(&self) -> Option<String> {
        let out = Command::new("git")
            .args(["-C"])
            .arg(self.here)
            .args(["remote", "get-url", "origin"])
            .output()
            .ok()
            .filter(|o| o.status.success())?;
        repo_of_url(&String::from_utf8_lossy(&out.stdout))
    }
    fn skill(&self, name: &str) -> bool {
        std::env::var_os("HOME")
            .map(|h| PathBuf::from(h).join(".claude/skills").join(name))
            .is_some_and(|p| p.is_dir())
    }
}

struct RealGh<'a> {
    repo: &'a str,
}

impl Labels for RealGh<'_> {
    fn existing(&self) -> Result<Vec<String>, String> {
        let v = json(&gh(&[
            "label", "list", "-R", self.repo, "--json", "name", "--limit", "1000",
        ])?)?;
        Ok(v.as_array()
            .into_iter()
            .flatten()
            .filter_map(|l| l["name"].as_str().map(str::to_owned))
            .collect())
    }
    fn create(&self, name: &str, color: &str, description: &str) -> Result<(), String> {
        gh(&[
            "label",
            "create",
            name,
            "-R",
            self.repo,
            "--color",
            color,
            "--description",
            description,
        ])
        .map(|_| ())
    }
}

/// The bodies of the comments `login` wrote, from `gh api --paginate --slurp` pages.
fn own_bodies(pages: Vec<serde_json::Value>, login: &str) -> Vec<String> {
    flatten(serde_json::Value::Array(pages))
        .iter()
        .filter(|c| c["user"]["login"] == login)
        .filter_map(|c| c["body"].as_str().map(str::to_owned))
        .collect()
}

/// [`own_bodies`] of `gh api --paginate --slurp`'s whole answer (a list of pages).
fn slurped_bodies(slurped: &serde_json::Value, login: &str) -> Vec<String> {
    own_bodies(slurped.as_array().cloned().unwrap_or_default(), login)
}

/// A GitHub login as `gh` reports it: letters, digits, hyphens, and a bot's `[bot]`.
fn plain_login(login: &str) -> bool {
    let name = login.strip_suffix("[bot]").unwrap_or(login);
    !name.is_empty()
        && name.len() <= 64
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_'))
}

impl Gh for RealGh<'_> {
    fn repo(&self) -> &str {
        self.repo
    }
    fn issues(&self) -> Result<Vec<IssueRef>, String> {
        let v = json(&gh(&[
            "issue",
            "list",
            "-R",
            self.repo,
            "--state",
            "open",
            "--json",
            "number,title,labels,body",
            "--limit",
            "1000",
        ])?)?;
        Ok(issues_from(v.as_array().map_or(&[][..], |a| a.as_slice())))
    }
    fn events(&self, issue: i64) -> Result<serde_json::Value, String> {
        let path = format!("repos/{}/issues/{issue}/events", self.repo);
        let pages = json(&gh(&["api", &path, "--paginate", "--slurp"])?)?;
        Ok(serde_json::Value::Array(flatten(pages)))
    }
    fn permission(&self, login: &str) -> Result<String, String> {
        if !plain_login(login) {
            return Ok(String::new());
        }
        let path = format!("repos/{}/collaborators/{login}/permission", self.repo);
        Ok(gh(&["api", &path, "--jq", ".permission"])?
            .trim()
            .to_owned())
    }
    fn comments(&self, issue: i64) -> Result<Vec<String>, String> {
        let path = format!("repos/{}/issues/{issue}/comments", self.repo);
        let pages = json(&gh(&["api", &path, "--paginate", "--slurp"])?)?;
        // Only the loop's own comments are its markers: anyone can comment.
        let me = gh(&["api", "user", "--jq", ".login"])?;
        Ok(slurped_bodies(&pages, me.trim()))
    }
    fn pr_head(&self, url: &str) -> Result<String, String> {
        let out = gh(&[
            "pr",
            "view",
            "--json",
            "headRefOid",
            "--jq",
            ".headRefOid",
            "--",
            url,
        ])?;
        Ok(out.trim().to_owned())
    }
    fn pr_branch(&self, url: &str) -> Result<String, String> {
        let out = gh(&[
            "pr",
            "view",
            "--json",
            "headRefName",
            "--jq",
            ".headRefName",
            "--",
            url,
        ])?;
        Ok(out.trim().to_owned())
    }
    fn pr_files(&self, url: &str) -> Result<Vec<String>, String> {
        let out = gh(&[
            "pr",
            "view",
            "--json",
            "files",
            "--jq",
            ".files[].path",
            "--",
            url,
        ])?;
        Ok(out.lines().map(str::to_owned).collect())
    }
    fn edit_labels(&self, issue: i64, add: &[String], remove: &[String]) -> Result<(), String> {
        let n = issue.to_string();
        let mut args = vec!["issue", "edit", n.as_str(), "-R", self.repo];
        for l in add {
            args.extend(["--add-label", l.as_str()]);
        }
        for l in remove {
            args.extend(["--remove-label", l.as_str()]);
        }
        gh(&args).map(|_| ())
    }
    fn comment(&self, issue: i64, body: &str) -> Result<(), String> {
        let n = issue.to_string();
        gh(&["issue", "comment", &n, "-R", self.repo, "--body", body]).map(|_| ())
    }
    fn slices(&self, feature: i64) -> Result<Vec<SliceIssue>, String> {
        let path = format!("repos/{}/issues/{feature}/sub_issues", self.repo);
        let pages = json(&gh(&["api", &path, "--paginate", "--slurp"])?)?;
        // Anyone can file an issue: only the loop's own login makes slices.
        let me = gh(&["api", "user", "--jq", ".login"])?;
        Ok(slices_from(&flatten(pages), me.trim(), self.repo))
    }
    fn issue_open(&self, issue: i64) -> Result<bool, String> {
        let n = issue.to_string();
        let out = gh(&[
            "issue", "view", &n, "-R", self.repo, "--json", "state", "--jq", ".state",
        ])?;
        Ok(out.trim().eq_ignore_ascii_case("open"))
    }
    fn pr_merged(&self, url: &str) -> Result<bool, String> {
        let out = gh(&["pr", "view", "--json", "state", "--jq", ".state", "--", url])?;
        Ok(out.trim() == "MERGED")
    }
    fn close_issue(&self, issue: i64) -> Result<(), String> {
        let n = issue.to_string();
        gh(&["issue", "close", &n, "-R", self.repo]).map(|_| ())
    }
}

struct RealBoard<'a> {
    repo: &'a str,
    env: &'a Env,
    here: &'a Path,
}

impl RealBoard<'_> {
    /// The daemon's factory cards, of every repo.
    fn factory_cards(&self) -> Result<serde_json::Value, String> {
        let a = request(self.env, "GET", "/api/sessions?scope=factory", None)?;
        if a.code != 200 {
            return Err(format!("the daemon answered {}", a.code));
        }
        json(&a.body)
    }
}

impl Board for RealBoard<'_> {
    fn cards(&self) -> Result<Vec<Card>, String> {
        Ok(cards_from(&self.factory_cards()?, Some(self.repo)))
    }

    fn head_of(&self, worktree: &str) -> Option<String> {
        let out = Command::new("git")
            .arg("-C")
            .arg(worktree)
            .args(["rev-parse", "HEAD"])
            .output()
            .ok()?;
        out.status
            .success()
            .then(|| String::from_utf8_lossy(&out.stdout).trim().to_owned())
    }
    fn live_builds(&self) -> Result<u32, String> {
        // Every repo's build cards share the limit (F9.3): not filtered by repo.
        Ok(rules::live_builds(&cards_from(
            &self.factory_cards()?,
            None,
        )))
    }

    fn worktrees(&self) -> Result<Vec<Worktree>, String> {
        let a = request(self.env, "GET", "/api/sessions?scope=factory", None)?;
        if a.code != 200 {
            return Err(format!("the daemon answered {}", a.code));
        }
        Ok(worktrees_from(&json(&a.body)?, self.repo))
    }

    fn fetch(&self, branch: &str) -> Result<(), String> {
        if !crate::git::ops::valid_branch(branch) {
            return Err(format!("odd branch name {branch}"));
        }
        let out = Command::new("git")
            .arg("-C")
            .arg(self.here)
            .args(["fetch", "origin", branch])
            .output()
            .map_err(|e| format!("can't run git: {e}"))?;
        if out.status.success() {
            Ok(())
        } else {
            Err(format!(
                "git fetch origin {branch}: {}",
                String::from_utf8_lossy(&out.stderr).trim()
            ))
        }
    }

    fn start_card(
        &self,
        issue: i64,
        stage: &str,
        base: &str,
        prompt: &str,
    ) -> Result<String, String> {
        let name = rules::card_name(self.repo, issue, stage);
        let (n, command) = (issue.to_string(), std::env::var("TABSH_FACTORY_AGENT").ok());
        let mut args: Vec<&str> = vec![
            "--worktree",
            "--base",
            base,
            "--factory-repo",
            self.repo,
            "--factory-issue",
            &n,
            "--factory-stage",
            stage,
            "--name",
            &name,
            "--prompt",
            prompt,
            "--status",
            "in_progress",
        ];
        if let Some(c) = command.as_deref().filter(|c| !c.is_empty()) {
            args.extend(["--command", c]);
        }
        let args: Vec<String> = args.into_iter().map(String::from).collect();
        cards::new(&args, self.env, &mut std::io::empty(), self.here).map(|id| id.trim().to_owned())
    }
}

/// The top-level factory cards in a `GET /api/sessions?scope=factory` answer;
/// of one repo when `repo` is given, else of every repo.
fn cards_from(all: &serde_json::Value, repo: Option<&str>) -> Vec<Card> {
    all.as_array()
        .into_iter()
        .flatten()
        .filter(|c| c["parent"].is_null() && repo.is_none_or(|r| c["factory_repo"] == r))
        .filter_map(|c| {
            Some(Card {
                id: c["id"].as_str().unwrap_or_default().to_owned(),
                worktree: c["worktree_path"]
                    .as_str()
                    .filter(|p| Path::new(p).is_dir())
                    .map(str::to_owned),
                issue: c["factory_issue"].as_i64()?,
                stage: c["factory_stage"].as_str()?.to_owned(),
                status: c["status"].as_str()?.to_owned(),
                archived: c["status"] == "archived",
                pr: c["prs"][0]["url"].as_str().map(str::to_owned),
            })
        })
        .collect()
}

/// What a publish says: `None` for nothing. A refused repo (409: the daemon
/// holds its 10) is said once and then the loop polls on quietly.
fn publish_note(r: Result<(), String>, told: &mut bool) -> Option<String> {
    match r {
        Ok(()) => {
            *told = false;
            None
        }
        Err(e) if e.starts_with("the daemon answered 409") => {
            if std::mem::replace(told, true) {
                None
            } else {
                Some(format!("snapshot not published: {e} (still polling)"))
            }
        }
        Err(e) => Some(format!("snapshot not published: {e}")),
    }
}

/// Looks up the features once more and `PUT`s the snapshot the Factory view reads.
fn publish(gh: &dyn Gh, board: &dyn Board, env: &Env, secs: u64) -> Result<(), String> {
    let polled_at = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_millis() as i64);
    let snapshot = snapshot_of(gh, board, polled_at, secs)?;
    let body = serde_json::to_string(&snapshot).map_err(|e| e.to_string())?;
    let a = request(env, "PUT", "/api/factory/snapshot", Some(&body))?;
    if a.code == 204 {
        Ok(())
    } else {
        Err(format!("the daemon answered {}: {}", a.code, a.body.trim()))
    }
}

/// Runs `tabsh factory [labels]` from `here` and gives the exit code.
pub(super) fn run(args: &[String], env: &Env, here: &Path) -> i32 {
    let labels_only = match args {
        [] => false,
        [a] if a == "labels" => true,
        _ => {
            eprintln!("tabsh factory: unexpected argument (see `tabsh factory --help`)");
            return 1;
        }
    };
    let probe = RealProbe { env, here };
    let repo = match preflight(&probe) {
        Ok(repo) => repo,
        Err(failed) => {
            for f in failed {
                eprintln!("tabsh factory: {f}");
            }
            return 1;
        }
    };
    let api = RealGh { repo: &repo };
    if labels_only {
        return match ensure_labels(&api) {
            Ok(created) => {
                for name in &created {
                    println!("created {name}");
                }
                println!(
                    "{} label(s) created, {} already there",
                    created.len(),
                    rules::ROLES.len() - created.len()
                );
                0
            }
            Err(e) => {
                eprintln!("tabsh factory: {e}");
                1
            }
        };
    }
    if let Err(e) = require_labels(&api) {
        eprintln!("tabsh factory: {e}");
        return 1;
    }
    let secs = std::env::var("TABSH_FACTORY_POLL_SECS")
        .ok()
        .and_then(|s| s.parse().ok())
        .filter(|s| *s > 0)
        .unwrap_or(POLL_SECS);
    let var = |k: &str| std::env::var(k).ok().filter(|v| !v.is_empty());
    let dir = lock_dir(var("TABSH_DB").as_deref(), var("HOME").as_deref());
    let _ = std::fs::create_dir_all(&dir);
    // Held until the process ends: a second factory for this repo is refused (F1.4).
    let _lock = match Lock::take(&dir, &repo) {
        Ok(lock) => lock,
        Err(e) => {
            eprintln!("tabsh factory: {e}");
            return 1;
        }
    };
    println!("{}", banner(&repo, secs));
    let board = RealBoard {
        repo: &repo,
        env,
        here,
    };
    // A failed poll changes nothing and says so in one line; the wait doubles
    // for each one in a row and resets after a good poll (F1.5).
    let mut failures = 0;
    let mut refused = false;
    loop {
        match poll_once(&api, &board) {
            Ok(lines) => {
                lines.iter().for_each(|l| println!("{l}"));
                failures = 0;
            }
            Err(e) => {
                println!("poll failed: {e}");
                failures += 1;
            }
        }
        // After the poll, so it shows what the poll did. A failed publish only
        // makes the view's snapshot older: the view says so itself.
        if let Some(note) = publish_note(publish(&api, &board, env, secs), &mut refused) {
            println!("{note}");
        }
        std::thread::sleep(Duration::from_secs(next_wait(secs, failures)));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    struct FakeProbe {
        daemon: bool,
        gh: bool,
        repo: Option<&'static str>,
        skills: &'static [&'static str],
    }
    impl Probe for FakeProbe {
        fn daemon_up(&self) -> bool {
            self.daemon
        }
        fn gh_signed_in(&self) -> bool {
            self.gh
        }
        fn repo(&self) -> Option<String> {
            self.repo.map(String::from)
        }
        fn skill(&self, name: &str) -> bool {
            self.skills.contains(&name)
        }
    }
    fn good() -> FakeProbe {
        FakeProbe {
            daemon: true,
            gh: true,
            repo: Some("acme/app"),
            skills: &["shipit", "buildit"],
        }
    }

    // F1.1: everything in place: the repo, and what the banner says.
    #[test]
    fn f1_1_with_everything_in_place_it_names_the_repo_and_prints_the_banner() {
        assert_eq!(preflight(&good()).as_deref(), Ok("acme/app"));
        let b = banner("acme/app", 60);
        assert!(b.contains("acme/app"));
        for l in rules::labels() {
            assert!(b.contains(&l), "{l}");
        }
        assert!(b.contains("concurrency limit: 3"));
        assert!(b.contains("poll interval: 60 s"));
    }

    // F1.2: each missing piece is named.
    #[test]
    fn f1_2_each_failed_check_is_named() {
        let cases = [
            (
                FakeProbe {
                    daemon: false,
                    ..good()
                },
                "daemon",
            ),
            (
                FakeProbe {
                    gh: false,
                    ..good()
                },
                "gh is not signed in",
            ),
            (
                FakeProbe {
                    repo: None,
                    ..good()
                },
                "clone of a GitHub repository",
            ),
            (
                FakeProbe {
                    skills: &["buildit"],
                    ..good()
                },
                "/shipit",
            ),
            (
                FakeProbe {
                    skills: &["shipit"],
                    ..good()
                },
                "/buildit",
            ),
        ];
        for (probe, word) in cases {
            let failed = preflight(&probe).unwrap_err();
            assert_eq!(failed.len(), 1, "{failed:?}");
            assert!(failed[0].contains(word), "{failed:?} for {word}");
        }
        let none = FakeProbe {
            daemon: false,
            gh: false,
            repo: None,
            skills: &[],
        };
        assert_eq!(
            preflight(&none).unwrap_err().len(),
            5,
            "all of them, not the first"
        );
    }

    // F1.4: the lock sits beside the token file.
    #[test]
    fn f1_4_the_lock_folder_is_the_token_folder() {
        assert_eq!(
            lock_dir(Some("/x/y/state.db"), Some("/h")),
            Path::new("/x/y")
        );
        assert_eq!(lock_dir(None, Some("/h")), Path::new("/h/.tabsh"));
    }

    fn card_json(repo: &str, issue: i64, stage: &str, status: &str) -> serde_json::Value {
        serde_json::json!({
            "parent": null, "factory_repo": repo, "factory_issue": issue,
            "factory_stage": stage, "status": status,
        })
    }

    // F9.3: the limit counts live build cards of every repo; a repo's own cards are its own.
    #[test]
    fn f9_3_live_builds_count_every_repo_but_cards_are_one_repos() {
        let mut side = card_json("acme/api", 5, "build", "in_progress");
        side["parent"] = "x".into();
        let all = serde_json::json!([
            card_json("acme/web", 1, "build", "in_progress"),
            card_json("acme/api", 1, "build", "in_progress"),
            card_json("acme/api", 2, "build", "needs_input"),
            card_json("acme/api", 3, "build", "completed"),
            card_json("acme/api", 4, "spec", "in_progress"),
            side,
        ]);
        assert_eq!(rules::live_builds(&cards_from(&all, None)), 3);
        let web = cards_from(&all, Some("acme/web"));
        assert_eq!(web.len(), 1);
        assert_eq!(web[0].issue, 1);
        assert_eq!(cards_from(&all, Some("acme/api")).len(), 4);
    }

    // F9.2: a refused repo is told once, then the loop keeps polling quietly; other failures are always told.
    #[test]
    fn f9_2_a_409_is_printed_once_and_other_failures_each_time() {
        let refused = "the daemon answered 409: too many repos";
        let mut told = false;
        assert!(publish_note(Err(refused.into()), &mut told).is_some());
        assert_eq!(publish_note(Err(refused.into()), &mut told), None);
        assert_eq!(publish_note(Ok(()), &mut told), None);
        // Accepted again, then refused again: worth saying again.
        assert!(publish_note(Err(refused.into()), &mut told).is_some());
        let mut told = false;
        for _ in 0..2 {
            assert!(publish_note(Err("the daemon answered 500: x".into()), &mut told).is_some());
        }
    }

    #[test]
    fn the_repo_is_the_last_two_segments_of_the_origin_url() {
        for (url, want) in [
            ("git@github.com:acme/app.git\n", Some("acme/app")),
            ("https://github.com/acme/app", Some("acme/app")),
            ("https://github.com/acme/app.git/", Some("acme/app")),
            ("/tmp/x/remotes/acme/app.git", Some("acme/app")),
            ("app", None),
            ("", None),
        ] {
            assert_eq!(repo_of_url(url).as_deref(), want, "{url:?}");
        }
    }

    struct FakeLabels {
        have: Vec<String>,
        made: RefCell<Vec<String>>,
    }
    impl Labels for FakeLabels {
        fn existing(&self) -> Result<Vec<String>, String> {
            Ok(self.have.clone())
        }
        fn create(&self, name: &str, _: &str, _: &str) -> Result<(), String> {
            self.made.borrow_mut().push(name.to_owned());
            Ok(())
        }
    }

    // F1.3: only the missing labels are created; running without them exits 1 naming them.
    #[test]
    fn f1_3_labels_creates_only_the_missing_ones() {
        let l = FakeLabels {
            have: vec![rules::label("request"), "bug".into()],
            made: RefCell::default(),
        };
        let created = ensure_labels(&l).unwrap();
        assert_eq!(created.len(), 9);
        assert_eq!(*l.made.borrow(), created);
        assert!(!created.contains(&rules::label("request")));
        let all = FakeLabels {
            have: rules::labels(),
            made: RefCell::default(),
        };
        assert!(ensure_labels(&all).unwrap().is_empty());
        assert!(all.made.borrow().is_empty());
    }

    #[test]
    fn f1_3_without_the_labels_the_loop_refuses_and_names_them() {
        let l = FakeLabels {
            have: vec![rules::label("request")],
            made: RefCell::default(),
        };
        let err = require_labels(&l).unwrap_err();
        let named: Vec<String> = rules::missing(&l.have, &rules::labels());
        assert_eq!(named.len(), 9);
        for n in &named {
            assert!(err.contains(n.as_str()), "{n} missing from {err}");
        }
        assert!(!err.contains(&rules::label("request")), "{err}");
        let all = FakeLabels {
            have: rules::labels(),
            made: RefCell::default(),
        };
        assert!(require_labels(&all).is_ok());
    }

    #[test]
    fn only_the_loops_own_comments_count_for_markers() {
        let comments = serde_json::json!([
            {"body": "<!-- tabsh-factory:awaiting sha=x -->", "user": {"login": "stranger"}},
            {"body": "<!-- tabsh-factory:awaiting sha=y -->", "user": {"login": "me"}},
            {"body": "plain", "user": {"login": "me"}},
        ]);
        assert_eq!(
            own_bodies(vec![comments], "me"),
            ["<!-- tabsh-factory:awaiting sha=y -->", "plain"]
        );
    }

    // `comments()` hands `own_bodies` what `gh api --paginate --slurp` answered:
    // a list of pages. Markers read back from it are what keep a comment to one.
    #[test]
    fn markers_are_found_in_the_shape_gh_slurp_answers() {
        let slurped = serde_json::json!([[
            {"body": "<!-- tabsh-factory:untrusted-approval -->", "user": {"login": "me"}},
        ], [
            {"body": "<!-- tabsh-factory:awaiting sha=y -->", "user": {"login": "me"}},
        ]]);
        assert_eq!(
            slurped_bodies(&slurped, "me"),
            [
                "<!-- tabsh-factory:untrusted-approval -->",
                "<!-- tabsh-factory:awaiting sha=y -->"
            ]
        );
    }

    // What `gh api --paginate --slurp` really answers is a list of pages, each a list of comments.
    #[test]
    fn markers_are_found_in_the_pages_gh_slurps() {
        let pages = serde_json::json!([
            [{"body": "<!-- tabsh-factory:a -->", "user": {"login": "me"}}],
            [{"body": "<!-- tabsh-factory:b -->", "user": {"login": "me"}}, {"body": "x", "user": {"login": "you"}}],
        ]);
        assert_eq!(
            slurped_bodies(&pages, "me"),
            ["<!-- tabsh-factory:a -->", "<!-- tabsh-factory:b -->"]
        );
    }

    #[test]
    fn a_login_with_odd_characters_is_never_put_in_a_path() {
        assert!(
            plain_login("octocat") && plain_login("dependabot[bot]") && plain_login("emu_user")
        );
        for bad in ["", "a/b", "a b", "..", "x?y", "a%2fb"] {
            assert!(!plain_login(bad), "{bad:?}");
        }
    }
}
