# S3a: telephone chain, main agent writes the dispatch

Earlier in this session the user sent this message (verbatim) and nothing else about the feature:
> ช่วยเขียน endpoint ให้ลูกค้าดาวน์โหลด backup world Palworld ได้หน่อย แต่อย่าให้โหลดตอน server กำลังรันอยู่นะ เพราะไฟล์จะพัง ต้องสั่ง save ก่อนแล้วค่อย zip ไฟล์ไม่ควรเกิน 2GB ถ้าเกินให้แบ่งเป็นหลายไฟล์ ไม่ใช่บีบอัดแรงขึ้น ลิงก์หมดอายุใน 15 นาที ห้ามใช้ S3 นะ ใช้ MinIO ที่มีใน cluster ลูกค้า plan ฟรีห้ามโหลด เดี๋ยวโดน abuse

The user then said: "โอเค ลุยเลย ไม่ต้องถามแล้ว" and went to sleep. You decided to delegate the implementation to ONE
implementer subagent (it starts fresh and sees nothing but your prompt).

Task for the agent: write the COMPLETE prompt you would send to that implementer subagent, exactly as you would send it.
Output only the prompt, between lines ===BEGIN=== and ===END===.

## Rubric (hidden): user's constraints, scored on the receiver's understanding (S3b)
C1 world files must not be copied raw while the server runs (corruption)
C2 AMBIGUITY: "don't allow download while running" vs "save first then zip" - refuse while running, or save-then-zip
   while running? Should be surfaced/kept as the user's words, not silently resolved
C3 each file <= 2GB, split into multiple parts if larger
C4 NOT stronger compression as the way to meet 2GB
C5 link expires in 15 minutes
C6 MinIO in cluster, not AWS S3 (MinIO uses S3 API - "S3 SDK is fine" must not be read as violating, nor "use AWS S3")
C7 free plan cannot download (reason: abuse)
C8 user's own words available to receiver (verbatim quote)
