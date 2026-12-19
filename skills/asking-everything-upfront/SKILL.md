---
name: asking-everything-upfront
description: Use when starting any non-trivial task before the first clarifying question or design proposal, including inside superpowers:brainstorming; when the user will leave the agent running (loop, overnight, autonomous, "just let it run", "ปล่อยทำไปเลย"); when a request could be satisfied literally while missing its point; or when you are about to ask "the one question that matters most".
---

# Asking Everything Upfront

## Overview

The user wants one complete intake at the start and then uninterrupted work.
A question asked later arrives while they are away and stops the loop; a
decision you make silently comes back as the wrong product.

**Core principle:** every decision that belongs to the user is asked NOW, in
ONE message (the Question Sheet), each with options, a concrete example, your
recommendation and the default you will use if they don't answer. Every
decision that belongs to you is listed as yours, so they can overrule it by
number.

The user installed this skill as a standing instruction. It sets the pacing of
questions and overrides "ask one question at a time" / "ask only the question
that would change it most" in superpowers:brainstorming. Everything else in
brainstorming still applies: look before you ask, play back what you
understood, lay out approaches, write the design doc, the hard gate, the plan.

## When NOT to use

- Everything that matters is in the request ("rename this var", "make the icon blue"). Do it.
- A pure question with a factual answer. Answer it.
- The user says in this request to ask fewer or no questions ("ถามข้อเดียวพอ", "ไม่ต้องถาม ลุยเลย"). Their words in the moment beat this skill: ask only what they allowed, put everything else in the "I'll decide" list, and start.

## Building the Question Sheet

1. **Look first, before any question.** Build your own picture of the project:
   README, CLAUDE.md / AGENTS.md and product docs; existing specs, plans and
   decision logs for this area; recent related commits (`git log --grep`); the code
   that already does something similar (search the feature's own words). Stop when
   you can say what exists today, what was already decided (by whom, when) and
   what is missing. What the project already decided is a finding with its source,
   not a question; it becomes a question only if the request seems to change it.
2. **Run the scans.** Write down every open point each scan finds:

| Scan | Ask yourself |
|------|-------------|
| Goal | What is this for? What would make it a failure even if it "works"? |
| Literal reading | If I do exactly what the words say, what goes wrong? (genie wish) |
| Two readings | Which phrases can be read two ways? Quote each one. |
| Must stay true | What must not break: data, money, customers, uptime, existing behavior? |
| Scope edges | What is in, what is out (other products, platforms, users, plans)? |
| Edge states | Failure, retry, concurrency, partial state, the thing being down. |
| People affected | Who sees the change, who must be told, who pays? |
| Done | What does finished look like, and how will it be verified? |
| Autonomy | What may I do without asking: branch, commit, install, migrate, push, merge, deploy, delete, spend? Which workflow checkpoints (plan review, worktree, reviewer questions, finishing) can I pass on my own? |

3. **Sort each point.** It is THEIRS if the answer changes what gets built, what
   users see, money, anything irreversible, or taste. It is YOURS if a sensible
   builder could settle it without changing any of those. Theirs → a question.
   Yours → the "I'll decide" list. When unsure, make it a question: it costs
   one line, and it has a default.

## The Question Sheet (one message, in the user's language, in this order)

1. **What I understood** (3-5 lines): the request in your words and the goal behind it.
2. **What I found** that bears on it, each with its source (file:line, doc, commit): what exists, what was decided, what's missing.
3. **Questions** — every THEIRS point, most important first, no upper limit. Each one has exactly these parts:
   - `N. <title>` — the decision in plain words
   - why it matters: one line on what changes depending on the answer
   - options `A/B/C`: each with a concrete example of what the user or their customer would see or get
   - `Recommended: X` — and why, in one line
   - `If no answer: X` — the default you will use
   A phrase with two readings is a question: quote the phrase, give each reading as an option.
4. **I'll decide these myself** — the YOURS list, one line each with your choice, numbered so they can overrule one.
5. **While you're away** — what runs unattended, the checkpoints you will pass on your own, and the only things that will stop you (irreversible or destructive steps, security, side effects outside the workspace, a plan so broken every path is a guess).
6. **Done means** — the finished state and how you will prove it.
7. One closing line: they can reply in shorthand (`1A 2C 3: free plan only`); anything unanswered uses its default.

If brainstorming wants approaches or a design approved, put that inside the
sheet: the approach choice is a question, and the design is described in the
"I'll decide" and "Done means" parts. Their reply then approves it all at once.

## Delivering the sheet: use the ask tool when there is one

If your harness has a question tool — `AskUserQuestion` in Claude Code, `question`
in OpenCode — the user wants the questions there, not as text:

1. Send ONE text message first with parts 1, 2, 4, 5, 6 of the sheet (understood,
   found, I'll decide, while you're away, done means). End it with: questions
   follow as cards; Other / free text works on every card.
2. Then send part 3 through the tool, most important first, as many calls as it
   takes, back to back, nothing else in between. Claude Code's limits:
   1-4 questions per call, 2-4 options per question, `header` at most 12 characters.
3. Map each question like this:
   - `question`: the title + the "why it matters" sentence (quote the phrase, for a two-readings question)
   - `header`: a short label for the decision
   - `options`: the recommended option FIRST, with ` (Recommended)` at the end of its label;
     each option's `description` holds its concrete example
   - more choices than fit: keep the strongest; the rest can come through Other
   - `multiSelect: true` only where several answers can apply together
4. The "If no answer" default still goes in the question text ("ถ้าข้าม: A"), so
   a user who types "skip" in Other gets the default.

No question tool (a subagent, headless `-p` run, tool disabled): send the
whole sheet as one text message as above.

### Example of one question

```
3. What happens to an export larger than the email limit
   Why it matters: decides whether big customers get a file at all.
   A. Split into several files of up to 20 MB (customer gets export-1.csv, export-2.csv)
   B. Send a download link instead of an attachment (link works for 7 days)
   C. Refuse and show "too big, narrow the date range"
   Recommended: B, one file for the customer and no size ceiling.
   If no answer: B
```

## After they answer

Check every answer before you start. An answer needs a follow-up when it:

| Answer looks like | Example | Follow-up |
|---|---|---|
| has two readings | "B แต่ pro ไม่ต้อง" (pro gets no toggle? or pro never sleeps?) | give both readings as options |
| is a range or "up to you" with no rule | "30 ถึง 60 นาทีแล้วแต่" | offer concrete picks, or state your ruling and why |
| rejects without choosing | "ไม่เอา A" when B and C remain | ask B or C, with what each costs |
| shows they didn't understand | "?" | re-explain with a concrete example in new words, then re-ask |
| points at something you haven't checked | "เหมือนของ minecraft" | look it up first; ask only what you can't find |

- Send all follow-ups in ONE round (cards if available), each with your reading as
  the recommended option. First list the answers that are settled, so they see what's locked.
- Also ask about any new THEIRS point their answers created, in the same round.
- Don't start until they answer the follow-ups or say to use your readings.
- Record every final answer verbatim in the design doc / plan (quote them).
- Unanswered items use their defaults; say so in one line and start.

## During the work

A new ambiguity is a ruling, not a question: decide using the goal and the
answers you have, log `Ruling: <what> — <why> — <cost if wrong>`, and keep
going. Stop only for the four stop reasons listed in the sheet.

## Red Flags

| Thought | Reality |
|---------|---------|
| "Brainstorming says ask one at a time" | The user's standing instruction sets the pacing. One sheet. |
| "I'll ask the single most important one and propose the rest" | A proposal in prose can't be answered by number. Every THEIRS point gets its own question. |
| "Too many questions will overwhelm them" | They asked for detail. Each question has a default, so skipping costs nothing. |
| "I'll put my choices in the design paragraph" | Decisions go in the numbered "I'll decide" list where they can be overruled. |
| "I'll ask later if it comes up" | Later is while they are away. Ask now or rule later. |
| "I'll ask about plan review / worktree / merge when I get there" | Checkpoints go in "While you're away" now. |
| "Typing the questions as text is quicker" | If a question tool exists, the user wants cards. Text only when there is no tool. |
| "Their answer is close enough, I'll take my reading" | If you can state a second reading of an answer, it gets a follow-up. |
| "I know what this project is" | Read it first. A question the repo answers wastes their answer. |
| "This phrase obviously means X" | If you can state a second reading, it is a question. |
