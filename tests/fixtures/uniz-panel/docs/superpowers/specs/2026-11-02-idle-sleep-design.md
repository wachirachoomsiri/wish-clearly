# Idle sleep for game servers — design (approved by Wachira 2026-11-02)

## Decisions
- Servers with 0 players for **20 minutes** are put to sleep via `ServerLifecycle.stop()` with reason `idle`.
- Grace period: no sleep in the first 20 minutes after a start.
- Plans: **free = forced**. starter/pro = opt-in toggle "พักเซิร์ฟเวอร์เมื่อไม่มีคนเล่น" (default off).
- Wake: customer presses Start in the dashboard. Wake-on-connect is out of scope (needs a UDP proxy; maybe 2027).
- Dashboard shows "พักอยู่ (ไม่มีผู้เล่น 20 นาที)" with the time it slept. No email/LINE notification.
- If the player count can't be read: do NOT sleep; log `idle-check-skip`.

## Scope
- Minecraft only for now. **Palworld deferred**: its REST `/players` endpoint returns a stale list for up to 60 s
  after a player leaves (issue #42), which would make counts unreliable. Revisit when #42 is fixed.
