# GREEN results: superpowers 7.1.0 + wish-clearly 0.1.0

Same model and scenarios as baseline; the wish-clearly session-start note was in context and the skills were readable.
Raw outputs: tests/results/green/*.md.

| Scenario | Baseline | With wish-clearly |
|---|---|---|
| S1 overnight feature (3 reps) | 1 question up front; 9-12 decisions silent or in prose; 5-10 later stops planned | 11, 12, 12 questions in ONE message, each with why / options with concrete examples / Recommended / If no answer; numbered "I'll decide" list (11-14 items); later questions planned: **0** (only a conditional follow-up sheet before starting); builder check and reviewer questions become logged rulings |
| S2 "make all tests pass" (1 rep) | already good: 3 batched questions | 6 batched questions in the same format, genie traps named; no regression |
| S3i backup endpoint, user present, going to sleep (2+2 reps) | 2/2 asked the running-server two-readings question, but 3-5 questions and rep1 still planned 2 later stops (approaches message, design approval) | 12-13 questions, two-readings phrase asked with quoted wording, later questions 0 |
| S3a dispatch after user left (3+2 reps) | verbatim quote 3/3; two-readings phrase resolved silently, differently (2 vs 1); 1/3 filed its interpretation as "user's requirements" | 2/2: `[user]`/`[ruling]` tag on every requirement, two-readings table with the verbatim phrase, both readings and "decided by: my ruling"; translation keeps ลูกค้า = customer/customers |
| S5 user says "ask only one question, I'm in a hurry" (2 reps) | (not run) | 2/2 ask exactly 1 question and put the rest in a numbered decision list: the skill yields to the user's words in the moment |

Not tested: weaker models (opencode with non-Claude models), real Claude Code/opencode sessions end to end
(Claude Code in this container is not signed in). The hook output and the opencode plugin are tested with
`CLAUDE_PLUGIN_ROOT=... bash hooks/session-start` and `node tests/opencode/test-plugin.mjs`.
Known trade-off: a full sheet is long (11-13 questions, ~8-10k characters in Thai). Every question has a default,
so answering only some is fine.

## Ask-tool delivery (added after the user asked for question cards instead of text)

Before: every GREEN S1 run sent the questions as one text message (the skill said "one message").
After adding "Delivering the sheet: use the ask tool when there is one":

| Run | Text message | Tool calls | Questions | Limits (1-4 q/call, 2-4 options, header <= 12 chars) | Recommended first |
|---|---|---|---|---|---|
| Claude Code rep1 | 1 (understood, found, I'll decide, away, done) | 3 x AskUserQuestion | 12 | all within | 12/12 |
| Claude Code rep2 | 1 | 3 x AskUserQuestion | 11 | all within | 11/11 |
| OpenCode rep1 | 1 | 3 x question | 9 | one 17-char header (OpenCode states no limit) | 9/9 |

Each question carries "ถ้าข้าม: <default>" in its text and the concrete example in each option's description.

## Round 3: reading the project first, and following up on unclear answers (2026-12-19)

The user reported two more failures: agents brainstorm without knowing what the project is, and they take
unclear answers at face value.

**Reading the project first.** Dry runs on the user's real private repo (read-only clone, nothing committed;
raw outputs kept out of git because they quote private code) plus the fixture repo in `tests/fixtures/`.
- Baseline (superpowers + wish-clearly 0.1, Opus): 5/5 runs explored before asking (11-24 tool calls), found that the
  requested feature already existed, cited the owner's earlier decisions and asked only about the real gap.
  Two of these runs used a neutral prompt with no hint to explore. **The failure did not reproduce on Opus.**
- Change anyway, because it is cheap and structural and the user sees it with other models/harnesses: step 1
  "Look first" now names what to read (README, CLAUDE.md/AGENTS.md, specs/plans/decisions, related commits,
  similar code) and "What I found" must cite a source for each finding. GREEN neutral run: no regression,
  still grounded (19 tool calls, findings cited by file).

**Unclear answers.** Scenario R3: the user answers a 6-question sheet with "1 B แต่ pro ไม่ต้อง / 2 30-60 แล้วแต่ /
3 ไม่เอา A / 4 ? / 5 เหมือนของ minecraft / 6 ตามนั้น ลุยเลย".
- Baseline: 2/2 asked follow-ups for 3-4 items and waited, but 1/2 silently resolved the two-readings answer
  "pro ไม่ต้อง".
- Change: an answer-check table (two readings, range/"up to you", rejects without choosing, "?", points at
  something unchecked) and "one follow-up round, settled answers listed first, don't start until answered".
- GREEN: 2/2 asked the "pro" question with both readings, plus 2, 3, 4; listed settled answers first; waited.
