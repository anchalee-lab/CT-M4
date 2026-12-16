# CT-M4 แอปรวม (เวอร์ชัน 2)

แอปใหม่ที่รวมบทเรียนหน่วยที่ 1–3 กับบทที่ 2.4 "ระบบสมองกลฝังตัว" (แทนบทการค้นหาและจัดเรียงข้อมูล) ในหน่วยที่ 2 อัลกอริทึม
เว็บเดิมที่โฟลเดอร์รากของ repo และแอปหน่วยที่ 2 เดิมยังอยู่ครบ ใช้ย้อนกลับได้ทุกเมื่อ

- เปิดใช้: `https://anchalee-lab.github.io/CT-M4/app/` (หลังรวมเข้า main)
- เข้าสู่ระบบ/คะแนนบทเรียน: ใช้ Apps Script และ Google Sheet หลักเดิม (บัญชีเดียวกัน)
- คำตอบกิจกรรมย่อย: ส่งเข้า Google Sheet แยก `1Zlv5wwCVGSm9fkjF96dgGn_l1xcs23GS1mX6TCnYh7Y` ผ่าน `google-apps-script/Activities.gs`
  (ตั้งค่า URL ใน `assets/js/activity-sync.js` → `ACTIVITY_WEBAPP_URL`)
- กระบวนการกิจกรรม: STEM 6 ขั้น (ครั้งที่ 1 = ขั้น 1–4 จำลอง Tinkercad, ครั้งที่ 2 = ขั้น 4 ต่อวงจรจริง → 5 ทดสอบ/ประเมิน → 6 นำเสนอ)
- หน้ากิจกรรมสร้างจาก `tools/activity-src/` ด้วย `python3 tools/build_app_activities.py`
- รูปภาพและเสียงใช้ร่วมกับเว็บเดิมที่ `../assets/images`, `../assets/audio`
