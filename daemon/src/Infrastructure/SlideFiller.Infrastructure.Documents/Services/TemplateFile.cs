/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: TemplateFile.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Shared;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>A presentation file in memory. The bytes never change, so all may read them at once.</summary>
internal sealed class TemplateFile : IDisposable
{
	private readonly byte[] _bytes;

	private TemplateFile(byte[] bytes)
	{
		_bytes = bytes;
	}

	/// <inheritdoc />
	public void Dispose()
	{
		// Only memory, which the collector takes back.
	}

	/// <summary>Uses a presentation file, and loads it when nobody has it open.</summary>
	public static Task<Result<Use<TemplateFile>>> OpenAsync(SourceFiles files, PresentationIdentifier identifier,
		CancellationToken ct)
	{
		return files.OpenAsync(identifier, identifier.Path, () => Load(identifier.Path), ct);
	}

	/// <summary>Reads the bytes from the start, without copying them.</summary>
	public MemoryStream Read()
	{
		return new MemoryStream(_bytes, 0, _bytes.Length, false, true);
	}

	private static Result<TemplateFile> Load(string path)
	{
		if (!OpenXmlPresentationService.Read(path).TryGet(out var content, out var problem)) return problem;

		using (content)
		{
			return new TemplateFile(content.ToArray());
		}
	}
}
