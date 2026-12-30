/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Architecture.Tests
 * File: LayerRuleTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Xml.Linq;
using FluentAssertions;
using Xunit;

namespace SlideFiller.Architecture.Tests;

/// <summary>
///     Clean Architecture dependency rules, checked on the project files: Domain depends on nothing but Domain and
///     Shared; Application on Domain, Application and Shared; Infrastructure never on the exe.
/// </summary>
public sealed class LayerRuleTests
{
	private static readonly string[] OuterPackages =
	[
		"Serilog", "DocumentFormat.OpenXml", "ExcelDataReader", "NetVips", "OpenCvSharp",
		"Microsoft.Data.Sqlite", "Dapper", "dbup",
		"Avalonia", "Microsoft.EntityFrameworkCore", "System.Text.Json", "Syncfusion", "SkiaSharp"
	];

	private static readonly Project[] Projects = LoadProjects();

	/// <summary>
	///     Allowed Application-to-Application references per module (Domain and Shared are always allowed).
	///     Modules depend on one another only along these edges.
	/// </summary>
	private static readonly Dictionary<string, string[]> ApplicationEdges = new()
	{
		["Cloud"] = [],
		["Documents"] = [],
		["Images"] = [],
		["Logging"] = [],
		["Renderer"] = ["Settings"],
		["Settings"] = ["Workflows"],
		["Storage"] = [],
		["Updates"] = ["Settings", "Workflows"],
		["Workflows"] = ["Logging", "Storage"],
		["Generation"] = ["Cloud", "Documents", "Images", "Logging", "Settings", "Storage", "Workflows"]
	};

	/// <summary>Domain projects reference only Domain projects and the shared kernel.</summary>
	[Fact]
	public void Domain_ReferencesOnlyDomainAndShared()
	{
		Violations("Domain", r => !r.StartsWith("SlideFiller.Domain.") && r != "SlideFiller.Shared")
			.Should().BeEmpty();
	}

	/// <summary>Application projects never reference Infrastructure or the exe project.</summary>
	[Fact]
	public void Application_ReferencesOnlyInnerLayers()
	{
		Violations("Application",
				r => !r.StartsWith("SlideFiller.Domain.") && !r.StartsWith("SlideFiller.Application.")
				                                          && r != "SlideFiller.Shared")
			.Should().BeEmpty();
	}

	/// <summary>Infrastructure projects never reference the exe project.</summary>
	[Fact]
	public void Infrastructure_DoesNotReferenceExe()
	{
		Violations("Infrastructure", r => r == "SlideFiller").Should().BeEmpty();
	}

	/// <summary>Application modules reference only the modules the module map allows.</summary>
	[Fact]
	public void ApplicationModules_FollowTheModuleMap()
	{
		var found = Projects.Where(p => p.Layer == "Application").SelectMany(p =>
		{
			var module = p.Name["SlideFiller.Application.".Length..];
			var allowed = ApplicationEdges.TryGetValue(module, out var a) ? a : [];
			return p.References.Where(r => r.StartsWith("SlideFiller.Application.")
			                               && r != "SlideFiller.Application.Storage"
			                               && !allowed.Contains(r["SlideFiller.Application.".Length..]))
				.Select(r => $"{p.Name} -> {r}");
		});
		found.Should().BeEmpty();
	}

	/// <summary>An Infrastructure module never references another module's Infrastructure, except the shared helpers.</summary>
	[Fact]
	public void InfrastructureModules_DoNotReferenceEachOther()
	{
		string[] shared = ["Persistence", "Storage"];
		var found = Projects.Where(p => p.Layer == "Infrastructure").SelectMany(p =>
			p.References.Where(r => r.StartsWith("SlideFiller.Infrastructure.")
			                        && !shared.Contains(r["SlideFiller.Infrastructure.".Length..]))
				.Select(r => $"{p.Name} -> {r}"));
		found.Should().BeEmpty();
	}

	/// <summary>Domain and Application stay free of framework and I/O packages.</summary>
	[Theory]
	[InlineData("Domain")]
	[InlineData("Application")]
	public void InnerLayers_HaveNoOuterPackages(string layer)
	{
		var found = Projects.Where(p => p.Layer == layer)
			.SelectMany(p => p.Packages.Where(pkg => OuterPackages.Any(o =>
				pkg.StartsWith(o, StringComparison.OrdinalIgnoreCase))).Select(pkg => $"{p.Name} -> {pkg}"));
		found.Should().BeEmpty();
	}

	/// <summary>The client library uses nothing of the daemon but the protocol.</summary>
	[Fact]
	public void Client_ReferencesOnlyProtocol()
	{
		OnlyReferences("SlideFiller.Client", "SlideFiller.Protocol").Should().BeEmpty();
	}

	/// <summary>The protocol is made of the domain's own types.</summary>
	[Fact]
	public void Protocol_ReferencesOnlyDomainAndShared()
	{
		OnlyReferences("SlideFiller.Protocol", "SlideFiller.Domain.", "SlideFiller.Shared").Should().BeEmpty();
	}

	/// <summary>Only the hosts and the client know what goes over the wire.</summary>
	[Fact]
	public void Protocol_IsReferencedOnlyByTheHostAndTheClient()
	{
		Projects.Where(p => p.References.Contains("SlideFiller.Protocol")).Select(p => p.Name)
			.Should().BeEquivalentTo("SlideFiller.Client", "SlideFiller.Hosts.Renderer", "SlideFiller.Hosts.Server");
	}

	/// <summary>A workflow knows nothing about the business it runs.</summary>
	[Fact]
	public void Workflows_DoNotReferenceDocumentsImagesOrGeneration()
	{
		var workflows = Projects.Where(p => p.Name.EndsWith(".Workflows", StringComparison.Ordinal)).ToList();

		workflows.Should().NotBeEmpty();
		workflows.SelectMany(p => p.References.Where(r => r.EndsWith(".Documents", StringComparison.Ordinal) ||
		                                                  r.EndsWith(".Images", StringComparison.Ordinal) ||
		                                                  r.EndsWith(".Generation", StringComparison.Ordinal))
			.Select(r => $"{p.Name} -> {r}")).Should().BeEmpty();
	}

	/// <summary>
	///     The server host sits on Application and the protocol; only its start and its composition root bring
	///     Infrastructure.
	/// </summary>
	[Fact]
	public void Server_DoesNotUseInfrastructure()
	{
		var folder = Path.Combine(SolutionRoot(), "src", "Hosts", "SlideFiller.Hosts.Server");
		var files = Directory.EnumerateFiles(folder, "*.cs", SearchOption.AllDirectories)
			.Where(f => !Path.GetRelativePath(folder, f).StartsWith("obj", StringComparison.Ordinal) &&
			            Path.GetFileName(f) is not ("ServerHost.cs" or "Composition.cs")).ToList();
		files.Should().NotBeEmpty();
		files.Where(f => File.ReadAllText(f).Contains("SlideFiller.Infrastructure")).Should().BeEmpty();
	}

	/// <summary>A host is a way into the program: only the exe knows one, so no host knows another.</summary>
	[Fact]
	public void Hosts_AreReferencedOnlyByTheExe()
	{
		var edges = Projects.SelectMany(p => p.References
			.Where(r => r.StartsWith("SlideFiller.Hosts.", StringComparison.Ordinal))
			.Select(r => $"{p.Name} -> {r}"));

		edges.Should().BeEquivalentTo(
			"SlideFiller.Daemon -> SlideFiller.Hosts.Renderer",
			"SlideFiller.Daemon -> SlideFiller.Hosts.Server");
	}

	/// <summary>The daemon does not draw: its host references no project of the renderer.</summary>
	[Fact]
	public void ServerHost_ReferencesNoRenderer()
	{
		var server = Projects.Single(p => p.Name == "SlideFiller.Hosts.Server");

		server.References.Where(r => r.EndsWith(".Renderer", StringComparison.Ordinal)).Should().BeEmpty();
	}

	/// <summary>Syncfusion and SkiaSharp stay in the renderer's Infrastructure.</summary>
	[Fact]
	public void DrawingPackages_AreOnlyInTheRenderer()
	{
		var users = Projects.SelectMany(p => p.Packages
			.Where(package => package.StartsWith("Syncfusion", StringComparison.Ordinal) ||
			                  package.StartsWith("SkiaSharp", StringComparison.Ordinal))
			.Select(package => (p.Name, Package: package.Split('.')[0]))).Distinct();

		// Both being found there shows that the scan sees them at all.
		users.Should().BeEquivalentTo([
			("SlideFiller.Infrastructure.Renderer", "Syncfusion"),
			("SlideFiller.Infrastructure.Renderer", "SkiaSharp")
		]);
	}

	/// <summary>The daemon knows nothing of the renderer, but for the exe that hands over to its host.</summary>
	[Fact]
	public void Renderer_IsReferencedOnlyByItselfAndTheExe()
	{
		var edges = Projects.Where(p => !p.Name.EndsWith(".Renderer", StringComparison.Ordinal))
			.SelectMany(p => p.References.Where(r => r.EndsWith(".Renderer", StringComparison.Ordinal))
				.Select(r => $"{p.Name} -> {r}"));

		edges.Should().Equal("SlideFiller.Daemon -> SlideFiller.Hosts.Renderer");
	}

	private static IEnumerable<string> OnlyReferences(string project, params string[] allowed)
	{
		var found = Projects.Where(p => p.Name == project).ToList();
		if (found.Count == 0)
			return [$"{project} not found"];
		return found.SelectMany(p => p.References
			.Where(r => !allowed.Any(a => a.EndsWith('.') ? r.StartsWith(a) : r == a))
			.Select(r => $"{p.Name} -> {r}"));
	}

	private static IEnumerable<string> Violations(string layer, Func<string, bool> forbidden)
	{
		return Projects.Where(p => p.Layer == layer)
			.SelectMany(p => p.References.Where(forbidden).Select(r => $"{p.Name} -> {r}"));
	}

	private static string SolutionRoot()
	{
		var dir = new DirectoryInfo(AppContext.BaseDirectory);
		while (dir is not null && dir.GetFiles("SlideFiller.slnx").Length == 0)
			dir = dir.Parent;
		return dir?.FullName ?? throw new InvalidOperationException("SlideFiller.slnx not found");
	}

	private static Project[] LoadProjects()
	{
		return Directory.EnumerateFiles(Path.Combine(SolutionRoot(), "src"), "*.csproj", SearchOption.AllDirectories)
			.Where(f => !f.Contains($"{Path.DirectorySeparatorChar}obj{Path.DirectorySeparatorChar}"))
			.Select(f =>
			{
				var xml = XDocument.Load(f);
				var name = Path.GetFileNameWithoutExtension(f);
				var layer = name.Split('.').ElementAtOrDefault(1) ?? "";
				return new Project(name, layer,
					xml.Descendants("ProjectReference")
						.Select(e =>
							Path.GetFileNameWithoutExtension(
								((string?)e.Attribute("Include") ?? "").Replace('\\', '/'))).ToArray(),
					xml.Descendants("PackageReference").Select(e => (string?)e.Attribute("Include") ?? "").ToArray());
			}).ToArray();
	}

	private sealed record Project(string Name, string Layer, string[] References, string[] Packages);
}