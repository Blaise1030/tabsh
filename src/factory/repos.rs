//! Added repos (autostart F1, F4.1): the repos a developer adds on the Factory
//! page, which the daemon clones and runs a loop for (`supervisor.rs`). The
//! routes list the account's repos and a repo's missing labels, and add one.
//! Each is `page_only`, checks `repo` with `valid_repo` before it reaches `gh`
//! or a path, and runs `gh` with a fixed argv.

use super::gh::{Refusal, flatten, gh_write, json, page_only, refuse};
use super::{rules, valid_repo};
use crate::AppState;
use crate::auth::Credential;
use axum::{
    Extension, Json, Router,
    extract::{Query, State},
    http::{HeaderMap, StatusCode},
    routing::post,
};
use serde::{Deserialize, Serialize};

pub(crate) fn routes() -> Router<AppState> {
    Router::new()
        // POST, though they only read: a same-origin GET carries no Origin, and
        // these are `page_only` as every route that runs `gh` for the page is.
        .route("/api/factory/github-repos", post(github_repos))
        .route("/api/factory/github-repos/labels", post(github_labels))
        .route("/api/factory/repos", post(add).delete(remove))
}

/// F3.1: removes an added repo: stops its loop or its clone (deleting only the
/// clone's `.cloning` folder), forgets it, and drops its snapshot. Nothing else
/// on disk or on GitHub changes (F3.3): no `gh` runs.
async fn remove(
    State(st): State<AppState>,
    credential: Option<Extension<Credential>>,
    headers: HeaderMap,
    Query(q): Query<RepoQuery>,
) -> Result<StatusCode, Refusal> {
    // F3.2: refused as an add is (F1.9), and 404 for a repo that isn't added.
    page_only(credential.as_ref(), &headers)?;
    checked(&q.repo)?;
    let claim = st.repos.claim(&q.repo).ok_or_else(|| {
        refuse(
            StatusCode::CONFLICT,
            &format!("{} is being added or removed", q.repo),
        )
    })?;
    // The name as it was added: names compare ignoring case, as GitHub's do.
    let Some(repo) = added(&st.db.lock().unwrap())
        .into_iter()
        .find(|r| r.eq_ignore_ascii_case(&q.repo))
    else {
        return Err(refuse(
            StatusCode::NOT_FOUND,
            &format!("{} is not added", q.repo),
        ));
    };
    // On a thread of its own, holding the claim, so it finishes even if the caller goes.
    let st = st.clone();
    tokio::task::spawn_blocking(move || {
        let _claim = claim;
        // Stopped first, so its loop can't send a snapshot after it is dropped. It may wait out the grace.
        st.repos.stop(&repo);
        // `factory` before `db`, as `save` takes them.
        let mut snapshots = st.factory.lock().unwrap();
        st.db
            .lock()
            .unwrap()
            .execute("DELETE FROM factory_repos WHERE repo = ?1", [&repo])
            .map_err(|e| refuse(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()))?;
        // A hand-run loop for the same repo puts it back on its next poll.
        snapshots.retain(|k, _| !k.eq_ignore_ascii_case(&repo));
        Ok(())
    })
    .await
    .map_err(|e| refuse(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()))??;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Serialize)]
struct Listed {
    repos: Vec<GithubRepo>,
    /// The account has more than [`MAX_LISTED`]: the list stops there.
    cut: bool,
}

/// F1.1: the repos the signed-in account can push to: one `gh api` call per
/// page of 100, each under its own time limit, up to [`MAX_LISTED`]; one more
/// page says whether the list was cut.
async fn github_repos(
    credential: Option<Extension<Credential>>,
    headers: HeaderMap,
) -> Result<Json<Listed>, Refusal> {
    page_only(credential.as_ref(), &headers)?;
    let mut pages = vec![];
    let mut more = false;
    for page in 1..=PAGES + 1 {
        let out = gh_write(page_args(page))
            .await
            .map_err(|msg| (StatusCode::BAD_GATEWAY, msg))?;
        let got = json(&out).map_err(|msg| (StatusCode::BAD_GATEWAY, msg))?;
        let len = got.as_array().map_or(0, Vec::len);
        if page > PAGES {
            more = len > 0;
            break;
        }
        pages.push(got);
        if len < PER_PAGE {
            break;
        }
    }
    let (repos, cut) = pushable(serde_json::Value::Array(pages));
    Ok(Json(Listed {
        repos,
        cut: cut || more,
    }))
}

/// Repos per page of `user/repos`, GitHub's most.
const PER_PAGE: usize = 100;
/// The pages that hold [`MAX_LISTED`] repos.
const PAGES: usize = MAX_LISTED / PER_PAGE;

/// `gh api user/repos?…&page=<page>`: one page of the account's repos.
fn page_args(page: usize) -> Vec<String> {
    vec![
        "api".to_owned(),
        format!(
            "user/repos?affiliation=owner,collaborator,organization_member&per_page={PER_PAGE}&page={page}"
        ),
    ]
}

#[derive(Deserialize)]
struct RepoQuery {
    repo: String,
}

#[derive(Serialize)]
struct Missing {
    missing: Vec<String>,
}

/// F1.3: the factory labels `repo` lacks.
async fn github_labels(
    credential: Option<Extension<Credential>>,
    headers: HeaderMap,
    Json(q): Json<RepoQuery>,
) -> Result<Json<Missing>, Refusal> {
    page_only(credential.as_ref(), &headers)?;
    checked(&q.repo)?;
    let missing = missing_of(&q.repo).await?;
    Ok(Json(Missing { missing }))
}

/// F1.9: `repo` is `owner/name`, with no part that starts with `-`.
fn checked(repo: &str) -> Result<(), Refusal> {
    if valid_repo(repo) {
        Ok(())
    } else {
        Err(refuse(StatusCode::BAD_REQUEST, "repo must be owner/name"))
    }
}

/// The labels `repo` lacks, from one fixed-argv `gh label list` (F1.3).
async fn missing_of(repo: &str) -> Result<Vec<String>, Refusal> {
    let out = gh_write(
        [
            "label", "list", "-R", repo, "--json", "name", "--limit", "1000",
        ]
        .map(str::to_owned)
        .to_vec(),
    )
    .await
    .map_err(|msg| (StatusCode::BAD_GATEWAY, msg))?;
    missing_labels(&out).map_err(|msg| (StatusCode::BAD_GATEWAY, msg))
}

#[derive(Deserialize)]
struct Add {
    repo: String,
    /// Create the missing labels first (slice 3); until then missing labels are refused.
    #[serde(default)]
    create_labels: bool,
}

/// F1.5: adds a repo: checks it (F1.9), its labels (F1.3), saves it, and starts its clone.
async fn add(
    State(st): State<AppState>,
    credential: Option<Extension<Credential>>,
    headers: HeaderMap,
    Json(req): Json<Add>,
) -> Result<StatusCode, Refusal> {
    // F1.9: everything is checked before `gh` runs.
    page_only(credential.as_ref(), &headers)?;
    checked(&req.repo)?;
    let _claim = st.repos.claim(&req.repo).ok_or_else(|| {
        refuse(
            StatusCode::CONFLICT,
            &format!("{} is already being added", req.repo),
        )
    })?;
    room_for(&st, &req.repo)?;
    // F1.7: a clone of the repo already at its path is reused; anything else there is refused.
    let (sup, repo) = (st.repos.clone(), req.repo.clone());
    let reuse = tokio::task::spawn_blocking(move || sup.existing(&repo))
        .await
        .map_err(|e| refuse(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()))?
        .map_err(|why| refuse(StatusCode::CONFLICT, &why))?;
    let missing = missing_of(&req.repo).await?;
    // Until slice 3 creates them, missing labels are refused (F1.6), whatever `create_labels` says.
    let _ = req.create_labels;
    if !missing.is_empty() {
        return Err(refuse(
            StatusCode::CONFLICT,
            &format!("missing labels: {}", missing.join(", ")),
        ));
    }
    save(&st, &req.repo)?;
    match reuse {
        Some(clone) => st.repos.begin_reuse(&req.repo, &clone),
        None => st.repos.begin_clone(&req.repo),
    }
    Ok(StatusCode::ACCEPTED)
}

/// The added repos, by name.
pub(crate) fn added(db: &rusqlite::Connection) -> Vec<String> {
    let Ok(mut stmt) = db.prepare("SELECT repo FROM factory_repos ORDER BY repo") else {
        return vec![];
    };
    stmt.query_map([], |r| r.get(0))
        .map(|rows| rows.flatten().collect())
        .unwrap_or_default()
}

/// F1.9: `repo` is not added already (unless its clone failed), and fits under the cap,
/// which counts the added repos and the repos with a snapshot together.
fn room_for(st: &AppState, repo: &str) -> Result<(), Refusal> {
    let snapshots = st.factory.lock().unwrap();
    let added = added(&st.db.lock().unwrap());
    check_room(st, &added, &snapshots, repo)
}

fn check_room(
    st: &AppState,
    added: &[String],
    snapshots: &std::collections::BTreeMap<String, super::snapshot::Snapshot>,
    repo: &str,
) -> Result<(), Refusal> {
    // GitHub's names ignore case, as macOS's folders do: `Acme/App` is `acme/app`.
    let same = added.iter().find(|r| r.eq_ignore_ascii_case(repo));
    let is_added = same.is_some();
    if same.is_some_and(|r| {
        r != repo
            || !matches!(
                st.repos.state(repo),
                Some(super::supervisor::RepoState::CloneFailed(_))
            )
    }) {
        return Err(refuse(
            StatusCode::CONFLICT,
            &format!("{repo} is already added"),
        ));
    }
    if !is_added
        && !snapshots.contains_key(repo)
        && watched(added, snapshots) >= super::snapshot::MAX_REPOS
    {
        return Err(refuse(
            StatusCode::CONFLICT,
            "the factory watches at most 10 repos",
        ));
    }
    Ok(())
}

/// How many repos the factory watches: the added ones and the ones with a snapshot, together.
pub(crate) fn watched(
    added: &[String],
    snapshots: &std::collections::BTreeMap<String, super::snapshot::Snapshot>,
) -> usize {
    added
        .iter()
        .filter(|r| !snapshots.contains_key(r.as_str()))
        .count()
        + snapshots.len()
}

/// Saves `repo`, checking the cap again under the locks: another repo may have
/// been added, or sent a snapshot, while `gh` read the labels.
fn save(st: &AppState, repo: &str) -> Result<(), Refusal> {
    let snapshots = st.factory.lock().unwrap();
    let db = st.db.lock().unwrap();
    check_room(st, &added(&db), &snapshots, repo)?;
    db.execute(
        "INSERT OR IGNORE INTO factory_repos (repo, added_at) VALUES (?1, unixepoch())",
        [repo],
    )
    .map_err(|e| refuse(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()))?;
    Ok(())
}

/// `repos` in `GET /api/factory` (F4.1): one entry per added repo, by name.
pub(crate) fn listed(st: &AppState) -> Vec<serde_json::Value> {
    let added = added(&st.db.lock().unwrap());
    added
        .into_iter()
        .map(|repo| {
            // Not started by this daemon (slice 2 starts loops when the daemon starts).
            let state = st.repos.state(&repo).unwrap_or_else(|| {
                super::supervisor::RepoState::Stopped(
                    "not started since the daemon started".to_owned(),
                )
            });
            let mut e = serde_json::json!({
                "repo": repo,
                "path": st.repos.path_of(&repo).display().to_string(),
                "state": state.name(),
            });
            if let Some(r) = state.reason() {
                e["reason"] = r.into();
            }
            e
        })
        .collect()
}

/// The most repos the dialog lists (F1.1).
pub(crate) const MAX_LISTED: usize = 1000;

/// One repo the account can push to, as the dialog lists it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub(crate) struct GithubRepo {
    /// `owner/name`.
    pub(crate) repo: String,
    pub(crate) private: bool,
}

/// The repos in `pages` (each one `gh api user/repos` page) that the account can
/// push to, by name, at most [`MAX_LISTED`]; and whether the list was cut (F1.1).
pub(crate) fn pushable(pages: serde_json::Value) -> (Vec<GithubRepo>, bool) {
    let mut repos: Vec<GithubRepo> = flatten(pages)
        .iter()
        .filter(|r| r["permissions"]["push"] == true)
        .filter_map(|r| {
            let repo = r["full_name"].as_str().filter(|n| valid_repo(n))?;
            Some(GithubRepo {
                repo: repo.to_owned(),
                private: r["private"] == true,
            })
        })
        .collect();
    repos.sort_by(|a, b| a.repo.cmp(&b.repo));
    repos.dedup_by(|a, b| a.repo == b.repo);
    let cut = repos.len() > MAX_LISTED;
    repos.truncate(MAX_LISTED);
    (repos, cut)
}

/// The factory labels a repo lacks, from `gh label list --json name`'s answer (F1.3).
pub(crate) fn missing_labels(answer: &str) -> Result<Vec<String>, String> {
    let have: Vec<String> = json(answer)?
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|l| l["name"].as_str().map(str::to_owned))
        .collect();
    Ok(rules::missing(&have, &rules::labels()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::factory::approve::tests::snapshot;
    use crate::factory::gh::tests::{FakeGh, OWN, post_to};
    use crate::factory::supervisor::RepoState;
    use crate::test_support::test_state;
    use axum::http::{Method, Request};
    use tower::ServiceExt;

    /// `gh label list`'s answer for a repo with all ten labels.
    fn all_labels() -> String {
        let all: Vec<serde_json::Value> = rules::labels()
            .into_iter()
            .map(|n| serde_json::json!({ "name": n }))
            .collect();
        serde_json::Value::Array(all).to_string()
    }

    async fn get_from(
        st: &AppState,
        uri: &str,
        token: &str,
        origin: Option<&str>,
    ) -> (StatusCode, serde_json::Value) {
        let mut req = Request::builder()
            .method(Method::GET)
            .uri(uri)
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {token}"))
            .extension(crate::test_support::loopback_peer());
        if let Some(o) = origin {
            req = req.header("Origin", o);
        }
        let res = crate::state::router(st.clone())
            .oneshot(req.body(axum::body::Body::empty()).unwrap())
            .await
            .unwrap();
        let code = res.status();
        let bytes = axum::body::to_bytes(res.into_body(), 1 << 20)
            .await
            .unwrap();
        (code, serde_json::from_slice(&bytes).unwrap_or_default())
    }

    /// POSTs `{repo}` to one of the read routes, answering the JSON body.
    async fn read(
        st: &AppState,
        uri: &str,
        token: &str,
        origin: Option<&str>,
        repo: &str,
    ) -> (StatusCode, serde_json::Value) {
        let (code, body) =
            post_to(st, uri, token, origin, serde_json::json!({ "repo": repo })).await;
        (code, serde_json::from_str(&body).unwrap_or_default())
    }

    async fn add_as(
        st: &AppState,
        token: &str,
        origin: Option<&str>,
        repo: &str,
    ) -> (StatusCode, String) {
        post_to(
            st,
            "/api/factory/repos",
            token,
            origin,
            serde_json::json!({"repo": repo, "create_labels": false}),
        )
        .await
    }

    async fn add_one(st: &AppState, repo: &str) -> (StatusCode, String) {
        add_as(st, "t0k3n", Some(OWN), repo).await
    }

    fn rows(st: &AppState) -> Vec<String> {
        added(&st.db.lock().unwrap())
    }

    fn insert(st: &AppState, repo: &str, state: Option<RepoState>) {
        st.db
            .lock()
            .unwrap()
            .execute(
                "INSERT INTO factory_repos (repo, added_at) VALUES (?1, 1)",
                [repo],
            )
            .unwrap();
        if let Some(s) = state {
            st.repos.set(repo, s);
        }
    }

    fn snapshots(st: &AppState, n: usize) {
        for i in 0..n {
            let mut s = snapshot(&["spec", "awaiting-approval"]);
            s.repo = format!("acme/s{i}");
            st.factory.lock().unwrap().insert(s.repo.clone(), s);
        }
    }

    /// A `gh` whose `user/repos` pages 1 to `full` hold 100 pushable repos each, and later pages none.
    fn full_pages(full: usize) -> FakeGh {
        FakeGh::with(
            false,
            "",
            &format!(
                r#"n=${{2##*page=}}; o="$(dirname "$0")/out"; if [ "$n" -le {full} ]; then {{ printf '['; i=0; while [ $i -lt 100 ]; do [ $i -gt 0 ] && printf ','; printf '{{"full_name":"acme/p%02dr%03d","private":false,"permissions":{{"push":true}}}}' $n $i; i=$((i+1)); done; printf ']'; }} > "$o"; else echo '[]' > "$o"; fi"#
            ),
        )
    }

    fn page_arg(page: usize) -> Vec<String> {
        vec![
            "api".to_owned(),
            format!(
                "user/repos?affiliation=owner,collaborator,organization_member&per_page=100&page={page}"
            ),
        ]
    }

    // F1.1: the route lists the pushable repos; a page short of 100 is the last, so one call here.
    #[tokio::test]
    async fn f1_1_the_route_lists_the_account_s_pushable_repos() {
        let page = serde_json::json!([
            entry("acme/app", true, true),
            entry("acme/ro", false, false)
        ]);
        let gh = FakeGh::printing(false, &page.to_string());
        let st = test_state();
        let (code, body) = read(&st, "/api/factory/github-repos", "t0k3n", Some(OWN), "").await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(
            body,
            serde_json::json!({"repos": [{"repo": "acme/app", "private": true}], "cut": false})
        );
        assert_eq!(gh.argv(), [page_arg(1)]);
    }

    // F1.1: past 1000 the route stops and says the list was cut: ten pages of 100, and an eleventh that is not empty.
    #[tokio::test]
    async fn f1_1_the_route_says_when_the_list_was_cut() {
        let gh = full_pages(12);
        let st = test_state();
        let (code, body) = read(&st, "/api/factory/github-repos", "t0k3n", Some(OWN), "").await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["cut"], true);
        assert_eq!(body["repos"].as_array().unwrap().len(), 1000);
        assert_eq!(gh.argv(), (1..=11).map(page_arg).collect::<Vec<_>>());
    }

    // F1.1: exactly 1000 repos is not cut.
    #[tokio::test]
    async fn f1_1_exactly_1000_repos_is_not_cut() {
        let gh = full_pages(10);
        let st = test_state();
        let (code, body) = read(&st, "/api/factory/github-repos", "t0k3n", Some(OWN), "").await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["cut"], false);
        assert_eq!(body["repos"].as_array().unwrap().len(), 1000);
        assert_eq!(gh.calls().len(), 11);
    }

    // F1.3: the route answers the labels the repo lacks, from one fixed-argv `gh label list`.
    #[tokio::test]
    async fn f1_3_the_route_answers_the_missing_labels() {
        let gh = FakeGh::printing(false, &all_labels());
        let st = test_state();
        let (code, body) = read(
            &st,
            "/api/factory/github-repos/labels",
            "t0k3n",
            Some(OWN),
            "acme/app",
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body, serde_json::json!({"missing": []}));
        assert_eq!(
            gh.argv(),
            [[
                "label", "list", "-R", "acme/app", "--json", "name", "--limit", "1000"
            ]
            .map(str::to_owned)
            .to_vec()]
        );
    }

    // F1.9: the read routes refuse a device, a call without an Origin, and a bad repo, before gh runs.
    #[tokio::test]
    async fn f1_9_the_read_routes_refuse_before_gh_runs() {
        let gh = FakeGh::printing(false, &all_labels());
        let st = test_state();
        let (_, device) = crate::remote::mint(&st, "Pixel").unwrap();
        for uri in [
            "/api/factory/github-repos",
            "/api/factory/github-repos/labels",
        ] {
            assert_eq!(
                read(&st, uri, "t0k3n", None, "acme/app").await.0,
                StatusCode::FORBIDDEN,
                "{uri}"
            );
            assert_eq!(
                read(&st, uri, &device, Some(OWN), "acme/app").await.0,
                StatusCode::FORBIDDEN,
                "{uri}"
            );
        }
        for repo in ["-x/y", "x/-y", "acme"] {
            assert_eq!(
                read(
                    &st,
                    "/api/factory/github-repos/labels",
                    "t0k3n",
                    Some(OWN),
                    repo
                )
                .await
                .0,
                StatusCode::BAD_REQUEST,
                "{repo}"
            );
        }
        assert!(gh.calls().is_empty());
    }

    // F1.5: an add answers 202, saves the repo, reads it cloning; gh only read its labels.
    #[tokio::test]
    async fn f1_5_an_add_answers_202_saves_the_repo_and_starts_its_clone() {
        let gh = FakeGh::printing(false, &all_labels());
        let st = test_state();
        let (code, msg) = add_one(&st, "acme/app").await;
        assert_eq!(code, StatusCode::ACCEPTED, "{msg}");
        assert_eq!(rows(&st), ["acme/app"]);
        assert_eq!(st.repos.state("acme/app"), Some(RepoState::Cloning));
        assert_eq!(
            gh.calls(),
            ["label list -R acme/app --json name --limit 1000"]
        );
    }

    // F1.8: an added repo whose clone failed is cloned again, not refused.
    #[tokio::test]
    async fn f1_8_an_add_of_a_clone_failed_repo_clones_again() {
        let _gh = FakeGh::printing(false, &all_labels());
        let st = test_state();
        insert(&st, "acme/app", Some(RepoState::CloneFailed("boom".into())));
        let (code, msg) = add_one(&st, "acme/app").await;
        assert_eq!(code, StatusCode::ACCEPTED, "{msg}");
        assert_eq!(rows(&st), ["acme/app"]);
        assert_eq!(st.repos.state("acme/app"), Some(RepoState::Cloning));
    }

    // Until slice 3 (F1.6): a repo missing labels is refused, naming them, and nothing is saved.
    #[tokio::test]
    async fn f1_6_a_repo_missing_labels_is_409_naming_them_and_saves_nothing() {
        let have = serde_json::json!([{"name": rules::label("request")}]).to_string();
        let _gh = FakeGh::printing(false, &have);
        let st = test_state();
        let (code, msg) = add_one(&st, "acme/app").await;
        assert_eq!(code, StatusCode::CONFLICT);
        assert!(msg.starts_with("missing labels: "), "{msg}");
        assert!(msg.contains(&rules::label("blocked")), "{msg}");
        assert!(rows(&st).is_empty());
        assert_eq!(st.repos.state("acme/app"), None);
    }

    // F1.9: each refusal writes nothing and runs no gh.
    #[tokio::test]
    async fn f1_9_each_refusal_writes_nothing_and_runs_no_gh() {
        let gh = FakeGh::printing(false, &all_labels());
        let st = test_state();
        let (_, device) = crate::remote::mint(&st, "Pixel").unwrap();
        assert_eq!(
            add_as(&st, "t0k3n", None, "acme/app").await.0,
            StatusCode::FORBIDDEN
        );
        assert_eq!(
            add_as(&st, &device, Some(OWN), "acme/app").await.0,
            StatusCode::FORBIDDEN
        );
        for bad in ["-x/y", "x/-y", "acme", "acme/app/x", "../x"] {
            assert_eq!(add_one(&st, bad).await.0, StatusCode::BAD_REQUEST, "{bad}");
        }
        insert(&st, "acme/run", Some(RepoState::Running));
        insert(&st, "acme/old", None);
        insert(&st, "acme/cln", Some(RepoState::Cloning));
        insert(&st, "acme/stp", Some(RepoState::Stopped("gone".into())));
        for added in ["acme/run", "acme/old", "acme/cln", "acme/stp"] {
            let (code, msg) = add_one(&st, added).await;
            assert_eq!(code, StatusCode::CONFLICT, "{added}");
            assert_eq!(msg, format!("{added} is already added"));
        }
        // 4 added and 6 snapshots: ten repos; an eleventh is refused.
        snapshots(&st, 6);
        let (code, msg) = add_one(&st, "acme/eleventh").await;
        assert_eq!(code, StatusCode::CONFLICT);
        assert_eq!(msg, "the factory watches at most 10 repos");
        assert!(gh.calls().is_empty());
        assert_eq!(rows(&st), ["acme/cln", "acme/old", "acme/run", "acme/stp"]);
        assert_eq!(st.repos.state("acme/eleventh"), None);
        // A repo that already has a snapshot is one of the ten: it may be added.
        assert_eq!(add_one(&st, "acme/s0").await.0, StatusCode::ACCEPTED);
    }

    // F1.9: GitHub's names ignore case, as macOS's folders do: a name in another case is the same repo.
    #[tokio::test]
    async fn f1_9_a_name_in_another_case_is_the_same_repo() {
        let gh = FakeGh::with(false, &all_labels(), "sleep 1");
        let st = test_state();
        insert(&st, "acme/app", Some(RepoState::Running));
        let (code, msg) = add_one(&st, "Acme/App").await;
        assert_eq!(code, StatusCode::CONFLICT, "{msg}");
        assert_eq!(msg, "Acme/App is already added");
        let (a, b) = tokio::join!(add_one(&st, "acme/web"), add_one(&st, "ACME/web"));
        let mut codes = [a.0, b.0];
        codes.sort();
        assert_eq!(codes, [StatusCode::ACCEPTED, StatusCode::CONFLICT]);
        assert_eq!(rows(&st).len(), 2, "{:?}", rows(&st));
        assert_eq!(gh.calls().len(), 1);
    }

    // F1.9: a repo both added and with a snapshot counts once toward the ten.
    #[tokio::test]
    async fn f1_9_a_repo_added_and_with_a_snapshot_counts_once() {
        let _gh = FakeGh::printing(false, &all_labels());
        let st = test_state();
        snapshots(&st, 9);
        insert(&st, "acme/s0", Some(RepoState::Running));
        let (code, msg) = add_one(&st, "acme/tenth").await;
        assert_eq!(
            code,
            StatusCode::ACCEPTED,
            "nine repos watched, not ten: {msg}"
        );
    }

    // F1.9: the same repo twice at once is added once.
    #[tokio::test]
    async fn f1_9_the_same_repo_sent_twice_at_once_is_added_once() {
        let gh = FakeGh::with(false, &all_labels(), "sleep 1");
        let st = test_state();
        let (a, b) = tokio::join!(add_one(&st, "acme/app"), add_one(&st, "acme/app"));
        let mut codes = [a.0, b.0];
        codes.sort();
        assert_eq!(codes, [StatusCode::ACCEPTED, StatusCode::CONFLICT]);
        assert_eq!(rows(&st), ["acme/app"]);
        assert_eq!(gh.calls().len(), 1);
    }

    // F1.9: the tenth and eleventh repo sent together: only one is added.
    #[tokio::test]
    async fn f1_9_the_tenth_and_eleventh_repo_sent_together_add_only_one() {
        let _gh = FakeGh::with(false, &all_labels(), "sleep 1");
        let st = test_state();
        snapshots(&st, 9);
        let (a, b) = tokio::join!(add_one(&st, "acme/tenth"), add_one(&st, "acme/eleventh"));
        let mut codes = [a.0, b.0];
        codes.sort();
        assert_eq!(
            codes,
            [StatusCode::ACCEPTED, StatusCode::CONFLICT],
            "{a:?} {b:?}"
        );
        assert_eq!(rows(&st).len(), 1);
    }

    // F4.1: `GET /api/factory` answers `repos`: none, then one entry per added repo with its state and reason.
    #[tokio::test]
    async fn f4_1_get_factory_answers_each_added_repo_with_its_state() {
        let st = test_state();
        let (_, body) = get_from(&st, "/api/factory", "t0k3n", None).await;
        assert_eq!(body["repos"], serde_json::json!([]));
        insert(&st, "acme/web", Some(RepoState::Running));
        insert(
            &st,
            "acme/app",
            Some(RepoState::CloneFailed("gh: boom".into())),
        );
        let (_, body) = get_from(&st, "/api/factory", "t0k3n", None).await;
        let path = |r: &str| {
            std::env::temp_dir()
                .join("tabsh-test-inert/repos")
                .join(r)
                .display()
                .to_string()
        };
        assert_eq!(
            body["repos"],
            serde_json::json!([
                {"repo": "acme/app", "path": path("acme/app"), "state": "clone_failed", "reason": "gh: boom"},
                {"repo": "acme/web", "path": path("acme/web"), "state": "running"},
            ])
        );
        assert_eq!(body["snapshots"], serde_json::json!([]));
    }

    fn entry(name: &str, private: bool, push: bool) -> serde_json::Value {
        serde_json::json!({"full_name": name, "private": private, "permissions": {"push": push, "pull": true}})
    }

    // F1.1: only repos the account can push to, each with its private flag, by name.
    #[test]
    fn f1_1_the_list_keeps_pushable_repos_with_their_private_flag() {
        let pages = serde_json::json!([
            [entry("acme/web", false, true), entry("acme/readonly", false, false)],
            [entry("acme/app", true, true), {"full_name": "acme/odd"}],
            [entry("-x/y", false, true), entry("acme/bad name", false, true)],
        ]);
        let (repos, cut) = pushable(pages);
        assert_eq!(
            repos,
            [
                GithubRepo {
                    repo: "acme/app".into(),
                    private: true
                },
                GithubRepo {
                    repo: "acme/web".into(),
                    private: false
                },
            ]
        );
        assert!(!cut);
    }

    // F1.1: the list stops at 1000, and says it was cut; exactly 1000 is not cut.
    #[test]
    fn f1_1_the_list_stops_at_1000_and_says_so() {
        let page = |n: usize| {
            serde_json::Value::Array(
                (0..n)
                    .map(|i| entry(&format!("acme/r{i:04}"), false, true))
                    .collect(),
            )
        };
        // Pages of 100, as `gh api user/repos` answers them.
        let pages: Vec<serde_json::Value> = (0..11)
            .map(|p| {
                serde_json::Value::Array(
                    (0..100)
                        .map(|i| entry(&format!("acme/p{p:02}r{i:03}"), false, true))
                        .collect(),
                )
            })
            .collect();
        let (repos, cut) = pushable(serde_json::Value::Array(pages));
        assert_eq!(repos.len(), MAX_LISTED);
        assert!(cut);
        let (repos, cut) = pushable(serde_json::json!([page(1001)]));
        assert_eq!(repos.len(), MAX_LISTED);
        assert!(cut);
        let (repos, cut) = pushable(serde_json::json!([page(1000)]));
        assert_eq!(repos.len(), 1000);
        assert!(!cut);
    }

    // F1.3: the labels of the ten the repo lacks; none when it has them all.
    #[test]
    fn f1_3_missing_names_the_factory_labels_the_repo_lacks() {
        let have = serde_json::json!([{"name": "bug"}, {"name": rules::label("request")}]);
        let missing = missing_labels(&have.to_string()).unwrap();
        assert_eq!(missing.len(), 9);
        assert!(!missing.contains(&rules::label("request")));
        assert!(missing.contains(&rules::label("blocked")));
        let all: Vec<serde_json::Value> = rules::labels()
            .into_iter()
            .map(|n| serde_json::json!({ "name": n }))
            .collect();
        let all = serde_json::Value::Array(all).to_string();
        assert_eq!(missing_labels(&all).unwrap(), Vec::<String>::new());
        assert!(missing_labels("not json").is_err());
    }

    /// A state whose supervisor runs: its repos folder is `<dir>/data/repos`, its loop the stand-in.
    fn live_state(dir: &std::path::Path) -> (AppState, std::path::PathBuf) {
        let (program, seen) = crate::factory::supervisor::tests::fake_loop(dir);
        let sup = crate::factory::supervisor::Supervisor::new(&dir.join("data"), program, "u", "d");
        let st = AppState {
            repos: std::sync::Arc::new(sup),
            ..test_state()
        };
        (st, seen)
    }

    async fn delete_as(
        st: &AppState,
        token: &str,
        origin: Option<&str>,
        repo: &str,
    ) -> (StatusCode, String) {
        let mut req = Request::builder()
            .method(Method::DELETE)
            .uri(format!("/api/factory/repos?repo={repo}"))
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {token}"))
            .extension(crate::test_support::loopback_peer());
        if let Some(o) = origin {
            req = req.header("Origin", o);
        }
        let res = crate::state::router(st.clone())
            .oneshot(req.body(axum::body::Body::empty()).unwrap())
            .await
            .unwrap();
        let code = res.status();
        let bytes = axum::body::to_bytes(res.into_body(), 1 << 20)
            .await
            .unwrap();
        (code, String::from_utf8_lossy(&bytes).into_owned())
    }

    async fn remove_one(st: &AppState, repo: &str) -> (StatusCode, String) {
        delete_as(st, "t0k3n", Some(OWN), repo).await
    }

    fn snapshot_keys(st: &AppState) -> Vec<String> {
        st.factory.lock().unwrap().keys().cloned().collect()
    }

    fn wait_for(path: &std::path::Path) -> String {
        let start = std::time::Instant::now();
        while start.elapsed() < std::time::Duration::from_secs(5) {
            if let Ok(s) = std::fs::read_to_string(path) {
                return s;
            }
            std::thread::sleep(std::time::Duration::from_millis(20));
        }
        panic!("{} never appeared", path.display());
    }

    fn alive(pid: i32) -> bool {
        // SAFETY: kill(2) with signal 0 only asks whether the process exists.
        unsafe { libc::kill(pid, 0) == 0 }
    }

    // F1.7: a clone of the repo already at its path is reused: 202, no `gh repo clone`, the loop starts there.
    #[tokio::test]
    async fn f1_7_an_add_reuses_a_clone_of_the_repo_at_its_path() {
        let gh = FakeGh::printing(false, &all_labels());
        let dir = crate::test_support::scratch();
        let (st, seen) = live_state(&dir);
        let clone = dir.join("data/repos/acme/app");
        crate::factory::supervisor::tests::git_clone_at(&clone, "git@github.com:ACME/app.git");
        let (code, msg) = add_one(&st, "acme/app").await;
        assert_eq!(code, StatusCode::ACCEPTED, "{msg}");
        assert_eq!(rows(&st), ["acme/app"]);
        let seen = wait_for(&seen);
        assert_eq!(
            seen.lines().next().unwrap().trim(),
            std::fs::canonicalize(&clone).unwrap().to_str().unwrap()
        );
        assert_eq!(st.repos.state("acme/app"), Some(RepoState::Running));
        assert_eq!(
            gh.calls(),
            ["label list -R acme/app --json name --limit 1000"],
            "no clone"
        );
        st.repos.stop("acme/app");
    }

    // F1.7: anything else at the path is 409 naming it, before gh runs, and nothing is written.
    #[tokio::test]
    async fn f1_7_an_add_over_anything_else_is_409_naming_the_path() {
        type Make = fn(&std::path::Path, &std::path::Path);
        let cases: [(&str, &str, Make); 4] = [
            ("a plain folder", "acme/app", |repos, _| {
                std::fs::create_dir_all(repos.join("acme/app")).unwrap();
            }),
            ("a clone of another repo", "acme/app", |repos, _| {
                crate::factory::supervisor::tests::git_clone_at(
                    &repos.join("acme/app"),
                    "https://github.com/acme/web.git",
                );
            }),
            ("a symlinked owner", "acme", |repos, outside| {
                crate::factory::supervisor::tests::git_clone_at(
                    &outside.join("app"),
                    "https://github.com/acme/app.git",
                );
                std::fs::create_dir_all(repos).unwrap();
                std::os::unix::fs::symlink(outside, repos.join("acme")).unwrap();
            }),
            ("a symlinked clone", "acme/app", |repos, outside| {
                crate::factory::supervisor::tests::git_clone_at(
                    &outside.join("app"),
                    "https://github.com/acme/app.git",
                );
                std::fs::create_dir_all(repos.join("acme")).unwrap();
                std::os::unix::fs::symlink(outside.join("app"), repos.join("acme/app")).unwrap();
            }),
        ];
        for (what, named, make) in cases {
            let gh = FakeGh::printing(false, &all_labels());
            let dir = crate::test_support::scratch();
            let (st, seen) = live_state(&dir);
            let repos = dir.join("data/repos");
            let outside = dir.join("outside");
            std::fs::create_dir_all(&outside).unwrap();
            make(&repos, &outside);
            let before = crate::factory::supervisor::tests::tree(&dir);
            let (code, msg) = add_one(&st, "acme/app").await;
            assert_eq!(code, StatusCode::CONFLICT, "{what}: {msg}");
            assert!(
                msg.contains(&repos.join(named).display().to_string()),
                "{what}: {msg}"
            );
            assert!(rows(&st).is_empty(), "{what}");
            assert_eq!(st.repos.state("acme/app"), None, "{what}");
            assert!(gh.calls().is_empty(), "{what}: {:?}", gh.calls());
            assert_eq!(
                crate::factory::supervisor::tests::tree(&dir),
                before,
                "{what}: written"
            );
            assert!(!seen.exists(), "{what}: a loop started");
        }
    }

    // F3.1: Remove answers 204, stops the loop, forgets the repo and drops its snapshot; others stay.
    #[tokio::test]
    async fn f3_1_remove_stops_the_loop_forgets_the_repo_and_drops_its_snapshot() {
        let dir = crate::test_support::scratch();
        let (st, seen) = live_state(&dir);
        let clone = dir.join("data/repos/acme/app");
        std::fs::create_dir_all(&clone).unwrap();
        insert(&st, "acme/app", None);
        insert(&st, "acme/web", Some(RepoState::Running));
        st.repos.begin_reuse("acme/app", &clone);
        let pid: i32 = wait_for(&seen)
            .lines()
            .nth(3)
            .unwrap()
            .trim()
            .parse()
            .unwrap();
        for repo in ["acme/app", "acme/hand"] {
            let mut s = snapshot(&["spec", "awaiting-approval"]);
            s.repo = repo.to_owned();
            st.factory.lock().unwrap().insert(s.repo.clone(), s);
        }
        let (code, msg) = remove_one(&st, "acme/app").await;
        assert_eq!(code, StatusCode::NO_CONTENT, "{msg}");
        // Its group is gone; the leader may wait a moment to be reaped.
        let start = std::time::Instant::now();
        while alive(pid) {
            assert!(
                start.elapsed() < std::time::Duration::from_secs(1),
                "the loop outlived its removal"
            );
            std::thread::sleep(std::time::Duration::from_millis(20));
        }
        assert_eq!(rows(&st), ["acme/web"]);
        assert_eq!(st.repos.state("acme/app"), None);
        assert_eq!(snapshot_keys(&st), ["acme/hand"]);
        let (_, body) = get_from(&st, "/api/factory", "t0k3n", None).await;
        assert_eq!(body["repos"].as_array().unwrap().len(), 1);
        assert_eq!(body["repos"][0]["repo"], "acme/web");
        // A hand-run loop for the same repo puts its snapshot back on its next poll.
        let mut again = snapshot(&["spec", "awaiting-approval"]);
        again.repo = "acme/app".to_owned();
        let put = Request::builder()
            .method(Method::PUT)
            .uri("/api/factory/snapshot")
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", "Bearer t0k3n")
            .header("Content-Type", "application/json")
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::from(serde_json::to_vec(&again).unwrap()))
            .unwrap();
        let res = crate::state::router(st.clone()).oneshot(put).await.unwrap();
        assert!(res.status().is_success(), "{}", res.status());
        assert_eq!(snapshot_keys(&st), ["acme/app", "acme/hand"]);
    }

    // F3.2: Remove refuses a device, a call without an Origin and a bad name as F1.9 does, and 404s a repo not added.
    #[tokio::test]
    async fn f3_2_remove_refuses_as_add_does_and_404s_a_repo_not_added() {
        let st = test_state();
        let (_, device) = crate::remote::mint(&st, "Pixel").unwrap();
        insert(&st, "acme/app", Some(RepoState::Running));
        let mut s = snapshot(&["spec", "awaiting-approval"]);
        s.repo = "acme/hand".to_owned();
        st.factory.lock().unwrap().insert(s.repo.clone(), s);
        assert_eq!(
            delete_as(&st, "t0k3n", None, "acme/app").await.0,
            StatusCode::FORBIDDEN
        );
        assert_eq!(
            delete_as(&st, &device, Some(OWN), "acme/app").await.0,
            StatusCode::FORBIDDEN
        );
        // Another site's page: refused by the guard before the route sees it.
        assert!(
            !delete_as(&st, "t0k3n", Some("https://evil.example"), "acme/app")
                .await
                .0
                .is_success()
        );
        for bad in ["-x/y", "x/-y", "acme", "acme/app/x", "..%2Fx"] {
            assert_eq!(
                remove_one(&st, bad).await.0,
                StatusCode::BAD_REQUEST,
                "{bad}"
            );
        }
        // A hand-run repo has a snapshot, but isn't added: 404, and its snapshot stays.
        for absent in ["acme/web", "acme/hand"] {
            let (code, msg) = remove_one(&st, absent).await;
            assert_eq!(code, StatusCode::NOT_FOUND, "{absent}: {msg}");
        }
        assert_eq!(rows(&st), ["acme/app"]);
        assert_eq!(st.repos.state("acme/app"), Some(RepoState::Running));
        assert_eq!(snapshot_keys(&st), ["acme/hand"]);
    }

    // F3.3: Remove deletes nothing on disk but a .cloning folder, and runs no gh.
    #[tokio::test]
    async fn f3_3_remove_deletes_nothing_else_and_runs_no_gh() {
        let gh = FakeGh::new(false);
        let dir = crate::test_support::scratch();
        let (st, seen) = live_state(&dir);
        let data = dir.join("data");
        let clone = data.join("repos/acme/app");
        crate::factory::supervisor::tests::git_clone_at(&clone, "https://github.com/acme/app.git");
        std::fs::write(clone.join("README.md"), "hi").unwrap();
        std::fs::create_dir_all(data.join("worktrees/app-1")).unwrap();
        std::fs::write(data.join("worktrees/app-1/spec.md"), "spec").unwrap();
        insert(&st, "acme/app", None);
        st.repos.begin_reuse("acme/app", &clone);
        wait_for(&seen);
        let before = crate::factory::supervisor::tests::tree(&data);
        assert_eq!(remove_one(&st, "acme/app").await.0, StatusCode::NO_CONTENT);
        assert_eq!(crate::factory::supervisor::tests::tree(&data), before);
        assert!(gh.calls().is_empty(), "{:?}", gh.calls());
    }
}
