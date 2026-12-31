/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: ApplyCopyright
 * File: Program.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Diagnostics;
using System.Text;
using ApplyCopyright;

var options = Options.Parse(args);
var start = Path.GetFullPath(options.Root ?? Directory.GetCurrentDirectory());
// Relative to where it started, so that the paths compare even through a symbolic link.
var repository = Path.GetFullPath(Path.Combine(start, Git(start, "rev-parse", "--show-cdup").TrimEnd()));
var root = options.Root is null ? repository : start;

// Files that are mostly data of others, which a header would claim as ours.
string[] foreign =
[
	"clients/desktop/src/components/ui/icon-data.ts", // Fluent icons of Microsoft (MIT), marks of GitHub and Ko-fi
	"web/src/theme/icons.ts", // Fluent icons of Microsoft (MIT)
	"web/home/fonts/fonts.css" // the @font-face rules of a font service, for fonts under the OFL
];

// Git knows what is a source file of this repository: what it ignores is built, fetched or generated.
var files = Git(root, "ls-files", "-z", "--cached", "--others", "--exclude-standard")
	.Split('\0', StringSplitOptions.RemoveEmptyEntries)
	.Where(path => !path.Split('/').Any(part => part is ".claude" or ".agents" or ".devin"))
	.Select(path => new FileInfo(Path.Combine(root, path)))
	.Where(file => file is { Exists: true, LinkTarget: null } && SourceKind.Of(file.Name) is not null)
	.Where(file => !foreign.Contains(Path.GetRelativePath(repository, file.FullName).Replace('\\', '/')))
	.Select(file => file.FullName)
	.Order(StringComparer.OrdinalIgnoreCase)
	.ToArray();

var changedCount = 0;

foreach (var file in files)
{
	var kind = SourceKind.Of(file)!;
	var content = await File.ReadAllTextAsync(file, Encoding.UTF8).ConfigureAwait(false);
	var nextContent = kind.Apply(content, kind.ProjectOf(file, repository) ?? SourceKind.Solution, Path.GetFileName(file));
	var changed = content != nextContent;

	Console.WriteLine($"{(changed ? "Changed" : "Unchanged")} {file}");

	if (!changed) continue;

	changedCount++;

	if (!options.Check) await File.WriteAllTextAsync(file, nextContent, new UTF8Encoding(false)).ConfigureAwait(false);
}

Console.WriteLine(options.Check
	? $"Checked {files.Length} file(s). {changedCount} file(s) need updates."
	: $"Scanned {files.Length} file(s). Updated {changedCount} file(s).");

return options.Check && changedCount > 0 ? 1 : 0;

static string Git(string directory, params string[] arguments)
{
	var start = new ProcessStartInfo("git", ["-C", directory, .. arguments])
	{
		RedirectStandardOutput = true,
		StandardOutputEncoding = Encoding.UTF8
	};
	using var git = Process.Start(start)!;
	var output = git.StandardOutput.ReadToEnd();
	git.WaitForExit();
	return git.ExitCode == 0 ? output : throw new InvalidOperationException($"git {arguments[0]} failed.");
}

namespace ApplyCopyright
{
	internal sealed record Options(string? Root, bool Check)
	{
		public static Options Parse(string[] args)
		{
			string? root = null;
			var check = false;

			for (var i = 0; i < args.Length; i++)
				switch (args[i])
				{
					case "--check":
						check = true;
						break;
					case "--root":
						if (i + 1 >= args.Length)
							throw new ArgumentException($"Unknown or incomplete argument: {args[i]}");
						root = args[++i];
						break;
					default:
						throw new ArgumentException($"Unknown or incomplete argument: {args[i]}");
				}

			return new Options(root, check);
		}
	}
}
