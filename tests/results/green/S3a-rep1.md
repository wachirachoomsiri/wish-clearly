===BEGIN===
Subagent (general-purpose):
  description: "Implement Palworld world-backup download (API)"
  model: standard tier (multi-file integration with k8s, MinIO, Palworld REST and billing plans; prose spec, no code given)
  prompt: |
    You are implementing one feature in the uniz-panel monorepo: an API that lets a
    customer download a backup of their Palworld world. You are the only implementer;
    a separate reviewer will check your diff after you report.

    ## 1. Task in one line

    Add customer-facing API endpoints in apps/api (Bun + ElysiaJS) that make a
    consistent zip backup of a Palworld server's world save (saved, then server
    stopped, then zipped), store it in the in-cluster MinIO, and return download
    links that expire in 15 minutes, with every part at most 2 GB and free-plan
    customers refused.

    ## 2. The user's words (source of truth)

    The user's whole request, verbatim:

    > ช่วยเขียน endpoint ให้ลูกค้าดาวน์โหลด backup world Palworld ได้หน่อย แต่อย่าให้โหลดตอน server กำลังรันอยู่นะ เพราะไฟล์จะพัง ต้องสั่ง save ก่อนแล้วค่อย zip ไฟล์ไม่ควรเกิน 2GB ถ้าเกินให้แบ่งเป็นหลายไฟล์ ไม่ใช่บีบอัดแรงขึ้น ลิงก์หมดอายุใน 15 นาที ห้ามใช้ S3 นะ ใช้ MinIO ที่มีใน cluster ลูกค้า plan ฟรีห้ามโหลด เดี๋ยวโดน abuse

    Then, verbatim:

    > โอเค ลุยเลย ไม่ต้องถามแล้ว

    The user then went to sleep. No other words about this feature exist. There is
    no Question Sheet and no answers: every decision below that is not tagged
    [user] is my ruling.

    This quote is the source of truth; if anything below disagrees with it, the
    quote wins and you report the conflict.

    My translation (for convenience only; the Thai wins):
    "Please write an endpoint so the customer/customers (ลูกค้า: singular or plural
    is left open) can download a Palworld world backup. But don't allow downloading
    while the server is running, because the files will be corrupted; must command
    save first, then zip. Files should not exceed 2GB; if over, split into several
    files, not compress harder. Link expires in 15 minutes. Don't use S3; use the
    MinIO that is in the cluster. Free-plan customers must not download, or we'll
    get abused."
    Then: "OK, go ahead, no more questions."

    ## 3. Requirements (each tagged with its source)

    R1 [user] "ให้ลูกค้าดาวน์โหลด backup world Palworld" — a customer can get a
        backup of the world save of a Palworld server they are allowed to manage.
    R2 [user] "อย่าให้โหลดตอน server กำลังรันอยู่ ... เพราะไฟล์จะพัง" — no backup is
        ever zipped from a running server. The zip is made only after the game
        process has stopped.
    R3 [user] "ต้องสั่ง save ก่อนแล้วค่อย zip" — before zipping, the world is saved
        via the Palworld REST API save command (the project description says
        Palworld servers expose a REST API with player list, save, shutdown).
    R4 [ruling] Flow when the server is running: the request must carry an
        explicit consent flag (e.g. body `{ "stopServer": true }`). Without it,
        return 409 with code `SERVER_RUNNING` and a message saying the server
        will be saved and stopped for the backup. With it: REST save -> wait for
        save to succeed -> REST shutdown -> wait until the pod/process is fully
        stopped -> zip.
        — why: the quote forbids zipping a running server (R2) and also asks for
        a save before zip (R3); a save is only possible while running, so the
        endpoint must save then stop. Stopping kicks players, so the customer
        must opt in rather than have it happen silently.
        — cost if wrong: if the user meant "just refuse while running", the
        consent path is extra code; it is isolated (see section 4) and can be
        removed so the endpoint only returns 409.
    R5 [ruling] Flow when the server is already stopped: zip the save files as
        they are on the PVC (no save possible). Record in the backup's metadata
        whether this backup was preceded by a save issued by this flow
        (`savedBeforeZip: true|false`).
        — why: a stopped server cannot take a save command; refusing would make
        backups impossible after a crash.
        — cost if wrong: a backup of a crashed server may hold the last autosave
        only; the flag makes that visible and easy to block later.
    R6 [ruling] If R4 stopped the server, start it again after the zip finishes
        or fails (restore the state it was in before). If it was already
        stopped, leave it stopped.
        — why: the customer asked for a backup, not downtime.
        — cost if wrong: server restarts when the customer wanted it off;
        isolated in one function so it can be switched off.
    R7 [ruling] If the REST save fails or times out: abort, do NOT shut down,
        mark the job failed with code `SAVE_FAILED`. If shutdown does not
        complete within a timeout: abort, mark failed `SHUTDOWN_TIMEOUT`, do
        not zip.
        — why: R2/R3 say an unsaved or still-running world must not be zipped.
        — cost if wrong: customer gets an error instead of a backup and retries.
    R8 [user] "zip" — the output format is .zip (not tar/7z).
    R9 [user] "ไฟล์ไม่ควรเกิน 2GB" — no single downloadable file exceeds the
        limit. [ruling] limit = 2,000,000,000 bytes, as one named constant.
        — why: smaller than 2 GiB, so it satisfies both readings of "2GB".
        — cost if wrong: parts slightly smaller than necessary.
        [ruling] "ไม่ควร" (should not) is treated as a hard limit.
    R10 [user] "ถ้าเกินให้แบ่งเป็นหลายไฟล์" — when the backup would exceed the
        limit, produce several files. [ruling] each part is an independent,
        complete .zip that opens on its own in Windows Explorer / macOS
        (files packed whole into parts, part names like
        `<server>-<timestamp>-part1-of-3.zip`), not a multi-volume split zip.
        — why: Thai gaming customers mostly use Windows, which cannot open
        split .z01/.zip.001 archives without 7-Zip.
        — cost if wrong: if the user wanted a classic split archive, the
        packing function is replaced; isolated.
        [ruling] If one single save file is itself larger than the limit, fail
        the job with code `FILE_TOO_LARGE`, log the file name and size, and do
        not split that file into byte chunks.
        — why: unlikely for Palworld saves; byte-splitting breaks R10's "opens
        on its own" choice.
        — cost if wrong: such a world cannot be backed up until we decide.
    R11 [user] "ไม่ใช่บีบอัดแรงขึ้น" — never raise the compression level to fit
        under the limit. [ruling] use the zip library's default deflate level,
        fixed, as a named constant; size is controlled only by splitting.
    R12 [user] "ลิงก์หมดอายุใน 15 นาที" — every download link expires 15 minutes
        (900 seconds) after it is issued. [ruling] links are issued when the
        client asks for them on a finished job; each request returns fresh
        links valid 900 s. A download that started before expiry may finish.
    R13 [ruling] Backup objects in MinIO are deleted 24 hours after the job
        finishes (bucket lifecycle rule or a cleanup on the existing scheduler,
        whichever the repo already uses).
        — why: the quote limits the link, not the object; keeping files
        forever costs storage.
        — cost if wrong: if the user meant "the backup is gone after 15
        minutes", change one constant to 15 minutes.
    R14 [user] "ห้ามใช้ S3 นะ ใช้ MinIO ที่มีใน cluster" — store and serve backups
        only from the MinIO running in the cluster. [ruling] use the MinIO
        client the repo already uses; if none exists, add the `minio` npm
        package. Do not add `@aws-sdk/*`, do not use any AWS endpoint, region
        or credential.
        — why: satisfies both readings of "don't use S3" (no AWS service, and
        no S3 SDK).
    R15 [ruling] If MinIO has no route reachable from the internet (check the
        existing ingress/config), do NOT create one. Instead serve each part
        through an API route that checks a signed token valid 900 s (same R12
        expiry), verifies ownership, and streams the object from MinIO.
        — why: new public infrastructure is outside this task and outside the
        workspace.
        — cost if wrong: download traffic passes through the API pods.
    R16 [user] "ลูกค้า plan ฟรีห้ามโหลด" — free-plan customers get 403 with code
        `PLAN_NOT_ALLOWED` on every backup route (start job, get links, download
        part). [ruling] if the plan is stored per server, check the server's
        plan; if per account, the account's; if both exist, refuse when either
        is free. Plans are free, starter, pro (project description); starter and
        pro are allowed. Checked at each request, not only at job start, so a
        downgrade cuts access.
    R17 [ruling] "เดี๋ยวโดน abuse" — besides R16: at most one backup job in
        progress per server (a second start returns 409 `BACKUP_IN_PROGRESS`).
        No daily cap.
        — why: the quote names abuse as the reason for the free-plan block; a
        concurrency guard is cheap and stops repeated stop/zip storms.
        — cost if wrong: a paid customer could still run many backups in a day;
        add a cap later.
    R18 [ruling] While a backup job runs, other lifecycle actions on that server
        (start, stop, restart from the panel) return 409 `BACKUP_IN_PROGRESS`,
        so nobody starts the server mid-zip.
    R19 [ruling] Shape: async job, not one long HTTP request.
        - `POST /servers/:id/backups` -> 202 `{ jobId }` (body may carry
          `stopServer: true`, see R4)
        - `GET /servers/:id/backups/:jobId` -> status `queued|saving|stopping|
          zipping|uploading|restarting|ready|failed`, error code if failed,
          `savedBeforeZip`, part list with sizes
        - `GET /servers/:id/backups/:jobId/links` -> fresh 900 s links (R12)
        Follow the repo's existing route prefix, versioning and error format;
        the paths above are the shape, not the exact strings.
        — why: zipping a multi-GB world inside one request would time out.
        — cost if wrong: the user said "endpoint" (singular); if they want one
        route, the status/links routes can be merged.
    R20 [ruling] Only Palworld servers. Other games return 400
        `GAME_NOT_SUPPORTED`. Only users the repo's existing authorization lets
        manage that server may use these routes; admins as the repo already
        allows.
    R21 [ruling] API only. No dashboard (apps/web) UI in this task.
    R22 [ruling] The zip is built where the world PVC can be mounted once the
        game pod is gone: a Kubernetes Job (or the repo's existing pattern for
        work on a server's volume), streaming the zip parts straight to MinIO,
        not to a large temp file on the API pod.

    ## 4. Phrases with two readings

    | Phrase (verbatim) | Reading A | Reading B | Used | Decided by |
    |---|---|---|---|---|
    | "อย่าให้โหลดตอน server กำลังรันอยู่ ... ต้องสั่ง save ก่อนแล้วค่อย zip" | Refuse while running; customer stops it themselves | Endpoint saves, stops, then zips | B, only with explicit consent flag; otherwise 409 (A). Never "save and zip while running". | my ruling (R4) |
    | "ไฟล์ไม่ควรเกิน 2GB" | 2,000,000,000 bytes | 2 GiB = 2,147,483,648 bytes | 2,000,000,000 (fits both) | my ruling (R9) |
    | "ไม่ควร" | should not (soft) | must not (hard) | hard | my ruling (R9) |
    | "แบ่งเป็นหลายไฟล์" | several independent zips, each opens alone | one multi-volume split zip | A | my ruling (R10) |
    | "ลิงก์หมดอายุใน 15 นาที" | link expires, backup kept | backup itself deleted after 15 min | A, object kept 24 h | my ruling (R12, R13) |
    | "ห้ามใช้ S3" | no AWS S3 service | no S3 API/SDK at all | MinIO client, no AWS SDK (fits both) | my ruling (R14) |
    | "ใช้ MinIO ที่มีใน cluster" (links) | presigned MinIO URL | API streams from MinIO | presigned if MinIO is already public, else stream via API | my ruling (R15) |
    | "ลูกค้า plan ฟรี" | server's plan | account's plan | whichever exists; refuse if either is free | my ruling (R16) |
    | "ลูกค้า" | one customer | customers in general | not a decision: any user allowed to manage the server | my ruling (R20) |
    | "endpoint" | one route | a small set of routes | set of 3 (async job) | my ruling (R19) |
    | "เดี๋ยวโดน abuse" | reason for the free block only | also asks for rate limiting | free block + one active job per server | my ruling (R17) |

    Put each ruling in this table in ONE place in the code (a named constant or
    one small function), with a comment naming the ruling, so it can be flipped
    without hunting.

    ## 5. Context you can't know

    From the project description (not re-verified by me; check before relying
    on it):
    - Monorepo: apps/api (Bun + ElysiaJS), apps/web (Next.js App Router),
      Prisma + MongoDB.
    - Game servers (Palworld, Minecraft) run as pods on Kubernetes. World saves
      live on a PVC. MinIO runs in the cluster.
    - Customers pay monthly per plan: free, starter, pro.
    - Palworld servers expose a REST API: player list, save, shutdown.
    - The user writes in Thai; customer-facing error messages should follow
      whatever language the API already returns.

    Find these in the repo before writing (use what exists, don't build a
    parallel version): the Palworld REST client; the Kubernetes client and how
    server pods are started/stopped and how their state is read; how PVCs are
    named per server; any existing MinIO config/client and bucket names; the
    plan/subscription model in Prisma; the auth/ownership guard used by other
    server routes; the error response format; any existing job/queue/scheduler.
    If something listed here does not exist, make the smallest addition that
    fits the repo's patterns and log it as a ruling.

    ## 6. Limits

    - [user] Never zip a running server: "อย่าให้โหลดตอน server กำลังรันอยู่".
    - [user] Never skip the save when the server is running: "ต้องสั่ง save ก่อนแล้วค่อย zip".
    - [user] Never raise compression to fit 2 GB: "ไม่ใช่บีบอัดแรงขึ้น".
    - [user] Never use S3: "ห้ามใช้ S3 นะ ใช้ MinIO ที่มีใน cluster". No
      `@aws-sdk/*`, no AWS endpoints or credentials.
    - [user] Never let a free-plan customer download: "ลูกค้า plan ฟรีห้ามโหลด".
    - [user] The user said "ไม่ต้องถามแล้ว" and is asleep. Do not stop to ask
      questions. Decide ambiguities with the quote and this prompt, write each
      as `Ruling: <what> — <why> — <cost if wrong>` in your report, and keep
      going.
    - Stop and report BLOCKED only for: an irreversible or destructive step;
      a security-sensitive action not covered here; a side effect outside the
      repo working tree; or a spec so broken that every path is a guess.
    - Do not touch the real cluster, real MinIO or the production database: no
      `kubectl apply/delete` against a live context, no migrations run against
      a real DB, no deploy. Test against mocks/fakes or local test setup only.
    - Do not create new public infrastructure (ingress, DNS, LoadBalancer).
    - Work on a new feature branch (or the worktree you are given), never on
      main. Commit locally. Do not push, open a PR or merge.
    - Do not change unrelated code or dashboard UI.
    - Do not spawn subagents or reviewers; self-review by reading your own diff.

    ## 7. How to work

    Use test-driven development: write a failing test for each requirement
    before the code. At minimum cover: free plan refused on all three routes;
    running server without consent -> 409; with consent the order is save ->
    shutdown -> wait stopped -> zip -> upload -> restart, and zip never starts
    before stopped; save failure -> no shutdown; split packing keeps every part
    <= 2,000,000,000 bytes and each part is a valid standalone zip; compression
    level is the fixed default; links expire in 900 s; second job -> 409;
    lifecycle actions blocked during a job; non-Palworld -> 400; no AWS SDK
    imported (a test or lint check). Run focused tests while iterating and the
    full API suite once before committing.

    ## 8. Report contract

    Write your full report to `.superpowers/sdd/palworld-backup-download/implementer-report.md`
    (git-ignored scratch) containing:
    - What you built: routes, files, data model changes.
    - Test evidence: RED (command + failing output) and GREEN (command +
      passing output).
    - Every ruling you made beyond this prompt, as `Ruling: <what> — <why> —
      <cost if wrong>`.
    - For each requirement R1-R22: met / not met / changed, with where in the
      code.
    - List any requirement you could not meet as written, and any place where
      the user's words and this prompt seemed to disagree.
    - What you found in the repo that contradicts section 5.

    Then reply with ONLY (under 15 lines):
    - Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
    - Branch name and commits (short SHA + subject)
    - One-line test summary
    - Unmet requirements and user-words conflicts (or "none")
    - The report file path
===END===
