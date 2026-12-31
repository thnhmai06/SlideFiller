# Writing documentation

There are three kinds of documentation in the repository, for three kinds of readers.

| Documentation | For | Where | Based on |
|---|---|---|---|
| Documentation for users | People in offices who do not program | `docs/guide`, in English and Vietnamese | Microsoft Writing Style Guide, ISO/IEC/IEEE 26514 |
| Developer documentation | People who change SlideFiller, write a client or release it | `docs/dev`, in English | Google Developer Documentation Style Guide, ISO/IEC/IEEE 15289 and 42010 |
| XML documentation | Whoever calls a type or a member | The source files | The conventions of .NET |

We follow the parts of these standards that help a reader, and claim no conformance. The rules for the first are in the
[README of the site](../../../web/README.md#writing). This page is about the second.

## What a page is

A page answers one question of one reader, and says in its first sentence which. The kinds, after ISO/IEC/IEEE 15289:

| Kind | What it does | Examples |
|---|---|---|
| Description | Explains how a part works and why | [The queue](../daemon/workflows/queue.md), [Architecture](../architecture/README.md) |
| Specification | Says exactly what others can rely on | [The protocol](../protocol/README.md) |
| Procedure | Leads through steps to a result | [Releasing a version](../delivery/releasing.md), [the tutorial for clients](../protocol/write-a-client.md) |
| Policy | Says how we work | [Code conventions](conventions.md), this page |
| Report | Records what was found | [Known gaps](../known-gaps.md) |

Do not mix them: a page that explains links to the page that specifies.

## What to write

- Write behaviour and design: what happens, in which order, what is promised, why it was built this way. Leave out what the
  code says itself, such as a list of the types of a module.
- Name a class or a file when it is where the reader goes next.
- Put a decision and its reason on the page it is about, and one line on it in [Decisions](../architecture/decisions.md).
- Say what was tried and rejected when someone could try it again. Give the numbers that decided.
- Change the page in the commit that changes the behaviour. If a sentence is wrong after a change that kept the behaviour,
  the sentence was about the implementation: take it out.

## How to write

- Present tense, active voice. Speak to the reader as *you*.
- Short sentences and common words. Many readers, and the author, did not learn English first.
- One idea in a paragraph. A list or a table only for things that are a list or a table.
- Headings in sentence case that say what the section tells. The first heading of a page is its name in the index.
- Code font for what is typed, a file, a type, a field or a message. Bold for the names of buttons and tabs.
- Text of a link says where it leads. Links between pages are relative.
- Use the words of the app and one word for one thing: run, template, workbook, worksheet, row, slide.
- Use the examples there are: the staff cards for a client, *Diem HK2* with Lop10A, Lop10B and Lop10C for the queue.
- Wrap lines at about 125 characters.

## Diagrams

Draw one when the reader has to follow several parts or steps, with Mermaid in the page. Give each a job: a flowchart for parts
and steps, a sequence diagram for who tells whom, a state diagram for statuses. The text says what matters without the
diagram.

## Examples

An example that can run is run by a test. The clients in [the tutorial](../protocol/write-a-client.md) are taken from the
page and run against a real daemon, so do not change one without `SlideFiller.Daemon.Tests`. The messages in
`tests/fixtures/protocol` are the examples of the contract.

## Add, move or remove a page

1. Put the page in the folder of its area. A branch with several pages has a `README.md` that introduces them.
2. Add it to the [index](../README.md).
3. Name it in `.devin/wiki.json`, which tells DeepWiki which pages to make and what to make them from. DeepWiki allows 30
   pages, so several small ones here share one there.
4. Run `bun run test` in `web`. It finds a page that the index or the wiki lacks, and links that lead nowhere.

DeepWiki reads the default branch. After a merge the wiki changes when it is indexed again, at
<https://deepwiki.com/thnhmai06/SlideFiller>.
