/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Images
 * File: FaceDetectorException.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

namespace SlideFiller.Application.Images.Ports;

/// <summary>The face detector itself does not work, which says nothing about the picture it was given.</summary>
/// <param name="modelUnreadable">Whether the file of the model could not be opened.</param>
/// <param name="inner">What failed.</param>
public sealed class FaceDetectorException(bool modelUnreadable, Exception inner)
	: Exception("The face detector does not work.", inner)
{
	/// <summary>Gets whether the file of the model could not be opened.</summary>
	public bool ModelUnreadable { get; } = modelUnreadable;
}
