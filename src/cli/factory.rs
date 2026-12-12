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
    poll::{
        Board, Gh, IssueRef, NoProvider, SliceIssue, issues_from, poll_once, slices_from,
        snapshot_of,
    },
    provider::{self, Provider},
    rules::{self, Card, Comment},
    valid_repo,
    wait::{next_wait, run_with_timeout},
};
use std::{
    path::{Path, PathBuf},
    process::Command,
    time::Duration,
};

pub(super) const HELP: &str = "usage: tabsh factory [labels] [--provider <name>]

Run in a clone of a GitHub repository. `tabsh factory` watches the repo's issues
for the factory labels and runs each stage of a feature as a tabsh card in its
own worktree: label an issue tabsh:factory:request and a card writes its spec,
then the issue waits for your approval. It polls every 60 seconds until stopped
and keeps no state of its own: labels, comments, PRs and cards are the state.

`tabsh factory labels` creates the labels the factory needs that the repo lacks.

Cards run on an agent provider from the board's settings: --provider <name> (or
TABSH_FACTORY_PROVIDER), else the first one. The name is matched without regard
to case; a provider that is missing, or lacks its command or resume command, is
an error, never a fallback to Claude Code.

Needs: the tabsh daemon, `gh` signed in, and for Claude Code the /shipit and
/buildit skills under ~/.claude/skills (any other provider: its program on PATH).";

/// Build cards live at once, across repos.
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
    /// Whether `program` is a file on `PATH`.
    fn on_path(&self, program: &str) -> bool;
}

/// The repo, or each check that failed (F1.1, F1.2). `provider` is what the board
/// gives (F11.2); the skills are Claude Code's, any other provider needs its program (F11.5).
fn preflight(p: &dyn Probe, provider: &Result<Provider, String>) -> Result<String, Vec<String>> {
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
    match provider {
        // Only after the daemon answered: a down daemon is already named.
        Err(why) if p.daemon_up() => failed.push(why.clone()),
        Err(_) => {}
        Ok(prov) if prov.is_claude() => {
            for skill in ["shipit", "buildit"] {
                if !p.skill(skill) {
                    failed.push(format!("the /{skill} skill is not under ~/.claude/skills"));
                }
            }
        }
        Ok(prov) if !p.on_path(prov.program()) => failed.push(format!(
            "{} is not on PATH (the launch command of the {} provider)",
            prov.program(),
            prov.name
        )),
        Ok(_) => {}
    }
    match repo {
        Some(r) if failed.is_empty() => Ok(r),
        _ => Err(failed),
    }
}

/// What `tabsh factory` prints when it starts.
/// Build cards allowed at once: `TABSH_FACTORY_CONCURRENCY` when it is a whole
/// number above 0, else the default.
fn max_builds(var: Option<&str>) -> u32 {
    var.and_then(|s| s.trim().parse().ok())
        .filter(|n| *n > 0)
        .unwrap_or(rules::DEFAULT_MAX_BUILDS)
}

fn banner(repo: &str, poll_secs: u64, concurrency: u32) -> String {
    format!(
        "tabsh factory: watching {repo}\nlabels: {}\nconcurrency limit: {concurrency}\npoll interval: {poll_secs} s",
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

/// Whether `program` is a file on `PATH` (or, with a slash, the file itself).
fn on_path(program: &str) -> bool {
    if program.contains('/') {
        return Path::new(program).is_file();
    }
    std::env::var_os("PATH")
        .is_some_and(|paths| std::env::split_paths(&paths).any(|d| d.join(program).is_file()))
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
    fn on_path(&self, program: &str) -> bool {
        on_path(program)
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

/// The comments `login` wrote, with their id, last edit and page, from `gh api --paginate --slurp`'s answer.
fn slurped_comments(slurped: &serde_json::Value, login: &str) -> Vec<Comment> {
    flatten(slurped.clone())
        .iter()
        .filter(|c| c["user"]["login"] == login)
        .filter_map(|c| {
            Some(Comment {
                id: c["id"].as_i64().unwrap_or_default(),
                updated_at: c["updated_at"].as_str().unwrap_or_default().to_owned(),
                url: c["html_url"].as_str().unwrap_or_default().to_owned(),
                body: c["body"].as_str()?.to_owned(),
            })
        })
        .collect()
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
    fn comments(&self, issue: i64) -> Result<Vec<Comment>, String> {
        let path = format!("repos/{}/issues/{issue}/comments", self.repo);
        let pages = json(&gh(&["api", &path, "--paginate", "--slurp"])?)?;
        // Only the loop's own comments are its markers: anyone can comment.
        let me = gh(&["api", "user", "--jq", ".login"])?;
        Ok(slurped_comments(&pages, me.trim()))
    }
    fn closing_prs(&self, issue: i64) -> Result<Vec<String>, String> {
        let n = issue.to_string();
        let out = gh(&[
            "issue",
            "view",
            &n,
            "-R",
            self.repo,
            "--json",
            "closedByPullRequestsReferences",
            "--jq",
            ".closedByPullRequestsReferences[].url",
        ])?;
        Ok(out.lines().map(str::to_owned).collect())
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
    /// `--provider` / `TABSH_FACTORY_PROVIDER`: the provider's name, else the board's first.
    wanted: Option<&'a str>,
}

/// The `TABSH_FACTORY_AGENT` seam: its command, with Claude Code's resume (F11.6).
fn agent_override(var: Option<String>) -> Option<Provider> {
    var.filter(|c| !c.is_empty()).map(|command| Provider {
        name: "Claude Code".into(),
        command,
        resume: "claude --resume {session}".into(),
    })
}

/// The provider cards run on, from the daemon's settings as they are now (F11.1).
/// `TABSH_FACTORY_AGENT` replaces command and resume (a test seam, F11.6).
fn load_provider(env: &Env, wanted: Option<&str>) -> Result<Provider, String> {
    if let Some(p) = agent_override(std::env::var("TABSH_FACTORY_AGENT").ok()) {
        return Ok(p);
    }
    provider_from(&read_settings(env)?, wanted)
}

fn read_settings(env: &Env) -> Result<serde_json::Value, String> {
    if agent_override(std::env::var("TABSH_FACTORY_AGENT").ok()).is_some() {
        return Ok(serde_json::Value::Null);
    }
    let a = request(env, "GET", "/api/settings", None)?;
    if a.code != 200 {
        return Err(format!("the daemon answered {} for its settings", a.code));
    }
    json(&a.body)
}

/// The override (F11.6) if set, else the board's provider.
fn provider_from(settings: &serde_json::Value, wanted: Option<&str>) -> Result<Provider, String> {
    match agent_override(std::env::var("TABSH_FACTORY_AGENT").ok()) {
        Some(p) => Ok(p),
        None => provider::pick(settings, wanted),
    }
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

    fn provider(&self) -> Result<Provider, NoProvider> {
        let settings = read_settings(self.env).map_err(NoProvider::Unreachable)?;
        provider_from(&settings, self.wanted).map_err(NoProvider::Unusable)
    }

    fn start_card(
        &self,
        issue: i64,
        stage: &str,
        base: &str,
        prompt: &str,
        provider: &Provider,
    ) -> Result<String, String> {
        let name = rules::card_name(self.repo, issue, stage);
        let n = issue.to_string();
        let args: Vec<&str> = vec![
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
            "--command",
            &provider.command,
            "--resume",
            &provider.resume,
        ];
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

/// `(labels only, --provider's value)`, or None for an argument it does not know.
fn parse_args(args: &[String]) -> Option<(bool, Option<String>)> {
    let (mut labels, mut provider) = (false, None);
    let mut it = args.iter();
    while let Some(a) = it.next() {
        match a.as_str() {
            "labels" => labels = true,
            "--provider" => provider = Some(it.next()?.clone()),
            other => provider = Some(other.strip_prefix("--provider=")?.to_owned()),
        }
    }
    // An empty name is a mistake, not "the first provider".
    (provider.as_deref().is_none_or(|p| !p.trim().is_empty())).then_some((labels, provider))
}

/// Runs `tabsh factory [labels]` from `here` and gives the exit code.
pub(super) fn run(args: &[String], env: &Env, here: &Path) -> i32 {
    let Some((labels_only, flag)) = parse_args(args) else {
        eprintln!("tabsh factory: unexpected argument (see `tabsh factory --help`)");
        return 1;
    };
    let wanted = flag.or_else(|| {
        std::env::var("TABSH_FACTORY_PROVIDER")
            .ok()
            .filter(|p| !p.trim().is_empty())
    });
    if wanted.is_some() && agent_override(std::env::var("TABSH_FACTORY_AGENT").ok()).is_some() {
        eprintln!("tabsh factory: TABSH_FACTORY_AGENT is set, so --provider is ignored");
    }
    let probe = RealProbe { env, here };
    let provider = load_provider(env, wanted.as_deref());
    let repo = match preflight(&probe, &provider) {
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
    let concurrency = max_builds(std::env::var("TABSH_FACTORY_CONCURRENCY").ok().as_deref());
    println!("{}", banner(&repo, secs, concurrency));
    let board = RealBoard {
        repo: &repo,
        env,
        here,
        wanted: wanted.as_deref(),
    };
    // A failed poll changes nothing and says so in one line; the wait doubles
    // for each one in a row and resets after a good poll (F1.5).
    let mut failures = 0;
    let mut refused = false;
    loop {
        match poll_once(&api, &board, concurrency) {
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
        path: &'static [&'static str],
    }
    impl Probe for FakeProbe {
        fn on_path(&self, program: &str) -> bool {
            self.path.contains(&program)
        }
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
            path: &[],
        }
    }
    fn claude() -> Result<Provider, String> {
        Ok(Provider {
            name: "Claude Code".into(),
            command: "claude {prompt}".into(),
            resume: "claude --resume {session}".into(),
        })
    }
    fn codex() -> Result<Provider, String> {
        Ok(Provider {
            name: "Codex".into(),
            command: "codex {prompt}".into(),
            resume: "codex resume {session}".into(),
        })
    }

    // F1.1: everything in place: the repo, and what the banner says.
    #[test]
    fn f1_1_with_everything_in_place_it_names_the_repo_and_prints_the_banner() {
        assert_eq!(preflight(&good(), &claude()).as_deref(), Ok("acme/app"));
        let b = banner("acme/app", 60, 3);
        assert!(b.contains("acme/app"));
        for l in rules::labels() {
            assert!(b.contains(&l), "{l}");
        }
        assert!(b.contains("concurrency limit: 3"));
        assert!(b.contains("poll interval: 60 s"));
    }

    // F1.1: the concurrency limit is 3 unless a whole number above 0 replaces it.
    #[test]
    fn f1_1_concurrency_is_three_unless_the_variable_sets_a_positive_number() {
        assert_eq!(max_builds(None), 3);
        assert_eq!(max_builds(Some("8")), 8);
        assert_eq!(max_builds(Some(" 5 ")), 5);
        for bad in ["0", "-2", "abc", "", "2.5"] {
            assert_eq!(max_builds(Some(bad)), 3, "{bad}");
        }
        assert!(banner("acme/app", 60, 8).contains("concurrency limit: 8"));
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
            let failed = preflight(&probe, &claude()).unwrap_err();
            assert_eq!(failed.len(), 1, "{failed:?}");
            assert!(failed[0].contains(word), "{failed:?} for {word}");
        }
        let none = FakeProbe {
            daemon: false,
            gh: false,
            repo: None,
            skills: &[],
            path: &[],
        };
        assert_eq!(
            preflight(&none, &claude()).unwrap_err().len(),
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

    // F11.5: the skills are Claude Code's; another provider needs its program on PATH instead.
    #[test]
    fn f11_5_another_provider_needs_its_program_not_the_skills() {
        let no_skills = FakeProbe {
            skills: &[],
            path: &["codex"],
            ..good()
        };
        assert_eq!(preflight(&no_skills, &codex()).as_deref(), Ok("acme/app"));
        let missing = FakeProbe {
            skills: &["shipit", "buildit"],
            path: &[],
            ..good()
        };
        let failed = preflight(&missing, &codex()).unwrap_err();
        assert_eq!(failed.len(), 1, "{failed:?}");
        assert!(
            failed[0].contains("codex") && failed[0].contains("PATH"),
            "{failed:?}"
        );
        let failed = preflight(&no_skills, &claude()).unwrap_err();
        assert_eq!(
            failed.len(),
            2,
            "Claude Code still needs both skills: {failed:?}"
        );
    }

    // F11.2: a provider the board cannot give stops the start, naming it; a down daemon is not blamed twice.
    #[test]
    fn f11_2_a_missing_provider_fails_the_preflight_naming_it() {
        let err = Err("the board has no agent provider named Aider".to_owned());
        let failed = preflight(&good(), &err).unwrap_err();
        assert_eq!(failed, ["the board has no agent provider named Aider"]);
        let down = FakeProbe {
            daemon: false,
            ..good()
        };
        let failed = preflight(&down, &err).unwrap_err();
        assert_eq!(failed.len(), 1, "{failed:?}");
        assert!(failed[0].contains("daemon"), "{failed:?}");
    }

    #[test]
    fn f11_1_the_provider_comes_from_the_flag() {
        let a = |v: &[&str]| parse_args(&v.iter().map(|s| s.to_string()).collect::<Vec<_>>());
        assert_eq!(a(&[]), Some((false, None)));
        assert_eq!(a(&["labels"]), Some((true, None)));
        assert_eq!(
            a(&["--provider", "Codex"]),
            Some((false, Some("Codex".into())))
        );
        assert_eq!(
            a(&["--provider=Cursor CLI"]),
            Some((false, Some("Cursor CLI".into())))
        );
        assert_eq!(a(&["--provider"]), None);
        assert_eq!(a(&["--provider="]), None, "an empty name is refused");
        assert_eq!(a(&["--bogus"]), None);
    }

    // F11.6: the seam replaces command and resume.
    #[test]
    fn f11_6_the_agent_variable_overrides_command_and_resume() {
        let p = agent_override(Some("python3 fake.py {prompt}".into())).unwrap();
        assert_eq!(p.command, "python3 fake.py {prompt}");
        assert_eq!(p.resume, "claude --resume {session}");
        assert!(
            p.is_claude(),
            "the seam keeps the skill prompt and the skills check"
        );
        assert_eq!(agent_override(Some(String::new())), None);
        assert_eq!(agent_override(None), None);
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

    fn bodies(slurped: &serde_json::Value, login: &str) -> Vec<String> {
        slurped_comments(slurped, login)
            .into_iter()
            .map(|c| c.body)
            .collect()
    }

    #[test]
    fn only_the_loops_own_comments_count_for_markers() {
        let comments = serde_json::json!([
            {"body": "<!-- tabsh-factory:awaiting sha=x -->", "user": {"login": "stranger"}},
            {"body": "<!-- tabsh-factory:awaiting sha=y -->", "user": {"login": "me"}},
            {"body": "plain", "user": {"login": "me"}},
        ]);
        assert_eq!(
            bodies(&serde_json::json!([comments]), "me"),
            ["<!-- tabsh-factory:awaiting sha=y -->", "plain"]
        );
    }

    // `comments()` hands `slurped_comments` what `gh api --paginate --slurp` answered:
    // a list of pages. Markers read back from it are what keep a comment to one.
    #[test]
    fn markers_are_found_in_the_shape_gh_slurp_answers() {
        let slurped = serde_json::json!([[
            {"body": "<!-- tabsh-factory:untrusted-approval -->", "user": {"login": "me"}},
        ], [
            {"body": "<!-- tabsh-factory:awaiting sha=y -->", "user": {"login": "me"}},
        ]]);
        assert_eq!(
            bodies(&slurped, "me"),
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
            bodies(&pages, "me"),
            ["<!-- tabsh-factory:a -->", "<!-- tabsh-factory:b -->"]
        );
    }

    // F4a.3, F8.3: the verify gate's version is the report comment's id and last edit, and
    // Read report opens its page; only the loop's own comments count.
    #[test]
    fn f4a_3_comments_carry_their_id_last_edit_and_page() {
        let pages = serde_json::json!([[
            {"id": 41, "updated_at": "2026-12-12T10:00:00Z",
             "html_url": "https://github.com/acme/app/issues/7#issuecomment-41",
             "body": "<!-- tabsh-factory:verify-report abc round=1 -->", "user": {"login": "me"}},
            {"id": 42, "updated_at": "t", "html_url": "u", "body": "x", "user": {"login": "you"}},
        ]]);
        assert_eq!(
            slurped_comments(&pages, "me"),
            [Comment {
                id: 41,
                updated_at: "2026-12-12T10:00:00Z".into(),
                url: "https://github.com/acme/app/issues/7#issuecomment-41".into(),
                body: "<!-- tabsh-factory:verify-report abc round=1 -->".into(),
            }]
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
