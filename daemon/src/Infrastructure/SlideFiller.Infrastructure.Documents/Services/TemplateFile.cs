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
using Syncfusion.Presentation;
using Syncfusion.PresentationRenderer;
using PresentationFile = Syncfusion.Presentation.Presentation;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>
///     A presentation file in memory with what is made out of it. The bytes never change, so all may read them at once;
///     the drawing is made when the first slide is drawn, and draws one slide after another on a thread of its own.
/// </summary>
internal sealed class TemplateFile : IDisposable
{
	private readonly byte[] _bytes;
	// A presentation of the library fails on any thread but the one that opened it.
	private readonly Lazy<WorkThread> _drawing = new(() => new WorkThread("Slide drawing"));
	private readonly string _path;
	private (string Font, IPresentation Presentation)? _drawn;

	private TemplateFile(string path, byte[] bytes)
	{
		_path = path;
		_bytes = bytes;
	}

	/// <inheritdoc />
	public void Dispose()
	{
		if (!_drawing.IsValueCreated) return;

		_ = _drawing.Value.RunAsync(() => _drawn?.Presentation.Dispose());
		_drawing.Value.Dispose();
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

	/// <summary>Runs <paramref name="draw" /> with the presentation to draw from, after the slides asked for before.</summary>
	/// <param name="font">The font used in place of one this machine lacks.</param>
	/// <param name="draw">Draws a slide.</param>
	/// <param name="ct">Leaves a slide out that is not begun yet.</param>
	/// <returns>Why the file cannot be drawn from, or <see langword="null" />.</returns>
	public async Task<Problem?> DrawAsync(string font, Action<IPresentation> draw, CancellationToken ct)
	{
		Problem? problem = null;
		await _drawing.Value.RunAsync(() =>
		{
			ct.ThrowIfCancellationRequested();
			if (_drawn?.Font != font)
			{
				_drawn?.Presentation.Dispose();
				_drawn = null;
				if (Open(font) is not { } presentation)
				{
					problem = new TemplateProblem.Corrupt(_path);
					return;
				}

				_drawn = (font, presentation);
			}

			draw(_drawn.Value.Presentation);
		}).ConfigureAwait(false);
		return problem;
	}

	private static Result<TemplateFile> Load(string path)
	{
		if (!OpenXmlPresentationService.Read(path).TryGet(out var content, out var problem)) return problem;

		using (content)
		{
			return new TemplateFile(path, content.ToArray());
		}
	}

	private IPresentation? Open(string font)
	{
		var content = Read();
		IPresentation presentation;
		try
		{
			presentation = PresentationFile.Open(content);
		}
		// Damaged content makes the library throw nearly anything.
		catch (Exception ex) when (ex is not OutOfMemoryException)
		{
			return null;
		}

		presentation.PresentationRenderer = new PresentationRenderer();
		// Without these, a font this machine lacks, or a script that the font cannot draw, makes the layout throw a
		// NullReferenceException that says nothing about fonts.
		presentation.FontSettings.FallbackFonts.InitializeDefault();
		// With them each text is looked up in all fonts of the machine, which takes longer than drawing the slide.
		if (FontCoverage.IsComplete(content, presentation.FontSettings.FallbackFonts, font))
			presentation.FontSettings.FallbackFonts.Clear();
		presentation.FontSettings.SubstituteFont += (_, args) => args.AlternateFontName = font;
		return presentation;
	}
}
