/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Renderer
 * File: Registration.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Renderer.Ports;
using SlideFiller.Application.Settings.Ports;
using SlideFiller.Infrastructure.Renderer.Services;
using Syncfusion.Licensing;

namespace SlideFiller.Infrastructure.Renderer;

/// <summary>Registers what draws the slides of a presentation.</summary>
public static class Registration
{
	/// <summary>Adds the renderer of one presentation and activates the Syncfusion license.</summary>
	/// <param name="services">The service collection to add the services to.</param>
	/// <param name="path">The presentation file.</param>
	/// <returns>The updated service collection.</returns>
	public static IServiceCollection AddRendererServices(this IServiceCollection services, string path)
	{
		var licenseKey = SyncfusionLicense.Key;
		if (!string.IsNullOrWhiteSpace(licenseKey) && licenseKey != "empty")
			SyncfusionLicenseProvider.RegisterLicense(licenseKey);

		return services.AddSingleton<ISlideRenderer>(sp => new SfSlideRenderer(Path.GetFullPath(path),
			sp.GetRequiredService<ISettingProvider>().Current.Preview.FallbackFont,
			sp.GetRequiredService<ILogger<SfSlideRenderer>>()));
	}
}
