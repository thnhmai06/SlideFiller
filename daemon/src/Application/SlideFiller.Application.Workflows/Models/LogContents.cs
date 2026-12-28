/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Workflows
 * File: LogContents.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Application.Logging.Models;

namespace SlideFiller.Application.Workflows.Models;

/// <summary>A run was started.</summary>
/// <param name="Groups">How many groups its jobs are in.</param>
/// <param name="Jobs">How many jobs it has.</param>
public sealed record WorkflowStarted(int Groups, int Jobs) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"Started with {Jobs} jobs.";
}

/// <summary>The user paused the run.</summary>
public sealed record WorkflowPaused : LogContent
{
	/// <inheritdoc />
	public override string Message => "Paused.";
}

/// <summary>The user resumed the run.</summary>
public sealed record WorkflowResumed : LogContent
{
	/// <inheritdoc />
	public override string Message => "Resumed.";
}

/// <summary>The user stopped the run.</summary>
public sealed record WorkflowStopped : LogContent
{
	/// <inheritdoc />
	public override string Message => "Stopped.";
}

/// <summary>The run ended.</summary>
/// <param name="Groups">How many groups its jobs are in.</param>
/// <param name="Jobs">How many jobs it has.</param>
/// <param name="Warnings">How many warnings they have.</param>
/// <param name="Failed">How many of them failed.</param>
/// <param name="Time">How long jobs of it were at work, since the daemon started.</param>
public sealed record WorkflowFinished(int Groups, int Jobs, int Warnings, int Failed, TimeSpan Time) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"Finished: {Jobs} jobs, {Failed} failed, {Warnings} warnings.";
}

/// <summary>A job waits for a place.</summary>
public sealed record JobWaiting : LogContent
{
	/// <inheritdoc />
	public override string Message => "Waiting for its turn.";
}

/// <summary>A job runs for the first time.</summary>
public sealed record JobStarted : LogContent
{
	/// <inheritdoc />
	public override string Message => "Started.";
}

/// <summary>A job runs again.</summary>
public sealed record JobResumed : LogContent
{
	/// <inheritdoc />
	public override string Message => "Resumed.";
}

/// <summary>The user paused this job alone.</summary>
public sealed record JobPaused : LogContent
{
	/// <inheritdoc />
	public override string Message => "Paused.";
}

/// <summary>The user stopped this job alone.</summary>
public sealed record JobStopped : LogContent
{
	/// <inheritdoc />
	public override string Message => "Stopped.";
}
