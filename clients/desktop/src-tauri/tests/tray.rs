/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: tray.rs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

#![cfg(target_os = "linux")]

use std::{
    env,
    io::{BufRead, BufReader},
    process::{Command, Stdio},
    sync::mpsc,
    time::Duration,
};

use slidefiller_desktop_lib::linux::{has_tray, when_tray_comes};
use zbus::blocking::connection;

/// Alone in its file: the bus of the session is the same for a whole process.
#[test]
fn a_tray_that_comes_later_is_told_once_it_is_there() {
    let mut bus = Command::new("dbus-daemon")
        .args(["--session", "--nofork", "--print-address"])
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let mut address = String::new();
    BufReader::new(bus.stdout.take().unwrap())
        .read_line(&mut address)
        .unwrap();
    // SAFETY: no other thread runs yet that reads the environment.
    unsafe { env::set_var("DBUS_SESSION_BUS_ADDRESS", address.trim()) };

    let (tell, told) = mpsc::channel();
    assert!(!has_tray());
    when_tray_comes(move || tell.send(()).unwrap());
    let other = connection::Builder::session()
        .unwrap()
        .name("a.b.Other")
        .unwrap()
        .build()
        .unwrap();
    assert!(told.recv_timeout(Duration::from_millis(300)).is_err());

    other.request_name("org.kde.StatusNotifierWatcher").unwrap();

    told.recv_timeout(Duration::from_secs(10)).unwrap();
    assert!(has_tray());
    let _ = bus.kill();
    let _ = bus.wait();
}
