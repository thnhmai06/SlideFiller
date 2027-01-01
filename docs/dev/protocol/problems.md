---
title: Errors and problems
---

A failed request answers a JSON-RPC error whose `data` is a `Problem`.

| Error code | Meaning |
|---|---|
| 1001 | Unknown message name (`Protocol.UnknownMessage`) |
| 1002 | The body does not fit the message (`Protocol.InvalidBody`) |
| 1003 | Everything else; `data` says what |

```ts
type Problem = { type: string, message: string, ...data of the type }
```

The same type is used for the error of a worksheet, for a finding of the checker and in the log. A type you do not know still
has its `type` and `message`.

| Type | Data | Meaning |
|---|---|---|
| `Workbook.NotFound` | `path` | It does not exist or cannot be reached |
| `Workbook.Locked` | `path` | Another program holds it |
| `Workbook.Corrupt` | `path` | It cannot be read as a workbook |
| `Workbook.PasswordRequired` | `path` | It needs a password and none was given |
| `Workbook.WrongPassword` | `path` | The password does not open it |
| `Workbook.NoRows` | `path` | None of its worksheets chosen for this template has a row |
| `Worksheet.NotFound` | `path`, `worksheet` | The workbook has no such worksheet |
| `Worksheet.InvalidRowFilter` | `path`, `worksheet` | The filter makes no sense, such as an end before its start |
| `Worksheet.NoRows` | `path`, `worksheet` | This worksheet has no row, and others of its workbook under this template do |
| `Worksheet.ColumnNotFound` | `path`, `worksheet`, `column` | The worksheet has none of the columns of a text or image instruction; one finding for each |
| `Worksheet.DuplicateColumn` | `path`, `worksheet`, `column` | Two columns have this header; the first is used |
| `Template.NotFound` | `path` | It does not exist or cannot be reached |
| `Template.Locked` | `path` | Another program holds it |
| `Template.Corrupt` | `path` | It cannot be read as a presentation. On a resume it can also be the unfinished presentation |
| `Template.PasswordProtected` | `path` | It needs a password, which is not supported |
| `Template.InvalidSlide` | `path`, `slide` | It has no such slide |
| `Template.NothingToReplace` | `path`, `slide` | No text and no picture is to be replaced |
| `Template.ShapeNotFound` | `path`, `slide`, `shape` | The slide has no picture shape of this name |
| `Template.PlaceholderNotFound` | `path`, `slide`, `placeholder` | The slide does not hold it (with `fillNotes`, nor do its notes) |
| `Template.Changed` | `path`, `slide` | It was edited during the run and does not fit the unfinished presentation any more |
| `Presentation.Locked` | `path` | The presentation, or the older file of its name, is open in another program |
| `Presentation.FolderNotWritable` | `path` | The folder cannot be created or written to, or it was lost while the worksheet was running |
| `Presentation.OverwritesInput` | `path` | The presentation is also an input of this run |
| `Presentation.UsedByAnotherRun` | `path` | A run that is not over makes the same presentation |
| `Presentation.WillOverwrite` | `path` | A file is there and will be replaced |
| `Picture.LinkUnreachable` | `column`, `status` | The link or the local file cannot be reached |
| `Picture.NotAPicture` | `column` | What is there is not a picture, or one that moves (GIF, animated WebP) |
| `Picture.TooLarge` | `column` | It is larger than `maxDownloadBytes` |
| `Picture.PathNotFull` | `column` | A local path that is not absolute |
| `Picture.CropFailed` | `column` | None of the crops works on it, or its pixels cannot be read |
| `Picture.ProcessingFailed` | `column` | The app failed while it cut or read it, or its image library does not work; the picture itself may be fine |
| `Picture.FallbackNotFound` | `path` | The fallback picture does not exist |
| `Generation.NameMissing` | | The run has no name |
| `Generation.NameTaken` | `name` | A run of this name, or with the same folder, is there, or a deleted one has not stopped yet |
| `Generation.TemplateRepeated` | `path`, `slide` | One template slide is in two mappings |
| `Generation.CheckFailed` | `problems: Problem[]`, `worksheets: CheckedWorksheet[]` | The run was not started |
| `Settings.OutOfRange` | `fields: string[]` | Values that are not allowed |
| `Update.CheckFailed`, `Update.DownloadFailed` | | |
| `Protocol.UnknownMessage`, `Protocol.InvalidBody` | | A mistake of the client |
| `Daemon.DiskFull` | `path` | A disk is full, so this file or folder could not be written. What was saved stays: free space and resume |
| `Daemon.NotWritable` | `path` | The app cannot write to its own folder, though there is room. What was saved stays: allow it and resume |
| `Daemon.Failed` | | Anything unexpected; `message` says what |

The `column` of a `Picture.*` problem is `null` for the fallback picture.
