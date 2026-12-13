//! Embeds the site's typing sound samples (web/public/sounds), the PWA files
//! (web/public/app) and the built app (src/app.html, src/factory.html and their
//! bundle, src/app-assets) so the daemon can serve its own copy of the app,
//! like the hosted site does.
//!
//! The built app is not in git: `npm run build` in web/ writes it, and the
//! release workflow does that before compiling. Without it (a clean checkout,
//! `cargo install --git`), a placeholder page that says how to build it is
//! embedded instead, and the `tabsh_placeholder_app` cfg is set so the tests
//! that read the real bundle are ignored. TABSH_REQUIRE_WEB_APP=1 makes a
//! missing app an error instead (the release build sets it).

use std::{
    fmt::Write,
    path::{Path, PathBuf},
};

fn main() {
    let manifest = Path::new(env!("CARGO_MANIFEST_DIR"));
    let out = PathBuf::from(std::env::var("OUT_DIR").unwrap());
    embed(&manifest.join("web/public/sounds"), "SOUNDS", "sounds.rs");
    embed(
        &manifest.join("web/public/app"),
        "PWA_ASSETS",
        "pwa_assets.rs",
    );

    println!("cargo::rustc-check-cfg=cfg(tabsh_placeholder_app)");
    println!("cargo::rerun-if-env-changed=TABSH_REQUIRE_WEB_APP");
    let app = manifest.join("src/app.html");
    let factory = manifest.join("src/factory.html");
    let assets = manifest.join("src/app-assets");
    let (app, factory) = if app.is_file() && factory.is_file() && assets.is_dir() {
        println!("cargo::rerun-if-changed={}", app.display());
        println!("cargo::rerun-if-changed={}", factory.display());
        embed(&assets, "APP_ASSETS", "app_assets.rs");
        (app, factory)
    } else {
        if std::env::var_os("TABSH_REQUIRE_WEB_APP").is_some_and(|v| !v.is_empty()) {
            panic!(
                "TABSH_REQUIRE_WEB_APP is set but the web app is not built \
                 (src/app.html, src/factory.html, src/app-assets/): run `cd web && npm ci && npm run build`"
            );
        }
        println!(
            "cargo::warning=web app not built: embedding a placeholder page. Run `cd web && npm ci && npm run build` for the real one."
        );
        println!("cargo::rustc-cfg=tabsh_placeholder_app");
        // Rerun once `npm run build` writes the app into src/.
        println!("cargo::rerun-if-changed={}", manifest.join("src").display());
        // Nothing under OUT_DIR is watched: it is rewritten on each run, so a
        // watch would rerun this script, and rebuild the crate, every time.
        let page = out.join("placeholder.html");
        std::fs::write(&page, PLACEHOLDER_HTML).unwrap();
        std::fs::write(
            out.join("app_assets.rs"),
            format!(
                "static APP_ASSETS: &[(&str, &[u8])] = &[(\"placeholder.css\", {PLACEHOLDER_CSS:?}.as_bytes())];\n"
            ),
        )
        .unwrap();
        (page.clone(), page)
    };
    std::fs::write(
        out.join("app_pages.rs"),
        format!(
            "const APP_HTML: &str = include_str!({:?});\nconst FACTORY_HTML: &str = include_str!({:?});\n",
            app.to_str().unwrap(),
            factory.to_str().unwrap()
        ),
    )
    .unwrap();
}

/// What /app/ and /app/factory/ serve when the app was not built. It follows
/// the page's CSP: no script, its style from /_astro/.
const PLACEHOLDER_HTML: &str = r#"<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>tabsh: web app not built</title>
<link rel="stylesheet" href="/_astro/placeholder.css">
</head>
<body>
<main>
<h1>This tabsh was built without its web app</h1>
<p>The daemon is running, but it has no copy of the app to serve here. Either:</p>
<ul>
<li>open the hosted app at <a href="https://tabsh.cc/app/">tabsh.cc/app</a> (not in Safari, which blocks it from reaching this daemon);</li>
<li>install a release: <code>brew install blaise1030/tap/tabsh</code> or <code>curl -fsSL https://tabsh.cc/install.sh | sh</code>;</li>
<li>or build the app, then the daemon, from the repo: <code>cd web &amp;&amp; npm ci &amp;&amp; npm run build &amp;&amp; cd .. &amp;&amp; cargo build</code>.</li>
</ul>
</main>
</body>
</html>
"#;

const PLACEHOLDER_CSS: &str = "body{font:16px/1.5 system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem}code{font-size:.9em}\n";

fn embed(root: &Path, name: &str, out_file: &str) {
    println!("cargo::rerun-if-changed={}", root.display());

    let mut files = Vec::new();
    collect(root, &mut files);
    files.sort();

    let mut out = format!("static {name}: &[(&str, &[u8])] = &[\n");
    for path in &files {
        let rel = path.strip_prefix(root).unwrap().to_str().unwrap();
        writeln!(
            out,
            "    ({rel:?}, include_bytes!({:?})),",
            path.to_str().unwrap()
        )
        .unwrap();
    }
    out.push_str("];\n");
    let dest = Path::new(&std::env::var("OUT_DIR").unwrap()).join(out_file);
    std::fs::write(dest, out).unwrap();
}

fn collect(dir: &Path, files: &mut Vec<PathBuf>) {
    for entry in std::fs::read_dir(dir).unwrap_or_else(|e| panic!("{}: {e}", dir.display())) {
        let path = entry.unwrap().path();
        println!("cargo::rerun-if-changed={}", path.display());
        if path.is_dir() {
            collect(&path, files);
        } else {
            files.push(path);
        }
    }
}
