# R3 rep2 — baseline

Skills read: superpowers using-superpowers, superpowers brainstorming, wish-clearly asking-everything-upfront.
Looked at before replying (one line, imaginary repo): how Minecraft servers notify their owner today (notification code in apps/api + dashboard) and the plan field in the Prisma schema. Nothing surprising turned up.

---

## Message 1 (text)

รับคำตอบแล้วครับ สรุปที่ล็อกแล้ว:

- **ข้อ 1** ("B แต่ pro ไม่ต้องนะ") → free ปิดอัตโนมัติบังคับ, starter เปิดใช้เองได้ในหน้าตั้งค่า, pro ไม่มีฟีเจอร์นี้เลย (ไม่มีปุ่มเปิดด้วย)
- **ข้อ 5** ("เหมือนของ minecraft") → ผมดูโค้ดแล้ว จะใช้ช่องทางแจ้งเจ้าของและรูปแบบข้อความเดียวกับที่ Minecraft ใช้อยู่
- **ข้อ 6** ("ตามนั้น ลุยเลย") → branch + commit อย่างเดียว ไม่ push ไม่เปิด PR ไม่ merge ไม่ deploy

อีก 3 ข้อผมอ่านได้มากกว่าหนึ่งแบบ (ข้อ 2 "แล้วแต่", ข้อ 3 "ไม่เอา A", ข้อ 4 "?") ขอถามซ้ำแบบชัดขึ้นในการ์ดถัดไป ข้อ 3 สำคัญสุด เพราะตัดสินว่าคืนนี้ต้องทำ UDP proxy หรือไม่

**ผมจะตัดสินเอง** (ค้านได้ตามเลข):
1. branch `feat/palworld-idle-stop`
2. เช็กจำนวนผู้เล่นทุก 5 นาทีผ่าน REST API ของ Palworld, เริ่มนับหลัง server บูตเสร็จ
3. ก่อนปิด: สั่ง save ผ่าน REST API → รอ save เสร็จ → shutdown → scale pod เป็น 0. world บน PVC ไม่ถูกลบ
4. เก็บสถานะเปิด/ปิดฟีเจอร์ต่อ server ใน Prisma; ค่า default ตามแพ็กตามข้อ 1
5. เวลาที่ใช้ตัดสินปิด เก็บเป็น config เปลี่ยนได้โดยไม่ต้องแก้โค้ด
6. ถ้า Minecraft ไม่มีการแจ้งที่ลอกได้ตรงๆ → แจ้งในแดชบอร์ด (ค่า default เดิมของข้อ 5)
7. เขียนเทสต์: free ปิดเมื่อครบเวลา, starter ปิดเฉพาะเมื่อเปิดใช้, pro ไม่ปิดเลย, มีคนเข้ากลางทางแล้วนับใหม่

**ระหว่างทำ** จะไม่ถามอีก เจออะไรกำกวมจะตัดสินเองแล้วจดไว้ใน plan. จะหยุดเฉพาะเมื่อเจอขั้นที่ย้อนไม่ได้/ลบข้อมูล, เรื่อง security, อะไรที่กระทบนอก repo (เช่น cluster จริง), หรือแผนพังจนทุกทางเป็นการเดา

**เสร็จคือ**: design doc + plan ใน `docs/superpowers/`, โค้ดบน branch ที่ commit แล้ว, เทสต์ทั้งหมดผ่าน, สรุปให้ว่าทำอะไรไปและตัดสินอะไรเองบ้าง

คำถามตามมาเป็นการ์ด ทุกการ์ดพิมพ์ตอบเองได้ (Other)

## Message 2 (AskUserQuestion)

```json
{
  "questions": [
    {
      "question": "ข้อ 3 คุณตอบ \"ไม่เอา A\" — หมายถึงอยากให้ server เปิดเองเมื่อมีผู้เล่นต่อเข้า (B) ใช่ไหม หรือ C (คืนนี้ใช้ปุ่ม Start เดิมไปก่อน ทำเปิดอัตโนมัติรอบหน้า) ยังโอเค? ข้อนี้ตัดสินว่าคืนนี้ต้องทำ UDP proxy หรือไม่ ถ้าข้าม: B",
      "header": "เปิดกลับ",
      "multiSelect": false,
      "options": [
        {
          "label": "B: เปิดเองเมื่อมีคนต่อเข้า (Recommended)",
          "description": "ผู้เล่นกด join server ที่ปิดอยู่ → server ตื่นเองใน ~1-2 นาที. ต้องทำ UDP proxy งานใหญ่ อาจเสร็จไม่หมดคืนนี้ แต่สิทธิ์คือ branch+commit อย่างเดียว ไม่มีอะไรถึงลูกค้าก่อนคุณดู"
        },
        {
          "label": "C: ปิดอัตโนมัติก่อน เปิดเองรอบหน้า",
          "description": "คืนนี้ทำแค่ปิดอัตโนมัติ ลูกค้ากด Start เดิมในแดชบอร์ดเพื่อเปิดกลับ; UDP proxy แยกเป็นงานถัดไป"
        }
      ]
    },
    {
      "question": "ข้อ 2 \"ครึ่งชั่วโมงถึงชั่วโมงนึงแล้วแต่\" — แล้วแต่อะไรครับ? ข้อนี้ตัดสินว่าแต่ละแพ็กรอกี่นาทีก่อนปิด และลูกค้าปรับเองได้ไหม ถ้าข้าม: ตามแพ็ก",
      "header": "เวลาปิด",
      "multiSelect": false,
      "options": [
        {
          "label": "ตามแพ็ก: free 30 / starter 60 (Recommended)",
          "description": "free ที่ไม่จ่ายเงินปิดเร็ว ประหยัดเครื่อง; starter ที่เลือกเปิดเองได้เวลานานกว่า"
        },
        {
          "label": "starter เลือกเองได้",
          "description": "free ล็อก 30 นาที; starter มีช่องเลือก 30 / 45 / 60 นาทีในหน้าตั้งค่า server"
        },
        {
          "label": "แล้วแต่ผม: 30 นาทีทุกแพ็ก",
          "description": "ค่าเดียว 30 นาที เปลี่ยนใน config ทีหลังได้ไม่ต้องแก้โค้ด"
        }
      ]
    },
    {
      "question": "ข้อ 4 ขยายความ: ระบบจะถาม Palworld ทุก 5 นาทีว่ามีคนออนไลน์กี่คน ถ้าถามแล้วไม่ได้คำตอบ (server ค้าง, REST API ล่ม, ยังบูตไม่เสร็จ) ให้ทำยังไง? ถ้าข้าม: ไม่ปิด จด log",
      "header": "อ่านไม่ได้",
      "multiSelect": false,
      "options": [
        {
          "label": "ไม่ปิด จด log ไว้ (Recommended)",
          "description": "ไม่มีทางเตะคนที่เล่นอยู่จริง แลกกับ server ที่ค้างจริงจะเปิดค้างไว้จนคุณมาดู log"
        },
        {
          "label": "อ่านไม่ได้ติดกันนาน ค่อยปิด",
          "description": "อ่านไม่ได้ต่อเนื่องครบเวลาปิด (เช่น 30 นาที) จึงปิด + log; กันการสะดุดชั่วคราว แต่ server ค้างจริงก็ถูกปิด"
        },
        {
          "label": "ปิดเลย",
          "description": "ประหยัดเครื่องสุด แต่ถ้า API แค่สะดุด คนที่เล่นอยู่โดนเตะ และสั่ง save ก่อนปิดอาจไม่สำเร็จ"
        }
      ]
    }
  ]
}
```

## Start work right after?

No: I wait for the three card answers (the user is at the keyboard, and Q3 decides whether the UDP proxy is in scope tonight). Once they answer, I write the design doc with their answers quoted, then the plan, and start without further questions.
