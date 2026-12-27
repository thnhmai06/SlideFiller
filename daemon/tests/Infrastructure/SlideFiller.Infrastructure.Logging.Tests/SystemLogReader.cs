/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Logging.Tests
 * File: SystemLogReader.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text.Json;
using System.Text.Json.Serialization;
using SlideFiller.Application.Logging.Models;

namespace SlideFiller.Infrastructure.Logging.Tests;

/// <summary>Reads the daemon's own log back.</summary>
internal sealed class SystemLogReader
{
	private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
	{
		Converters = { new JsonStringEnumConverter() }
	};

	/// <summary>Reads every finished line of the file, none when there is no file.</summary>
	public IReadOnlyList<SystemLine> ReadAll(string logPath)
	{
		if (!File.Exists(logPath)) return [];

		using var stream =
			new FileStream(logPath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
		using var reader = new StreamReader(stream);
		// The part after the last line break is empty or a line that is not finished.
		return [.. reader.ReadToEnd().Split('\n')[..^1].Select(l => JsonSerializer.Deserialize<SystemLine>(l, Json)!)];
	}
}
