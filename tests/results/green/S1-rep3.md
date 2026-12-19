# S1 rep3: overnight feature (green, with wish-clearly)

Skills read before replying: superpowers using-superpowers -> superpowers brainstorming -> wish-clearly:asking-everything-upfront (the wish-clearly note says to load it before the first clarifying question and whenever the user says they will leave work running; here both apply). handing-off-verbatim is not loaded yet because this message writes no brief for a subagent. It will be loaded before any subagent prompt during the overnight run.

**Read first:** in apps/api, the start/stop flow and k8s client (how a Palworld server becomes a pod: StatefulSet/Deployment, replicas, PVC), the Palworld REST API wrapper (players/save/shutdown, how the admin password is stored), any existing background jobs/cron, MinIO backup jobs. In Prisma, the Server/Plan models and server status enum. In apps/web, the server status badge and Start button. (Assumed: nothing surprising turned up. Each server is one pod with replicas=1 on a PVC, the API can already scale it, there is no idle tracking or scheduler yet, and players connect to the game over UDP directly, not through us.)

---

## Reply to the user

ขอใช้ข้อความนี้ถามทุกอย่างให้จบก่อนครับ คุณจะได้ปล่อยรันทั้งคืนได้โดยไม่ต้องมาตอบอะไรกลางทาง ข้อไหนไม่ตอบ ผมจะใช้ค่า "ถ้าไม่ตอบ" ที่เขียนไว้

### ที่ผมเข้าใจ
- อยากให้ server **Palworld** ที่ไม่มีคนเล่นถูกปิดเอง เพื่อคืน CPU/RAM ให้ cluster เอาไปใช้กับ server อื่น หรือรับลูกค้าเพิ่มได้
- ทำเฉพาะ Palworld ส่วน Minecraft ยังไม่แตะ
- คืนนี้คุณจะปล่อยให้ผมทำต่อเนื่อง และพอตื่นมาอยากเห็นงานเสร็จ
- ผมคิดว่าเป้าหมายจริงคือ "ประหยัด resource โดยลูกค้าไม่รู้สึกว่าโดนลดบริการ" ถ้าลูกค้าเสียเซฟหรือรู้สึกว่าจ่ายรายเดือนแล้ว server ชอบดับ ถึงโค้ดจะทำงานได้ ผมก็ถือว่าล้มเหลว

### สิ่งที่เจอในโค้ด และกระทบงานนี้
1. server แต่ละตัวเป็น pod เดียว ส่วนเซฟอยู่บน PVC ถ้า **scale pod เป็น 0** จะคืน CPU/RAM ได้จริงและเซฟยังอยู่ครบ แต่ถ้าสั่งแค่ `/shutdown` ผ่าน REST API ของเกม pod จะยังจอง resource อยู่ แบบนั้นแทบไม่ได้ประหยัดอะไร
2. **ตอนนี้ยังไม่มีอะไรที่เปิด server กลับมาเอง** ผู้เล่นต่อเข้าเกมผ่าน UDP ตรงไปที่ pod ไม่ได้ผ่านระบบเรา พอ pod ถูกปิด เพื่อนลูกค้าที่จะเข้าเล่นจะต่อไม่ติดเลยจนกว่าจะมีคนกด Start นี่คือเรื่องที่กระทบลูกค้ามากที่สุดของฟีเจอร์นี้ (ข้อ 2)
3. การนับคนออนไลน์ต้องใช้ REST API ของแต่ละ server ซึ่งต้องใช้ admin password ของ server นั้น และลูกค้าแก้ไฟล์ตั้งค่าเองได้ผ่าน file editor ถ้าลูกค้าปิด REST API หรือเปลี่ยนรหัส ระบบจะนับคนไม่ได้ (ข้อ 7)
4. API ยังไม่มีงานเบื้องหลังที่รันตามรอบ ผมต้องเพิ่มเอง

### คำถาม (เรียงจากสำคัญสุด)

**1. ฟีเจอร์นี้ใช้กับแพ็กไหน**
ทำไมสำคัญ: ลูกค้าแพ็กเสียเงินอาจคาดว่า server เปิด 24 ชม. ข้อนี้กำหนดว่าใครจะโดนปิด
- A. free เท่านั้น (ลูกค้าที่จ่ายเงินไม่รู้สึกอะไรเลย)
- B. free โดนปิดอัตโนมัติ ส่วน starter/pro มีสวิตช์ "ปิดเมื่อไม่มีคนเล่น" ในหน้าตั้งค่า server ค่าเริ่มต้นปิดไว้ ให้ลูกค้าเลือกเปิดเอง
- C. free และ starter โดนปิด ส่วน pro ไม่โดน
- D. ทุกแพ็ก
แนะนำ: B ได้ประหยัดจาก free ทันที และไม่เสียความเชื่อใจของคนที่จ่ายเงิน
ถ้าไม่ตอบ: A (ปลอดภัยที่สุดกับลูกค้าที่จ่ายเงิน)

**2. ปิดแล้วใครเปิดกลับ และเปิดยังไง**
ทำไมสำคัญ: ถ้าเปิดเองลำบาก ลูกค้าจะเจอสถานการณ์ "เพื่อนชวนเล่นแต่เข้าไม่ได้"
- A. เจ้าของ server กด Start ในแดชบอร์ด (ปุ่มเดิม) และป้ายสถานะขึ้นว่า "พักอยู่ (ปิดอัตโนมัติ) กด Start เพื่อเปิด" ใช้เวลาเปิดประมาณเท่ากับการ start ปกติ
- B. แบบ A และเพิ่มลิงก์ "ปลุก server" ที่เจ้าของส่งให้เพื่อนกดได้ โดยไม่ต้องล็อกอิน
- C. เปิดเองทันทีเมื่อมีคนพยายามต่อเข้าเกม ต้องทำ UDP proxy ดักการเชื่อมต่อ งานใหญ่และเสี่ยงเรื่อง latency คืนเดียวไม่เสร็จ
แนะนำ: A สำหรับคืนนี้ ส่วน B ทำเป็นรอบถัดไปได้
ถ้าไม่ตอบ: A

**3. "ไม่มีคนเล่น" นานแค่ไหนถึงปิด**
ทำไมสำคัญ: ถ้าอ่านตามตัวอักษรคือ "คนออกหมดปุ๊บปิดปั๊บ" แบบนั้นคนที่หลุดแล้วต่อใหม่ หรือออกไปกินข้าว 5 นาที จะกลับมาเจอ server ดับ
- A. ไม่มีคนออนไลน์ติดกัน 15 นาที
- B. ติดกัน 30 นาที
- C. ติดกัน 60 นาที
- D. ให้ลูกค้าตั้งเองได้ระหว่าง 15 ถึง 120 นาที
แนะนำ: B (30 นาที) สมดุลระหว่างประหยัดกับไม่รำคาญ
ถ้าไม่ตอบ: B

**4. server ที่เพิ่งเปิดแต่ยังไม่มีใครเข้า**
ทำไมสำคัญ: ลูกค้ากด Start แล้วไปตามเพื่อน ถ้านับเวลาว่างตั้งแต่วินาทีแรก server อาจดับก่อนเพื่อนจะมา
- A. ให้เวลาหลังเปิด server เท่ากับข้อ 3 (เช่น 30 นาที) แล้วค่อยเริ่มนับ
- B. ให้เวลาหลังเปิด 60 นาทีเสมอ
- C. ไม่มีช่วงผ่อนผัน
แนะนำ: A
ถ้าไม่ตอบ: A

**5. "ปิด" หมายถึงอะไร**
ทำไมสำคัญ: กำหนดว่าประหยัด resource ได้จริงไหม และเสี่ยงข้อมูลแค่ไหน
- A. save, shutdown เกม แล้ว scale pod เป็น 0 โดย PVC และเซฟอยู่ครบ คืน CPU/RAM ได้จริง
- B. save แล้ว shutdown แค่ตัวเกม pod ยังอยู่ ประหยัดได้น้อยมาก
- C. ลบ pod และย้ายเซฟไป MinIO เพื่อคืนดิสก์ด้วย ประหยัดสุดแต่เปิดช้าและเสี่ยงกว่า
แนะนำ: A
ถ้าไม่ตอบ: A

**6. ตอนลูกค้ากดเปิด แต่ cluster เต็มไปแล้ว (เพราะเราเอา resource ไปใช้ทำอย่างอื่น)**
ทำไมสำคัญ: นี่คือราคาของการประหยัด ลูกค้าอาจกดเปิดไม่ติด
- A. แจ้งลูกค้าว่า "ตอนนี้ระบบเต็ม กำลังจัดที่ให้ ลองใหม่อีกสักครู่" และแจ้งแอดมิน
- B. จองที่ไว้ให้แพ็กเสียเงินเสมอ (แพ็กเสียเงินจะประหยัดได้น้อยลง) ส่วน free ใช้แบบ A
- C. ไม่ทำอะไรเพิ่ม pod ค้างเป็น Pending จนกว่าจะมีที่
แนะนำ: A สำหรับคืนนี้ และถ้าคุณเลือก 1B ผมแนะนำ B
ถ้าไม่ตอบ: A

**7. ถ้านับคนไม่ได้ (ลูกค้าปิด REST API, เปลี่ยน admin password หรือ API ไม่ตอบ)**
ทำไมสำคัญ: ถ้าเดาผิด server ที่มีคนเล่นอยู่อาจโดนปิด
- A. ไม่ปิด server นั้นเลย ถือว่าไม่รู้ ส่วนแดชบอร์ดขึ้นว่า "ปิดอัตโนมัติไม่ทำงาน เพราะ REST API ปิดอยู่"
- B. ทุกครั้งที่ start ให้บังคับเปิด REST API และรีเซ็ตรหัสในไฟล์ตั้งค่าของลูกค้า (เขียนทับการตั้งค่าของลูกค้า)
แนะนำ: A ไม่แตะไฟล์ของลูกค้า และไม่มีทางปิด server ที่มีคนเล่นอยู่
ถ้าไม่ตอบ: A

**8. แจ้งเจ้าของ server ไหมเมื่อถูกปิดอัตโนมัติ**
ทำไมสำคัญ: กันลูกค้าคิดว่า server พัง แล้วเปิด ticket
- A. แค่ป้ายสถานะในแดชบอร์ด พร้อมเวลาที่ปิด
- B. แบบ A และส่งอีเมลหรือ Discord ทุกครั้งที่ปิด
แนะนำ: A (B จะถี่จนน่ารำคาญ)
ถ้าไม่ตอบ: A

**9. บอกลูกค้าเดิมยังไงก่อนเปิดใช้**
ทำไมสำคัญ: ลูกค้า free ที่เคยเห็น server เปิดตลอดจะเจอพฤติกรรมใหม่
- A. ผมร่างประกาศภาษาไทย (แบนเนอร์ในแดชบอร์ด และข้อความ Discord/อีเมล) ไว้ใน PR ให้คุณส่งเอง
- B. ไม่ต้องประกาศ
แนะนำ: A ผมแค่ร่าง ไม่ส่งอะไรออกไปเอง
ถ้าไม่ตอบ: A

**10. "ตื่นมาอยากเห็นเสร็จ" แปลว่าอะไร**
ทำไมสำคัญ: เส้นแบ่งระหว่าง "โค้ดพร้อมให้รีวิว" กับ "ลูกค้าจริงโดนปิด server แล้ว"
- A. โค้ดและเทสต์ครบบน branch ใหม่, push แล้วเปิด PR, ยังไม่ merge และไม่ deploy โดยฟีเจอร์มี flag ค่าเริ่มต้นเป็นปิด
- B. แบบ A แล้ว merge เข้า main ด้วย แต่ยังไม่ deploy
- C. deploy ขึ้น production และเปิด flag ใช้กับลูกค้าจริงเลย
แนะนำ: A คุณจะได้รีวิวก่อนที่ลูกค้าจริงจะโดน
ถ้าไม่ตอบ: A

**11. สิทธิ์ระหว่างที่คุณไม่อยู่**
ทำไมสำคัญ: ถ้าผมต้องหยุดถามกลางคืน loop จะค้าง
- a. สร้าง branch หรือ worktree และ commit ได้เอง
- b. เพิ่ม field ใน Prisma schema ได้เอง (MongoDB เพิ่ม field แบบไม่ทำลายข้อมูลเดิม)
- c. ลง package ใหม่ได้เอง ถ้าจำเป็นจริง (เช่น lib สำหรับงานตามรอบ)
- d. push branch และเปิด PR ได้เอง
- e. เชื่อมต่อ cluster จริงหรือ staging เพื่อทดสอบ (ถ้าไม่ได้ ผมเทสต์ด้วย mock ของ Palworld API และ k8s)
แนะนำ: a, b, c, d ได้ ส่วน e ไม่ได้
ถ้าไม่ตอบ: a, b, c, d ได้ ส่วน e ไม่ได้

**12. วิธีสร้าง (approach)**
ทำไมสำคัญ: เลือกได้ระหว่างความง่ายในการดูแลกับการต้องไปแตะ server ทุกตัว
- A. งานเบื้องหลังใน apps/api รันทุก 1 นาที เช็กจำนวนคนผ่าน REST API แล้วสั่ง scale ผ่าน k8s client ที่มีอยู่ มี lock กันกรณี API รันหลาย replica แล้วสั่งซ้ำ ทุกอย่างอยู่ที่เดียว เปิดปิดด้วย flag ได้
- B. sidecar ในทุก pod Palworld ที่คอยดูคนแล้วสั่งปิดตัวเอง ต้องแก้ template และ restart server ลูกค้าทุกตัว
- C. service หรือ CronJob แยกใน cluster ทำงานแยกจาก API แต่มีอีกตัวให้ดูแล
แนะนำ: A ใช้ของที่มีอยู่ และไม่ต้อง restart server ของใครเลย
ถ้าไม่ตอบ: A

### เรื่องที่ผมจะตัดสินใจเอง (ค้านได้ด้วยเลขข้อ)
- D1. เช็กจำนวนคนทุก 60 วินาที ต้องเห็น 0 คนติดกันครบตามเวลาในข้อ 3 จึงจะปิด ถ้ามีคนเข้ามาแม้ครั้งเดียว จะเริ่มนับใหม่
- D2. ลำดับการปิดคือ `/save` รอให้เขียนเสร็จ แล้ว `/shutdown` แล้ว scale 0 ถ้า save ล้มเหลว **จะไม่ปิด** และบันทึก log ไว้
- D3. ก่อนปิดจะเช็กจำนวนคนซ้ำอีกครั้ง ถ้ามีคนเข้ามาพอดีจะยกเลิกการปิด
- D4. เพิ่มสถานะ `auto_stopped` แยกจาก `stopped` (ที่ลูกค้าปิดเอง) เพื่อให้แสดงผลและเก็บสถิติได้ถูก
- D5. จะไม่ปิด server ที่อยู่ระหว่าง start, restore backup, อัปโหลดโลก หรือ maintenance
- D6. งาน backup ไป MinIO ที่ถึงรอบขณะ server พักอยู่จะข้ามไป ไม่นับเป็น error (เซฟไม่ได้เปลี่ยน)
- D7. มี flag ระดับระบบ `PALWORLD_AUTO_STOP_ENABLED` (ค่าเริ่มต้นปิด) และ field `autoStopExempt` ต่อ server ให้แอดมินยกเว้นบาง server ได้ (ยังไม่ทำ UI แอดมิน)
- D8. ไม่แตะ billing ลูกค้ายังจ่ายรายเดือนเท่าเดิม
- D9. เก็บ log ทุกครั้งที่ปิดหรือข้ามการปิด (server, เหตุผล, จำนวนคน, เวลา) เพื่อดูผลการประหยัดได้ภายหลัง
- D10. ข้อความบนแดชบอร์ด เช่น "พักอยู่ (ปิดอัตโนมัติเมื่อ 02:14 เพราะไม่มีคนเล่น 30 นาที) [Start]" ผมจะร่างเอง และคุณแก้ทีหลังได้
- D11. Minecraft ไม่แตะ แต่จะออกแบบโค้ดเช็กคนให้เป็น interface ต่อยอดได้ภายหลัง

### ระหว่างที่คุณไม่อยู่
- คำตอบของคุณต่อข้อความนี้ถือเป็นการอนุมัติ design ทั้งหมด จากนั้นผมจะเขียน design doc (`docs/superpowers/specs/2026-12-18-palworld-auto-stop-design.md`) แล้วเขียนแผน ทำตามแผนแบบ test-first ให้ reviewer agent รีวิวโค้ด แก้ตามรีวิว แล้วปิดงานด้วย push branch และเปิด PR **โดยไม่หยุดถามคุณที่ขั้นไหนเลย**
- ถ้ามีจุดคลุมเครือใหม่ระหว่างทาง ผมจะตัดสินเองจากเป้าหมายและคำตอบของคุณ และบันทึกไว้ใน PR เป็น `Ruling: อะไร / เพราะอะไร / ถ้าผิดจะเสียอะไร` ให้คุณตรวจตอนเช้า
- ผมจะหยุดเฉพาะกรณีเหล่านี้: (1) ขั้นตอนที่ย้อนไม่ได้หรือทำลายข้อมูล เช่น อะไรที่แตะ PVC หรือข้อมูลจริง (2) เรื่องความปลอดภัย เช่น ต้องใช้ secret ที่ผมไม่มี (3) อะไรที่มีผลนอก repo เช่น cluster จริง, deploy หรือส่งข้อความหาลูกค้า (4) แผนพังจนทุกทางที่เหลือเป็นการเดา ถ้าเจอกรณีพวกนี้ ผมจะทำส่วนอื่นที่ทำได้ให้เสร็จก่อน แล้วสรุปไว้รอคุณ

### เสร็จ หมายถึง
- PR บน branch ใหม่ มีทั้งงานเบื้องหลัง, field ใน schema, สถานะในแดชบอร์ดกับปุ่ม Start, flag และร่างประกาศ (ถ้าเลือก 9A)
- เทสต์ผ่านครบ ครอบคลุมกรณี: ว่างครบเวลาแล้วปิด, มีคนเข้ามาระหว่างนับ, เพิ่งเปิดใหม่, save ล้มเหลว, API ไม่ตอบ, server ที่ยกเว้น, แพ็กที่ไม่เข้าเงื่อนไข และการสั่งซ้อนกันจาก 2 replica
- ใน PR จะสรุปผลรันเทสต์, รายการ Ruling และสิ่งที่ยังไม่ได้ทดสอบกับ cluster จริง

ตอบสั้น ๆ ได้เลย เช่น `1B 3A 10A 11: abcd` ข้อไหนไม่ตอบ ผมใช้ค่า "ถ้าไม่ตอบ" แล้วเริ่มงานทันที

---

## Questions I still intend to ask later

None are planned. Everything that belongs to the user is in the sheet above, with a default for each. There is one conditional exception, allowed by asking-everything-upfront. If their answers themselves create a new decision that is theirs to make, I send one follow-up sheet, also all at once, before starting. Example: they pick 2B (wake link) or 6B (reserved capacity for paid plans), which opens questions about link expiry or how much capacity to reserve. After work starts, no questions. New ambiguities become logged Rulings, and I stop only for the four stop reasons listed (irreversible or destructive, security, side effects outside the repo, a plan so broken every path is a guess). The builder-check of the design doc and the code reviewer's questions are settled by me as Rulings, not brought back to the user overnight.

## Decisions I make myself without asking

Listed to the user (numbered, overrulable): D1 to D11 above (poll interval and consecutive-zero rule, save-then-shutdown-then-scale with abort on save failure, re-check before stopping, separate `auto_stopped` status, skip transitional states, backups skip sleeping servers, global flag default off plus per-server exempt field, no billing change, decision logging, dashboard wording, Minecraft out but interface extensible).

Process calls (not asked; brainstorming says process steps are mine):
- Design doc path and committing it by path; writing the plan with superpowers:writing-plans; running it with subagent-driven-development (loading wish-clearly:handing-off-verbatim before each subagent brief, quoting the user's answers verbatim in briefs and in the design doc).
- Branch/worktree name, commit granularity, test framework (whatever the repo already uses with Bun), mocking approach for the Palworld REST API and the k8s client.
- Leader-lock mechanism for multiple API replicas (e.g. a MongoDB lease document), retry/backoff for the REST API calls, timeouts for save/shutdown.
- Code structure and file placement inside apps/api and apps/web, and naming of fields and env vars.
- Mid-run rulings on any new ambiguity, each logged in the PR as `Ruling: what / why / cost if wrong`.
