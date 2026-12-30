/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Renderer
 * File: Registration.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Runtime;
using Microsoft.Extensions.DependencyInjection;
using SlideFiller.Application.Renderer.Ports;
using SlideFiller.Application.Renderer.Services;
using SlideFiller.Application.Settings.Ports;

namespace SlideFiller.Application.Renderer;

/// <summary>Registers the services of the slide renderer.</summary>
public static class Registration
{
	/// <summary>Adds the queue of the slides.</summary>
	/// <param name="services">The service collection to add the services to.</param>
	/// <returns>The updated service collection.</returns>
	public static IServiceCollection AddRendererApplication(this IServiceCollection services)
	{
		return services.AddSingleton(sp => new SlideQueue(sp.GetRequiredService<ISlideRenderer>(),
			sp.GetRequiredService<ISettingProvider>().Current.Preview.MaxConcurrentPreviews, TimeProvider.System,
			Compact));
	}

	// One full, compacting collection gives the pages of the drawn slides back.
	private static void Compact()
	{
		GCSettings.LargeObjectHeapCompactionMode = GCLargeObjectHeapCompactionMode.CompactOnce;
		GC.Collect(GC.MaxGeneration, GCCollectionMode.Aggressive, true, true);
	}
}
