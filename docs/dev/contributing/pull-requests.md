---
title: Pull requests
---

From an idea to a merged change.

## Before you write code

For a larger change, open an [issue](https://github.com/thnhmai06/SlideFiller/issues) first, so that the approach is agreed on
before you spend time on it. Look into [Known gaps](/known-gaps): the limit you want to lift may have a reason. Then read
the page about the area. Its headings tell the rules that the code there keeps.

## Make the change

1. Branch from `main`.
2. Write a test that fails without your change.
3. Change the code. [Common changes](/contributing/common-changes) lists the places a new message, problem, setting or table column has to
   reach, and [Code conventions](/contributing/conventions) how the code looks.
4. Update what the change makes wrong, in the same commit:

   | You changed | Update |
   |---|---|
   | How something works | Its page here |
   | A message, a field, a problem or the pipe | Its page under [The protocol](/protocol) |
   | Something users notice | `[Unreleased]` in `CHANGELOG.md`, and `docs/guide` in both languages |
   | What the app looks like | The [pictures](https://github.com/thnhmai06/SlideFiller/blob/main/web/README.md#taking-the-pictures-and-the-film-again) |
   | A library, a tool, a font or a picture | `ACKNOWLEDGEMENTS.md` |

5. Run the [tests](/getting-started/test-and-debug) of what you touched.

## Open it

Open the pull request against `main`. The title is a plain sentence about the change, such as "Wait for the network instead of
skipping a picture", without a prefix such as `feat:`. The template asks what changes and why, and what you tried.

Keep it to one subject. Something else you noticed goes into an issue or a pull request of its own.

A branch in this repository is tested on three systems at each push, and a pull request that is ready for review on the three
others ([Continuous integration](/delivery/ci)). For a draft only CodeQL runs.
It is merged when the checks are green and the maintainer agrees.
