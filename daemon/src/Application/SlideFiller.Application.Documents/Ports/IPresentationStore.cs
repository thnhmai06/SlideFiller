/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Documents
 * File: IPresentationStore.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Shared;

namespace SlideFiller.Application.Documents.Ports;

/// <summary>Saves a growing presentation again and again, so that what is new costs and what is there stays.</summary>
public interface IPresentationStore
{
	/// <summary>
	///     Undoes a save the process died in: the presentation is again what the save before left, and gone when there
	///     was none. Does nothing without such a save, when the presentation is whole, and while its folder is not there.
	/// </summary>
	/// <param name="paths">The files of the presentation.</param>
	/// <returns>Whether nothing is left to undo; until then the working folder has to stay.</returns>
	/// <exception cref="IOException">The file cannot be reached; asking again goes on.</exception>
	/// <exception cref="UnauthorizedAccessException">The file cannot be written to.</exception>
	bool Recover(PresentationPaths paths);

	/// <summary>Counts the finished slides that wait beside the file of a presentation and fit it, cheaply.</summary>
	/// <param name="paths">The files of the presentation.</param>
	/// <param name="hasFile">Whether the file is the one being made, and not an older result.</param>
	int Count(PresentationPaths paths, bool hasFile);

	/// <summary>
	///     Keeps a presentation to this process until the result is disposed, after <see cref="Recover" />. The file does
	///     not have to exist.
	/// </summary>
	/// <param name="paths">The files of the presentation.</param>
	/// <exception cref="IOException">Another program has the file open.</exception>
	/// <exception cref="UnauthorizedAccessException">The file cannot be written to.</exception>
	IPresentationFile Open(PresentationPaths paths);
}

/// <summary>
///     The file of a presentation, held against other programs. Disposing undoes a save that failed; after one, only
///     opening the file again goes on.
/// </summary>
public interface IPresentationFile : IDisposable
{
	/// <summary>Gets whether there is a file with anything in it.</summary>
	bool Exists { get; }

	/// <summary>Reads what names the slides of the file, and none of the slides.</summary>
	/// <returns>A <see cref="TemplateProblem" /> about the file when it cannot be read.</returns>
	Problem? Read();

	/// <summary>Gets the slides the file had when it was last read or saved.</summary>
	int SlideCount { get; }

	/// <summary>Whether the file has everything a copy of the slide needs, such as its layout. After <see cref="Read" />.</summary>
	/// <param name="slide">A slide of a template sample.</param>
	bool Accepts(ReadOnlySlide slide);

	/// <summary>
	///     Takes over the finished slides that waited for a save when the process died. They are dropped when they were
	///     not made for this run, or do not fit the file, and so are those from the first that is cut off, damaged or
	///     misses a picture. Call it after <see cref="Read" />, and without it when the file is not the one being made.
	/// </summary>
	/// <param name="key">What the slides are made from: the template version, the recipe and the row selection.</param>
	/// <returns>The number of warnings of each slide that waits.</returns>
	IReadOnlyList<int> TakeOver(string key);

	/// <summary>Empties the file, or creates it with its folder, for a first save. An older file is lost.</summary>
	/// <exception cref="IOException">The file cannot be created.</exception>
	/// <exception cref="UnauthorizedAccessException">The file cannot be created.</exception>
	void Replace();

	/// <summary>
	///     Packs the last slide of the presentation, keeps it beside the file until the next save, and takes it out of the
	///     presentation.
	/// </summary>
	/// <param name="presentation">The presentation the slide was added to.</param>
	/// <param name="warnings">The warnings of its row, given back by <see cref="TakeOver" />.</param>
	/// <exception cref="IOException">The slide cannot be written.</exception>
	void Keep(Presentation presentation, int warnings);

	/// <summary>
	///     Adds the slides that wait to the file, with the pictures they name, and deletes those once they are durable.
	/// </summary>
	/// <param name="presentation">What a new file starts as; it has no slides.</param>
	/// <exception cref="IOException">The file cannot be written.</exception>
	/// <exception cref="InvalidDataException">A picture is not what its name, the SHA-256 of its bytes, says.</exception>
	void Save(Presentation presentation);
}

/// <summary>The files of a presentation that is being made.</summary>
/// <param name="Presentation">The presentation.</param>
/// <param name="Folder">The folder with the pictures that wait for a save, and with what undoes one.</param>
public sealed record PresentationPaths(string Presentation, string Folder);
