//! How long the loop waits for `gh` and between polls (F1.5).

use std::{
    os::unix::process::CommandExt,
    process::{Command, Output, Stdio},
    sync::mpsc,
    time::Duration,
};

/// The longest wait between polls after failures.
const MAX_WAIT_SECS: u64 = 300;

/// Seconds to wait before the next poll: `base` after a good poll, doubled
/// for each failed poll in a row, up to five minutes (never below `base`).
pub(crate) fn next_wait(base: u64, failures: u32) -> u64 {
    let doubled = base.saturating_mul(1u64.checked_shl(failures).unwrap_or(u64::MAX));
    doubled.min(MAX_WAIT_SECS.max(base))
}

/// Runs `cmd` and gives its output, or kills it after `limit`.
pub(crate) fn run_with_timeout(cmd: Command, limit: Duration) -> Result<Output, String> {
    run_with_timeout_in(cmd, limit, |_| {})
}

/// As [`run_with_timeout`], writing `input`, if any, to the command's standard input.
pub(crate) fn run_with_input(
    cmd: Command,
    input: Option<Vec<u8>>,
    limit: Duration,
) -> Result<Output, String> {
    run(cmd, input, limit, |_| {})
}

/// [`run_with_timeout`], handing the process group it starts to `started` first,
/// so the caller can stop it before the limit (a clone whose repo is removed).
pub(crate) fn run_with_timeout_in(
    cmd: Command,
    limit: Duration,
    started: impl FnOnce(i32),
) -> Result<Output, String> {
    run(cmd, None, limit, started)
}

fn run(
    mut cmd: Command,
    input: Option<Vec<u8>>,
    limit: Duration,
    started: impl FnOnce(i32),
) -> Result<Output, String> {
    // Its own process group, so a timeout kills what `gh` started too.
    cmd.stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .process_group(0);
    if input.is_some() {
        cmd.stdin(Stdio::piped());
    }
    let mut child = cmd.spawn().map_err(|e| format!("can't run it: {e}"))?;
    let pid = child.id();
    // Written from its own thread, so a command that never reads it is still
    // killed at the limit; the kill closes the pipe and ends the write.
    if let (Some(bytes), Some(mut stdin)) = (input, child.stdin.take()) {
        std::thread::spawn(move || {
            use std::io::Write;
            let _ = stdin.write_all(&bytes);
        });
    }
    // The group's id is its leader's pid.
    started(pid as i32);
    let (tx, rx) = mpsc::channel();
    std::thread::spawn(move || {
        let _ = tx.send(child.wait_with_output());
    });
    match rx.recv_timeout(limit) {
        Ok(out) => out.map_err(|e| e.to_string()),
        Err(_) => {
            // SAFETY: a plain kill(2) of the process group this call started.
            unsafe { libc::kill(-(pid as libc::pid_t), libc::SIGKILL) };
            Err(format!("timed out after {} s", limit.as_secs().max(1)))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Instant;

    // F1.5: the wait doubles after each failure, up to 5 minutes, and a good poll resets it.
    #[test]
    fn f1_5_the_wait_doubles_per_failure_up_to_five_minutes_and_resets() {
        let waits: Vec<u64> = (0..6).map(|n| next_wait(60, n)).collect();
        assert_eq!(waits, [60, 120, 240, 300, 300, 300]);
        assert_eq!(next_wait(60, 0), 60, "a good poll resets it");
        assert_eq!(next_wait(1, 3), 8);
        assert_eq!(next_wait(1, 40), 300, "no overflow");
        assert_eq!(next_wait(600, 2), 600, "never below the base");
    }

    // F1.5: a call that runs past its limit is killed and reported, not waited for.
    #[test]
    fn f1_5_a_call_past_its_timeout_is_killed_and_reported() {
        let mut cmd = Command::new("sleep");
        cmd.arg("20");
        let start = Instant::now();
        let err = run_with_timeout(cmd, Duration::from_millis(300)).unwrap_err();
        assert!(err.contains("timed out"), "{err}");
        assert!(
            start.elapsed() < Duration::from_secs(5),
            "{:?}",
            start.elapsed()
        );
    }

    // F3.4 (request images): a JSON body reaches `gh` on its standard input.
    #[test]
    fn f3_4_the_input_is_written_to_the_command_s_standard_input() {
        let out = run_with_input(
            Command::new("cat"),
            Some(b"{\"a\": 1}".to_vec()),
            Duration::from_secs(10),
        )
        .unwrap();
        assert!(out.status.success());
        assert_eq!(out.stdout, b"{\"a\": 1}");
    }

    // F3.4 (request images): a command that never reads its input, more than a pipe
    // holds, is still killed at its limit; the call does not wait on the write.
    #[test]
    fn f3_4_a_command_that_never_reads_its_input_is_still_killed_at_the_limit() {
        let (tx, rx) = mpsc::channel();
        std::thread::spawn(move || {
            let mut cmd = Command::new("sleep");
            cmd.arg("20");
            let res = run_with_input(cmd, Some(vec![b'x'; 1 << 20]), Duration::from_millis(300));
            let _ = tx.send(res);
        });
        let res = rx
            .recv_timeout(Duration::from_secs(5))
            .expect("the call returned within its limit");
        let err = res.unwrap_err();
        assert!(err.contains("timed out"), "{err}");
    }

    // Autostart F1.5: a timeout kills the whole process group, not only the child (a `git` that `gh` started).
    #[test]
    fn f1_5_a_timeout_kills_what_the_child_started_too() {
        let dir = crate::test_support::scratch();
        let pidfile = dir.join("pid");
        let mut cmd = Command::new("sh");
        cmd.arg("-c").arg(format!(
            "sleep 20 & echo $! > '{}'; wait",
            pidfile.display()
        ));
        assert!(run_with_timeout(cmd, Duration::from_millis(500)).is_err());
        let pid: i32 = std::fs::read_to_string(&pidfile)
            .unwrap()
            .trim()
            .parse()
            .unwrap();
        let start = Instant::now();
        // SAFETY: kill(2) with signal 0 only asks whether the process exists.
        while unsafe { libc::kill(pid, 0) } == 0 {
            assert!(
                start.elapsed() < Duration::from_secs(3),
                "the grandchild outlived the limit"
            );
            std::thread::sleep(Duration::from_millis(20));
        }
    }

    // Autostart F1.5: the caller gets the process group, and killing it ends the call early.
    #[test]
    fn f1_5_the_caller_gets_the_process_group_and_can_stop_it() {
        let mut cmd = Command::new("sh");
        cmd.args(["-c", "sleep 20 & wait"]);
        let start = Instant::now();
        let mut group = None;
        let out = run_with_timeout_in(cmd, Duration::from_secs(30), |pgid| {
            group = Some(pgid);
            // SAFETY: a plain kill(2) of the group the call just started.
            unsafe { libc::kill(-pgid, libc::SIGKILL) };
        });
        assert!(group.is_some_and(|g| g > 0), "{group:?}");
        assert!(
            out.map_or(true, |o| !o.status.success()),
            "a killed group is no success"
        );
        assert!(
            start.elapsed() < Duration::from_secs(5),
            "{:?}",
            start.elapsed()
        );
    }

    #[test]
    fn f1_5_a_call_within_its_timeout_gives_its_output() {
        let mut cmd = Command::new("echo");
        cmd.arg("hi");
        let out = run_with_timeout(cmd, Duration::from_secs(10)).unwrap();
        assert!(out.status.success());
        assert_eq!(String::from_utf8_lossy(&out.stdout).trim(), "hi");
    }
}
