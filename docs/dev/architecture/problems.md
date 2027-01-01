---
title: Problems
---

How the code tells of what can go wrong.

An expected failure is a **`Problem`**: a record in the module it belongs to (`WorkbookProblem.Locked`,
`PictureProblem.DownloadFailed`) with data and an English `Message`. A method that can fail this way returns
`Result<T>` or a `Problem?`; an exception is for what nobody foresaw. A handler that has to refuse a request calls
`Require()`, which throws `ProblemException`, and the session turns it into an error with the problem as data. An unknown
exception becomes `UnexpectedProblem` (`Daemon.Failed`).

The daemon holds no text for users and no translations. Nothing may depend on the wording of `Message`. A new problem needs
a name in `ProblemNames` (wire). One that can be the error of a job is stored, so it needs a name in `ProblemJsonConverter`
too. Tests fail when a name is missing.
