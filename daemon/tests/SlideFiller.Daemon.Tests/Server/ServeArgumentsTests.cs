/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Daemon.Tests
 * File: ServeArgumentsTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using SlideFiller.Hosts.Server;
using Xunit;

namespace SlideFiller.Daemon.Tests.Server;

/// <summary>Tests of how the arguments of <c>serve</c> are read.</summary>
public sealed class ServeArgumentsTests
{
	/// <summary>An option is never taken as the name of the pipe.</summary>
	[Theory]
	[InlineData("serve", "--pipe")]
	[InlineData("serve", "--pipe", "--detached")]
	public void Parse_PipeWithoutAName_Refused(params string[] args)
	{
		ServeArguments.Parse(args).Should().BeNull();
	}

	/// <summary>A name is read with the other options around it.</summary>
	[Fact]
	public void Parse_PipeWithAName_Read()
	{
		ServeArguments.Parse(["serve", "--pipe", "a", "--detached"]).Should().Be(new ServeArguments("a", true));
	}
}
