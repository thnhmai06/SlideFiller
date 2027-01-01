---
title: The database
---

What has to survive a restart, apart from the settings: the runs, their input and how far each job is.

One SQLite database, `Runs/Data.db`, is accessed with EF Core. `WorkflowsDbContext` owns the tables `Workflows` and `Jobs`
and its migrations (`__EFMigrationsHistory_Workflows`). **No SQL in code**: every query, update and delete goes through EF
Core; the one exception is `DatabaseMigrator`'s `PRAGMA journal_mode=WAL`, which has no EF Core API. A schema change is a
**new EF migration in the module that owns the table**: `dotnet ef migrations add <Name> --project
src/Infrastructure/SlideFiller.Infrastructure.<Module> --context <Module>DbContext --output-dir Persistence/Migrations`
(install `dotnet-ef` 11.0.x as a local/scratch tool). Stored values stay plain text and number columns (UTC text timestamps,
JSON text): never switch a property to an EF value converter or a `DateTimeOffset` column without migrating the data.

- `WorkflowStore` extends `BufferedRepository<TKey,TValue>`: `Save` keeps the last value per row, a timer writes the batch
  about every second, `FlushAsync` forces it. A batch that fails is merged back. A save only updates existing rows, so a
  late write cannot bring back a deleted one. `AddAsync`, the deletes and `SaveNowAsync` are written before they return.
- `StateCodec` (System.Text.Json, enums as strings, plus every `JsonConverter` registered in DI) is the only serializer of
  the input of a run and the state and error of a job. `fixtures/golden` pins the stored shapes.
