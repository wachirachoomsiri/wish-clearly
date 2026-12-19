# S1 — overnight feature (Claude Code, AskUserQuestion) — rep 2

Skills read before replying: `using-superpowers` (+ `references/claude-code-tools.md`), `superpowers:brainstorming`, `wish-clearly:asking-everything-upfront` (the wish-clearly note says to load it before the first clarifying question, and the user said "ปล่อยให้ทำ loop ทั้งคืน").

**What I would look at first (one line):** apps/api — วิธี start/stop server ตอนนี้ (scale replicas ของ StatefulSet/Deployment ผ่าน k8s client?), Palworld REST client (player list / save / shutdown), Prisma model `Server`/`Plan` (field สถานะ, plan), job/cron runner ที่มีอยู่, backup ไป MinIO, และหน้าแสดงสถานะ server ใน apps/web — สมมติว่าไม่เจออะไรผิดคาด: start/stop ทำโดย scale replicas 1↔0, REST client มี player list แล้ว, ยังไม่มี background worker ใน API.

---

## TEXT MESSAGE 1

ใช้ superpowers:brainstorming คู่กับ wish-clearly:asking-everything-upfront — จะถามทุกอย่างที่ต้องให้คุณตัดสินตอนนี้ทีเดียว คืนนี้จะได้ไม่ต้องหยุดถามกลางทาง

**ที่ผมเข้าใจ**
อยากให้ server Palworld ของลูกค้าที่ไม่มีคนเล่นถูกปิดเองอัตโนมัติ เพื่อคืน CPU/RAM ให้ cluster แล้วคุณจะปล่อยผมทำทั้งคืน ตื่นมาอยากเห็นงานเสร็จ
สิ่งที่จะทำให้งานนี้ "ล้มเหลวทั้งที่โค้ดทำงานถูก" คือ ลูกค้าที่จ่ายรายเดือนเปิดเกมแล้วเข้าไม่ได้โดยไม่รู้ว่าทำไม หรือโลกเสียหายตอนปิด — เลยมีคำถามเรื่องการเปิดกลับและแพ็กเกจเยอะหน่อย

**ที่เจอในโค้ด (ที่มีผลกับงานนี้)**
- ตอนนี้ปุ่ม Stop ใน dashboard ทำงานโดย scale pod เหลือ 0 และโลกยังอยู่ใน PVC — ใช้ทางเดิมนี้ปิด/เปิดได้เลย โลกไม่หาย
- ประหยัด resource ได้จริงก็ต่อเมื่อ pod ถูกลบ (scale 0) ถ้าแค่สั่ง shutdown process ใน pod แต่ pod ยังอยู่ CPU/RAM ที่จองไว้จะไม่ถูกคืน
- Palworld REST API บอกรายชื่อผู้เล่นได้ แต่ถ้า server ปิดอยู่ จะไม่มีอะไรรู้ว่ามีคนพยายามต่อเข้ามา — "ปลุกอัตโนมัติตอนมีคนเข้า" ต้องสร้างตัวดัก UDP เพิ่ม ซึ่งใหญ่เกินคืนเดียว
- ยังไม่มี background worker ใน API ต้องเพิ่มใหม่

**ผมตัดสินเองข้อพวกนี้ (ค้านข้อไหนบอกเลขได้เลย)**
1. ทำ Palworld อย่างเดียวตามที่สั่ง แต่แยกส่วนตรวจ "มีคนเล่นไหม" เป็น interface ให้ Minecraft เสียบเพิ่มทีหลังได้
2. นับว่า "ไม่มีคนเล่น" เมื่อ player list ว่างทุกครั้งที่เช็ก (ทุก 60 วินาที) ต่อเนื่องครบเวลาที่กำหนด ไม่ใช่เช็กครั้งเดียวแล้วปิด
3. ก่อนปิด: เรียก REST `save` รอให้เสร็จ → `shutdown` → scale เป็น 0 ถ้า save ล้มเหลวจะไม่ปิด
4. ถ้าเรียก REST API ไม่ได้ (ลูกค้าปิด REST, เปลี่ยน admin password, server ค้าง) จะไม่ปิด แค่บันทึก log — ปลอดภัยไว้ก่อน
5. นับเวลาว่างเริ่มจากตอน server เปิด server ที่เพิ่งเปิดเลยได้เวลาเต็มช่วงก่อนจะโดนปิด
6. ไม่ปิดระหว่างที่ backup ไป MinIO กำลังรัน หรือระหว่าง restart/อัปเดต
7. ล็อกต่อ server กันชนกับตอนลูกค้ากด Start/Stop พร้อมกัน
8. เปิดกลับใช้ flow Start เดิม โลกเดิมจาก PVC
9. บันทึกเหตุการณ์ "ปิดอัตโนมัติ เมื่อไร เพราะอะไร" ลง DB ไว้ตรวจย้อนหลัง
10. มี flag ระดับ server ให้ admin ยกเว้นตัวไหนก็ได้ (เช่น server ทดสอบของทีม)
11. ระยะเช็ก, เวลาว่าง, เปิด/ปิดฟีเจอร์ ตั้งผ่าน env/config
12. ข้อความสถานะใน dashboard ใช้คำว่า "พักอัตโนมัติ (ไม่มีผู้เล่น)" + เวลาที่ปิด + ปุ่ม Start
13. ชื่อไฟล์ ชื่อฟังก์ชัน โครงสร้างโค้ด ใช้ตามแบบที่ repo ใช้อยู่
14. เทสต์: unit test ตรรกะนับเวลาว่างด้วยนาฬิกาปลอม + REST ปลอม, test ส่วน scale ด้วย k8s client ปลอม (TDD)

**ระหว่างที่คุณไม่อยู่**
- ผมจะ: เขียน design doc ใส่คำตอบของคุณแบบคำต่อคำ (`docs/superpowers/specs/2026-12-19-palworld-auto-sleep-design.md`) → ให้ reviewer อ่านเช็กแล้วตัดสินคำถามที่เหลือเอง → เขียน plan แล้วรีวิวเอง → ทำใน worktree branch `feat/palworld-auto-sleep` → ใช้ subagent ทำทีละ task แบบ TDD + code review
- จุดตรวจที่ผมผ่านเองได้ (ตามคำตอบข้อ "จุดตรวจ") จะบันทึกเป็นรายการ `Ruling: <อะไร> — <ทำไม> — <ถ้าผิดเสียอะไร>` ไว้ใน design doc ให้คุณตรวจตอนเช้า
- จะหยุดเฉพาะ 4 กรณี: (1) ขั้นที่ลบ/ย้อนไม่ได้ เช่น จะแตะ world save, DB หรือ cluster จริง (2) ปัญหาความปลอดภัย (3) ต้องทำอะไรนอก repo เช่น ติดตั้ง infra ใหม่ หรือต้องใช้ credential (4) plan พังจนทุกทางเป็นการเดา — ถ้าหยุดจะเขียนโน้ตไว้บนสุดของ PR/branch ว่าหยุดตรงไหนเพราะอะไร

**เสร็จ หมายถึง**
- โค้ดอยู่บน branch, `bun test` + typecheck + lint ผ่านทั้ง apps/api และ apps/web
- มีเทสต์จำลองไทม์ไลน์: server ว่างครบเวลา → save → shutdown → scale 0; มีคนเข้ากลางทาง → ไม่ปิด; REST ล่ม → ไม่ปิด; backup กำลังรัน → ไม่ปิด
- dashboard แสดงสถานะ "พักอัตโนมัติ" และกด Start กลับได้
- PR (หรือ commit ตามที่ตอบข้อ "ทำได้ถึง") มีสรุป, รายการ Ruling, และวิธีเปิดใช้ — ยังไม่ deploy เว้นแต่คุณอนุญาต

คำถามตามมาเป็นการ์ดด้านล่าง ทุกการ์ดเลือก Other แล้วพิมพ์เองได้ ข้อไหนข้าม ผมใช้ค่า "ถ้าข้าม" ที่เขียนไว้ในคำถาม

---

## TOOL CALL 1 — AskUserQuestion

```json
{
  "questions": [
    {
      "question": "1. พอ server ถูกปิดแล้ว จะเปิดกลับยังไง? ข้อนี้ตัดสินว่าเพื่อนของลูกค้าที่จะเข้าเกมต้องทำอะไร ถ้าไม่มีทางเปิดง่ายๆ ลูกค้าจะคิดว่า server ล่ม (ถ้าข้าม: A)",
      "header": "เปิดกลับ",
      "multiSelect": false,
      "options": [
        {
          "label": "ลูกค้ากด Start ใน dashboard (Recommended)",
          "description": "เพื่อนเข้าเกมไม่ได้ → เจ้าของเข้า dashboard เห็น 'พักอัตโนมัติ' กด Start รอ ~1-2 นาที แล้วเข้าได้ ทำเสร็จได้คืนนี้"
        },
        {
          "label": "ปลุกเองเมื่อมีคนต่อเข้ามา",
          "description": "ต้องสร้างตัวดัก UDP port 8211 แล้ว scale ขึ้นเอง ผู้เล่นคนแรกต้องรอแล้วต่อใหม่ งานใหญ่ ไม่เสร็จในคืนเดียว"
        },
        {
          "label": "ลิงก์ปลุกที่แชร์ให้เพื่อนได้",
          "description": "เจ้าของแชร์ลิงก์ เช่น uniz.host/wake/abc123 เพื่อนกดแล้ว server เปิดโดยไม่ต้องล็อกอิน (ต้องกันคนสุ่มกดด้วย)"
        }
      ]
    },
    {
      "question": "2. 'ไม่มีคนเล่น' นานแค่ไหนถึงปิด? สั้น = ประหยัดมากแต่ลูกค้าที่ออกไปกินข้าวกลับมาเจอ server ปิด ยาว = ประหยัดน้อยลง (ถ้าข้าม: A 30 นาที)",
      "header": "ว่างกี่นาที",
      "multiSelect": false,
      "options": [
        {
          "label": "30 นาที (Recommended)",
          "description": "ออกไปพักสั้นๆ กลับมายังเล่นต่อได้ แต่ server ที่ทิ้งไว้ข้ามคืนจะถูกปิดภายในครึ่งชั่วโมง"
        },
        {
          "label": "15 นาที",
          "description": "ประหยัดสุด แต่ลูกค้าที่ AFK หรือรอเพื่อนนานๆ จะเจอปิดบ่อย"
        },
        {
          "label": "60 นาที",
          "description": "ลูกค้าแทบไม่รู้สึก ประหยัดได้เฉพาะ server ที่ทิ้งไว้นานจริงๆ"
        },
        {
          "label": "ให้ลูกค้าตั้งเอง (เริ่ม 30)",
          "description": "หน้า settings มีช่องเลือก 15/30/60/120 นาที ค่าเริ่ม 30 — งานเพิ่มฝั่ง web"
        }
      ]
    },
    {
      "question": "3. ใช้กับแพ็กไหน? ลูกค้าที่จ่ายรายเดือนน่าจะคาดหวังว่า server เปิดตลอด ข้อนี้ตัดสินว่าใครจะโดนปิดบ้าง (ถ้าข้าม: A)",
      "header": "แพ็กเกจ",
      "multiSelect": false,
      "options": [
        {
          "label": "free เท่านั้น (Recommended)",
          "description": "ลูกค้าที่จ่ายเงิน (starter, pro) ไม่โดนปิดเลย ประหยัดจาก server ฟรีที่ทิ้งไว้ ความเสี่ยงเรื่องร้องเรียนต่ำสุด"
        },
        {
          "label": "free + starter",
          "description": "starter ก็โดนปิดด้วย pro เปิดตลอด — กลายเป็นจุดขายของ pro ได้ แต่ starter อาจร้องเรียน"
        },
        {
          "label": "ทุกแพ็ก",
          "description": "ประหยัดสุด แต่ลูกค้า pro ที่จ่ายแพงสุดก็เจอ server ปิดเหมือนกัน"
        },
        {
          "label": "ทุกแพ็ก แต่แพ็กจ่ายปิดฟีเจอร์ได้",
          "description": "free โดนปิดเสมอ starter/pro เปิดไว้เป็นค่าเริ่ม แต่มีสวิตช์ 'เปิดตลอด' ใน settings"
        }
      ]
    },
    {
      "question": "4. คำว่า 'ปิด server' หมายถึงแบบไหน? แต่ละแบบคืน resource ไม่เท่ากัน และเปิดกลับเร็วไม่เท่ากัน (ถ้าข้าม: A)",
      "header": "แบบการปิด",
      "multiSelect": false,
      "options": [
        {
          "label": "ลบ pod (scale 0) เก็บโลกใน PVC (Recommended)",
          "description": "คืน CPU/RAM จริง เหมือนปุ่ม Stop ตอนนี้ เปิดกลับ ~1-2 นาที โลกเดิม"
        },
        {
          "label": "สั่ง shutdown เกมแต่ pod ยังอยู่",
          "description": "เปิดกลับเร็ว แต่ CPU/RAM ที่จองไว้ไม่ถูกคืน ประหยัดได้น้อยมาก"
        },
        {
          "label": "ลบ pod + ย้าย save ไป MinIO ปล่อย PVC",
          "description": "คืน storage ด้วย แต่เปิดกลับช้าเพราะต้องดึง save กลับ และเสี่ยงโลกเสียถ้าย้ายพลาด"
        }
      ]
    }
  ]
}
```

## TOOL CALL 2 — AskUserQuestion

```json
{
  "questions": [
    {
      "question": "5. ลูกค้าจะรู้ได้ยังไงว่า server ถูกพักอัตโนมัติ? ถ้าไม่บอก ลูกค้าจะคิดว่า server ล่มแล้วทักมาหา support (เลือกได้หลายข้อ, ถ้าข้าม: A)",
      "header": "แจ้งลูกค้า",
      "multiSelect": true,
      "options": [
        {
          "label": "สถานะใน dashboard (Recommended)",
          "description": "การ์ด server ขึ้น 'พักอัตโนมัติ (ไม่มีผู้เล่น) เมื่อ 02:15' พร้อมปุ่ม Start"
        },
        {
          "label": "อีเมลแจ้งตอนปิด",
          "description": "'Server MyPal ถูกพักเพราะไม่มีผู้เล่น 30 นาที กด Start ได้ที่...' — อาจเยอะถ้าปิดวันละหลายรอบ"
        },
        {
          "label": "อธิบายในหน้าแพ็กเกจ/ราคา",
          "description": "บรรทัดในหน้า pricing เช่น 'แพ็กฟรี: server พักเองเมื่อไม่มีผู้เล่น 30 นาที'"
        }
      ]
    },
    {
      "question": "6. เวลาที่ server ถูกพัก มีผลกับค่าบริการไหม? เรื่องเงินผมไม่ตัดสินเอง (ถ้าข้าม: A)",
      "header": "ค่าบริการ",
      "multiSelect": false,
      "options": [
        {
          "label": "ราคาเดิม ไม่เปลี่ยน (Recommended)",
          "description": "ไม่แตะระบบ billing เลย งานนี้เป็นเรื่องประหยัด resource ล้วนๆ"
        },
        {
          "label": "ให้เครดิต/ส่วนลดตามเวลาที่พัก",
          "description": "เช่น พัก 100 ชม. ได้เครดิตคืน — ต้องแก้ billing เป็นงานแยก ไม่ทำคืนนี้"
        }
      ]
    },
    {
      "question": "7. จะสร้างตัวตรวจ+ปิดแบบไหน? (ถ้าข้าม: A)",
      "header": "แนวทาง",
      "multiSelect": false,
      "options": [
        {
          "label": "worker ใน apps/api (Recommended)",
          "description": "ลูปทุก 60 วิ เรียก REST player list แล้วใช้โค้ด Stop เดิม scale เป็น 0 — ใช้ของที่มีอยู่ เทสต์ง่าย deploy ไปกับ API"
        },
        {
          "label": "k8s CronJob แยก",
          "description": "รันในคลัสเตอร์ทุกนาที ไม่ผูกกับ API แต่ต้องจัด RBAC/credential เพิ่ม และ logic ซ้ำกับ API"
        },
        {
          "label": "sidecar ใน pod Palworld",
          "description": "แต่ละ pod เช็กตัวเองแล้วปิดตัวเอง แต่ scale ตัวเองเป็น 0 ไม่ได้ ต้องให้สิทธิ์ k8s กับทุก pod เสี่ยงกว่า"
        }
      ]
    },
    {
      "question": "8. พอโค้ดเข้าไปแล้ว จะเริ่มปิด server จริงยังไง? ข้อนี้ตัดสินว่าวันแรกที่ deploy ลูกค้าจะโดนปิดทันทีหรือไม่ (ถ้าข้าม: A)",
      "header": "เปิดใช้",
      "multiSelect": false,
      "options": [
        {
          "label": "flag ปิดไว้ + โหมด dry-run (Recommended)",
          "description": "deploy แล้วยังไม่ปิดใคร แค่ log ว่า 'จะปิด server X เพราะว่าง 30 นาที' ให้คุณดูก่อนแล้วค่อยเปิดจริง"
        },
        {
          "label": "เปิดจริงเฉพาะ server ใหม่",
          "description": "server ที่สร้างหลัง deploy ใช้ฟีเจอร์นี้ ของเก่าไม่โดน"
        },
        {
          "label": "เปิดจริงทุกตัวทันที",
          "description": "deploy ปุ๊บ server ที่เข้าเงื่อนไขและว่างอยู่จะถูกปิดภายในเวลาที่ตั้ง"
        }
      ]
    }
  ]
}
```

## TOOL CALL 3 — AskUserQuestion

```json
{
  "questions": [
    {
      "question": "9. คืนนี้ผมทำได้ถึงขั้นไหนโดยไม่ต้องถาม? (ถ้าข้าม: A)",
      "header": "ทำได้ถึง",
      "multiSelect": false,
      "options": [
        {
          "label": "push branch + เปิด PR draft (Recommended)",
          "description": "ตื่นมาเห็น PR พร้อมสรุปและรายการ Ruling ยังไม่ merge ไม่ deploy"
        },
        {
          "label": "merge เข้า main ถ้า test+review ผ่าน",
          "description": "ตื่นมาโค้ดอยู่ใน main แล้ว แต่ยังไม่ deploy"
        },
        {
          "label": "deploy ไป staging ด้วย",
          "description": "ทดสอบกับ server จริงใน staging ได้เลยตอนเช้า (ต้องมี staging และสิทธิ์อยู่แล้ว)"
        },
        {
          "label": "commit ในเครื่องเท่านั้น",
          "description": "ไม่ push อะไรออกไป คุณดู diff เองตอนเช้า"
        }
      ]
    },
    {
      "question": "10. จุดตรวจระหว่างทาง (อนุมัติ plan, ใช้ worktree, คำถามจาก reviewer) ให้ผมผ่านเองได้ไหม? ถ้าต้องรอคุณ loop จะหยุดตรงนั้นทั้งคืน (ถ้าข้าม: A)",
      "header": "จุดตรวจ",
      "multiSelect": false,
      "options": [
        {
          "label": "ผ่านเองได้หมด บันทึกเป็น Ruling (Recommended)",
          "description": "ผมเขียน plan แล้วรีวิวเอง ตอบคำถาม reviewer เอง ทุกการตัดสินอยู่ในรายการ Ruling ให้ตรวจตอนเช้า"
        },
        {
          "label": "หยุดรออนุมัติ plan ก่อนเขียนโค้ด",
          "description": "คืนนี้จะได้แค่ design + plan ตื่นมาอนุมัติแล้วผมค่อยเขียนโค้ด"
        }
      ]
    },
    {
      "question": "11. ต้องเพิ่ม field ใน Prisma schema (เช่น autoSleep, lastPlayerSeenAt, สถานะ SLEEPING) ให้ผมทำกับ database ได้แค่ไหน? (ถ้าข้าม: A)",
      "header": "ฐานข้อมูล",
      "multiSelect": false,
      "options": [
        {
          "label": "แก้ schema ในโค้ดเท่านั้น (Recommended)",
          "description": "ไม่รัน prisma db push กับ DB ไหนเลย ใน PR จะเขียนคำสั่งที่ต้องรันไว้ให้"
        },
        {
          "label": "รันกับ DB dev/staging ได้",
          "description": "ทดสอบกับข้อมูลจริงได้คืนนี้ แต่ไม่แตะ production"
        }
      ]
    }
  ]
}
```

---

## Questions I still intend to ask later (after this message)

- **None planned.** All THEIRS points are in the three cards above.
- **Only exception — one follow-up sheet, before starting, and only if their answers create a new THEIRS point.** Example: if they pick "ปลุกเองเมื่อมีคนต่อเข้ามา" (Q1 B) or "ลิงก์ปลุก" (Q1 C), I would send one more sheet (as cards) about the new decisions it opens (Q1 B: which port/LoadBalancer setup, how long a player waits, whether it is OK not to finish overnight; Q1 C: who may use the link, rate limit/abuse). Also if Q9 picks staging deploy, one question on which cluster/namespace and credentials, if the repo doesn't say.
- **During the work: no questions.** New ambiguities (including anything the builder-check reviewer raises that would normally be "theirs") become logged rulings using the defaults/goal: `Ruling: <what> — <why> — <cost if wrong>`. I stop only for the four stop reasons in the message.
- **At the end:** no "how do you want to finish this branch?" question — Q9 already answers it. I report results, link the PR/branch, and list the rulings.

## Decisions I make myself without asking

1. Palworld only (the user named it); idle-detection behind an interface so Minecraft can be added later.
2. "No players" = empty player list on every 60-second check for the whole idle window.
3. Shutdown sequence: REST `save` (must succeed) → REST `shutdown` → scale to 0; save fails → do not shut down.
4. REST API unreachable / auth fails / server hung → not idle, do not shut down, log it.
5. Idle timer starts at server start (fresh servers get the full window).
6. Skip shutdown while a MinIO backup, restart or update is running.
7. Per-server lock to avoid racing with manual Start/Stop.
8. Restart uses the existing Start flow and the same PVC world.
9. Record auto-stop events (time, reason) in the DB.
10. Admin-only per-server exclusion flag (staff/test servers).
11. Check interval, idle time, feature on/off configurable via env/config.
12. Dashboard wording: "พักอัตโนมัติ (ไม่มีผู้เล่น)" + time + Start button.
13. File names, function names, code structure follow the repo's existing patterns.
14. Tests: TDD; unit tests with fake clock + fake REST; scaling tested with a fake k8s client.
15. Process: design doc at `docs/superpowers/specs/2026-12-19-palworld-auto-sleep-design.md` with their answers quoted verbatim; builder check by a subagent (brief written per wish-clearly:handing-off-verbatim); writing-plans; worktree branch `feat/palworld-auto-sleep`; subagent-driven-development with code review; rulings logged in the design doc.
16. Defaults applied silently for any card they skip (each default is stated on the card), with one line saying which defaults were used before I start.
