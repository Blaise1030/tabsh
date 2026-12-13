//! The factory's ten labels (`tabsh:factory:<role>`): their colours and
//! descriptions, which a repo lacks, and creating them. The loop (`tabsh
//! factory`, `tabsh factory labels`) and the daemon's Add repo share this copy.

use super::rules;

/// A label's colour and what it means, by role.
pub(crate) fn label_meta(role: &str) -> (&'static str, &'static str) {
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

/// The colour and description of a factory label, by name (an unknown one is `blocked`'s).
fn meta_of(name: &str) -> (&'static str, &'static str) {
    label_meta(rules::role_of(name).unwrap_or("blocked"))
}

/// `gh`'s fixed argv that creates label `name` on `repo`, with its colour and description:
/// the same label `tabsh factory labels` creates (autostart F1.5).
pub(crate) fn create_argv(repo: &str, name: &str) -> Vec<String> {
    let (color, description) = meta_of(name);
    [
        "label",
        "create",
        name,
        "-R",
        repo,
        "--color",
        color,
        "--description",
        description,
    ]
    .map(str::to_owned)
    .to_vec()
}

/// The labels a repo has and can be given.
pub(crate) trait Labels {
    fn existing(&self) -> Result<Vec<String>, String>;
    fn create(&self, name: &str, color: &str, description: &str) -> Result<(), String>;
}

/// Creates the labels the repo lacks and returns their names (F1.3).
pub(crate) fn ensure_labels(l: &dyn Labels) -> Result<Vec<String>, String> {
    let missing = rules::missing(&l.existing()?, &rules::labels());
    for name in &missing {
        let (color, description) = meta_of(name);
        l.create(name, color, description)?;
    }
    Ok(missing)
}

/// Names the factory labels the repo lacks, as an error; Ok when it has them all.
pub(crate) fn require_labels(l: &dyn Labels) -> Result<(), String> {
    let missing = rules::missing(&l.existing()?, &rules::labels());
    if missing.is_empty() {
        return Ok(());
    }
    Err(format!(
        "the repo lacks these labels: {} (run `tabsh factory labels`)",
        missing.join(", ")
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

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
}
