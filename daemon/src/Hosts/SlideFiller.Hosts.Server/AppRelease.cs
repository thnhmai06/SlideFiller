/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Hosts.Server
 * File: AppRelease.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Globalization;
using System.Reflection;

namespace SlideFiller.Hosts.Server;

/// <summary>The release this program is: its version and when it was released.</summary>
internal static class AppRelease
{
	/// <summary>The exe: its project carries the version and the release date, not this one.</summary>
	private static readonly Assembly Program = Assembly.GetEntryAssembly()!;

	/// <summary>The version number.</summary>
	public static string Version { get; } =
		Program.GetCustomAttribute<AssemblyInformationalVersionAttribute>()!.InformationalVersion.Split('+')[0];

	/// <summary>The day of the release, or for a build that was not given one, the time its file was written.</summary>
	public static DateTimeOffset ReleasedAt { get; } = ReadDate(
		Program.GetCustomAttributes<AssemblyMetadataAttribute>().FirstOrDefault(a => a.Key == "ReleaseDate")?.Value,
		Environment.ProcessPath!);

	/// <summary>Reads the release date.</summary>
	/// <param name="date">The date the build was given, as <c>yyyy-MM-dd</c>.</param>
	/// <param name="file">The program file, used without a date.</param>
	internal static DateTimeOffset ReadDate(string? date, string file)
	{
		return DateTimeOffset.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture,
			DateTimeStyles.AssumeUniversal, out var parsed)
			? parsed
			: new DateTimeOffset(File.GetLastWriteTimeUtc(file));
	}
}
