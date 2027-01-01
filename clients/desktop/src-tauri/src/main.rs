/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: main.rs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

// Keeps Windows from opening a console window beside the release build.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    slidefiller_desktop_lib::run()
}
