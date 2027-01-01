---
title: Writing documentation
---

There are three kinds of documentation in the repository, for three kinds of readers.

| Documentation | For | Where | Based on |
|---|---|---|---|
| Documentation for users | People in offices who do not program | `docs/guide`, in English and Vietnamese | Microsoft Writing Style Guide, ISO/IEC/IEEE 26514 |
| Developer documentation | People who change SlideFiller, write a client or release it | `docs/dev`, in English | Google Developer Documentation Style Guide, ISO/IEC/IEEE 15289 and 42010 |
| XML documentation | Whoever calls a type or a member | The source files | The conventions of .NET |

We follow the parts of these standards that help a reader, and claim no conformance. The rules for the first are in the
[README of the site](https://github.com/thnhmai06/SlideFiller/blob/main/web/README.md#writing). This page is about the second.

## What a page is

A page answers one question of one reader, and says in its first sentence which. The kinds, after ISO/IEC/IEEE 15289:

| Kind | What it does | Examples |
|---|---|---|
| Description | Explains how a part works and why | [The queue](/daemon/workflows/queue), [Architecture](/architecture) |
| Specification | Says exactly what others can rely on | [The protocol](/protocol) |
| Procedure | Leads through steps to a result | [Releasing a version](/delivery/releasing), [the tutorial for clients](/protocol/write-a-client) |
| Policy | Says how we work | [Code conventions](/contributing/conventions), this page |
| Report | Records what was found | [Known gaps](/known-gaps) |

Do not mix them: a page that explains links to the page that specifies.

## What to write

- Write behaviour and design: what happens, in which order, what is promised, why it was built this way. Leave out what the
  code says itself, such as a list of the types of a module.
- Name a class or a file when it is where the reader goes next.
- Put a decision and its reason on the page it is about, and one line on it in [Decisions](/architecture/decisions).
- Say what was tried and rejected when someone could try it again. Give the numbers that decided.
- Change the page in the commit that changes the behaviour. If a sentence is wrong after a change that kept the behaviour,
  the sentence was about the implementation: take it out.

## How to write

- Present tense, active voice. Speak to the reader as *you*.
- Short sentences and common words. Many readers, and the author, did not learn English first.
- One idea in a paragraph. A list or a table only for things that are a list or a table.
- Headings in sentence case that say what the section tells. The name of a page is the `title` at its top, not a heading.
- Code font for what is typed, a file, a type, a field or a message. Bold for the names of buttons and tabs.
- Text of a link says where it leads. A link to another page is its address on
  the site, such as `/daemon/logs#levels`, and one to a file of the repository is its address on GitHub.
- Use the words of the app and one word for one thing: run, template, workbook, worksheet, row, slide.
- Use the examples there are: the staff cards for a client, *Diem HK2* with Lop10A, Lop10B and Lop10C for the queue.
- Wrap lines at about 125 characters.

## Diagrams

Draw one when the reader has to follow several parts or steps, with Mermaid in the page. Give each a job: a flowchart for parts
and steps, a sequence diagram for who tells whom, a state diagram for statuses. The text says what matters without the
diagram.

## Examples

An example that can run is run by a test. The clients in [the tutorial](/protocol/write-a-client) are taken from the
page and run against a real daemon, so do not change one without `SlideFiller.Daemon.Tests`. The messages in
`tests/fixtures/protocol` are the examples of the contract.

## The site

Docs7 publishes `docs/dev` from `main` at [thnhmai06-slidefiller.docs7.io](https://thnhmai06-slidefiller.docs7.io), and shows a preview for
a pull request that changes it, but not for one from a fork. The folder is the Docs path in the settings of the site.
Docs7 reads the pages as MDX, where `<` and `{` begin code: write them as code, and give a bare address a text. On
GitHub the pages can be read, but the links between them lead nowhere.

`context7.json` tells Context7 to read these pages and the English documentation for users. Agents ask it for
`/thnhmai06/slidefiller`.

To see the pages as they will be, run `npx @upstash/docs7 dev docs/dev` in the root of the repository.

## Add, move or remove a page

1. Put the page in the folder of its area, with its `title` between two lines `---`. A branch with several pages has an
   `index.md` that introduces them.
2. Add it to the navigation in `docs/dev/docs.json`.
3. Run `bun run test` in `web`. It finds a page that the navigation lacks, and links that lead nowhere.
