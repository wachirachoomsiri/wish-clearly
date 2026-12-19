---
name: handing-off-verbatim
description: Use when writing a prompt, brief or task description for a subagent, a parallel agent, a reviewer or another session; when turning the user's words into requirements, a spec or a plan; or when passing work across any hop (user → main agent → subagent) where meaning can drift like a game of telephone.
---

# Handing Off Verbatim

## Overview

Every hop that retells the user's request can change it: a phrase with two
readings gets resolved silently, a translation narrows a word, your guess gets
filed as their requirement. The receiver can't tell, so it builds the wrong
thing with full confidence.

**Core principle:** the receiver gets the user's own words, and can see exactly
which lines are theirs and which are yours.

## The hand-off contract

Every prompt you send to another agent contains these sections, in this order.
Sections marked REQUIRED are present even when short.

1. **Task in one line** — what this agent does and where it fits.
2. **User's words (REQUIRED)** — the user's message(s) verbatim, in their
   original language, in a quote block, plus their verbatim answers from the
   Question Sheet if there was one. Never a summary. State: "This quote is the
   source of truth; if anything below disagrees with it, the quote wins and you
   report the conflict."
   If you add a translation, label it `My translation:` and keep words the
   original leaves open open (Thai `ลูกค้า` = customer OR customers; don't pick one).
3. **Requirements (REQUIRED)** — each line tagged with its source:
   - `[user]` + the quoted fragment it comes from, or
   - `[answer N]` for an answer from the Question Sheet, or
   - `[ruling]` for your own decision, with `— why — cost if wrong`.
   Your interpretation is never tagged `[user]`.
4. **Phrases with two readings (REQUIRED, write "none" if none)** — a table:

   | Phrase (verbatim) | Reading A | Reading B | Used | Decided by |
   |---|---|---|---|---|

   "Decided by" is `user, answer N` or `my ruling`. A ruling here is isolated in
   one place in the code so it can be flipped.
5. **Context the receiver can't know** — interfaces, earlier decisions, facts you found (each with its source).
6. **Limits** — what it must not do, in the user's words where they gave them.
7. **Report contract** — what to return, and: "List any requirement you could
   not meet as written, and any place where the user's words and this prompt
   seemed to disagree."

## Before you send: the drift check

Read your prompt as the receiver, with only the quote to go on:

- Every `[user]` line: is it in the quote, or is it your reading of the quote?
  If it's your reading, it's `[ruling]`.
- Every number, unit, time and time zone: same as the user wrote? Converted
  explicitly (e.g. `20:00-24:00 Asia/Bangkok = 13:00-17:00 UTC`)?
- Every "don't" / "only" / "never" the user said: present in Limits?
- Any phrase you resolved without listing it in the two-readings table? Add it.

## When the user is still reachable

A phrase with two readings that changes what gets built goes to the user
before the hand-off, as a question (see wish-clearly:asking-everything-upfront).
The table above is for what is left after that.

## When results come back

Report to the user what the receiver found, attributed: "the investigator
found X (evidence)" — not a smoothed retelling. Carry its conflicts and unmet
requirements through unchanged.
