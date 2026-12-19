# wish-clearly

Skills that stop the two ways agents get a request wrong:

1. **The literal genie** — the agent asks one question, decides ten things silently, and comes back mid-loop
   with more questions while you're away.
2. **The telephone game** — the meaning drifts as the request passes user → main agent → subagent.

It is built to run **alongside [superpowers](https://github.com/obra/superpowers)**, not to replace it.
superpowers:brainstorming still runs (look first, play back, approaches, design doc, plan); wish-clearly only
changes the pacing of questions and the shape of hand-offs.

| Skill | Fires when | What changes |
|---|---|---|
| `asking-everything-upfront` | the first clarifying question / design proposal of a non-trivial task, or when you say you'll leave it running | One **Question Sheet**: every decision that's yours, numbered, each with options + a concrete example + `Recommended` + `If no answer`; a numbered list of what the agent decides itself; what it will do while you're away; what "done" means. Questions go out as cards through `AskUserQuestion` (Claude Code) or `question` (OpenCode) when available, text otherwise. No questions mid-work: new ambiguity becomes a logged ruling. |
| `handing-off-verbatim` | writing any prompt for a subagent / parallel agent / reviewer | Hand-off contract: your words verbatim (quote wins), every requirement tagged `[user]` / `[answer N]` / `[ruling]`, a table of phrases with two readings and who decided, a drift check before sending. |

If you tell the agent in the moment to ask fewer questions, it does what you say.

## Install: Claude Code

```bash
claude plugin marketplace add wachirachoomsiri/wish-clearly      # or a local path to this folder
claude plugin install wish-clearly@wish-clearly
```

A SessionStart hook adds a short note so the skills trigger without being named. Skills appear as
`wish-clearly:asking-everything-upfront` and `wish-clearly:handing-off-verbatim`.
For a quick local try: `claude --plugin-dir /path/to/wish-clearly`.

## Install: OpenCode

`opencode.json`:

```json
{ "plugin": ["wish-clearly@git+https://github.com/wachirachoomsiri/wish-clearly.git"] }
```

OpenCode V2 (2.0.4+) uses `"plugins"` instead of `"plugin"`. For a local checkout, give the absolute path of
this folder (it has `index.js`). The plugin registers both skills and injects the same note into the first
message of each top-level session (subagent sessions are skipped, like superpowers does).

Skills only, without the auto-trigger note: OpenCode also reads `~/.claude/skills` and `.claude/skills`, or add
this repo's `skills/` folder to the `skills` array in `opencode.json`.

## Tests

- `tests/scenarios/` — the pressure scenarios (rubrics at the bottom of each file).
- `tests/results/baseline/SUMMARY.md` — what agents did with superpowers alone.
- `tests/results/green/SUMMARY.md` — what they did with wish-clearly.
- `node tests/opencode/test-plugin.mjs` — mock-host test of the OpenCode plugin (V1 and V2).
- `claude plugin validate .` — manifest check.

The scenario files use placeholders for machine paths: set `$SUPERPOWERS_SKILLS` to your superpowers `skills/`
folder and read `<wish-clearly>` as this repo's root before running them.

## License

MIT, see [LICENSE](LICENSE).

## ภาษาไทย (สรุป)

- **asking-everything-upfront:** ให้ agent ถามทุกเรื่องที่เป็นการตัดสินใจของคุณตอนต้นงานในรอบเดียว ผ่านการ์ดคำถาม (AskUserQuestion / question) ถ้ามี แต่ละข้อมีตัวเลือก ตัวอย่าง คำตอบที่แนะนำ และค่าที่จะใช้ถ้าคุณไม่ตอบ ตอบสั้นๆ เช่น `1A 2C` ได้ จากนั้นทำต่อยาวโดยไม่หยุดถาม
- **handing-off-verbatim:** ตอนส่งงานให้ subagent ต้องแนบคำพูดเดิมของคุณแบบคำต่อคำ แยกให้เห็นว่าข้อไหนคุณสั่ง ข้อไหน agent ตัดสินเอง และคำที่อ่านได้สองแบบต้องเขียนไว้ชัดว่าเลือกแบบไหน
- ใช้คู่กับ superpowers ได้: brainstorming ยังทำงานเหมือนเดิม เปลี่ยนแค่จังหวะการถาม
