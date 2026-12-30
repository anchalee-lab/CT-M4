/**
 * ============================================================================
 * Computing Science M.4 (วิทยาการคำนวณ ม.4) — Google Sheets Backend
 * Target Spreadsheet ID: 1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY
 *
 * โครงสร้างชีต (4 แท็บ):
 *  1. Student_Summary — สรุปคะแนนรายบุคคล (1 แถวต่อ 1 รหัสนักเรียน อัปเดตทับอัตโนมัติ)
 *  2. Quiz_Logs       — ประวัติการทำแบบทดสอบทุกครั้ง
 *  3. Students_Roster — รายชื่อนักเรียน ม.4 (ใช้ยืนยันตัวตน + ดึงรายชื่อลงวงล้อสุ่ม)
 *  4. Teachers        — รายชื่อครูผู้สอนและผู้ดูแลระบบ (Admin)
 *
 * รองรับ GET actions:
 *  - ?action=verifyEmail&email=...&studentId=...
 *  - ?action=verifyTeacher&email=...&pin=...
 *  - ?action=googleLogin&credential=<Google ID token>  (แอปรวม v2)
 *  - ?action=getRooms
 *  - ?action=getRoster&room=4/12
 *  - ?action=roomStats  ความคืบหน้าเฉลี่ยรายห้อง (ไม่ระบุชื่อ)
 *  - ?action=certificate&email=...  เกียรติบัตรผู้นำเสนอโครงงาน (แท็บ Certificates + Certificate_Settings)
 *  - ?action=verifyCert&no=CTM4-P-0001  ตรวจสอบเลขที่เกียรติบัตร
 *  - ?action=showcase  แกลเลอรีผลงานที่ครูเลือก (แท็บ Showcase)
 *  - ?action=visit&count=1&user=<อีเมล>  นับผู้เข้าใช้เว็บ (แท็บ Visit_Stats + Visitors สร้างให้อัตโนมัติ)
 *  - ?action=teacherReport&idToken=...  รายงานสำหรับครู: รายชื่อ+คะแนนรายหัวข้อ+การเข้าใช้+ประวัติทำแบบประเมิน (ต้องเป็นครู/admin)
 *  - ?action=adminStats&idToken=...     สถิติผู้ดูแลระบบ: การเข้าใช้งานรายวัน ปริมาณข้อมูลแต่ละแท็บ (ต้องเป็น admin)
 *
 * รองรับ POST actions:
 *  - (default / syncProgress) บันทึกคะแนนนักเรียน
 *  - action="addTeacher" (Admin only) เพิ่มครูผู้สอนลงแท็บ Teachers
 *  - action="simLog" บันทึกผลห้องทดลอง Arduino จำลอง ลงแท็บ Sim_Lab_Logs (สร้างอัตโนมัติ)
 *  - action="satisSave" (นักเรียน/ครู แนบ idToken) ส่งแบบประเมินความพึงพอใจ 1 ครั้งต่อคน ไม่บันทึกชื่อคู่กับคำตอบ
 *  - action="satisGate" (Admin only แนบ idToken) เปิด/ปิดแบบประเมินความพึงพอใจรายห้องและฉบับครู
 *    GET ?action=satisStatus&idToken=... สถานะของผู้ลงชื่อเข้าใช้ / ?action=satisReport&idToken=... คำตอบแบบไม่ระบุชื่อ (Admin only)
 *  - action="gameLog" บันทึกผลเกมการเรียนรู้ เช่น นักสืบแยกปัญหา ลงแท็บ Game_Logs (สร้างอัตโนมัติ)
 *  - action="addStudent" (Admin only) เพิ่มนักเรียนลง Students_Roster + Student_Summary
 *  - action="importRoster" (Admin only) นำเข้ารายชื่อนักเรียนหลายห้องจากไฟล์ (dryRun=ตรวจก่อน) เพิ่มใหม่/แก้ไขตามรหัสนักเรียน
 *  - action="saveTeacher" (Admin only) เพิ่ม/แก้ไขบัญชีครู (ชื่อ, สิทธิ์, ห้องที่สอน, สถานะ) ตามอีเมล
 *  - action="midtermSave" (ครู/Admin แนบ idToken) บันทึกคะแนนกลางภาค ลงแท็บ Midterm_Scores (สร้างอัตโนมัติ)
 *      kind="raw" คะแนนข้อสอบเต็ม 32 จากไฟล์ (ระบบหาร 2 = 16) / kind="extra" คะแนนเพิ่มเต็ม 4 ที่ครูกรอกรายคน
 *      round=1 → Midterm_Scores, round=2 → Midterm_Scores_2 (กลางภาคครั้งที่ 2 โครงสร้างเดียวกัน; midtermGate ก็ใช้ round)
 *  - action="midtermGate" (ครู/Admin แนบ idToken) เปิด/ปิดให้นักเรียนเห็นคะแนนกลางภาครายห้อง (ค่าเริ่มต้น = ปิด)
 *  - action="attendanceSave" / "attendanceDelete" (ครู/Admin แนบ idToken) เช็คชื่อเข้าเรียนรายวันของห้อง
 *      บันทึกลง "ไฟล์ Google Sheet แยก" ชื่อ ATTENDANCE_FILE_NAME ซึ่งสร้างอัตโนมัติในบัญชีเจ้าของสคริปต์เมื่อเช็คชื่อครั้งแรก
 *  - action="attendanceImport" (ครู/Admin แนบ idToken) นำเข้าผลเช็คชื่อจากระบบเดิม (แท็บ Attendance ของชีตที่วางลิงก์) dryRun=ตรวจก่อน ไม่ทับวันที่เช็คแล้ว
 *  GET ?action=attendance&idToken=...&room=4/12 ผลเช็คชื่อของห้อง + วันที่เช็คแล้วของทุกห้องที่ครูสอน
 *  GET ?action=midtermScore&idToken=... คะแนนกลางภาคของนักเรียนเจ้าของบัญชี Google เท่านั้น (ไม่รับอีเมลจากผู้เรียก) เฉพาะห้องที่ครูเปิด
 *  GET ?action=myProgress&idToken=... รายงานความก้าวหน้าของนักเรียนเจ้าของบัญชี Google เท่านั้น (คะแนน ก่อน–หลังเรียน เวลาเรียน เกม กลางภาคที่ครูเปิดแล้ว)
 *  - action="pathGrant" (ครู/Admin แนบ idToken) อนุญาต/ยกเลิกให้ทำกิจกรรมข้ามลำดับ รายคนหรือรายห้อง ลงแท็บ Lesson_Grants (สร้างอัตโนมัติ)
 *  GET ?action=lessonPath&email=... กิจกรรมที่เสร็จ/เคยทำ/ครูอนุญาต ของนักเรียน 1 คน (เฉพาะรหัสกิจกรรม ไม่มีคะแนนและชื่อ)
 *  GET ?action=rosterExport&idToken=... (Admin only) รายชื่อนักเรียน+ครูทั้งหมด สำหรับดาวน์โหลดแม่แบบ
 * ============================================================================
 */

const SPREADSHEET_ID = "1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY";
const SUMMARY_SHEET_NAME = "Student_Summary";
const LOG_SHEET_NAME = "Quiz_Logs";
const ROSTER_SHEET_NAME = "Students_Roster";
const TEACHERS_SHEET_NAME = "Teachers";
const VISIT_STATS_SHEET_NAME = "Visit_Stats"; // วันที่ | จำนวนครั้งที่เข้าเว็บ | จำนวนคนที่เข้าสู่ระบบในวันนั้น
const PREPOST_SHEET_NAME = "PrePost_Tests";  // แบบทดสอบก่อนเรียน/หลังเรียน รายข้อ (ทุกครั้งที่ส่ง)
const HOT_SHEET_NAME = "HOT_Tests";         // แบบวัดสมรรถนะการคิดขั้นสูง (สถานการณ์ ชุด ก/ข) คำตอบ + ระดับที่ครูให้
const TRY_LOG_SHEET_NAME = "Try_Logs";       // ร่องรอย "ลองคิด" หน่วยที่ 1 (ทุกครั้งที่กดตรวจ)
const SIM_LOG_SHEET_NAME = "Sim_Lab_Logs";   // ผลห้องทดลอง Arduino จำลอง (ทุกครั้งที่ลอง)
const GAME_LOG_SHEET_NAME = "Game_Logs";     // ผลเกมการเรียนรู้ (ทุกรอบที่เล่นจบ)
const MIDTERM_SHEET_NAME = "Midterm_Scores"; // คะแนนกลางภาค 1 แถวต่อนักเรียน 1 คน (32 ÷ 2 + 4 = 20)
const SATIS_STUDENT_SHEET_NAME = "Satisfaction_Student"; // แบบประเมินความพึงพอใจของนักเรียน (ไม่มีชื่อผู้ตอบ)
const SATIS_TEACHER_SHEET_NAME = "Satisfaction_Teacher"; // แบบประเมินความพึงพอใจของครู (ไม่มีชื่อผู้ตอบ)
const SATIS_DONE_SHEET_NAME = "Satisfaction_Done";       // รายการผู้ที่ส่งแล้ว (กันส่งซ้ำ) แยกจากคำตอบ
const MIDTERM2_SHEET_NAME = "Midterm_Scores_2"; // กลางภาคครั้งที่ 2
const PATH_SHEET_NAME = "Lesson_Grants"; // ครูอนุญาตให้ทำกิจกรรมข้ามลำดับ รายคน/รายห้อง (แถวล่าสุดของแต่ละคู่ = สถานะปัจจุบัน)
const VISITORS_SHEET_NAME = "Visitors";
const CERT_SHEET_NAME = "Certificates";
const CERT_HEADERS = ["อีเมลนักเรียน", "ชื่อโครงงาน", "วันที่นำเสนอ", "สมาชิกกลุ่ม (ถ้ามี)", "หมายเหตุ"];
const CERT_SETTINGS_SHEET_NAME = "Certificate_Settings";
const CERT_SETTINGS_DEFAULT = [
  ["ชื่อโรงเรียน", "โรงเรียนหาดใหญ่วิทยาลัย"],
  ["ชื่อกิจกรรม", "เปิดโลกเทคโนโลยี"],
  ["ปีการศึกษา", "2569"],
  ["ชื่อผู้ลงนาม", ""],
  ["ตำแหน่งผู้ลงนาม", ""]
];
const SHOWCASE_SHEET_NAME = "Showcase";
const SHOWCASE_HEADERS = ["แสดง (TRUE/FALSE)", "ชื่อผลงาน", "ผู้จัดทำ", "ห้อง", "กิจกรรม/หน่วย", "ลิงก์คลิป Google Drive", "คำอธิบายสั้น"];       // อีเมล | เข้าครั้งแรก | เข้าล่าสุด | จำนวนครั้ง
const GEMINI_MODEL = "gemini-3.5-flash-lite";
const ALLOWED_TUTOR_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
  "gemini-3.1-flash-lite"
];

const TUTOR_SYSTEM_PROMPT =
  "คุณคือ 'AI Tutor' ครูผู้ช่วยอัจฉริยะประจำรายวิชาวิทยาการคำนวณ ระดับชั้นมัธยมศึกษาปีที่ 4 (มาตรฐาน ว 4.2 ม.4/1 สสวท.) " +
  "คุณสามารถตอบคำถามได้ทั้งเนื้อหาในรายวิชานี้ (แนวคิดเชิงคำนวณ, อัลกอริทึม, ผังงาน, รหัสลำลอง, ระบบสมองกลฝังตัว, การพัฒนาโครงงาน) " +
  "และตอบคำถามความรู้ทั่วไปได้ทุกเรื่องอย่างถูกต้อง กระชับ เข้าใจง่าย และเป็นมิตรกับนักเรียน ม.4 " +
  "กฎเหล็กด้านจริยธรรมและกฎหมาย: ห้ามตอบหรือสนับสนุนเนื้อหาที่ผิดกฎหมาย ผิดจริยธรรม ความรุนแรง การทำร้ายตนเอง การแฮ็ก/เจาะระบบ การกลั่นแกล้ง เนื้อหาลามกอนาจาร หรือการทุจริตข้อสอบ " +
  "หากพบคำถามที่ไม่เหมาะสม ให้ปฏิเสธอย่างสุภาพและแนะนำแนวทางที่สร้างสรรค์แทน ตอบเป็นภาษาไทยเป็นหลัก (หรือภาษาอังกฤษหากผู้เรียนถามเป็นภาษาอังกฤษ)";

const SUMMARY_HEADERS = [
  "รหัสนักเรียน", "ชื่อ-สกุล", "ห้องเรียน",
  "เช็กลิสต์ผ่าน (/12)", "Quiz ท้ายหน่วยผ่าน (/3)", "คะแนนรวม (/75)", "ความคืบหน้า (%)",
  "U1.1 ความหมาย", "U1.2 4 องค์ประกอบ", "U1.3 นามธรรม", "U1.4 กรณีศึกษา",
  "U2.1 IPO", "U2.2 Pseudocode", "U2.3 Flowchart", "U2.4 Search & Sort",
  "U3.1 ปัญหา/ขอบเขต", "U3.2 บูรณาการ", "U3.3 วางแผน/พัฒนา", "U3.4 ทดสอบ/รายงาน",
  "Quiz หน่วย 1", "Quiz หน่วย 2", "Quiz หน่วย 3", "อัปเดตล่าสุด"
];

// แอปรวม v2 (app/): หน่วยที่ 1 แยกเป็น 1.3–1.7 จึงมีหัวข้อเพิ่ม 3 หัวข้อ
// ต่อท้ายคอลัมน์เดิม (คอลัมน์ X, Y, Z) เพื่อไม่ให้คอลัมน์เดิมของเว็บเดิมเลื่อน
// หมายเหตุการอ่านคอลัมน์เดิมในแอปใหม่: "U1.3 นามธรรม" = บท 1.4 นามธรรม, "U1.4 กรณีศึกษา" = บท 1.7 กรณีศึกษา
const EXTRA_ITEM_IDS = ["u1-c5", "u1-c6", "u1-c7"];
const EXTRA_HEADERS = ["U1.3 แยกส่วน (แอปใหม่)", "U1.5 หารูปแบบ (แอปใหม่)", "U1.6 อัลกอริทึม (แอปใหม่)"];

function ensureExtraHeaders_(sheet) {
  const startCol = SUMMARY_HEADERS.length + 1;
  const range = sheet.getRange(1, startCol, 1, EXTRA_HEADERS.length);
  const cur = range.getValues()[0];
  if (cur.join("") !== EXTRA_HEADERS.join("")) {
    range.setValues([EXTRA_HEADERS]);
    range.setBackground("#7c3aed").setFontColor("#ffffff").setFontWeight("bold").setHorizontalAlignment("center");
  }
}

const LOG_HEADERS = [
  "วันเวลา", "รหัสนักเรียน", "ชื่อ-สกุล", "ห้องเรียน",
  "ประเภท", "รหัสหัวข้อ", "คะแนนที่ได้", "คะแนนเต็ม", "ผลการประเมิน"
];

const TEACHERS_HEADERS = ["teacher_id", "name", "email", "role", "pin", "active"];

/* ===========================================================================
 * เข้าสู่ระบบด้วย Google (ครูและนักเรียนใช้ระบบเดียวกัน)
 * ใส่ OAuth Client ID ที่ GOOGLE_CLIENT_ID_DEFAULT ด้านล่าง
 * (หรือใน Script Properties ชื่อ GOOGLE_CLIENT_ID ซึ่งจะใช้ก่อน)
 * =========================================================================== */
const GOOGLE_CLIENT_ID_DEFAULT = "170790815313-4gmmlfmptpijvqeras3ebdgps4oo30na.apps.googleusercontent.com";

function getGoogleClientId_() {
  const p = PropertiesService.getScriptProperties().getProperty("GOOGLE_CLIENT_ID");
  return String(p || GOOGLE_CLIENT_ID_DEFAULT || "").trim();
}

/** ตรวจ ID token กับ Google แล้วคืนอีเมลที่ยืนยันแล้ว หรือ null */
function verifyGoogleIdToken_(idToken) {
  const cid = getGoogleClientId_();
  if (!cid || !idToken) return null;
  const resp = UrlFetchApp.fetch(
    "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken),
    { muteHttpExceptions: true }
  );
  if (resp.getResponseCode() !== 200) return null;
  const t = JSON.parse(resp.getContentText() || "{}");
  if (t.aud !== cid) return null;
  if (t.iss !== "accounts.google.com" && t.iss !== "https://accounts.google.com") return null;
  if (String(t.email_verified) !== "true") return null;
  if (Number(t.exp || 0) * 1000 < Date.now()) return null;
  return { email: String(t.email || "").trim().toLowerCase(), name: String(t.name || "") };
}

function findStudentByEmail_(ss, email) {
  const clean = String(email || "").trim().toLowerCase();
  const sheet = ss.getSheetByName(ROSTER_SHEET_NAME);
  if (!clean || !sheet) return null;
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const rowEmail = String(row[6] || "").trim().toLowerCase();
    const rowActive = String(row[7] || "TRUE").trim().toUpperCase();
    if (rowEmail && rowEmail === clean && rowActive !== "FALSE") {
      const prefix = String(row[3] || "").trim();
      const first = String(row[4] || "").trim();
      const last = String(row[5] || "").trim();
      return {
        id: String(row[0] || "").trim(),
        name: (prefix + first + (last ? " " + last : "")).trim(),
        room: String(row[1] || "-").trim(),
        no: String(row[2] || "").trim(),
        email: rowEmail
      };
    }
  }
  return null;
}

/** สิทธิ์ admin สำหรับคำสั่งเพิ่มครู/นักเรียน: ถ้าตั้ง Client ID แล้ว ต้องแนบ ID token ที่ยังไม่หมดอายุ */
function adminFromPayload_(ss, payload) {
  if (getGoogleClientId_()) {
    const g = verifyGoogleIdToken_(payload.adminToken);
    if (!g) return null;
    return verifyTeacherCredentials_(ss, g.email, "");
  }
  return verifyTeacherCredentials_(ss, payload.adminEmail, payload.adminPin);
}

function setupSheets() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ensureExtraHeaders_(ensureSheetWithHeaders_(ss, SUMMARY_SHEET_NAME, SUMMARY_HEADERS));
  ensureSheetWithHeaders_(ss, LOG_SHEET_NAME, LOG_HEADERS);
  ensureSheetWithHeaders_(ss, TEACHERS_SHEET_NAME, TEACHERS_HEADERS);
}

function ensureSheetWithHeaders_(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) sheet = ss.insertSheet(sheetName);
  const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  if (firstRow.every((cell) => cell === "")) {
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setValues([headers]);
    headerRange
      .setBackground("#1d4ed8")
      .setFontColor("#ffffff")
      .setFontWeight("bold")
      .setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, headers.length);
  }
  return sheet;
}

function formatThaiTimestamp_() {
  return Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd HH:mm:ss");
}

function formatItemCell_(rec) {
  if (!rec) return "-";
  return rec.score + "/" + rec.total + (rec.passed ? " (ผ่าน)" : "");
}

/** ห้องที่ครูสอน (แท็บ Teachers คอลัมน์ G "rooms" เช่น 4/12,4/13) ว่าง = ทุกห้อง — ครูสั่ง 2026-12-18 */
function roomKey_(r) { return String(r == null ? "" : r).replace(/^'/, "").replace(/[^0-9/]/g, ""); }
function teacherRooms_(v) {
  return String(v == null ? "" : v).split(/[,;\s]+/).map(roomKey_).filter(function (x) { return /\d+\/\d+/.test(x); });
}
function teacherSeesRoom_(who, room) {
  if (!who || who.role === "admin" || !who.rooms || !who.rooms.length) return true;
  return who.rooms.indexOf(roomKey_(room)) >= 0;
}

function verifyTeacherCredentials_(ss, email, pin) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  // ครูสั่ง 2026-12-16: ครู/admin ตรวจด้วยอีเมลในแท็บ Teachers อย่างเดียว ไม่ใช้ PIN
  if (!cleanEmail) return null;

  const sheet = ss.getSheetByName(TEACHERS_SHEET_NAME);
  if (!sheet) return null;

  const values = sheet.getDataRange().getValues();
  // teacher_id(0), name(1), email(2), role(3), pin(4), active(5)
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const rEmail = String(row[2] || "").trim().toLowerCase();
    const rActive = String(row[5] || "TRUE").trim().toUpperCase();
    if (rEmail === cleanEmail && rActive !== "FALSE") {
      return {
        id: String(row[0] || "").trim(),
        name: String(row[1] || "").trim(),
        email: rEmail,
        role: String(row[3] || "teacher").trim().toLowerCase(),
        rooms: teacherRooms_(row[6])
      };
    }
  }
  return null;
}

/**
 * รับคำขอแบบ POST (บันทึกคะแนนนักเรียน / Admin เพิ่มครู / Admin เพิ่มนักเรียน)
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const payload = JSON.parse(raw);

    // 0) AI Tutor Chat via Gemini API (stores GEMINI_API_KEY safely in Script Properties)
    if (payload.action === "tutorChat") {
      const apiKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
      if (!apiKey) {
        return jsonResponse_({ ok: false, error: "missing_gemini_key" });
      }
      const history = Array.isArray(payload.history) ? payload.history.slice(-10) : [];
      const userMsg = String(payload.message || "").trim();
      if (!userMsg) return jsonResponse_({ ok: false, error: "empty_message" });

      const contents = history.map((m) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.text || "") }]
      }));
      contents.push({ role: "user", parts: [{ text: userMsg }] });

      const requestedModel = String(payload.model || "").trim();
      const activeModel = ALLOWED_TUTOR_MODELS.indexOf(requestedModel) !== -1 ? requestedModel : GEMINI_MODEL;

      const endpoint =
        "https://generativelanguage.googleapis.com/v1beta/models/" +
        activeModel +
        ":generateContent?key=" +
        encodeURIComponent(apiKey);

      const resp = UrlFetchApp.fetch(endpoint, {
        method: "post",
        contentType: "application/json",
        muteHttpExceptions: true,
        payload: JSON.stringify({
          systemInstruction: { parts: [{ text: TUTOR_SYSTEM_PROMPT }] },
          contents: contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
        })
      });

      const code = resp.getResponseCode();
      const data = JSON.parse(resp.getContentText() || "{}");
      if (code !== 200) {
        return jsonResponse_({ ok: false, error: (data.error && data.error.message) || ("HTTP " + code) });
      }
      const reply =
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts[0]
          ? data.candidates[0].content.parts[0].text
          : "";
      return jsonResponse_({ ok: true, reply: reply, model: activeModel });
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

    // 0.5) บันทึกผลห้องทดลอง Arduino จำลอง (หลักฐานการเรียนรู้)
    if (payload.action === "simLog") {
      return jsonResponse_(appendSimLog_(ss, payload));
    }
    // 0.6) ร่องรอย "ลองคิด" หน่วยที่ 1 (คำตอบ + ผลตรวจอัตโนมัติ ทุกครั้งที่กดตรวจ)
    if (payload.action === "tryLog") {
      return jsonResponse_(appendTryLog_(ss, payload));
    }
    // 0.7) แบบทดสอบก่อนเรียน/หลังเรียน (คะแนน + ผลรายข้อ เพื่อเปรียบเทียบก่อน–หลัง)
    if (payload.action === "prePostLog") {
      return jsonResponse_(appendPrePost_(ss, payload));
    }
    // 0.8) แบบวัดสมรรถนะการคิดขั้นสูง (คำตอบปลายเปิด 4 ข้อ ส่งได้ครั้งเดียวต่อหน่วย/ประเภท)
    if (payload.action === "hotLog") {
      return jsonResponse_(appendHot_(ss, payload));
    }

    // 0.85) แบบประเมินความพึงพอใจ
    if (payload.action === "satisSave" || payload.action === "satisGate") {
      const g = verifyGoogleIdToken_(payload.idToken);
      if (!g) return jsonResponse_({ ok: false, error: "login_required" });
      const who = verifyTeacherCredentials_(ss, g.email, "");
      if (payload.action === "satisSave") return jsonResponse_(satisSave_(ss, g.email, who, payload));
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      return jsonResponse_(satisGateSet_(who, payload));
    }

    // 0.9) ผลเกมการเรียนรู้ (ทุกรอบที่เล่นจบ)
    if (payload.action === "gameLog") {
      return jsonResponse_(appendGameLog_(ss, payload));
    }

    // 0.92) บันทึกการสอบปรับคะแนน (เข้าสอบ / ออกจากหน้าสอบ / สอบเสร็จ)
    if (payload.action === "examLog") {
      return jsonResponse_(examLog_(ss, payload));
    }

    // 0.95) คะแนนกลางภาค (ครูอัปโหลดคะแนนข้อสอบ / กรอกคะแนนเพิ่ม)
    if (payload.action === "midtermSave") {
      const g = verifyGoogleIdToken_(payload.idToken);
      const who = g ? verifyTeacherCredentials_(ss, g.email, "") : null;
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      return jsonResponse_(midtermSave_(ss, who, payload));
    }

    if (payload.action === "midtermGate") {
      const g = verifyGoogleIdToken_(payload.idToken);
      const who = g ? verifyTeacherCredentials_(ss, g.email, "") : null;
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      return jsonResponse_(midtermGateSet_(who, payload));
    }

    // 0.955) ลำดับการเรียน: ครูอนุญาตเป็นกรณี
    if (payload.action === "pathGrant") {
      const g = verifyGoogleIdToken_(payload.idToken);
      const who = g ? verifyTeacherCredentials_(ss, g.email, "") : null;
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      return jsonResponse_(pathGrantSet_(ss, who, payload));
    }

    // 0.96) เช็คชื่อเข้าเรียนรายวัน (เก็บในไฟล์ Google Sheet แยก)
    if (payload.action === "attendanceSave" || payload.action === "attendanceDelete" || payload.action === "attendanceImport") {
      const g = verifyGoogleIdToken_(payload.idToken);
      const who = g ? verifyTeacherCredentials_(ss, g.email, "") : null;
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      if (payload.action === "attendanceImport") return jsonResponse_(attendanceImport_(ss, who, payload));
      return jsonResponse_(payload.action === "attendanceSave" ? attendanceSave_(ss, who, payload) : attendanceDelete_(ss, who, payload));
    }

    // 1) Admin Action: Add Teacher
    if (payload.action === "addTeacher") {
      const admin = adminFromPayload_(ss, payload);
      if (!admin || admin.role !== "admin") {
        return jsonResponse_({ ok: false, error: "unauthorized_admin" });
      }
      const t = payload.teacher || {};
      const tid = String(t.id || ("T" + Date.now().toString().slice(-4))).trim();
      const tname = String(t.name || "").trim();
      const temail = String(t.email || "").trim().toLowerCase();
      const trole = String(t.role || "teacher").trim().toLowerCase() === "admin" ? "admin" : "teacher";
      const tpin = String(t.pin || "1234").trim();
      if (!tname || !temail) return jsonResponse_({ ok: false, error: "missing_fields" });

      const tSheet = ensureSheetWithHeaders_(ss, TEACHERS_SHEET_NAME, TEACHERS_HEADERS);
      tSheet.appendRow([tid, tname, temail, trole, tpin, "TRUE"]);
      return jsonResponse_({ ok: true, teacher: { id: tid, name: tname, email: temail, role: trole } });
    }

    // 2) Admin Action: Add Student (to both Students_Roster and Student_Summary)
    if (payload.action === "addStudent") {
      const admin = adminFromPayload_(ss, payload);
      if (!admin || admin.role !== "admin") {
        return jsonResponse_({ ok: false, error: "unauthorized_admin" });
      }
      const s = payload.student || {};
      const sid = String(s.id || "").trim();
      const room = String(s.room || "-").trim();
      const no = String(s.no || "").trim();
      const prefix = String(s.prefix || "").trim();
      const first = String(s.first_name || "").trim();
      const last = String(s.last_name || "").trim();
      const email = String(s.email || "").trim().toLowerCase();
      if (!sid || !first || !email) return jsonResponse_({ ok: false, error: "missing_fields" });

      const fullName = (prefix + first + (last ? " " + last : "")).trim();
      const rosterSheet = ss.getSheetByName(ROSTER_SHEET_NAME);
      if (rosterSheet) {
        rosterSheet.appendRow([sid, room, no, prefix, first, last, email, "TRUE"]);
      }

      const summarySheet = ensureSheetWithHeaders_(ss, SUMMARY_SHEET_NAME, SUMMARY_HEADERS);
      summarySheet.appendRow(newSummaryRow_(sid, fullName, room));
      ensureExtraHeaders_(summarySheet);
      return jsonResponse_({ ok: true, student: { id: sid, name: fullName, room: room, email: email } });
    }

    // 2.5) Admin: นำเข้ารายชื่อนักเรียนจากไฟล์ / บันทึกบัญชีครู (แผงผู้ดูแลระบบ) — ครูสั่ง 2026-12-19
    if (payload.action === "importRoster" || payload.action === "saveTeacher") {
      const admin = adminFromPayload_(ss, payload);
      if (!admin || admin.role !== "admin") return jsonResponse_({ ok: false, error: "unauthorized_admin" });
      return jsonResponse_(payload.action === "importRoster" ? importRoster_(ss, payload, admin) : saveTeacher_(ss, payload));
    }

    // 3) Default: Sync Student Learning Progress
    if (!payload || !payload.student || !payload.student.id) {
      return jsonResponse_({ ok: false, error: "Missing student data" });
    }

    const summarySheet = ensureSheetWithHeaders_(ss, SUMMARY_SHEET_NAME, SUMMARY_HEADERS);
    const logSheet = ensureSheetWithHeaders_(ss, LOG_SHEET_NAME, LOG_HEADERS);

    const st = payload.student;
    const sum = payload.summary || {};
    const checklist = st.checklist || {};
    const unitQuiz = st.unitQuiz || {};
    const timestamp = formatThaiTimestamp_();

    const itemIds = [
      "u1-c1", "u1-c2", "u1-c3", "u1-c4",
      "u2-c1", "u2-c2", "u2-c3", "u2-c4",
      "u3-c1", "u3-c2", "u3-c3", "u3-c4"
    ];

    const summaryRow = [
      String(st.id),
      String(st.name || ""),
      String(st.room || "-"),
      (sum.passedChecks || 0) + "/" + (sum.totalChecks || 12),
      (sum.passedQuizzes || 0) + "/" + (sum.totalQuizzes || 3),
      (sum.totalScore || 0) + "/" + (sum.maxScore || 75),
      (sum.pct || 0) + "%",
      ...itemIds.map((id) => formatItemCell_(checklist[id])),
      formatItemCell_(unitQuiz.unit1),
      formatItemCell_(unitQuiz.unit2),
      formatItemCell_(unitQuiz.unit3),
      timestamp,
      ...EXTRA_ITEM_IDS.map((id) => formatItemCell_(checklist[id]))
    ];
    ensureExtraHeaders_(summarySheet);

    const lastRow = summarySheet.getLastRow();
    let targetRow = -1;
    if (lastRow >= 2) {
      const ids = summarySheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < ids.length; i++) {
        if (String(ids[i][0]).trim() === String(st.id).trim()) {
          targetRow = i + 2;
          break;
        }
      }
    }

    if (targetRow === -1) {
      summarySheet.appendRow(summaryRow);
    } else {
      summarySheet.getRange(targetRow, 1, 1, summaryRow.length).setValues([summaryRow]);
    }

    if (payload.event && payload.event.targetId) {
      const ev = payload.event;
      logSheet.appendRow([
        timestamp,
        String(st.id),
        String(st.name || ""),
        String(st.room || "-"),
        String(ev.type || "Quiz"),
        String(ev.targetId),
        Number(ev.score || 0),
        Number(ev.total || 5),
        ev.passed ? "ผ่านเกณฑ์" : "ยังไม่ผ่าน"
      ]);
    }

    return jsonResponse_({ ok: true, updatedAt: timestamp });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * รับคำขอแบบ GET (ตรวจสอบอีเมลนักเรียน / ตรวจสอบครู-Admin / ดึงห้องเรียน / ดึงรายชื่อนักเรียนในห้อง)
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

    // 01) ความคืบหน้าเฉลี่ยรายห้อง
    if (params.action === "roomStats") {
      return jsonResponse_(roomStats_(ss));
    }
    // 02) เกียรติบัตร / ตรวจสอบเกียรติบัตร
    if (params.action === "certificate") {
      return jsonResponse_(certificatesFor_(ss, params.email));
    }
    if (params.action === "verifyCert") {
      return jsonResponse_(verifyCertificate_(ss, params.no));
    }
    // 02.4) แบบประเมินความพึงพอใจ: สถานะของตนเอง / ผลรวมสำหรับครู
    if (params.action === "satisStatus" || params.action === "satisReport") {
      const g = verifyGoogleIdToken_(params.idToken);
      if (!g) return jsonResponse_({ ok: false, error: "login_required" });
      const who = verifyTeacherCredentials_(ss, g.email, "");
      if (params.action === "satisStatus") return jsonResponse_(satisStatus_(ss, g.email, who));
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      return jsonResponse_(satisReport_(ss, who));
    }
    // 02.5) สถานะ "ลองคิด" ของนักเรียน (ผลล่าสุด + จำนวนครั้ง ไม่คืนข้อความคำตอบ)
    if (params.action === "tryStatus") {
      return jsonResponse_(tryStatus_(ss, params.email));
    }
    if (params.action === "prePostStatus") {
      return jsonResponse_(prePostStatus_(ss, params.email));
    }
    if (params.action === "lessonPath") {
      return jsonResponse_(lessonPath_(ss, params.email));
    }
    if (params.action === "hotStatus") {
      return jsonResponse_(hotStatus_(ss, params.email));
    }
    // สถานะเปิด/ปิดแบบวัดการคิดขั้นสูงของห้องหนึ่ง (นักเรียนเห็นเมนูเฉพาะเมื่อครูเปิด)
    if (params.action === "hotGate") {
      return jsonResponse_(hotGateForRoom_(params.room));
    }
    // ครูเปิด/ปิดแบบวัดรายห้อง
    if (params.action === "hotGateSet") {
      const g = verifyGoogleIdToken_(params.idToken);
      const who = g ? verifyTeacherCredentials_(ss, g.email, "") : null;
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      return jsonResponse_(hotGateSet_(who, params));
    }
    // ครูให้ระดับแบบวัดการคิดขั้นสูง (ต้องแนบ Google ID token ของครู)
    if (params.action === "hotGrade") {
      const g = verifyGoogleIdToken_(params.idToken);
      const who = g ? verifyTeacherCredentials_(ss, g.email, "") : null;
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      return jsonResponse_(gradeHot_(ss, who, params));
    }
    // ผลเช็คชื่อเข้าเรียน (ครูเท่านั้น)
    if (params.action === "attendance") {
      const g = verifyGoogleIdToken_(params.idToken);
      const who = g ? verifyTeacherCredentials_(ss, g.email, "") : null;
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      return jsonResponse_(attendanceRead_(who, params.room));
    }
    // คะแนนกลางภาคของนักเรียนที่ลงชื่อเข้าใช้ (ยืนยันตัวตนจาก Google ID token ไม่รับอีเมลที่พิมพ์มา)
    if (params.action === "midtermScore") {
      const g = verifyGoogleIdToken_(params.idToken);
      if (!g) return jsonResponse_({ ok: false, error: "login_required" });
      return jsonResponse_(midtermScore_(ss, g.email));
    }
    // รายงานความก้าวหน้าของนักเรียนที่ลงชื่อเข้าใช้ (ยืนยันตัวตนจาก Google ID token เช่นเดียวกัน)
    if (params.action === "myProgress") {
      const g = verifyGoogleIdToken_(params.idToken);
      if (!g) return jsonResponse_({ ok: false, error: "login_required" });
      return jsonResponse_(myProgress_(ss, g.email));
    }
    // 03) แกลเลอรีผลงาน
    if (params.action === "showcase") {
      return jsonResponse_(showcaseList_(ss));
    }

    // 00) นับผู้เข้าใช้เว็บ (count=1 นับครั้งเข้าเว็บ+ผู้ใช้, count=u นับเฉพาะผู้ใช้ที่เพิ่งเข้าสู่ระบบ, count=0 อ่านสถิติอย่างเดียว)
    if (params.action === "visit") {
      return jsonResponse_(recordVisit_(ss, params.count === "1", params.count === "1" || params.count === "u", params.user));
    }

    // 04) รายงานครู / สถิติผู้ดูแลระบบ (ต้องแนบ Google ID token ของครู)
    if (params.action === "teacherReport" || params.action === "adminStats" || params.action === "rosterExport") {
      const g = verifyGoogleIdToken_(params.idToken);
      const who = g ? verifyTeacherCredentials_(ss, g.email, "") : null;
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      if (params.action === "teacherReport") return jsonResponse_(teacherReport_(ss, who));
      if (who.role !== "admin") return jsonResponse_({ ok: false, error: "admin_only" });
      if (params.action === "rosterExport") return jsonResponse_(rosterExport_(ss));
      return jsonResponse_(adminStats_(ss, who));
    }

    // 0) Sign in with Google (ครูและนักเรียน)
    if (params.action === "googleLogin") {
      if (!getGoogleClientId_()) return jsonResponse_({ ok: false, error: "google_not_configured" });
      const g = verifyGoogleIdToken_(params.credential);
      if (!g) return jsonResponse_({ ok: true, found: false, reason: "invalid_token" });
      const teacher = verifyTeacherCredentials_(ss, g.email, "");
      if (teacher) return jsonResponse_({ ok: true, found: true, kind: "teacher", teacher: teacher });
      const student = findStudentByEmail_(ss, g.email);
      if (student) return jsonResponse_({ ok: true, found: true, kind: "student", student: student });
      return jsonResponse_({ ok: true, found: false, reason: "not_registered", email: g.email });
    }

    // 1) Verify Student Gmail
    if (params.action === "verifyEmail") {
      const email = String(params.email || "").trim().toLowerCase();
      const studentId = String(params.studentId || "").trim();
      if (!email) return jsonResponse_({ ok: true, found: false, reason: "empty_email" });

      const rosterSheet = ss.getSheetByName(ROSTER_SHEET_NAME);
      if (!rosterSheet) return jsonResponse_({ ok: false, error: "Students_Roster sheet not found" });

      const values = rosterSheet.getDataRange().getValues();
      for (let i = 1; i < values.length; i++) {
        const row = values[i];
        const rowId = String(row[0] || "").trim();
        const rowEmail = String(row[6] || "").trim().toLowerCase();
        const rowActive = String(row[7] || "TRUE").trim().toUpperCase();

        if (rowEmail && rowEmail === email && rowActive !== "FALSE") {
          if (studentId && rowId !== studentId) {
            return jsonResponse_({ ok: true, found: false, reason: "id_mismatch" });
          }
          const prefix = String(row[3] || "").trim();
          const first = String(row[4] || "").trim();
          const last = String(row[5] || "").trim();
          const fullName = (prefix + first + (last ? " " + last : "")).trim();
          return jsonResponse_({
            ok: true,
            found: true,
            student: {
              id: rowId,
              name: fullName,
              room: String(row[1] || "-").trim(),
              no: String(row[2] || "").trim(),
              email: rowEmail
            }
          });
        }
      }
      return jsonResponse_({ ok: true, found: false, reason: "not_in_roster" });
    }

    // 2) Verify Teacher / Admin Login
    if (params.action === "verifyTeacher") {
      const teacher = verifyTeacherCredentials_(ss, params.email, params.pin);
      if (teacher) {
        return jsonResponse_({ ok: true, found: true, teacher: teacher });
      }
      return jsonResponse_({ ok: true, found: false, reason: "invalid_teacher" });
    }

    // 3) Get Distinct Classrooms for Random Wheel
    if (params.action === "getRooms") {
      const rosterSheet = ss.getSheetByName(ROSTER_SHEET_NAME);
      if (!rosterSheet) return jsonResponse_({ ok: true, rooms: [] });
      const values = rosterSheet.getDataRange().getValues();
      const roomSet = {};
      for (let i = 1; i < values.length; i++) {
        const rm = String(values[i][1] || "").trim();
        const active = String(values[i][7] || "TRUE").trim().toUpperCase();
        if (rm && active !== "FALSE") roomSet[rm] = true;
      }
      const rooms = Object.keys(roomSet).sort();
      return jsonResponse_({ ok: true, rooms: rooms });
    }

    // 4) Get Student Names in a Specific Room (for Random Wheel)
    if (params.action === "getRoster") {
      const targetRoom = String(params.room || "").trim();
      const rosterSheet = ss.getSheetByName(ROSTER_SHEET_NAME);
      if (!rosterSheet) return jsonResponse_({ ok: true, students: [] });
      const values = rosterSheet.getDataRange().getValues();
      const students = [];
      for (let i = 1; i < values.length; i++) {
        const row = values[i];
        const rm = String(row[1] || "").trim();
        const active = String(row[7] || "TRUE").trim().toUpperCase();
        if (active === "FALSE") continue;
        if (targetRoom && rm !== targetRoom) continue;
        const prefix = String(row[3] || "").trim();
        const first = String(row[4] || "").trim();
        const last = String(row[5] || "").trim();
        const fullName = (prefix + first + (last ? " " + last : "")).trim();
        students.push({
          id: String(row[0] || "").trim(),
          no: String(row[2] || "").trim(),
          room: rm,
          name: fullName
        });
      }
      return jsonResponse_({ ok: true, room: targetRoom, students: students });
    }

    return jsonResponse_({
      ok: true,
      service: "Computing Science M.4 Learning Records, Teacher Auth & Classroom Tools API",
      spreadsheetId: SPREADSHEET_ID
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

/* ---------------- ความคืบหน้าเฉลี่ยรายห้อง (ไม่ระบุชื่อ) ---------------- */
function roomStats_(ss) {
  const roster = ss.getSheetByName(ROSTER_SHEET_NAME);
  const summary = ss.getSheetByName(SUMMARY_SHEET_NAME);
  const norm = (r) => String(r || "").replace(/[^0-9/]/g, "");
  const rooms = {};
  const idRoom = {};
  if (roster) {
    const rv = roster.getDataRange().getValues();
    for (let i = 1; i < rv.length; i++) {
      const id = String(rv[i][0] || "").trim();
      const room = norm(rv[i][1]);
      const active = String(rv[i][7] || "TRUE").trim().toUpperCase() !== "FALSE";
      if (!id || !room || !active) continue;
      rooms[room] = rooms[room] || { room: room, students: 0, active: 0, sumPct: 0 };
      rooms[room].students++;
      idRoom[id] = room;
    }
  }
  if (summary) {
    const sv = summary.getDataRange().getValues();
    for (let i = 1; i < sv.length; i++) {
      const id = String(sv[i][0] || "").trim();
      const room = idRoom[id];
      if (!room) continue;
      const pct = Number(String(sv[i][6] || "0").replace("%", "")) || 0;
      rooms[room].active++;
      rooms[room].sumPct += Math.max(0, Math.min(100, pct));
    }
  }
  const list = Object.keys(rooms).map((k) => {
    const r = rooms[k];
    return { room: r.room, students: r.students, active: r.active, avgPct: r.students ? Math.round(r.sumPct / r.students) : 0 };
  }).sort((a, b) => a.room.localeCompare(b.room, undefined, { numeric: true }));
  return { ok: true, rooms: list, updatedAt: new Date().toISOString() };
}

/* ---------------- เกียรติบัตรผู้นำเสนอโครงงาน (หน่วยที่ 3) ---------------- */
function ensureCertSheets_(ss) {
  const certs = ensureSheetWithHeaders_(ss, CERT_SHEET_NAME, CERT_HEADERS);
  let set = ss.getSheetByName(CERT_SETTINGS_SHEET_NAME);
  if (!set) {
    set = ss.insertSheet(CERT_SETTINGS_SHEET_NAME);
    set.getRange(1, 1, 1, 2).setValues([["รายการ", "ค่า"]]).setFontWeight("bold");
    set.getRange(2, 1, CERT_SETTINGS_DEFAULT.length, 2).setValues(CERT_SETTINGS_DEFAULT);
    set.getRange("B:B").setNumberFormat("@");
    set.autoResizeColumns(1, 2);
  } else {
    // เติมรายการตั้งค่าใหม่ที่ยังไม่มี (ไม่แก้ค่าที่ครูกรอกไว้)
    const have = set.getDataRange().getValues().map((r) => String(r[0]).trim());
    CERT_SETTINGS_DEFAULT.forEach((kv) => { if (have.indexOf(kv[0]) === -1) set.appendRow(kv); });
  }
  return { certs: certs, set: set };
}

function certSettings_(setSheet) {
  const out = {};
  setSheet.getDataRange().getValues().slice(1).forEach((r) => { if (r[0]) out[String(r[0]).trim()] = String(r[1] == null ? "" : r[1]).trim(); });
  return {
    school: out["ชื่อโรงเรียน"] || "",
    term: out["ภาคเรียน"] || "",
    year: out["ปีการศึกษา"] || "",
    event: out["ชื่อกิจกรรม"] || "",
    signer: out["ชื่อผู้ลงนาม"] || "",
    signerTitle: out["ตำแหน่งผู้ลงนาม"] || ""
  };
}

function certNo_(rowIndex) {
  return "CTM4-P-" + ("0000" + rowIndex).slice(-4);
}

function certFromRow_(ss, row, rowIndex, settings) {
  const st = findStudentByEmail_(ss, row[0]);
  if (!st) return null;
  const d = row[2] instanceof Date ? row[2].toISOString() : String(row[2] || "");
  return {
    certNo: certNo_(rowIndex), name: st.name, room: st.room, no: st.no,
    project: String(row[1] || "").trim(), date: d, members: String(row[3] || "").trim(), settings: settings
  };
}

function certificatesFor_(ss, emailRaw) {
  const email = String(emailRaw || "").trim().toLowerCase();
  const sh = ensureCertSheets_(ss);
  const settings = certSettings_(sh.set);
  if (!email) return { ok: true, certificates: [], settings: settings };
  const v = sh.certs.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][0] || "").trim().toLowerCase() !== email) continue;
    const c = certFromRow_(ss, v[i], i, settings);
    if (c) list.push(c);
  }
  return { ok: true, certificates: list, settings: settings };
}

function verifyCertificate_(ss, noRaw) {
  const m = String(noRaw || "").trim().toUpperCase().match(/^CTM4-P-(\d{1,6})$/);
  if (!m) return { ok: true, found: false };
  const idx = Number(m[1]);
  const sh = ensureCertSheets_(ss);
  const v = sh.certs.getDataRange().getValues();
  if (idx < 1 || idx >= v.length || !String(v[idx][0] || "").trim()) return { ok: true, found: false };
  const c = certFromRow_(ss, v[idx], idx, certSettings_(sh.set));
  return c ? { ok: true, found: true, certificate: c } : { ok: true, found: false };
}

/* ---------------- แกลเลอรีผลงานที่ครูคัดเลือก ---------------- */
function showcaseList_(ss) {
  const sh = ensureSheetWithHeaders_(ss, SHOWCASE_SHEET_NAME, SHOWCASE_HEADERS);
  const v = sh.getDataRange().getValues();
  const items = [];
  for (let i = 1; i < v.length; i++) {
    const show = String(v[i][0]).trim().toUpperCase();
    if (show !== "TRUE" && show !== "ใช่") continue;
    const link = String(v[i][5] || "").trim();
    const m = link.match(/\/d\/([A-Za-z0-9_-]{10,})/) || link.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
    if (!m) continue;
    items.push({
      title: String(v[i][1] || "").trim(), by: String(v[i][2] || "").trim(), room: String(v[i][3] || "").trim(),
      unit: String(v[i][4] || "").trim(), fileId: m[1], desc: String(v[i][6] || "").trim()
    });
  }
  return { ok: true, items: items };
}

/**
 * บันทึกผลห้องทดลอง Arduino จำลอง 1 แถวต่อการลอง 1 ครั้ง
 * รับเฉพาะอีเมลที่อยู่ใน Students_Roster (ข้อมูลห้อง/เลขที่/ชื่อ ใช้จากชีต)
 */
function appendSimLog_(ss, payload) {
  const st = findStudentByEmail_(ss, payload.email);
  if (!st) return { ok: false, error: "not_registered" };
  let sh = ss.getSheetByName(SIM_LOG_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SIM_LOG_SHEET_NAME);
    sh.appendRow(["เวลา", "รหัสนักเรียน", "ชื่อ-สกุล", "ห้อง", "เลขที่", "อีเมล", "สถานการณ์", "ภารกิจ", "ประเภท", "เงื่อนไขที่ตั้ง / คำตอบ", "ผลการทดสอบ", "ผ่าน", "ครั้งที่"]);
    sh.setFrozenRows(1);
  }
  const clip = (v, n) => String(v == null ? "" : v).slice(0, n || 500);
  sh.appendRow([
    new Date(), st.id, st.name, st.room, st.no, st.email,
    clip(payload.scenario, 80), clip(payload.mission, 300), clip(payload.type, 20),
    clip(payload.answer, 300), clip(payload.result, 800),
    payload.passed ? "ผ่าน" : "ไม่ผ่าน", Number(payload.attempt || 1)
  ]);
  return { ok: true };
}

/* ผลเกมการเรียนรู้ 1 แถวต่อ 1 รอบ; "แยก/หา/ตัด/เรียง" = จำนวนการ์ดที่ถูกตั้งแต่ครั้งแรก จากการ์ดทั้งหมดของช่องนั้น */
const GAME_LOG_HEADERS = ["เวลา", "รหัสนักเรียน", "ชื่อ-สกุล", "ห้อง", "เลขที่", "อีเมล", "เกม", "ด่าน", "วิธีเล่น", "ผล", "รอบที่",
  "คะแนนความถูกต้อง", "คะแนนเต็ม", "โบนัสเวลา", "เวลาที่ใช้ (วินาที)",
  "แยก ถูกครั้งแรก", "แยก ทั้งหมด", "หา ถูกครั้งแรก", "หา ทั้งหมด", "ตัด ถูกครั้งแรก", "ตัด ทั้งหมด", "เรียง ถูกครั้งแรก", "เรียง ทั้งหมด", "จำนวนครั้งที่ตรวจลำดับ", "เรียงลำดับสำเร็จ"];

function appendGameLog_(ss, payload) {
  const st = findStudentByEmail_(ss, payload.email);
  if (!st) return { ok: false, error: "not_registered" };
  const sh = ensureSheetWithHeaders_(ss, GAME_LOG_SHEET_NAME, GAME_LOG_HEADERS);
  const clip = (v, n) => String(v == null ? "" : v).slice(0, n || 80);
  const num = (v) => Math.max(0, Math.min(9999, Math.round(Number(v) || 0)));
  const first = payload.first || {}, total = payload.total || {};
  const row = [
    new Date(), st.id, st.name, st.room, st.no, st.email,
    clip(payload.game), clip(payload.level), clip(payload.mode, 30), clip(payload.result, 30), num(payload.attempt) || 1,
    num(payload.score), num(payload.max), num(payload.bonus), num(payload.seconds)
  ];
  ["split", "find", "cut", "order"].forEach(function (k) { row.push(num(first[k]), num(total[k])); });
  row.push(num(payload.orderTries), payload.orderSolved ? "ใช่" : "ไม่");
  sh.appendRow(row);
  return { ok: true };
}

/* คะแนนเกมของแต่ละคนสำหรับหน้าครู: { อีเมล: { เกม: { ด่าน: { n, last, s, t, b, sec, mode, res } } } }
   s/t/b/sec/mode/res = รอบที่ได้คะแนนรวม (ความถูกต้อง + โบนัส) สูงสุด, n = จำนวนรอบ, last = เล่นล่าสุด */
/* ---------- บันทึกการสอบปรับคะแนน (Exam_Logs) — ครูสั่ง 2026-12-30 ----------
   1 แถวต่อการเข้าสอบ 1 ครั้ง (รหัส + รอบ) ตัวเลขเป็นยอดสะสมจากหน้าสอบ และไม่ลดลง */
const EXAM_LOG_SHEET_NAME = "Exam_Logs";
const EXAM_LOG_HEADERS = ["เริ่มสอบ", "รหัสนักเรียน", "ชื่อ-สกุล", "ห้อง", "เลขที่", "อีเมล", "รอบ", "ออกจากหน้าสอบ (ครั้ง)", "เวลาที่ออกไปรวม (วินาที)", "เปิดฟอร์มในแท็บใหม่", "สถานะ", "อัปเดตล่าสุด"];
/** เรียกจาก doPost ซึ่งถือ script lock อยู่แล้ว */
function examLog_(ss, p) {
  const st = findStudentByEmail_(ss, p.email);
  const session = String(p.session || "").replace(/[^0-9]/g, "").slice(0, 15);
  if (!st || !session) return { ok: false, error: st ? "bad_session" : "not_registered" };
  const num = function (v) { return Math.max(0, Math.min(99999, Math.round(Number(v) || 0))); };
  const sh = ensureSheetWithHeaders_(ss, EXAM_LOG_SHEET_NAME, EXAM_LOG_HEADERS), W = EXAM_LOG_HEADERS.length;
  const n = sh.getLastRow() - 1, rows = n > 0 ? sh.getRange(2, 1, n, W).getValues() : [];
  let i = rows.length - 1;
  while (i >= 0 && !(rStr_(rows[i][1]) === st.id && rStr_(rows[i][6]) === session)) i--;
  const now = new Date(), old = i >= 0 ? rows[i] : [now, "", "", "", "", "", "", 0, 0, "", "", ""];
  const row = [old[0], st.id, st.name, st.room, st.no, st.email, session, Math.max(num(old[7]), num(p.leaves)), Math.max(num(old[8]), num(p.away)),
    p.external || rStr_(old[9]) ? "ใช่" : "", p.state === "end" ? "สอบเสร็จ" : p.state === "away" ? "ออกจากหน้าสอบ" : "กำลังสอบ", now];
  const at = i >= 0 ? i + 2 : sh.getLastRow() + 1;
  sh.getRange(at, 2, 1, 6).setNumberFormat("@"); // กันชีตเปลี่ยนห้อง 4/12 เป็นวันที่
  sh.getRange(at, 1, 1, W).setValues([row]);
  return { ok: true };
}
/** { อีเมล: รอบล่าสุด + จำนวนรอบ } */
function examAll_(ss) {
  const out = {}, sh = ss.getSheetByName(EXAM_LOG_SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, EXAM_LOG_HEADERS.length).getValues().forEach(function (r) {
    const em = rStr_(r[5]).toLowerCase();
    if (em) out[em] = { n: ((out[em] || {}).n || 0) + 1, start: rIso_(r[0]), leaves: Number(r[7]) || 0, away: Number(r[8]) || 0, ext: !!rStr_(r[9]), state: rStr_(r[10]), at: rIso_(r[11]) };
  });
  return out;
}
function gamesAll_(ss) {
  const out = {};
  const sh = ss.getSheetByName(GAME_LOG_SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 15).getValues().forEach(function (r) {
    const email = rStr_(r[5]).toLowerCase(), game = rStr_(r[6]), level = rStr_(r[7]);
    if (!email || !game || !level) return;
    const g = (out[email] = out[email] || {}), lv = (g[game] = g[game] || {});
    const x = (lv[level] = lv[level] || { n: 0, last: "", s: -1, t: 0, b: 0 });
    const s = Number(r[11]) || 0, b = Number(r[13]) || 0, iso = rIso_(r[0]);
    x.n++;
    if (iso > x.last) x.last = iso;
    if (s + b > x.s + x.b) { x.s = s; x.t = Number(r[12]) || 0; x.b = b; x.sec = Number(r[14]) || 0; x.mode = rStr_(r[8]); x.res = rStr_(r[9]); }
  });
  return out;
}

const TRY_LOG_HEADERS = ["เวลา", "รหัสนักเรียน", "ชื่อ-สกุล", "ห้อง", "เลขที่", "อีเมล", "บทเรียน", "รหัสข้อ", "ข้อย่อย", "คำตอบ", "ผลตรวจ", "ประเด็นที่ผ่าน", "ประเด็นที่ยังขาด", "ครั้งที่"];

function appendTryLog_(ss, payload) {
  const st = findStudentByEmail_(ss, payload.email);
  if (!st) return { ok: false, error: "not_registered" };
  const sh = ensureSheetWithHeaders_(ss, TRY_LOG_SHEET_NAME, TRY_LOG_HEADERS);
  const clip = (v, n) => String(v == null ? "" : v).slice(0, n || 500);
  sh.appendRow([
    new Date(), st.id, st.name, st.room, st.no, st.email,
    clip(payload.lesson, 20), clip(payload.task, 20), clip(payload.part, 20),
    clip(payload.answer, 1500), clip(payload.verdict, 40),
    clip(payload.passed, 600), clip(payload.missing, 600), Number(payload.attempt || 1)
  ]);
  return { ok: true };
}

const PREPOST_ITEMS = 20; // รองรับสูงสุด 20 ข้อต่อชุด
function prePostHeaders_() {
  const h = ["เวลา", "รหัสนักเรียน", "ชื่อ-สกุล", "ห้อง", "เลขที่", "อีเมล", "หน่วย", "ประเภท", "ครั้งที่", "คะแนน", "เต็ม", "คำตอบที่เลือก"];
  for (let i = 1; i <= PREPOST_ITEMS; i++) h.push("ข้อ " + i);
  return h;
}
function appendPrePost_(ss, payload) {
  const st = findStudentByEmail_(ss, payload.email);
  if (!st) return { ok: false, error: "not_registered" };
  const kind = String(payload.kind) === "pre" ? "ก่อนเรียน" : "หลังเรียน";
  const unit = String(payload.unit || "").slice(0, 10);
  const sh = ensureSheetWithHeaders_(ss, PREPOST_SHEET_NAME, prePostHeaders_());
  // ก่อนเรียนนับเฉพาะครั้งแรก: ถ้ามีแล้วไม่บันทึกซ้ำ
  let attempt = 1;
  if (sh.getLastRow() > 1) {
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues();
    rows.forEach(function (r) {
      if (String(r[5]).trim().toLowerCase() === st.email && String(r[6]) === unit && String(r[7]) === kind) attempt++;
    });
  }
  if (kind === "ก่อนเรียน" && attempt > 1) return { ok: true, duplicate: true };
  const correct = Array.isArray(payload.correct) ? payload.correct.slice(0, PREPOST_ITEMS) : [];
  const row = [new Date(), st.id, st.name, st.room, st.no, st.email, unit, kind, attempt,
    Number(payload.score || 0), Number(payload.total || 0), String(payload.answers || "").slice(0, 300)];
  for (let i = 0; i < PREPOST_ITEMS; i++) row.push(i < correct.length ? (correct[i] ? 1 : 0) : "");
  sh.appendRow(row);
  return { ok: true, attempt: attempt };
}
/** อ่านผลก่อน/หลังเรียนทั้งแท็บ → { email: { unit: { pre:{s,t,at}, post:{s,t,at,best,n} } } } */
function prePostAll_(ss) {
  const out = {};
  const sh = ss.getSheetByName(PREPOST_SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 11).getValues().forEach(function (r) {
    const em = String(r[5]).trim().toLowerCase(), unit = String(r[6]);
    if (!em || !unit) return;
    const u = ((out[em] = out[em] || {})[unit] = (out[em] || {})[unit] || {});
    const at = r[0] instanceof Date ? r[0].toISOString() : String(r[0]);
    const s = Number(r[9] || 0), t = Number(r[10] || 0);
    if (String(r[7]) === "ก่อนเรียน") { if (!u.pre) u.pre = { s: s, t: t, at: at }; }
    else {
      if (!u.post) u.post = { s: s, t: t, at: at, best: s, n: 0 };
      u.post.n++; u.post.best = Math.max(u.post.best, s); u.post.last = s;
    }
  });
  return out;
}
/* ---------- แบบวัดสมรรถนะการคิดขั้นสูง (HOT_Tests) ----------
   ข้อ 1 = STM เชิงระบบ, ข้อ 2 = CTC วิจารณญาณ, ข้อ 3 = PRB แก้ปัญหา, ข้อ 4 = CRT สร้างสรรค์
   ระดับ 6 = ต่ำกว่า 7, 7 เริ่มต้น, 8 กำลังพัฒนา, 9 สามารถ, 10 เหนือความคาดหวัง */
const HOT_HEADERS = ["เวลาส่ง", "รหัสนักเรียน", "ชื่อ-สกุล", "ห้อง", "เลขที่", "อีเมล", "หน่วย", "ประเภท", "ชุด",
  "ข้อ 1 (STM)", "ข้อ 2 (CTC)", "ข้อ 3 (PRB)", "ข้อ 4 (CRT)", "วางข้อความ (ครั้ง)", "เวลาที่ใช้ (นาที)",
  "ระดับ STM", "ระดับ CTC", "ระดับ PRB", "ระดับ CRT", "ข้อเสนอแนะครู", "ผู้ประเมิน", "เวลาประเมิน"];
function appendHot_(ss, payload) {
  const st = findStudentByEmail_(ss, payload.email);
  if (!st) return { ok: false, error: "not_registered" };
  const kind = String(payload.kind) === "pre" ? "ก่อนเรียน" : "หลังเรียน";
  const unit = String(payload.unit || "").slice(0, 10);
  const sh = ensureSheetWithHeaders_(ss, HOT_SHEET_NAME, HOT_HEADERS);
  if (sh.getLastRow() > 1) {
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][5]).trim().toLowerCase() === st.email && String(rows[i][6]) === unit && String(rows[i][7]) === kind) return { ok: true, duplicate: true };
    }
  }
  const a = Array.isArray(payload.answers) ? payload.answers : [];
  const clip = function (v) { return String(v == null ? "" : v).slice(0, 3000); };
  sh.appendRow([new Date(), st.id, st.name, st.room, st.no, st.email, unit, kind, String(payload.set || "").slice(0, 2),
    clip(a[0]), clip(a[1]), clip(a[2]), clip(a[3]), Number(payload.pastes || 0), Number(payload.minutes || 0),
    "", "", "", "", "", "", ""]);
  return { ok: true };
}
/** อ่านทั้งแท็บ → { email: { unit: { pre:{set,ans,lv,note,by,at,gradedAt}, post:{…} } } } */
function hotAll_(ss) {
  const out = {};
  const sh = ss.getSheetByName(HOT_SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, HOT_HEADERS.length).getValues().forEach(function (r) {
    const em = String(r[5]).trim().toLowerCase(), unit = String(r[6]);
    if (!em || !unit) return;
    const u = ((out[em] = out[em] || {})[unit] = (out[em] || {})[unit] || {});
    const k = String(r[7]) === "ก่อนเรียน" ? "pre" : "post";
    if (u[k]) return;
    const iso = function (v) { return v instanceof Date ? v.toISOString() : String(v || ""); };
    u[k] = { set: String(r[8]), ans: [r[9], r[10], r[11], r[12]].map(String), pastes: Number(r[13] || 0), minutes: Number(r[14] || 0),
      lv: [r[15], r[16], r[17], r[18]].map(function (x) { return x === "" ? null : Number(x); }),
      note: String(r[19] || ""), by: String(r[20] || ""), at: iso(r[0]), gradedAt: iso(r[21]) };
  });
  return out;
}
/** สถานะของนักเรียน 1 คน (ไม่คืนข้อความคำตอบ) */
function hotStatus_(ss, email) {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean) return { ok: false, error: "missing_email" };
  const all = hotAll_(ss)[clean] || {};
  const units = {};
  Object.keys(all).forEach(function (u) {
    units[u] = {};
    ["pre", "post"].forEach(function (k) { const x = all[u][k]; if (x) units[u][k] = { set: x.set, at: x.at, lv: x.lv, note: x.note }; });
  });
  return { ok: true, units: units };
}
/* ---------- แบบประเมินความพึงพอใจ (Satisfaction_*) — ครูสั่ง 2026-12-28 ----------
   ฉบับละ 20 ข้อ 5 ระดับ + ปลายเปิด 2 ข้อ (ข้อคำถามอยู่ใน assets/js/satisfaction-form.js)
   ไม่บันทึกชื่อคู่กับคำตอบ: แท็บคำตอบเก็บเฉพาะวันที่+ห้อง และแทรกแถวแบบสุ่มตำแหน่ง ส่วนแท็บ Satisfaction_Done เก็บว่าใครส่งแล้วโดยไม่มีเวลา */
const SATIS_ITEMS = 20;
const SATIS_DEVICES = ["คอมพิวเตอร์", "โทรศัพท์มือถือ", "แท็บเล็ต"];
function satisHeaders_() {
  const h = ["วันที่", "ห้อง", "อุปกรณ์ที่ใช้บ่อย"];
  for (let i = 1; i <= SATIS_ITEMS; i++) h.push("ข้อ " + i);
  return h.concat(["สิ่งที่ชอบ", "สิ่งที่ควรปรับปรุง"]);
}
function satisGateRead_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("SATIS_GATE") || "{}") || {}; } catch (_) { return {}; }
}
/** เรียกจาก doPost ซึ่งถือ script lock อยู่แล้ว; ห้อง "teacher" = ฉบับครู */
function satisGateSet_(who, p) {
  if (who.role !== "admin") return { ok: false, error: "admin_only" }; // ครูสั่ง 2026-12-28: เปิด/ปิดได้เฉพาะ Admin
  const rooms = (Array.isArray(p.rooms) ? p.rooms : []).map(function (r) { return r === "teacher" ? r : roomKey_(r); }).filter(String);
  if (!rooms.length) return { ok: false, error: "no_rooms" };
  const gate = satisGateRead_();
  rooms.forEach(function (r) {
    if (p.open === true) gate[r] = { by: who.name || who.email, at: new Date().toISOString() };
    else delete gate[r];
  });
  PropertiesService.getScriptProperties().setProperty("SATIS_GATE", JSON.stringify(gate));
  return { ok: true, gate: gate };
}
/** ผู้ตอบ: ครูในแท็บ Teachers → ฉบับครู, นักเรียนใน Students_Roster → ฉบับนักเรียน */
function satisPerson_(ss, email, who) {
  if (who) return { form: "teacher", key: "T:" + who.email, gate: "teacher", room: "" };
  const st = findStudentByEmail_(ss, email);
  return st ? { form: "student", key: "S:" + st.id, gate: roomKey_(st.room), room: roomKey_(st.room) } : null;
}
function satisDone_(ss, key) {
  const sh = ss.getSheetByName(SATIS_DONE_SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return false;
  return sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().some(function (r) { return rStr_(r[0]) === key; });
}
function satisStatus_(ss, email, who) {
  const me = satisPerson_(ss, email, who);
  if (!me) return { ok: false, error: "not_registered" };
  return { ok: true, form: me.form, open: !!satisGateRead_()[me.gate], done: satisDone_(ss, me.key) };
}
function satisSave_(ss, email, who, p) {
  const me = satisPerson_(ss, email, who);
  if (!me) return { ok: false, error: "not_registered" };
  if (p.form !== me.form) return { ok: false, error: "wrong_form" };
  if (!satisGateRead_()[me.gate]) return { ok: false, error: "closed" };
  if (satisDone_(ss, me.key)) return { ok: false, error: "already_sent" };
  const a = Array.isArray(p.answers) ? p.answers.map(Number) : [];
  if (a.length !== SATIS_ITEMS || !a.every(function (n) { return n === 1 || n === 2 || n === 3 || n === 4 || n === 5; })) return { ok: false, error: "bad_answers" };
  const dev = SATIS_DEVICES.indexOf(p.device) >= 0 ? p.device : "";
  if (me.form === "student" && !dev) return { ok: false, error: "bad_answers" };
  const row = [Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd"), me.room, dev].concat(a, [rStr_(p.like).slice(0, 1000), rStr_(p.improve).slice(0, 1000)]);
  const H = satisHeaders_();
  const sh = ensureSheetWithHeaders_(ss, me.form === "teacher" ? SATIS_TEACHER_SHEET_NAME : SATIS_STUDENT_SHEET_NAME, H);
  const pos = 1 + Math.floor(Math.random() * sh.getLastRow()); // แทรกต่อจากแถวสุ่ม จึงจับคู่กับลำดับการส่งไม่ได้
  sh.insertRowAfter(pos);
  const rg = sh.getRange(pos + 1, 1, 1, H.length);
  rg.setBackground(null).setFontColor(null).setFontWeight("normal").setHorizontalAlignment("left").setNumberFormat("@"); // ข้อความล้วน กัน 4/12 เป็นวันที่และกันสูตร
  sh.getRange(pos + 1, 4, 1, SATIS_ITEMS).setNumberFormat("0");
  rg.setValues([row]);
  const dn = ensureSheetWithHeaders_(ss, SATIS_DONE_SHEET_NAME, ["ผู้ที่ส่งแบบประเมินแล้ว (S:รหัสนักเรียน / T:อีเมลครู)"]);
  dn.appendRow([me.key]);
  return { ok: true };
}
function satisRows_(ss, name) {
  const sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, SATIS_ITEMS + 5).getValues().map(function (r) {
    return { room: roomKey_(r[1]), dev: rStr_(r[2]), a: r.slice(3, 3 + SATIS_ITEMS).map(Number), like: rStr_(r[3 + SATIS_ITEMS]), improve: rStr_(r[4 + SATIS_ITEMS]) };
  }).filter(function (x) { return x.a.every(function (n) { return n >= 1 && n <= 5; }); });
}
function satisReport_(ss, who) {
  if (who.role !== "admin") return { ok: false, error: "admin_only" }; // ครูสั่ง 2026-12-28: ครูไม่เห็นสรุปผลและคำตอบ
  const out = { ok: true, admin: true, gate: satisGateRead_(), rooms: {}, teacherTotal: 0, teacher: null,
    student: satisRows_(ss, SATIS_STUDENT_SHEET_NAME) };
  const ro = ss.getSheetByName(ROSTER_SHEET_NAME);
  if (ro && ro.getLastRow() > 1) {
    ro.getRange(2, 1, ro.getLastRow() - 1, 8).getValues().forEach(function (r) {
      const k = roomKey_(r[1]);
      if (rStr_(r[0]) && k && rStr_(r[7] || "TRUE").toUpperCase() !== "FALSE") out.rooms[k] = (out.rooms[k] || 0) + 1;
    });
  }
  out.teacher = satisRows_(ss, SATIS_TEACHER_SHEET_NAME);
  const te = ss.getSheetByName(TEACHERS_SHEET_NAME);
  if (te && te.getLastRow() > 1) out.teacherTotal = te.getRange(2, 1, te.getLastRow() - 1, 6).getValues().filter(function (r) { return rStr_(r[2]) && rStr_(r[5] || "TRUE").toUpperCase() !== "FALSE"; }).length;
  return out;
}
/* เปิด/ปิดแบบวัด: Script Properties "HOT_GATE" = { unit1: { pre: { "4/12": {by, at} }, post: {…} } } */
function hotGateRead_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("HOT_GATE") || "{}") || {}; } catch (_) { return {}; }
}
function hotGateForRoom_(room) {
  const key = roomKey_(room);
  const g = hotGateRead_(), out = { ok: true, units: {} };
  Object.keys(g).forEach(function (u) {
    out.units[u] = { pre: !!(g[u].pre && g[u].pre[key]), post: !!(g[u].post && g[u].post[key]) };
  });
  out.units.satis = { open: !!satisGateRead_()[key] }; // เมนูแบบประเมินความพึงพอใจใช้คำขอเดียวกัน
  return out;
}
function hotGateSet_(who, params) {
  const unit = String(params.unit || "unit1").slice(0, 10);
  const kind = String(params.kind) === "post" ? "post" : "pre";
  const rooms = String(params.rooms || "").split(",").map(function (r) { return roomKey_(r); }).filter(String);
  const open = String(params.open) === "1";
  const lock = LockService.getScriptLock(); lock.waitLock(5000);
  try {
    const g = hotGateRead_();
    g[unit] = g[unit] || {}; g[unit][kind] = g[unit][kind] || {};
    const done = [];
    rooms.forEach(function (r) {
      if (!teacherSeesRoom_(who, r)) return;
      if (open) g[unit][kind][r] = { by: who.name || who.email, at: new Date().toISOString() };
      else delete g[unit][kind][r];
      done.push(r);
    });
    PropertiesService.getScriptProperties().setProperty("HOT_GATE", JSON.stringify(g));
    return { ok: true, rooms: done, gate: g };
  } finally { lock.releaseLock(); }
}
function gradeHot_(ss, who, params) {
  const em = String(params.email || "").trim().toLowerCase();
  const unit = String(params.unit || "");
  const kind = String(params.kind) === "pre" ? "ก่อนเรียน" : "หลังเรียน";
  const lv = String(params.lv || "").split(",").map(function (x) { const n = Number(x); return n >= 6 && n <= 10 ? n : ""; });
  if (lv.length !== 4) return { ok: false, error: "bad_levels" };
  const sh = ss.getSheetByName(HOT_SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "not_found" };
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][5]).trim().toLowerCase() === em && String(rows[i][6]) === unit && String(rows[i][7]) === kind) {
      if (!teacherSeesRoom_(who, rows[i][3])) return { ok: false, error: "not_your_room" };
      const now = new Date();
      sh.getRange(i + 2, 16, 1, 7).setValues([[lv[0], lv[1], lv[2], lv[3], String(params.note || "").slice(0, 1000), who.name || who.email, now]]);
      return { ok: true, by: who.name || who.email, at: now.toISOString() };
    }
  }
  return { ok: false, error: "not_found" };
}

/* ---------- คะแนนกลางภาค (Midterm_Scores) — ครูสั่ง 2026-12-28 ----------
   ข้อสอบเต็ม 32 ÷ 2 = 16 + คะแนนเพิ่มที่ครูกรอก 4 = 20 คะแนน
   ระบบอ่านเฉพาะช่องคะแนนดิบและคะแนนเพิ่ม แล้วคำนวณใหม่ทุกครั้ง (ช่อง /16 และ /20 ในชีตมีไว้ให้ครูดู) */
const MIDTERM_RAW_MAX = 32, MIDTERM_EXTRA_MAX = 4;
const MIDTERM_HEADERS = ["รหัสนักเรียน", "ชื่อ-สกุล", "ห้อง", "เลขที่", "อีเมล",
  "คะแนนข้อสอบดิบ (/32)", "คะแนนข้อสอบ (/16)", "คะแนนเพิ่ม (/4)", "รวมกลางภาค (/20)",
  "ไฟล์ที่อัปโหลด", "ผู้อัปโหลด", "เวลาอัปโหลด", "ผู้กรอกคะแนนเพิ่ม", "เวลากรอกคะแนนเพิ่ม"];
/** ครั้งที่สอบ → แท็บชีต + ชื่อ Script Property ของการมองเห็น (ไม่ระบุ = ครั้งที่ 1) */
const MIDTERM_ROUNDS = { "1": { sheet: MIDTERM_SHEET_NAME, gate: "MIDTERM_GATE" }, "2": { sheet: MIDTERM2_SHEET_NAME, gate: "MIDTERM_GATE_2" } };
function midRound_(v) { return MIDTERM_ROUNDS[rStr_(v) || "1"] || null; }
/** ช่องคะแนนในชีต → ตัวเลข หรือ null ถ้าว่าง/ไม่ใช่ตัวเลข/เกินคะแนนเต็ม */
function midScore_(v, max) {
  const t = rStr_(v);
  if (t === "") return null;
  const n = Number(t);
  return isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : null;
}
/** { รหัส: { raw, extra, rawAt, extraAt } } */
function midtermAll_(ss, round) {
  const out = {};
  const sh = ss.getSheetByName(round.sheet);
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, MIDTERM_HEADERS.length).getValues().forEach(function (r) {
    const id = rStr_(r[0]);
    if (!id) return;
    out[id] = { raw: midScore_(r[5], MIDTERM_RAW_MAX), extra: midScore_(r[7], MIDTERM_EXTRA_MAX), rawAt: rIso_(r[11]), extraAt: rIso_(r[13]) };
  });
  return out;
}
/** บันทึกหลายคนพร้อมกัน: ถ้ามีแถวใดผิด จะไม่บันทึกเลยทั้งชุด */
function midtermSave_(ss, who, p) {
  const kind = p.kind === "raw" || p.kind === "extra" ? p.kind : "";
  const input = Array.isArray(p.rows) ? p.rows : [];
  const round = midRound_(p.round);
  if (!kind) return { ok: false, error: "bad_kind" };
  if (!round) return { ok: false, error: "bad_round" };
  if (!input.length) return { ok: false, error: "no_rows" };
  if (input.length > 3000) return { ok: false, error: "too_many_rows" };
  const roster = ss.getSheetByName(ROSTER_SHEET_NAME);
  const byId = {};
  if (roster && roster.getLastRow() > 1) {
    roster.getRange(2, 1, roster.getLastRow() - 1, 8).getValues().forEach(function (r) {
      const o = rosterRowObj_(r);
      if (o.id) byId[o.id] = o;
    });
  }
  const max = kind === "raw" ? MIDTERM_RAW_MAX : MIDTERM_EXTRA_MAX;
  const errors = [], todo = {};
  input.forEach(function (x) {
    const id = rStr_(x && x.id), t = rStr_(x && x.v), st = byId[id];
    const clear = t === ""; // ลบคะแนนที่กรอกผิดได้ทั้งสองส่วน (ครูสั่ง 2026-12-30)
    const v = clear ? "" : midScore_(t, max);
    let bad = "";
    if (!st || !st.active) bad = "not_in_roster";
    else if (!teacherSeesRoom_(who, st.room)) bad = "not_your_room";
    else if (v === null) bad = "bad_score";
    else if (todo[id]) bad = "duplicate";
    if (bad) errors.push({ id: id, error: bad });
    else todo[id] = { v: v };
  });
  if (errors.length) return { ok: false, error: "invalid_rows", errors: errors.slice(0, 100), errorCount: errors.length };

  const W = MIDTERM_HEADERS.length;
  const sh = ensureSheetWithHeaders_(ss, round.sheet, MIDTERM_HEADERS);
  const n = sh.getLastRow() - 1;
  const rows = n > 0 ? sh.getRange(2, 1, n, W).getValues() : [];
  const at = {};
  rows.forEach(function (r, i) { const id = rStr_(r[0]); if (id) at[id] = i; });
  const now = new Date(), by = who.name || who.email, file = rStr_(p.fileName).slice(0, 120);
  Object.keys(todo).forEach(function (id) {
    if (at[id] === undefined) {
      at[id] = rows.length;
      const blank = []; for (let k = 0; k < W; k++) blank.push("");
      rows.push(blank);
    }
    const r = rows[at[id]], st = byId[id];
    r[0] = id; r[1] = (st.prefix + st.first + (st.last ? " " + st.last : "")).trim(); r[2] = st.room; r[3] = st.no; r[4] = st.email;
    if (kind === "raw") { r[5] = todo[id].v; r[9] = file; r[10] = by; r[11] = now; }
    else { r[7] = todo[id].v; r[12] = by; r[13] = now; }
    const raw = midScore_(r[5], MIDTERM_RAW_MAX), extra = midScore_(r[7], MIDTERM_EXTRA_MAX);
    r[6] = raw === null ? "" : raw / 2;
    r[8] = raw === null || extra === null ? "" : raw / 2 + extra;
  });
  // ตั้งเป็นข้อความก่อนเขียน กันชีตเปลี่ยนห้อง 4/12 เป็นวันที่ และกันชื่อไฟล์ที่ขึ้นต้นด้วย = กลายเป็นสูตร
  sh.getRange(2, 1, rows.length, 5).setNumberFormat("@");
  sh.getRange(2, 10, rows.length, 1).setNumberFormat("@");
  sh.getRange(2, 1, rows.length, W).setValues(rows);
  SpreadsheetApp.flush();
  return { ok: true, saved: Object.keys(todo).length, at: rIso_(now) };
}
/* การมองเห็นของนักเรียน: Script Properties "MIDTERM_GATE" / "MIDTERM_GATE_2" = { "4/12": { by, at } } ห้องที่ไม่มีในนี้ = ปิด (ครูสั่ง 2026-12-28) */
function midtermGateRead_(round) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(round.gate) || "{}") || {}; } catch (_) { return {}; }
}
/** เรียกจาก doPost ซึ่งถือ script lock อยู่แล้ว */
function midtermGateSet_(who, p) {
  const round = midRound_(p.round);
  if (!round) return { ok: false, error: "bad_round" };
  const rooms = (Array.isArray(p.rooms) ? p.rooms : []).map(roomKey_).filter(String);
  if (!rooms.length) return { ok: false, error: "no_rooms" };
  if (!rooms.every(function (r) { return teacherSeesRoom_(who, r); })) return { ok: false, error: "not_your_room" };
  const gate = midtermGateRead_(round);
  rooms.forEach(function (r) {
    if (p.open === true) gate[r] = { by: who.name || who.email, at: new Date().toISOString() };
    else delete gate[r];
  });
  PropertiesService.getScriptProperties().setProperty(round.gate, JSON.stringify(gate));
  return { ok: true, gate: gate };
}
/** คะแนนของนักเรียนเจ้าของบัญชี (ไม่ส่งคะแนนดิบเต็ม 32 ให้นักเรียน) */
function midtermScore_(ss, email) {
  const st = findStudentByEmail_(ss, email);
  if (!st) return { ok: false, error: "not_registered" };
  const out = { ok: true, student: { name: st.name, room: st.room, no: st.no } };
  // ส่งเฉพาะครั้งที่ครูเปิดให้ห้องนี้เห็น: midterm = ครั้งที่ 1, midterm2 = ครั้งที่ 2
  [["1", "midterm"], ["2", "midterm2"]].forEach(function (x) {
    const round = MIDTERM_ROUNDS[x[0]];
    if (!midtermGateRead_(round)[roomKey_(st.room)]) return;
    const m = midtermAll_(ss, round)[st.id] || { raw: null, extra: null, rawAt: "", extraAt: "" };
    const exam = m.raw === null ? null : m.raw / 2;
    out[x[1]] = { exam: exam, extra: m.extra, total: exam === null || m.extra === null ? null : exam + m.extra,
      at: m.rawAt > m.extraAt ? m.rawAt : m.extraAt };
  });
  if (!out.midterm && !out.midterm2) out.closed = true;
  return out;
}

/* ---------- รายงานความก้าวหน้าของฉัน (my-progress.html) — ครูสั่ง 2026-12-28 ----------
   คืนเฉพาะข้อมูลของนักเรียน 1 คน แต่ละส่วนอ่านแยกกัน ถ้าส่วนใดอ่านไม่ได้จะเป็น null และส่วนอื่นยังแสดงได้ */
function myProgress_(ss, email) {
  const st = findStudentByEmail_(ss, email);
  if (!st) return { ok: false, error: "not_registered" };
  const part = function (fn) { try { return fn(); } catch (err) { console.error(err); return null; } };
  const mid = part(function () { return midtermScore_(ss, st.email); });
  return {
    ok: true, progress: true, generatedAt: new Date().toISOString(),
    student: { id: st.id, name: st.name, room: st.room, no: st.no },
    items: part(function () { return myItems_(ss, st.id); }),
    prepost: part(function () { return prePostStatus_(ss, st.email).units; }),
    hot: part(function () { return hotStatus_(ss, st.email).units; }),
    tries: part(function () { return tryStatus_(ss, st.email).items; }),
    games: part(function () { return gamesAll_(ss)[st.email] || {}; }),
    sim: part(function () { return mySim_(ss, st.id); }),
    attendance: part(function () { return myAttendance_(st.id); }),
    midterm: mid && mid.ok ? { m1: mid.midterm || null, m2: mid.midterm2 || null } : null
  };
}
/* ---------- ลำดับการเรียน (assets/js/learning-path.js) — ครูสั่ง 2026-12-28 ----------
   กติกาว่ากิจกรรมใดเปิดอยู่คำนวณในหน้าเว็บ ที่นี่เก็บเฉพาะสิทธิ์ที่ครูอนุญาต
   รหัส: pre-unit1, u1-c1, quiz-unit1, 2.1#1, skip-unit2 (หน่วยที่ 2 ข้ามได้), * (เปิดทุกกิจกรรม) */
const PATH_HEADERS = ["เวลา", "ขอบเขต", "ห้อง/รหัสนักเรียน", "ชื่อ-สกุล", "ห้อง", "รหัสกิจกรรม", "กิจกรรม", "สถานะ", "ครูผู้อนุญาต"];
const PATH_KEY_RE = /^(\*|skip-unit2|pre-unit[12]|quiz-unit[123]|u\d-c\d+|2\.[1-4]#[12])$/;
/** { rooms: { "4/12": { รหัสกิจกรรม: { by, at } } }, students: { รหัสนักเรียน: {...} } } */
function pathGrants_(ss) {
  const out = { rooms: {}, students: {} };
  const sh = ss.getSheetByName(PATH_SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, PATH_HEADERS.length).getValues().forEach(function (r) {
    const isRoom = rStr_(r[1]) === "ห้อง";
    const target = isRoom ? roomKey_(r[2]) : rStr_(r[2]), key = rStr_(r[5]);
    if (!target || !key) return;
    const all = isRoom ? out.rooms : out.students;
    const mine = all[target] = all[target] || {};
    if (rStr_(r[7]) === "อนุญาต") mine[key] = { by: rStr_(r[8]), at: rIso_(r[0]) };
    else delete mine[key];
  });
  return out;
}
/** เรียกจาก doPost ซึ่งถือ script lock อยู่แล้ว: { scope: "room"|"student", targets: [...], key, label, open } */
function pathGrantSet_(ss, who, p) {
  const isRoom = p.scope === "room";
  const key = String(p.key || "");
  if (!PATH_KEY_RE.test(key)) return { ok: false, error: "bad_key" };
  const targets = (Array.isArray(p.targets) ? p.targets : []).map(function (t) { return isRoom ? roomKey_(t) : rStr_(t); }).filter(String);
  if (!targets.length) return { ok: false, error: "no_target" };
  const roster = {};
  if (!isRoom) {
    const rs = ss.getSheetByName(ROSTER_SHEET_NAME);
    if (rs) rs.getDataRange().getValues().slice(1).forEach(function (r) {
      roster[rStr_(r[0])] = { room: roomKey_(r[1]), name: (rStr_(r[3]) + rStr_(r[4]) + " " + rStr_(r[5])).trim() };
    });
    if (!targets.every(function (t) { return roster[t]; })) return { ok: false, error: "not_in_roster" };
  }
  if (!targets.every(function (t) { return teacherSeesRoom_(who, isRoom ? t : roster[t].room); })) return { ok: false, error: "not_your_room" };
  const sh = ensureSheetWithHeaders_(ss, PATH_SHEET_NAME, PATH_HEADERS);
  const now = formatThaiTimestamp_();
  // ใส่ ' นำหน้า กันชีตแปลง 4/12 เป็นวันที่ และกันเลข 0 นำหน้าหาย
  const rows = targets.map(function (t) {
    const st = isRoom ? { room: t, name: "" } : roster[t];
    return [now, isRoom ? "ห้อง" : "นักเรียน", "'" + t, st.name, "'" + st.room, "'" + key, "'" + String(p.label || "").slice(0, 120), p.open === true ? "อนุญาต" : "ยกเลิก", who.name || who.email];
  });
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, PATH_HEADERS.length).setValues(rows);
  SpreadsheetApp.flush();
  return { ok: true, grants: pathGrants_(ss) };
}
function lessonPath_(ss, email) {
  const st = findStudentByEmail_(ss, email);
  if (!st) return { ok: false, error: "not_registered", path: true };
  const items = myItems_(ss, st.id), units = prePostStatus_(ss, st.email).units || {}, g = pathGrants_(ss);
  const keys = Object.keys(items);
  const open = {};
  [g.rooms[roomKey_(st.room)], g.students[st.id]].forEach(function (x) { Object.keys(x || {}).forEach(function (k) { open[k] = 1; }); });
  return {
    ok: true, path: true,
    done: keys.filter(function (k) { return items[k].p; }).concat(Object.keys(units).filter(function (u) { return units[u].pre; }).map(function (u) { return "pre-" + u; })),
    tried: keys.filter(function (k) { return !items[k].p; }),
    open: Object.keys(open)
  };
}
/** { รหัสหัวข้อ: { s, t, p, n, last } } คะแนนสูงสุดจากแท็บสรุปและประวัติทุกครั้ง (แท็บสรุปถูกเขียนทับได้เมื่อนักเรียนเปลี่ยนเครื่อง) */
function myItems_(ss, id) {
  const out = {};
  const put = function (key, s, t, p) {
    const x = out[key] = out[key] || { s: s, t: t, p: false, n: 0, last: "" };
    if (s > x.s) { x.s = s; x.t = t; }
    x.p = x.p || p;
    return x;
  };
  const summary = ss.getSheetByName(SUMMARY_SHEET_NAME);
  if (summary && summary.getLastRow() > 1) {
    summary.getDataRange().getValues().slice(1).forEach(function (r) {
      if (rStr_(r[0]) !== id) return;
      REPORT_ITEM_COLS.forEach(function (ic) { const c = rCell_(r[ic[1]]); if (c) put(ic[0], c.s, c.t, c.p); });
    });
  }
  const logs = ss.getSheetByName(LOG_SHEET_NAME);
  if (logs && logs.getLastRow() > 1) {
    logs.getRange(2, 1, logs.getLastRow() - 1, 9).getValues().forEach(function (r) {
      const tid = rStr_(r[5]);
      if (rStr_(r[1]) !== id || !/^(u\d-c\d+|unit\d)$/.test(tid)) return;
      const x = put(tid.indexOf("unit") === 0 ? "quiz-" + tid : tid, Number(r[6]) || 0, Number(r[7]) || 5, rStr_(r[8]) === "ผ่านเกณฑ์");
      const at = rIso_(r[0]);
      x.n++;
      if (at > x.last) x.last = at;
    });
  }
  return out;
}
/** ห้องทดลอง Arduino: { n: ลองทั้งหมด, done: จำนวนภารกิจที่ผ่าน (ไม่นับซ้ำ) } */
function mySim_(ss, id) {
  const sh = ss.getSheetByName(SIM_LOG_SHEET_NAME), done = {};
  let n = 0;
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues().forEach(function (r) {
      if (rStr_(r[1]) !== id) return;
      n++;
      if (rStr_(r[11]) === "ผ่าน") done[rStr_(r[6]) + "|" + rStr_(r[7])] = 1;
    });
  }
  return { n: n, done: Object.keys(done).length };
}
/** ผลเช็คชื่อของตนเอง (ไม่ส่งหมายเหตุของครู) */
function myAttendance_(id) {
  const out = { total: 0, present: 0, counts: {}, from: "", to: "", other: [] };
  attendanceRows_(attendanceBook_(false)).forEach(function (x) {
    if (x.id !== id) return;
    out.total++;
    out.counts[x.s] = (out.counts[x.s] || 0) + 1;
    if (ATTENDANCE_PRESENT.indexOf(x.s) >= 0) out.present++;
    if (x.s !== "มา") out.other.push({ date: x.date, s: x.s });
    if (!out.from || x.date < out.from) out.from = x.date;
    if (x.date > out.to) out.to = x.date;
  });
  out.other.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  return out;
}

/* ===========================================================================
 * เช็คชื่อเข้าเรียนรายวัน — ครูสั่ง 2026-12-28 ให้เก็บใน Google Sheet แยกไฟล์
 *  - ไฟล์สร้างอัตโนมัติเมื่อเช็คชื่อครั้งแรก ในบัญชีเจ้าของสคริปต์ (Deploy แบบ Execute as: Me)
 *    รหัสไฟล์เก็บใน Script Properties ชื่อ ATTENDANCE_SPREADSHEET_ID
 *  - แท็บ "บันทึกเช็คชื่อ" = ข้อมูลหลัก 1 แถวต่อนักเรียน 1 คนต่อ 1 วัน
 *  - แท็บ "ม.4-12" ฯลฯ = ตารางสรุปของห้อง สร้างใหม่จากข้อมูลหลักทุกครั้งที่บันทึก (อย่าแก้ในแท็บนี้)
 * =========================================================================== */
const ATTENDANCE_FILE_NAME = "CT-M4 เช็คชื่อเข้าเรียน";
const ATTENDANCE_PROP = "ATTENDANCE_SPREADSHEET_ID";
const ATTENDANCE_LOG_NAME = "บันทึกเช็คชื่อ";
const ATTENDANCE_HEADERS = ["วันที่", "ห้อง", "เลขที่", "รหัสนักเรียน", "ชื่อ-สกุล", "สถานะ", "หมายเหตุ", "ผู้เช็คชื่อ", "เวลาบันทึก"];
const ATTENDANCE_STATUS = ["มา", "สาย", "กิจกรรม", "ลาป่วย", "ลากิจ", "ลา", "ขาด"]; // "ลา" = ลาที่ไม่ระบุประเภท มาจากระบบเดิม
const ATTENDANCE_PRESENT = ["มา", "สาย", "กิจกรรม"]; // นับเป็นเวลาเรียน (กิจกรรม = ร่วมกิจกรรมของโรงเรียน ครูสั่ง 2026-12-28)
const ATTENDANCE_MARK = { "มา": "/", "สาย": "ส", "กิจกรรม": "ก", "ลาป่วย": "ป", "ลากิจ": "ล", "ลา": "ลา", "ขาด": "ข" };
const ATTENDANCE_COLOR = { "สาย": "#fef3c7", "กิจกรรม": "#cffafe", "ลาป่วย": "#dbeafe", "ลากิจ": "#e0e7ff", "ลา": "#e2e8f0", "ขาด": "#fecaca" };

/** เปิดไฟล์เช็คชื่อ; ถ้ารหัสไฟล์บันทึกไว้แล้วแต่เปิดไม่ได้ จะแจ้งข้อผิดพลาด ไม่สร้างไฟล์ซ้ำ */
function attendanceBook_(create) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(ATTENDANCE_PROP);
  if (id) return SpreadsheetApp.openById(id);
  if (!create) return null;
  const book = SpreadsheetApp.create(ATTENDANCE_FILE_NAME);
  props.setProperty(ATTENDANCE_PROP, book.getId());
  book.setSpreadsheetTimeZone("Asia/Bangkok");
  book.getSheets()[0].setName(ATTENDANCE_LOG_NAME);
  return book;
}
/** ข้อมูลหลักทุกแถว: [{ row, date, room, no, id, name, s, note, by, at }] */
function attendanceRows_(book) {
  const sh = book && book.getSheetByName(ATTENDANCE_LOG_NAME);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, ATTENDANCE_HEADERS.length).getValues().map(function (r, i) {
    return { row: i + 2, date: rDay_(r[0]), room: roomKey_(r[1]), no: rStr_(r[2]), id: rStr_(r[3]), name: rStr_(r[4]),
      s: rStr_(r[5]), note: rStr_(r[6]), by: rStr_(r[7]), at: rIso_(r[8]) };
  }).filter(function (x) { return x.date && x.room && x.id && ATTENDANCE_STATUS.indexOf(x.s) >= 0; });
}
function attendanceRead_(who, roomRaw) {
  const room = roomKey_(roomRaw);
  if (room && !teacherSeesRoom_(who, room)) return { ok: false, error: "not_your_room" };
  const book = attendanceBook_(false);
  const out = { ok: true, room: room, url: book ? book.getUrl() : "", days: {}, recs: {} };
  attendanceRows_(book).forEach(function (x) {
    if (!teacherSeesRoom_(who, x.room)) return;
    const d = out.days[x.room] = out.days[x.room] || {};
    const m = d[x.date] = d[x.date] || { by: x.by, at: x.at };
    if (x.at > m.at) { m.at = x.at; m.by = x.by; }
    if (x.room === room) (out.recs[x.date] = out.recs[x.date] || {})[x.id] = { s: x.s, note: x.note };
  });
  return out;
}
/** เวลาบันทึกล่าสุดของห้อง+วัน ใช้กันครูสองคนบันทึกทับกัน */
function attendanceStamp_(rows) {
  return rows.reduce(function (a, x) { return x.at > a ? x.at : a; }, "");
}
/** บันทึกทั้งห้องของวันนั้น: ถ้ามีรายการใดผิด จะไม่บันทึกเลย */
function attendanceSave_(ss, who, p) {
  const room = roomKey_(p.room), date = String(p.date || "");
  const input = Array.isArray(p.rows) ? p.rows : [];
  if (!room || !teacherSeesRoom_(who, room)) return { ok: false, error: "not_your_room" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(new Date(date + "T00:00:00Z").getTime())) return { ok: false, error: "bad_date" };
  if (date > Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd")) return { ok: false, error: "future_date" };
  if (!input.length || input.length > 200) return { ok: false, error: "no_rows" };

  const inRoom = {};
  const roster = ss.getSheetByName(ROSTER_SHEET_NAME);
  if (roster && roster.getLastRow() > 1) {
    roster.getRange(2, 1, roster.getLastRow() - 1, 8).getValues().forEach(function (r) {
      const o = rosterRowObj_(r);
      if (o.id && o.active && o.room === room) inRoom[o.id] = o;
    });
  }
  const errors = [], todo = {};
  input.forEach(function (x) {
    const id = rStr_(x && x.id), s = rStr_(x && x.s);
    if (!inRoom[id]) errors.push({ id: id, error: "not_in_roster" });
    else if (ATTENDANCE_STATUS.indexOf(s) < 0) errors.push({ id: id, error: "bad_status" });
    else if (todo[id]) errors.push({ id: id, error: "duplicate" });
    else todo[id] = { s: s, note: rStr_(x.note).replace(/^[=+@-]+/, "").slice(0, 200) };
  });
  if (errors.length) return { ok: false, error: "invalid_rows", errors: errors };

  const book = attendanceBook_(true);
  const old = attendanceRows_(book).filter(function (x) { return x.room === room && x.date === date; });
  const stamp = attendanceStamp_(old);
  if (stamp !== String(p.baseAt || "")) return { ok: false, error: "conflict" };

  const sh = ensureSheetWithHeaders_(book, ATTENDANCE_LOG_NAME, ATTENDANCE_HEADERS);
  // เวลาต้องไม่ซ้ำกับการบันทึกครั้งก่อนในวินาทีเดียวกัน จึงเก็บเป็นข้อความระดับวินาทีและขยับถ้าซ้ำ
  let t = new Date(), now = attendanceTime_(t);
  while (stamp && rIso_(now) <= stamp) { t = new Date(t.getTime() + 1000); now = attendanceTime_(t); }
  const line = function (id) {
    const o = inRoom[id], v = todo[id];
    return [date, room, o.no, id, (o.prefix + o.first + (o.last ? " " + o.last : "")).trim(), v.s, v.note, who.name || who.email, now];
  };
  const ids = Object.keys(todo).sort(function (a, b) { return Number(inRoom[a].no || 0) - Number(inRoom[b].no || 0); });
  const rowOf = {};
  old.forEach(function (x) { rowOf[x.id] = x.row; });
  // แถวเดิมเขียนทับที่เดิม (รวมแถวที่ติดกันเป็นช่วงเดียว) แถวใหม่ต่อท้าย
  const edits = ids.filter(function (id) { return rowOf[id]; }).sort(function (a, b) { return rowOf[a] - rowOf[b]; });
  for (let i = 0; i < edits.length;) {
    let j = i + 1;
    while (j < edits.length && rowOf[edits[j]] === rowOf[edits[j - 1]] + 1) j++;
    attendancePut_(sh, rowOf[edits[i]], edits.slice(i, j).map(line));
    i = j;
  }
  const fresh = ids.filter(function (id) { return !rowOf[id]; });
  if (fresh.length) attendancePut_(sh, 0, fresh.map(line));
  SpreadsheetApp.flush();
  attendanceRoomSheet_(book, room);
  return { ok: true, saved: ids.length, at: rIso_(now), by: who.name || who.email, url: book.getUrl() };
}
function attendanceTime_(d) { return Utilities.formatDate(d, "Asia/Bangkok", "yyyy-MM-dd HH:mm:ss"); }
/** ลบผลเช็คชื่อทั้งวันของห้อง (กรณีเลือกวันผิด) */
function attendanceDelete_(ss, who, p) {
  const room = roomKey_(p.room), date = String(p.date || "");
  if (!room || !teacherSeesRoom_(who, room)) return { ok: false, error: "not_your_room" };
  const book = attendanceBook_(false);
  const old = attendanceRows_(book).filter(function (x) { return x.room === room && x.date === date; });
  if (!old.length) return { ok: false, error: "no_rows" };
  if (attendanceStamp_(old) !== String(p.baseAt || "")) return { ok: false, error: "conflict" };
  const sh = book.getSheetByName(ATTENDANCE_LOG_NAME);
  const rows = old.map(function (x) { return x.row; }).sort(function (a, b) { return b - a; });
  for (let i = 0; i < rows.length;) {
    let j = i + 1;
    while (j < rows.length && rows[j] === rows[j - 1] - 1) j++;
    if (rows[j - 1] === 2 && rows[i] === sh.getMaxRows()) sh.insertRowsAfter(rows[i], 1); // ชีตต้องเหลือแถวที่ไม่ตรึงอย่างน้อย 1 แถว
    sh.deleteRows(rows[j - 1], j - i);
    i = j;
  }
  SpreadsheetApp.flush();
  attendanceRoomSheet_(book, room);
  return { ok: true, deleted: rows.length };
}
/** วันเวลาในระบบเดิม: เซลล์วันที่ หรือข้อความ 16/11/2026 [HH:mm:ss] → "yyyy-MM-dd HH:mm:ss" */
function attendanceOldTime_(v, fallback) {
  if (v instanceof Date) return attendanceTime_(v);
  const t = rStr_(v);
  const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}:\d{2}(?::\d{2})?))?/);
  const p2 = function (x) { return ("0" + x).slice(-2); };
  if (m) { const h = (m[4] || "00:00:00").split(":"); return m[3] + "-" + p2(m[2]) + "-" + p2(m[1]) + " " + p2(h[0]) + ":" + h[1] + ":" + (h[2] || "00"); }
  return /^\d{4}-\d{2}-\d{2}/.test(t) ? (t.replace("T", " ") + " 00:00:00").slice(0, 19) : fallback + " 00:00:00";
}
/**
 * นำเข้าจากระบบเดิม (ครูสั่ง 2026-12-28): อ่านแท็บ Attendance (date, room, student_id, status, note, recorded_by, recorded_at)
 *  - ห้อง+วันที่ที่มีผลเช็คชื่อในไฟล์ใหม่แล้ว จะไม่ทับ จึงกดซ้ำได้เพื่อดึงเฉพาะวันที่เพิ่มมา
 *  - นักเรียนที่รหัสไม่ใช่ห้องนั้น (บันทึกผิดห้อง) และบัญชีทดสอบ จะไม่นำเข้า; ไม่แก้ไขไฟล์เดิม
 */
function attendanceImport_(ss, who, p) {
  const src = String(p.source || "").match(/\/spreadsheets\/d\/([\w-]{20,})/);
  if (!src) return { ok: false, error: "bad_link" };
  let from;
  try { from = SpreadsheetApp.openById(src[1]); } catch (_) { return { ok: false, error: "source_denied" }; }
  const sh = from.getSheetByName("Attendance");
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "source_empty" };
  const table = sh.getDataRange().getValues();
  const shown = sh.getDataRange().getDisplayValues(); // ชีตเดิมเก็บห้อง 4/12 เป็นวันที่ (4 ธ.ค.) จึงใช้ค่าที่แสดง
  const col = {};
  table[0].forEach(function (h, i) { col[rStr_(h)] = i; });
  if (!["date", "room", "student_id", "status"].every(function (k) { return k in col; })) return { ok: false, error: "source_columns" };
  const get = function (r, k) { return k in col ? r[col[k]] : ""; };

  const people = {}, teachers = {};
  const oldList = from.getSheetByName("Students");
  // รายชื่อระบบเดิมใช้เฉพาะคนที่ไม่อยู่ในรายชื่อปัจจุบัน (เช่น ย้ายออก)
  [[oldList, true], [ss.getSheetByName(ROSTER_SHEET_NAME), false]].forEach(function (x) {
    if (!x[0] || x[0].getLastRow() < 2) return;
    x[0].getRange(2, 1, x[0].getLastRow() - 1, 8).getDisplayValues().forEach(function (r) {
      const o = rosterRowObj_(r);
      if (o.id) people[o.id] = { room: o.room, no: o.no, left: x[1], test: o.last === "ทดสอบ", name: (o.prefix + o.first + (o.last ? " " + o.last : "")).trim() };
    });
  });
  const te = ss.getSheetByName(TEACHERS_SHEET_NAME);
  if (te && te.getLastRow() > 1) te.getRange(2, 1, te.getLastRow() - 1, 3).getValues().forEach(function (r) { teachers[rStr_(r[2]).toLowerCase()] = rStr_(r[1]); });

  const book = attendanceBook_(false);
  const have = {};
  attendanceRows_(book).forEach(function (x) { have[x.room + "|" + x.date] = 1; });
  const groups = {}, lines = {}, seen = {};
  table.slice(1).forEach(function (r, i) {
    const date = rDay_(get(r, "date")), room = roomKey_(shown[i + 1][col.room]), id = rStr_(get(r, "student_id")), s = rStr_(get(r, "status"));
    if (!date || !room || !id || !teacherSeesRoom_(who, room)) return;
    const k = room + "|" + date, o = people[id];
    const g = groups[k] = groups[k] || { room: room, date: date, n: 0, skip: have[k] ? "exists" : "", other: {}, bad: [], left: [] };
    if (o && o.test) return;
    if (!o) { g.bad.push({ id: id, error: "not_in_roster" }); return; }
    if (o.room !== room) { g.other[o.room] = (g.other[o.room] || 0) + 1; return; }
    if (ATTENDANCE_STATUS.indexOf(s) < 0) { g.bad.push({ id: id, error: "bad_status", s: s }); return; }
    if (seen[k + "|" + id]) { g.bad.push({ id: id, error: "duplicate" }); return; }
    seen[k + "|" + id] = 1;
    g.n++;
    if (o.left) g.left.push(o.name);
    const mail = rStr_(get(r, "recorded_by")).toLowerCase();
    (lines[k] = lines[k] || []).push([date, room, o.no, id, o.name, s, rStr_(get(r, "note")).replace(/^[=+@-]+/, "").slice(0, 200),
      (teachers[mail] || mail || "ระบบเดิม") + " (ระบบเดิม)", attendanceOldTime_(get(r, "recorded_at"), date)]);
  });
  const list = Object.keys(groups).map(function (k) {
    const g = groups[k];
    if (!g.skip && !g.n) g.skip = Object.keys(g.other).length ? "wrong_room" : "no_rows";
    return g;
  }).sort(function (a, b) { return a.room.localeCompare(b.room, undefined, { numeric: true }) || (a.date < b.date ? -1 : 1); });
  const use = list.filter(function (g) { return !g.skip; });
  const total = use.reduce(function (a, g) { return a + g.n; }, 0);
  if (p.dryRun !== false) return { ok: true, dryRun: true, groups: list, rows: total };
  if (!total) return { ok: false, error: "nothing_new" };

  const all = [];
  use.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.room.localeCompare(b.room, undefined, { numeric: true }); }).forEach(function (g) {
    lines[g.room + "|" + g.date].sort(function (a, b) { return Number(a[2] || 0) - Number(b[2] || 0); }).forEach(function (x) { all.push(x); });
  });
  const target = book || attendanceBook_(true);
  attendancePut_(ensureSheetWithHeaders_(target, ATTENDANCE_LOG_NAME, ATTENDANCE_HEADERS), 0, all);
  SpreadsheetApp.flush();
  const rows = attendanceRows_(target), rooms = {};
  use.forEach(function (g) { rooms[g.room] = 1; });
  Object.keys(rooms).forEach(function (r) { attendanceRoomSheet_(target, r, rows); });
  return { ok: true, saved: total, days: use.length, url: target.getUrl() };
}
/** เขียนหลายแถวแบบข้อความ (row = 0 คือต่อท้าย) */
function attendancePut_(sh, row, lines) {
  const at = row || sh.getLastRow() + 1, last = at + lines.length - 1;
  if (last > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), last - sh.getMaxRows());
  const range = sh.getRange(at, 1, lines.length, ATTENDANCE_HEADERS.length);
  range.setNumberFormat("@"); // กันชีตเปลี่ยน 4/12 เป็นวันที่
  range.setValues(lines);
}
/** ตารางสรุปของห้อง: นักเรียน × วันที่ + จำนวนครั้งแต่ละสถานะ + ร้อยละการเข้าเรียน (มา + สาย + กิจกรรม) */
function attendanceRoomSheet_(book, room, all) {
  const rows = (all || attendanceRows_(book)).filter(function (x) { return x.room === room; });
  const name = "ม." + room.replace("/", "-");
  const sh = book.getSheetByName(name) || book.insertSheet(name);
  const dates = {}, people = {};
  rows.forEach(function (x) {
    dates[x.date] = 1;
    const o = people[x.id] = people[x.id] || { id: x.id, by: {} };
    o.no = x.no; o.name = x.name; o.by[x.date] = x.s;
  });
  const D = Object.keys(dates).sort();
  const P = Object.keys(people).map(function (k) { return people[k]; }).sort(function (a, b) { return Number(a.no || 0) - Number(b.no || 0); });
  const fixed = ["เลขที่", "รหัสนักเรียน", "ชื่อ-สกุล"].concat(ATTENDANCE_STATUS, ["เข้าเรียน (%)"]);
  const W = fixed.length + D.length;
  const thMonth = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  const blank = function (first) { const r = []; for (let i = 0; i < W; i++) r.push(i ? "" : first); return r; };
  const values = [
    blank("เช็คชื่อเข้าเรียน ม." + room + " · เช็คแล้ว " + D.length + " วัน"),
    blank("/ มา · ส สาย · ก กิจกรรมของโรงเรียน · ป ลาป่วย · ล ลากิจ · ลา ลาไม่ระบุประเภท · ข ขาด · ร้อยละนับ มา + สาย + กิจกรรม · ตารางนี้สร้างอัตโนมัติ ให้แก้ผลเช็คชื่อในแอป"),
    fixed.concat(D.map(function (d) { return Number(d.slice(8)) + " " + thMonth[Number(d.slice(5, 7)) - 1] + " " + String(Number(d.slice(0, 4)) + 543).slice(2); }))
  ];
  const colors = values.map(function (_, i) { return blank("").map(function () { return i === 2 ? "#dbeafe" : null; }); });
  P.forEach(function (o) {
    const n = ATTENDANCE_STATUS.map(function (s) { return D.filter(function (d) { return o.by[d] === s; }).length; });
    const all = n.reduce(function (a, b) { return a + b; }, 0);
    const here = ATTENDANCE_STATUS.reduce(function (a, s, i) { return a + (ATTENDANCE_PRESENT.indexOf(s) >= 0 ? n[i] : 0); }, 0);
    const rate = all ? Math.round(here / all * 1000) / 10 : "";
    values.push([o.no, o.id, o.name].concat(n, [rate], D.map(function (d) { return ATTENDANCE_MARK[o.by[d]] || ""; })));
    colors.push(fixed.map(function (_, i) { return i === fixed.length - 1 && rate !== "" && rate < 80 ? "#fecaca" : null; })
      .concat(D.map(function (d) { return ATTENDANCE_COLOR[o.by[d]] || null; })));
  });
  sh.clear();
  if (sh.getMaxColumns() < W) sh.insertColumnsAfter(sh.getMaxColumns(), W - sh.getMaxColumns());
  if (sh.getMaxRows() < values.length) sh.insertRowsAfter(sh.getMaxRows(), values.length - sh.getMaxRows());
  sh.getRange(1, 1, values.length, 3).setNumberFormat("@");
  if (D.length) sh.getRange(1, fixed.length + 1, values.length, D.length).setNumberFormat("@").setHorizontalAlignment("center");
  sh.getRange(1, 1, values.length, W).setValues(values).setBackgrounds(colors);
  sh.getRange(1, 1, 1, W).setFontWeight("bold");
  sh.getRange(3, 1, 1, W).setFontWeight("bold");
  sh.setFrozenRows(3);
  sh.setFrozenColumns(3);
  sh.setColumnWidth(1, 55); sh.setColumnWidth(2, 100); sh.setColumnWidth(3, 210);
}

function prePostStatus_(ss, email) {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean) return { ok: false, error: "missing_email" };
  return { ok: true, units: prePostAll_(ss)[clean] || {} };
}

/** ผลล่าสุดของแต่ละข้อ/ข้อย่อย ของนักเรียน 1 คน: { ok, items: { "u1-c6|1": { verdict, attempts, at } } } */
function tryStatus_(ss, email) {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean) return { ok: false, error: "missing_email" };
  const sh = ss.getSheetByName(TRY_LOG_SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return { ok: true, items: {} };
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, TRY_LOG_HEADERS.length).getValues();
  const items = {};
  rows.forEach(function (r) {
    if (String(r[5]).trim().toLowerCase() !== clean) return;
    const key = String(r[7]) + "|" + String(r[8] || "all");
    const it = items[key] || (items[key] = { verdict: "", attempts: 0, at: "" });
    it.attempts++;
    it.verdict = String(r[10]);
    it.at = r[0] instanceof Date ? r[0].toISOString() : String(r[0]);
  });
  return { ok: true, items: items };
}

/**
 * นับผู้เข้าใช้เว็บ: เพิ่มยอดรายวันใน Visit_Stats และบันทึกผู้ใช้ที่เข้าสู่ระบบใน Visitors
 * คืนค่า { ok, total, today, users, usersToday }
 */
function recordVisit_(ss, doCount, doUser, userRaw) {
  // ใช้ tryLock สั้น ๆ เพื่อไม่ให้การนับผู้เข้าชมไปแย่งคิวกับการบันทึกคะแนน
  // ถ้าคิวแน่น (นักเรียนเข้าพร้อมกันทั้งห้อง) จะข้ามการนับครั้งนั้นไป
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1500)) return { ok: false, error: "busy" };
  try {
    const tz = "Asia/Bangkok";
    const now = new Date();
    const today = Utilities.formatDate(now, tz, "yyyy-MM-dd");

    let stats = ss.getSheetByName(VISIT_STATS_SHEET_NAME);
    if (!stats) {
      stats = ss.insertSheet(VISIT_STATS_SHEET_NAME);
      stats.appendRow(["วันที่", "จำนวนครั้งที่เข้าเว็บ", "จำนวนคนที่เข้าสู่ระบบ"]);
      stats.setFrozenRows(1);
      stats.getRange("A:A").setNumberFormat("@");
    }
    let visitors = ss.getSheetByName(VISITORS_SHEET_NAME);
    if (!visitors) {
      visitors = ss.insertSheet(VISITORS_SHEET_NAME);
      visitors.appendRow(["อีเมล", "เข้าครั้งแรก", "เข้าล่าสุด", "จำนวนครั้ง"]);
      visitors.setFrozenRows(1);
      visitors.getRange("C:C").setNumberFormat("@");
    }

    const user = String(userRaw || "").trim().toLowerCase();
    const validUser = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(user) && user.length <= 120;

    // ผู้ใช้ที่เข้าสู่ระบบ
    const vRows = visitors.getDataRange().getValues();
    if (doUser && validUser) {
      let found = -1;
      for (let i = 1; i < vRows.length; i++) {
        if (String(vRows[i][0]).trim().toLowerCase() === user) { found = i; break; }
      }
      if (found > 0) {
        visitors.getRange(found + 1, 3, 1, 2).setValues([[today, Number(vRows[found][3] || 0) + 1]]);
        vRows[found][2] = today;
      } else {
        visitors.appendRow([user, now, today, 1]);
        vRows.push([user, now, today, 1]);
      }
    }
    let usersToday = 0;
    for (let i = 1; i < vRows.length; i++) {
      const last = vRows[i][2] instanceof Date ? Utilities.formatDate(vRows[i][2], tz, "yyyy-MM-dd") : String(vRows[i][2]);
      if (last === today) usersToday++;
    }
    const users = Math.max(0, vRows.length - 1);

    // ยอดเข้าเว็บรายวัน
    const sRows = stats.getDataRange().getValues();
    let rowIdx = -1;
    let total = 0;
    for (let i = 1; i < sRows.length; i++) {
      const d = sRows[i][0] instanceof Date ? Utilities.formatDate(sRows[i][0], tz, "yyyy-MM-dd") : String(sRows[i][0]);
      total += Number(sRows[i][1] || 0);
      if (d === today) rowIdx = i;
    }
    let todayVisits = rowIdx > 0 ? Number(sRows[rowIdx][1] || 0) : 0;
    if (doCount) {
      todayVisits++;
      total++;
      if (rowIdx > 0) stats.getRange(rowIdx + 1, 2, 1, 2).setValues([[todayVisits, usersToday]]);
      else stats.appendRow([today, todayVisits, usersToday]);
    } else if (doUser && rowIdx > 0) {
      stats.getRange(rowIdx + 1, 3).setValue(usersToday);
    }
    return { ok: true, total: total, today: todayVisits, users: users, usersToday: usersToday };
  } finally {
    lock.releaseLock();
  }
}

/* ===========================================================================
 * รายงานสำหรับครู (ครูสั่ง 2026-12-18: แยกหน้าจอนักเรียน / ครู / ผู้ดูแลระบบ)
 * อ่านอย่างเดียว ไม่แก้ข้อมูลในชีต
 * =========================================================================== */
const REPORT_ITEM_COLS = [
  // [รหัสหัวข้อ, คอลัมน์ (เริ่มที่ 0)] ตาม SUMMARY_HEADERS + EXTRA_HEADERS
  ["u1-c1", 7], ["u1-c2", 8], ["u1-c3", 9], ["u1-c4", 10],
  ["u2-c1", 11], ["u2-c2", 12], ["u2-c3", 13], ["u2-c4", 14],
  ["u3-c1", 15], ["u3-c2", 16], ["u3-c3", 17], ["u3-c4", 18],
  ["quiz-unit1", 19], ["quiz-unit2", 20], ["quiz-unit3", 21],
  ["u1-c5", 23], ["u1-c6", 24], ["u1-c7", 25]
];

function rStr_(v) { return String(v == null ? "" : v).replace(/^'/, "").trim(); }
function rDay_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, "Asia/Bangkok", "yyyy-MM-dd");
  const m = String(v || "").match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[0] : "";
}
function rIso_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, "Asia/Bangkok", "yyyy-MM-dd'T'HH:mm:ss'+07:00'");
  const s = String(v || "").trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (m) return m[1] + "-" + m[2] + "-" + m[3] + "T" + m[4] + ":" + m[5] + ":" + (m[6] || "00") + "+07:00";
  return s;
}
/** "3/5 (ผ่าน)" → {s:3,t:5,p:true} ; "-" → null */
function rCell_(v) {
  const m = String(v || "").match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (!m) return null;
  return { s: Number(m[1]), t: Number(m[2]), p: /ผ่าน/.test(String(v)) && !/ไม่ผ่าน|ยังไม่ผ่าน/.test(String(v)) };
}

function teacherReport_(ss, who) {
  const tz = "Asia/Bangkok";
  const out = { ok: true, teacher: { name: who.name, role: who.role, rooms: who.rooms || [] }, generatedAt: new Date().toISOString(), students: [], logDaily: {}, rooms: [] };
  const byId = {};
  const byEmail = {};
  const roster = ss.getSheetByName(ROSTER_SHEET_NAME);
  if (roster) {
    const rv = roster.getDataRange().getValues();
    for (let i = 1; i < rv.length; i++) {
      const r = rv[i];
      const id = rStr_(r[0]);
      if (!id) continue;
      const active = rStr_(r[7] || "TRUE").toUpperCase() !== "FALSE";
      if (!teacherSeesRoom_(who, r[1])) continue; // ครูเห็นเฉพาะห้องที่สอน
      const st = {
        id: id, room: rStr_(r[1]), no: rStr_(r[2]),
        name: (rStr_(r[3]) + rStr_(r[4]) + (rStr_(r[5]) ? " " + rStr_(r[5]) : "")).trim(),
        email: rStr_(r[6]).toLowerCase(), active: active,
        items: {}, updated: "", visits: 0, firstSeen: "", lastSeen: "",
        attempts: 0, lastAttempt: "", activeDays: 0, sim: { n: 0, pass: 0, last: "" }
      };
      byId[id] = st;
      if (st.email) byEmail[st.email] = st;
      out.students.push(st);
    }
  }
  const summary = ss.getSheetByName(SUMMARY_SHEET_NAME);
  if (summary && summary.getLastRow() > 1) {
    const sv = summary.getDataRange().getValues();
    for (let i = 1; i < sv.length; i++) {
      const st = byId[rStr_(sv[i][0])];
      if (!st) continue;
      REPORT_ITEM_COLS.forEach(function (ic) {
        const c = rCell_(sv[i][ic[1]]);
        if (c) st.items[ic[0]] = c;
      });
      st.updated = rIso_(sv[i][22]);
    }
  }
  const visitors = ss.getSheetByName(VISITORS_SHEET_NAME);
  if (visitors && visitors.getLastRow() > 1) {
    const vv = visitors.getDataRange().getValues();
    for (let i = 1; i < vv.length; i++) {
      const st = byEmail[rStr_(vv[i][0]).toLowerCase()];
      if (!st) continue;
      st.firstSeen = rDay_(vv[i][1]);
      st.lastSeen = rDay_(vv[i][2]);
      st.visits = Number(vv[i][3] || 0);
    }
  }
  const logs = ss.getSheetByName(LOG_SHEET_NAME);
  if (logs && logs.getLastRow() > 1) {
    const lv = logs.getRange(2, 1, logs.getLastRow() - 1, 9).getValues();
    const days = {};
    lv.forEach(function (r) {
      const day = rDay_(r[0]);
      const st = byId[rStr_(r[1])];
      if (!st) return;
      if (day) out.logDaily[day] = (out.logDaily[day] || 0) + 1;
      st.attempts++;
      const iso = rIso_(r[0]);
      if (iso > st.lastAttempt) st.lastAttempt = iso;
      if (day) { days[st.id] = days[st.id] || {}; days[st.id][day] = 1; }
      const tid = rStr_(r[5]);
      if (tid && tid !== "summary") {
        st.tries = st.tries || {};
        st.tries[tid] = (st.tries[tid] || 0) + 1;
        // เคยผ่านแล้ว แม้แท็บสรุปถูกเขียนทับเมื่อนักเรียนเปลี่ยนเครื่อง (ใช้ในหน้าลำดับการเรียน)
        if (rStr_(r[8]) === "ผ่านเกณฑ์") { st.passed = st.passed || {}; st.passed[tid] = 1; }
      }
    });
    Object.keys(days).forEach(function (id) { byId[id].activeDays = Object.keys(days[id]).length; });
  }
  const sim = ss.getSheetByName(SIM_LOG_SHEET_NAME);
  if (sim && sim.getLastRow() > 1) {
    const mv = sim.getRange(2, 1, sim.getLastRow() - 1, 12).getValues();
    mv.forEach(function (r) {
      const st = byId[rStr_(r[1])];
      if (!st) return;
      st.sim.n++;
      if (rStr_(r[11]) === "ผ่าน") st.sim.pass++;
      const iso = rIso_(r[0]);
      if (iso > st.sim.last) st.sim.last = iso;
    });
  }
  const pp = prePostAll_(ss);
  out.students.forEach(function (s) { if (s.email && pp[s.email]) s.prepost = pp[s.email]; });
  const hot = hotAll_(ss);
  out.students.forEach(function (s) { if (s.email && hot[s.email]) s.hot = hot[s.email]; });
  out.hotGate = hotGateRead_();
  out.pathGrants = pathGrants_(ss);
  const games = gamesAll_(ss);
  out.hasGames = true;
  out.students.forEach(function (s) { if (s.email && games[s.email]) s.games = games[s.email]; });
  const mid = midtermAll_(ss, MIDTERM_ROUNDS["1"]), mid2 = midtermAll_(ss, MIDTERM_ROUNDS["2"]);
  const exams = examAll_(ss);
  out.hasExamLog = true;
  out.students.forEach(function (s) { if (s.email && exams[s.email]) s.exam = exams[s.email]; });
  out.hasMidterm = out.hasMidterm2 = out.midtermClearRaw = true; // midtermClearRaw: ลบคะแนนข้อสอบให้ว่างได้
  out.midtermGate = midtermGateRead_(MIDTERM_ROUNDS["1"]);
  out.midtermGate2 = midtermGateRead_(MIDTERM_ROUNDS["2"]);
  out.students.forEach(function (s) { if (mid[s.id]) s.midterm = mid[s.id]; if (mid2[s.id]) s.midterm2 = mid2[s.id]; });
  out.hasAttendance = true;
  out.attendanceStatus = ATTENDANCE_STATUS;
  const rooms = {};
  out.students.forEach(function (s) { if (s.active && s.room) rooms[s.room] = 1; });
  out.rooms = Object.keys(rooms).sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); });
  out.today = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  return out;
}

/** สถิติสำหรับผู้ดูแลระบบ: การเข้าใช้งาน + ปริมาณข้อมูล (จำนวนแถว/เซลล์ของแต่ละแท็บ) */
function adminStats_(ss, who) {
  const tz = "Asia/Bangkok";
  const sheets = ss.getSheets().map(function (sh) {
    const rows = sh.getLastRow(), cols = sh.getLastColumn();
    return { name: sh.getName(), rows: Math.max(0, rows - 1), cols: cols, cells: sh.getMaxRows() * sh.getMaxColumns() };
  });
  const daily = [];
  const stats = ss.getSheetByName(VISIT_STATS_SHEET_NAME);
  if (stats && stats.getLastRow() > 1) {
    stats.getRange(2, 1, stats.getLastRow() - 1, 3).getValues().forEach(function (r) {
      const d = rDay_(r[0]) || rStr_(r[0]);
      if (d) daily.push({ day: d, visits: Number(r[1] || 0), users: Number(r[2] || 0) });
    });
  }
  const teacherEmails = {};
  const tSheet = ss.getSheetByName(TEACHERS_SHEET_NAME);
  let teachers = 0, admins = 0;
  if (tSheet && tSheet.getLastRow() > 1) {
    tSheet.getRange(2, 1, tSheet.getLastRow() - 1, 6).getValues().forEach(function (r) {
      if (!rStr_(r[2]) || rStr_(r[5] || "TRUE").toUpperCase() === "FALSE") return;
      teacherEmails[rStr_(r[2]).toLowerCase()] = 1;
      if (rStr_(r[3]).toLowerCase() === "admin") admins++; else teachers++;
    });
  }
  const studentEmails = {};
  const roomCount = {};
  let students = 0;
  const roster = ss.getSheetByName(ROSTER_SHEET_NAME);
  if (roster && roster.getLastRow() > 1) {
    roster.getRange(2, 1, roster.getLastRow() - 1, 8).getValues().forEach(function (r) {
      if (!rStr_(r[0]) || rStr_(r[7] || "TRUE").toUpperCase() === "FALSE") return;
      students++;
      const room = rStr_(r[1]);
      roomCount[room] = roomCount[room] || { room: room, students: 0, users: 0, visits: 0 };
      roomCount[room].students++;
      if (rStr_(r[6])) studentEmails[rStr_(r[6]).toLowerCase()] = room;
    });
  }
  const today = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  const d7 = Utilities.formatDate(new Date(Date.now() - 6 * 864e5), tz, "yyyy-MM-dd");
  const d30 = Utilities.formatDate(new Date(Date.now() - 29 * 864e5), tz, "yyyy-MM-dd");
  const users = { total: 0, students: 0, teachers: 0, other: 0, active7: 0, active30: 0, today: 0 };
  const visitors = ss.getSheetByName(VISITORS_SHEET_NAME);
  if (visitors && visitors.getLastRow() > 1) {
    visitors.getRange(2, 1, visitors.getLastRow() - 1, 4).getValues().forEach(function (r) {
      const em = rStr_(r[0]).toLowerCase();
      if (!em) return;
      users.total++;
      const last = rDay_(r[2]) || rStr_(r[2]);
      if (teacherEmails[em]) users.teachers++;
      else if (studentEmails[em] != null) {
        users.students++;
        const rc = roomCount[studentEmails[em]];
        if (rc) { rc.users++; rc.visits += Number(r[3] || 0); }
      } else users.other++;
      if (last >= d7) users.active7++;
      if (last >= d30) users.active30++;
      if (last === today) users.today++;
    });
  }
  const logDaily = {};
  const logs = ss.getSheetByName(LOG_SHEET_NAME);
  if (logs && logs.getLastRow() > 1) {
    logs.getRange(2, 1, logs.getLastRow() - 1, 1).getValues().forEach(function (r) {
      const d = rDay_(r[0]);
      if (d) logDaily[d] = (logDaily[d] || 0) + 1;
    });
  }
  return {
    ok: true, admin: who.name, generatedAt: new Date().toISOString(), today: today,
    spreadsheet: { id: SPREADSHEET_ID, name: ss.getName(), url: ss.getUrl(), sheets: sheets },
    visitDaily: daily, logDaily: logDaily, users: users,
    accounts: { students: students, teachers: teachers, admins: admins },
    rooms: Object.keys(roomCount).map(function (k) { return roomCount[k]; })
      .sort(function (a, b) { return a.room.localeCompare(b.room, undefined, { numeric: true }); })
  };
}

/* ==========================================================================
   นำเข้ารายชื่อนักเรียน (แผงผู้ดูแลระบบ) — ครูสั่ง 2026-12-19
   Students_Roster: student_id | room | no | prefix | first_name | last_name | email | active
   ไม่ลบแถวเดิม: นักเรียนที่ย้ายออกตั้ง active = FALSE
   ========================================================================== */
const ROSTER_HEADERS = ["student_id", "room", "no", "prefix", "first_name", "last_name", "email", "active"];
const ROSTER_IMPORT_LOG_SHEET_NAME = "Roster_Import_Log";

function rosterRowObj_(r) {
  return {
    id: String(r[0] == null ? "" : r[0]).replace(/^'/, "").trim(),
    room: roomKey_(r[1]),
    no: String(r[2] == null ? "" : r[2]).replace(/^'/, "").trim(),
    prefix: String(r[3] || "").trim(),
    first: String(r[4] || "").trim(),
    last: String(r[5] || "").trim(),
    email: String(r[6] || "").trim().toLowerCase(),
    active: String(r[7] == null || r[7] === "" ? "TRUE" : r[7]).trim().toUpperCase() !== "FALSE"
  };
}

function rosterExport_(ss) {
  const sh = ss.getSheetByName(ROSTER_SHEET_NAME);
  const rows = [];
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues().forEach(function (r) {
      const o = rosterRowObj_(r);
      if (o.id) rows.push(o);
    });
  }
  const dom = {};
  rows.forEach(function (o) { const m = /@(.+)$/.exec(o.email); if (m) dom[m[1]] = (dom[m[1]] || 0) + 1; });
  const domain = Object.keys(dom).sort(function (a, b) { return dom[b] - dom[a]; })[0] || "";
  const teachers = [];
  const ts = ss.getSheetByName(TEACHERS_SHEET_NAME);
  if (ts && ts.getLastRow() > 1) {
    ts.getRange(2, 1, ts.getLastRow() - 1, Math.max(7, Math.min(ts.getLastColumn(), 7))).getValues().forEach(function (r) {
      if (!String(r[2] || "").trim()) return;
      teachers.push({
        id: String(r[0] || "").trim(), name: String(r[1] || "").trim(), email: String(r[2] || "").trim().toLowerCase(),
        role: String(r[3] || "teacher").trim().toLowerCase(), active: String(r[5] || "TRUE").trim().toUpperCase() !== "FALSE",
        rooms: teacherRooms_(r[6])
      });
    });
  }
  return { ok: true, students: rows, domain: domain, teachers: teachers, generatedAt: new Date().toISOString() };
}

function importRoster_(ss, p, admin) {
  const input = Array.isArray(p.rows) ? p.rows : [];
  if (!input.length) return { ok: false, error: "no_rows" };
  if (input.length > 3000) return { ok: false, error: "too_many_rows" };
  const sh = ensureSheetWithHeaders_(ss, ROSTER_SHEET_NAME, ROSTER_HEADERS);
  const last = sh.getLastRow();
  const cur = last > 1 ? sh.getRange(2, 1, last - 1, 8).getValues() : [];
  const curObj = cur.map(rosterRowObj_);
  const byId = {}, emailOwner = {};
  curObj.forEach(function (o, i) {
    if (o.id) byId[o.id] = i;
    if (o.email) emailOwner[o.email] = o.id;
  });

  const errors = [];
  const seenId = {}, seenEmail = {}, seenSeat = {};
  const clean = [];
  input.forEach(function (x, k) {
    const line = Number(x.line) || k + 2;
    const o = {
      id: String(x.id == null ? "" : x.id).replace(/^'/, "").replace(/\.0+$/, "").trim(),
      room: roomKey_(x.room),
      no: String(x.no == null ? "" : x.no).replace(/^'/, "").replace(/\.0+$/, "").trim(),
      prefix: String(x.prefix || "").trim(),
      first: String(x.first || "").trim(),
      last: String(x.last || "").trim(),
      email: String(x.email || "").trim().toLowerCase(),
      active: !(x.active === false || String(x.active).trim().toUpperCase() === "FALSE")
    };
    const bad = [];
    if (!/^[0-9A-Za-z-]{2,20}$/.test(o.id)) bad.push("รหัสนักเรียนไม่ถูกต้อง");
    if (!/^\d{1,2}\/\d{1,2}$/.test(o.room)) bad.push("ห้องต้องเป็นแบบ 4/12");
    if (!/^\d{1,3}$/.test(o.no)) bad.push("เลขที่ต้องเป็นตัวเลข");
    if (!o.first) bad.push("ไม่มีชื่อ");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) bad.push("อีเมลไม่ถูกต้อง");
    if (o.id && seenId[o.id]) bad.push("รหัสซ้ำกับแถว " + seenId[o.id]);
    if (o.email && seenEmail[o.email]) bad.push("อีเมลซ้ำกับแถว " + seenEmail[o.email]);
    const seat = o.room + "#" + o.no;
    if (o.active && o.room && o.no && seenSeat[seat]) bad.push("ห้อง " + o.room + " เลขที่ " + o.no + " ซ้ำกับแถว " + seenSeat[seat]);
    if (o.email && emailOwner[o.email] && emailOwner[o.email] !== o.id) bad.push("อีเมลนี้เป็นของรหัส " + emailOwner[o.email] + " ในชีตแล้ว");
    if (o.id) seenId[o.id] = line;
    if (o.email) seenEmail[o.email] = line;
    if (o.active && o.room && o.no) seenSeat[seat] = line;
    if (bad.length) errors.push({ line: line, id: o.id, name: (o.prefix + o.first + " " + o.last).trim(), problems: bad });
    else clean.push(o);
  });
  if (errors.length) return { ok: false, error: "invalid_rows", errors: errors.slice(0, 300), errorCount: errors.length };

  const FIELDS = [["room", "ห้อง"], ["no", "เลขที่"], ["prefix", "คำนำหน้า"], ["first", "ชื่อ"], ["last", "นามสกุล"], ["email", "อีเมล"], ["active", "สถานะ"]];
  const added = [], updated = [], deactivated = [];
  let same = 0;
  const inFile = {};
  const fileRooms = {};
  clean.forEach(function (o) {
    inFile[o.id] = 1;
    fileRooms[o.room] = 1;
    const i = byId[o.id];
    if (i == null) { added.push(o); return; }
    const old = curObj[i];
    const changes = [];
    FIELDS.forEach(function (f) {
      if (String(old[f[0]]) !== String(o[f[0]])) changes.push({ field: f[1], from: f[0] === "active" ? (old.active ? "ใช้งาน" : "ปิด") : old[f[0]], to: f[0] === "active" ? (o.active ? "ใช้งาน" : "ปิด") : o[f[0]] });
    });
    if (changes.length) updated.push({ id: o.id, row: i, obj: o, name: (o.prefix + o.first + " " + o.last).trim(), room: o.room, changes: changes });
    else same++;
  });
  if (p.deactivateMissing) {
    curObj.forEach(function (o, i) {
      if (o.id && o.active && fileRooms[o.room] && !inFile[o.id]) deactivated.push({ id: o.id, row: i, name: (o.prefix + o.first + " " + o.last).trim(), room: o.room, no: o.no });
    });
  }
  // เลขที่ชนกับนักเรียนในชีตที่ไม่ได้อยู่ในไฟล์ (เตือนเท่านั้น)
  const warnings = [];
  const deact = {};
  deactivated.forEach(function (d) { deact[d.id] = 1; });
  const seatOwner = {};
  curObj.forEach(function (o) { if (o.id && o.active && !inFile[o.id] && !deact[o.id]) seatOwner[o.room + "#" + o.no] = o; });
  clean.forEach(function (o) {
    const other = o.active && seatOwner[o.room + "#" + o.no];
    if (other) warnings.push("ห้อง " + o.room + " เลขที่ " + o.no + ": " + (o.prefix + o.first) + " ซ้ำกับ " + (other.prefix + other.first) + " (รหัส " + other.id + ") ที่มีอยู่ในชีต");
  });

  const rooms = {};
  const bump = function (room, k) { rooms[room] = rooms[room] || { room: room, added: 0, updated: 0, same: 0, deactivated: 0, total: 0 }; rooms[room][k]++; };
  added.forEach(function (o) { bump(o.room, "added"); });
  updated.forEach(function (u) { bump(u.room, "updated"); });
  clean.forEach(function (o) { bump(o.room, "total"); });
  deactivated.forEach(function (d) { bump(d.room, "deactivated"); });
  Object.keys(rooms).forEach(function (r) { rooms[r].same = rooms[r].total - rooms[r].added - rooms[r].updated; });
  const summary = {
    total: clean.length, added: added.length, updated: updated.length, same: same, deactivated: deactivated.length,
    rooms: Object.keys(rooms).sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); }).map(function (r) { return rooms[r]; }),
    addedList: added.slice(0, 500).map(function (o) { return { id: o.id, room: o.room, no: o.no, name: (o.prefix + o.first + " " + o.last).trim(), email: o.email }; }),
    updatedList: updated.slice(0, 500).map(function (u) { return { id: u.id, room: u.room, name: u.name, changes: u.changes }; }),
    deactivatedList: deactivated.slice(0, 500).map(function (d) { return { id: d.id, room: d.room, no: d.no, name: d.name }; }),
    warnings: warnings.slice(0, 100)
  };
  if (p.dryRun) return { ok: true, dryRun: true, summary: summary };
  if (!added.length && !updated.length && !deactivated.length) return { ok: true, summary: summary };

  const toRow = function (o) { return [o.id, o.room, o.no, o.prefix, o.first, o.last, o.email, o.active ? "TRUE" : "FALSE"]; };
  // เก็บเป็นข้อความ กัน Sheets เปลี่ยน 4/12 เป็นวันที่ และกันเลขศูนย์นำหน้าหาย
  if (updated.length || deactivated.length) {
    updated.forEach(function (u) { cur[u.row] = toRow(u.obj); });
    deactivated.forEach(function (d) { cur[d.row][7] = "FALSE"; });
    const rng = sh.getRange(2, 1, cur.length, 8);
    sh.getRange(2, 1, cur.length, 3).setNumberFormat("@");
    rng.setValues(cur.map(function (r) { return r.map(function (v, j) { return j < 3 ? String(v == null ? "" : v).replace(/^'/, "") : v; }); }));
  }
  if (added.length) {
    const start = sh.getLastRow() + 1;
    sh.getRange(start, 1, added.length, 3).setNumberFormat("@");
    sh.getRange(start, 1, added.length, 8).setValues(added.map(toRow));
  }

  // Student_Summary: เพิ่มแถวให้นักเรียนใหม่ และปรับชื่อ/ห้องของนักเรียนที่แก้ไข
  const sum = ensureSheetWithHeaders_(ss, SUMMARY_SHEET_NAME, SUMMARY_HEADERS);
  const sLast = sum.getLastRow();
  const sVals = sLast > 1 ? sum.getRange(2, 1, sLast - 1, 3).getValues() : [];
  const sIdx = {};
  sVals.forEach(function (r, i) { sIdx[String(r[0]).replace(/^'/, "").trim()] = i; });
  let sChanged = false;
  const newSum = [];
  added.concat(updated.map(function (u) { return u.obj; })).forEach(function (o) {
    const full = (o.prefix + o.first + (o.last ? " " + o.last : "")).trim();
    const i = sIdx[o.id];
    if (i == null) { newSum.push(newSummaryRow_(o.id, full, o.room)); sIdx[o.id] = -1; }
    else if (i >= 0) { sVals[i][1] = full; sVals[i][2] = o.room; sChanged = true; }
  });
  if (sChanged) {
    sum.getRange(2, 3, sVals.length, 1).setNumberFormat("@");
    sum.getRange(2, 1, sVals.length, 3).setValues(sVals);
  }
  if (newSum.length) {
    const st = sum.getLastRow() + 1;
    sum.getRange(st, 1, newSum.length, 1).setNumberFormat("@");
    sum.getRange(st, 3, newSum.length, 1).setNumberFormat("@");
    sum.getRange(st, 1, newSum.length, newSum[0].length).setValues(newSum);
    ensureExtraHeaders_(sum);
  }

  const log = ensureSheetWithHeaders_(ss, ROSTER_IMPORT_LOG_SHEET_NAME, ["เวลา", "ผู้นำเข้า", "ไฟล์", "ห้อง", "เพิ่มใหม่", "แก้ไข", "ปิดการใช้งาน", "ไม่เปลี่ยนแปลง"]);
  log.appendRow([formatThaiTimestamp_(), admin.email, String(p.fileName || "").slice(0, 120),
    summary.rooms.map(function (r) { return r.room; }).join(", "), added.length, updated.length, deactivated.length, same]);
  return { ok: true, summary: summary };
}

function newSummaryRow_(sid, fullName, room) {
  return [
    sid, fullName, room, "0/12", "0/3", "0/75", "0%",
    "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-",
    "-", "-", "-"
  ];
}

/** เพิ่ม/แก้ไขบัญชีครูตามอีเมล (แท็บ Teachers: teacher_id, name, email, role, pin, active, rooms) */
function saveTeacher_(ss, p) {
  const t = p.teacher || {};
  const email = String(t.email || "").trim().toLowerCase();
  const name = String(t.name || "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name) return { ok: false, error: "missing_fields" };
  const role = String(t.role || "teacher").trim().toLowerCase() === "admin" ? "admin" : "teacher";
  const rooms = teacherRooms_(Array.isArray(t.rooms) ? t.rooms.join(",") : t.rooms).join(",");
  const active = t.active === false || String(t.active).toUpperCase() === "FALSE" ? "FALSE" : "TRUE";
  const sh = ensureSheetWithHeaders_(ss, TEACHERS_SHEET_NAME, TEACHERS_HEADERS);
  if (!String(sh.getRange(1, 7).getValue() || "").trim()) sh.getRange(1, 7).setValue("rooms");
  const last = sh.getLastRow();
  const vals = last > 1 ? sh.getRange(2, 1, last - 1, 7).getValues() : [];
  // กันผู้ดูแลระบบปิดหรือลดสิทธิ์ตัวเองจนไม่มี admin เหลือ
  const admins = vals.filter(function (r) { return String(r[3]).trim().toLowerCase() === "admin" && String(r[5] || "TRUE").toUpperCase() !== "FALSE"; });
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][2] || "").trim().toLowerCase() !== email) continue;
    const wasAdmin = String(vals[i][3]).trim().toLowerCase() === "admin" && String(vals[i][5] || "TRUE").toUpperCase() !== "FALSE";
    if (wasAdmin && admins.length <= 1 && (role !== "admin" || active === "FALSE")) return { ok: false, error: "last_admin" };
    sh.getRange(i + 2, 2, 1, 6).setValues([[name, email, role, vals[i][4] || "", active, rooms]]);
    return { ok: true, updated: true };
  }
  const id = "T" + Utilities.formatDate(new Date(), "Asia/Bangkok", "yyMMddHHmmss");
  sh.getRange(last + 1, 1, 1, 7).setValues([[id, name, email, role, "", active, rooms]]);
  return { ok: true, added: true, id: id };
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
