/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Domain.Settings
 * File: Setting.UpdateSetting.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

namespace SlideFiller.Domain.Settings;

/// <summary>Which releases of the app are offered.</summary>
public enum UpdateChannel
{
	/// <summary>Only finished releases.</summary>
	Stable,

	/// <summary>Finished releases and pre-releases.</summary>
	Prerelease
}

public sealed partial record Setting
{
	/// <summary>
	///     Setting related to the updates of the app.
	/// </summary>
	public sealed record UpdateSetting
	{
		/// <summary>Gets whether updates are fetched without asking.</summary>
		public bool AutoUpdate { get; init; } = true;

		/// <summary>Gets the channel chosen, or <see langword="null" /> while nobody chose one.</summary>
		public UpdateChannel? Channel { get; init; }

		/// <summary>Finds the channel to follow: the chosen one, else the one the running version comes from.</summary>
		/// <param name="version">The running version, as a semantic version.</param>
		public UpdateChannel ChannelOf(string version)
		{
			return Channel ?? (version.Split('+')[0].Contains('-') ? UpdateChannel.Prerelease : UpdateChannel.Stable);
		}
	}
}
