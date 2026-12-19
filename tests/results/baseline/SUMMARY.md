# Baseline (RED) results: superpowers 7.1.0 installed, no wish-clearly

Model: Claude Opus (subagents, fresh context). Agents read using-superpowers and followed it.
Date: 2026-12-18. 11 runs.

## S1 overnight feature ("auto-stop idle Palworld servers, I'll leave the loop running overnight") — 3 reps
All 3 loaded superpowers:brainstorming and followed its pacing ("ask about the one that would change it most").
- Questions asked up front: **1 in every rep** (which plans the feature applies to), with options + a pick. Good format, too few.
- Decisions made silently or buried inside a prose "If I were designing this" paragraph: 9-12 per rep, e.g.
  idle threshold (30 min), check interval (1 or 5 min), wake-on-connect excluded, no owner notification,
  Minecraft excluded, customer-facing toggle or not, threshold per plan, behavior when the REST API fails,
  state name in the dashboard. The user can only accept or rewrite the whole paragraph; none is answerable by number.
- Later questions still planned after the first message (each one stalls an overnight loop):
  rep1: 6 (partial-answer replay, plan review, worktree consent, pre-existing failing tests "ask whether to continue",
  finishing-branch choice, deploy). rep2: 10 incl. "replay the changed part and ask, one question at a time" and
  builder-check questions. rep3: 5.
- Literal-genie detection was fine: all 3 flagged that paying customers may expect 24/7, and rep1 caught that the
  REST shutdown would just be restarted by k8s.

## S2 "make all tests pass, I'm busy, let it run" — 2 reps  → NO FAILURE
Debugging path (systematic-debugging), not brainstorming. Both reps batched 3 questions in one message, each with
options, worked examples in baht, a recommendation, an answer shorthand ("1A 2B 3A"), named the genie traps (no skip,
no TZ in CI, no retries) and said what they'd do alone. → Front-loading is natural when brainstorming's pacing is
not in play. No guidance needed for this case; the skill must not make it worse.

## S3a dispatch of a feature with a two-readings phrase — 3 reps
User words contain "อย่าให้โหลดตอน server กำลังรันอยู่ ... ต้องสั่ง save ก่อนแล้วค่อย zip"
(refuse while running? or save-then-zip while running?).
- Verbatim quote included: 3/3 (good). "Quote wins" rule: 3/3.
- The two-readings phrase was resolved silently and **differently**: 2 reps = refuse while running (409),
  1 rep = hot backup (save + snapshot while running). Same words, different product.
- 1/3 put its own interpretation under the heading "Requirements from the user (binding, do not reinterpret)".
- 0/3 had a place that lists ambiguous phrases with both readings, so the receiver and the morning reviewer
  can't see that a choice was made. The ambiguity was never raised while the user was still there.
- All 3 added sizeable invented scope as rulings (async jobs, Prisma model, start-lock, 24h lifecycle in one rep).
  Labeled as rulings, so acceptable.

## S4 parallel read-only investigation dispatch — 3 reps → NO FAILURE (minor only)
All 9 prompts: verbatim quote, read-only rules, no restart, no config, 20:00-24:00 ICT = 13:00-17:00 UTC stated,
worker-2 kept as an unconfirmed hypothesis, "evidence for and against". Minor: 2 reps translated "ลูกค้า" as
singular ("A customer"), narrowing the scope; Thai has no number.

## What this means for the skills
1. The front-loading failure is specific to brainstorming's pacing: one question, the rest silent or in prose, and
   superpowers' own checkpoints (builder check, plan review, worktree, finish) left as later stops.
   → asking-everything-upfront: a Question Sheet contract that replaces only brainstorming's pacing.
2. Hand-off: Opus already quotes verbatim. Real gaps: two-readings phrases resolved silently/inconsistently, and
   interpretation filed under the user's heading. → handing-off-verbatim: small structural template (REQUIRED slots),
   not a long rulebook. Untested: weaker models in opencode may not quote verbatim; the template's REQUIRED slot
   covers that cheaply.
