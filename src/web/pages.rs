//! Pages and browser integration for the daemon web interface.

use axum::{
    extract::State,
    http::header,
    response::{IntoResponse, Redirect, Response},
};

use crate::AppState;

// The app page and the Factory page, `APP_HTML` and `FACTORY_HTML`: built from
// web/ (`npm run build` there copies them to src/app.html and src/factory.html),
// or a placeholder page when they weren't built (see build.rs). The daemon
// serves its own copy at /app/ for browsers that won't let the hosted one reach
// it: WebKit blocks https pages from calling http://127.0.0.1.
include!(concat!(env!("OUT_DIR"), "/app_pages.rs"));
/// The page's daemon address as built for the hosted site, emptied when this
/// daemon serves it so the page talks to its own origin.
const HOSTED_DAEMON_META: &str = r#"<meta name="tabsh-daemon" content="http://127.0.0.1:7681">"#;
static APP_PAGE: std::sync::LazyLock<String> = std::sync::LazyLock::new(|| own_origin(APP_HTML));
/// The Factory page (F14), built beside the board's. It shares the board page's
/// bundle in `src/app-assets/`, and is served the same way.
static FACTORY_PAGE: std::sync::LazyLock<String> =
    std::sync::LazyLock::new(|| own_origin(FACTORY_HTML));

/// A page as built for the hosted site, made to talk to this daemon's own origin.
fn own_origin(html: &str) -> String {
    html.replacen(
        HOSTED_DAEMON_META,
        r#"<meta name="tabsh-daemon" content="">"#,
        1,
    )
}
/// The hosted site's policy for /app/ (web/public/_headers), for our copy.
const APP_CSP: &str = "default-src 'none'; script-src 'self' https://cdn.jsdelivr.net/npm/@xterm/; \
style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net/npm/@xterm/ https://fonts.googleapis.com; font-src https://fonts.gstatic.com; \
img-src 'self' data: blob:; frame-src blob:; connect-src 'self' ws://tabsh.localhost:* ws://localhost:* ws://127.0.0.1:*; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/// Opens the app in the default browser, unless there's no one at this
/// machine's screen to see it (an SSH session, a Linux box without a
/// display) or TABSH_NO_BROWSER is set, e.g. when run as a service. Safari
/// can't use the hosted page, which sends it on to our copy.
pub(crate) fn open_browser(url: &str) {
    let env = |name| std::env::var_os(name).is_some_and(|v| !v.is_empty());
    let headless = if cfg!(target_os = "macos") {
        false
    } else {
        !env("DISPLAY") && !env("WAYLAND_DISPLAY")
    };
    if env("TABSH_NO_BROWSER") || env("SSH_CONNECTION") || headless {
        return;
    }
    let opener = if cfg!(target_os = "macos") {
        "open"
    } else {
        "xdg-open"
    };
    let mut cmd = std::process::Command::new(opener);
    cmd.arg(url)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());
    // Reap it in the background; the link above is the fallback if it fails.
    std::thread::spawn(move || {
        if let Err(e) = cmd.status() {
            eprintln!("tabsh: could not open a browser ({opener}): {e}");
        }
    });
}

/// The UI lives on the hosted site, so visiting the daemon sends you there.
/// The redirect never carries the token, whoever asks: any page or process
/// that can reach loopback could otherwise read it from the Location. The
/// daemon's own startup output and browser launch carry the pairing link;
/// anyone else pastes it into the pair form.
///
/// Threat model: pairing is the user copying the link the daemon printed.
/// The guard's token requirement stops browsers, DNS-rebinding pages and
/// remote or unauthenticated direct API calls; a process running as this
/// user can still read the token file, and is not sandboxed.
pub(crate) async fn open_app(State(st): State<AppState>) -> Response {
    match &st.app_url {
        Some(app_url) => Redirect::temporary(app_url).into_response(),
        None => axum::http::StatusCode::NOT_FOUND.into_response(),
    }
}

/// Like `open_app`, but to our own copy of the page, still without a token.
/// The hosted page links straight to `/app/`; `/open` stays for old links.
pub(crate) async fn open_local_app() -> Redirect {
    Redirect::temporary("/app/")
}

pub(crate) async fn local_app() -> Response {
    page(APP_PAGE.as_str())
}

/// The Factory page at /app/factory/: the board page's headers and token flow (F14.1).
pub(crate) async fn local_factory() -> Response {
    page(FACTORY_PAGE.as_str())
}

/// One of the app's pages, with the hosted site's policy for /app/ and no referrer:
/// the URL carries the place, and the token's fragment on another device.
fn page(html: &'static str) -> Response {
    (
        [
            (header::CONTENT_TYPE, "text/html; charset=utf-8"),
            (header::CONTENT_SECURITY_POLICY, APP_CSP),
            (header::X_CONTENT_TYPE_OPTIONS, "nosniff"),
            (header::REFERRER_POLICY, "no-referrer"),
            (header::CACHE_CONTROL, "no-cache"),
            (
                header::HeaderName::from_static("cross-origin-opener-policy"),
                "same-origin",
            ),
        ],
        html,
    )
        .into_response()
}

pub(crate) async fn about(
    State(st): State<AppState>,
) -> Result<axum::Json<serde_json::Value>, axum::http::StatusCode> {
    let (running, total) = crate::sessions::counts(&st).map_err(crate::error::internal_error)?;
    Ok(axum::Json(serde_json::json!({
        "version": env!("CARGO_PKG_VERSION"),
        "shell": crate::sessions::pty::user_shell(),
        "state_path": &*st.db_path,
        "uptime_secs": st.started.elapsed().as_secs(),
        "sessions_running": running,
        "sessions_total": total,
    })))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Both pages the daemon serves, built from web/ and embedded: each test of a page's
    /// markup holds for the board's and the Factory's (F14.1).
    const PAGES: [(&str, &str); 2] = [("board", APP_HTML), ("factory", FACTORY_HTML)];

    /// The editor (CodeMirror, marked) loads on the first Cmd-click, and the
    /// explorer's tree library when the sidebar first opens, not with the
    /// page: nothing the entry script imports statically may contain them.
    /// Nor the chat, the palette, New card, the tour, the card menu, the Pull
    /// request tab's diff view or the Factory's New request, each loaded on
    /// first use (#271).
    /// A string only each lazy surface's own code holds, and the surface.
    const LAZY: [(&str, &str); 7] = [
        ("message-scroller", "the chat"),
        ("palette-input", "the palette"),
        ("new-card-folders", "New card"),
        ("data-welcome-next", "the tour"),
        ("drawer-move", "the card menu"),
        // The library's own element name: it can't be imported without holding this.
        ("diffs-container", "the Pull request tab's diff view"),
        ("factory-request-form", "the Factory's New request"),
    ];

    #[test]
    #[cfg_attr(
        tabsh_placeholder_app,
        ignore = "needs the built web app: cd web && npm run build"
    )]
    fn entry_script_does_not_bundle_the_editor() {
        let assets = crate::web::assets::app_assets();
        let asset = |name: &str| {
            assets
                .iter()
                .find(|(n, _)| *n == name)
                .map(|(_, bytes)| String::from_utf8_lossy(bytes).into_owned())
                .unwrap_or_else(|| panic!("missing asset {name}"))
        };
        let mut seen: Vec<String> = PAGES
            .iter()
            .map(|(page, html)| {
                html.split(r#"<script type="module" src="/_astro/"#)
                    .nth(1)
                    .and_then(|rest| rest.split('"').next())
                    .unwrap_or_else(|| panic!("the {page} page loads one module script"))
                    .to_owned()
            })
            .collect();
        // F14.1: the Factory page shares the board page's bundle: one entry script for both.
        assert_eq!(seen[0], seen[1], "the pages load different entry scripts");
        seen.dedup();
        let mut i = 0;
        while i < seen.len() {
            let js = asset(&seen[i]);
            for marker in ["from\"./", "from \"./", "import\"./", "import \"./"] {
                for rest in js.split(marker).skip(1) {
                    let name = rest.split('"').next().unwrap().to_owned();
                    if !seen.contains(&name) {
                        seen.push(name);
                    }
                }
            }
            i += 1;
        }
        for name in &seen {
            assert!(
                !name.starts_with("marked"),
                "{name} is loaded with the page"
            );
            assert!(
                !asset(name).contains("cm-gutter"),
                "{name} bundles CodeMirror"
            );
            assert!(
                !asset(name).contains("file-tree-container"),
                "{name} bundles the file tree"
            );
            for (marker, what) in LAZY {
                assert!(!asset(name).contains(marker), "{name} bundles {what}");
            }
        }
        for (marker, what) in LAZY {
            assert!(
                assets.iter().any(|(n, b)| n.ends_with(".js")
                    && String::from_utf8_lossy(b).contains(marker)),
                "no chunk holds {what}"
            );
        }
        // The marker is real: the editor's own chunks do contain it.
        assert!(
            assets
                .iter()
                .any(|(_, b)| String::from_utf8_lossy(b).contains("cm-gutter"))
        );
        assert!(assets.iter().any(|(n, b)| n.ends_with(".js")
            && String::from_utf8_lossy(b).contains("file-tree-container")));
    }

    /// The bundled demo replaces fetch before it starts the app. A static
    /// import runs first, so the opening /api/about leaves the page and
    /// connect-src refuses demo.tabsh.invalid.
    #[test]
    #[cfg_attr(
        tabsh_placeholder_app,
        ignore = "needs the built web app: cd web && npm run build"
    )]
    fn demo_bundle_patches_fetch_before_the_app() {
        let js = crate::web::assets::app_assets()
            .iter()
            .find_map(|(_, bytes)| {
                let text = String::from_utf8_lossy(bytes);
                text.contains("http://demo.tabsh.invalid")
                    .then(|| text.into_owned())
            })
            .expect("demo bundle");
        let fetch_at = js.find("window.fetch=").expect("fetch replacement");
        let start = js.find("import(").expect("dynamic import of the app");
        assert!(fetch_at < start, "the app starts before fetch is replaced");
        assert!(
            !js.contains("import\"./main") && !js.contains("import \"./main"),
            "the app is a static import"
        );
    }

    /// The CSP allows no inline script, so the page must have none.
    #[test]
    fn app_page_has_no_inline_code() {
        for (page, html) in PAGES {
            for tag in html.split("<script").skip(1) {
                let open = tag.split('>').next().unwrap();
                assert!(
                    open.contains("src="),
                    "{page}: inline script: <script{open}>"
                );
            }
            for attr in [
                " onclick=",
                " onload=",
                " onerror=",
                " onsubmit=",
                " oninput=",
                " onkeydown=",
            ] {
                assert!(!html.contains(attr), "{page}: inline handler {attr}");
            }
        }
    }

    /// The CDN is in the policy for xterm alone: every asset the app and the
    /// demo pages load from it is xterm's, and only scripts and styles may
    /// come from it.
    #[test]
    #[cfg_attr(
        tabsh_placeholder_app,
        ignore = "needs the built web app: cd web && npm run build"
    )]
    fn the_cdn_serves_xterm_only() {
        const CDN: &str = "https://cdn.jsdelivr.net/";
        let demo = include_str!("../../web/src/pages/demo/index.astro");
        let app_source = include_str!("../../web/src/components/AppPage.astro");
        for (page, html) in [
            ("app", APP_HTML),
            ("factory", FACTORY_HTML),
            ("app source", app_source),
            ("demo", demo),
        ] {
            assert!(!html.contains("basecoat"), "{page} still loads Basecoat");
            let urls: Vec<&str> = html
                .split(CDN)
                .skip(1)
                .map(|rest| rest.split('"').next().unwrap())
                .collect();
            assert!(!urls.is_empty(), "{page}: xterm comes from the CDN");
            for url in urls {
                assert!(
                    url.starts_with("npm/@xterm/") && !url.contains(".."),
                    "{page} loads {CDN}{url}"
                );
            }
            // Each CDN tag is pinned by its hash.
            for tag in html.split('<').filter(|t| t.contains(CDN)) {
                assert!(
                    tag.contains(r#"integrity="sha384-"#) && tag.contains("crossorigin="),
                    "{page}: no SRI on <{tag}"
                );
            }
        }
        let hosted = include_str!("../../web/public/_headers");
        let policies = hosted
            .lines()
            .filter_map(|l| l.trim().strip_prefix("Content-Security-Policy: "))
            .chain([APP_CSP]);
        for csp in policies {
            let mut hosts: Vec<&str> = Vec::new();
            for d in csp.split(';').map(str::trim) {
                let name = d.split(' ').next().unwrap();
                let allowed = ["script-src", "style-src"].contains(&name);
                assert!(
                    allowed || !d.contains("cdn.jsdelivr.net"),
                    "{name} allows the CDN"
                );
                if allowed {
                    assert!(d.contains(" https://cdn.jsdelivr.net/npm/@xterm/"), "{d}");
                }
                hosts.extend(d.split(' ').filter(|s| s.starts_with("https://")));
            }
            hosts.sort_unstable();
            hosts.dedup();
            // xterm's path on the CDN, Google Fonts for Geist: nothing else.
            assert_eq!(
                hosts,
                [
                    "https://cdn.jsdelivr.net/npm/@xterm/",
                    "https://fonts.googleapis.com",
                    "https://fonts.gstatic.com"
                ],
                "{csp}"
            );
        }
    }

    /// Our copy of the page gets the same policy as the hosted one, apart
    /// from where it may connect.
    #[test]
    fn csp_has_no_inline_scripts_and_matches_the_hosted_policy() {
        let hosted = include_str!("../../web/public/_headers");
        let directive = |csp: &str, name: &str| {
            csp.split(';')
                .map(str::trim)
                .find(|d| d.starts_with(name))
                .map(str::to_owned)
        };
        let hosted_csp = hosted
            .lines()
            .find_map(|l| l.trim().strip_prefix("Content-Security-Policy: "))
            .unwrap();
        let names = |csp: &str| -> Vec<String> {
            let mut v: Vec<String> = csp
                .split(';')
                .filter_map(|d| d.split_whitespace().next())
                .filter(|n| *n != "connect-src")
                .map(str::to_owned)
                .collect();
            v.sort();
            v
        };
        assert_eq!(names(APP_CSP), names(hosted_csp), "the same directives");
        for name in names(APP_CSP) {
            let name = name.as_str();
            assert_eq!(
                directive(APP_CSP, name),
                directive(hosted_csp, name),
                "{name}"
            );
        }
        assert!(
            !directive(APP_CSP, "script-src")
                .unwrap()
                .contains("'unsafe-inline'")
        );
        assert!(directive(APP_CSP, "style-src").unwrap().contains("'self'"));
    }

    #[test]
    #[cfg_attr(
        tabsh_placeholder_app,
        ignore = "needs the built web app: cd web && npm run build"
    )]
    fn local_app_points_at_its_own_origin() {
        for (page, html) in PAGES {
            assert_eq!(html.matches(HOSTED_DAEMON_META).count(), 1, "{page}");
        }
        assert!(!APP_PAGE.contains(HOSTED_DAEMON_META));
        assert!(!FACTORY_PAGE.contains(HOSTED_DAEMON_META));
        assert!(FACTORY_PAGE.contains(r#"<meta name="tabsh-daemon" content="">"#));
    }

    /// The app's URL carries the place (tab, file path), so no request from
    /// the page may send it on.
    #[tokio::test]
    async fn local_app_sends_no_referrer() {
        let res = local_app().await;
        assert_eq!(res.headers()[header::REFERRER_POLICY], "no-referrer");
    }

    /// F14.1: the Factory page is served as the board page is: the same policy, no referrer,
    /// its own window, never cached stale, and its own markup.
    #[tokio::test]
    async fn the_factory_page_has_the_board_pages_headers() {
        let board = local_app().await;
        let factory = local_factory().await;
        assert_eq!(factory.status(), axum::http::StatusCode::OK);
        for name in [
            header::CONTENT_TYPE,
            header::CONTENT_SECURITY_POLICY,
            header::X_CONTENT_TYPE_OPTIONS,
            header::REFERRER_POLICY,
            header::CACHE_CONTROL,
            header::HeaderName::from_static("cross-origin-opener-policy"),
        ] {
            assert_eq!(
                factory.headers().get(&name),
                board.headers().get(&name),
                "{name}"
            );
        }
        assert_eq!(factory.headers()[header::CONTENT_SECURITY_POLICY], APP_CSP);
        assert_eq!(factory.headers()[header::REFERRER_POLICY], "no-referrer");
        assert_eq!(
            factory.headers()["cross-origin-opener-policy"],
            "same-origin"
        );
        let body = axum::body::to_bytes(factory.into_body(), usize::MAX)
            .await
            .unwrap();
        assert_eq!(std::str::from_utf8(&body).unwrap(), FACTORY_PAGE.as_str());
    }

    /// F14.1: each page says which it is, so the one bundle shows the board or the Factory.
    #[test]
    #[cfg_attr(
        tabsh_placeholder_app,
        ignore = "needs the built web app: cd web && npm run build"
    )]
    fn each_page_names_itself() {
        assert!(APP_HTML.contains(r#"<meta name="tabsh-page" content="board">"#));
        assert!(FACTORY_HTML.contains(r#"<meta name="tabsh-page" content="factory">"#));
        assert!(FACTORY_HTML.contains("<title>Factory · tabsh</title>"));
    }

    /// The body is one mount point: the markup comes from script.
    #[test]
    #[cfg_attr(
        tabsh_placeholder_app,
        ignore = "needs the built web app: cd web && npm run build"
    )]
    fn app_body_is_one_mount_point() {
        for (page, html) in PAGES {
            let body = html.split("<body").nth(1).expect("the page has a body");
            assert!(body.contains(r#"id="app""#), "{page}: no mount point");
            assert!(
                !body.contains(r#"id="tabs""#),
                "{page}: the body still has markup"
            );
        }
    }

    #[test]
    #[cfg_attr(
        tabsh_placeholder_app,
        ignore = "needs the built web app: cd web && npm run build"
    )]
    fn app_page_scripts_are_embedded() {
        use crate::web::assets;
        // Every /_astro/ file either page references must be servable by the daemon.
        for (page, html) in PAGES {
            for src in html.split("/_astro/").skip(1) {
                let name = src.split(['"', '\'', ')']).next().unwrap();
                assert!(assets::has_app_asset(name), "{page}: missing {name}");
            }
        }
        assert!(assets::has_js_asset());
    }

    // F1.1-F1.3: the redirect never carries the token, whoever asks.
    #[tokio::test]
    async fn the_hosted_redirect_carries_no_token() {
        let mut st = crate::test_support::test_state();
        st.app_url = Some("https://tabsh.cc/app/".into());
        let res = open_app(State(st)).await;
        let to = res.headers()[header::LOCATION].to_str().unwrap();
        assert_eq!(to, "https://tabsh.cc/app/");
        assert!(!to.contains("token"));
    }

    #[tokio::test]
    async fn the_local_redirect_carries_no_token() {
        let res = open_local_app().await.into_response();
        let to = res.headers()[header::LOCATION].to_str().unwrap();
        assert_eq!(to, "/app/");
        assert!(!to.contains("token"));
    }
}
