/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Renderer.Tests
 * File: SfSlideRendererTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using SlideFiller.Application.Renderer.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Infrastructure.Renderer.Services;
using SlideFiller.Infrastructure.Storage.Services;
using SlideFiller.Shared;
using Xunit;

namespace SlideFiller.Infrastructure.Renderer.Tests.Integration;

/// <summary>Tests of the slide pictures, drawn from a copy of a real presentation.</summary>
[Trait("Category", "Integration")]
public sealed class SfSlideRendererTests : IDisposable
{
	private readonly string _folder = Path.Combine(Path.GetTempPath(), $"sg-render-{Guid.NewGuid():N}");
	private readonly string _path;
	private readonly string? _user = Environment.GetEnvironmentVariable(NameAndPaths.UserPathVariable);

	/// <summary>Copies the template and moves the user folder, where the pictures go.</summary>
	public SfSlideRendererTests()
	{
		Directory.CreateDirectory(_folder);
		Environment.SetEnvironmentVariable(NameAndPaths.UserPathVariable, _folder);
		_path = Path.Combine(_folder, "Template.pptx");
		File.Copy(Path.Combine("fixtures", "data", "Template.pptx"), _path);
	}

	/// <inheritdoc />
	public void Dispose()
	{
		Environment.SetEnvironmentVariable(NameAndPaths.UserPathVariable, _user);
		Directory.Delete(_folder, true);
	}

	/// <summary>A drawn slide is a PNG, which a new renderer finds without opening the file.</summary>
	[Fact]
	public async Task Draw_Slide_StoredForTheNextRenderer()
	{
		using var renderer = Renderer();
		using var slides = renderer.Open().Require();

		var picture = slides.Draw(1).Require();

		(await File.ReadAllBytesAsync(picture, TestContext.Current.CancellationToken)).Take(4)
			.Should().Equal(0x89, 0x50, 0x4E, 0x47);
		using var held = new FileStream(_path, FileMode.Open, FileAccess.Read, FileShare.None);
		using var next = Renderer();
		next.Find(1).Should().Be(picture);
		Directory.GetFiles(Path.GetDirectoryName(picture)!, "*.tmp").Should().BeEmpty();
	}

	/// <summary>A presentation opened on one thread draws when it is asked from another.</summary>
	[Fact]
	public void Draw_FromAnotherThread_Drawn()
	{
		using var renderer = Renderer();
		IOpenSlides? slides = null;
		OnItsOwnThread(() => slides = renderer.Open().Require());
		using var opened = slides!;

		var picture = default(Result<string>);
		OnItsOwnThread(() => picture = opened.Draw(1));

		picture.Problem.Should().BeNull();
	}

	/// <summary>A slide past the end says why.</summary>
	[Fact]
	public void Draw_SlideOutOfRange_SaysWhy()
	{
		using var renderer = Renderer();
		using var slides = renderer.Open().Require();

		slides.Draw(9).Problem.Should().Be(new TemplateProblem.InvalidSlide(_path, 9));
		slides.Draw(1).Problem.Should().BeNull();
	}

	/// <summary>Another fallback font does not take a picture drawn with the old one.</summary>
	[Fact]
	public void Find_AnotherFallbackFont_NothingStored()
	{
		using var renderer = Renderer();
		using var slides = renderer.Open().Require();
		slides.Draw(1).Require();

		using var other = Renderer("DejaVu Sans");

		other.Find(1).Should().BeNull();
	}

	/// <summary>A save after the pictures were looked up files the drawn picture under the version that is read.</summary>
	[Fact]
	public void Open_SavedSinceTheLookUp_FiledUnderTheReadVersion()
	{
		using var renderer = Renderer();
		renderer.Find(1).Should().BeNull();
		File.SetLastWriteTimeUtc(_path, File.GetLastWriteTimeUtc(_path).AddMinutes(1));

		using var slides = renderer.Open().Require();
		var picture = slides.Draw(1).Require();

		using var next = Renderer();
		next.Find(1).Should().Be(picture);
	}

	/// <summary>A save after the file was read does not move its pictures to the new version.</summary>
	[Fact]
	public void Draw_SavedSinceTheReading_KeepsTheReadVersion()
	{
		using var renderer = Renderer();
		using var slides = renderer.Open().Require();
		File.SetLastWriteTimeUtc(_path, File.GetLastWriteTimeUtc(_path).AddMinutes(1));

		var picture = slides.Draw(1).Require();

		renderer.Find(1).Should().Be(picture);
		using var next = Renderer();
		next.Find(1).Should().BeNull();
	}

	/// <summary>A second open presentation is of the same version and finds what the first drew.</summary>
	[Fact]
	public void Open_Twice_BothDraw()
	{
		using var renderer = Renderer();
		using var first = renderer.Open().Require();
		using var second = renderer.Open().Require();

		var one = first.Draw(1).Require();
		var two = second.Draw(2).Require();

		two.Should().NotBe(one);
		second.Draw(1).Require().Should().Be(one);
	}

	/// <summary>A file that is not there, is held or is not a presentation says which.</summary>
	[Fact]
	public void Open_UnreadableFile_SaysWhy()
	{
		var missing = Path.Combine(_folder, "missing.pptx");
		var damaged = Path.Combine(_folder, "damaged.pptx");
		File.WriteAllText(damaged, "not a presentation");

		Open(missing).Should().Be(new TemplateProblem.NotFound(missing));
		Open(damaged).Should().Be(new TemplateProblem.Corrupt(damaged));
		using var held = new FileStream(_path, FileMode.Open, FileAccess.Read, FileShare.None);
		Open(_path).Should().Be(new TemplateProblem.Locked(_path));
	}

	/// <summary>No picture is written after the renderer is disposed, so the process can end.</summary>
	[Fact]
	public void Draw_AfterDispose_WritesNothing()
	{
		var renderer = Renderer();
		using var slides = renderer.Open().Require();

		renderer.Dispose();

		slides.Draw(1).Problem.Should().NotBeNull();
		Directory.EnumerateFiles(_folder, "*.png", SearchOption.AllDirectories).Should().BeEmpty();
	}

	private static void OnItsOwnThread(Action action)
	{
		var thread = new Thread(() => action());
		thread.Start();
		thread.Join();
	}

	private object? Open(string path)
	{
		using var renderer = new SfSlideRenderer(path, "Arial", NullLogger<SfSlideRenderer>.Instance);
		return renderer.Open().Problem;
	}

	private SfSlideRenderer Renderer(string font = "Arial")
	{
		return new SfSlideRenderer(_path, font, NullLogger<SfSlideRenderer>.Instance);
	}
}
