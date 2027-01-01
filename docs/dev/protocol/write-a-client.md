---
title: Make a presentation from your own program
---

In this tutorial you write a small client, in Python or in C#, that asks the daemon to make a presentation and waits until it
is done. The desktop app uses the same messages, so you can go on from here to anything it does.

Before you begin you need:

- The .NET SDK, to run the daemon from this repository. See [Build and run](/getting-started/build-and-run).
- For the client in Python, version 3 on Linux or macOS. It speaks to a Unix socket, so on Windows take the one in C#.

## Start a daemon to play with

Give the daemon a pipe and a data folder of its own, so that your runs do not mix with those of the app. On Linux and macOS:

```bash
export SLIDEFILLER_USER_PATH=/tmp/slidefiller-play
cd daemon
dotnet run --project src/SlideFiller.Daemon/SlideFiller.Daemon.csproj -- serve --pipe play
```

On Windows, in PowerShell:

```powershell
$env:SLIDEFILLER_USER_PATH = "$env:TEMP\slidefiller-play"
cd daemon
dotnet run --project src/SlideFiller.Daemon/SlideFiller.Daemon.csproj -- serve --pipe play
```

It runs until you press Ctrl+C. Leave it running and open another terminal for the client.

## Get the files

Take [`Staff.xlsx`](https://github.com/thnhmai06/SlideFiller/blob/main/docs/guide/samples/Staff.xlsx) and [`TeamCard.pptx`](https://github.com/thnhmai06/SlideFiller/blob/main/docs/guide/samples/TeamCard.pptx), the samples of
the user documentation, and put them in a new folder. Run the clients from that folder. The worksheet *Design* has four rows.
The slide has the placeholders `{{{Name}}}`, `{{{Role}}}`, `{{{City}}}` and `{{{Email}}}`, and a picture named *Photo*.

## Write the client in Python

Save this as `client.py` in the same folder. It uses only the standard library:

```python
import itertools, json, os, socket, sys

pipe = socket.socket(socket.AF_UNIX)
pipe.connect(os.path.join(os.environ.get("TMPDIR", "/tmp"), "CoreFxPipe_play"))
stream = pipe.makefile("rb")
ids = itertools.count(1)
events = []

def read():
    header = stream.read(4)
    if len(header) < 4:
        raise EOFError("the daemon closed the connection")
    return json.loads(stream.read(int.from_bytes(header, "big")))

def send(message, body):
    request = {"jsonrpc": "2.0", "id": next(ids), "method": "send", "params": [message, body]}
    data = json.dumps(request).encode()
    pipe.sendall(len(data).to_bytes(4, "big") + data)
    while True:
        answer = read()
        if "id" not in answer:
            events.append(answer["params"])  # an event may come before the answer
        elif "error" in answer:
            raise RuntimeError(answer["error"]["data"])
        else:
            return answer["result"]

workbook, template, folder = map(os.path.abspath, sys.argv[1:4])
request = {
    "name": sys.argv[4],
    "saveFolder": folder,
    "presentationType": "Pptx",
    "allowLocalPaths": False,
    "recipe": {
        "mappings": [
            {
                "sources": [{"workbook": {"path": workbook}, "worksheet": "Design"}],
                "template": {"path": template, "slide": 1},
                "texts": [
                    {"placeholders": [name], "columns": [name]}
                    for name in ("Name", "Role", "City", "Email")
                ],
                "images": [],
                "fillNotes": False,
            }
        ]
    },
}

# What would be made, and what is in the way?
check = send("generation.check", request)
for worksheet in check["worksheets"]:
    print(worksheet["presentation"], worksheet["rows"], "rows")
    for finding in worksheet["problems"] + worksheet["warnings"]:
        print("  ", finding["type"], finding["message"])
for problem in check["problems"]:
    print(problem["type"], problem["message"])
if check["problems"] or any(worksheet["problems"] for worksheet in check["worksheets"]):
    sys.exit("not started")

run = send("generation.run", request)["run"]
while True:
    name, body = events.pop(0) if events else read()["params"]
    if name == "run.worksheet.changed" and body["run"] == run:
        print(body["worksheet"]["status"], body["worksheet"]["current"], "of", body["worksheet"]["total"])
    if name == "run.changed" and body["run"]["name"] == run:
        if body["run"]["status"] in ("Complete", "Failed", "Cancelled"):
            print("The run is", body["run"]["status"], "with", body["run"]["warnings"], "warnings")
            break
```

Run it:

```bash
python3 client.py Staff.xlsx TeamCard.pptx out "Staff 1"
```

## Write the client in C#

`DaemonClient` in `daemon/src/SlideFiller.Client` does the framing and has a method for every request. `ConnectAsync`
connects to a daemon that runs, and `ConnectOrStartAsync` calls your code to start one when none does. It is not published as
a package, so reference it and the types of the messages as projects. Make a console app in the folder with the samples, and
put the path of your clone in place of `<clone>`:

```bash
dotnet new console --name StaffCards --framework net11.0
dotnet add StaffCards reference <clone>/daemon/src/SlideFiller.Client/SlideFiller.Client.csproj
dotnet add StaffCards reference <clone>/daemon/src/SlideFiller.Protocol/SlideFiller.Protocol.csproj
```

Save this as `StaffCards/StaffCards.cs`:

```csharp
using System.Threading.Channels;
using SlideFiller.Client;
using SlideFiller.Domain.Workflows.Control;
using SlideFiller.Protocol.Contract;

/// <summary>Makes one card for each person of a workbook, and tells how far it is.</summary>
public sealed class StaffCards : IObserver<object>
{
    private readonly Channel<object> _events = Channel.CreateUnbounded<object>();

    /// <summary>Makes the cards and returns when the run is over.</summary>
    /// <param name="pipe">The pipe of the daemon.</param>
    /// <param name="run">The name of the run, which no other run may have.</param>
    /// <param name="workbook">The absolute path of the workbook.</param>
    /// <param name="template">The absolute path of the template.</param>
    /// <param name="folder">The absolute path of the save folder.</param>
    /// <param name="output">Where to tell what happens.</param>
    /// <exception cref="IOException">The daemon went away before the run was over.</exception>
    public async Task MakeAsync(string pipe, string run, string workbook, string template, string folder,
        TextWriter output)
    {
        await using var client = await DaemonClient.ConnectAsync(pipe);
        client.Disconnected += () => _events.Writer.TryComplete();
        using var subscription = client.Events.Subscribe(this);

        string[] columns = ["Name", "Role", "City", "Email"];
        var request = new GenerationRequest(run, folder, ResultType.Pptx, AllowLocalPaths: false, new Recipe(
        [
            new Mapping(
                [new SheetSource(new WorkbookFile(workbook), "Design")],
                new TemplateSlide(template, 1),
                [.. columns.Select(name => new TextMapping([name], [name]))],
                Images: [],
                FillNotes: false)
        ]));

        // What would be made, and what is in the way?
        var check = await client.CheckAsync(request);
        foreach (var worksheet in check.Worksheets)
        {
            await output.WriteLineAsync($"{worksheet.Presentation} {worksheet.Rows} rows");
            foreach (var finding in worksheet.Problems.Concat(worksheet.Warnings))
                await output.WriteLineAsync($"   {finding.Type} {finding.Message}");
        }

        foreach (var problem in check.Problems) await output.WriteLineAsync($"{problem.Type} {problem.Message}");
        if (check.Problems.Count > 0 || check.Worksheets.Any(worksheet => worksheet.Problems.Count > 0))
        {
            await output.WriteLineAsync("not started");
            return;
        }

        await client.RunAsync(request);
        await foreach (var change in _events.Reader.ReadAllAsync())
        {
            if (change is WorksheetChanged { Worksheet: var worksheet } changed && changed.Run == run)
                await output.WriteLineAsync($"{worksheet.Status} {worksheet.Current} of {worksheet.Total}");
            if (change is RunChanged { Run: var info } && info.Name == run
                && info.Status is Status.Complete or Status.Failed or Status.Cancelled)
            {
                await output.WriteLineAsync($"The run is {info.Status} with {info.Warnings} warnings");
                return;
            }
        }

        throw new IOException("The daemon closed the connection.");
    }

    /// <summary>Keeps an event until the loop reads it: the daemon sends some before it answers.</summary>
    /// <param name="value">The event, one of the records of <c>MessageCatalog.Events</c>.</param>
    public void OnNext(object value)
    {
        _events.Writer.TryWrite(value);
    }

    /// <inheritdoc />
    public void OnError(Exception error)
    {
    }

    /// <inheritdoc />
    public void OnCompleted()
    {
    }
}
```

Replace `StaffCards/Program.cs` with this:

```csharp
var paths = args[..3].Select(Path.GetFullPath).ToArray();
await new StaffCards().MakeAsync("play", args[3], paths[0], paths[1], paths[2], Console.Out);
```

Run it:

```bash
dotnet run --project StaffCards -- Staff.xlsx TeamCard.pptx out "Staff 2"
```

## See the result

Both clients print the path of the presentation, the progress, and at last `The run is Complete with 0 warnings`. You find
the presentation in `out/TeamCard/Staff/Design.pptx`: the save folder, the template, the
workbook and the worksheet.

The last argument is the name of the run. Use another one each time: a run keeps its name until you delete it with
[`run.delete`](/protocol/requests/runs#commands-on-runs-and-worksheets), and a client that asks for a taken name stops with
`Generation.NameTaken`. From the second run on the check also warns with `Presentation.WillOverwrite`, because the new
presentation takes the place of the old one.

## Fill the pictures too

The cards still show the picture of the template. To fill it, put this in the list `images` of the client in Python, and run
it with a new name. The links are downloaded, so the computer has to be online:

```json
{
  "shapes": ["Photo"],
  "columns": ["Photo"],
  "crops": [
    { "type": "Anchor", "anchorType": "Face", "anchorRatio": { "x": 0, "y": 0 }, "pivot": { "x": 0.5, "y": 0.5 } },
    { "type": "Interest", "interestType": "Entropy" }
  ]
}
```

In C# the same is `new ImageMapping(["Photo"], ["Photo"], [new AnchorCrop(new Point(0, 0), new Point(0.5f, 0.5f),
AnchorType.Face), new InterestCrop(InterestType.Entropy)])` in `Images`, with `using SlideFiller.Domain.Images.Cropping;`.

The crops are tried in turn: the second is used for a picture in which no face is found.
[Making presentations](/protocol/requests/generation) describes every field.

## What to remember

- Check first, but do not rely on it. The files can change until the run starts, so `generation.run` checks again and can
  refuse with `Generation.CheckFailed`.
- The answer to a command is not its result. `generation.run` answers as soon as the run is in the queue. What happens next
  comes as events, to every client.
- Read all the time. An event can come before the answer you wait for, and a client that falls 100,000 events behind is
  disconnected.
- Show your own texts. A problem has a `type` and data such as `path`. Write the sentence from those. `message` is for logs.

## Follow every event

A client that shows all runs asks for them once and then keeps its copy right with the events. This one prints the runs, and
after them every event until the daemon closes the connection. It finds the pipe of the current user by itself, which is that
of the app. `SLIDEFILLER_PIPE` names another, so for the daemon of this tutorial save it as `follow.py` and run
`SLIDEFILLER_PIPE=play python3 follow.py`. It needs Python 3 on Linux or macOS, and no packages.

```python
import hashlib, itertools, json, os, pwd, socket

user = hashlib.sha256(pwd.getpwuid(os.geteuid()).pw_name.encode()).hexdigest()[:16]
name = os.environ.get("SLIDEFILLER_PIPE", f"SlideFiller-{user}")
pipe = socket.socket(socket.AF_UNIX)
pipe.connect(os.path.join(os.environ.get("TMPDIR", "/tmp"), f"CoreFxPipe_{name}"))
stream = pipe.makefile("rb")
ids = itertools.count(1)
kept = []

def read():
    header = stream.read(4)
    if len(header) < 4:
        raise EOFError
    return json.loads(stream.read(int.from_bytes(header, "big")))

def send(message, /, **body):
    request = {"jsonrpc": "2.0", "id": next(ids), "method": "send", "params": [message, body]}
    data = json.dumps(request).encode()
    pipe.sendall(len(data).to_bytes(4, "big") + data)
    while True:
        answer = read()
        if answer.get("id") != request["id"]:
            kept.append(answer["params"])
        elif "error" in answer:
            raise RuntimeError(answer["error"]["data"])
        else:
            return answer["result"]

listed = send("run.list")
for run in listed["runs"]:
    print(run["name"], run["status"])
print("revision", listed["revision"], flush=True)

try:
    while True:
        event, body = kept.pop(0) if kept else read()["params"]
        # An event of the runs that the list already holds is dropped.
        if event.startswith("run.") and body.get("revision", listed["revision"] + 1) <= listed["revision"]:
            continue
        print(event, body, flush=True)
except EOFError:
    print("closed", flush=True)
```

In C# the same is `ListRunsAsync`, `Events` and the `Revision` of each event.

## Where to go on

| You want to | Read |
|---|---|
| Find and start the daemon of the user | [Connecting](/protocol/connection) |
| Show all runs and survive a lost connection | [Revision, connecting and losing the connection](/protocol/connection#revision-connecting-and-losing-the-connection) |
| Pause, resume, stop and reorder | [Commands on runs and worksheets](/protocol/requests/runs#commands-on-runs-and-worksheets) |
| List worksheets, placeholders and picture shapes | [Reading documents for the form](/protocol/requests/documents) |
| Draw slides | [The slide renderer](/protocol/slide-renderer) |
| Tell what happened to each row | [Log files](/protocol/log-files) |
