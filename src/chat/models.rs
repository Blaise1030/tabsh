//! Select options from ACP `configOptions` (`session/new` /
//! `set_config_option`): every select the agent advertises, each tagged
//! with the role tabsh uses it for (model, mode, reasoning effort, speed,
//! ultracode).

use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub(crate) struct ModelChoice {
    pub id: String,
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
}

/// What tabsh uses a select option for. An option nobody claims has none
/// and is not drawn.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub(crate) enum Role {
    Model,
    Effort,
    Speed,
    Ultracode,
    Mode,
}

/// One select option, as the page reads it (`GET …/chat/config`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub(crate) struct SelectConfig {
    /// ACP `configOptions` id (`"model"`, `"mode"`, `"effort"`, …).
    #[serde(rename = "id")]
    pub config_id: String,
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub category: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub role: Option<Role>,
    pub current: String,
    pub options: Vec<ModelChoice>,
}

pub(crate) type ModelConfig = SelectConfig;
pub(crate) type ModeConfig = SelectConfig;

/// The select options an agent advertised at `session/new` or in a
/// `session/set_config_option` reply, in the agent's order. Both are
/// refreshed together, since the reply always carries the complete
/// configuration state.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub(crate) struct ConfigOptions(pub Vec<SelectConfig>);

impl ConfigOptions {
    pub(crate) fn by_role(&self, role: Role) -> Option<&SelectConfig> {
        self.0.iter().find(|c| c.role == Some(role))
    }

    pub(crate) fn model(&self) -> Option<&ModelConfig> {
        self.by_role(Role::Model)
    }

    pub(crate) fn mode(&self) -> Option<&ModeConfig> {
        self.by_role(Role::Mode)
    }
}

/// Reads every select option of an ACP `configOptions` array and assigns
/// roles. Per option the first matching role wins, checked in the order
/// model, mode, effort, speed, ultracode; a role belongs to the first
/// option in the agent's order that matches it, and a later one gets none.
/// Boolean options, and selects with no choices, are skipped.
pub(crate) fn parse_config_options(config_options: &Value) -> ConfigOptions {
    let Some(list) = config_options.as_array() else {
        return ConfigOptions::default();
    };
    let mut out: Vec<SelectConfig> = Vec::new();
    for opt in list {
        if opt.get("type").and_then(Value::as_str) == Some("boolean") {
            continue;
        }
        let Some(config_id) = opt.get("id").and_then(Value::as_str) else {
            continue;
        };
        let mut options = Vec::new();
        flatten_choices(opt.get("options"), &mut options);
        if options.is_empty() {
            continue;
        }
        let text = |key: &str| {
            opt.get(key)
                .and_then(Value::as_str)
                .map(str::to_string)
                .filter(|s| !s.is_empty())
        };
        let current = opt
            .get("currentValue")
            .or_else(|| opt.get("value"))
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_string();
        let role = role_of(opt, &options).filter(|r| !out.iter().any(|c| c.role == Some(*r)));
        out.push(SelectConfig {
            config_id: config_id.to_string(),
            name: text("name").unwrap_or_else(|| config_id.to_string()),
            description: text("description"),
            category: text("category"),
            role,
            current,
            options,
        });
    }
    ConfigOptions(out)
}

/// The first role this option matches. `speed` and `ultracode` are on/off
/// switches: an agent that cannot send booleans sends a select of exactly
/// `off` and `on`, and anything else is not one.
fn role_of(opt: &Value, choices: &[ModelChoice]) -> Option<Role> {
    let id = opt.get("id").and_then(Value::as_str).unwrap_or("");
    let category = opt.get("category").and_then(Value::as_str).unwrap_or("");
    if is_option(opt, "model") {
        return Some(Role::Model);
    }
    if is_option(opt, "mode") {
        return Some(Role::Mode);
    }
    if category == "thought_level" {
        return Some(Role::Effort);
    }
    let on_off = choices.len() == 2
        && choices.iter().any(|c| c.id == "off")
        && choices.iter().any(|c| c.id == "on");
    if (category == "speed" || id == "fast") && on_off {
        return Some(Role::Speed);
    }
    if id == "ultracode" && on_off {
        return Some(Role::Ultracode);
    }
    None
}

fn flatten_choices(node: Option<&Value>, out: &mut Vec<ModelChoice>) {
    let Some(node) = node else { return };
    let Some(arr) = node.as_array() else { return };
    for entry in arr {
        if let Some(s) = entry.as_str() {
            out.push(ModelChoice {
                id: s.to_string(),
                name: s.to_string(),
                description: None,
            });
            continue;
        }
        // Nested groups (provider → models): recurse into `options`.
        if entry.get("options").and_then(Value::as_array).is_some()
            && entry.get("value").is_none()
            && entry.get("id").is_none()
        {
            flatten_choices(entry.get("options"), out);
            continue;
        }
        let Some(id) = entry
            .get("value")
            .or_else(|| entry.get("id"))
            .and_then(Value::as_str)
            .map(str::to_string)
        else {
            // Group with only a name + nested options.
            flatten_choices(entry.get("options"), out);
            continue;
        };
        let name = entry
            .get("name")
            .or_else(|| entry.get("title"))
            .and_then(Value::as_str)
            .unwrap_or(&id)
            .to_string();
        let description = entry
            .get("description")
            .and_then(Value::as_str)
            .map(str::to_string);
        out.push(ModelChoice {
            id,
            name,
            description,
        });
    }
}

fn is_option(opt: &Value, wanted: &str) -> bool {
    let id = opt.get("id").and_then(Value::as_str).unwrap_or("");
    let category = opt.get("category").and_then(Value::as_str).unwrap_or("");
    let name = opt.get("name").and_then(Value::as_str).unwrap_or("");
    id.eq_ignore_ascii_case(wanted)
        || category.eq_ignore_ascii_case(wanted)
        || name.eq_ignore_ascii_case(wanted)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn model(cfg: &Value) -> Option<SelectConfig> {
        parse_config_options(cfg).model().cloned()
    }

    fn mode(cfg: &Value) -> Option<SelectConfig> {
        parse_config_options(cfg).mode().cloned()
    }

    fn roles(cfg: &Value) -> Vec<(String, Option<Role>)> {
        parse_config_options(cfg)
            .0
            .into_iter()
            .map(|c| (c.config_id, c.role))
            .collect()
    }

    #[test]
    fn model_option_reads_id_model_options() {
        let cfg = model(&json!([
            {
                "id": "mode",
                "category": "mode",
                "currentValue": "default",
                "options": [{"value": "default", "name": "Default"}]
            },
            {
                "id": "model",
                "name": "Model",
                "category": "model",
                "currentValue": "fast",
                "options": [
                    {"value": "fast", "name": "Fast"},
                    {"value": "smart", "name": "Smart"}
                ]
            }
        ]))
        .expect("model option");
        assert_eq!(cfg.config_id, "model");
        assert_eq!(cfg.current, "fast");
        assert_eq!(cfg.options.len(), 2);
        assert_eq!(cfg.options[1].name, "Smart");
    }

    #[test]
    fn model_option_matches_category_when_id_differs() {
        let cfg = model(&json!([{
            "id": "llm",
            "category": "model",
            "currentValue": "a",
            "options": [{"id": "a", "title": "Alpha"}, {"id": "b", "title": "Beta"}]
        }]))
        .expect("category model");
        assert_eq!(cfg.config_id, "llm");
        assert_eq!(cfg.options[0].id, "a");
        assert_eq!(cfg.options[0].name, "Alpha");
    }

    #[test]
    fn no_model_option_without_choices() {
        assert!(model(&json!([])).is_none());
        assert!(
            model(&json!([{
                "id": "model",
                "currentValue": "x",
                "options": []
            }]))
            .is_none()
        );
        assert!(model(&json!({"not": "array"})).is_none());
    }

    #[test]
    fn mode_option_reads_the_mode_category() {
        let cfg = mode(&json!([
            {
                "id": "model",
                "category": "model",
                "currentValue": "fast",
                "options": [{"value": "fast", "name": "Fast"}]
            },
            {
                "id": "mode",
                "name": "Session Mode",
                "category": "mode",
                "currentValue": "ask",
                "options": [
                    {"value": "ask", "name": "Ask"},
                    {"value": "code", "name": "Code"}
                ]
            }
        ]))
        .expect("mode option");
        assert_eq!(cfg.config_id, "mode");
        assert_eq!(cfg.current, "ask");
        assert_eq!(
            cfg.options
                .iter()
                .map(|o| o.name.as_str())
                .collect::<Vec<_>>(),
            ["Ask", "Code"]
        );
    }

    #[test]
    fn mode_option_needs_selectable_values() {
        // A boolean-style option is not a select the picker can render.
        assert!(
            mode(&json!([{
                "id": "mode",
                "category": "mode",
                "type": "boolean",
                "currentValue": true
            }]))
            .is_none()
        );
        assert!(mode(&json!([{"id": "model"}])).is_none());
    }

    #[test]
    fn parse_config_options_keeps_model_and_mode_apart() {
        let cfg = parse_config_options(&json!([
            {
                "id": "mode",
                "category": "mode",
                "currentValue": "ask",
                "options": [{"value": "ask", "name": "Ask"}]
            },
            {
                "id": "model",
                "category": "model",
                "currentValue": "fast",
                "options": [{"value": "fast", "name": "Fast"}]
            }
        ]));
        assert_eq!(cfg.model().expect("model").current, "fast");
        assert_eq!(cfg.mode().expect("mode").current, "ask");
    }

    #[test]
    fn model_option_flattens_groups_and_string_entries() {
        let cfg = model(&json!([{
            "id": "model",
            "name": "Model",
            "currentValue": "auto",
            "options": [
                "auto",
                {
                    "name": "Claude",
                    "options": [
                        {"value": "opus", "name": "Opus"},
                        {"value": "sonnet", "name": "Sonnet"}
                    ]
                }
            ]
        }]))
        .expect("model");
        assert_eq!(cfg.current, "auto");
        assert_eq!(
            cfg.options
                .iter()
                .map(|o| o.id.as_str())
                .collect::<Vec<_>>(),
            ["auto", "opus", "sonnet"]
        );
    }

    fn select(id: &str, category: Option<&str>, choices: &[&str]) -> Value {
        let mut opt = json!({
            "id": id,
            "name": id,
            "currentValue": choices[0],
            "options": choices.iter().map(|c| json!({"value": c, "name": c})).collect::<Vec<_>>(),
        });
        if let Some(category) = category {
            opt["category"] = json!(category);
        }
        opt
    }

    #[test]
    fn roles_follow_the_agents_order_and_ids_and_categories() {
        // Claude's list: model, effort, fast, ultracode, mode, and an agent
        // select no role claims.
        let list = json!([
            select("model", Some("model"), &["opus", "sonnet"]),
            select("effort", Some("thought_level"), &["low", "high"]),
            select("fast", Some("speed"), &["off", "on"]),
            select("ultracode", Some("model_config"), &["off", "on"]),
            select("mode", Some("mode"), &["default", "plan"]),
            select("agent", None, &["a", "b"]),
        ]);
        assert_eq!(
            roles(&list),
            [
                ("model".to_string(), Some(Role::Model)),
                ("effort".to_string(), Some(Role::Effort)),
                ("fast".to_string(), Some(Role::Speed)),
                ("ultracode".to_string(), Some(Role::Ultracode)),
                ("mode".to_string(), Some(Role::Mode)),
                ("agent".to_string(), None),
            ]
        );
    }

    #[test]
    fn effort_and_speed_match_by_category_when_the_id_differs() {
        // Codex names its effort option `reasoning_effort`.
        let list = json!([
            select("reasoning_effort", Some("thought_level"), &["low", "high"]),
            select("tempo", Some("speed"), &["off", "on"]),
        ]);
        assert_eq!(
            roles(&list),
            [
                ("reasoning_effort".to_string(), Some(Role::Effort)),
                ("tempo".to_string(), Some(Role::Speed)),
            ]
        );
    }

    #[test]
    fn roles_match_by_id_alone_when_the_option_has_no_category() {
        let list = json!([
            select("model", None, &["a"]),
            select("mode", None, &["ask"]),
            select("fast", None, &["off", "on"]),
            select("ultracode", None, &["off", "on"]),
        ]);
        assert_eq!(
            roles(&list),
            [
                ("model".to_string(), Some(Role::Model)),
                ("mode".to_string(), Some(Role::Mode)),
                ("fast".to_string(), Some(Role::Speed)),
                ("ultracode".to_string(), Some(Role::Ultracode)),
            ]
        );
        // `effort` has no id rule: only the category `thought_level` makes one.
        assert_eq!(
            roles(&json!([select("effort", None, &["low", "high"])])),
            [("effort".to_string(), None)]
        );
    }

    #[test]
    fn a_later_option_for_a_claimed_role_gets_none() {
        let list = json!([
            select("model", Some("model"), &["a"]),
            select("alt_model", Some("model"), &["b"]),
            select("mode", Some("mode"), &["ask"]),
            select("session_mode", Some("mode"), &["code"]),
        ]);
        assert_eq!(
            roles(&list),
            [
                ("model".to_string(), Some(Role::Model)),
                ("alt_model".to_string(), None),
                ("mode".to_string(), Some(Role::Mode)),
                ("session_mode".to_string(), None),
            ]
        );
        // The first one is what `model()` and `mode()` answer.
        let cfg = parse_config_options(&list);
        assert_eq!(cfg.model().unwrap().config_id, "model");
        assert_eq!(cfg.mode().unwrap().config_id, "mode");

        // The same holds for the roles that are not model and mode.
        let list = json!([
            select("effort", Some("thought_level"), &["low"]),
            select("effort_2", Some("thought_level"), &["high"]),
            select("fast", Some("speed"), &["off", "on"]),
            select("speed_2", Some("speed"), &["off", "on"]),
            select("ultracode", None, &["off", "on"]),
            select("ultracode_2", None, &["off", "on"]),
        ]);
        assert_eq!(
            roles(&list),
            [
                ("effort".to_string(), Some(Role::Effort)),
                ("effort_2".to_string(), None),
                ("fast".to_string(), Some(Role::Speed)),
                ("speed_2".to_string(), None),
                ("ultracode".to_string(), Some(Role::Ultracode)),
                // `ultracode_2` is not the id `ultracode`: no rule matches it at all.
                ("ultracode_2".to_string(), None),
            ]
        );
    }

    #[test]
    fn a_speed_or_ultracode_select_must_offer_exactly_off_and_on() {
        let list = json!([
            select("fast", Some("speed"), &["off", "on", "turbo"]),
            select("ultracode", None, &["low", "high"]),
        ]);
        assert_eq!(
            roles(&list),
            [("fast".to_string(), None), ("ultracode".to_string(), None)]
        );
        // The invalid one does not hold the role: a later valid one gets it.
        let list = json!([
            select("fast", None, &["off", "on", "turbo"]),
            select("speed", Some("speed"), &["on", "off"]),
        ]);
        assert_eq!(
            roles(&list),
            [
                ("fast".to_string(), None),
                ("speed".to_string(), Some(Role::Speed))
            ]
        );
    }

    #[test]
    fn boolean_entries_are_skipped_and_the_rest_keep_their_order() {
        let mut flag = select("ultracode", None, &["off", "on"]);
        flag["type"] = json!("boolean");
        flag["currentValue"] = json!(true);
        let list = json!([
            select("model", Some("model"), &["a"]),
            flag,
            select("mode", Some("mode"), &["ask"]),
        ]);
        assert_eq!(
            roles(&list),
            [
                ("model".to_string(), Some(Role::Model)),
                ("mode".to_string(), Some(Role::Mode)),
            ]
        );
    }

    #[test]
    fn an_option_without_a_role_is_listed_without_one() {
        // Claude's `agent` select: advertised, listed, claimed by no role.
        let cfg = parse_config_options(&json!([
            select("model", Some("model"), &["a"]),
            select("agent", None, &["x", "y"]),
        ]));
        let wire = serde_json::to_value(&cfg.0).unwrap();
        assert_eq!(wire.as_array().unwrap().len(), 2);
        assert_eq!(wire[1]["id"], "agent");
        assert!(wire[1].get("role").is_none(), "{wire}");
        assert!(wire[1].get("category").is_none(), "{wire}");
    }

    #[test]
    fn a_select_option_serialises_for_the_page() {
        let mut effort = select("effort", Some("thought_level"), &["low", "high"]);
        effort["description"] = json!("How hard it thinks");
        effort["currentValue"] = json!("high");
        let cfg = parse_config_options(&json!([effort]));
        assert_eq!(
            serde_json::to_value(&cfg.0).unwrap(),
            json!([{
                "id": "effort",
                "name": "effort",
                "description": "How hard it thinks",
                "category": "thought_level",
                "role": "effort",
                "current": "high",
                "options": [
                    {"id": "low", "name": "low"},
                    {"id": "high", "name": "high"}
                ]
            }])
        );
    }
}
