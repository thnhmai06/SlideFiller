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

//! The renderers: processes of the daemon's program that draw the slides of one presentation each. The page decides which
//! run and what they are told; here they are started, carried and ended.
//!
//! The input of each is a pipe that only the app holds, so it closes when the app is gone, however that happens, and the
//! renderer ends with it.

use std::{
    collections::HashMap,
    fs,
    io::{self, BufRead, BufReader, Write},
    path::{Path, PathBuf},
    process::{Child, ChildStdin, Command, Stdio},
    sync::{Arc, Mutex, MutexGuard},
    thread,
    time::{Duration, Instant},
};

use serde::Serialize;
use tauri::{State, ipc::Channel};

use crate::{files, folder};

/// How long a renderer that was told to end may take before it is killed.
pub const PATIENCE: Duration = Duration::from_secs(3);

const POLL: Duration = Duration::from_millis(20);

/// What the page hears of a renderer.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum RendererMessage {
    Line { line: String },
    Ended,
}

struct Process {
    input: Mutex<Option<ChildStdin>>,
    child: Mutex<Child>,
}

#[derive(Default)]
struct Table {
    last: u32,
    /// The app is ending: nothing starts any more.
    over: bool,
    all: HashMap<u32, Arc<Process>>,
}

/// The renderers that run.
#[derive(Default)]
pub struct Renderers(Arc<Mutex<Table>>);

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

impl Renderers {
    /// Starts a renderer, `command` as made by [`command`]. `listen` hears its lines, and last that it has ended.
    pub fn start(
        &self,
        mut command: Command,
        listen: impl Fn(RendererMessage) + Send + 'static,
    ) -> io::Result<u32> {
        // Held while it starts, so that no renderer appears after the last were ended.
        let mut table = lock(&self.0);
        if table.over {
            return Err(io::Error::other("the app is ending"));
        }
        let mut child = command.spawn()?;
        let input = child.stdin.take();
        let output = BufReader::new(child.stdout.take().expect("the output is piped"));
        let process = Arc::new(Process {
            input: Mutex::new(input),
            child: Mutex::new(child),
        });
        table.last += 1;
        let id = table.last;
        table.all.insert(id, process.clone());
        let renderers = self.0.clone();
        thread::spawn(move || {
            for line in output.split(b'\n').map_while(Result::ok) {
                let line = String::from_utf8_lossy(&line).trim_end().to_owned();
                listen(RendererMessage::Line { line });
            }
            while !exited(&process) {
                thread::sleep(POLL);
            }
            lock(&renderers).all.remove(&id);
            listen(RendererMessage::Ended);
        });
        Ok(id)
    }

    /// Writes one line to a renderer.
    pub fn write(&self, id: u32, line: &str) -> io::Result<()> {
        let gone = || io::Error::from(io::ErrorKind::BrokenPipe);
        let process = lock(&self.0).all.get(&id).cloned().ok_or_else(gone)?;
        let mut input = lock(&process.input);
        let input = input.as_mut().ok_or_else(gone)?;
        input.write_all(format!("{line}\n").as_bytes())?;
        input.flush()
    }

    /// Closes the input of a renderer and kills it when it has not ended after `patience`. Does not wait.
    pub fn end(&self, id: u32, patience: Duration) {
        if let Some(process) = lock(&self.0).all.get(&id).cloned() {
            thread::spawn(move || finish(&process, Instant::now() + patience));
        }
    }

    /// [`Self::end`] for every renderer, as when the page is loaded again and nothing owns them.
    pub fn end_all(&self) {
        let ids: Vec<u32> = lock(&self.0).all.keys().copied().collect();
        for id in ids {
            self.end(id, PATIENCE);
        }
    }

    /// Ends every renderer and waits until they are gone, at most `patience` before they are killed. None starts after.
    /// An update cannot replace a program that runs.
    pub fn shut_down(&self, patience: Duration) {
        let all: Vec<Arc<Process>> = {
            let mut table = lock(&self.0);
            table.over = true;
            table.all.values().cloned().collect()
        };
        for process in &all {
            close(process);
        }
        let deadline = Instant::now() + patience;
        for process in &all {
            finish(process, deadline);
        }
    }
}

/// Closes the input, unless a write holds it: a renderer that does not read is killed in the end.
fn close(process: &Process) {
    if let Ok(mut input) = process.input.try_lock() {
        input.take();
    }
}

fn exited(process: &Process) -> bool {
    !matches!(lock(&process.child).try_wait(), Ok(None))
}

/// Closes the input and waits for the process until `deadline`, then kills it.
fn finish(process: &Process, deadline: Instant) {
    loop {
        close(process);
        if exited(process) {
            return;
        }
        if Instant::now() >= deadline {
            break;
        }
        thread::sleep(POLL);
    }
    let mut child = lock(&process.child);
    let _ = child.kill();
    let _ = child.wait();
}

/// `command` with the pipes of a renderer, and no console window.
pub fn piped(mut command: Command) -> Command {
    command
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    #[cfg(windows)]
    {
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        std::os::windows::process::CommandExt::creation_flags(&mut command, CREATE_NO_WINDOW);
    }
    command
}

/// How the renderer of a file is started: the daemon's program, with the same folder of the user.
pub fn command(program: &Path, file: &str, user: &Path) -> Command {
    let mut command = Command::new(program);
    command.args(["render", "--file", file]);
    command.env(folder::VARIABLE, user);
    piped(command)
}

/// Empties the folder of the pictures as far as it can, and returns it. It is left there, so that its real path is known.
/// What cannot be deleted, such as a picture that a scanner holds on Windows, is only reported.
pub fn empty_previews(user: &Path) -> PathBuf {
    let previews = user.join("Previews");
    delete(&previews);
    if let Err(error) = fs::create_dir_all(&previews) {
        eprintln!("cannot make {}: {error}", previews.display());
    }
    previews
}

/// Deletes all that can be. A link goes, never what it points to.
fn delete(path: &Path) {
    let Ok(metadata) = fs::symlink_metadata(path) else {
        return;
    };
    let deleted = if metadata.is_dir() {
        for entry in fs::read_dir(path).into_iter().flatten().flatten() {
            delete(&entry.path());
        }
        fs::remove_dir(path)
    } else {
        // Windows removes a link to a folder as a folder.
        fs::remove_file(path).or_else(|error| fs::remove_dir(path).map_err(|_| error))
    };
    if let Err(error) = deleted {
        eprintln!("cannot delete {}: {error}", path.display());
    }
}

// #region Commands

/// The program of the renderers, the daemon's.
pub struct Program(pub PathBuf);

/// Starts the renderer of a template and returns what names it in the other commands.
#[tauri::command]
pub async fn renderer_start(
    renderers: State<'_, Renderers>,
    program: State<'_, Program>,
    path: String,
    channel: Channel<RendererMessage>,
) -> Result<u32, String> {
    let file = PathBuf::from(&path);
    files::blocking(move || files::template(&file))
        .await?
        .map_err(|error| error.to_string())?;
    let command = command(&program.0, &path, folder::current());
    renderers
        .start(command, move |message| {
            let _ = channel.send(message);
        })
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn renderer_write(
    renderers: State<'_, Renderers>,
    id: u32,
    line: String,
) -> Result<(), String> {
    renderers
        .write(id, &line)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub fn renderer_end(renderers: State<'_, Renderers>, id: u32) {
    renderers.end(id, PATIENCE);
}

// #endregion
