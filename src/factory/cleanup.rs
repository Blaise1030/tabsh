//! F10.8: the loop removes a factory card's worktree once its stage's PR is
//! merged or its issue is closed, and never otherwise. It never forces: a
//! worktree with uncommitted changes stays, and the loop says so once.

use super::poll::{Board, Gh};
use super::rules;
use std::collections::HashSet;
use std::path::Path;
use std::sync::Mutex;

/// A factory card's worktree that is still on disk.
#[derive(Clone, Debug)]
pub(crate) struct Worktree {
    pub(crate) card: String,
    pub(crate) issue: i64,
    pub(crate) status: String,
    /// The first PR the card holds.
    pub(crate) pr: Option<String>,
    pub(crate) repo_root: String,
    pub(crate) path: String,
}

#[derive(Debug, PartialEq, Eq)]
pub(crate) enum Removal {
    Removed,
    /// Uncommitted changes: left in place.
    Dirty,
}

/// The cards whose kept worktree the loop has already printed.
static TOLD: Mutex<Option<HashSet<String>>> = Mutex::new(None);

fn first_time(card: &str) -> bool {
    TOLD.lock()
        .unwrap()
        .get_or_insert_with(HashSet::new)
        .insert(card.to_owned())
}

/// Whether the card's stage is over: its PR is merged or its issue is closed.
/// A lookup that fails says no.
fn is_done(gh: &dyn Gh, w: &Worktree) -> bool {
    let pr = w.pr.as_deref().filter(|p| rules::is_repo_pr(p, gh.repo()));
    pr.is_some_and(|p| gh.pr_merged(p).unwrap_or(false))
        || gh.issue_open(w.issue).is_ok_and(|open| !open)
}

/// Removes the worktrees of the cards whose stage is over; a line for each
/// removal, failure, and (once) each worktree left for its changes.
pub(crate) fn clean_worktrees(gh: &dyn Gh, board: &dyn Board, log: &mut Vec<String>) {
    let Ok(all) = board.worktrees() else {
        return;
    };
    // A card still running (or waiting on the developer) is never pulled out from under its agent.
    let idle = |w: &&Worktree| matches!(w.status.as_str(), "completed" | "archived");
    for w in all.iter().filter(idle).filter(|w| is_done(gh, w)) {
        match board.remove_worktree(w) {
            Ok(Removal::Removed) => log.push(format!("card {}: removed its worktree", w.card)),
            Ok(Removal::Dirty) if first_time(&w.card) => log.push(format!(
                "card {}: its worktree has uncommitted changes, left in place ({})",
                w.card, w.path
            )),
            Ok(Removal::Dirty) => {}
            // A failure that repeats is said once too.
            Err(e) if first_time(&format!("{}:err", w.card)) => {
                log.push(format!("card {}: worktree not removed: {e}", w.card))
            }
            Err(_) => {}
        }
    }
}

/// The worktrees on disk of this repo's cards that serve an issue, from
/// `GET /api/sessions?scope=factory`. Side terminals and cards that serve no
/// issue (a subagent's) are left out, as are worktrees already gone.
pub(crate) fn worktrees_from(cards: &serde_json::Value, repo: &str) -> Vec<Worktree> {
    cards
        .as_array()
        .into_iter()
        .flatten()
        .filter(|c| c["parent"].is_null() && c["factory_repo"] == repo)
        .filter_map(|c| {
            let path = c["worktree_path"].as_str()?;
            Path::new(path).is_dir().then_some(())?;
            Some(Worktree {
                card: c["id"].as_str()?.to_owned(),
                issue: c["factory_issue"].as_i64()?,
                status: c["status"].as_str()?.to_owned(),
                pr: c["prs"][0]["url"].as_str().map(str::to_owned),
                repo_root: c["repo_root"].as_str()?.to_owned(),
                path: path.to_owned(),
            })
        })
        .collect()
}

/// `git worktree remove` (never `--force`) for a tabsh-made worktree: its
/// folder is named for the card, in a `worktrees` folder.
pub(crate) fn remove(w: &Worktree) -> Result<Removal, String> {
    let path = Path::new(&w.path);
    let managed = path.file_name().is_some_and(|n| n == w.card.as_str())
        && path
            .parent()
            .and_then(Path::file_name)
            .is_some_and(|n| n == "worktrees");
    if !managed {
        return Err(format!("{} is not a tabsh worktree", w.path));
    }
    if crate::git::ops::worktree_dirty(path).map_err(|e| e.to_string())? {
        return Ok(Removal::Dirty);
    }
    crate::git::ops::remove_worktree(Path::new(&w.repo_root), path).map_err(|e| e.to_string())?;
    Ok(Removal::Removed)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::factory::poll::{IssueRef, NoProvider, SliceIssue};
    use crate::factory::provider::Provider;
    use crate::factory::rules::Card;
    use std::cell::RefCell;
    use std::process::Command;

    const PR: &str = "https://github.com/acme/app/pull/9";

    #[derive(Default)]
    struct FakeGh {
        merged: Vec<String>,
        closed: Vec<i64>,
        failing: bool,
    }
    impl Gh for FakeGh {
        fn repo(&self) -> &str {
            "acme/app"
        }
        fn pr_merged(&self, url: &str) -> Result<bool, String> {
            if self.failing {
                return Err("offline".into());
            }
            Ok(self.merged.iter().any(|m| m == url))
        }
        fn issue_open(&self, n: i64) -> Result<bool, String> {
            if self.failing {
                return Err("offline".into());
            }
            Ok(!self.closed.contains(&n))
        }
        fn issues(&self) -> Result<Vec<IssueRef>, String> {
            unimplemented!()
        }
        fn events(&self, _: i64) -> Result<serde_json::Value, String> {
            unimplemented!()
        }
        fn permission(&self, _: &str) -> Result<String, String> {
            unimplemented!()
        }
        fn comments(&self, _: i64) -> Result<Vec<crate::factory::rules::Comment>, String> {
            unimplemented!()
        }
        fn closing_prs(&self, _: i64) -> Result<Vec<String>, String> {
            unimplemented!()
        }
        fn pr_head(&self, _: &str) -> Result<String, String> {
            unimplemented!()
        }
        fn pr_branch(&self, _: &str) -> Result<String, String> {
            unimplemented!()
        }
        fn pr_files(&self, _: &str) -> Result<Vec<String>, String> {
            unimplemented!()
        }
        fn edit_labels(&self, _: i64, _: &[String], _: &[String]) -> Result<(), String> {
            unimplemented!()
        }
        fn comment(&self, _: i64, _: &str) -> Result<(), String> {
            unimplemented!()
        }
        fn slices(&self, _: i64) -> Result<Vec<SliceIssue>, String> {
            unimplemented!()
        }
        fn close_issue(&self, _: i64) -> Result<(), String> {
            unimplemented!()
        }
    }

    #[derive(Default)]
    struct FakeBoard {
        trees: Vec<Worktree>,
        removed: RefCell<Vec<String>>,
        dirty: Vec<String>,
    }
    impl Board for FakeBoard {
        fn cards(&self) -> Result<Vec<Card>, String> {
            unimplemented!()
        }
        fn live_builds(&self) -> Result<u32, String> {
            unimplemented!()
        }
        fn head_of(&self, _: &str) -> Option<String> {
            unimplemented!()
        }
        fn fetch(&self, _: &str) -> Result<(), String> {
            unimplemented!()
        }
        fn provider(&self) -> Result<Provider, NoProvider> {
            unimplemented!()
        }
        fn start_card(
            &self,
            _: i64,
            _: &str,
            _: &str,
            _: &str,
            _: &Provider,
        ) -> Result<String, String> {
            unimplemented!()
        }
        fn worktrees(&self) -> Result<Vec<Worktree>, String> {
            Ok(self.trees.clone())
        }
        fn remove_worktree(&self, w: &Worktree) -> Result<Removal, String> {
            if self.dirty.contains(&w.card) {
                return Ok(Removal::Dirty);
            }
            self.removed.borrow_mut().push(w.card.clone());
            Ok(Removal::Removed)
        }
    }

    fn tree(card: &str, issue: i64, pr: Option<&str>) -> Worktree {
        Worktree {
            card: card.into(),
            issue,
            status: "completed".into(),
            pr: pr.map(String::from),
            repo_root: "/repo".into(),
            path: format!("/data/worktrees/{card}"),
        }
    }
    fn run(gh: &FakeGh, board: &FakeBoard) -> Vec<String> {
        let mut log = Vec::new();
        clean_worktrees(gh, board, &mut log);
        log
    }

    #[test]
    fn f10_8_a_merged_pr_removes_that_cards_worktree_and_no_other() {
        let board = FakeBoard {
            trees: vec![
                tree("a-merged", 1, Some(PR)),
                tree("a-open", 2, Some("https://github.com/acme/app/pull/10")),
            ],
            ..Default::default()
        };
        let gh = FakeGh {
            merged: vec![PR.into()],
            ..Default::default()
        };
        run(&gh, &board);
        assert_eq!(*board.removed.borrow(), ["a-merged"]);
    }

    #[test]
    fn f10_8_a_closed_issue_removes_its_cards_worktree_even_with_no_pr() {
        let board = FakeBoard {
            trees: vec![tree("b-closed", 3, None), tree("b-open", 4, None)],
            ..Default::default()
        };
        let gh = FakeGh {
            closed: vec![3],
            ..Default::default()
        };
        run(&gh, &board);
        assert_eq!(*board.removed.borrow(), ["b-closed"]);
    }

    #[test]
    fn f10_8_an_unmerged_pr_on_an_open_issue_or_a_failed_lookup_removes_nothing() {
        let board = FakeBoard {
            trees: vec![tree("c-1", 5, Some(PR)), tree("c-2", 6, None)],
            ..Default::default()
        };
        run(&FakeGh::default(), &board);
        // A PR of another repo is not asked about, even if it were merged.
        let other = FakeBoard {
            trees: vec![tree("c-3", 7, Some("https://github.com/evil/app/pull/1"))],
            ..Default::default()
        };
        let gh = FakeGh {
            merged: vec!["https://github.com/evil/app/pull/1".into()],
            ..Default::default()
        };
        run(&gh, &other);
        let down = FakeGh {
            failing: true,
            merged: vec![PR.into()],
            closed: vec![5, 6],
        };
        run(&down, &board);
        assert!(board.removed.borrow().is_empty());
        assert!(other.removed.borrow().is_empty());
    }

    #[test]
    fn f10_8_a_worktree_with_changes_is_left_and_printed_once() {
        let board = FakeBoard {
            trees: vec![tree("d-dirty", 8, None)],
            dirty: vec!["d-dirty".into()],
            ..Default::default()
        };
        let gh = FakeGh {
            closed: vec![8],
            ..Default::default()
        };
        let first = run(&gh, &board);
        let second = run(&gh, &board);
        assert_eq!(first.len(), 1, "{first:?}");
        assert!(first[0].contains("uncommitted"), "{first:?}");
        assert!(second.is_empty(), "{second:?}");
        assert!(board.removed.borrow().is_empty());
    }

    fn git(dir: &Path, args: &[&str]) {
        let out = Command::new("git")
            .arg("-C")
            .arg(dir)
            .args(args)
            .output()
            .unwrap();
        assert!(out.status.success(), "git {args:?}: {out:?}");
    }

    /// A repo with one worktree for `card`, under a `worktrees` folder.
    fn repo_with_worktree(name: &str, card: &str) -> (std::path::PathBuf, Worktree) {
        let root = std::env::temp_dir().join(format!("tabsh-f10-8-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        let repo = root.join("repo");
        std::fs::create_dir_all(&repo).unwrap();
        git(&repo, &["init", "-q", "-b", "main"]);
        git(
            &repo,
            &[
                "-c",
                "user.name=t",
                "-c",
                "user.email=t@t",
                "commit",
                "-q",
                "--allow-empty",
                "-m",
                "x",
            ],
        );
        let path = root.join("worktrees").join(card);
        git(
            &repo,
            &[
                "worktree",
                "add",
                "-q",
                "-b",
                &format!("tabsh/{card}"),
                path.to_str().unwrap(),
            ],
        );
        let w = Worktree {
            card: card.into(),
            issue: 1,
            status: "completed".into(),
            pr: None,
            repo_root: repo.to_string_lossy().into(),
            path: path.to_string_lossy().into(),
        };
        (root, w)
    }

    #[test]
    fn f10_8_remove_takes_a_clean_worktree_and_never_forces_a_dirty_one() {
        let (root, clean) = repo_with_worktree("clean", "card-clean");
        assert_eq!(remove(&clean).unwrap(), Removal::Removed);
        assert!(!Path::new(&clean.path).exists());

        let (root2, dirty) = repo_with_worktree("dirty", "card-dirty");
        std::fs::write(Path::new(&dirty.path).join("wip.txt"), "unsaved").unwrap();
        assert_eq!(remove(&dirty).unwrap(), Removal::Dirty);
        assert!(Path::new(&dirty.path).join("wip.txt").exists());

        // Only a worktree tabsh made, named for its card.
        let mut odd = dirty.clone();
        odd.card = "someone-else".into();
        assert!(remove(&odd).is_err());
        let _ = (
            std::fs::remove_dir_all(root),
            std::fs::remove_dir_all(root2),
        );
    }

    #[test]
    fn f10_8_only_cards_of_this_repo_that_serve_an_issue_and_still_have_a_folder_are_listed() {
        let here = std::env::temp_dir();
        let dir = here.to_string_lossy();
        let card = |id: &str, repo: &str, issue: serde_json::Value, path: &str| {
            serde_json::json!({"id": id, "parent": null, "factory_repo": repo, "factory_issue": issue,
                "repo_root": "/repo", "worktree_path": path, "status": "completed",
                "prs": [{"url": PR}]})
        };
        let cards = serde_json::json!([
            card("mine", "acme/app", 3.into(), &dir),
            card("other-repo", "acme/other", 3.into(), &dir),
            card("subagent", "acme/app", serde_json::Value::Null, &dir),
            card("gone", "acme/app", 3.into(), "/no/such/folder"),
            {"id": "plain", "parent": null, "factory_repo": "acme/app", "factory_issue": 3, "worktree_path": null},
            {"id": "side", "parent": "mine", "factory_repo": "acme/app", "factory_issue": 3, "worktree_path": dir},
        ]);
        let got = worktrees_from(&cards, "acme/app");
        assert_eq!(got.len(), 1, "{got:?}");
        assert_eq!((got[0].card.as_str(), got[0].issue), ("mine", 3));
        assert_eq!(got[0].pr.as_deref(), Some(PR));
        assert_eq!(got[0].repo_root, "/repo");
    }

    #[test]
    fn f10_8_a_card_that_is_still_running_keeps_its_worktree_even_when_its_stage_is_over() {
        let mut running = tree("e-running", 9, None);
        running.status = "in_progress".into();
        let board = FakeBoard {
            trees: vec![running],
            ..Default::default()
        };
        let gh = FakeGh {
            closed: vec![9],
            ..Default::default()
        };
        run(&gh, &board);
        assert!(board.removed.borrow().is_empty());
    }
}
