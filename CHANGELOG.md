# Changelog

What users notice in each version. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- The log of a run says more precisely what happened: which column stands in for a missing one, which crop was used and
  why one failed, and whether a picture was downloaded ahead or reused from another row. A face detection that does not
  work is one warning for the worksheet.

### Fixed

- On Windows, pictures are cropped around the face and the eyes again when the folder of SlideFiller has letters with
  accents in its path, such as `OneDrive\Máy tính`. This needs Windows 10 1903 or later.
- On Linux, SlideFiller also starts for a user who has no `~/.local/share` folder yet.

## [2.0.0-beta.4]

### Added

- The website has a page of [acknowledgements](https://thnhmai06.github.io/SlideFiller/acknowledgements/) with the projects that
  SlideFiller is built on and their licenses.
- **About** lets you choose the update channel: **Stable** for finished versions only, or **Pre-release** for the
  pre-releases too. A label beside the current version tells which of the two it is.
- The About window has buttons for GitHub Sponsors and Ko-fi, and links to the documentation and the
  [About page](https://thnhmai06.github.io/SlideFiller/about/).
- The slide preview zooms to any whole percent from 50% to 400%, by a slider or by typing it. A notch of the wheel is
  25%.
- **Save** in the slide preview saves the picture of the slide as a PNG file.
- **Settings > Diagnostics > Export logs** saves the logs of the app and of every run in one file, to attach to a bug report.
- SlideFiller has a [home page](https://thnhmai06.github.io/SlideFiller/), with a download page for every system and both
  update channels. The user guide moved under it, to `/docs/`, and its old addresses lead there.
- Progress also shows the next rows whose pictures are being downloaded or cropped ahead, as processing and then as
  waiting for their turn.

### Changed

- Every cell is now plain text in a template. **Templates that used lists or JSON fields have to be changed:**
  - `{{#Skills}}…{{/Skills}}` shows its part once when the cell has content. It no longer splits the cell at commas and
    repeats, so write the items in the cell the way the slide should show them.
  - `{{{Address.City}}}` no longer reads a field of a JSON cell. Give the field a column of its own.
  - `0` and `FALSE` count as content. Clear the cell to hide a part.
- A placeholder name can have a dot, such as `{{{S.T.T}}}`, or start with a sign, such as `{{{#STT}}}`.
- The Vietnamese app uses everyday words: *file dữ liệu* for workbook, *trang tính* for worksheet, *file trình chiếu*
  for presentation, *chỗ điền* for placeholder and *khung ảnh* for picture shape. The tips of **Anchor** and **Pivot** say in plain words what the numbers do.
- On Linux with Wayland, scrolling and motion follow the refresh rate of the screen. Before, the window was drawn 60 times
  a second on every screen, and scrolling juddered on a faster one.
- A crash of the app pauses the runs and saves them. Before, they kept running in the background.
- For scripts and other clients: `serve` stops when its standard input ends. `serve --detached` keeps it running. The daemon
  no longer stops after five minutes without a client.
- For scripts and other clients: `generation.compile` is now `generation.check`, and its problem `Generation.CompileFailed` is
  now `Generation.CheckFailed`. `document.template.previewSlides` is gone: the
  [slide renderer](https://slidefiller.docs7.io/protocol/slide-renderer) draws the slides.
- A run needs less memory, above all with many slides or a template slide of many shapes, and with such templates it is
  also faster. A template file that is changed while a run is at work is read again only after the run has paused.
- After a crash, the app shows the slides that were already made, also those not yet saved, and keeps them when the run
  goes on.
- A value takes the format of the first letter of the placeholder's name. Before, a placeholder with several formats shared them
  out over the value, and the format of the braces counted too.
- A placeholder without a column stays on the slides as you wrote it, also in a part that shows or hides. A part whose name
  has no column keeps its opening and closing and shows what is between them. Before, what stood in a part could disappear,
  and the log said nothing of it.
- A placeholder broken over two lines or two paragraphs is ordinary text and stays on the slides.
- After **Run** is clicked, nothing above it can be changed until the run has started or was refused. Sections still open
  and close, and previews can still be looked at.
- **User guide** in the app is called **Documentation**, and opens it at its new address.
- The documentation is written anew, with a page for every part of the app, numbered pictures, short films and the changelog.
  Old addresses lead to the new pages.
- **Report an issue**, before **Report a bug**, opens a form with your version and system filled in.
- **Close to tray**, on macOS **Close to Dock**, is off by default, so closing the window quits the app and pauses the runs. It stays
  on if you changed a setting under **Appearance** in an earlier version.
- **Add template file** lists the template files of the run that still have a free slide, so using another slide needs no file dialog.
- The lists of **Add workbook** and **Add template file** show the folder of each file.
- Each preview appears as soon as it is drawn, not when all are done, and only the slides you are looking at and the ones next
  to them are drawn. **Slides drawn at once** in **Settings > Preview** sets how many at a time, 2 by default.
- A slide that cannot be drawn says *No preview*.
- The preview also zooms by pinching and double-clicking.
- When the network is lost, the slides made so far are saved at once, before the run waits for the network.
- Messages put the names of files and folders in quotation marks, and the names of tabs, steps and buttons in italics.
- All data of the app is in its data folder, also that of the web view, so quitting the app and deleting the folder
  deletes all of it.
- The file properties of the app name its publisher and copyright on Windows and macOS, and its menu entry on Linux has a
  description.

### Fixed

- A cell with a comma no longer prints `System.Collections.Generic.List…` when a text box has both `{{{Address}}}` and
  `{{#Address}}` or `{{^Address}}`.
- In the dark theme, the frames around cards, menus and dialogs show again.
- Removing slides from the template file while **Preview** is open no longer leaves the window blank. Preview goes to the
  last slide left, and closes when none is left.
- When a part of the app cannot be shown, the window says that the runs are not affected and offers **Reload** and
  **Export logs**, which holds the error, instead of staying empty.
- With **Fill notes** off, the columns chosen for placeholders in the notes are left out of the check of a run.
- Unlocking a workbook while the connection is lost says so, instead of calling the password incorrect.
- A run that started just as the connection was lost is no longer taken for one that did not start.
- After a workbook is removed with no other one near it, the focus goes to the button that adds workbooks.
- The package of macOS says that it needs macOS 14 or later.
- On macOS, a second click on **Add workbook** or **Add template file** closes its list.
- In a low window, the buttons at the bottom of **Settings** and **About** are no longer cut off.
- In a low window, the parts of New that scroll away no longer show above the pinned headings.
- On a Mac with an Intel processor, BMP pictures are read and pictures are cropped around faces. Both failed unless `libavif`
  from Homebrew was installed.
- The log of the app no longer has the link of a Google Drive picture that could not be opened.
- Pausing, resuming, stopping and starting a run with many thousands of worksheets takes about a second or a few, not
  minutes. Closing the app during such a run no longer leaves SlideFiller busy in the background for minutes.

## [2.0.0-beta.2]

### Added

- A user guide in English and Vietnamese, with a first run to follow, every setting, and the cause and remedy of every error
  and warning. The book icon at the top of the app opens it.
- BMP and HEIC pictures, such as photos from an iPhone, are accepted. They go into the presentation as PNG.
- **Copy to…** in New gives the data and the replacements of one template slide to others of the run.
- A workbook that several template slides use is read once, and its password is asked for once.
- New has a search for template slides and one for workbooks.
- Each template slide of a run has a log of its own: its file, and a summary once its worksheets are finished. The log of the run
  no longer lists every worksheet.
- Each package has the licenses of the libraries it contains, in `THIRD-PARTY-NOTICES.txt`.

### Changed

- New starts with the template. Each template slide has its own workbooks, worksheets and replacements, and several template
  slides can use the same workbook in one run.
- Presentations are saved in a folder for each template: `TeamCard/Staff/Design.pptx` instead of `Staff/Design.pptx`.
- Progress and Results show the template slides of a run, with the workbooks under them.
- A new run is named after its first template instead of its first workbook.
- What you open in New, Progress and Results is scrolled into view, and lines at the side show how far each open level reaches.
- The app is fully portable: settings, runs, logs and the draft in New are in a folder beside it, and stay there when it updates.
  To move SlideFiller to another place or computer, move both. Where it cannot write beside itself, it says so and does not
  start. Settings and runs of 2.0.0-beta.1 are not taken over; they stay in the folder that version used.
- The English texts of the app say more precisely what they mean. *Replacement picture* is now *Alternative picture*, *Crops* are
  *Crop methods*, and *Choose* in Progress and Results is *Select*.
- GIF files and animated WebP or HEIC files are no longer accepted as pictures.
- Runs with pictures are faster, and presentations with photos are smaller. The quality of the pictures is the same.
- Runs with text only are faster, the short ones most, and long worksheets need much less memory.
- A workbook with thousands of worksheets opens and scrolls without long stops, and so does searching them in New.
- The pictures of the template's slides are drawn faster, and each appears as soon as it is ready.
- The app needs much less processor time to show a run at work.
- The log tells every step on a line of its own: which column was blank, which one came next, each new try of a download, how a
  picture was cropped, and a summary at the end of each row, worksheet and run.
- A warning now always means that the result is not what you set up. A second column that steps in no longer gives one. A
  placeholder or picture that no column fills does, and so does a placeholder without a column.
- The log no longer holds links or paths of pictures, only the names of their columns. Its times and numbers look the same on
  every computer.
- The log of the app itself is shorter and no longer starts with a warning on a new computer.
- Pictures from links are downloaded faster: up to 8 at once instead of 4.
- JPEG and PNG pictures are cropped as PowerPoint does it: **Crop** in PowerPoint shows the part that was cut off, and can move
  it. To remove that part from the file, use **Compress Pictures** in PowerPoint.
- The steps in New are now called *Template*, *Data*, *Replace Text*, *Replace Pictures* and *Output*.
- **About** no longer shows the folder and the log file of the app. Look in **Settings** for the folder and the log.
- **Run** glows when the run is ready to start. After a click it is off, and a light goes around the bar until the run has started.
- For a picture, the app suggests the columns with a word such as *photo*, *link* or *ảnh* in their name first.
- In the previews, a slide shimmers until its picture is ready. One that cannot be drawn stays blank, with only the frames
  of its pictures.
- Any key skips the opening animation.
- **Turn off motion** in the settings makes everything change at once. Only the opening animation and the logo still move.
- The credits in **About** name who did what in this version: author, developer, UI/UX and logo.

### Fixed

- Runs with hundreds of pictures from Google Drive no longer lose them because Google Drive refuses to open more of its pages.
- *What's new* in **About** opens under its title instead of beside it.
- **Choose** stays beside the save folder when a message is shown under it.
- A long column name stays inside its frame.

## [2.0.0-beta.1]

### Added

- One run can use several workbooks and several template slides.
- Workbooks can also be `.xls`, `.xlsb`, `.xltx`, `.csv` and `.tsv`, and workbooks with a password can be opened.
- Results can be saved as `.ppsx`, which opens as a slide show.
- Placeholders are filled wherever you can type on a slide: also in tables, SmartArt graphics and the titles of charts.
- The speaker notes are kept on every slide, and their placeholders are filled when you ask for it.
- You can choose which rows of a worksheet to use: all of them, a range, or one of several equal parts.
- When no picture link of a row works, a picture you choose for all rows is used.
- A picture can be cropped around the eyes, the nose or the mouth, besides the whole face.
- Before a run starts you see every file it will make and everything that stands in the way, all at once.
- You can change the order of runs and files while they work. What is higher in the list goes first.
- Two windows can be open at the same time and show the same work.
- Each run has a name you give it. A name can be used again once the run of that name is deleted.
- Before a run starts you are told about columns, picture shapes and placeholders your choices name but the files do not have, and about columns with the same header. A column is not reported while another one you chose for the same text or picture is there.
- Results and messages refer to a row by its number in the worksheet, also when only some rows are used.
- A run shows how many rows each worksheet has from the start, also for worksheets that are still waiting.
- Release notes now come with the date and the size of the update.
- The app has a new look.
- What you set up in New is kept when you close the app. Passwords of workbooks are not.
- Closing the window keeps the app in the system tray, on macOS in the Dock, while runs go on. The title of the
  window now shows how far they are, as the taskbar does.
- A notification tells when a run is finished and when something in it goes wrong. Click it to open the run.
- Quitting while runs are at work pauses them and saves what is done, without a question. Resume them the next time.

### Changed

- The app is now called SlideFiller. It was SlideGenerator.
- The app is in English when you open it for the first time. Change the language in Settings.
- A file goes on after its last slide after a pause, an error, a restart or a crash. You can edit it in PowerPoint while it
  is paused. If it was deleted, it is made again from the first slide.
- While a run is paused its workbook is closed, so you can edit it in Excel and then resume. The new content is used from
  the next slide on.
- A presentation is in the save folder under its own name from the first save on and grows there. An older file with the
  same name is replaced at that first save. When you stop or delete a run, the finished slides stay.
- Settings can be changed while files are being made, and a new number of files at a time applies at once.
- Cells are read as Excel shows them, with their date and number formats.
- The app is one portable package, and its data is kept in your user folder, so an update does not touch it.
- Errors say what is wrong and with which file, for example that a workbook is open in another program.
- Pictures keep their own resolution. They are only cut to the shape of their frame, so presentations are larger.
- Pictures are stored as PNG and never compressed with loss again. The camera, the time and the place a photo tells are left out.
- Presentations with many large pictures need much less memory.
- When the network is lost, pictures are not given up: the row waits and goes on by itself once the network is back. Pausing
  and stopping work while it waits.
- A Google Drive folder that cannot be read for a moment is tried again.
- A full disk is reported as such, with what could not be written. Free some space and resume.
- Everything the app stores is in one folder, sorted into `Settings`, `Runs`, `Previews` and `Logs`. Runs and settings of
  earlier builds are not moved there.
- A damaged database no longer stops the app: it is deleted with its runs, and a new one is made. Finished presentations
  stay. A run that cannot be read is left out and the others are there.
- A settings file that cannot be read is no longer overwritten. One with a mistake in it is replaced by the defaults.
- Downloads, logs and unfinished work of runs that no longer exist are removed when the app starts.

### Deprecated

### Removed

- Workbooks with macros (`.xlsm`) are no longer accepted. Save them as `.xlsx` first.
- Runs, settings and exported configurations of SlideGenerator 1.x are not carried over.
- What you set up in New can no longer be exported to a file or imported from one.

### Fixed

- 16-bit, grey and CMYK pictures, and pictures with their own colour profile, keep their colours. A 16-bit picture no
  longer turns white.
- A file that is not a picture and a picture that cannot be cropped are told apart, and the log of the run says why.
- When one way to cut a picture fails, the next one you chose is used. An error of the app is told as that, not as a picture
  that is wrong.
- A cell with an Excel error such as `#N/A` counts as blank: the next column you chose is used, and the error is never
  written on a slide.
- The log says which column each text came from. A text that no column gives stays empty and is counted as a warning.
- A row whose picture columns are all blank is told in the log and counted as a warning.
- When the app cannot write to its own folder the file stops and says so. Allow it and resume.

### Security

- Only your own user account can connect to the part of the app that makes the files. It no longer opens a network port.
- A workbook can point to pictures on your computer only when you allow it for that run.

## Older versions

The notes of SlideGenerator 1.1.0 and earlier are on [GitHub Releases](https://github.com/thnhmai06/SlideFiller/releases).
