/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Domain.Generation
 * File: RowStatus.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

namespace SlideFiller.Domain.Generation.Jobs;

/// <summary>What happens to a row at work.</summary>
public enum RowStatus
{
	/// <summary>It is being made.</summary>
	Processing,

	/// <summary>It is finished.</summary>
	Done,

	/// <summary>What was got ready ahead is done, and its turn has not come.</summary>
	Waiting
}
