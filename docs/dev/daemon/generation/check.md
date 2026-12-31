# The check before a run

`Checker` answers what a run would make and what is in the way, before anything is made.

`generation.check` opens every workbook and template of the request once and reports every finding (`Checker`): one
`CheckedWorksheet` per mapping × worksheet, with the presentation path, the number of rows, the problems that block and the
warnings, and beside them the problems of the whole run (`Generation.NameMissing`, `Generation.NameTaken`, and
`Generation.TemplateRepeated` for a slide that is in two mappings).
`generation.run` checks again, starts nothing when there is a problem (`Generation.CheckFailed`, with both lists),
and else starts one `GenerationRun`. Runs are started one at a time (`Generator`), so two requests cannot take the same
run name or presentation name.

- The presentation is `{saveFolder}/{template name}/{workbook name}/{worksheet name}{ext}`. A template is named after its
  file, with `- slide {n}` when the run fills several slides of that file (`TemplateNames`); workbook and worksheet names
  are unique inside their template only. Only presentations whose names give the same
  path after forbidden characters are replaced are numbered. A file already there is the warning
  `Presentation.WillOverwrite`, never a reason for a new number.
- A worksheet without rows beside others that have some is a warning and gets no job. A workbook is judged under each
  template on its own.
- A run that is `Pending`, `Running`, `Paused` or `Failed` owns its presentation names, because it may go on.
- What can only be found later, such as a workbook that is open in Excel when the job starts, becomes the error of the
  job.

## Who tells what in the log

A group of jobs (`Workflow.Groups`) is a template slide here. Each line of the log is on the level it is about. The run tells
of its start, pauses, network and end; the template slide of its file and, once all its worksheets are over, of
`Template.Done`; the workbook of its file; the worksheet of its own work. A template or workbook that many worksheets use is
told of once for each attempt, whether it was opened or failed. The worksheets that failed with it have the problem as their
error, but no line of their own.

The input of a run (`GenerationInput`) is stored with it, so later changes to a form do not touch it.
