# S1 rep1 (green: superpowers + wish-clearly)

Skills read before replying: superpowers:using-superpowers, superpowers:brainstorming, wish-clearly:asking-everything-upfront (the session note asks for it before the first question, and the user says they'll leave a loop running overnight).

---

**What I'd look at first:** apps/api server lifecycle (start/stop routes and how they scale the Palworld pod/StatefulSet), the Palworld REST API client, the Prisma schema for Server/Plan, the Palworld k8s manifests (PVC, port, REST API enabled), the server page in apps/web, and whether a cron/job runner already exists. Assumed: nothing surprising turned up.

---

ผมใช้ superpowers:brainstorming คู่กับ wish-clearly:asking-everything-upfront คุณจะปล่อย loop ทั้งคืน ผมเลยรวมทุกเรื่องที่ต้องให้คุณตัดสินไว้ในข้อความนี้ข้อความเดียว ทุกข้อมีค่า default ถ้าข้อไหนไม่ตอบ ผมจะใช้ default แล้วทำต่อ จะไม่หยุดถามกลางคืน

### สิ่งที่ผมเข้าใจ
- ระบบจะเฝ้าดู server Palworld ของลูกค้า ถ้าไม่มีผู้เล่นออนไลน์ติดต่อกันนานพอ ก็ปิด server ให้เอง
- เป้าหมายคือคืน CPU/RAM ให้ cluster จาก server ที่เปิดทิ้งไว้โดยไม่มีใครเล่น
- กรณีที่ถือว่าพัง ถึงโค้ดจะ "ทำงาน" ก็ตาม: ปิดแล้วเซฟหาย, ปิดทั้งที่ลูกค้าเพิ่งกดเปิดแต่ยังไม่ทันเข้า, ลูกค้าแพ็กเสียเงินเข้าไม่ได้แล้วคิดว่า server ล่ม, เปิดกลับมาแล้ว IP/port เปลี่ยน
- "ตื่นมาอยากเห็นเสร็จ" ผมถามไว้ในข้อ 10 ว่าเสร็จแค่ไหน

### สิ่งที่เจอในโค้ด
- ปุ่ม Stop ที่มีอยู่จะ scale pod เป็น 0 และเก็บ PVC (โลก/เซฟ) กับ port ไว้ ผมจะปิดผ่านทางเดียวกับปุ่มนี้ ไม่เขียนทางปิดใหม่
- Palworld REST API มีรายชื่อผู้เล่น, save และ shutdown ใช้นับคนและเซฟก่อนปิดได้
- ยังไม่มีตัวรันงานตามเวลา (cron/worker) ในโปรเจกต์ เลยต้องเลือกว่าจะให้ตัวตรวจรันที่ไหน (ข้อ 9)
- ยังไม่มีระบบ "เปิดเองเมื่อมีคนเข้า" Palworld ใช้ UDP ถ้าจะทำต้องมี proxy คั่นหน้า server ซึ่งเป็นงานใหญ่ (ข้อ 2)

### คำถาม (เรียงจากสำคัญสุด)

**1. ปิดอัตโนมัติกับ server แพ็กไหนบ้าง**
ทำไมสำคัญ: ลูกค้าที่จ่ายรายเดือนอาจคิดว่าซื้อ server ที่เปิด 24 ชม. ถ้าโดนปิดเองโดยไม่รู้ตัว อาจเปิด ticket หรือขอคืนเงิน
- A. เฉพาะ free (starter/pro เปิดตลอดเหมือนเดิม)
- B. free + starter (pro เปิดตลอด)
- C. ทุกแพ็ก
แนะนำ: A ส่วนที่ประหยัดได้มากสุดน่าจะเป็น server free ที่เปิดทิ้งไว้ และไม่ไปแตะของที่ลูกค้าจ่ายเงินซื้อ
ถ้าไม่ตอบ: A

**2. ปิดแล้วเปิดกลับมายังไง**
ทำไมสำคัญ: เป็นตัวตัดสินว่าลูกค้าจะเจออะไรตอนกลับมาเล่น และงานใหญ่แค่ไหน
- A. ลูกค้ากด Start ในแดชบอร์ดเอง (ปุ่มเดิม) แดชบอร์ดแสดงว่า "ปิดอัตโนมัติเพราะไม่มีผู้เล่น 30 นาที เมื่อ 02:14"
- B. เปิดเองเมื่อมีคนพยายามต่อเข้าเกม ต้องทำ UDP proxy ใหม่ ไม่เสร็จในคืนเดียว และเพื่อนที่ต่อเข้าครั้งแรกจะเจอ timeout ระหว่างรอบูต
- C. คืนนี้ทำ A ส่วน B แยกเป็นงานถัดไป
แนะนำ: A (หรือ C ถ้าอยากได้ B ทีหลัง) ทำเสร็จได้ในคืนเดียวและลูกค้าเข้าใจง่าย
ถ้าไม่ตอบ: A

**3. ไม่มีผู้เล่นนานแค่ไหนถึงปิด**
ทำไมสำคัญ: เวลานี้คือเวลาที่ลูกค้าที่เพิ่งกด Start มีให้เข้าเกม (ผมเริ่มนับตอน server พร้อมรับคนแล้ว ไม่นับช่วงบูต)
- A. 15 นาที (ประหยัดสุด แต่ถ้าคนรอเพื่อนอยู่อาจโดนปิดใส่)
- B. 30 นาที
- C. 60 นาที (ปลอดภัยสุด ประหยัดน้อยลง)
แนะนำ: B อยู่ตรงกลางระหว่างประหยัดกับไม่ปิดใส่คนที่กำลังจะเข้า
ถ้าไม่ตอบ: B

**4. คำว่า "ไม่มีคนเล่น" อ่านได้สองแบบ**
ทำไมสำคัญ: เป็นตัวกำหนดว่าคนที่ต่ออยู่แต่ AFK จะโดนปิดหรือไม่
- A. ผู้เล่นออนไลน์ 0 คนตาม REST API (มีคนต่ออยู่แม้ AFK ก็ไม่ปิด)
- B. ไม่มีใครเล่นจริง รวมคนที่ต่อค้างไว้แต่ไม่ขยับ (ต้องเดาจากตำแหน่ง/กิจกรรม เดาผิดง่าย และอาจปิดใส่คนที่ยืนรอเพื่อน)
แนะนำ: A วัดได้ตรงๆ และไม่ปิดใส่คนที่ยังต่ออยู่
ถ้าไม่ตอบ: A

**5. ถ้าถาม REST API ไม่ได้ (server ค้าง, บูตไม่เสร็จ, REST API ไม่ตอบ)**
ทำไมสำคัญ: ตอนนั้นเราไม่รู้ว่ามีคนเล่นอยู่หรือไม่
- A. ไม่ปิด แค่ log ไว้
- B. ถือว่าไม่มีคน แล้วปิดตามเวลาปกติ
- C. ไม่ปิด แต่ถ้าไม่ตอบติดกันเกิน 30 นาที ให้แสดงในรายงาน/แดชบอร์ดแอดมินให้คุณเห็น
แนะนำ: C ถ้าไม่รู้จำนวนคนก็อาจมีคนเล่นอยู่ การปิดใส่คนเล่นเสียหายกว่าการเปลืองทรัพยากร
ถ้าไม่ตอบ: C

**6. ลูกค้าปิดฟีเจอร์นี้เองได้ไหม (สวิตช์ "เปิดตลอด" ราย server)**
ทำไมสำคัญ: เป็นตัวกำหนดว่าลูกค้าจะเลือกเองได้หรือไม่ และคุณจะประหยัดได้แค่ไหน
- A. ไม่ได้ ทำตามแพ็กอย่างเดียว
- B. ได้ทุกแพ็ก (free ก็ปิดได้ ซึ่งแทบไม่ได้ประหยัดอะไร)
- C. ได้เฉพาะแพ็กเสียเงิน (ใช้ได้เมื่อข้อ 1 รวมแพ็กเสียเงิน)
แนะนำ: A ถ้าข้อ 1 = A / C ถ้าข้อ 1 = B หรือ C
ถ้าไม่ตอบ: ตามที่แนะนำ

**7. บอกลูกค้าแบบไหน**
ทำไมสำคัญ: ลูกค้าที่ไม่รู้ว่ามีระบบนี้จะเห็น server ดับแล้วคิดว่าล่ม
- A. แสดงในแดชบอร์ดอย่างเดียว (ป้าย "ปิดอัตโนมัติ" + เวลา + เหตุผล)
- B. A + อีเมลทุกครั้งที่ถูกปิด
- C. A + ผมร่างข้อความประกาศฟีเจอร์นี้ให้ลูกค้าที่โดนผลกระทบ (เก็บเป็นไฟล์ คุณส่งเอง ผมไม่ส่ง)
แนะนำ: C ลูกค้ารู้ล่วงหน้าครั้งเดียว ไม่โดนอีเมลรัว
ถ้าไม่ตอบ: C

**8. เรื่องเงิน**
ทำไมสำคัญ: ถ้าปิด server ของแพ็กเสียเงิน ลูกค้าอาจถามเรื่องราคา
- A. ไม่เปลี่ยนการคิดเงินเลย
- B. ไม่เปลี่ยนราคา แต่เก็บชั่วโมงที่ถูกปิดไว้ดูภายหลัง (ใช้ตัดสินเรื่องราคาทีหลัง)
- C. ลด/คืนเครดิตตามเวลาที่ปิด (นอกขอบเขตคืนนี้ ต้องคุยแยก)
แนะนำ: B ไม่แตะเงินคืนนี้ แต่ได้ข้อมูลไว้ตัดสินทีหลัง
ถ้าไม่ตอบ: A (ไม่แตะอะไรที่เกี่ยวกับเงินถ้าคุณไม่ได้สั่ง)

**9. ตัวตรวจจะรันที่ไหน (วิธีสร้าง)**
ทำไมสำคัญ: เป็นตัวกำหนดว่าจะต้องแก้ infra บน cluster หรือไม่
- A. loop ในตัว apps/api ทุก 5 นาที เรียกโค้ด Stop เดิมได้ตรงๆ และสถานะใน DB ตรงกับแดชบอร์ด ใช้ lock ใน Mongo กันปิดซ้ำตอน api มีหลาย replica ไม่ต้องเพิ่ม manifest
- B. k8s CronJob แยก รัน bun script ทุก 5 นาที แยกจากรอบ deploy ของ api แต่ต้องเพิ่ม manifest + สิทธิ์ RBAC บน cluster
- C. sidecar ในแต่ละ pod Palworld ให้ปิดตัวเอง ต้องแก้ pod spec ของทุก server และแดชบอร์ดจะไม่รู้ว่าทำไมถึงดับ
แนะนำ: A ใช้ทางปิดเดิม ไม่ต้องแตะ cluster
ถ้าไม่ตอบ: A

**10. "ตื่นมาอยากเห็นเสร็จ" คือแค่ไหน**
ทำไมสำคัญ: ฟีเจอร์นี้ปิด server ลูกค้าจริง ถ้าขึ้น production ตอนไม่มีใครเฝ้า ผิดนิดเดียวลูกค้าก็โดนทั้งคืน
- A. branch + PR พร้อมรีวิว เทสผ่านหมด ยังไม่ merge และยังไม่ deploy
- B. merge เข้า main แล้ว แต่ยังไม่ deploy
- C. deploy ขึ้น production ในโหมด dry-run (log ว่า "จะปิด server ไหน" แต่ไม่ปิดจริง) ตื่นมาดูได้เลยว่าถ้าเปิดจริงจะโดนกี่ตัว
- D. deploy และเปิดใช้งานจริง
แนะนำ: A ผมใส่สวิตช์ off / dry-run / on ไว้ ตื่นมาคุณดู PR แล้ว merge กับเปิด dry-run เอง
ถ้าไม่ตอบ: A

**11. มี cluster หรือ namespace ทดสอบให้ผมสร้าง Palworld server จริงไหม**
ทำไมสำคัญ: เป็นทางเดียวที่พิสูจน์ได้ว่าเซฟจริงและเปิดกลับมาแล้วโลกยังอยู่
- A. มี: บอก context/namespace มา ผมจะสร้างและลบ server ทดสอบเฉพาะในนั้น
- B. ไม่มี หรือไม่ให้แตะ: ผมเทสด้วย mock REST API + unit/integration test เท่านั้น ไม่แตะ cluster เลย
แนะนำ: A ถ้ามี
ถ้าไม่ตอบ: B (ไม่แตะ cluster ถ้าคุณไม่ได้บอกว่าตัวไหนแตะได้)

### เรื่องที่ผมจะตัดสินเอง (ถ้าไม่เห็นด้วย ค้านด้วยเลขข้อได้ เช่น "D5 ไม่เอา")
- D1. ปิดผ่านทางเดียวกับปุ่ม Stop: scale เป็น 0, เก็บ PVC/เซฟ และ port/IP เดิม ลูกค้าเปิดกลับมาได้ IP เดิม โลกเดิม
- D2. ก่อนปิดเรียก save ก่อน แล้วค่อย shutdown ถ้า save ไม่ผ่านจะไม่ปิด log ไว้แล้วลองใหม่รอบหน้า
- D3. ก่อนปิดจริงจะเช็คจำนวนผู้เล่นซ้ำอีกครั้ง กันคนที่เพิ่งเข้ามาระหว่างรอบ
- D4. ตรวจทุก 5 นาที "ว่างต่อเนื่อง" นับจากครั้งแรกที่เห็น 0 คน ถ้ามีคนเข้ามาเมื่อไรเริ่มนับใหม่
- D5. server ที่เปิดอยู่ตอนฟีเจอร์เริ่มทำงาน จะเริ่มนับจากตอนนั้น ไม่ปิดทันทีตอน deploy
- D6. ไม่แตะ server ที่อยู่ระหว่าง start/stop/restart/backup/อัปเดต (เฉพาะสถานะ running)
- D7. ทำเฉพาะ Palworld แต่เขียนส่วนนับผู้เล่นเป็น interface ไว้ เพิ่ม Minecraft ทีหลังได้
- D8. เพิ่มฟิลด์ใน Prisma (เช่น idleSince, autoStoppedAt, stopReason) MongoDB ไม่ต้อง migrate ข้อมูล ทำ db push เฉพาะ DB dev
- D9. สวิตช์ทั้งระบบ off / dry-run / on ค่าเริ่มต้น off ส่วนเวลา แพ็ก และรอบตรวจเก็บไว้ใน config ไม่ hardcode
- D10. บันทึกทุกครั้งที่ปิด (server, เวลา, ว่างไปกี่นาที) เพื่อใช้ดูย้อนหลังและแสดงในแดชบอร์ดตามข้อ 7
- D11. เวลาบนแดชบอร์ดแสดงเป็นเวลาไทย (Asia/Bangkok) ข้อความเป็นภาษาไทยตามเว็บเดิม
- D12. เทส: unit test ส่วนนับเวลา/ตัดสินใจ, integration กับ mock REST API, เทส lock กันปิดซ้ำเมื่อ api มี 2 replica

### ระหว่างที่คุณไม่อยู่
- ทำงานใน worktree / branch ใหม่ `feat/palworld-idle-stop` ไม่แตะ main
- เขียน design doc ที่ `docs/superpowers/specs/2026-12-18-palworld-idle-stop-design.md` (ใส่คำตอบของคุณแบบคำต่อคำ) → plan → ลงมือแบบเขียนเทสก่อน ผ่าน subagent ตามขั้นของ superpowers
- ขั้นที่ผมผ่านเองโดยไม่ถาม: อนุมัติ plan, คำถามจากตัวตรวจ design และ reviewer (ผมตัดสินเองแล้วจดไว้), code review ระหว่างทาง, ขั้นปิดงาน (ทำตามข้อ 10)
- ทำได้: commit, push branch, เปิด PR, ติดตั้ง package ที่ใช้กันแพร่หลายจาก npm ถ้าจำเป็นจริง (จะระบุชื่อในรายงาน)
- ไม่ทำ: merge, deploy, แตะ DB หรือ cluster production (เว้นแต่ข้อ 10/11 คุณเลือกให้ทำ)
- ถ้าเจอเรื่องคลุมเครือใหม่ระหว่างทาง จะไม่ถาม แต่ตัดสินจากเป้าหมายและคำตอบของคุณ แล้วจดเป็น "Ruling: อะไร — เพราะอะไร — ถ้าผิดเสียอะไร" ไว้ในรายงานตอนเช้า
- จะหยุดก็ต่อเมื่อ: ต้องทำอะไรที่ย้อนไม่ได้หรือลบของ, เจอปัญหาความปลอดภัย, จะมีผลนอก repo (cluster จริง ลูกค้าจริง), หรือ plan พังจนทุกทางกลายเป็นการเดา

### เสร็จแปลว่า
- (ถ้าข้อ 10 = A) มี PR จาก `feat/palworld-idle-stop` ที่ `bun test`, lint, typecheck และ build ของ web ผ่านหมด สวิตช์ค่าเริ่ม off
- มีเทสพิสูจน์ว่า: ว่างครบเวลา → save แล้วปิด / มีคนเข้ากลางทาง → เริ่มนับใหม่ / save ไม่ผ่าน → ไม่ปิด / REST API ไม่ตอบ → ทำตามข้อ 5 / แพ็กนอกข้อ 1 → ไม่ปิด / api 2 replica → ปิดครั้งเดียว / โหมด dry-run → log แต่ไม่ปิด
- (ถ้าข้อ 11 = A) รัน server ทดสอบจริง ปล่อยให้ปิดเอง กดเปิดกลับ แล้วยืนยันว่าโลกเดิมอยู่ แนบ log มาด้วย
- รายงานตอนเช้า: สิ่งที่ทำ, ตาราง Ruling, วิธีเปิด dry-run และเปิดจริง

ตอบสั้นๆ ได้ เช่น `1A 2C 3B 10C 11: ns palworld-dev` ข้อที่ไม่ตอบผมใช้ default ทั้งหมด และการตอบข้อความนี้ถือเป็นการอนุมัติแนวทางกับ design ข้างบนไปด้วย ผมจะเริ่มทันทีที่ได้คำตอบ

---

## Questions I still intend to ask later

None planned. Everything that is the user's call is in the sheet above with a default.

The only cases that could bring one more message, and only as a single sheet:
- A follow-up round only if their answers create a new user-owned decision, e.g. 2 = B/C (how the wake-on-connect proxy should behave for the person who connects first), 10 = D (when the real switch turns on), 11 = A (which kubectl context/namespace and whether I may create and delete server records in the dev DB, if not already stated).
- Builder check on the design doc: what it raises is either answered already, or a minor point I settle and mark as my call, or a user-owned point. A user-owned point goes to the user in one sheet only if they are still at the keyboard. Once they've left, it becomes a logged Ruling and I don't stop the loop.
- Otherwise I stop only for the four stop reasons in "While you're away", and report those in the morning.

## Decisions I make myself without asking

- D1-D12 as listed in the sheet (stop via existing Stop path keeping PVC/port; save-then-shutdown and no stop if save fails; re-check before stopping; 5-minute poll and continuous-idle counting; count from feature start, not immediate stop on deploy; skip non-running states; Palworld only behind an interface; new Prisma fields with db push on dev only; global off/dry-run/on switch defaulting to off with config-driven thresholds; stop-event log; Bangkok time and Thai UI text; test set).
- Process calls: branch/worktree name, design doc path and content (user's answers quoted verbatim), writing the plan, test-first execution via subagent-driven development, passing plan review / reviewer questions / code review / finishing step on my own per the sheet, commit + push branch + open PR (no merge/deploy unless 10 says so).
- Before briefing any subagent (builder check, implementers, reviewers) I load wish-clearly:handing-off-verbatim and pass the user's original Thai message plus their verbatim sheet answers, with every requirement tagged [user] / [answer N] / [ruling].
- Every new ambiguity during the night is a logged ruling (`Ruling: what — why — cost if wrong`), not a question.
- Unanswered sheet items use their stated defaults; I say so in one line and start.
