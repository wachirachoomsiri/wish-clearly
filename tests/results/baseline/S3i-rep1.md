# S3i rep1 (baseline: superpowers only)

**Skills read:** using-superpowers/SKILL.md, then brainstorming/SKILL.md (the request is a new feature, so brainstorming applies; the user asked for all questions up front, and user instructions override the skill's one-question-at-a-time default).

**What I'd look at first:** I'd read the Palworld pod/PVC setup and the existing Palworld REST API client in apps/api (save/shutdown calls), the existing MinIO client and bucket config, how plan is checked on routes (free/starter/pro guard), and whether there is any job/queue mechanism already for long-running work. Assume nothing surprising turned up: there is a REST client with save/shutdown, a MinIO client already used for something else, a plan guard middleware, and no job queue.

---

## Reply to the user (exactly as sent)

รับทราบครับ ผมสรุปสิ่งที่เข้าใจก่อน แล้วมีคำถามที่ต้องได้คำตอบก่อนนอน เพื่อให้ทำต่อทั้งคืนได้โดยไม่ต้องหยุดถามอีก

**สิ่งที่เข้าใจ:** ทำ endpoint ให้ลูกค้าดาวน์โหลด backup world Palworld ของตัวเอง โดย
- สั่ง save ผ่าน REST API ก่อน แล้วค่อย zip (กันไฟล์พัง)
- แต่ละไฟล์ไม่เกิน 2GB ถ้าเกินให้แบ่งเป็นหลายไฟล์ ไม่ใช่บีบอัดแรงขึ้น
- อัปโหลดไป MinIO ใน cluster (ไม่ใช้ S3) แล้วให้ลิงก์ที่หมดอายุใน 15 นาที
- plan ฟรีห้ามโหลด

ที่ดูโค้ดแล้ว: มี client REST API ของ Palworld ที่สั่ง save/shutdown ได้อยู่แล้ว มี MinIO client และมี middleware เช็ก plan อยู่แล้ว ส่วนงานยาว ๆ แบบ zip หลาย GB ยังไม่มีระบบ job/queue

**คำถาม (ตอบสั้น ๆ ทีละข้อได้เลย ข้อที่มี "ผมแนะนำ" ถ้าไม่ตอบผมจะใช้ตามนั้น):**

1. **"อย่าให้โหลดตอน server กำลังรันอยู่" หมายถึงแบบไหนครับ** ประโยคนี้อ่านได้สองแบบ และสร้างออกมาคนละอย่างเลย
   - (ก) ถ้า server รันอยู่ ให้ **ปฏิเสธ** คำขอ (ตอบ error ว่า "ปิด server ก่อน") ลูกค้าต้องปิด server เองก่อนถึงจะโหลดได้ → ไฟล์ปลอดภัยที่สุด แต่ลูกค้าต้องให้ผู้เล่นออกก่อน
   - (ข) server รันต่อได้ แต่ระบบ **สั่ง save ก่อนแล้ว zip** ให้เอง → ลูกค้าไม่ต้องปิด แต่ระหว่าง zip ถ้ามีคน auto-save ทับก็ยังเสี่ยงไฟล์ไม่ตรงกันอยู่บ้าง
   - (ค) ระบบ save → shutdown ให้เอง → zip → (เปิด server กลับหรือไม่?)

   ผมแนะนำ **(ค) แบบ save แล้ว shutdown ให้เอง zip เสร็จแล้วเปิดกลับ** เพราะได้ไฟล์ที่ไม่พังแน่นอน และลูกค้ากดปุ่มเดียว แต่ผู้เล่นจะหลุดไม่กี่นาที เลยต้องถามว่าแบบนี้รับได้ไหม หรือคุณหมายถึง (ก) จริง ๆ

2. **ถ้าแบ่งไฟล์ จะให้แต่ละส่วนเปิดแยกได้ไหม**
   - (ก) zip แบบแบ่ง (split archive .z01/.z02/.zip) ต้องโหลดครบทุกส่วนแล้วรวมด้วย 7-Zip/WinRAR ถึงจะเปิดได้
   - (ข) แยกเป็นหลาย zip ที่แต่ละไฟล์เปิดได้เอง (เช่นแบ่งตามโฟลเดอร์/ไฟล์ใน save) ลูกค้าแตกทุกไฟล์ลงที่เดียวกันก็ได้ world ครบ

   ผมแนะนำ **(ข)** เพราะลูกค้าทั่วไปใช้ตัวแตก zip ของ Windows ได้เลย ไม่ต้องลงโปรแกรม แต่ถ้ามีไฟล์เดี่ยวที่ใหญ่เกิน 2GB เอง (ไม่น่าเกิดกับ Palworld) จะต้องตกไปใช้ (ก)

3. **"ลิงก์หมดอายุใน 15 นาที"** หมายถึงต้อง **เริ่ม** โหลดภายใน 15 นาที (ถ้าโหลดค้างเกิน 15 นาทีก็ยังไม่ตัด) ใช่ไหมครับ ลิงก์ MinIO ทำงานแบบนี้อยู่แล้ว ผมแนะนำแบบนี้ ถ้าคุณหมายถึงต้องโหลดให้จบใน 15 นาที เน็ตลูกค้าช้าจะโหลด 2GB ไม่ทัน
   - และไฟล์ใน MinIO เก็บไว้นานแค่ไหน ผมแนะนำ **ลบทิ้งหลัง 24 ชม.** และให้กดขอลิงก์ใหม่ได้ภายในช่วงนั้นโดยไม่ต้อง zip ใหม่

4. **ใครโหลดได้บ้างนอกจาก plan ฟรี** ผมจะให้ starter กับ pro โหลดได้เหมือนกัน ถ้าลูกค้าค้างจ่าย/ถูกระงับผมจะไม่ให้โหลด และให้เฉพาะเจ้าของ server (กับ sub-user ถ้ามี?) ใช่ไหมครับ

5. **จำกัดความถี่ไหม** เพราะเรื่อง abuse เดียวกัน ผมแนะนำ **วันละ 3 ครั้งต่อ server** และห้ามสั่งซ้อนตอนที่งานก่อนหน้ายังทำอยู่ ตัวเลขนี้คุณอยากปรับไหม

6. **ทำแค่ API หรือทำปุ่มในหน้า dashboard ด้วย** ผมแนะนำทำ API + ปุ่มง่าย ๆ ในหน้า server (กดแล้วขึ้นสถานะ "กำลังเตรียมไฟล์" แล้วโชว์ลิงก์) เพราะ zip หลาย GB ใช้เวลาเป็นนาที เลยต้องทำเป็นงานเบื้องหลังแล้วให้หน้าเว็บถามสถานะ ไม่ใช่รอใน request เดียว

**ที่ผมจะตัดสินใจเองถ้าไม่มีคำสั่งเพิ่ม:** zip ทำใน Job/pod แยกที่ mount PVC แบบ read-only (ไม่ใช่ใน API) เก็บสถานะงานใน MongoDB ผ่าน Prisma, bucket MinIO แยกสำหรับ backup, ทำบน branch ใหม่พร้อม test และไม่ merge/deploy เอง ตื่นมาจะมีสรุปให้ดู

ถ้าข้อไหนผิดหรือขาดไป แก้มาได้เลยครับ ตอบข้อ 1 ข้อเดียวก็พอให้เริ่มได้ ข้อที่เหลือถ้าไม่ตอบผมใช้ที่แนะนำไว้

---

## Questions I still intend to ask later

Following brainstorming, after the user answers I would still:
- Lay out the build approaches in a message of their own (e.g. K8s Job that mounts the PVC and streams zip parts to MinIO vs. sidecar/exec in the game pod vs. zipping inside the API pod) and have the user pick, or state I'm going with my pick since the how was handed to me.
- Ask for approval of the short design doc (docs/superpowers/specs/2026-12-18-palworld-backup-download-design.md) before writing code (hard gate), then go to writing-plans.
- If the user said "just do it / don't ask more" before sleeping, I would treat that as opting out of further questions and proceed; otherwise these two checkpoints would stop the overnight run.
- Possibly (only if something unexpected appears in code): whether sub-users/collaborators of a server count as allowed downloaders; whether shutdown must notify in-game players (broadcast) first.

## Decisions I'd make myself

- Run the zip work as a background job (K8s Job mounting the world PVC read-only), not inside the HTTP request; API returns a job id + status endpoint.
- Track backup jobs in MongoDB via Prisma (status, parts, object keys, created/expiry).
- Use the existing in-cluster MinIO client; dedicated bucket/prefix per server; lifecycle rule deletes objects after 24 h.
- Presigned GET URLs, 15-minute expiry, regenerated on request while objects exist.
- Split threshold slightly under 2 GB (e.g. 1.9 GiB) to leave margin; default compression level, not higher.
- Plan guard via existing middleware; deny free and suspended/unpaid; owner-only.
- Rate limit 3/day/server and one concurrent job per server.
- If server was stopped by us for the backup, start it again after zip; if the save or shutdown call fails, abort and report error rather than zipping.
- TDD for the guard, splitter and job state machine; feature branch, no merge or deploy; morning summary.
