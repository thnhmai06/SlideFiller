/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Hosts.Server
 * File: ServeArguments.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

namespace SlideFiller.Hosts.Server;

/// <summary>What <c>serve</c> was started with.</summary>
/// <param name="Pipe">The pipe to listen on; <see langword="null" /> for the current user's.</param>
/// <param name="Detached">Whether standard input is ignored.</param>
internal readonly record struct ServeArguments(string? Pipe, bool Detached)
{
	/// <summary>Reads <c>[serve] [--detached] [--pipe &lt;name&gt;]</c>.</summary>
	/// <returns><see langword="null" /> for anything else: a mistyped option must not be left out silently.</returns>
	public static ServeArguments? Parse(string[] args)
	{
		string? pipe = null;
		var detached = false;
		for (var i = args is ["serve", ..] ? 1 : 0; i < args.Length; i++)
			switch (args[i])
			{
				case "--detached":
					detached = true;
					break;
				case "--pipe" when i + 1 < args.Length && !args[i + 1].StartsWith("--", StringComparison.Ordinal):
					pipe = args[++i];
					break;
				case var option when option.StartsWith("--pipe=", StringComparison.Ordinal):
					pipe = option["--pipe=".Length..];
					break;
				default:
					return null;
			}

		return new ServeArguments(pipe, detached);
	}
}
