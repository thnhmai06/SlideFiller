/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Workflows
 * File: Workflow.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using Microsoft.Extensions.Logging;
using SlideFiller.Application.Logging.Ports;
using SlideFiller.Domain.Workflows.Control;
using SlideFiller.Domain.Workflows.Jobs;
using SlideFiller.Domain.Workflows.Workflows;
using SlideFiller.Shared;
using DomainJob = SlideFiller.Domain.Workflows.Jobs.Job;
using DomainWorkflow = SlideFiller.Domain.Workflows.Workflows.Workflow;

namespace SlideFiller.Application.Workflows.Services;

/// <summary>
///     The live form of a domain run. A derived run adds its jobs in its constructor from its stored input, so the same
///     input gives the same jobs.
/// </summary>
public abstract class Workflow
{
	private readonly Dictionary<DomainJob, Job> _byModel = [];
	private readonly Dictionary<string, Job> _byName = new(Naming.Names);

	// Replaced as a whole, so it can be read while the runtime removes or moves jobs.
	// Adding a job only empties it: jobs are added before the run is shared, and copying it for each would be quadratic.
	private volatile Job[]? _jobs;

	private bool _removed;
	private int _version;

	/// <summary>Creates the run.</summary>
	protected Workflow(string name, string kind, object input)
	{
		Model = new DomainWorkflow(name, kind, input);
	}

	/// <summary>The domain run.</summary>
	public DomainWorkflow Model { get; }

	/// <summary>Name.</summary>
	public string Name => Model.Name;

	/// <summary>What kind of run it is.</summary>
	public string Kind => Model.Kind;

	/// <summary>What the jobs are made from.</summary>
	public object Input => Model.Input;

	/// <summary>Where it stands.</summary>
	public Status Status => Jobs.Select(job => job.Status).Combine();

	/// <summary>Position among the runs; <see langword="null" /> while it is not in the queue.</summary>
	public long? Order => Model.Order;

	/// <summary>1, plus one for every time it goes on again.</summary>
	public int Attempt => Model.Attempt;

	/// <summary>When it was started.</summary>
	public DateTimeOffset Created => Model.Created;

	/// <summary>When it ended.</summary>
	public DateTimeOffset? Finished => Model.Finished;

	/// <summary>The jobs, in queue order.</summary>
	public IReadOnlyList<Job> Jobs => _jobs ?? Refresh();

	/// <summary>How many groups the jobs are in, for a run that tells them apart.</summary>
	public virtual int Groups => 1;

	/// <summary>The log of the run.</summary>
	protected ILog Log => RunLog;

	internal ILog RunLog { get; set; } = null!;

	internal Runtime? Runtime { get; set; }

	/// <summary>Adds a job as the last one.</summary>
	protected TJob Add<TJob>(TJob job) where TJob : Job
	{
		Model.Add(job.Model);
		job.Workflow = this;
		job.Reset();
		_byModel.Add(job.Model, job);
		_byName.Add(job.Name, job);
		_jobs = null;
		return job;
	}

	internal Job Of(DomainJob model)
	{
		return _byModel[model];
	}

	internal Job? Find(string name)
	{
		return _byName.GetValueOrDefault(name);
	}

	internal void Remove(Job job)
	{
		Model.Remove(job.Model);
		_byModel.Remove(job.Model);
		_byName.Remove(job.Name);
		_removed = true;
	}

	// Takes the removed jobs out of the list: once after many, for it is copied whole.
	internal void Settle()
	{
		if (_removed) Refresh();
	}

	internal Outcome Move(IReadOnlyList<string> moved, string? before)
	{
		var outcome = Model.Move(moved, before);
		Refresh();
		return outcome;
	}

	/// <summary>Another number whenever the jobs or their attempts are others.</summary>
	protected int Version => Volatile.Read(ref _version);

	internal void Resume(Job job)
	{
		job.Model.Resume();
		Interlocked.Increment(ref _version);
	}

	internal void Sort()
	{
		Model.Sort();
		Refresh();
	}

	private Job[] Refresh()
	{
		_removed = false;
		Job[] jobs = [.. Model.Jobs.Select(Of)];
		_jobs = jobs;
		Interlocked.Increment(ref _version); // last, so nobody keeps what the old jobs gave under the new number
		return jobs;
	}

	/// <summary>
	///     Called after the last execution of the run ended; <paramref name="over" /> when it is complete, cancelled or
	///     deleted. A later execution of the run waits for it.
	/// </summary>
	public virtual ValueTask OnIdleAsync(bool over)
	{
		return default;
	}

	/// <summary>Gets the log of the run at one of its jobs.</summary>
	public virtual ILog LogOf(Job job)
	{
		return Log.At("job", job.Name, job.Attempt);
	}

	/// <summary>Writes why a job failed.</summary>
	public virtual void LogFailure(Job job, Problem problem, Exception? error)
	{
		LogOf(job).Write(LogLevel.Error, problem, error);
	}

	/// <summary>Called once a job is complete, failed or stopped, after what it wrote itself.</summary>
	public virtual void LogEnded(Job job)
	{
	}
}
