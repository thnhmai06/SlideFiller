---
title: Common changes
---

Each list names the places a change has to reach. A test fails when you forget most of them; the ones without a test are
marked.

## Add a request or an event

A client sees it, so the contract comes first.

1. Write the record of the body and the answer in `src/SlideFiller.Protocol/Contract/`.
2. Add one line to `MessageCatalog`. The name is `module.action` and is never derived from the type.
3. For a request, add a route in `src/Hosts/SlideFiller.Hosts.Server/Routes/`. It turns the body into a Mediator message and
   the answer back. For an event, translate the internal event in `EventRelay`.
4. Add the internal message in `Messages/` of the Application module that owns the work, and its handler in `Handlers/`.
   A handler makes one call into an object or a port.
5. Add an example to `tests/fixtures/protocol/`.
6. Describe it in [the protocol](/protocol), in the same commit: a request on the page of its module under
   `requests/`, an event in `events.md`. No test checks this.
7. Add it to `DaemonClient` for C# clients, and to `clients/desktop/src/daemon/contract.ts` for the app.

See [The server](/daemon/server).

## Add a problem

A problem is an expected failure with a name and data. The daemon holds no text for users, so the words are in the app.

1. Add the record to the `*Problem` type of the module it belongs to, with an English `Message` for the log.
2. Name it in `ProblemNames` (the wire), and in `ProblemJsonConverter` when it can be the error of a job (the stored error).
3. Add an example to `tests/fixtures/protocol/problems.json`, and a row to the table in
   [Errors and problems](/protocol/problems).
4. Add its type to `contract.ts`, and its texts to `src/i18n/en/problems.ts` and `src/i18n/vi/problems.ts`.
5. Explain it to users in `troubleshooting.md` of the documentation, in both languages. The test of the site fails until you
   do.

See [Problems](/architecture/problems).

## Add a setting

1. Add it with its default to `Setting` and to `SettingPatch` in `Domain.Settings`, and check its range in `Setting.cs`.
2. Add it to the wire: the settings record in `Contract/`, `WireModels`, the examples and
   [the page of the settings](/protocol/requests/settings).
3. Add it to `Settings` in `clients/desktop/src/daemon/contract.ts`, and show it in
   `clients/desktop/src/features/settings/` with its texts in both languages.
4. Add it to the page about the settings in `docs/guide`, in both languages. No test checks this.

A preference of the app alone, such as the theme, does not belong to the daemon. It goes into `services/preferences.ts`.

## Change a table of the database

Write an EF migration in the module that owns the table, never SQL. The tool is not part of
the repository: install it once with `dotnet tool install --global dotnet-ef --version "11.0.*"`.

```bash
cd daemon
dotnet ef migrations add <Name> \
  --project src/Infrastructure/SlideFiller.Infrastructure.Workflows \
  --context WorkflowsDbContext \
  --output-dir Persistence/Migrations
```

The input of a run and the state of a job are stored as JSON. When you change their shape, runs of an older version still
have to be read: `tests/fixtures/golden` holds the stored shapes. See [The database](/daemon/database).

## Change the app and the guide

The pictures in the guide are taken by a script, so do not edit them by hand. After a change people can see, build the
daemon and run `bun run shots` in `clients/desktop`. See [the README of the site](https://github.com/thnhmai06/SlideFiller/blob/main/web/README.md).

If users will notice the change, add a line under `[Unreleased]` in [CHANGELOG.md](https://github.com/thnhmai06/SlideFiller/blob/main/CHANGELOG.md).
