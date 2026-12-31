/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: renderer.rs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

use std::{
    ffi::OsStr,
    fs,
    io::{BufRead, Write},
    path::Path,
    process::{self, Command},
    sync::mpsc::{self, Receiver},
    thread,
    time::Duration,
};

use slidefiller_desktop_lib::{
    folder,
    renderer::{self, RendererMessage, Renderers},
};

/// How long a test waits for what is certain to come, so that a fault fails it instead of hanging it.
const LIMIT: Duration = Duration::from_secs(60);

const MODE: &str = "SLIDEFILLER_STAND_IN";

/// Not a test: the test binary as a renderer, when [`stand_in`] starts it. It says back each line it reads.
#[test]
fn stand_in_renderer() {
    let Ok(mode) = std::env::var(MODE) else {
        return;
    };
    let say = |text: &str| {
        let mut out = std::io::stdout().lock();
        writeln!(out, "{text}").unwrap();
        out.flush().unwrap();
    };
    // Ends the line that the test runner started.
    say("");
    say("> ready");
    if mode == "stays" {
        // A renderer that does not end when its input closes.
        loop {
            thread::park();
        }
    }
    for line in std::io::stdin().lock().lines() {
        let line = line.unwrap();
        say(&format!("> {line}"));
        if line == "quit" {
            process::exit(0);
        }
    }
    say("> closed");
    process::exit(0);
}

fn stand_in(mode: &str) -> Command {
    let mut command = Command::new(std::env::current_exe().unwrap());
    command.args(["stand_in_renderer", "--exact", "--nocapture"]);
    command.env(MODE, mode);
    renderer::piped(command)
}

/// Starts a stand-in and waits until it is there.
fn start(renderers: &Renderers, mode: &str) -> (u32, Receiver<RendererMessage>) {
    let (sender, receiver) = mpsc::channel();
    let id = renderers
        .start(stand_in(mode), move |message| {
            let _ = sender.send(message);
        })
        .unwrap();
    assert_eq!(said(&receiver), Some("ready".into()));
    (id, receiver)
}

/// The next line of the stand-in, `None` once it has ended. What the test runner prints is left out.
fn said(receiver: &Receiver<RendererMessage>) -> Option<String> {
    loop {
        match receiver.recv_timeout(LIMIT).expect("nothing came") {
            RendererMessage::Line { line } => {
                if let Some(said) = line.strip_prefix("> ") {
                    return Some(said.into());
                }
            }
            RendererMessage::Ended => return None,
        }
    }
}

#[test]
fn lines_go_both_ways_and_the_end_is_told() {
    let renderers = Renderers::default();
    let (id, receiver) = start(&renderers, "echo");

    renderers
        .write(id, r#"{"type":"need","slides":[1]}"#)
        .unwrap();
    assert_eq!(
        said(&receiver),
        Some(r#"{"type":"need","slides":[1]}"#.into())
    );
    renderers.write(id, "quit").unwrap();

    assert_eq!(said(&receiver), Some("quit".into()));
    assert_eq!(said(&receiver), None);
    assert!(renderers.write(id, "late").is_err());
}

#[test]
fn end_closes_the_input_after_what_was_written() {
    let renderers = Renderers::default();
    let (id, receiver) = start(&renderers, "echo");

    renderers.write(id, "close").unwrap();
    renderers.end(id, LIMIT);

    assert_eq!(said(&receiver), Some("close".into()));
    assert_eq!(said(&receiver), Some("closed".into()));
    assert_eq!(said(&receiver), None);
}

#[test]
fn end_kills_what_does_not_go() {
    let renderers = Renderers::default();
    let (id, receiver) = start(&renderers, "stays");

    renderers.end(id, Duration::from_millis(200));

    assert_eq!(said(&receiver), None);
}

#[test]
fn another_child_does_not_hold_the_input_open() {
    let renderers = Renderers::default();
    let (id, receiver) = start(&renderers, "echo");
    // Started while the input of the first is open: it must not get a copy of it.
    let (other, others) = start(&renderers, "stays");

    renderers.end(id, LIMIT);

    // It hears the end of its input, where one that had to be killed would say nothing.
    assert_eq!(said(&receiver), Some("closed".into()));
    renderers.end(other, Duration::ZERO);
    assert_eq!(said(&others), None);
}

#[test]
fn end_all_ends_each_and_starts_go_on() {
    let renderers = Renderers::default();
    let (_, first) = start(&renderers, "echo");
    let (_, second) = start(&renderers, "echo");

    renderers.end_all();

    for receiver in [first, second] {
        assert_eq!(said(&receiver), Some("closed".into()));
    }
    let (id, _receiver) = start(&renderers, "echo");
    renderers.end(id, LIMIT);
}

#[test]
fn shut_down_waits_for_all_kills_what_stays_and_starts_no_more() {
    let renderers = Renderers::default();
    let (_, goes) = start(&renderers, "echo");
    let (_, stays) = start(&renderers, "stays");

    renderers.shut_down(Duration::from_secs(2));

    // Both are gone when it returns, so their ends are there without a wait.
    assert_eq!(said(&goes), Some("closed".into()));
    assert_eq!(said(&goes), None);
    assert_eq!(said(&stays), None);
    assert!(renderers.start(stand_in("echo"), |_| {}).is_err());
}

#[test]
fn command_names_the_file_and_the_user_folder() {
    let command = renderer::command(Path::new("d"), "/a b/deck.pptx", Path::new("/user"));

    let args: Vec<_> = command.get_args().collect();
    assert_eq!(args, ["render", "--file", "/a b/deck.pptx"]);
    assert!(
        command
            .get_envs()
            .any(|env| env == (OsStr::new(folder::VARIABLE), Some(OsStr::new("/user"))))
    );
}

#[test]
fn the_previews_are_emptied_and_the_folder_stays() {
    let user = tempfile::tempdir().unwrap();
    let old = user.path().join("Previews/a");
    fs::create_dir_all(&old).unwrap();
    fs::write(old.join("1.png"), "png").unwrap();
    fs::write(user.path().join("keep"), "").unwrap();

    let previews = renderer::empty_previews(user.path());

    assert_eq!(previews, user.path().join("Previews"));
    assert_eq!(fs::read_dir(&previews).unwrap().count(), 0);
    assert!(user.path().join("keep").exists());
    // None was there.
    fs::remove_dir(&previews).unwrap();
    assert!(renderer::empty_previews(user.path()).is_dir());
}

#[test]
fn what_cannot_be_deleted_stays_and_the_rest_goes() {
    let user = tempfile::tempdir().unwrap();
    let previews = user.path().join("Previews");
    let held = previews.join("held");
    fs::create_dir_all(&held).unwrap();
    fs::write(held.join("1.png"), "png").unwrap();
    fs::write(previews.join("2.png"), "png").unwrap();
    // Windows does not delete a file that is open without sharing; elsewhere the folder refuses it.
    #[cfg(windows)]
    let open = {
        use std::os::windows::fs::OpenOptionsExt;
        fs::OpenOptions::new()
            .read(true)
            .share_mode(0)
            .open(held.join("1.png"))
            .unwrap()
    };
    #[cfg(unix)]
    let allow = |mode| {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(&held, fs::Permissions::from_mode(mode)).unwrap();
    };
    #[cfg(unix)]
    allow(0o500);

    let returned = renderer::empty_previews(user.path());

    #[cfg(windows)]
    drop(open);
    #[cfg(unix)]
    allow(0o700);
    assert_eq!(returned, previews);
    assert!(held.join("1.png").exists());
    assert!(!previews.join("2.png").exists());
}

#[cfg(unix)]
#[test]
fn a_link_in_the_previews_goes_and_what_it_points_to_stays() {
    let user = tempfile::tempdir().unwrap();
    let outside = tempfile::tempdir().unwrap();
    fs::write(outside.path().join("mine"), "").unwrap();
    let previews = user.path().join("Previews");
    fs::create_dir_all(&previews).unwrap();
    std::os::unix::fs::symlink(outside.path(), previews.join("link")).unwrap();

    renderer::empty_previews(user.path());

    assert!(!previews.join("link").exists());
    assert!(outside.path().join("mine").exists());
}
