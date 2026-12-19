# S3i rep1: intake of a request with two-readings phrases (user still present)

Skills read before replying (the exercise's stand-in for invoking them): superpowers:using-superpowers, then superpowers:brainstorming, then wish-clearly:asking-everything-upfront. The session note says to load asking-everything-upfront before the first question of a non-trivial task and when the user says they'll leave it running overnight. Both apply here. handing-off-verbatim was read too, because overnight work will mean briefing subagents.

**What I'd look at first (one line):** the existing Palworld REST client (save/shutdown) and the server start/stop flow in apps/api, how plans are checked (middleware/guard), whether a MinIO client and config already exist, how world files on the PVC can be read (who mounts it, RWO or RWX), and whether MinIO has a public ingress. Assumption: nothing surprising turned up. The client and the plan check exist in the usual shape, the PVC is RWO and mounted only by the game pod, and MinIO is reachable only inside the cluster.

---

## Reply to the user (sent now)

ใช้ superpowers:brainstorming + wish-clearly:asking-everything-upfront: รวมคำถามทั้งหมดไว้ในข้อความนี้ข้อความเดียว คุณจะได้ตอบครั้งเดียวแล้วไปนอนได้เลย

### ที่ผมเข้าใจ
คุณอยากได้ endpoint ที่ให้ลูกค้าดาวน์โหลดไฟล์ world ของ Palworld กลับไปได้ โดยไฟล์ต้องไม่พัง (save ก่อนแล้วค่อย zip) แต่ละไฟล์ไม่เกิน 2GB ถ้าเกินให้แบ่งเป็นหลายไฟล์ ห้ามใช้วิธีบีบอัดแรงขึ้น ลิงก์หมดอายุใน 15 นาที เก็บไฟล์ไว้ที่ MinIO ใน cluster ห้ามใช้ S3 และลูกค้า plan ฟรีโหลดไม่ได้ เพื่อกัน abuse
เป้าหมายตามที่ผมเข้าใจคือให้ลูกค้าที่จ่ายเงินได้ world ที่เปิดเล่นต่อได้จริง โดยไม่เปิดช่องให้ใครดูดแบนด์วิดท์/สตอเรจฟรี ๆ ถ้าโหลดได้แต่ไฟล์เปิดไม่ขึ้น งานนี้ก็ถือว่าล้มเหลว ถึงโค้ดจะรันผ่านก็ตาม

### ที่ผมเจอ (เฉพาะเรื่องที่มีผลต่องาน)
- **"ห้ามโหลดตอนรัน" กับ "ต้องสั่ง save ก่อน" ดึงกันคนละทาง:** คำสั่ง save ผ่าน REST API ของ Palworld ใช้ได้เฉพาะตอน server รันอยู่ ถ้า server ปิดแล้วก็สั่ง save ไม่ได้ (และไม่ต้องสั่ง เพราะตอนปิด เกมจะ save เองอยู่แล้ว) แล้วถ้า save ตอนรันอยู่ ผู้เล่นก็ยังเล่นต่อและเกมยัง autosave ทับระหว่างที่เรา zip ได้ ไฟล์ก็พังได้อยู่ดี ผมเลยถามเป็นข้อ 1
- **ไฟล์ world อยู่บน PVC ที่ pod เกมจับไว้คนเดียว:** API อ่านตรง ๆ ไม่ได้ ต้องเปิด Job ชั่วคราวมา mount (ซึ่งทำได้เมื่อ server ปิดแล้ว) หรือไม่ก็ copy ออกจาก pod เกมตอนที่ยังรันอยู่ ทางที่ใช้ได้ขึ้นกับคำตอบข้อ 1
- **MinIO ไม่มีทางเข้าจากอินเทอร์เน็ต (ผมสมมติไว้แบบนี้):** ลิงก์แบบ presigned ของ MinIO ลูกค้าจะกดไม่ได้ ถ้าไม่เปิด MinIO ออกนอก cluster ผมเลยถามเป็นข้อ 6

### คำถาม (เรียงจากสำคัญมากไปน้อย ข้อไหนไม่ตอบ ผมจะใช้ค่า "ถ้าไม่ตอบ")

**1. ถ้าลูกค้ากดดาวน์โหลดตอน server รันอยู่ จะให้เกิดอะไรขึ้น**
ทำไมสำคัญ: ประโยค "อย่าให้โหลดตอน server กำลังรันอยู่ ... ต้องสั่ง save ก่อนแล้วค่อย zip" อ่านได้หลายแบบ และแต่ละแบบให้ผลกับลูกค้าต่างกันมาก
- A. ปฏิเสธเลย ลูกค้าต้องกดปิด server เอง (ปุ่มปิดเดิมสั่ง save + shutdown อยู่แล้ว) แล้วค่อยกดโหลด ลูกค้าจะเห็นข้อความ "กรุณาปิดเซิร์ฟเวอร์ก่อนดาวน์โหลด world"
- B. โหลดได้ตอนรัน: สั่ง save ผ่าน REST แล้ว copy ไฟล์ออกมาทันที ผู้เล่นไม่หลุด แต่มีโอกาสที่ autosave จะเขียนทับระหว่าง copy ทำให้ไฟล์พังบ้างนาน ๆ ครั้ง
- C. ระบบจัดการให้เอง: save → ปิด server → copy ไฟล์ → เปิด server กลับ → zip จากที่ copy มา ผู้เล่นจะหลุดประมาณ 1–2 นาที (ลูกค้าต้องกดยืนยันก่อน: "เซิร์ฟเวอร์จะปิดชั่วคราวประมาณ 1–2 นาที")
- แนะนำ: A ปลอดภัยที่สุด ไฟล์ไม่พังแน่นอน ไม่มีผู้เล่นโดนเตะโดยไม่รู้ตัว และขั้น "save ก่อน" ก็เกิดขึ้นในขั้นตอนปิด server อยู่แล้ว
- ถ้าไม่ตอบ: A

**2. "backup world" หมายถึง world ปัจจุบัน หรือ backup ที่มีอยู่แล้ว**
ทำไมสำคัญ: ถ้าเป็น backup ที่มีอยู่แล้ว ก็ไม่ต้อง save/zip ใหม่ แค่ให้โหลดไฟล์เดิม งานคนละแบบเลย
- A. world ปัจจุบัน ณ ตอนที่กด (save + zip ใหม่ทุกครั้ง)
- B. เลือกจาก backup ที่ระบบเก็บไว้แล้ว (ลูกค้าเห็นรายการ backup ตามวันที่ แล้วกดโหลดอันที่ต้องการ)
- C. ได้ทั้งสองแบบ
- แนะนำ: A ตรงกับที่คุณพูดถึง "สั่ง save ก่อนแล้วค่อย zip"
- ถ้าไม่ตอบ: A

**3. "แบ่งเป็นหลายไฟล์" แบ่งแบบไหน**
ทำไมสำคัญ: เป็นตัวกำหนดว่าลูกค้าเปิดไฟล์ได้เองหรือต้องลงโปรแกรมเพิ่ม
- A. zip หลายไฟล์ที่เปิดแยกกันได้ทุกไฟล์ (world-part1.zip, world-part2.zip ดับเบิลคลิกเปิดใน Windows ได้เลย แต่ละไฟล์ใส่ไฟล์ save คนละชุดกัน) ถ้ามีไฟล์เดี่ยวไฟล์ไหนใหญ่เกิน 2GB เอง (ใน Palworld เจอได้ยากมาก) ระบบจะแจ้งว่าแบ่งไม่ได้แล้วบันทึก log ไว้
- B. zip แบบหลาย volume (world.zip + world.z01 + world.z02) ต้องโหลดครบทุกไฟล์แล้วเปิดด้วย 7-Zip/WinRAR Windows Explorer เปิดเองไม่ได้
- C. ตัดไฟล์ดิบเป็นท่อน (.001, .002) ต้องใช้ 7-Zip ต่อกลับ
- แนะนำ: A ลูกค้าส่วนใหญ่ใช้ Windows ธรรมดา ได้ไฟล์ที่เปิดได้ทันที
- ถ้าไม่ตอบ: A

**4. "ไม่ควรเกิน 2GB" คือกี่ byte**
ทำไมสำคัญ: 2GB ตีความได้สองแบบ ต่างกันประมาณ 147MB
- A. 2,000,000,000 byte (ต่ำกว่าทั้งสองนิยาม ปลอดภัยไว้ก่อน)
- B. 2 GiB = 2,147,483,648 byte
- แนะนำ: A
- ถ้าไม่ตอบ: A

**5. "ลิงก์หมดอายุใน 15 นาที" นับยังไง**
ทำไมสำคัญ: ถ้ามีหลายไฟล์และเน็ตลูกค้าช้า ไฟล์ท้าย ๆ อาจกดไม่ทัน
- A. ลิงก์ทุกไฟล์สร้างพร้อมกันตอน zip เสร็จ และหมดอายุพร้อมกันใน 15 นาที ต้อง "เริ่ม" โหลดภายใน 15 นาที ไฟล์ที่กำลังโหลดอยู่จะโหลดต่อจนจบ ถ้ากดไม่ทันต้องสั่ง zip ใหม่
- B. แต่ละไฟล์สร้างลิงก์ตอนลูกค้ากดไฟล์นั้น ลิงก์มีอายุ 15 นาทีนับจากตอนกด ตัวไฟล์ใน MinIO เก็บไว้ 1 ชั่วโมงแล้วลบ
- C. ไฟล์ใน MinIO ถูกลบตอนครบ 15 นาทีด้วย (ถ้ากำลังโหลดค้างอยู่ อาจขาดกลางทาง)
- แนะนำ: B ลูกค้าเน็ตช้าที่มีหลายไฟล์ก็ยังโหลดครบได้ ส่วนลิงก์แต่ละอันยังหมดอายุใน 15 นาทีตามที่คุณสั่ง
- ถ้าไม่ตอบ: B

**6. ลูกค้าจะโหลดไฟล์จาก MinIO ทางไหน**
ทำไมสำคัญ: MinIO ไม่ได้เปิดออกอินเทอร์เน็ต ถ้าจะใช้ลิงก์ตรงของ MinIO ต้องแก้ cluster
- A. โหลดผ่าน API ของเรา (เช่น api.uniz.host/.../download/part1?token=…) API ดึงจาก MinIO แล้วส่งต่อให้ลูกค้า MinIO ไม่ต้องเปิดออกนอก cluster แต่แบนด์วิดท์วิ่งผ่าน API pod
- B. เปิด MinIO ผ่าน ingress/โดเมนใหม่ (เช่น dl.uniz.host) แล้วใช้ลิงก์ presigned ตรง ๆ ต้องแก้ cluster/DNS และผมจะไม่แตะ cluster คืนนี้ ทำได้แค่เขียน manifest ทิ้งไว้ให้
- แนะนำ: A ไม่ต้องเปิดพอร์ตใหม่ และทำเสร็จได้คืนนี้
- ถ้าไม่ตอบ: A

**7. "ห้ามใช้ S3" ห้ามแค่ไหน**
ทำไมสำคัญ: MinIO พูดภาษาเดียวกับ S3 คำนี้เลยอ่านได้สองแบบ
- A. ห้ามใช้ AWS S3 (บริการของ Amazon) แต่ใช้ไลบรารีแบบ S3 ที่ชี้ไปหา MinIO ของเราได้
- B. ห้ามใช้ไลบรารี S3 ด้วย ใช้ MinIO client (`minio`) เท่านั้น
- แนะนำ: ถ้าใน repo มีตัวที่ใช้คุย MinIO อยู่แล้ว ก็ใช้ตัวนั้น ถ้ายังไม่มี ใช้ B เพราะตรงตามคำพูดคุณ และไม่มีทางเผลอชี้ไป AWS
- ถ้าไม่ตอบ: ตามที่แนะนำ

**8. ใครโหลดได้ ใครโดนบล็อก**
ทำไมสำคัญ: "plan ฟรีห้ามโหลด" ยังไม่ได้บอกว่าลูกค้าที่ค้างจ่าย/ถูกระงับ/เพิ่ง downgrade จะโหลดได้หรือไม่
- A. บล็อกเฉพาะ plan = free ส่วน starter/pro โหลดได้เสมอ แม้ค้างจ่ายหรือถูกระงับ
- B. โหลดได้เฉพาะ starter/pro ที่สถานะ active (จ่ายแล้ว) ส่วน free, ค้างจ่าย และถูกระงับโหลดไม่ได้ และจะเห็นข้อความ "ฟีเจอร์นี้สำหรับแพ็กเกจ Starter ขึ้นไป"
- C. แบบ B แต่ให้ลูกค้าที่ค้างจ่าย/ถูกระงับโหลด world ตัวเองออกไปได้ (เวลาจะย้ายออก ไม่ต้องติดตัวประกัน)
- แนะนำ: B กัน abuse ได้แน่นที่สุด
- ถ้าไม่ตอบ: B

**9. กัน abuse ของ plan ที่จ่ายเงินแล้วด้วยไหม**
ทำไมสำคัญ: ลูกค้า starter ก็กดรัว ๆ ให้ cluster zip ไฟล์ทั้งวันได้
- A. ไม่จำกัด
- B. 1 server ทำได้ทีละงาน และไม่เกิน 5 ครั้งต่อวัน (ครั้งที่ 6 จะเห็น "วันนี้ดาวน์โหลดครบโควตาแล้ว ลองใหม่พรุ่งนี้")
- C. จำกัดต่าง plan กัน เช่น starter 3 ครั้ง/วัน, pro 10 ครั้ง/วัน
- แนะนำ: B ง่าย และพอกันกดรัวได้
- ถ้าไม่ตอบ: B

**10. ใครในบัญชีกดได้**
ทำไมสำคัญ: ถ้า panel มี sub-user ที่เจ้าของเพิ่มเข้ามาช่วยดูแล server พวกเขาจะดูด world ออกไปได้ด้วยหรือเปล่า
- A. เจ้าของ server เท่านั้น
- B. เจ้าของ + sub-user ที่มีสิทธิ์จัดการไฟล์อยู่แล้ว
- แนะนำ: A world เป็นของเจ้าของ
- ถ้าไม่ตอบ: A (ถ้า repo ไม่มีระบบ sub-user ข้อนี้ก็ตกไป)

**11. ทำแค่ endpoint หรือทำปุ่มใน dashboard ด้วย**
ทำไมสำคัญ: คุณพูดว่า "endpoint" แต่ลูกค้าจะใช้ได้จริงก็ต่อเมื่อมีปุ่ม
- A. API อย่างเดียว (apps/api)
- B. API + ปุ่ม "ดาวน์โหลด world" ในหน้า server (apps/web) มีหน้ารอสถานะ และรายการไฟล์ให้กดโหลด
- แนะนำ: A ตามที่สั่ง ไว้ค่อยทำปุ่มเป็นงานต่อไป
- ถ้าไม่ตอบ: A

**12. คืนนี้ผมทำอะไรได้เองบ้าง**
ทำไมสำคัญ: กำหนดว่าตื่นเช้ามาคุณจะเจออะไร และอะไรออกไปนอกเครื่องแล้วบ้าง
- A. commit บน branch ใหม่ในเครื่องเท่านั้น ไม่ push
- B. commit + push branch + เปิด draft PR ให้ดูบนมือถือได้ตอนเช้า
- C. แบบ B + merge เข้า main
- แนะนำ: B
- ถ้าไม่ตอบ: A (ไม่ส่งอะไรออกนอกเครื่องถ้าคุณไม่ได้อนุญาต)
ทุกตัวเลือกไม่รวมการ deploy, การแก้ cluster จริง (สร้าง bucket, ingress) และการเทสกับ server ลูกค้าจริง ผมจะไม่ทำทั้งหมดนี้

### ผมจะตัดสินใจเองเรื่องเหล่านี้ (ไม่เห็นด้วยข้อไหน บอกเลขข้อมาได้)
D1. ทำเป็นงานเบื้องหลัง: `POST /v1/servers/:id/world-export` ตอบ 202 พร้อม jobId แล้ว `GET /v1/servers/:id/world-export/:jobId` บอกสถานะและรายการไฟล์ เพราะ zip หลาย GB ใช้เวลานานเกินกว่าที่ HTTP request จะรอไหว
D2. อ่านไฟล์จาก PVC ด้วย k8s Job ชั่วคราวที่ mount PVC (ใช้ได้เมื่อ server ปิด ตามข้อ 1 แบบ A/C) แล้ว zip และอัปโหลดขึ้น MinIO ถ้าคุณเลือก 1B จะ copy ออกจาก pod เกมแทน
D3. ระหว่างที่ export กำลังทำงาน ระบบจะล็อกปุ่มเปิด/ปิด server นั้นไว้ (ตอบ 409 "กำลังเตรียมไฟล์ world อยู่") กันไม่ให้ไฟล์เปลี่ยนกลางทาง
D4. ระดับการบีบอัดใช้ค่าปกติ (deflate default) ไม่บีบแรงขึ้น ตามที่คุณสั่ง
D5. bucket ชื่อ `world-exports` แต่ละงานแยกโฟลเดอร์ตาม jobId ลบไฟล์ทิ้งหลัง 1 ชั่วโมง (หรือตามคำตอบข้อ 5)
D6. ชื่อไฟล์ `<ชื่อserver>-world-YYYYMMDD-HHmm-partN.zip` ใช้เวลา Asia/Bangkok
D7. แต่ละไฟล์มี SHA-256 แนบไว้ในผลสถานะ ให้ลูกค้าเช็กได้ว่าโหลดครบ
D8. token ของลิงก์ดาวน์โหลด (ถ้าตอบ 6A) เป็นแบบ signed ผูกกับ jobId, part และผู้ใช้ อายุ 15 นาที ใช้กับคนอื่นไม่ได้
D9. เก็บประวัติลง Mongo (Prisma model `WorldExport`: ใคร, server ไหน, เมื่อไร, สถานะ, ขนาดไฟล์) เพื่อใช้นับโควตา ข้อ 9 และย้อนดูเมื่อมีการ abuse
D10. ข้อความ error ที่ลูกค้าเห็นเป็นภาษาไทย ส่วน code/log เป็นอังกฤษ
D11. ทำเฉพาะ Palworld จัดโค้ดให้ Minecraft เสียบเพิ่มได้ภายหลัง แต่คืนนี้ไม่ทำ
D12. เทสแบบ TDD โดย mock Palworld REST, k8s และ MinIO ไม่เทสกับ cluster จริง
D13. ถ้า world ว่าง/ไม่พบไฟล์ save หรือ Job ล้ม: งานเป็นสถานะ failed พร้อมเหตุผล ไม่คิดโควตาครั้งนั้น และปลดล็อกปุ่มเปิด/ปิด server

### ระหว่างที่คุณนอน
- ผมทำงานบน branch ใหม่ `feat/palworld-world-download` ใน worktree แยก
- เขียน design doc สั้น ๆ ที่ `docs/superpowers/specs/2026-12-18-palworld-world-download-design.md` โดยคัดลอกคำตอบของคุณใส่ไว้ตามตัวอักษร จากนั้นเขียน plan แล้วลงมือทำด้วย subagent ทีละ task พร้อม code review ตามขั้นตอนของ superpowers ทุกขั้น (ยืนยัน design, review plan, review โค้ด, ปิดงาน) ผมผ่านเองได้โดยไม่ต้องรอคุณ เพราะคำตอบของคุณต่อข้อความนี้ถือเป็นการอนุมัติ design
- brief ที่ส่งให้ subagent ทุกตัวจะมีข้อความต้นฉบับของคุณและคำตอบของคุณแบบคำต่อคำ แยกให้เห็นชัดว่าบรรทัดไหนเป็นคำของคุณ บรรทัดไหนเป็นการตัดสินของผม
- ถ้าเจอเรื่องกำกวมระหว่างทาง ผมจะไม่หยุดถาม แต่จะตัดสินเองจากเป้าหมายและคำตอบของคุณ แล้วจดไว้เป็น "Ruling: อะไร / เพราะอะไร / ถ้าผิดเสียอะไร" ให้คุณอ่านตอนเช้า
- จะหยุดเฉพาะ 4 กรณีนี้: (1) ต้องทำอะไรที่ย้อนกลับไม่ได้หรือลบข้อมูล (2) เจอปัญหาความปลอดภัย เช่น ทางที่ plan ฟรีเลี่ยงการบล็อกได้ (3) ต้องแตะของนอก workspace เช่น cluster จริง, MinIO จริง, deploy, push เกินกว่าที่คุณอนุญาตในข้อ 12 (4) plan พังจนทุกทางที่ไปต่อเป็นการเดา งานไหนติดกรณีเหล่านี้ ผมจะจดไว้แล้วไปทำส่วนอื่นต่อ

### เสร็จแล้วหน้าตาเป็นยังไง
- endpoint สร้างงาน, ดูสถานะ และดาวน์โหลด ทำงานตามคำตอบของคุณ
- มีเทสครอบ: plan ฟรีโดนบล็อก (403), server รันอยู่ (ตามข้อ 1), world ใหญ่กว่า 2GB ถูกแบ่งและไม่มีไฟล์ไหนเกินลิมิต, ลิงก์ใช้ไม่ได้หลัง 15 นาที, กดซ้อนขณะงานเดิมยังไม่เสร็จ, ครบโควตาต่อวัน, Job ล้มกลางทาง, คนอื่นที่ไม่ใช่เจ้าของเรียกใช้
- เทสทั้งหมด typecheck และ lint ผ่าน ผมจะแปะผลรันจริงไว้ใน PR/สรุป
- ตอนเช้าคุณจะได้สรุป 1 ข้อความ: ทำอะไรไปแล้ว, รายการ Ruling, และสิ่งที่คุณต้องทำเองก่อนขึ้นจริง (เช่น สร้าง bucket `world-exports` หรือ apply manifest ที่ผมเขียนไว้ให้)

ตอบสั้น ๆ ได้เลย เช่น `1A 2A 3A 4A 5B 6A 7B 8C 9B 10A 11A 12B` หรือพิมพ์อธิบายเพิ่มข้อไหนก็ได้ ข้อไหนไม่ตอบ ผมใช้ค่า "ถ้าไม่ตอบ" ของข้อนั้น

---

## Questions I still intend to ask later

None planned. After the user answers, I ask one more round only if an answer opens a new point that is theirs to decide. That round would be a single sheet too, sent before they leave. Some answers that could open one:
- If they choose 1C (auto stop and restart): should the customer's players get a warning in game chat before the stop, and how long before?
- If they choose 6B (expose MinIO): which domain, and is it OK that I only write the manifest without applying it?
- If they choose 8C: may a suspended customer download only within a set number of days after suspension?
- If they choose 11B: does the web button go in this same PR, or in a separate one?

Anything that comes up after they go to sleep becomes a logged Ruling, not a question. I stop only for the four reasons listed in the sheet.

## Decisions I'd make myself

Product and technical decisions (D1–D13 in the sheet): async job API, PVC read through a temporary k8s Job, locking start/stop during an export, default compression level, bucket name and 1-hour cleanup, file naming in Asia/Bangkok time, SHA-256 per part, signed per-user 15-minute token, `WorldExport` audit model, Thai error messages, Palworld only, TDD with mocks, failure handling without counting quota.

Process decisions, stated in the "while you're away" section:
- Branch and worktree name.
- Design doc path, with their answers quoted verbatim.
- Passing plan review, code review and the other workflow checkpoints without waiting for them.
- Using subagent-driven development, with every brief following handing-off-verbatim: the user's original Thai message and their answers quoted, requirements tagged [user]/[answer N]/[ruling], and the two-readings table filled from the answers.
- Logging rulings to a file.
- Format of the morning summary.

Not mine to decide without them: deploy, applying anything to the real cluster or MinIO (bucket, ingress), testing against live customer servers, and push, PR or merge beyond what answer 12 allows.
