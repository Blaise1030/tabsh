//! `/api/board/events`: every card status change, pushed to open pages so
//! tab glyphs and the board update without a reload.

use crate::{
    AppState,
    auth::Credential,
    board::BoardEvent,
    remote::{admit, closed_for, policy_close},
};
use axum::{
    Extension,
    extract::{
        ConnectInfo, State,
        ws::{Message, WebSocketUpgrade},
    },
    http::StatusCode,
    response::{IntoResponse, Response},
};
use std::net::SocketAddr;
use tokio::sync::broadcast::error::RecvError;

/// The scope of the card an event is about: `"factory"` for a factory card,
/// else `"manual"` (also for a card that is gone). A page ignores events of
/// the scope it is not showing.
fn scope_of(db: &rusqlite::Connection, ev: &BoardEvent) -> &'static str {
    let id = match ev {
        BoardEvent::Status(e) => &e.id,
        BoardEvent::Activity(e) => &e.session,
        BoardEvent::Pr { pr } => &pr.session,
        BoardEvent::Tags { tags } => &tags.session,
        BoardEvent::Created { created } => {
            return if created.factory_repo.is_some() {
                "factory"
            } else {
                "manual"
            };
        }
    };
    let factory = db
        .query_row(
            "SELECT factory_repo IS NOT NULL FROM sessions WHERE id = ?1",
            [id],
            |r| r.get::<_, bool>(0),
        )
        .unwrap_or(false);
    if factory { "factory" } else { "manual" }
}

/// The event as sent: its own fields and a `scope`.
fn tagged(db: &rusqlite::Connection, ev: &BoardEvent) -> serde_json::Value {
    let mut v = serde_json::to_value(ev).unwrap_or_default();
    if let Some(o) = v.as_object_mut() {
        o.insert("scope".into(), scope_of(db, ev).into());
    }
    v
}

pub(super) async fn events(
    ws: WebSocketUpgrade,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    credential: Option<Extension<Credential>>,
    State(st): State<AppState>,
) -> Response {
    let Some((mut closed, holder)) = admit(&st, peer, credential) else {
        return StatusCode::FORBIDDEN.into_response();
    };
    let mut rx = st.events.subscribe();
    ws.on_upgrade(move |mut socket| async move {
        loop {
            tokio::select! {
                () = closed_for(&mut closed, &holder) => {
                    let _ = socket.send(policy_close()).await;
                    break;
                }
                ev = rx.recv() => {
                    let text = match ev {
                        Ok(ev) => {
                            let v = tagged(&st.db.lock().unwrap(), &ev);
                            serde_json::to_string(&v).unwrap_or_default()
                        }
                        // Missed some: every page re-reads its whole list.
                        Err(RecvError::Lagged(_)) => {
                            r#"{"resync":true,"scope":"all"}"#.to_owned()
                        }
                        Err(RecvError::Closed) => break,
                    };
                    if socket.send(Message::Text(text.into())).await.is_err() {
                        break;
                    }
                }
                msg = socket.recv() => if !matches!(msg, Some(Ok(_))) { break },
            }
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        board::{ActivityEvent, PrEvent, StatusEvent},
        sessions::{
            Activity,
            store::{NewCard, insert_card},
        },
        test_support::test_state,
    };

    fn status(id: &str) -> BoardEvent {
        BoardEvent::Status(StatusEvent {
            id: id.into(),
            status: "completed".into(),
            status_at: 1,
            note: None,
            source: "hook",
            cleanup_note: None,
        })
    }

    // F10.5: every event carries a scope, by the card it is about.
    #[test]
    fn every_event_carries_the_scope_of_its_card() {
        let st = test_state();
        let db = st.db.lock().unwrap();
        let mine = insert_card(&db, &NewCard::default()).unwrap();
        let theirs = insert_card(
            &db,
            &NewCard {
                factory_repo: Some("acme/app"),
                ..Default::default()
            },
        )
        .unwrap();
        let scope = |ev: &BoardEvent| tagged(&db, ev)["scope"].clone();
        assert_eq!(scope(&status(&mine.id)), "manual");
        assert_eq!(scope(&status(&theirs.id)), "factory");
        assert_eq!(scope(&status("gone")), "manual");
        let activity = |id: &str| {
            BoardEvent::Activity(ActivityEvent {
                session: id.into(),
                activity: Activity::Output,
                age_ms: 0,
                title: None,
            })
        };
        assert_eq!(scope(&activity(&theirs.id)), "factory");
        assert_eq!(scope(&activity(&mine.id)), "manual");
        let pr = |id: &str| BoardEvent::Pr {
            pr: PrEvent::of(id, Vec::new()),
        };
        assert_eq!(scope(&pr(&theirs.id)), "factory");
        let created = |card: &crate::sessions::SessionInfo| BoardEvent::Created {
            created: Box::new(card.clone()),
        };
        assert_eq!(scope(&created(&theirs)), "factory");
        assert_eq!(scope(&created(&mine)), "manual");
        // The event keeps its own fields beside the scope.
        assert_eq!(tagged(&db, &status(&mine.id))["status"], "completed");
        assert_eq!(tagged(&db, &created(&mine))["created"]["id"], mine.id);
    }
}
