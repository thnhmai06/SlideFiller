/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: SfSlideRenderer.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using Microsoft.Extensions.Logging;
using SlideFiller.Application.Documents.Ports;
using SlideFiller.Application.Settings.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Shared;
using Syncfusion.Presentation;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>
///     Syncfusion implementation of <see cref="ISlideRenderer" />. The stored PNG files are the cache: the presentation is
///     opened only when one is missing, and once for all requests at the same time.
/// </summary>
internal sealed class SfSlideRenderer(ISettingProvider settings, SourceFiles files, ILogger<SfSlideRenderer> logger)
	: ISlideRenderer
{
	/// <inheritdoc />
	public async Task<Result<SlidePreview[]>> RenderAsync(PresentationIdentifier presentation,
		IReadOnlyList<SlideIdentifier> slides, CancellationToken ct = default)
	{
		if (!File.Exists(presentation.Path)) return new TemplateProblem.NotFound(presentation.Path);

		var font = settings.Current.Preview.FallbackFont;
		var folder = PreviewFolder.For(presentation.Path, font);
		var previews = new List<SlidePreview>(slides.Count);
		Use<TemplateFile>? template = null;
		try
		{
			foreach (var slide in slides)
			{
				ct.ThrowIfCancellationRequested();
				var path = Path.Combine(folder, $"{slide.Index}.png");
				Problem? error = null;
				if (!File.Exists(path))
				{
					if (template is null &&
					    !(await TemplateFile.OpenAsync(files, presentation, ct).ConfigureAwait(false))
						    .TryGet(out template, out var problem))
						return problem;

					var damage = await template.File.DrawAsync(font, deck =>
					{
						// Another request may have drawn it while this one waited.
						if (!File.Exists(path)) error = Render(deck, slide, path, presentation.Path);
					}, ct).ConfigureAwait(false);
					if (damage is not null) return damage;
				}

				previews.Add(new SlidePreview(slide.Index, error is null ? path : null, error));
			}
		}
		finally
		{
			template?.Dispose();
		}

		return previews.ToArray();
	}

	/// <summary>Renders one slide into <paramref name="path" />. Returns why when it cannot.</summary>
	private Problem? Render(IPresentation presentation, SlideIdentifier slide, string path, string presentationPath)
	{
		if (slide.Index < 1 || slide.Index > presentation.Slides.Count)
			return new TemplateProblem.InvalidSlide(presentationPath, slide.Index);

		// The move publishes the file whole. The name is unique, as a presentation saved meanwhile is drawn beside this one.
		var temp = $"{path}.{Guid.NewGuid():N}.tmp";
		try
		{
			Directory.CreateDirectory(Path.GetDirectoryName(path)!);
			using (var image = presentation.Slides[slide.Index - 1].ConvertToImage(ExportImageFormat.Png))
			using (var file = new FileStream(temp, FileMode.CreateNew, FileAccess.Write))
			{
				image.CopyTo(file);
			}

			File.Move(temp, path, true);
			return null;
		}
		catch (Exception ex)
		{
			logger.LogWarning(ex, "Could not render slide {Slide} of {Path}", slide.Index,
				presentationPath.ReplaceLineEndings(" "));
			if (File.Exists(temp)) File.Delete(temp);
			return new UnexpectedProblem(ex.Message);
		}
	}
}
