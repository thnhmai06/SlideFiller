---
title: Progress and Results
---

Both tabs are the feature `src/features/runs`: the same tree with other commands and another order.

## The tree

A run is a tree in Progress and Results: run, template slide, workbook, worksheet, row. A run always shows its
template slides, also with one. There is no command for a template or a workbook: theirs go to the worksheets under
them. A name is unique inside its parent only, so what keys or compares a worksheet takes its template too (`keyOf`).
A vertical line marks each open level while the pointer is on the run, and only the innermost one otherwise
(`.kit-run__body` in `ui-kit.css`).

## What is open

One of a kind is open at a time, and what is opened is scrolled into view (`reveal` of `Fold`). The preview of the rows
in New is the exception: the page stays where it is.
