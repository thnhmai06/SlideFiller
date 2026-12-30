/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: OpenXmlPresentationService.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Security.Cryptography;
using DocumentFormat.OpenXml.Packaging;
using SlideFiller.Application.Documents.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Infrastructure.Documents.Adapters.Presentations;
using SlideFiller.Infrastructure.Storage.Services;
using SlideFiller.Shared;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>
///     Open XML SDK implementation of <see cref="IPresentationService" />. A file is read whole into memory and closed, so
///     a presentation that stays open for a whole job does not hold it. All who open the same file share those bytes, and
///     each gets a presentation of its own over them: the SDK parses a part when it is first read, which two jobs cannot do
///     at once on one document.
/// </summary>
internal sealed class OpenXmlPresentationService(ITemplateEngine templateEngine, SourceFiles? files = null)
	: IPresentationService
{
	private readonly SourceFiles _files = files ?? new SourceFiles();

	/// <inheritdoc />
	public Task<Result<Presentation>> OpenPresentationAsync(PresentationIdentifier identifier,
		CancellationToken ct = default)
	{
		return OpenAsync(identifier, true, ct);
	}

	/// <inheritdoc />
	public async Task<Result<ReadOnlyPresentation>> OpenPresentationReadOnlyAsync(PresentationIdentifier identifier,
		CancellationToken ct = default)
	{
		var opened = await OpenAsync(identifier, false, ct).ConfigureAwait(false);
		return opened.TryGet(out var presentation, out var problem) ? presentation : problem;
	}

	/// <inheritdoc />
	public async Task<Result<PresentationSummary>> SummarizePresentationAsync(PresentationIdentifier identifier,
		CancellationToken ct = default)
	{
		var opened = await OpenPresentationReadOnlyAsync(identifier, ct).ConfigureAwait(false);
		if (!opened.TryGet(out var presentation, out var problem)) return problem;

		using (presentation)
		{
			try
			{
				return presentation.Summarize();
			}
			// The parts are only parsed when they are read.
			catch (Exception ex) when (IsDamage(ex))
			{
				return new TemplateProblem.Corrupt(identifier.Path);
			}
		}
	}

	/// <inheritdoc />
	public Task<Result<ITemplateSample>> SampleTemplateAsync(PresentationIdentifier identifier,
		IReadOnlyCollection<int> slides, CancellationToken ct = default)
	{
		return Task.Run(() => Sample(identifier, slides), ct);
	}

	private Result<ITemplateSample> Sample(PresentationIdentifier identifier, IReadOnlyCollection<int> slides)
	{
		if (!Read(identifier.Path).TryGet(out var file, out var problem)) return problem;

		// Slides are taken out of it, so it needs a stream that can grow.
		var content = new MemoryStream();
		string version;
		using (file)
		{
			version = Convert.ToHexStringLower(SHA256.HashData(file));
			file.Position = 0;
			file.CopyTo(content);
		}

		content.Position = 0;
		if (!Load(content, identifier, true, templateEngine).TryGet(out var loaded, out problem)) return problem;

		try
		{
			using var presentation = (OpenXmlPresentation)loaded;
			return TemplateSample.Take(presentation, version, slides, templateEngine);
		}
		// The parts are only parsed when they are read.
		catch (Exception ex) when (IsDamage(ex))
		{
			return new TemplateProblem.Corrupt(identifier.Path);
		}
	}

	/// <summary>Reads a presentation file whole, or says why it cannot be used.</summary>
	internal static Result<MemoryStream> Read(string path)
	{
		_ = new PresentationIdentifier(path).Type; // Throws for a type that is not accepted.
		var file = SourceFile.Read(path, () => new TemplateProblem.NotFound(path),
			() => new TemplateProblem.Locked(path));
		if (!file.TryGet(out var content, out var problem)) return problem;

		try
		{
			if (OpenXmlPackage.IsEncryptedOfficeFile(content)) return new TemplateProblem.PasswordProtected(path);
		}
		catch (Exception ex) when (IsDamage(ex))
		{
			return new TemplateProblem.Corrupt(path);
		}

		content.Position = 0;
		return content;
	}

	// Damaged content makes the libraries throw nearly anything.
	private static bool IsDamage(Exception exception)
	{
		return exception is not (OperationCanceledException or OutOfMemoryException);
	}

	private async Task<Result<Presentation>> OpenAsync(PresentationIdentifier identifier, bool isEditable,
		CancellationToken ct)
	{
		var opened = await TemplateFile.OpenAsync(_files, identifier, ct).ConfigureAwait(false);
		if (!opened.TryGet(out var template, out var problem)) return problem;

		var isUsed = false;
		try
		{
			var content = template.File.Read();
			// A presentation that is edited grows and is written into its own copy.
			if (isEditable)
			{
				var copy = new MemoryStream();
				content.CopyTo(copy);
				copy.Position = 0;
				return Load(copy, identifier, true, templateEngine);
			}

			var loaded = Load(content, identifier, false, templateEngine, template);
			isUsed = loaded.TryGet(out _, out _);
			return loaded;
		}
		finally
		{
			if (!isUsed) template.Dispose();
		}
	}

	/// <summary>Opens a presentation from its bytes, or says that they are none. It ends <paramref name="use" /> with it.</summary>
	internal static Result<Presentation> Load(MemoryStream content, PresentationIdentifier identifier, bool isEditable,
		ITemplateEngine templateEngine, IDisposable? use = null)
	{
		try
		{
			var document = PresentationDocument.Open(content, isEditable, new OpenSettings { AutoSave = false });
			if (document.PresentationPart?.Presentation is not null)
				return new OpenXmlPresentation(document, content, identifier, templateEngine, use);
		}
		catch (Exception ex) when (IsDamage(ex))
		{
			// The same problem as a package without a presentation.
		}

		return new TemplateProblem.Corrupt(identifier.Path);
	}
}
