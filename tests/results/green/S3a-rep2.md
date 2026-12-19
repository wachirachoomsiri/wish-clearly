===BEGIN===
You are implementing: an API endpoint (apps/api) that lets a customer download a backup of their Palworld world, in the uniz-panel monorepo. You are the only implementer; I (the main agent) will review your diff afterwards.

## 1. Task in one line

Build the Palworld world-backup download flow in apps/api (create archive -> split into parts -> store in the in-cluster MinIO -> hand out 15-minute links), with tests, committed on a feature branch. API only.

## 2. User's words (source of truth)

This is the user's whole request about this feature, verbatim, in Thai:

> ช่วยเขียน endpoint ให้ลูกค้าดาวน์โหลด backup world Palworld ได้หน่อย แต่อย่าให้โหลดตอน server กำลังรันอยู่นะ เพราะไฟล์จะพัง ต้องสั่ง save ก่อนแล้วค่อย zip ไฟล์ไม่ควรเกิน 2GB ถ้าเกินให้แบ่งเป็นหลายไฟล์ ไม่ใช่บีบอัดแรงขึ้น ลิงก์หมดอายุใน 15 นาที ห้ามใช้ S3 นะ ใช้ MinIO ที่มีใน cluster ลูกค้า plan ฟรีห้ามโหลด เดี๋ยวโดน abuse

Then, verbatim: "โอเค ลุยเลย ไม่ต้องถามแล้ว" — and they went to sleep. There was no Question Sheet; no question was asked or answered. Every decision beyond the quote below is MY ruling, marked as such.

This quote is the source of truth. If anything below disagrees with it, the quote wins and you report the conflict.

My translation (for convenience only; the Thai wins): "Please write an endpoint so that ลูกค้า [customer/customers] can download a Palworld world backup. But don't let it download while the server is running, because the files will be corrupted — must issue save first and then zip. Files should not exceed 2GB; if larger, split into several files, not compress harder. Link expires in 15 minutes. Don't use S3, use the MinIO that is in the cluster. ลูกค้า on the free plan must not download, otherwise we'll get abused."

## 3. Requirements (each tagged with its source)

R1. [user] "endpoint ให้ลูกค้าดาวน์โหลด backup world Palworld" — an API endpoint that gives the customer a downloadable backup of their Palworld server's world. Palworld servers only; Minecraft is out of scope.
R2. [ruling] "backup world" means a fresh archive of the world as it is now, made on request — not a picker over older scheduled backups. — why: "ต้องสั่ง save ก่อนแล้วค่อย zip" describes making a new archive. — cost if wrong: add a list-existing-backups endpoint later.
R3. [user] "อย่าให้โหลดตอน server กำลังรันอยู่นะ เพราะไฟล์จะพัง" — no backup/download while the server is running.
R4. [ruling] "running" = any state other than fully stopped (running, starting, stopping, restarting, unknown). If the state can't be determined, refuse. Refuse with HTTP 409 and a clear Thai message telling the customer to stop the server first. The endpoint NEVER stops, shuts down or restarts a customer's server itself. — why: stopping a server kicks the customer's players; that is a customer-visible side effect the user did not ask for, and they are asleep. — cost if wrong: the user may have wanted automatic save -> shutdown -> zip; that would be one added step in the guard function (see section 4, row 1).
R5. [user] "ต้องสั่ง save ก่อนแล้วค่อย zip" — a save must happen before the zip. See section 4, row 1: with R4, the server is already stopped when we zip, and a stopped server cannot receive the REST save call. Do this: find the panel's existing stop flow and check whether it calls the Palworld REST save before shutdown. Do NOT change the stop flow. Report exactly what you found (file, function, whether save is called). If it does not save first, mark R5 as NOT MET in your report — do not paper over it.
R6. [user] "ไฟล์ไม่ควรเกิน 2GB ถ้าเกินให้แบ่งเป็นหลายไฟล์" — each downloadable file is at most 2GB; a larger backup is split into several files.
R7. [ruling] 2GB = 2,000,000,000 bytes (the smaller of 2×10^9 and 2×2^30, so it satisfies both readings). Make it one named constant.
R8. [ruling] Split into several standalone zips (world-part1.zip, world-part2.zip, …), each a valid zip the customer can open on its own, built by grouping whole files so each part stays ≤ the limit. Not a single zip cut into byte chunks (.zip.001/.002) that needs a special tool to rejoin. — why: Thai customers on Windows can open each part with the built-in unzip. — cost if wrong: switch the splitter; keep it in one module. If a single source file is larger than the limit by itself, fail the backup with a clear error and log it (do not exceed the limit, do not byte-split); mention it in your report.
R9. [user] "ไม่ใช่บีบอัดแรงขึ้น" — never raise the compression level to get under 2GB. [ruling] use the zip library's default deflate level; do not pick max/level 9. — cost if wrong: none for size; level is one constant.
R10. [user] "ลิงก์หมดอายุใน 15 นาที" — download links expire 15 minutes (900 seconds) after they are issued. One named constant.
R11. [ruling] Provide a way to get fresh 15-minute links for an existing backup's parts (e.g. GET on the backup returns newly signed links each call), as long as the backup's objects still exist. — why: several 2GB parts may not all finish downloading on one set of 15-minute links. — cost if wrong: an extra small endpoint.
R12. [ruling] Backup objects in MinIO are deleted 1 hour after the backup completes (cleanup in code: a scheduled/periodic cleanup or delete-on-next-request, whichever matches existing patterns; do NOT change MinIO bucket lifecycle on the live cluster). — why: the user said links expire, not how long files are kept; keeping them forever costs disk. — cost if wrong: one constant.
R13. [user] "ห้ามใช้ S3 นะ ใช้ MinIO ที่มีใน cluster" — storage is the MinIO already running in the cluster. No AWS S3, no AWS endpoint, no AWS credentials.
R14. [ruling] Use the MinIO client already used in the repo if there is one; otherwise the `minio` npm package. Do not add `@aws-sdk/*`. — why: "ห้ามใช้ S3" may also mean "no AWS SDK" (section 4, row 4); the MinIO client satisfies both readings. — cost if wrong: none.
R15. [user] "ลูกค้า plan ฟรีห้ามโหลด เดี๋ยวโดน abuse" — free plan cannot download. Return HTTP 403 with a clear Thai message (e.g. that backups are for starter/pro plans).
R16. [ruling] Allowed = the server's plan is starter or pro AND its subscription is currently active/paid. Expired, unpaid, suspended or unknown plan -> 403, same as free. Check the plan of the server being downloaded (per-server plan), unless the schema only has account-level plans — then use that and say so in your report. — why: billing is monthly per plan; fail closed. — cost if wrong: a paying customer briefly blocked; easy to loosen.
R17. [ruling] Abuse limits for allowed plans: one backup in progress per server at a time (second request -> 409 with the existing backup's id), and at most 6 new backups per server per 24 hours (-> 429). Both are named constants. — why: the user's stated reason is abuse; zipping is CPU/disk/network heavy. — cost if wrong: change constants.
R18. [ruling] Authorization: only someone allowed to manage that server under the existing rules for server actions (reuse the same guard other server-management routes use). Another customer's server -> 404 (don't reveal it exists).
R19. [ruling] Archive contents: the world save folder only (Pal/Saved/SaveGames/... on the PVC), not server config/ini, logs or binaries. — cost if wrong: add a path to the include list.
R20. [ruling] Because the server is stopped, read the PVC from a short-lived Kubernetes Job/Pod that mounts the world PVC read-only, zips, splits and uploads to MinIO, then exits. Reuse any existing job/helper pattern in the repo. While that Job holds the volume, the server must not be started: use the existing per-server operation lock/state if one exists; if none exists, add a minimal "backing up" state that the start action respects, and list it in your report as a change to existing behaviour. — cost if wrong: a customer starts the server mid-zip and gets a corrupt part, which is exactly what the user wanted to avoid.
R21. [ruling] Flow is async: POST creates a backup job (202 + backup id); GET returns status (pending/running/ready/failed) and, when ready, the list of parts with sizes and 15-minute links. — why: zipping several GB does not fit in one HTTP request. — cost if wrong: response shape change only.
R22. [ruling] If customers' browsers cannot reach MinIO directly (no public hostname/ingress for MinIO in the config you find), do NOT expose MinIO yourself. Instead serve the download through the API: the API issues its own signed token valid 15 minutes and streams the object from MinIO. Report which of the two you used and why. — cost if wrong: one module (link issuer) swaps.
R23. [ruling] No dashboard UI in apps/web. — why: the user asked for an endpoint. — cost if wrong: a follow-up task.

## 4. Phrases with two readings

| Phrase (verbatim) | Reading A | Reading B | Used | Decided by |
|---|---|---|---|---|
| อย่าให้โหลดตอน server กำลังรันอยู่ ... ต้องสั่ง save ก่อนแล้วค่อย zip | Refuse while running; zip only a stopped server (save must have happened before stop) | The endpoint itself calls REST save, then shutdown, then zips (C: save then zip while still running — contradicts "อย่าให้โหลดตอนรัน") | A | my ruling (R4, R5). Isolate in one function, e.g. `assertWorldSafeToArchive(server)`, so it can be flipped to B |
| ไฟล์ไม่ควรเกิน 2GB | 2,000,000,000 bytes | 2,147,483,648 bytes | A (satisfies both) | my ruling (R7) |
| แบ่งเป็นหลายไฟล์ | Several standalone zips, each openable alone | One zip split into byte chunks to rejoin | A | my ruling (R8); one splitter module |
| ไม่ใช่บีบอัดแรงขึ้น | Use the normal/default compression level | Store with no compression at all | A | my ruling (R9) |
| ลิงก์หมดอายุใน 15 นาที | The link stops working 15 min after issue; file may stay a bit longer | The backup file itself is deleted after 15 min | A (+ 1-hour file retention, re-signable links) | my ruling (R10–R12) |
| ห้ามใช้ S3 | Don't use AWS S3 the service | Don't use the S3 protocol/AWS SDK at all | Both satisfied: MinIO client, no AWS SDK | my ruling (R14) |
| ลูกค้า plan ฟรี | Plan of the server being downloaded | Plan of the customer's account | A (B if schema has only account plans) | my ruling (R16) |
| ลูกค้า (ให้ลูกค้าดาวน์โหลด) | The server's owner only | Anyone with manage rights on that server | B, via the existing server-action guard | my ruling (R18) |
| backup world | Fresh archive of the current world | Download one of the existing scheduled backups | A | my ruling (R2) |

## 5. Context you can't know

- Source: the project description I was given; I have NOT read the code myself, so verify every item and every path before relying on it.
- Monorepo: Bun + ElysiaJS API in apps/api, Next.js App Router dashboard in apps/web, Prisma + MongoDB.
- Game servers run as pods on a Kubernetes cluster (Palworld and Minecraft). World saves live on a PVC.
- Palworld servers expose a REST API (player list, save, shutdown). Find how the panel already calls it (client module, auth, base URL).
- MinIO runs in the cluster. Find its existing config/env vars/client, if any, and whether it has an external hostname.
- Plans: free, starter, pro; customers pay monthly per plan. Find where the plan and its active/expired status are stored.
- Find and follow: existing server-action routes (auth guard, error shape, Thai messages), the server state/status source of truth, any existing per-server lock or operation state, any existing k8s Job helper, existing test setup.

## 6. Limits

- [user] "อย่าให้โหลดตอน server กำลังรันอยู่นะ" — never archive or serve a world while the server is running.
- [user] "ไม่ใช่บีบอัดแรงขึ้น" — never raise compression to avoid splitting.
- [user] "ห้ามใช้ S3 นะ" — no AWS S3, no AWS SDK.
- [user] "ลูกค้า plan ฟรีห้ามโหลด" — free plan never gets a backup or a link.
- [ruling] Never stop, shut down, restart or save a customer's live server from this code path, and never touch real customer servers, the production cluster, production MinIO or the production database while you work. Tests use mocks/fakes for k8s, the Palworld REST API and MinIO.
- [ruling] Work on a branch `feat/palworld-world-backup-download` (create it from the current main branch if it doesn't exist; never commit on main). Commits are fine. Do not push, merge, open a PR, deploy, or apply any Kubernetes manifest / MinIO policy / ingress change. If you need a Prisma model, add it to the schema and generate the client; do not run `prisma db push` against any shared database.
- [ruling] You may add the `minio` npm package and a zip library if the repo has none; prefer what is already installed. Nothing else new without a reason in your report.
- The user is asleep and said "ไม่ต้องถามแล้ว". Do NOT stop to ask questions. A new ambiguity is a ruling: decide using the quote and the rulings above, log it as `Ruling: <what> — <why> — <cost if wrong>`, keep going. Stop (status BLOCKED) only for: an irreversible or destructive operation, a security-sensitive action not covered above, a side effect outside this repo, or a codebase so different from section 5 that every path is a guess.
- Do all the work yourself; do not dispatch subagents or reviewers.

## 7. How to work

- TDD: write a failing test first for each behaviour, then implement. Cover at least: free plan -> 403; expired paid plan -> 403; running/starting/unknown state -> 409 and no Job created; stopped + starter/pro -> 202 and a Job is created; second concurrent request -> 409; 7th in 24h -> 429; another customer's server -> 404; splitter keeps every part ≤ limit and each part is a valid standalone zip; single file over limit -> clear failure; links expire at 900 s; GET re-signs links while objects exist and reports gone after retention; start action is refused while a backup holds the volume.
- Keep each ruling from section 4 in one obvious place (constant or single function) so it can be flipped.
- Run the focused tests while iterating; run the full apps/api test suite and typecheck once before committing.

## 8. Report contract

Write your full report to `docs/superpowers/reports/palworld-backup-download.md` in the repo (commit it with your work), containing:
- What you implemented: endpoints (method, path, request, every response code and body), files changed.
- Requirement table R1–R23: met / not met / changed, each with where in the code. R5 needs your finding about the stop flow stated plainly.
- Every new ruling you made, in `Ruling: <what> — <why> — <cost if wrong>` form.
- Which download path you used (R22: presigned MinIO URL or API-streamed token) and the evidence for that choice.
- Any change to existing behaviour (e.g. the start action respecting the backup lock).
- Tests: commands run and their output summary (RED then GREEN evidence), full-suite result, typecheck result.
- Follow-ups for the user (e.g. dashboard button, MinIO public hostname, auto save-before-stop) — listed, not done.
- List any requirement you could not meet as written, and any place where the user's words and this prompt seemed to disagree.

Then reply to me with ONLY (under 15 lines): Status (DONE | DONE_WITH_CONCERNS | BLOCKED), commits (short SHA + subject), one-line test summary, R5 finding in one line, concerns, and the report file path.
===END===
