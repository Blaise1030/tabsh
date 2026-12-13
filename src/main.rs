mod auth;
mod board;
mod chat;
mod cli;
mod error;
mod factory;
mod files;
mod git;
mod perf;
mod remote;
mod sessions;
mod settings;
mod state;
#[cfg(test)]
mod test_support;
mod upload;
mod web;

use std::{
    net::SocketAddr,
    sync::{Arc, Mutex, atomic::Ordering},
};

use sessions::{FLUSH_INTERVAL, SHUTTING_DOWN, flush, open_db};
use state::{AppState, router};

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if let Some(code) = cli::run(&args) {
        std::process::exit(code);
    }
    daemon();
}

#[tokio::main]
async fn daemon() {
    let port = std::env::args()
        .nth(1)
        .or_else(|| std::env::var("PORT").ok())
        .unwrap_or_else(|| "7681".into());
    let host = std::env::var("HOST").unwrap_or_else(|_| "127.0.0.1".into());
    match bind_policy(
        &host,
        std::env::var("TABSH_ALLOW_INSECURE_BIND").is_ok_and(|v| v == "1"),
    ) {
        Ok(Some(warning)) => eprintln!("tabsh: WARNING: {warning}"),
        Ok(None) => {}
        Err(e) => {
            eprintln!("tabsh: {e}");
            std::process::exit(2);
        }
    }
    let addr = format!("{host}:{port}");

    let db_path = std::env::var("TABSH_DB").unwrap_or_else(|_| {
        let home = std::env::var("HOME").unwrap_or_else(|_| ".".into());
        // The project was called webterm; carry its state (sessions, token,
        // uploads) over so existing tabs and paired browsers keep working.
        let (old, new) = (format!("{home}/.webterm"), format!("{home}/.tabsh"));
        if !std::path::Path::new(&new).exists() && std::path::Path::new(&old).is_dir() {
            match std::fs::rename(&old, &new) {
                Ok(()) => println!("tabsh: moved {old} to {new}"),
                Err(e) => eprintln!("tabsh: could not move {old} to {new}: {e}"),
            }
        }
        format!("{new}/state.db")
    });
    let db = open_db(&db_path).unwrap_or_else(|e| panic!("failed to open {db_path}: {e}"));
    let token_path = std::path::Path::new(&db_path).with_file_name("token");
    let token = auth::load_or_create_token(&token_path)
        .unwrap_or_else(|e| panic!("failed to read {}: {e}", token_path.display()));
    let origins: Vec<String> = match std::env::var("TABSH_ORIGINS") {
        Ok(list) => list
            .split(',')
            .map(|o| o.trim().trim_end_matches('/').to_owned())
            .filter(|o| !o.is_empty())
            .collect(),
        Err(_) => web::guard::HOSTED_ORIGINS
            .iter()
            .map(|o| o.to_string())
            .collect(),
    };
    let app_url = origins.first().map(|origin| {
        let daemon = if host == "127.0.0.1" && port == "7681" {
            String::new()
        } else {
            format!("?daemon=http://{addr}")
        };
        format!("{origin}/app/{daemon}").into()
    });
    let self_url = self_url(&host, &port);
    let remote = remote::load(&db).unwrap_or_else(|e| panic!("failed to read {db_path}: {e}"));
    let repos = factory::supervisor::Supervisor::for_daemon(&db_path, &self_url);
    let port_number: u16 = port
        .parse()
        .unwrap_or_else(|e| panic!("invalid port {port}: {e}"));
    let state = AppState {
        db: Arc::new(Mutex::new(db)),
        live: Default::default(),
        starting: Default::default(),
        defer_delete: Default::default(),
        db_path: db_path.as_str().into(),
        started: std::time::Instant::now(),
        token: token.into(),
        origins: origins.into(),
        app_url,
        self_url: self_url.into(),
        events: tokio::sync::broadcast::channel(256).0,
        chats: chat::ChatManager::from_db_path(&db_path),
        remote: Arc::new(remote),
        port: port_number,
        host: fixed_host(&host),
        merge_cleanup_at: Default::default(),
        factory: Default::default(),
        repos: Arc::new(repos),
    };
    state
        .chats
        .bind_board(state.db.clone(), state.events.clone());
    state.chats.bind_url(&state.self_url);

    let flusher = state.clone();
    std::thread::spawn(move || {
        loop {
            std::thread::sleep(FLUSH_INTERVAL);
            flush(&flusher);
        }
    });

    // Merge cleanup at startup: throttle map is empty after restart, so kept
    // worktrees are retried (F4.3).
    let merge_check = state.clone();
    std::thread::spawn(move || git::check_merged_cleanups(&merge_check));

    let app = router(state.clone());

    let listener = tokio::net::TcpListener::bind(&addr)
        .await
        .unwrap_or_else(|e| panic!("failed to bind {addr}: {e}"));
    println!("tabsh listening on http://{addr} (state: {db_path})");
    // New request's image staging folders a crash left behind (request images F3.4): only
    // once this daemon holds its port, so a second one never clears a running one's.
    if let Ok(dir) = factory::images::staging_parent(&db_path) {
        factory::images::clear_staging(&dir);
    }
    // Each added repo's factory starts once this daemon answers, since its preflight asks (F2.2).
    let added = factory::repos::added(&state.db.lock().unwrap());
    state.repos.start_all(&added);
    // With a fixed `HOST` the second listener's bind could never succeed.
    if state.host.is_none() && remote::is_enabled(&state) {
        remote::listen::keep_trying(state.clone());
    }
    let urls = startup_urls(state.app_url.as_deref(), &host, &port, &state.token);
    for line in &urls.lines {
        println!("{line}");
    }
    let open_url = urls.open_url;
    web::pages::open_browser(&open_url);

    tokio::select! {
        res = axum::serve(listener, app.into_make_service_with_connect_info::<SocketAddr>()) => res.unwrap(),
        _ = shutdown_signal() => {
            SHUTTING_DOWN.store(true, Ordering::SeqCst);
            // A clone's time limit is a thread here: stop it rather than leave it unlimited.
            state.repos.stop_clones();
            flush(&state);
            // `exit` runs no destructors: record chats' pending deltas.
            state.chats.flush_all();
            println!("tabsh: state saved, exiting");
            std::process::exit(0);
        }
    }
}

async fn shutdown_signal() {
    let mut term = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        .expect("install SIGTERM handler");
    tokio::select! {
        _ = tokio::signal::ctrl_c() => {}
        _ = term.recv() => {}
    }
}

/// Whether binding `host` is allowed, and the warning to print when it
/// exposes the daemon beyond this machine. Binding every interface
/// (`0.0.0.0`/`::`) over plain HTTP is refused unless
/// `TABSH_ALLOW_INSECURE_BIND=1`: a leaked token then means remote shell
/// access. A specific non-loopback address stays allowed (that is the
/// documented fixed-`HOST` mode) but warns, preferring Tailscale sharing.
fn bind_policy(host: &str, allow_insecure: bool) -> Result<Option<String>, String> {
    if host.eq_ignore_ascii_case("localhost") {
        return Ok(None);
    }
    let Ok(ip) = host.parse::<std::net::IpAddr>() else {
        return Ok(Some(format!(
            "HOST={host} is not loopback; tabsh serves plain HTTP and a leaked token \
             means shell access — prefer Tailscale sharing"
        )));
    };
    if ip.is_loopback() {
        return Ok(None);
    }
    if ip.is_unspecified() && !allow_insecure {
        return Err(format!(
            "refusing to bind {host} (every interface) over plain HTTP; \
             set TABSH_ALLOW_INSECURE_BIND=1 to allow it, or bind 127.0.0.1 \
             and use Tailscale sharing instead"
        ));
    }
    Ok(Some(format!(
        "listening on {host} beyond this machine over plain HTTP; a leaked token \
         means shell access — prefer Tailscale sharing"
    )))
}

/// `host` when it isn't a loopback address: a name other than `localhost`, or
/// an address on another interface (or every one, `0.0.0.0`).
fn fixed_host(host: &str) -> Option<Arc<str>> {
    if host.eq_ignore_ascii_case("localhost") {
        return None;
    }
    match host.parse::<std::net::IpAddr>() {
        Ok(ip) if ip.is_loopback() => None,
        _ => Some(host.into()),
    }
}

/// What startup opens and prints: the URL for the browser, and the lines that
/// show the pairing links. The only place the token goes into a link.
struct StartupUrls {
    open_url: String,
    lines: Vec<String>,
}

fn startup_urls(app_url: Option<&str>, host: &str, port: &str, token: &str) -> StartupUrls {
    let local_host = match host.parse::<std::net::IpAddr>() {
        Ok(ip) if ip.is_loopback() || ip.is_unspecified() => web::guard::LOCAL_NAME.into(),
        _ => host.to_owned(),
    };
    let local_url = format!("http://{local_host}:{port}/app/#token={token}");
    match app_url {
        Some(app_url) => {
            let url = format!("{app_url}#token={token}");
            StartupUrls {
                lines: vec![
                    format!("open the app: {url}"),
                    format!("  or, in Safari: {local_url}"),
                ],
                open_url: url,
            }
        }
        None => StartupUrls {
            lines: vec![format!("open the app: {local_url}")],
            open_url: local_url,
        },
    }
}

/// Where shells (and `tabsh status`) reach the daemon: loopback when it
/// listens on every interface, and IPv6 literals in brackets.
fn self_url(host: &str, port: &str) -> String {
    let host = match host {
        "0.0.0.0" | "::" => "127.0.0.1",
        h => h,
    };
    if host.contains(':') && !host.starts_with('[') {
        format!("http://[{host}]:{port}")
    } else {
        format!("http://{host}:{port}")
    }
}

#[cfg(test)]
mod self_url_tests {
    use super::self_url;

    #[test]
    fn shells_reach_the_daemon_on_loopback() {
        assert_eq!(self_url("127.0.0.1", "7681"), "http://127.0.0.1:7681");
        assert_eq!(self_url("0.0.0.0", "7681"), "http://127.0.0.1:7681");
        assert_eq!(self_url("::", "7681"), "http://127.0.0.1:7681");
        assert_eq!(self_url("::1", "7681"), "http://[::1]:7681");
        assert_eq!(self_url("example.test", "1"), "http://example.test:1");
    }
}

#[cfg(test)]
mod bind_policy_tests {
    use super::bind_policy;

    #[test]
    fn loopback_binds_silently() {
        for host in ["127.0.0.1", "::1", "localhost", "LocalHost"] {
            assert_eq!(bind_policy(host, false), Ok(None), "{host}");
        }
    }

    #[test]
    fn every_interface_needs_the_explicit_opt_in() {
        for host in ["0.0.0.0", "::"] {
            assert!(bind_policy(host, false).is_err(), "{host}");
            assert!(bind_policy(host, true).unwrap().is_some(), "{host}");
        }
    }

    // F4.1, F4.2: the advice is Tailscale sharing, never a tunnel.
    #[test]
    fn the_advice_is_tailscale_sharing_not_a_tunnel() {
        let mut messages = vec![
            bind_policy("192.168.1.2", false).unwrap().unwrap(),
            bind_policy("example.test", false).unwrap().unwrap(),
            bind_policy("0.0.0.0", true).unwrap().unwrap(),
        ];
        for m in &messages {
            assert!(m.contains("prefer Tailscale sharing"), "{m}");
        }
        messages.push(bind_policy("0.0.0.0", false).unwrap_err());
        for m in &messages {
            assert!(m.contains("Tailscale sharing"), "{m}");
            assert!(!m.to_lowercase().contains("tunnel"), "{m}");
        }
    }

    #[test]
    fn a_specific_remote_address_warns_but_binds() {
        assert!(bind_policy("192.168.1.2", false).unwrap().is_some());
        assert!(bind_policy("example.test", false).unwrap().is_some());
    }
}

#[cfg(test)]
mod fixed_host_tests {
    use super::fixed_host;

    #[test]
    fn only_a_non_loopback_host_is_fixed() {
        assert_eq!(fixed_host("127.0.0.1"), None);
        assert_eq!(fixed_host("::1"), None);
        assert_eq!(fixed_host("localhost"), None);
        assert_eq!(fixed_host("LocalHost"), None);
        assert_eq!(fixed_host("192.168.1.2").as_deref(), Some("192.168.1.2"));
        assert_eq!(fixed_host("0.0.0.0").as_deref(), Some("0.0.0.0"));
        assert_eq!(fixed_host("example.test").as_deref(), Some("example.test"));
    }
}

#[cfg(test)]
mod startup_urls_tests {
    use super::startup_urls;

    // F2.1: the browser opens the hosted page, paired.
    #[test]
    fn the_browser_opens_the_hosted_page_with_the_token() {
        let u = startup_urls(Some("https://tabsh.cc/app/"), "127.0.0.1", "7681", "t0k3n");
        assert_eq!(u.open_url, "https://tabsh.cc/app/#token=t0k3n");
    }

    #[test]
    fn without_a_hosted_page_the_browser_opens_the_daemons_own() {
        let u = startup_urls(None, "127.0.0.1", "7681", "t0k3n");
        assert_eq!(u.open_url, "http://tabsh.localhost:7681/app/#token=t0k3n");
        let u = startup_urls(None, "192.168.1.2", "7681", "t0k3n");
        assert_eq!(u.open_url, "http://192.168.1.2:7681/app/#token=t0k3n");
    }

    // F2.2: the printed output still carries the pairing links.
    #[test]
    fn the_printed_lines_show_both_pairing_links() {
        let u = startup_urls(Some("https://tabsh.cc/app/"), "127.0.0.1", "7681", "t0k3n");
        assert_eq!(
            u.lines,
            [
                "open the app: https://tabsh.cc/app/#token=t0k3n",
                "  or, in Safari: http://tabsh.localhost:7681/app/#token=t0k3n",
            ]
        );
        let u = startup_urls(None, "127.0.0.1", "7681", "t0k3n");
        assert_eq!(
            u.lines,
            ["open the app: http://tabsh.localhost:7681/app/#token=t0k3n"]
        );
    }
}

// F4.3: the invariants no longer say the page routes hand out the token.
#[cfg(test)]
mod architecture_doc_tests {
    #[test]
    fn the_invariants_do_not_describe_a_token_handoff() {
        let doc = include_str!("../docs/architecture.md").replace('\n', " ");
        let doc = doc.split_whitespace().collect::<Vec<_>>().join(" ");
        assert!(
            !doc.contains("hand the token to loopback"),
            "handoff still described"
        );
        assert!(doc.contains("redirect without the token"));
        assert!(doc.contains("Prefer Tailscale sharing."));
    }
}
