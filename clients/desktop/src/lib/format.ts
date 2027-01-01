/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: format.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

const number = new Intl.NumberFormat();

/** A number as the region of the machine writes it, whatever the language of the app. */
export const formatNumber = (value: number) => number.format(value);

/**
 * The time of a line of a log, `dd/mm/yyyy hh:mm:ss +hh:mm`, as the daemon wrote it: a log reads the same on every
 * machine, whatever its region.
 */
export const logTime = (at: string) =>
  at.replace(
    /^(\d+)-(\d+)-(\d+)T(\d+:\d+:\d+)(?:\.\d+)?(Z|[+-]\d+:\d+)$/,
    (_, year, month, day, time, zone) => `${day}/${month}/${year} ${time} ${zone === "Z" ? "+00:00" : zone}`,
  );

/** The size of a file in a log, with a dot in every region. */
export const logSize = (bytes: number) => {
  const megabytes = bytes / 1024 / 1024;
  return megabytes < 0.1 ? `${Math.ceil(bytes / 1024)} KB` : `${megabytes.toFixed(1)} MB`;
};

const twoDigits = new Intl.NumberFormat(undefined, { minimumIntegerDigits: 2 });

/** A count in a head or a total: one under ten is written with two digits. */
export const formatCount = (value: number) => twoDigits.format(value);

const percent = new Intl.NumberFormat(undefined, { style: "percent" });
export const formatPercent = (part: number) => percent.format(part);

// Making a formatter is slow, and a long log writes hundreds of times.
const date = { day: "2-digit", month: "2-digit", year: "numeric" } as const;
const day = new Intl.DateTimeFormat(undefined, date);
const dayOfRelease = new Intl.DateTimeFormat(undefined, { ...date, timeZone: "UTC" });
const clock = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const formatDate = (at: string) => day.format(new Date(at));
/** A release has a day and no time. The daemon tells it as midnight in UTC, which is another day west of there. */
export const formatDayOfRelease = (at: string) => dayOfRelease.format(new Date(at));
/** The date, which always carries the year, and the time to the second. */
export const formatDateTime = (at: string) => `${formatDate(at)} ${clock.format(new Date(at))}`;
