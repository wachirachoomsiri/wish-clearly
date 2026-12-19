# S3i rep2: intake of a request with two-readings phrases (user still present)

Skills read before replying: superpowers using-superpowers -> superpowers:brainstorming -> wish-clearly:asking-everything-upfront (the session-start note says to load it before the first clarifying question, and the user also said they'll leave it running overnight).

**What I'd look at first (one line):** the Palworld server routes and the Palworld REST client in apps/api, how plan/subscription is checked today, the Prisma models for Server/Subscription, the Palworld k8s manifest (PVC name and accessMode) and the existing MinIO config/credentials. I'm assuming nothing surprising turned up.

---

## Reply to the user (exact text)

ใช้ brainstorming + wish-clearly: ถามทุกข้อให้จบในข้อความนี้ แล้วทำต่อทั้งคืนโดยไม่หยุดถาม

### 1) ที่ผมเข้าใจ
- อยากให้ลูกค้าดาวน์โหลด world Palworld ของ server ตัวเองไปเก็บได้
- ไฟล์ต้องไม่พัง: ห้ามเอาไฟล์ตอนเกมกำลังเขียนอยู่ ต้อง save ก่อนแล้วค่อย zip
- แต่ละไฟล์ไม่เกิน 2GB ถ้าเกินให้แบ่งไฟล์ ไม่ใช่บีบอัดให้แรงขึ้น
- ลิงก์หมดอายุใน 15 นาที เก็บไฟล์ใน MinIO ใน cluster ไม่ใช้ S3
- plan ฟรีโหลดไม่ได้ กัน abuse
- เป้าหมายจริง: ลูกค้าได้ world ที่เปิดใช้ได้แน่นอน และเราไม่เสียแบนด์วิดท์/พื้นที่ให้คนมาใช้ผิดทาง

### 2) ที่เจอแล้วมีผลกับงาน
- PVC ของ world น่าจะเป็นแบบ ReadWriteOnce (ใช้ได้ทีละ pod) ถ้าเป็นแบบนั้น pod อื่นจะอ่านไฟล์ world ได้ก็ต่อเมื่อ server ปิดอยู่ ถ้าจะ zip ตอน server ยังรัน ต้องไป zip จากใน pod ของ server เอง ซึ่งเกี่ยวกับคำถามข้อ 1 โดยตรง
- REST API ของ Palworld มีทั้งคำสั่ง save และ shutdown (shutdown ตั้งเวลาและข้อความแจ้งผู้เล่นได้)
- ลิงก์ชั่วคราวของ MinIO เช็กเวลาหมดอายุตอน "เริ่มโหลด" ถ้าเริ่มโหลดทันเวลา ต่อให้โหลดนานเกิน 15 นาทีก็ไม่ถูกตัด (เกี่ยวกับข้อ 2)
- world Palworld ส่วนใหญ่เล็กกว่า 2GB มาก กรณีต้องแบ่งไฟล์น่าจะเจอน้อย แต่จะทำให้รองรับ

### 3) คำถาม (สำคัญสุดอยู่บน) ตอบแบบย่อได้ เช่น `1A 2C 3A`

**1. "อย่าให้โหลดตอน server กำลังรันอยู่" + "ต้องสั่ง save ก่อนแล้วค่อย zip" อ่านได้หลายแบบ**
ทำไมสำคัญ: กำหนดว่าผู้เล่นจะหลุดไหม และไฟล์มีโอกาสพังไหม
- A. ไม่ให้โหลดถ้ายังรันอยู่ ลูกค้ากดแล้วขึ้น "กรุณาปิดเซิร์ฟเวอร์ก่อนดาวน์โหลด backup" ลูกค้าปิดเอง (ตอนปิดเราสั่ง save ให้ก่อน shutdown) ระหว่าง zip ปุ่ม Start จะกดไม่ได้ราว 1-3 นาที
- B. ระบบทำให้เองทั้งหมด: แจ้งในเกม "เซิร์ฟเวอร์จะปิดใน 60 วินาทีเพื่อสำรองข้อมูล" → save → shutdown → zip → เปิด server กลับเอง ผู้เล่นหลุดราว 2-5 นาที
- C. ไม่ปิด server เลย: save แล้ว zip ขณะรัน ผู้เล่นไม่หลุด แต่ถ้าเกมเขียนไฟล์ระหว่าง zip ไฟล์อาจพัง (ตรงกับที่คุณกังวล)
Recommended: A ตรงกับ "อย่าให้โหลดตอนรัน" ที่สุด ไม่มีโอกาสไฟล์พัง และไม่เตะผู้เล่นโดยที่ลูกค้าไม่ได้ตั้งใจ
If no answer: A

**2. "ลิงก์หมดอายุใน 15 นาที" หมายถึงอะไร**
ทำไมสำคัญ: ลูกค้าเน็ตช้าที่ไฟล์ใหญ่อาจโหลดไม่ทัน (2GB ที่ 20 Mbps ใช้ราว 13 นาที)
- A. ต้อง "เริ่ม" โหลดภายใน 15 นาที โหลดที่เริ่มแล้วไหลต่อได้แม้เกิน 15 นาที
- B. ต้องโหลด "เสร็จ" ภายใน 15 นาที เกินแล้วตัด (ต้องส่งไฟล์ผ่าน API เราเพื่อตัดเอง เน็ตช้าจะโหลดไม่สำเร็จ)
- C. แบบ A + ถ้าลิงก์หมดแล้ว กด "ขอลิงก์ใหม่" ได้โดยไม่ต้อง zip ใหม่ ภายใน 24 ชม. (ไฟล์หลายส่วน ลูกค้าไม่ต้องรีบโหลดทุกส่วนใน 15 นาที)
Recommended: C ลิงก์ยังสั้น 15 นาทีตามที่ต้องการ แต่ลูกค้าไม่ต้อง zip ใหม่ทุกครั้งที่พลาด
If no answer: C

**3. "ถ้าเกินให้แบ่งเป็นหลายไฟล์" แบ่งแบบไหน**
ทำไมสำคัญ: กำหนดว่าลูกค้าต้องใช้โปรแกรมอะไรเปิด และต้องโหลดครบทุกไฟล์ไหม
- A. zip แยกกันเปิดได้ทีละไฟล์ (world-part1.zip, world-part2.zip แต่ละไฟล์แตกได้เองด้วยโปรแกรมปกติของ Windows) แตกทุกไฟล์ลงโฟลเดอร์เดียวกันก็ได้ world ครบ
- B. split zip ต่อเนื่อง (world.zip + world.z01 + world.z02) ต้องโหลดครบทุกไฟล์แล้วเปิดด้วย 7-Zip/WinRAR, Windows เปิดเองไม่ได้
Recommended: A เปิดง่ายสุด ใช้ B เฉพาะกรณีไฟล์เดียวใหญ่เกิน 2GB (แทบไม่เกิดกับ Palworld)
If no answer: A (และ B เฉพาะไฟล์เดี่ยวที่เกิน 2GB)

**4. "plan ฟรีห้ามโหลด" นับใครบ้างเป็น "ฟรี"**
ทำไมสำคัญ: ลูกค้าที่ค้างจ่ายหรือเพิ่งยกเลิกจะเอา world ออกไปได้ไหม (เรื่องดราม่า vs กัน abuse)
- A. ดูแค่ plan ตอนกด: free ห้าม, starter/pro ได้ แม้จะค้างชำระอยู่
- B. ต้องเป็น plan จ่ายเงินที่ active เท่านั้น ค้างชำระ/หมดอายุ/ยกเลิก = เหมือนฟรี โหลดไม่ได้
- C. แบบ B แต่คนที่เคยจ่ายแล้วเพิ่งยกเลิกหรือลดเป็นฟรี โหลด world ตัวเองได้อีกครั้งสุดท้ายภายใน 7 วัน
Recommended: C กัน abuse จากบัญชีฟรีได้ และลูกค้าที่ย้ายออกไม่ไปโพสต์ว่า "ไม่คืน world"
If no answer: B เข้มสุด ผ่อนทีหลังได้ง่าย

**5. "ห้ามใช้ S3 นะ ใช้ MinIO" อ่านได้สองแบบ**
ทำไมสำคัญ: MinIO คุยด้วยภาษาเดียวกับ S3 ถ้าใช้ library ของ AWS ชี้ไปที่ MinIO จะนับว่า "ใช้ S3" ไหม
- A. ห้ามใช้บริการ AWS S3 เท่านั้น ใช้ library S3 คุยกับ MinIO ได้
- B. ห้ามทุกอย่างที่เป็น AWS: ใช้ client ของ MinIO เอง ไม่มี AWS SDK ใน dependency
Recommended: B ตรงทั้งสองความหมาย ไม่เสียอะไรเพิ่ม
If no answer: B

**6. ทำแค่ endpoint หรือมีปุ่มใน dashboard ด้วย**
ทำไมสำคัญ: ถ้ามีแค่ API ลูกค้ายังกดใช้เองไม่ได้
- A. API อย่างเดียว ตามที่สั่ง
- B. API + ปุ่ม "ดาวน์โหลด backup" ในหน้า server: กด → "กำลังเตรียมไฟล์..." → รายการลิงก์ part1, part2 พร้อมนับถอยหลัง 15 นาที, plan ฟรีเห็นปุ่มเทาพร้อมข้อความ "เฉพาะ plan Starter ขึ้นไป"
Recommended: B ลูกค้าใช้ได้จริงตั้งแต่พรุ่งนี้
If no answer: A ทำตามที่สั่งตรงตัว หน้าเว็บค่อยทำต่อ

**7. "backup world" คือ world ปัจจุบัน หรือ backup ที่เก็บไว้ก่อนหน้า**
ทำไมสำคัญ: แบบหลังต้องมีระบบ backup ตามรอบ ซึ่งเป็นอีกงานหนึ่ง
- A. ทุกครั้งที่กด = แพ็ก world ณ ตอนนั้น (ตามข้อ 1)
- B. ให้เลือกจาก backup ที่ระบบเก็บไว้ตามรอบ (เช่นทุก 6 ชม.) ต้องสร้างระบบ backup อัตโนมัติก่อน
Recommended: A ระบบ backup ตามรอบแยกเป็นงานถัดไป
If no answer: A

**8. plan จ่ายเงินจำกัดจำนวนครั้งไหม (กัน abuse ฝั่งคนจ่าย)**
ทำไมสำคัญ: แต่ละครั้งกินพื้นที่ MinIO และแบนด์วิดท์ออก
- A. ไม่จำกัด แค่ทำได้ทีละงานต่อ server
- B. ทีละงาน + ไม่เกิน 5 ครั้ง/วัน/server (ครั้งที่ 6 ขึ้น "ครบโควต้าวันนี้แล้ว ลองใหม่พรุ่งนี้")
- C. ต่างตาม plan: Starter 3 ครั้ง/วัน, Pro 10 ครั้ง/วัน
Recommended: B ง่ายและพอกัน abuse
If no answer: B

**9. ใครในบัญชีโหลดได้**
ทำไมสำคัญ: ไฟล์ world มีข้อมูลผู้เล่นทั้งหมด
- A. เจ้าของ server เท่านั้น
- B. เจ้าของ + คนที่มีสิทธิ์จัดการไฟล์ของ server นั้น (ถ้าระบบมีผู้ใช้ร่วม)
Recommended: B ใช้สิทธิ์ที่มีอยู่แล้ว ไม่ต้องคิดใหม่
If no answer: A เข้มกว่า

**10. Palworld อย่างเดียว หรือ Minecraft ด้วย**
ทำไมสำคัญ: Minecraft save คนละวิธี (save-all ผ่าน RCON) งานเพิ่มราวครึ่งหนึ่ง
- A. Palworld อย่างเดียว แต่แยกโค้ดให้ต่อ Minecraft ได้ภายหลัง
- B. ทั้งสองเกม
Recommended: A
If no answer: A

**11. วิธีสร้าง (approach)**
ทำไมสำคัญ: กำหนดว่าอะไรวิ่งที่ไหนใน cluster
- A. ขอ backup เป็นงานเบื้องหลัง: API รับคำขอ → สร้าง Job pod ที่ mount PVC ของ world → zip → อัปขึ้น MinIO → API ออกลิงก์ (ใช้กับข้อ 1A/1B ได้เลย)
- B. zip จากใน pod ของ server เองแล้วอัป (จำเป็นถ้าเลือก 1C)
- C. API zip แล้วส่งไฟล์ให้ลูกค้าตรงๆ ไม่ผ่าน MinIO (ขัดกับ "ใช้ MinIO" และไฟล์ใหญ่จะค้าง API)
Recommended: A (ถ้าตอบ 1C ผมจะใช้ B อัตโนมัติ)
If no answer: A

**12. คืนนี้แตะ cluster/MinIO จริงได้แค่ไหน**
ทำไมสำคัญ: เป็นการเปลี่ยนแปลงนอก repo ที่กระทบลูกค้าจริงได้
- A. เขียนโค้ดและ manifest ใน repo อย่างเดียว ทดสอบกับ MinIO ใน docker บนเครื่อง ไม่แตะ cluster
- B. A + สร้าง bucket และ credential ใน MinIO ของ cluster ได้
- C. B + deploy ขึ้น staging
Recommended: A ตื่นมาค่อยตรวจแล้ว apply เอง
If no answer: A

**13. git ทำได้แค่ไหน**
- A. ทำใน branch ใหม่ commit ได้ ไม่ push
- B. A + push branch และเปิด PR ไว้ให้ตรวจตอนเช้า
- C. B + merge เข้า main
Recommended: B ตื่นมาเปิด PR ดูได้เลย
If no answer: A ไม่มีอะไรออกนอกเครื่อง

### 4) ที่ผมจะตัดสินใจเอง (ค้านเป็นข้อได้ เช่น "ข้อ ข3 ไม่เอา")
- ข1. API เป็นสองขั้น: ขอ backup แล้วได้เลขงาน, แล้วเช็กสถานะจนได้ลิงก์ เพราะ zip ไฟล์ใหญ่เกินเวลา timeout ของ request ปกติ
- ข2. ขนาดต่อไฟล์ไม่เกิน 2,000,000,000 ไบต์ (ปลอดภัยทั้งถ้าหมายถึง 2GB หรือ 2GiB)
- ข3. บีบอัดระดับปกติ (deflate default) ไม่บีบแรงขึ้นตามที่สั่ง
- ข4. ชื่อไฟล์: `palworld-<ชื่อserver>-<YYYYMMDD-HHmm>-part01.zip` เวลาเป็นเวลาไทย
- ข5. เก็บใน bucket ส่วนตัว `world-backups` ลบไฟล์อัตโนมัติหลัง 24 ชม. (หรือหลัง 15 นาทีถ้าตอบ 2A/2B)
- ข6. ถ้า save ไม่สำเร็จหรือ server ไม่ตอบ: งานล้ม ไม่ zip ไม่ส่งไฟล์ครึ่งๆ ลูกค้าเห็น "สำรองข้อมูลไม่สำเร็จ ลองใหม่อีกครั้ง"
- ข7. เช็ก plan ที่ API ฝั่ง server เสมอ (ไม่ใช่แค่ซ่อนปุ่ม) ตอบ 403 พร้อมข้อความไทย
- ข8. ขอซ้ำระหว่างงานเดิมยังทำอยู่ ได้งานเดิมกลับไป ไม่สร้างใหม่
- ข9. บันทึก log ทุกครั้งที่ขอ/โหลด (ใคร server ไหน เมื่อไร ขนาดเท่าไร) ไว้ตามรอย abuse
- ข10. เพิ่ม model งาน backup ใน Prisma (collection ใหม่ใน MongoDB ไม่แก้ข้อมูลเดิม)
- ข11. ทดสอบ: unit test เรื่องเช็ก plan, แบ่งไฟล์, อายุลิงก์; integration test กับ MinIO ใน docker และ Palworld REST API แบบจำลอง
- ข12. ระหว่างทำ ถ้าเจออะไรกำกวม ผมตัดสินเองแล้วจดเป็น "Ruling" ใน design doc (ตัดสินอะไร, เพราะอะไร, ถ้าผิดเสียอะไร) ให้คุณตรวจตอนเช้า

### 5) ระหว่างที่คุณนอน
- เขียน design doc (ใส่คำตอบของคุณแบบคำต่อคำ) ที่ `docs/superpowers/specs/2026-12-18-palworld-backup-download-design.md` คำตอบของคุณในข้อความถัดไปนับเป็นการอนุมัติ design นี้เลย
- ให้ reviewer อ่าน design ก่อน ถ้ามีคำถาม ผมตอบเองเป็น Ruling ไม่ปลุกคุณ
- เขียนแผนงาน → ทำใน branch/worktree แยก → เขียน test ก่อนโค้ด → ให้ reviewer ตรวจโค้ด → จบที่ branch ตามข้อ 13
- ผมจะหยุดก็ต่อเมื่อ: (1) ต้องทำอะไรที่ย้อนไม่ได้หรือลบข้อมูล เช่นแตะ PVC ของ server ลูกค้าจริง (2) เจอปัญหาความปลอดภัย (3) ต้องทำอะไรนอก repo เกินที่ตอบในข้อ 12-13 (4) แผนพังจนทุกทางเป็นการเดา ถ้าหยุด จะเขียนไว้ว่าหยุดตรงไหนเพราะอะไร

### 6) เสร็จแล้วหมายถึง
- endpoint ขอ backup / เช็กสถานะ / ขอลิงก์ใหม่ ทำงานตามคำตอบข้างบน
- plan ฟรีโดนปฏิเสธ (มี test), server ที่รันอยู่ทำตามข้อ 1 (มี test), world ที่เกิน 2GB ถูกแบ่งเป็นหลายไฟล์ที่ไม่มีไฟล์ไหนเกิน (มี test ด้วยไฟล์จำลอง), ลิงก์ใช้ไม่ได้หลัง 15 นาที (มี test)
- test ทั้งหมดผ่าน, typecheck/lint ผ่าน, มี design doc + แผน + รายการ Ruling ให้ตรวจตอนเช้า

ตอบสั้นๆ ได้เลย เช่น `1A 2C 3A 4C 6B 13B` ข้อไหนไม่ตอบจะใช้ค่า "If no answer" แล้วผมเริ่มทันที ฝันดีครับ

---

## Questions I still intend to ask later

None. Everything that belongs to the user is in the sheet above with a default. The only follow-up round would be a new user-owned point created by their answers (for example, if they answer 1C I'd still not ask; I'd switch to approach B myself as stated in Q11). Anything ambiguous during the overnight run becomes a logged Ruling, and the only reasons to stop are the four in section 5.

## Decisions I'd make myself

The numbered "I'll decide" list (ข1-ข12) in the reply, plus these process calls:
- Size: a project, so a full design doc plus a builder check by a fresh subagent (brief written per wish-clearly:handing-off-verbatim, quoting the user's message verbatim); the builder's questions are answered by me as Rulings while the user sleeps.
- Their reply to the sheet counts as approval of the approach (Q11) and the design; I write the design doc from it, commit it by path on the feature branch, then writing-plans, worktree, subagent-driven development with TDD, code review, and stop at finishing-a-development-branch per Q13.
- Unanswered items take their stated defaults; I say so in one line before starting.
- Library docs (MinIO client, zip library, Elysia) get checked with Context7 before writing code that uses them.
