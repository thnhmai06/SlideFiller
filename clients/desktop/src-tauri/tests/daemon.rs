/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: daemon.rs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

use std::{
    env, fs,
    fs::OpenOptions,
    io::Read,
    path::{Path, PathBuf},
    process::{self, Child, Command},
    thread,
    time::{Duration, Instant},
};

use slidefiller_desktop_lib::daemon::{self, Launcher};

#[test]
fn program_is_beside_the_app_unless_overridden() {
    let app = Path::new("/opt/app/SlideFiller");
    let name = format!("SlideFiller.Daemon{}", std::env::consts::EXE_SUFFIX);

    assert_eq!(
        daemon::program(None, app),
        Path::new("/opt/app/daemon").join(&name)
    );
    assert_eq!(
        daemon::program(Some("".into()), app),
        Path::new("/opt/app/daemon").join(&name)
    );
    assert_eq!(daemon::program(Some("/x/d".into()), app), Path::new("/x/d"));
}

#[test]
fn command_names_the_pipe_only_when_one_is_given() {
    let args = |pipe| {
        daemon::command(Path::new("d"), pipe)
            .get_args()
            .map(|arg| arg.to_string_lossy().into_owned())
            .collect::<Vec<_>>()
    };

    assert_eq!(args(None), ["serve"]);
    assert_eq!(args(Some("p")), ["serve", "--pipe", "p"]);
}

#[test]
fn start_again_at_once_starts_no_second_daemon() {
    // The test binary itself: a program that exists everywhere and ends at once for unknown arguments.
    let program = std::env::current_exe().unwrap();
    let mut launcher = Launcher::new(daemon::command(&program, None));

    launcher.start();
    let first = launcher.pid();
    launcher.start();

    assert!(first.is_some());
    assert_eq!(launcher.pid(), first);
}

#[test]
fn the_lock_is_waited_for_until_the_daemon_lets_it_go() {
    let folder = tempfile::tempdir().unwrap();
    let path = daemon::lock_file(Some(folder.path().into()), "P");
    assert!(path.ends_with("SlideFiller/P.lock"));
    std::fs::create_dir_all(path.parent().unwrap()).unwrap();

    // No daemon ever ran.
    assert!(!daemon::is_held(&path));
    let start = Instant::now();
    daemon::wait_for_exit(&path, Duration::from_secs(20));
    assert!(start.elapsed() < Duration::from_secs(5));

    let mut options = OpenOptions::new();
    options.write(true).create(true);
    #[cfg(windows)]
    std::os::windows::fs::OpenOptionsExt::share_mode(&mut options, 0);
    let held = options.open(&path).unwrap();
    #[cfg(unix)]
    held.lock().unwrap();
    assert!(daemon::is_held(&path));

    let short = Duration::from_millis(300);
    let start = Instant::now();
    daemon::wait_for_exit(&path, short);
    assert!(start.elapsed() >= short, "it gives up in the end");

    let start = Instant::now();
    let holder = thread::spawn(move || {
        thread::sleep(Duration::from_millis(400));
        drop(held);
    });
    daemon::wait_for_exit(&path, Duration::from_secs(20));
    assert!(start.elapsed() >= Duration::from_millis(400));
    assert!(start.elapsed() < Duration::from_secs(10));
    holder.join().unwrap();
}

/// How long a test waits for what is certain to come, so that a fault fails it instead of hanging it.
const LIMIT: Duration = Duration::from_secs(60);

/// The folder in which the stand-ins of one test leave their marks.
const MARKS: &str = "SLIDEFILLER_STAND_IN_MARKS";

fn marks() -> Option<PathBuf> {
    env::var_os(MARKS).map(PathBuf::from)
}

fn wait_for(mark: &Path) {
    let start = Instant::now();
    while !mark.exists() {
        assert!(start.elapsed() < LIMIT, "no {}", mark.display());
        thread::sleep(Duration::from_millis(20));
    }
}

/// The test binary, to run the one stand-in named.
fn stand_in(mut command: Command, name: &str, folder: &Path) -> Command {
    command
        .args([name, "--exact", "--nocapture"])
        .env(MARKS, folder);
    command
}

/// Not a test: a daemon, which leaves once its input ends.
#[test]
fn stand_in_daemon() {
    let Some(folder) = marks() else { return };
    fs::write(folder.join("ready"), "").unwrap();
    let _ = std::io::stdin().read_to_end(&mut Vec::new());
    fs::write(folder.join("ended"), "").unwrap();
    process::exit(0);
}

/// Not a test: another child of the app, which outlives it until it is told to leave.
#[test]
fn stand_in_other() {
    let Some(folder) = marks() else { return };
    wait_for(&folder.join("release"));
    fs::write(folder.join("released"), "").unwrap();
    process::exit(0);
}

/// Not a test: the app, which starts its daemon and another child, and stays until it is killed.
#[test]
fn stand_in_app() {
    let Some(folder) = marks() else { return };
    let program = env::current_exe().unwrap();
    let daemon = stand_in(daemon::command(&program, None), "stand_in_daemon", &folder);
    let mut launcher = Launcher::new(daemon);
    launcher.start();
    let _other = stand_in(Command::new(&program), "stand_in_other", &folder)
        .spawn()
        .unwrap();
    fs::write(folder.join("started"), "").unwrap();
    // Bounded, so that none stays behind when the test that started it is gone.
    thread::sleep(LIMIT * 2);
    process::exit(0);
}

/// Killed when dropped, also by a failed assertion.
struct Killed(Child);

impl Drop for Killed {
    fn drop(&mut self) {
        let _ = self.0.kill();
        let _ = self.0.wait();
    }
}

#[test]
fn the_input_of_the_daemon_ends_when_the_app_is_killed() {
    let folder = tempfile::tempdir().unwrap();
    let marks = folder.path();
    let app = Killed(
        stand_in(
            Command::new(env::current_exe().unwrap()),
            "stand_in_app",
            marks,
        )
        .spawn()
        .unwrap(),
    );
    wait_for(&marks.join("started"));
    wait_for(&marks.join("ready"));
    assert!(
        !marks.join("ended").exists(),
        "the app holds the input open"
    );

    drop(app);

    // While the other child still runs, so it holds no copy of the input.
    wait_for(&marks.join("ended"));
    fs::write(marks.join("release"), "").unwrap();
    wait_for(&marks.join("released"));
}
