//! Added repos (autostart F1, F4.1): the repos a developer adds on the Factory
//! page, which the daemon clones and runs a loop for (`supervisor.rs`). The
//! routes list the account's repos and a repo's missing labels, and add one.
//! Each is `page_only`, checks `repo` with `valid_repo` before it reaches `gh`
//! or a path, and runs `gh` with a fixed argv.

use super::gh::{flatten, json};
use super::{rules, valid_repo};
use serde::Serialize;

/// The most repos the dialog lists (F1.1).
pub(crate) const MAX_LISTED: usize = 1000;

/// One repo the account can push to, as the dialog lists it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub(crate) struct GithubRepo {
    /// `owner/name`.
    pub(crate) repo: String,
    pub(crate) private: bool,
}

/// The repos `gh api --paginate --slurp user/repos` lists that the account can
/// push to, by name, at most [`MAX_LISTED`]; and whether the list was cut (F1.1).
pub(crate) fn pushable(pages: serde_json::Value) -> (Vec<GithubRepo>, bool) {
    let mut repos: Vec<GithubRepo> = flatten(pages)
        .iter()
        .filter(|r| r["permissions"]["push"] == true)
        .filter_map(|r| {
            let repo = r["full_name"].as_str().filter(|n| valid_repo(n))?;
            Some(GithubRepo {
                repo: repo.to_owned(),
                private: r["private"] == true,
            })
        })
        .collect();
    repos.sort_by(|a, b| a.repo.cmp(&b.repo));
    repos.dedup_by(|a, b| a.repo == b.repo);
    let cut = repos.len() > MAX_LISTED;
    repos.truncate(MAX_LISTED);
    (repos, cut)
}

/// The factory labels a repo lacks, from `gh label list --json name`'s answer (F1.3).
pub(crate) fn missing_labels(answer: &str) -> Result<Vec<String>, String> {
    let have: Vec<String> = json(answer)?
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|l| l["name"].as_str().map(str::to_owned))
        .collect();
    Ok(rules::missing(&have, &rules::labels()))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entry(name: &str, private: bool, push: bool) -> serde_json::Value {
        serde_json::json!({"full_name": name, "private": private, "permissions": {"push": push, "pull": true}})
    }

    // F1.1: only repos the account can push to, each with its private flag, by name.
    #[test]
    fn f1_1_the_list_keeps_pushable_repos_with_their_private_flag() {
        let pages = serde_json::json!([
            [entry("acme/web", false, true), entry("acme/readonly", false, false)],
            [entry("acme/app", true, true), {"full_name": "acme/odd"}],
            [entry("-x/y", false, true), entry("acme/bad name", false, true)],
        ]);
        let (repos, cut) = pushable(pages);
        assert_eq!(
            repos,
            [
                GithubRepo {
                    repo: "acme/app".into(),
                    private: true
                },
                GithubRepo {
                    repo: "acme/web".into(),
                    private: false
                },
            ]
        );
        assert!(!cut);
    }

    // F1.1: the list stops at 1000, and says it was cut; exactly 1000 is not cut.
    #[test]
    fn f1_1_the_list_stops_at_1000_and_says_so() {
        let page = |n: usize| {
            serde_json::Value::Array(
                (0..n)
                    .map(|i| entry(&format!("acme/r{i:04}"), false, true))
                    .collect(),
            )
        };
        let (repos, cut) = pushable(serde_json::json!([page(1001)]));
        assert_eq!(repos.len(), MAX_LISTED);
        assert!(cut);
        let (repos, cut) = pushable(serde_json::json!([page(1000)]));
        assert_eq!(repos.len(), 1000);
        assert!(!cut);
    }

    // F1.3: the labels of the ten the repo lacks; none when it has them all.
    #[test]
    fn f1_3_missing_names_the_factory_labels_the_repo_lacks() {
        let have = serde_json::json!([{"name": "bug"}, {"name": rules::label("request")}]);
        let missing = missing_labels(&have.to_string()).unwrap();
        assert_eq!(missing.len(), 9);
        assert!(!missing.contains(&rules::label("request")));
        assert!(missing.contains(&rules::label("blocked")));
        let all: Vec<serde_json::Value> = rules::labels()
            .into_iter()
            .map(|n| serde_json::json!({ "name": n }))
            .collect();
        let all = serde_json::Value::Array(all).to_string();
        assert_eq!(missing_labels(&all).unwrap(), Vec::<String>::new());
        assert!(missing_labels("not json").is_err());
    }
}
