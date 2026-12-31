/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Updates
 * File: VelopackSource.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Application.Settings.Ports;
using SlideFiller.Domain.Settings;
using SlideFiller.Domain.Updates;
using SlideFiller.Infrastructure.Updates.Adapters;
using Velopack;
using Velopack.Locators;
using Velopack.Sources;
using IUpdateSource = SlideFiller.Application.Updates.Ports.IUpdateSource;

namespace SlideFiller.Infrastructure.Updates.Services;

/// <summary>Reads the releases from GitHub with Velopack.</summary>
internal sealed class VelopackSource(ISettingProvider settings) : IUpdateSource
{
	private const string Repository = "https://github.com/thnhmai06/SlideFiller";

	// There is no locator, and no manager, in a process that did not start Velopack.
	private readonly Lazy<UpdateManager?> _manager = new(() => VelopackLocator.IsCurrentSet
		? Create(settings, UpdateChannel.Stable)
		: null);

	// A manager reads one channel for good, so each check makes its own, and the download goes on with it.
	private (UpdateManager Manager, UpdateInfo Update)? _found;

	/// <inheritdoc />
	public bool IsPackaged => _manager.Value is { IsInstalled: true };

	/// <inheritdoc />
	public string Version => _manager.Value!.CurrentVersion!.ToString();

	/// <inheritdoc />
	public Release? Waiting => IsPackaged && _manager.Value!.UpdatePendingRestart is { } asset
		? ToRelease(asset)
		: null;

	/// <inheritdoc />
	public async Task<Release?> CheckAsync(UpdateChannel channel, CancellationToken cancellationToken)
	{
		// Velopack's check takes no token, so only the wait for it can be given up.
		var manager = Create(settings, channel);
		var update = await manager.CheckForUpdatesAsync().WaitAsync(cancellationToken).ConfigureAwait(false);

		// Velopack compares with this copy only, and another channel may have less than what is downloaded already.
		if (manager.UpdatePendingRestart is { } waiting && update?.TargetFullRelease.Version <= waiting.Version)
			update = null;

		_found = update is null ? null : (manager, update);
		return update is null ? null : ToRelease(update.TargetFullRelease);
	}

	/// <inheritdoc />
	public Task DownloadAsync(Action<int> progress, CancellationToken cancellationToken)
	{
		var (manager, update) = _found!.Value;
		return manager.DownloadUpdatesAsync(update, progress, cancelToken: cancellationToken);
	}

	private static UpdateManager Create(ISettingProvider settings, UpdateChannel channel)
	{
		return new UpdateManager(new GithubSource(Repository, null, channel == UpdateChannel.Prerelease,
			new ProxiedDownloader(settings)));
	}

	private static Release ToRelease(VelopackAsset asset)
	{
		return ReleaseNotes.Parse(asset.NotesMarkdown) with { Version = asset.Version.ToString(), Size = asset.Size };
	}
}
