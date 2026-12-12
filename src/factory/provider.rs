//! Which agent runs the factory's cards: a provider from the daemon's
//! settings (`GET /api/settings`, its `providers` list), chosen by name.

/// An agent provider as the board's settings define it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct Provider {
    pub(crate) name: String,
    pub(crate) command: String,
    pub(crate) resume: String,
}

/// The provider the factory uses: `wanted` (case-insensitively), else the first
/// in the settings. A settings blob with no `providers` list is the board's
/// stock list, of which the factory knows Claude Code.
pub(crate) fn pick(settings: &serde_json::Value, wanted: Option<&str>) -> Result<Provider, String> {
    let text = |v: &serde_json::Value| v.as_str().unwrap_or_default().trim().to_owned();
    let list: Vec<Provider> = match settings["providers"].as_array() {
        Some(list) => list
            .iter()
            .map(|p| Provider {
                name: text(&p["name"]),
                command: text(&p["command"]),
                resume: text(&p["resume"]),
            })
            .collect(),
        None => vec![Provider {
            name: "Claude Code".into(),
            command: "claude {prompt}".into(),
            resume: "claude --resume {session}".into(),
        }],
    };
    let found = match wanted {
        Some(w) => list
            .into_iter()
            .find(|p| p.name.eq_ignore_ascii_case(w.trim())),
        None => list.into_iter().next(),
    };
    let Some(p) = found else {
        return Err(match wanted {
            Some(w) => format!("the board has no agent provider named {w}"),
            None => "the board has no agent providers".to_owned(),
        });
    };
    for (what, value) in [("command", &p.command), ("resume command", &p.resume)] {
        if value.is_empty() {
            return Err(format!("the agent provider {} has no {what}", p.name));
        }
    }
    Ok(p)
}

impl Provider {
    /// Claude Code: the one provider the skills run under as slash commands.
    pub(crate) fn is_claude(&self) -> bool {
        self.name.eq_ignore_ascii_case("Claude Code")
            || self.program().rsplit('/').next() == Some("claude")
    }

    /// The first word of the launch command: the program that must be on `PATH`.
    pub(crate) fn program(&self) -> &str {
        self.command.split_whitespace().next().unwrap_or_default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn settings() -> serde_json::Value {
        json!({"providers": [
            {"name": "Claude Code", "command": "claude {prompt}", "resume": "claude --resume {session}"},
            {"name": "Codex", "command": "codex {prompt}", "resume": "codex resume {session}", "acp": "x"},
        ]})
    }

    // F11.1: the named provider, found without regard to case, with its own command and resume.
    #[test]
    fn f11_1_the_named_provider_is_found_case_insensitively_with_its_command_and_resume() {
        let p = pick(&settings(), Some("cOdEx")).unwrap();
        assert_eq!(
            p,
            Provider {
                name: "Codex".into(),
                command: "codex {prompt}".into(),
                resume: "codex resume {session}".into()
            }
        );
    }

    #[test]
    fn f11_1_with_no_name_the_first_provider_is_used() {
        let s = json!({"providers": [
            {"name": "Zed", "command": "zed {prompt}", "resume": "zed {session}"},
            {"name": "Codex", "command": "codex {prompt}", "resume": "codex resume {session}"},
        ]});
        assert_eq!(pick(&s, None).unwrap().name, "Zed");
    }

    #[test]
    fn f11_1_settings_with_no_provider_list_offer_claude_code() {
        let p = pick(&json!({}), None).unwrap();
        assert_eq!(
            (p.name.as_str(), p.command.as_str()),
            ("Claude Code", "claude {prompt}")
        );
        assert_eq!(p.resume, "claude --resume {session}");
        assert!(pick(&json!({}), Some("Codex")).is_err());
    }

    // F11.2: a missing provider, or one without its command or resume, is an error naming it.
    #[test]
    fn f11_2_a_missing_provider_is_an_error_naming_it() {
        let err = pick(&settings(), Some("Aider")).unwrap_err();
        assert!(err.contains("Aider"), "{err}");
    }

    #[test]
    fn f11_2_an_empty_command_or_resume_is_an_error_naming_the_provider() {
        for (command, resume) in [("", "r {session}"), ("c {prompt}", ""), ("  ", " ")] {
            let s = json!({"providers": [{"name": "Half", "command": command, "resume": resume}]});
            let err = pick(&s, Some("half")).unwrap_err();
            assert!(err.contains("Half"), "{err}");
        }
        let s = json!({"providers": []});
        assert!(
            pick(&s, None).is_err(),
            "an empty list has no first provider"
        );
    }

    // F11.5: only Claude Code is a slash-command agent; the program is the command's first word.
    #[test]
    fn f11_5_claude_code_is_told_apart_and_the_program_is_the_first_word() {
        let claude = pick(&settings(), Some("claude code")).unwrap();
        let codex = pick(&settings(), Some("Codex")).unwrap();
        assert!(claude.is_claude() && !codex.is_claude());
        assert_eq!(codex.program(), "codex");
        assert_eq!(claude.program(), "claude");
        let by_path = Provider {
            name: "Mine".into(),
            command: "/usr/local/bin/claude {prompt}".into(),
            resume: "r".into(),
        };
        assert!(by_path.is_claude());
    }
}
