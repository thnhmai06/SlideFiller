/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: frames.rs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

//! Keeps the frames of the window in step with the screen on Wayland.
//!
//! GTK 3 asks the compositor when to draw next only after it painted with cairo. WebKitGTK paints with OpenGL, so the frame
//! clock falls back to its own 60 Hz, whatever the screen has: frames are shown unevenly, and scrolling judders. This
//! module does for OpenGL what GTK does for cairo.

use std::{
    cell::Cell,
    ffi::{c_int, c_void},
    ptr::{self, NonNull},
    time::Duration,
};

use gtk::{
    gdk,
    glib::{self, Propagation, SourceId, ffi::GType, gobject_ffi, translate::ToGlibPtr},
    prelude::*,
};

/// A compositor does not call for a window that nobody sees, such as a minimized one. The page still goes on, slowly.
const UNSEEN: Duration = Duration::from_millis(100);

/// The number of the request `wl_surface.frame` in the protocol of Wayland.
const SURFACE_FRAME: u32 = 3;

/// Objects of Wayland are only passed on.
type Proxy = c_void;

#[repr(C)]
struct CallbackListener {
    done: extern "C" fn(*mut c_void, *mut Proxy, u32),
}

static LISTENER: CallbackListener = CallbackListener { done: on_frame };

/// `struct _GdkFrameClockClass` of `gdkframeclockprivate.h`, the same in every GTK 3.24. GTK has no public way to hold the clock.
#[repr(C)]
struct FrameClockClass {
    parent: gobject_ffi::GObjectClass,
    get_frame_time: *const c_void,
    request_phase: *const c_void,
    begin_updating: *const c_void,
    end_updating: *const c_void,
    freeze: unsafe extern "C" fn(*mut gdk::ffi::GdkFrameClock),
    thaw: unsafe extern "C" fn(*mut gdk::ffi::GdkFrameClock),
}

unsafe extern "C" {
    fn gdk_wayland_window_get_type() -> GType;
    fn gdk_wayland_window_get_wl_surface(window: *mut gdk::ffi::GdkWindow) -> *mut Proxy;
}

#[link(name = "wayland-client")]
unsafe extern "C" {
    static wl_callback_interface: c_void;
    fn wl_proxy_marshal_constructor(
        proxy: *mut Proxy,
        request: u32,
        interface: *const c_void,
        ...
    ) -> *mut Proxy;
    fn wl_proxy_add_listener(
        proxy: *mut Proxy,
        listener: *const CallbackListener,
        data: *mut c_void,
    ) -> c_int;
    fn wl_proxy_destroy(proxy: *mut Proxy);
}

struct Frames {
    window: gdk::Window,
    clock: gdk::FrameClock,
    /// What the compositor calls once the last paint is on the screen. There is never a second one.
    callback: Cell<Option<NonNull<Proxy>>>,
    /// The end of the wait, while the clock is held.
    limit: Cell<Option<SourceId>>,
}

/// Draws the frames of `widget` when the compositor asks for them. Does nothing outside of Wayland.
pub fn follow_screen(widget: &gtk::ApplicationWindow) {
    let Some(window) = widget.window() else {
        return;
    };
    let Some(clock) = window.frame_clock() else {
        return;
    };
    // SAFETY: both only read the type of a live object.
    let wayland = unsafe {
        let instance: *mut gdk::ffi::GdkWindow = window.to_glib_none().0;
        gobject_ffi::g_type_check_instance_is_a(instance.cast(), gdk_wayland_window_get_type()) != 0
    };
    if !wayland || gtk::minor_version() != 24 {
        return;
    }
    // The window lives as long as the app.
    let frames: &'static Frames = Box::leak(Box::new(Frames {
        window,
        clock: clock.clone(),
        callback: Cell::default(),
        limit: Cell::default(),
    }));
    let painted: &'static Cell<bool> = Box::leak(Box::default());
    widget.connect_draw(|_, _| {
        frames.ask();
        painted.set(true);
        Propagation::Proceed
    });
    clock.connect_after_paint(|_| {
        if painted.take() {
            frames.hold();
        }
    });
    // Hiding a window destroys its surface, and the callback is never called.
    widget.connect_unmap(|_| frames.go_on());
}

impl Frames {
    /// Asks for a call once the paint under way is on the screen. The commit of the paint carries the request.
    fn ask(&'static self) {
        if self.callback.get().is_some() {
            return;
        }
        // SAFETY: the surface is GDK's and alive during this call, the listener and `self` live as long as the app, and
        // the arguments are those of the request.
        unsafe {
            let surface = gdk_wayland_window_get_wl_surface(self.window.to_glib_none().0);
            if surface.is_null() {
                return;
            }
            let callback = NonNull::new(wl_proxy_marshal_constructor(
                surface,
                SURFACE_FRAME,
                &raw const wl_callback_interface,
                ptr::null::<c_void>(),
            ));
            if let Some(callback) = callback {
                let data = ptr::from_ref(self).cast_mut().cast();
                wl_proxy_add_listener(callback.as_ptr(), &LISTENER, data);
            }
            self.callback.set(callback);
        }
    }

    /// Holds the clock until the compositor calls, or for a while.
    fn hold(&'static self) {
        if self.callback.get().is_none() {
            return;
        }
        let limit = glib::timeout_add_local_once(UNSEEN, || {
            // This source is gone by itself. The callback stays: the compositor calls it when the window is seen again.
            if self.limit.take().is_some() {
                self.thaw();
            }
        });
        self.limit.set(Some(limit));
        // SAFETY: see `class`.
        unsafe { (self.class().freeze)(self.clock.to_glib_none().0) };
    }

    /// Ends the wait.
    fn go_on(&self) {
        if let Some(callback) = self.callback.take() {
            // SAFETY: it was taken out, so it is destroyed once.
            unsafe { wl_proxy_destroy(callback.as_ptr()) };
        }
        if let Some(limit) = self.limit.take() {
            limit.remove();
            self.thaw();
        }
    }

    /// Called once for each `limit` taken out, so once for each time the clock was held.
    fn thaw(&self) {
        // SAFETY: see `class`.
        unsafe { (self.class().thaw)(self.clock.to_glib_none().0) };
    }

    fn class(&self) -> &FrameClockClass {
        let clock: *mut gdk::ffi::GdkFrameClock = self.clock.to_glib_none().0;
        // SAFETY: every GObject starts with its class, whose layout the check of the version in `follow_screen` assures.
        unsafe {
            &*(*clock.cast::<gobject_ffi::GTypeInstance>())
                .g_class
                .cast::<FrameClockClass>()
        }
    }
}

extern "C" fn on_frame(frames: *mut c_void, _: *mut Proxy, _: u32) {
    // SAFETY: `ask` passed a `Frames` that is never freed.
    unsafe { &*frames.cast::<Frames>() }.go_on();
}
