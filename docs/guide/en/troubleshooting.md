---
title: Troubleshooting
sidebar_position: 7
---

This page explains every message of the app about files and runs, and what to do. Press <kbd>Ctrl</kbd>+<kbd>F</kbd> in your browser and type a few words of the message to find it. File and worksheet names here are examples, so type the rest of the sentence.

| Type | Meaning |
|---|---|
| **Problem** | The run can't start. You have to fix it first |
| **Error** | A worksheet stopped partway. The other worksheets continue, and the slides already made are kept. Fix the cause, then click **Resume** on that worksheet |
| **Warning** | Nothing is stopped, but some slides might be missing content |

Messages that appear only next to a box or in one part of the app are explained on the page about that part, under [Usage](features/index.md).

## Workbook {#workbook}

### Cannot find "Staff.xlsx" {#workbook-notfound}

The workbook was moved, renamed, or deleted, or it's on a drive that isn't connected. Put the file back. If you're still setting up, you can also remove it and add it again from its new place.

### "Staff.xlsx" is open in another program {#workbook-locked}

Usually Excel has the file open. Close it there. If you don't see it open anywhere, a sync or backup program might be using it, so wait a moment.

### Cannot read "Staff.xlsx" {#workbook-corrupt}

The file is damaged, or its extension doesn't match its content. Open it in Excel and save it again as `.xlsx`.

### "Staff.xlsx" needs a password {#workbook-passwordrequired}

In **New**, enter the password when the app asks. If a run is in progress, the file got a password after you set up the run: remove the password, then resume.

### The password for "Staff.xlsx" is no longer correct {#workbook-wrongpassword}

The password was changed after the run started. Set the old password again and resume, or create a new run.

### "Staff.xlsx" has no rows to use {#workbook-norows}

No worksheet has data, or your choice in step 2 leaves no rows. Check your selections and **Rows to use**. The row of column names doesn't count.

## Worksheet {#worksheet}

### Cannot find worksheet "Design" in "Staff.xlsx" {#worksheet-notfound}

The worksheet was renamed or deleted after you set up the run. Give it its old name again.

### The rows chosen in "Design" are not valid {#worksheet-invalidrowfilter}

In **Rows to use**, the first row must be 1 or more and not greater than the last row. With **Parts**, the number of the part can't be larger than the number of parts.

### "Design" has no rows to use {#worksheet-norows}

A warning. The worksheet is empty, or the range you chose is outside the data. The app creates no file for it, and the other worksheets aren't affected.

### The worksheet has no column "Name" {#worksheet-columnnotfound}

A warning. Step 3 or step 4 uses a column that this worksheet doesn't have, and it doesn't have the other columns you assigned to the same place either. Text is left empty, and a picture is the alternative picture or the picture on the template. Correct the column name in the workbook, or choose another column.

### Two columns are named "Name", the first is used {#worksheet-duplicatecolumn}

A warning. If you meant the second column, rename one of the two.

## Template {#template}

### Cannot find template "TeamCard.pptx" {#template-notfound}

The template file was moved, renamed, or deleted. Put it back. The run needs this file until the last slide.

### Template "TeamCard.pptx" is open in another program {#template-locked}

Close the file in PowerPoint.

### Cannot read template "TeamCard.pptx" {#template-corrupt}

The file is damaged or isn't a presentation. Open it in PowerPoint and save it again.

### Template "TeamCard.pptx" is password-protected {#template-passwordprotected}

SlideFiller can't open presentations that have a password. Remove the password in PowerPoint under **File > Info > Protect Presentation**.

### Template "TeamCard.pptx" no longer has slide 3 {#template-invalidslide}

The slide you chose was deleted. Restore that slide, or choose another slide in step 1.

### Nothing on the template slide would be replaced {#template-nothingtoreplace}

Every slide would be the same. Assign at least one column in step 3 or step 4. If you already did, the names might no longer match the slide: check the warnings in those steps.

### The template slide has no picture shape "Photo" {#template-shapenotfound}

A warning. The picture was renamed or deleted in the template file. Choose the picture again in step 4.

### The template slide has no placeholder "Name" {#template-placeholdernotfound}

A warning. The placeholder was renamed or deleted in the template file. The text of its column won't appear anywhere.

### Template "TeamCard.pptx" was changed {#template-changed}

The unfinished presentation was started with another version of the template, and new slides no longer fit into it. Restore the old template file and resume, or stop this run and create a new one.

## Presentation {#presentation}

### "Design.pptx" is open in another program {#presentation-locked}

The file being created, or the old file about to be replaced, is open in PowerPoint. Close the file.

### Cannot write to the save folder {#presentation-foldernotwritable}

The folder is on a drive that isn't connected, or you don't have permission to write to it. Connect the drive again, or choose a folder in your user folder.

### "Design.pptx" is also a template of this run {#presentation-overwritesinput}

The run would overwrite one of its own input files. Choose another save folder.

### Another run is creating "Design.pptx" {#presentation-usedbyanotherrun}

A run that isn't finished, perhaps paused or failed, also writes to this file. Wait for it to finish, or stop it in **Progress**. A failed run is in **Results**: resume it or delete it there. You can also choose another save folder.

### Replaces "Design.pptx" {#presentation-willoverwrite}

A warning. The save folder already has a file with this name. That file is lost as soon as the first slides are saved. To keep it, choose another folder.

### Path too long {#path-too-long}

A warning on Windows. The path is longer than 259 characters, so PowerPoint might not open the file. Choose a save folder with a shorter path.

## Pictures {#pictures}

The slide is still made, with the next usable column, the alternative picture, or the picture on the template. The log gives the reason in brackets, after the name of the column. If another column has a usable picture, that's all. If not, you get a [warning](#picture-missing).

### It cannot be reached, or error 404 {#picture-linkunreachable}

The number, if there is one, is the response code of the website. 404 means the picture isn't there. 401 and 403 mean you have to sign in or aren't allowed to see it. Open the link in a private window of your browser: if you don't see the picture, SlideFiller can't get it either. For Google Drive, share the file with anyone who has the link. For a path on your computer, this message means the file is gone or can't be opened.

### Not a picture {#picture-notapicture}

The link leads to a web page instead of the picture itself, or the cell holds only text. Use the address of the picture. GIF files and animated WebP or HEIC pictures aren't accepted either: save them as PNG or JPEG. If the cell holds a path on your computer, turn on **Allow pictures from this computer**.

### The picture is too large {#picture-toolarge}

The file is larger than **Maximum picture size (MB)** in the [settings](features/settings.md#downloads). Raise the limit or use a smaller file.

### Not a full path {#picture-pathnotfull}

The cell holds a path such as `photos\laura.jpg`. Write the whole path, for example `D:\photos\laura.jpg`.

### The picture cannot be cropped {#picture-cropfailed}

The file is damaged, or no crop method found anything to hold on to, such as a face. Add a crop method of the type **Region** at the end of the list. It works for every picture.

### The app failed while processing the picture {#picture-processingfailed}

The fault is in SlideFiller, not in your picture. If the app found another way, the slide still has its picture. [Report the bug](faq.md#bug-reports) and include the log.

### Alternative picture not found {#picture-fallbacknotfound}

The file you chose as **Alternative picture** is gone. Rows without a usable picture keep the picture on the template. Choose the file again.

### "Photo" kept the template picture, or used the alternative picture {#picture-missing}

No column had a usable picture in this row. It's a warning, even when all the columns are blank. The lines above it say why each column failed.

## Text {#text}

### Left empty {#texts-missing}

No column of the placeholder has text in this row, so that place on the slide is empty. The lines above say whether the cells are blank or have an Excel error such as `#N/A`. Fill the cell, fix the formula, or assign another column as a backup. If the text is allowed to be missing, put it in a [section that shows or hides based on the data](features/prepare/template.md#conditional-text) with the same name: a blank cell then gives no warning. Inside a block with another name, a blank cell still gives a warning every time that block is shown.

### Stays as written on every slide {#placeholder-unbound}

The template slide has a placeholder without a column, so every slide shows it as you wrote it, such as `{{{Name}}}`. A part with such a name keeps its opening and closing and shows what is between them. A warning, once for each file. Assign a column to it in New, or remove it from the template file.

### Links to other slides of the template are not in the new file {#slide-links-removed}

A warning, once for each file. The template slide has links or buttons that lead to other slides of the template file. Those slides aren't in the file you create, so the links are removed. Links to websites stay.

## Start of a run {#start-of-a-run}

### The run has no name {#generation-namemissing}

Enter a **Run name** at the top of the page.

### There is already a run named "Staff" {#generation-nametaken}

Choose another name, or delete the old run in Progress or Results. Capital and lowercase letters count as the same.

### Slide 1 of "TeamCard.pptx" is used twice {#generation-templaterepeated}

Two template slides of the run use the same file and the same slide. Choose another slide in step 1, or remove one of them. To fill one slide from several workbooks, add all of them in its step 2.

### Some worksheets cannot be created {#generation-checkfailed}

Something changed since the last check, so the run didn't start. Step 5 shows which worksheets are affected and why.

## The app {#the-app}

### SlideFiller cannot save in its current location {#cannot-save-here}

This screen appears instead of the whole app. SlideFiller keeps its data right next to itself, and it isn't allowed to write where you put it. Move the app to a folder of your own, for example in your user folder, and open it again from there. On macOS, use Finder to move **SlideFiller** out of the folder you just extracted.

### Drive C: is full {#daemon-diskfull}

There's no room left for the presentation, or for the pictures waiting to be added to it. The app says which. Free some space on the drive, then resume.

### The app cannot write to its own folder {#daemon-notwritable}

SlideFiller keeps its data in a [folder next to the app](install.md#data) and isn't allowed to write to it. Check the permissions of the folder, and whether a security program blocks the app.

### Something unexpected went wrong {#daemon-failed}

An error nobody foresaw. Resume to try again. If it happens again, copy the log and [report the bug](faq.md#bug-reports).

### The app and its service are different versions {#protocol-unknownmessage}

SlideFiller has a part that runs in the background, and after an update it's still the old one. Quit the app (from the tray, or with Cmd+Q on macOS) and open it again. If that doesn't help, restart your computer.

### A setting is out of range {#settings-outofrange}

A number in the settings is too small or too large. The box says which, and gives the smallest number you can enter if yours is too small.

### Cannot check for updates {#update-checkfailed}

GitHub can't be reached. Check your network connection and the [proxy](features/settings.md#proxy).

### Cannot download the update {#update-downloadfailed}

The connection broke off during the download. Try again in **About**, or [update manually](features/about.md#update-problems).

### The app could not show this screen {#screen-crashed}

A part of the app failed. Your runs are not affected. Click **Reload** to continue. If it happens again, click
**Export logs** and [report the bug](faq.md#bug-reports), with what you did just before.
