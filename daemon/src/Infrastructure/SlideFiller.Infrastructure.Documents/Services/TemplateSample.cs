/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: TemplateSample.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Application.Documents.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Infrastructure.Documents.Adapters.Presentations;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>
///     A template cut down to the slides a run copies, each split into what every copy shares and what is filled. The
///     bytes of the package never change; each reader opens a document of its own over them.
/// </summary>
internal sealed class TemplateSample : ITemplateSample
{
	private readonly byte[] _package;
	private readonly PresentationIdentifier _identifier;
	private readonly ITemplateEngine _templateEngine;
	// By the number in the template: the position in the package, and the split, when the slide could be split.
	private readonly Dictionary<int, (int Position, SlideSplit? Split)> _slides;

	private TemplateSample(byte[] package, PresentationIdentifier identifier, ITemplateEngine templateEngine,
		string version, int slideCount, Dictionary<int, (int, SlideSplit?)> slides)
	{
		Version = version;
		_package = package;
		_identifier = identifier;
		_templateEngine = templateEngine;
		SlideCount = slideCount;
		_slides = slides;
	}

	/// <inheritdoc />
	public string Version { get; }

	/// <inheritdoc />
	public int SlideCount { get; }

	/// <inheritdoc />
	public SlideReading OpenSlide(int slide)
	{
		var (position, split) = _slides[slide];
		var content = new MemoryStream(_package, false);
		var presentation = (OpenXmlPresentation)OpenXmlPresentationService
			.Load(content, _identifier, false, _templateEngine).Require();
		return new SlideReading(presentation.SlideAt(position, slide, split), presentation);
	}

	/// <inheritdoc />
	public Presentation CreatePresentation()
	{
		var content = new MemoryStream();
		content.Write(_package);
		content.Position = 0;
		var presentation = OpenXmlPresentationService.Load(content, _identifier, true, _templateEngine).Require();
		if (presentation.IsWriteProtected) presentation.RemoveWriteProtection();
		while (presentation.SlideCount > 0) presentation.RemoveSlideAt(presentation.SlideCount - 1);
		return presentation;
	}

	/// <inheritdoc />
	public void Dispose()
	{
		// Only memory.
	}

	/// <summary>Takes the sample out of a presentation, which is changed by it.</summary>
	public static TemplateSample Take(OpenXmlPresentation presentation, string version, IReadOnlyCollection<int> slides,
		ITemplateEngine templateEngine)
	{
		var count = presentation.SlideCount;
		var wanted = slides.Where(slide => slide >= 1 && slide <= count).Distinct().Order().ToList();
		for (var slide = count; slide > 0; slide--)
			if (!wanted.Contains(slide))
				presentation.RemoveSlideAt(slide - 1);

		var taken = new Dictionary<int, (int, SlideSplit?)>();
		for (var position = 0; position < wanted.Count; position++)
			taken[wanted[position]] = (position, SlideSplit.Take(presentation.SlidePartAt(position)));

		using var package = new MemoryStream();
		presentation.Save(package);
		return new TemplateSample(package.ToArray(), presentation.Identifier, templateEngine, version, count, taken);
	}
}
