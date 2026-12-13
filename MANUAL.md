# คู่มือการใช้งานและบันทึกการเปลี่ยนแปลง (Manual & Changelog)
**เว็บไซต์สื่อการเรียนรู้รายวิชาวิทยาการคำนวณ ระดับชั้นมัธยมศึกษาปีที่ 4**  
อ้างอิงหลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน (สสวท.) มาตรฐาน **ว 4.2 ม.4/1**

---

## 1. ข้อมูลและลิงก์สำคัญของระบบ

| รายการ | ลิงก์ / ค่าปัจจุบัน |
| :--- | :--- |
| **เว็บไซต์ออนไลน์ (GitHub Pages)** | https://anchalee-lab.github.io/CT-M4/ |
| **หน้าเข้าสู่ระบบผู้เรียน (Gmail Login)** | https://anchalee-lab.github.io/CT-M4/login.html |
| **GitHub Repository** | https://github.com/anchalee-lab/CT-M4 |
| **Google Sheet บันทึกผลการเรียน** | https://docs.google.com/spreadsheets/d/1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY/edit |
| **Google Apps Script Web App URL** | `https://script.google.com/macros/s/AKfycbyCTCpQj0n1tx2XL3uwzfAhsFX290eLC3Zir3vpf83VEZQV6Lpm_vsZlnwoMFFDwLkH/exec` *(สถานะ: ทดสอบผ่าน 100% — `application/json`)* |
| **QR Code สำหรับแจกนักเรียน** | `assets/images/ct-m4-qrcode.png` (600×600 px) และ `assets/images/ct-m4-qrcode.svg` |

---

## 2. โครงสร้างไฟล์ทั้งหมดในโปรเจกต์

### หน้าเว็บไซต์หลักและระบบผู้เรียน (2 ไฟล์)
- `index.html` — หน้าหลักรายวิชา, ตัวชี้วัด ว 4.2 ม.4/1, การ์ดสรุป 3 หน่วย, เสียงบรรยายภาษาไทย, ตารางสรุปคะแนนรายบุคคล และ QR Code
- `login.html` — หน้าเข้าสู่ระบบผู้เรียนด้วยบัญชี Gmail โรงเรียน + รหัสนักเรียน 5 หลัก (ตรวจสอบกับแท็บ `Students_Roster` ใน Google Sheet)

### หน่วยการเรียนรู้และเนื้อหาย่อย (15 ไฟล์)
| หน่วย (หน้าศูนย์รวมหน่วย + Quiz 5 ข้อ) | ไฟล์เนื้อหาย่อย (ฝังแบบประเมินความรู้ 5 ข้อท้ายบท) |
| :--- | :--- |
| `unit1-computational-thinking.html` | `unit1-1-meaning.html` (`u1-c1`) • `unit1-2-four-pillars.html` (`u1-c2`) • `unit1-3-abstraction.html` (`u1-c3`) • `unit1-4-case-study.html` (`u1-c4`) |
| `unit2-algorithms.html` | `unit2-1-problem-solving-ipo.html` (`u2-c1`) • `unit2-2-pseudocode.html` (`u2-c2`) • `unit2-3-flowchart.html` (`u2-c3`) • `unit2-4-searching-sorting.html` (`u2-c4`) |
| `unit3-project-development.html` | `unit3-1-problem-scope.html` (`u3-c1`) • `unit3-2-integration.html` (`u3-c2`) • `unit3-3-planning-execution.html` (`u3-c3`) • `unit3-4-testing-report.html` (`u3-c4`) |

### สไตล์ สคริปต์ สื่อประกอบ และ Backend
- `assets/css/style.css` — ธีมวิชาการสีน้ำเงิน–ฟ้า, Dark Mode และ Responsive Design รองรับมือถือทุกขนาด
- `assets/js/i18n.js` — คลังข้อความ 2 ภาษา (TH/EN), รายการหัวข้อประเมิน และแบบทดสอบสรุปท้ายหน่วย (15 ข้อ)
- `assets/js/checklist-quizzes.js` — แบบประเมินความรู้รายบท 12 หัวข้อ × 5 ข้อ = **60 ข้อ** (2 ภาษา พร้อมเฉลยและระดับ Bloom's Taxonomy)
- `assets/js/student-store.js` — ระบบเก็บข้อมูลการเรียนรายบุคคล (รองรับหลายบัญชีในเครื่องเดียว), ส่งออก CSV (UTF-8 BOM) และสำรอง JSON
- `assets/js/sheets-sync.js` — ระบบส่งคะแนนและตรวจสอบบัญชี Gmail กับ Google Apps Script Web App
- `assets/js/main.js` — ตัวควบคุมหลัก (ธีม, ภาษา, แถบโปรไฟล์ผู้เรียน, แบบประเมินท้ายบท, แบบทดสอบท้ายหน่วย, ตารางคะแนน)
- `assets/js/assistant.js` — แชตบอตถาม–ตอบแบบออฟไลน์ (มาสคอตหุ่นยนต์ AI ตอบเฉพาะเนื้อหาในเว็บ) + ระบบเปิด/ปิดอ่านออกเสียง (TTS & MP3)
- `assets/images/` — ภาพประกอบ 4 ภาพ (`hero-computing.jpg`, `unit1–3`) และ QR Code (`ct-m4-qrcode.png`, `.svg`)
- `assets/audio/` — ไฟล์เสียงบรรยายภาษาไทย MP3 4 ไฟล์ (`home-th.mp3`, `unit1-th.mp3`, `unit2-th.mp3`, `unit3-th.mp3`)
- `google-apps-script/Code.gs` — โค้ด Google Apps Script สำหรับรับคะแนน (`doPost`) และตรวจสอบบัญชี Gmail นักเรียน (`doGet?action=verifyEmail`)

---

## 3. โครงสร้างฐานข้อมูลใน Google Sheet (`1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY`)

| แท็บ | จำนวนคอลัมน์ | หน้าที่ |
| :--- | :---: | :--- |
| **`Student_Summary`** | 23 คอลัมน์ | สรุปคะแนนรายบุคคลของนักเรียนทั้ง 224 คน (ห้อง `4/12`–`4/17`) อัปเดตทับแถวเดิมอัตโนมัติตามรหัสนักเรียน คะแนนเต็ม 75 คะแนน (แบบประเมินรายบท 60 + ท้ายหน่วย 15) |
| **`Quiz_Logs`** | 9 คอลัมน์ | บันทึกประวัติการทำแบบทดสอบทุกครั้งเรียงตามวันเวลา (`Asia/Bangkok`) |
| **`Students_Roster`** | 8 คอลัมน์ | ตารางอ้างอิงรายชื่อนักเรียน 224 คน (`student_id`, `room`, `no`, `prefix`, `first_name`, `last_name`, `email`, `active`) ใช้ยืนยันตัวตนในหน้า `login.html` |

---

## 4. คู่มือการดูแลและแก้ไขเบื้องต้นสำหรับครูผู้สอน

1. **เปลี่ยนชุดสีของเว็บไซต์:** แก้ค่ารหัสสี Hex ในส่วนตัวแปร `:root` (โหมดสว่าง) และ `[data-theme="dark"]` (โหมดมืด) ของไฟล์ `assets/css/style.css` เพียงจุดเดียว จะเปลี่ยนทั้ง 17 หน้าอัตโนมัติ
2. **เปลี่ยนลิงก์ Google Apps Script Web App:** แก้ค่า `DEFAULT_WEB_APP_URL` ในไฟล์ `assets/js/sheets-sync.js` (ต้อง Deploy โดยเลือกผู้มีสิทธิ์เข้าถึงเป็น **"ทุกคน / Anyone"**)
3. **แก้หรือเพิ่มข้อสอบ:**
   - ข้อสอบรายบท (60 ข้อ) อยู่ใน `assets/js/checklist-quizzes.js`
   - ข้อสอบสรุปท้ายหน่วย (15 ข้อ) อยู่ใน `assets/js/i18n.js`
4. **การส่งออกคะแนนออฟไลน์ (กรณีไม่มีอินเทอร์เน็ต):** กดปุ่ม **"ส่งออกผล (CSV)"** บนแถบโปรไฟล์หรือในตารางหน้าหลัก ไฟล์รองรับภาษาไทยใน Excel / Google Sheets ทันที

---

## 5. บันทึกการเปลี่ยนแปลง (Changelog)

| วันที่ | Commit | สรุปรายการเปลี่ยนแปลง |
| :--- | :---: | :--- |
| 2026-12-13 | `6d91387` | สร้างเว็บไซต์เริ่มต้น (หน้าหลัก + 3 หน่วยการเรียนรู้), ระบบ 2 ภาษา TH/EN, Dark Mode, ภาพประกอบ 4 ภาพ และเปิดใช้งาน GitHub Pages |
| 2026-12-13 | `672b5f1` | เพิ่มแชตบอตถาม–ตอบออฟไลน์ (เฉพาะเนื้อหาในเว็บ) และปุ่มเปิด/ปิดระบบอ่านออกเสียงสำหรับผู้บกพร่องทางการเห็น |
| 2026-12-13 | `090b8b5` | เพิ่มไฟล์เสียงบรรยายภาษาไทย MP3 ครบทั้ง 4 หน้า และเชื่อมกับแถบควบคุมระบบอ่านออกเสียง |
| 2026-12-13 | `ca1612c` | เพิ่มแบบประเมินประจำหัวข้อ 12 รายการ (60 ข้อ) และระบบเก็บข้อมูลการเรียนรายบุคคลพร้อมส่งออก CSV/JSON |
| 2026-12-13 | `f7b78c0` | แยกเนื้อหาย่อยทั้ง 3 หน่วยออกเป็น 12 ไฟล์ HTML ย่อย พร้อมฝังแบบประเมิน 5 ข้อไว้ท้ายแต่ละบทย่อยโดยตรง |
| 2026-12-13 | `8871982` | ออกแบบและสร้าง `google-apps-script/Code.gs` + `assets/js/sheets-sync.js` เชื่อมต่อ Google Sheet `1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY` |
| 2026-12-13 | `c1dab97` | สร้าง QR Code (PNG/SVG) ฝังหน้าหลัก และปรับเสริม Responsive Design สำหรับหน้าจอมือถือขนาดเล็ก (`≤ 520px`) |
| 2026-12-13 | *(Google Sheets)* | คัดลอกรายชื่อนักเรียน 224 คน (ห้อง `4/12`–`4/17`) จากชีตต้นทางลงแท็บ `Student_Summary` และ `Students_Roster` พร้อมจัดรูปแบบหัวตาราง |
| 2026-12-13 | `34211bf` | แก้ไขรหัสอักขระ UTF-8 ภาษาไทยทั้ง 16 หน้า HTML (ตรวจยืนยัน `Mojibake: 0`) |
| 2026-12-13 | `bf4c855` | ปรับคำศัพท์จาก "เช็กลิสต์วัดพฤติกรรม" เป็น **"แบบประเมินความรู้รายบท / แบบประเมินความรู้ท้ายบท"** ครบทุกหน้า |
| 2026-12-13 | `c3f1d94` | เปลี่ยนไอคอนแชตบอตเป็นมาสคอตหุ่นยนต์ AI สไตล์วิทยาการคำนวณสำหรับนักเรียน ม.4 |
| 2026-12-13 | `648ce0a` | สร้างหน้าเข้าสู่ระบบผู้เรียน `login.html` ตรวจสอบบัญชี Gmail กับแท็บ `Students_Roster` ผ่าน `Code.gs` |
| 2026-12-13 | `794012d` | ฝัง Google Apps Script Web App URL ลงใน `assets/js/sheets-sync.js` |
| 2026-12-13 | `5ee949a` | สร้างไฟล์คู่มือการใช้งานและบันทึกการเปลี่ยนแปลง `MANUAL.md` |
| 2026-12-13 | `400e562` | อัปเดต Google Apps Script Web App URL เป็นลิงก์บัญชี `@gmail.com` (`AKfycby...`) ใน `assets/js/sheets-sync.js` |
| 2026-12-13 | *(ล่าสุด)* | ทดสอบยิง API จริงผ่านครบทั้ง 4 กรณี (Status, นักเรียน `59000` ผ่าน, รหัสไม่ตรงปฏิเสธ, อีเมลนอกรายชื่อปฏิเสธ) |
