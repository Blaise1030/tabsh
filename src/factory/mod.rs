//! The factory: a local AI-SDLC loop (`tabsh factory`) that runs each stage
//! of a feature as a card. This is the daemon's side: what a factory card is
//! (its keys) and which cards a page may see (its scope). The loop itself is
//! `cli/factory.rs`; its pure rules are in `rules.rs`.

pub(crate) mod approve;
pub(crate) mod cleanup;
pub(crate) mod gh;
pub(crate) mod images;
pub(crate) mod labels;
pub(crate) mod lock;
pub(crate) mod poll;
pub(crate) mod provider;
pub(crate) mod repos;
pub(crate) mod request;
pub(crate) mod rules;
pub(crate) mod snapshot;
pub(crate) mod supervisor;
pub(crate) mod wait;

/// The stages a factory card can serve, in order.
pub(crate) const STAGES: [&str; 5] = ["spec", "plan", "track", "build", "verify"];

/// A character that would make a title not one line of plain text: a control
/// character, a Unicode line or paragraph separator, or a bidi control that
/// would show it in another order than it was typed.
pub(crate) fn breaks_the_line(c: char) -> bool {
    c.is_control()
        || matches!(c, '\u{2028}' | '\u{2029}' | '\u{200e}' | '\u{200f}')
        || ('\u{202a}'..='\u{202e}').contains(&c)
        || ('\u{2066}'..='\u{2069}').contains(&c)
}

/// Whether `repo` is `owner/name`, as GitHub spells it. A part never starts
/// with `-`, so neither can be read as a flag where it is an argument (F1.9),
/// and the owner never starts with `.`.
pub(crate) fn valid_repo(repo: &str) -> bool {
    let part = |p: &str| {
        !p.is_empty()
            && !p.starts_with('-')
            && p.chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-'))
    };
    let dots = |p: &str| p == "." || p == "..";
    // A GitHub owner never starts with `.`, so `<repos>/.cloning` can't be one (autostart F1.5).
    repo.split_once('/').is_some_and(|(owner, name)| {
        part(owner) && part(name) && !owner.starts_with('.') && !dots(name)
    })
}

/// `owner/name` from an `origin` URL: its last two path segments, without `.git`
/// (`git@github.com:o/n.git`, `https://github.com/o/n`, or a local `…/o/n.git`).
pub(crate) fn repo_of_url(url: &str) -> Option<String> {
    let url = url.trim().trim_end_matches('/');
    let url = url.strip_suffix(".git").unwrap_or(url);
    let mut parts = url.rsplit(['/', ':']);
    let (name, owner) = (parts.next()?, parts.next()?);
    let repo = format!("{owner}/{name}");
    valid_repo(&repo).then_some(repo)
}

/// `owner/name` of the clone at `dir`, from its `origin`: the check `tabsh
/// factory` makes before it starts, and the daemon makes of a clone it reuses.
pub(crate) fn origin_repo(dir: &std::path::Path) -> Option<String> {
    let out = std::process::Command::new("git")
        .arg("-C")
        .arg(dir)
        .args(["remote", "get-url", "origin"])
        .output()
        .ok()
        .filter(|o| o.status.success())?;
    repo_of_url(&String::from_utf8_lossy(&out.stdout))
}

/// Checks a card's factory keys: a stage or issue needs a repo, the repo must
/// be `owner/name`, the stage one of [`STAGES`], the issue positive.
pub(crate) fn check_keys(
    repo: Option<&str>,
    issue: Option<i64>,
    stage: Option<&str>,
) -> Result<(), &'static str> {
    match repo {
        None if issue.is_some() || stage.is_some() => {
            return Err("factory_issue and factory_stage need factory_repo");
        }
        Some(r) if !valid_repo(r) => return Err("factory_repo must be owner/name"),
        _ => {}
    }
    if issue.is_some_and(|n| n < 1) {
        return Err("factory_issue must be positive");
    }
    if stage.is_some_and(|s| !STAGES.contains(&s)) {
        return Err("unknown factory_stage");
    }
    Ok(())
}

/// Which cards a list or an event stream is about. Manual is the board
/// page's; factory is the Factory page's (F14). A visibility filter, not a
/// security boundary: any token holder may ask for any scope.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Scope {
    Manual,
    Factory,
    All,
}

impl Scope {
    pub(crate) fn parse(s: Option<&str>) -> Option<Scope> {
        match s {
            None | Some("manual") => Some(Scope::Manual),
            Some("factory") => Some(Scope::Factory),
            Some("all") => Some(Scope::All),
            Some(_) => None,
        }
    }

    /// A `WHERE` clause (with a leading `AND`-able condition) on `sessions`.
    pub(crate) fn sql(self) -> &'static str {
        match self {
            Scope::Manual => "factory_repo IS NULL",
            Scope::Factory => "factory_repo IS NOT NULL",
            Scope::All => "1",
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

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

    #[test]
    fn repo_names_are_owner_slash_name() {
        assert!(valid_repo("Blaise1030/tabsh"));
        assert!(valid_repo("a.b/c_d-e"));
        assert!(valid_repo("acme/.github"), "a name may start with `.`");
        for bad in [
            "",
            "tabsh",
            "a/b/c",
            "a b/c",
            "/c",
            "a/",
            "a/b;rm",
            "x/y\n",
            "../..",
            "./x",
            "x/..",
            // F1.9: a part that `gh` or `git` could read as a flag.
            "-x/y",
            "x/-y",
            "--help/y",
            // A GitHub owner never starts with `.`: `.cloning` is the daemon's own folder.
            ".cloning/x",
            ".x/y",
        ] {
            assert!(!valid_repo(bad), "{bad:?}");
        }
    }
}
