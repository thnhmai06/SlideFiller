/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: WorksheetFiles.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Security.Cryptography;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Documents.Ports;
using SlideFiller.Application.Logging.Ports;
using SlideFiller.Application.Storage.Ports;

namespace SlideFiller.Application.Generation.Logic;

/// <summary>The files of one worksheet: the presentation, and the folder where its pictures wait for the next save.</summary>
/// <param name="Result">The path of the presentation.</param>
/// <param name="Folder">The working folder of the worksheet, which nothing else uses.</param>
internal sealed record WorksheetFiles(string Result, string Folder)
{
	/// <summary>The files a save works on.</summary>
	public PresentationPaths Paths => new(Result, Folder);

	/// <summary>
	///     Writes a picture at once, under a name no save deletes, so it does not wait in memory for its slide. A save
	///     may delete an equal one before that slide is made.
	/// </summary>
	/// <returns>The file, for <see cref="Keep" />.</returns>
	public StagedPicture Stage(IFileStore files, SlidePicture picture)
	{
		var content = picture.Content;
		ReadOnlySpan<byte> bytes = content.TryGetBuffer(out var buffer) ? buffer : content.ToArray();
		var name = Convert.ToHexStringLower(SHA256.HashData(bytes)) + picture.Extension;
		var staged = Path.Combine(Folder, $"{Guid.NewGuid():N}{picture.Extension}.tmp");
		using (var file = files.CreateFile(staged))
		{
			file.Write(bytes);
		}

		return new StagedPicture(staged, name, picture.Area);
	}

	/// <summary>Deletes a staged picture that no slide will link. One that stays goes with the folder.</summary>
	public void Drop(IFileStore files, StagedPicture picture)
	{
		try
		{
			files.DeleteFile(picture.Path);
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
		{
			// The folder is deleted when the worksheet is done.
		}
	}

	/// <summary>Gives a staged picture the name its slide links: equal pictures are one file.</summary>
	/// <returns>The name.</returns>
	public string Keep(IFileStore files, StagedPicture picture)
	{
		files.MoveFile(picture.Path, Path.Combine(Folder, picture.Name), true);
		return picture.Name;
	}

	/// <summary>
	///     Deletes the working folder, leaving the presentation itself untouched. An I/O failure is logged, never thrown.
	/// </summary>
	/// <param name="files">The file system.</param>
	/// <param name="log">Told about the outcome.</param>
	public void Discard(IFileStore files, ILog log)
	{
		try
		{
			if (files.DirectoryExists(Folder)) files.DeleteDirectory(Folder, true);
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
		{
			log.Write(LogLevel.Warning, $"'{Folder}' could not be removed.", ex);
		}
	}
}
