---
title: "Workflows: a queue of independent jobs"
---

The queue that runs the jobs of every run. [The queue](/daemon/workflows/queue) tells which job runs when, and
[Statuses and commands](/daemon/workflows/statuses) what a user can do to one.

The model lives in `Domain.Workflows`; the live objects and the executor in `Application.Workflows`. The live `Workflow`
and `Job`/`Job<TState>` have the **same names** as their Domain models (another namespace) and wrap them as `Model`. The
setters of the models are `internal`: only `Runtime` writes a status, an order or an attempt.

- **`Runtime`** (singleton) is the only registry of live runs and the only thing that starts, interrupts and orders jobs.
  One lock covers the queue, the statuses and the executions, and nothing is awaited inside it. Events are published and
  changes handed to the store inside it, so their order is the order of the changes. For the same reason a publisher only
  queues. A run can have 20,000 jobs, so a command on many of them works out the run once and not for each: `Change`
  notes the run, and `TouchChanged` works out its status, warnings and place after the last job.
- **`Job.RunAsync(ct)`** returns `null` when the work is complete or the `Problem` that stopped it. It continues from
  `State`, whoever calls it and whatever happened before. `SaveAsync(state, warnings)` stores where to go on, `Show` is
  for live progress only. `StoreAsync` stores a state without telling it, for what only matters if the process dies.
  `DiscardAsync` drops the unfinished work of a stopped job, and `RecoverAsync` puts right at start-up what a process that
  died left half done.
- **`Workflow`** adds its jobs in its constructor from its stored input, so the same input gives the same jobs.
  `OnIdleAsync(over)` runs when none of its jobs is at work, `LogOf(job)` places a job in the log, and `LogFailure`
  decides on which level a problem is written. `Groups` says how many groups its jobs form, for the first and the last line
  of the log, and `LogEnded(job)` runs whenever a job is over, so that a run can tell of a group that is finished.

## Names

There are no ids. A run is known by its name and a job by its name inside its run; the workflow module sees only strings.
One rule, `Naming.Names` in `Shared`, tells names apart (NFC, ignoring case), and `Naming.FolderName` names the log and
cache of a run. A name whose folder form is taken is refused, and it is free again only when the old run has stopped and
its row, log and folder are gone. `IWorkflowStore` drops the buffered writes of what it deletes, and `Job.Announce`
publishes nothing once the job has left, so nothing late reaches a new run of the same name. `Generation` names a job
`{template name}/{workbook name}/{worksheet name}` and keeps the parts in its `PresentationPlan`; the job name is never
parsed. A run stored by a build without template names cannot be read: it is skipped at start-up with a log line, no
client sees it, and a new run of its name replaces its rows.
