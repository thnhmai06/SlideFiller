/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Renderer
 * File: SfSlideRenderer.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Globalization;
using DocumentFormat.OpenXml.Packaging;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Renderer.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Infrastructure.Storage.Services;
using SlideFiller.Shared;
using Syncfusion.Presentation;
using Syncfusion.PresentationRenderer;
using PresentationFile = Syncfusion.Presentation.Presentation;

namespace SlideFiller.Infrastructure.Renderer.Services;

/// <summary>
///     Syncfusion implementation of <see cref="ISlideRenderer" />. The file is read once, so every open presentation and
///     every picture is of the same version of it.
/// </summary>
internal sealed class SfSlideRenderer(string path, string font, ILogger<SfSlideRenderer> logger)
	: ISlideRenderer, IDisposable
{
	private readonly ILogger<SfSlideRenderer> _logger = logger;
	private readonly string _path = path;
	private readonly Lock _publishing = new();
	private readonly Lock _reading = new();

	private bool _closed;
	private Snapshot? _snapshot;

	/// <summary>Waits for a picture that is being written; none is written afterwards, so the process can end.</summary>
	public void Dispose()
	{
		lock (_publishing)
		{
			_closed = true;
		}
	}

	/// <inheritdoc />
	public string? Find(int slide)
	{
		var folder = Volatile.Read(ref _snapshot)?.Folder;
		// A file that is not there has no version; opening it says why.
		if (folder is null && !File.Exists(_path)) return null;

		folder ??= PreviewFolder.For(_path, File.GetLastWriteTimeUtc(_path), font);
		var picture = Picture(folder, slide);
		return File.Exists(picture) ? picture : null;
	}

	/// <inheritdoc />
	public Result<IOpenSlides> Open()
	{
		if (!Read().TryGet(out var snapshot, out var problem)) return problem;

		// An open presentation draws only on the thread that opened it, so each has a thread of its own.
		var thread = new OwnThread();
		var opened = thread.Run(() => Open(snapshot, thread));
		if (opened.Value is null) thread.Dispose();
		return opened;
	}

	private Result<IOpenSlides> Open(Snapshot snapshot, OwnThread thread)
	{
		try
		{
			var presentation = PresentationFile.Open(new MemoryStream(snapshot.Content, false));
			presentation.PresentationRenderer = new PresentationRenderer();
			// Without these, a font this machine lacks, or a script that the font cannot draw, makes the layout throw a
			// NullReferenceException that says nothing about fonts.
			presentation.FontSettings.FallbackFonts.InitializeDefault();
			// With them each text is looked up in all fonts of the machine, which takes longer than drawing the slide.
			if (FontCoverage.IsComplete(new MemoryStream(snapshot.Content, false),
				    presentation.FontSettings.FallbackFonts, font))
				presentation.FontSettings.FallbackFonts.Clear();
			presentation.FontSettings.SubstituteFont += (_, args) => args.AlternateFontName = font;
			return new OpenSlides(this, thread, presentation, snapshot.Folder);
		}
		// Damaged content makes the library throw nearly anything.
		catch (Exception ex) when (ex is not OutOfMemoryException)
		{
			_logger.LogWarning(ex, "Could not open {Path}", _path.ReplaceLineEndings(" "));
			return new TemplateProblem.Corrupt(_path);
		}
	}

	private static string Picture(string folder, int slide)
	{
		return Path.Combine(folder, string.Create(CultureInfo.InvariantCulture, $"{slide}.png"));
	}

	private Result<Snapshot> Read()
	{
		lock (_reading)
		{
			if (_snapshot is not null) return _snapshot;
			if (!File.Exists(_path)) return new TemplateProblem.NotFound(_path);

			// A save during the reading would file the pictures under the wrong version, so it is read again.
			for (var attempt = 0; attempt < 3; attempt++)
			{
				var written = File.GetLastWriteTimeUtc(_path);
				var file = SourceFile.Read(_path, () => new TemplateProblem.NotFound(_path),
					() => new TemplateProblem.Locked(_path));
				if (!file.TryGet(out var content, out var problem)) return problem;
				if (File.GetLastWriteTimeUtc(_path) != written) continue;

				try
				{
					if (OpenXmlPackage.IsEncryptedOfficeFile(content))
						return new TemplateProblem.PasswordProtected(_path);
				}
				catch (Exception ex) when (ex is not OutOfMemoryException)
				{
					return new TemplateProblem.Corrupt(_path);
				}

				var snapshot = new Snapshot(content.ToArray(), PreviewFolder.For(_path, written, font));
				Volatile.Write(ref _snapshot, snapshot);
				return snapshot;
			}

			return new TemplateProblem.Locked(_path);
		}
	}

	// Written beside the picture and moved, so a picture is there whole or not at all.
	private Result<string> Publish(string picture, Stream image)
	{
		lock (_publishing)
		{
			if (_closed) return new UnexpectedProblem("The renderer is closing.");

			var temp = $"{picture}.{Guid.NewGuid():N}.tmp";
			Directory.CreateDirectory(Path.GetDirectoryName(picture)!);
			try
			{
				using (var file = new FileStream(temp, FileMode.CreateNew, FileAccess.Write))
				{
					image.CopyTo(file);
				}

				File.Move(temp, picture, true);
				return picture;
			}
			finally
			{
				if (File.Exists(temp)) File.Delete(temp);
			}
		}
	}

	private sealed record Snapshot(byte[] Content, string Folder);

	private sealed class OpenSlides(SfSlideRenderer renderer, OwnThread thread, IPresentation presentation, string folder)
		: IOpenSlides
	{
		public Result<string> Draw(int slide)
		{
			return thread.Run(() => DrawHere(slide));
		}

		public void Dispose()
		{
			thread.Run(() =>
			{
				presentation.Dispose();
				return true;
			});
			thread.Dispose();
		}

		private Result<string> DrawHere(int slide)
		{
			if (slide < 1 || slide > presentation.Slides.Count)
				return new TemplateProblem.InvalidSlide(renderer._path, slide);

			var picture = Picture(folder, slide);
			// Another renderer of the same file may have drawn it meanwhile.
			if (File.Exists(picture)) return picture;

			try
			{
				using var image = presentation.Slides[slide - 1].ConvertToImage(ExportImageFormat.Png);
				return renderer.Publish(picture, image);
			}
			catch (Exception ex) when (ex is not OutOfMemoryException)
			{
				renderer._logger.LogWarning(ex, "Could not draw slide {Slide} of {Path}", slide,
					renderer._path.ReplaceLineEndings(" "));
				return new UnexpectedProblem(ex.Message);
			}
		}
	}
}
