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
 *  - action="addStudent" (Admin only) เพิ่มนักเรียนลง Students_Roster + Student_Summary
 * ============================================================================
 */

const SPREADSHEET_ID = "1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY";
const SUMMARY_SHEET_NAME = "Student_Summary";
const LOG_SHEET_NAME = "Quiz_Logs";
const ROSTER_SHEET_NAME = "Students_Roster";
const TEACHERS_SHEET_NAME = "Teachers";
const VISIT_STATS_SHEET_NAME = "Visit_Stats"; // วันที่ | จำนวนครั้งที่เข้าเว็บ | จำนวนคนที่เข้าสู่ระบบในวันนั้น
const SIM_LOG_SHEET_NAME = "Sim_Lab_Logs";   // ผลห้องทดลอง Arduino จำลอง (ทุกครั้งที่ลอง)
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
  "คุณสามารถตอบคำถามได้ทั้งเนื้อหาในรายวิชานี้ (แนวคิดเชิงคำนวณ, อัลกอริทึม, ผังงาน, รหัสลำลอง, การค้นหาและจัดเรียงข้อมูล, การพัฒนาโครงงาน) " +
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
      summarySheet.appendRow([
        sid, fullName, room, "0/12", "0/3", "0/75", "0%",
        "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-",
        "-", "-", "-"
      ]);
      ensureExtraHeaders_(summarySheet);
      return jsonResponse_({ ok: true, student: { id: sid, name: fullName, room: room, email: email } });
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
    // 03) แกลเลอรีผลงาน
    if (params.action === "showcase") {
      return jsonResponse_(showcaseList_(ss));
    }

    // 00) นับผู้เข้าใช้เว็บ (count=1 นับครั้งเข้าเว็บ+ผู้ใช้, count=u นับเฉพาะผู้ใช้ที่เพิ่งเข้าสู่ระบบ, count=0 อ่านสถิติอย่างเดียว)
    if (params.action === "visit") {
      return jsonResponse_(recordVisit_(ss, params.count === "1", params.count === "1" || params.count === "u", params.user));
    }

    // 04) รายงานครู / สถิติผู้ดูแลระบบ (ต้องแนบ Google ID token ของครู)
    if (params.action === "teacherReport" || params.action === "adminStats") {
      const g = verifyGoogleIdToken_(params.idToken);
      const who = g ? verifyTeacherCredentials_(ss, g.email, "") : null;
      if (!who) return jsonResponse_({ ok: false, error: "teacher_only" });
      if (params.action === "teacherReport") return jsonResponse_(teacherReport_(ss, who));
      if (who.role !== "admin") return jsonResponse_({ ok: false, error: "admin_only" });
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

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
