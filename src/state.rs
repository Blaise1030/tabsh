//! The daemon's shared state, and the router that puts every route behind the guard.

use crate::{board, chat, files, git, perf, remote, sessions, settings, upload, web};
use axum::{Router, middleware};
use rusqlite::Connection;
use sessions::Session;
use std::{
    collections::{HashMap, HashSet},
    sync::{Arc, Mutex},
};

/// The database is the source of truth for which sessions exist; `live`
/// holds the ones with a running shell. Lock order: `starting` (one
/// session's turn), then `live`, then `db`, then a session's `output`
/// (as `flush` takes them). `factory` comes before `db`: the repo cap counts
/// both (`factory::repos`).
#[derive(Clone)]
pub(crate) struct AppState {
    pub(crate) db: Arc<Mutex<Connection>>,
    pub(crate) live: Arc<Mutex<HashMap<String, Arc<Session>>>>,
    /// Sessions whose shell is being started, restarted or closed.
    pub(crate) starting: Arc<sessions::pty::Starting>,
    /// Sessions whose close/archive is waiting out the shell exit so it can
    /// run worktree cleanup itself: the reader must not delete the row.
    pub(crate) defer_delete: Arc<Mutex<HashSet<String>>>,
    pub(crate) db_path: Arc<str>,
    pub(crate) started: std::time::Instant,
    /// Secret the hosted UI must present.
    pub(crate) token: Arc<str>,
    pub(crate) origins: Arc<[String]>,
    /// The hosted UI, pointed at this daemon, without the token.
    pub(crate) app_url: Option<Arc<str>>,
    /// This daemon's own address, given to shells as `TABSH_URL`.
    pub(crate) self_url: Arc<str>,
    /// Card status changes, for `/api/board/events`.
    pub(crate) events: tokio::sync::broadcast::Sender<crate::board::BoardEvent>,
    /// Live ACP chats for UI-mode cards, one per card at most.
    pub(crate) chats: crate::chat::ChatManager,
    /// Sharing with other devices: the flag and the device tokens.
    pub(crate) remote: Arc<remote::Remote>,
    /// The port this daemon was asked to listen on.
    pub(crate) port: u16,
    /// The `HOST` this daemon listens on, when it isn't a loopback address:
    /// it already listens beyond this machine, so sharing is not switched here.
    pub(crate) host: Option<Arc<str>>,
    /// Per-card last merge-cleanup check time. Process restart clears it so
    /// the startup check retries worktrees kept earlier (F4.3).
    pub(crate) merge_cleanup_at: Arc<Mutex<HashMap<String, std::time::Instant>>>,
    /// Each repo's latest factory snapshot (by `owner/name`), for the Factory view (`factory::snapshot`).
    pub(crate) factory:
        Arc<Mutex<std::collections::BTreeMap<String, crate::factory::snapshot::Snapshot>>>,
    /// The added repos' clones and loops (`factory::supervisor`).
    pub(crate) repos: Arc<crate::factory::supervisor::Supervisor>,
}

/// Builds the app router with all routes and the guard middleware applied.
pub(crate) fn router(state: AppState) -> Router {
    Router::new()
        .merge(web::routes())
        .merge(perf::routes())
        .merge(sessions::routes())
        .merge(chat::routes())
        .merge(board::routes())
        .merge(files::routes())
        .merge(settings::routes())
        .merge(upload::routes())
        .merge(git::routes())
        .merge(remote::routes())
        .merge(crate::factory::snapshot::routes())
        .layer(middleware::from_fn_with_state(
            state.clone(),
            web::guard::guard,
        ))
        .with_state(state)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::{loopback_peer, test_state};
    use axum::http::{Method, StatusCode};

    #[tokio::test]
    async fn every_route_is_guarded() {
        use tower::ServiceExt;

        let state = test_state();

        // The first asset name from APP_ASSETS for the public asset test.
        let first_asset = web::assets::first_asset_name().expect("APP_ASSETS is empty");

        // Routes that require a token: each returns 401 with Origin but no token.
        let guarded_routes: &[(Method, &str)] = &[
            (Method::GET, "/"),
            (Method::GET, "/open"),
            (Method::GET, "/app"),
            (Method::GET, "/app/"),
            (Method::GET, "/app/factory"),
            (Method::GET, "/app/factory/"),
            (Method::GET, "/sounds/mx-blue/press_key1.mp3"),
            (Method::GET, "/api/sessions"),
            (Method::POST, "/api/sessions"),
            (Method::PUT, "/api/sessions/order"),
            (Method::PATCH, "/api/sessions/x"),
            (Method::DELETE, "/api/sessions/x"),
            (Method::PATCH, "/api/sessions/x/status"),
            (Method::PATCH, "/api/sessions/x/prompt"),
            (Method::GET, "/api/sessions/x/chat"),
            (Method::GET, "/api/sessions/x/chat/stream"),
            (Method::GET, "/api/sessions/x/chat/output?at=e-0:1"),
            (Method::POST, "/api/sessions/x/chat/message"),
            (Method::POST, "/api/sessions/x/chat/stop"),
            (Method::POST, "/api/sessions/x/chat/approve"),
            (Method::GET, "/api/sessions/x/chat/models"),
            (Method::POST, "/api/sessions/x/chat/model"),
            (Method::GET, "/api/sessions/x/chat/modes"),
            (Method::POST, "/api/sessions/x/chat/mode"),
            (Method::GET, "/api/sessions/x/chat/config"),
            (Method::POST, "/api/sessions/x/chat/config"),
            (Method::GET, "/api/sessions/x/chat/approvals"),
            (Method::POST, "/api/sessions/x/chat/approvals"),
            (Method::POST, "/api/sessions/x/chat/start"),
            (Method::PATCH, "/api/board/agents/x/status"),
            (Method::GET, "/api/board/events"),
            (Method::GET, "/api/settings"),
            (Method::PUT, "/api/settings"),
            (Method::GET, "/api/about"),
            (Method::GET, "/api/performance"),
            (Method::POST, "/api/uploads?name=a"),
            (Method::GET, "/api/files?session=x&path=a"),
            (Method::HEAD, "/api/files?session=x&path=a"),
            (Method::PUT, "/api/files"),
            (Method::GET, "/api/files/folders?path=/a"),
            (Method::GET, "/api/files/raw?path=/a"),
            (Method::GET, "/api/files/root?session=x"),
            (Method::GET, "/api/files/tree?session=x"),
            (Method::GET, "/api/files/watch?session=x"),
            (Method::GET, "/ws?id=x"),
            (Method::GET, "/api/git/repo?path=/a"),
            (Method::POST, "/api/sessions/x/pr"),
            (Method::POST, "/api/sessions/x/prs"),
            (Method::PUT, "/api/sessions/x/tags"),
            (Method::PATCH, "/api/sessions/x/tags"),
            (Method::DELETE, "/api/sessions/x/prs?url=a"),
            (Method::POST, "/api/sessions/x/prs/merge?url=a"),
            (Method::GET, "/api/sessions/x/changes"),
            (Method::GET, "/api/factory"),
            (Method::PUT, "/api/factory/snapshot"),
            (Method::POST, "/api/factory/approve"),
            (Method::POST, "/api/factory/request"),
            (Method::POST, "/api/factory/github-repos"),
            (Method::POST, "/api/factory/github-repos/labels"),
            (Method::POST, "/api/factory/repos"),
            (Method::DELETE, "/api/factory/repos?repo=a/b"),
            (Method::GET, "/api/remote"),
            (Method::PUT, "/api/remote"),
            (Method::POST, "/api/remote/devices"),
            (Method::DELETE, "/api/remote/devices/x"),
            (Method::GET, "/nope"),
        ];

        // All guarded routes with Origin but no token → 401
        for (method, path) in guarded_routes {
            let req = axum::http::Request::builder()
                .method(method.clone())
                .uri(*path)
                .header("Host", "127.0.0.1:7681")
                .header("Origin", "https://tabsh.cc")
                .extension(loopback_peer())
                .body(axum::body::Body::empty())
                .unwrap();
            let app = router(state.clone());
            let res = app.oneshot(req).await.unwrap();
            assert_eq!(
                res.status(),
                StatusCode::UNAUTHORIZED,
                "expected 401 for {} {}",
                method,
                path
            );
        }

        // Public assets pass without a token
        let req = axum::http::Request::builder()
            .method(Method::GET)
            .uri(format!("/_astro/{}", first_asset))
            .header("Host", "127.0.0.1:7681")
            .header("Origin", "https://tabsh.cc")
            .extension(loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let app = router(state.clone());
        let res = app.oneshot(req).await.unwrap();
        assert_eq!(
            res.status(),
            StatusCode::OK,
            "GET /_astro/{} with Origin should be 200",
            first_asset
        );

        // Every privileged route requires a token when no Origin header,
        // as a direct call (pairing via the page routes aside).
        for (method, path) in guarded_routes {
            let req = axum::http::Request::builder()
                .method(method.clone())
                .uri(*path)
                .header("Host", "127.0.0.1:7681")
                .extension(loopback_peer())
                .body(axum::body::Body::empty())
                .unwrap();
            let app = router(state.clone());
            let res = app.oneshot(req).await.unwrap();
            // The page paths are the only exceptions, and only as GET/HEAD.
            let page = (method == Method::GET || method == Method::HEAD)
                && matches!(
                    *path,
                    "/" | "/open" | "/app" | "/app/" | "/app/factory" | "/app/factory/"
                )
                || path.starts_with("/sounds/");
            if page {
                assert_ne!(
                    res.status(),
                    StatusCode::UNAUTHORIZED,
                    "{} {} without Origin should reach the page",
                    method,
                    path
                );
            } else {
                assert_eq!(
                    res.status(),
                    StatusCode::UNAUTHORIZED,
                    "expected 401 for {} {} without Origin or token",
                    method,
                    path
                );
            }
        }

        // File API requires token when no Origin header
        for path in &[
            "/api/files?session=x&path=a",
            "/api/files/raw?path=/a",
            "/api/files/tree?session=x",
            "/api/files/watch?session=x",
        ] {
            let req = axum::http::Request::builder()
                .method(Method::GET)
                .uri(*path)
                .header("Host", "127.0.0.1:7681")
                .extension(loopback_peer())
                .body(axum::body::Body::empty())
                .unwrap();
            let app = router(state.clone());
            let res = app.oneshot(req).await.unwrap();
            assert_eq!(
                res.status(),
                StatusCode::UNAUTHORIZED,
                "GET {} without Origin should be 401",
                path
            );
        }

        // Foreign origins are rejected
        let req = axum::http::Request::builder()
            .method(Method::GET)
            .uri("/api/sessions")
            .header("Host", "127.0.0.1:7681")
            .header("Origin", "https://evil.example")
            .extension(loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let app = router(state.clone());
        let res = app.oneshot(req).await.unwrap();
        assert_eq!(
            res.status(),
            StatusCode::FORBIDDEN,
            "GET /api/sessions with foreign Origin should be 403"
        );

        // Non-address hostnames are rejected (DNS rebinding protection)
        let req = axum::http::Request::builder()
            .method(Method::GET)
            .uri("/api/sessions")
            .header("Host", "evil.example")
            .header("Origin", "https://tabsh.cc")
            .extension(loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let app = router(state.clone());
        let res = app.oneshot(req).await.unwrap();
        assert_eq!(
            res.status(),
            StatusCode::FORBIDDEN,
            "GET /api/sessions with non-address Host should be 403"
        );

        // Unrouted paths with valid auth return 404
        let req = axum::http::Request::builder()
            .method(Method::GET)
            .uri("/nope")
            .header("Host", "127.0.0.1:7681")
            .header("Origin", "https://tabsh.cc")
            .header("Authorization", "Bearer t0k3n")
            .extension(loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let app = router(state);
        let res = app.oneshot(req).await.unwrap();
        assert_eq!(
            res.status(),
            StatusCode::NOT_FOUND,
            "GET /nope with valid auth should be 404"
        );
    }
}
