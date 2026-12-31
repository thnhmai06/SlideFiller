---
title: Downloads and the network
---

How a link becomes a file, and what happens when none answers.

## The cache of a run

`ImageCache` is one per run, shared by its jobs, in `Runs/Cache/{run folder name}`. Looking up and downloading a link happen
once, with retries from `Network.Retry` (not for an answer that will not change, such as 404). A link that gave no answer at
all is not remembered: the next row that needs it asks again. At most 8 downloads run at once, capped by `MaxDownloadBytes`;
a file is checked to be a real picture before it gets its final name. `Prefetch` warms the next 3 rows. The folder is deleted
when the run is over.

## Links of cloud storage

A `CloudResolver` turns a link for sharing into the address of the file. There is one, `GoogleDriveResolver`, for hosts that
end with `drive.google.com`: a link to a file gives its download, and a link to a folder the first file in it. To support
another storage, implement `CloudResolver` in `Infrastructure.Cloud` and register it there.

A Google Drive link names its file, so `CloudClient` goes to the download and never opens the page that shows the file: after
about 500 of those pages in 5 minutes Drive answered 429 for all of them, and still gave the files.

## A lost network

A lost network never costs a picture (`NetworkWatch`). When the retries of a link end without any answer, the servers of the
last 3 pictures, of the last 3 links looked up ahead and `github.com` are asked too: a `HEAD` for the root page, no redirect
followed. An answer, whatever it says, means that the link is broken. Without one the run waits, asks again after 1, 2, 4 …
seconds up to `MaxRetryDelay` and shows `WaitingForNetwork`; the stuck link is asked at its own address. When something
answers, the retries start again from zero. The worksheets of a run share one wait, and a pause or a stop leaves it at once.

## The speed limit

Downloads share one speed limit, `Network.MaxBytesPerSecond` (0 = unlimited). `CloudClient` asks for it for every part of
a body, so a change applies at once. `BandwidthLimiter` reserves the time each part takes, holds no lock while it waits,
and its wait does not count towards the timeout. The resolved download address of a cloud link may contain a token: it is
never logged, stored or sent.
