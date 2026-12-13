//! What the daemon's writes to GitHub share (Approve, F8; New request, F12):
//! the page-only check and the `gh` runner. Each write is one fixed argv, as
//! the signed-in `gh` user.

use crate::auth::Credential;
use axum::{
    Extension,
    http::{HeaderMap, StatusCode, header},
};
use std::time::Duration;

pub(super) type Refusal = (StatusCode, String);

pub(super) fn refuse(code: StatusCode, msg: &str) -> Refusal {
    (code, msg.to_owned())
}

/// F8.5 (and F12.4): a browser page asks; a bearer-only call (a script) or a
/// device (the phone) does not. This keeps other browser pages and the phone
/// out (the guard has checked the Origin is a known one); a local process that
/// holds the token can still send an Origin, as the threat model says.
/// every route that writes to GitHub on the owner's behalf runs first.
pub(super) fn page_only(
    credential: Option<&Extension<Credential>>,
    headers: &HeaderMap,
) -> Result<(), Refusal> {
    if matches!(credential, Some(Extension(Credential::Device(_)))) {
        return Err(refuse(StatusCode::FORBIDDEN, "not allowed from a device"));
    }
    if !headers.contains_key(header::ORIGIN) {
        return Err(refuse(
            StatusCode::FORBIDDEN,
            "a browser Origin is required",
        ));
    }
    Ok(())
}

/// How long a write may take before `gh` is stopped: the loop's own limit (F1.5).
pub(super) const GH_TIMEOUT: Duration = Duration::from_secs(30);

/// `gh` with a fixed argv (never a shell string), no prompts and no stdin: how
/// the daemon runs every `gh` call, its writes and its clones alike.
pub(crate) fn gh_command(args: &[String]) -> std::process::Command {
    let mut cmd = std::process::Command::new(crate::git::ops::gh_path());
    cmd.args(args)
        .env("GH_PROMPT_DISABLED", "1")
        .stdin(std::process::Stdio::null());
    cmd
}

/// Runs `gh` with a fixed argv (never a shell string) on the blocking pool,
/// stopped after [`GH_TIMEOUT`], and answers its stdout, or `gh`'s own stderr
/// as the error. Named for the writes it was made for; the page's reads
/// (Add repo's list and labels) run through it too.
pub(super) async fn gh_write(args: Vec<String>) -> Result<String, String> {
    gh_write_within(args, GH_TIMEOUT).await
}

/// As [`gh_write`], with `stdin` on `gh`'s standard input: a JSON body for
/// `gh api … --input -`, so it never goes through argv, a shell or a file (F3.4).
pub(super) async fn gh_write_with_input(
    args: Vec<String>,
    stdin: Vec<u8>,
) -> Result<String, String> {
    gh_run(args, Some(stdin), GH_TIMEOUT).await
}

async fn gh_run(
    args: Vec<String>,
    stdin: Option<Vec<u8>>,
    limit: Duration,
) -> Result<String, String> {
    let out = tokio::task::spawn_blocking(move || {
        super::wait::run_with_input(gh_command(&args), stdin, limit)
    })
    .await
    .map_err(|e| e.to_string())?
    .map_err(|e| format!("gh: {e}"))?;
    if out.status.success() {
        return Ok(String::from_utf8_lossy(&out.stdout).into_owned());
    }
    let msg = String::from_utf8_lossy(&out.stderr).trim().to_owned();
    Err(if msg.is_empty() {
        "gh failed".to_owned()
    } else {
        msg
    })
}

pub(crate) async fn gh_write_within(args: Vec<String>, limit: Duration) -> Result<String, String> {
    gh_run(args, None, limit).await
}

/// `gh`'s answer as JSON, or an error that says it was not.
pub(crate) fn json(text: &str) -> Result<serde_json::Value, String> {
    serde_json::from_str(text).map_err(|e| format!("gh answered something odd: {e}"))
}

/// `gh api --paginate --slurp` answers a list of pages; this is their items.
pub(crate) fn flatten(pages: serde_json::Value) -> Vec<serde_json::Value> {
    pages
        .as_array()
        .into_iter()
        .flatten()
        .flat_map(|p| p.as_array().cloned().unwrap_or_else(|| vec![p.clone()]))
        .collect()
}

#[cfg(test)]
pub(super) mod tests {
    use super::*;
    use crate::AppState;
    use crate::test_support::{GH_ENV, scratch};
    use axum::http::{Method, Request as HttpRequest};
    use std::os::unix::fs::PermissionsExt;
    use tower::ServiceExt;

    pub(in crate::factory) const OWN: &str = "http://127.0.0.1:7681";

    /// A `gh` that logs its argv, one call per line (and each argument whole, in
    /// `argv`), prints `stdout`, and fails when `fail` is set.
    pub(in crate::factory) struct FakeGh {
        _g: std::sync::MutexGuard<'static, ()>,
        log: std::path::PathBuf,
        argv: std::path::PathBuf,
        dir: std::path::PathBuf,
    }

    /// One scripted call's answer: what `gh` prints, on which stream, and its exit code.
    #[derive(Clone)]
    pub(in crate::factory) struct Answer {
        out: String,
        err: String,
        code: i32,
    }

    impl Answer {
        /// Prints `out` and succeeds.
        pub(in crate::factory) fn ok(out: &str) -> Self {
            Answer {
                out: out.to_owned(),
                err: String::new(),
                code: 0,
            }
        }
        /// Prints `err` on stderr (`gh: Not Found (HTTP 404)`, say) and fails.
        pub(in crate::factory) fn fail(err: &str) -> Self {
            Answer {
                out: String::new(),
                err: err.to_owned(),
                code: 1,
            }
        }
        /// A failed `gh api` call as `gh` makes it: GitHub's JSON error on stdout,
        /// `gh: <message> (HTTP <status>)` on stderr.
        pub(in crate::factory) fn api_fail(message: &str, status: u16) -> Self {
            Answer {
                out: format!(
                    r#"{{"message":"{message}","documentation_url":"https://docs.github.com/rest","status":"{status}"}}"#
                ),
                err: format!("gh: {message} (HTTP {status})"),
                code: 1,
            }
        }
    }

    /// The scripted `gh`: the `n`th call gets the `n`th answer's files.
    const SCRIPTED: &str = r#"#!/bin/sh
d="$(dirname "$0")"
n=$(( $(cat "$d/count" 2>/dev/null || echo 0) + 1 ))
echo $n > "$d/count"
echo "$@" >> "$d/calls"
for a in "$@"; do printf '%s\0' "$a" >> "$d/argv"; done
printf '\1\0' >> "$d/argv"
cat > "$d/stdin.$n"
if [ ! -f "$d/code.$n" ]; then echo "unscripted call $n" >&2; exit 97; fi
cat "$d/out.$n"
cat "$d/err.$n" >&2
exit $(cat "$d/code.$n")
"#;

    impl FakeGh {
        pub(in crate::factory) fn new(fail: bool) -> Self {
            Self::printing(fail, "")
        }
        pub(in crate::factory) fn printing(fail: bool, stdout: &str) -> Self {
            Self::with(fail, stdout, "")
        }
        /// As `printing`, running the shell line `before` first (a `sleep`, say). `before`
        /// may name the call log as `$LOG`.
        pub(in crate::factory) fn with(fail: bool, stdout: &str, before: &str) -> Self {
            let g = GH_ENV.lock().unwrap_or_else(|e| e.into_inner());
            let dir = scratch();
            let log = dir.join("calls");
            let argv = dir.join("argv");
            let out = dir.join("out");
            std::fs::write(&out, stdout).unwrap();
            let gh = dir.join("gh");
            let body = if fail {
                "echo 'HTTP 403: Resource not accessible' >&2\nexit 1\n"
            } else {
                "exit 0\n"
            };
            std::fs::write(
                &gh,
                format!(
                    "#!/bin/sh\nLOG='{log}'\n{before}\necho \"$@\" >> '{log}'\nfor a in \"$@\"; do printf '%s\\0' \"$a\" >> '{argv}'; done\nprintf '\\1\\0' >> '{argv}'\ncat '{out}'\n{body}",
                    log = log.display(),
                    argv = argv.display(),
                    out = out.display(),
                ),
            )
            .unwrap();
            std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
            // SAFETY: GH_ENV, held by `self`, serialises TABSH_GH.
            unsafe { std::env::set_var("TABSH_GH", &gh) };
            FakeGh {
                _g: g,
                log,
                argv,
                dir,
            }
        }
        /// A `gh` that gives the `n`th call the `n`th answer, records each call's
        /// argv and standard input, and fails any call past the script.
        pub(in crate::factory) fn scripted(answers: &[Answer]) -> Self {
            let g = GH_ENV.lock().unwrap_or_else(|e| e.into_inner());
            let dir = scratch();
            for (i, a) in answers.iter().enumerate() {
                let n = i + 1;
                std::fs::write(dir.join(format!("out.{n}")), &a.out).unwrap();
                std::fs::write(dir.join(format!("err.{n}")), &a.err).unwrap();
                std::fs::write(dir.join(format!("code.{n}")), a.code.to_string()).unwrap();
            }
            let gh = dir.join("gh");
            std::fs::write(&gh, SCRIPTED).unwrap();
            std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
            // SAFETY: GH_ENV, held by `self`, serialises TABSH_GH.
            unsafe { std::env::set_var("TABSH_GH", &gh) };
            FakeGh {
                _g: g,
                log: dir.join("calls"),
                argv: dir.join("argv"),
                dir,
            }
        }
        /// Each scripted call's standard input, in order.
        pub(in crate::factory) fn stdin(&self) -> Vec<String> {
            (1..=self.argv().len())
                .map(|n| {
                    std::fs::read_to_string(self.dir.join(format!("stdin.{n}"))).unwrap_or_default()
                })
                .collect()
        }
        pub(in crate::factory) fn calls(&self) -> Vec<String> {
            std::fs::read_to_string(&self.log)
                .unwrap_or_default()
                .lines()
                .map(str::to_owned)
                .collect()
        }
        /// Each call's arguments, each one whole (spaces, newlines and all).
        pub(in crate::factory) fn argv(&self) -> Vec<Vec<String>> {
            let raw = std::fs::read(&self.argv).unwrap_or_default();
            let mut calls = vec![];
            let mut call = vec![];
            let mut parts: Vec<&[u8]> = raw.split(|b| *b == 0).collect();
            parts.pop(); // what follows the last NUL: nothing
            for arg in parts {
                if arg == [1] {
                    calls.push(std::mem::take(&mut call));
                } else {
                    call.push(String::from_utf8_lossy(arg).into_owned());
                }
            }
            calls
        }
    }

    impl Drop for FakeGh {
        fn drop(&mut self) {
            // SAFETY: GH_ENV, still held, serialises TABSH_GH.
            unsafe { std::env::remove_var("TABSH_GH") };
        }
    }

    /// POSTs `body` to `uri` with `token` and, unless `origin` is None, an Origin.
    pub(in crate::factory) async fn post_to(
        st: &AppState,
        uri: &str,
        token: &str,
        origin: Option<&str>,
        body: serde_json::Value,
    ) -> (StatusCode, String) {
        let mut req = HttpRequest::builder()
            .method(Method::POST)
            .uri(uri)
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {token}"))
            .header("Content-Type", "application/json")
            .extension(crate::test_support::loopback_peer());
        if let Some(o) = origin {
            req = req.header("Origin", o);
        }
        let res = crate::state::router(st.clone())
            .oneshot(req.body(axum::body::Body::from(body.to_string())).unwrap())
            .await
            .unwrap();
        let code = res.status();
        let bytes = axum::body::to_bytes(res.into_body(), 1 << 20)
            .await
            .unwrap();
        (code, String::from_utf8_lossy(&bytes).into_owned())
    }

    // F3.4: a JSON body goes to `gh` on its standard input, never in its argv.
    #[tokio::test]
    async fn f3_4_a_write_s_json_body_goes_on_standard_input() {
        let gh = FakeGh::scripted(&[Answer::ok(r#"{"sha":"b1"}"#)]);
        let args: Vec<String> = [
            "api",
            "-X",
            "POST",
            "repos/acme/app/git/blobs",
            "--input",
            "-",
        ]
        .map(String::from)
        .to_vec();
        let json = r#"{"content":"eA==","encoding":"base64"}"#;
        let out = gh_write_with_input(args.clone(), json.as_bytes().to_vec())
            .await
            .unwrap();
        assert_eq!(out, r#"{"sha":"b1"}"#);
        assert_eq!(gh.argv(), [args]);
        assert_eq!(gh.stdin(), [json]);
    }

    // F3.4: a `gh` that never reads its standard input is still stopped at the limit.
    #[tokio::test]
    async fn f3_4_a_gh_that_never_reads_its_stdin_is_still_stopped_at_the_limit() {
        let _gh = FakeGh::with(false, "", "sleep 5");
        let started = std::time::Instant::now();
        let err = gh_run(
            vec!["api".into()],
            Some(vec![b'x'; 1 << 20]),
            Duration::from_millis(300),
        )
        .await
        .unwrap_err();
        assert!(err.contains("timed out"), "{err}");
        assert!(started.elapsed() < Duration::from_secs(4));
    }

    // F12.2 (and F8.4): a `gh` that hangs is stopped, and its write fails with a message.
    #[tokio::test]
    async fn a_hung_gh_is_stopped_after_the_limit() {
        let _gh = FakeGh::with(false, "", "sleep 5");
        let started = std::time::Instant::now();
        let err = gh_write_within(vec!["issue".into()], Duration::from_millis(300))
            .await
            .unwrap_err();
        assert!(err.contains("timed out"), "{err}");
        assert!(started.elapsed() < Duration::from_secs(4));
    }
}
