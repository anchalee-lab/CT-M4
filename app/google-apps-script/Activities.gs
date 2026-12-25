/**
 * CT-M4 แอปรวม — รับคำตอบกิจกรรมย่อย "ระบบสมองกลฝังตัว" (หน่วยที่ 2)
 * ------------------------------------------------------------------
 * ใช้กับ Google Sheet แยก (ไม่ใช่ฐานข้อมูลหลักของเว็บ CT-M4) เพื่อให้ข้อมูลกิจกรรมเติบโตได้ระยะยาว
 * โดยไม่กระทบแท็บ Student_Summary / Quiz_Logs เดิม
 *
 * วิธีติดตั้ง (ครูทำครั้งเดียว)
 *  1) เปิด Google Sheet สำหรับคำตอบกิจกรรมย่อย → ส่วนขยาย → Apps Script
 *  2) วางโค้ดไฟล์นี้ทั้งหมด แล้วบันทึก
 *  3) เลือกฟังก์ชัน setup แล้วกด Run หนึ่งครั้ง (อนุญาตสิทธิ์)
 *  4) Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone → Deploy
 *  5) คัดลอก URL ที่ลงท้ายด้วย /exec ไปใส่ใน app/assets/js/activity-sync.js (ACTIVITY_WEBAPP_URL)
 *  ถ้าแก้โค้ดภายหลัง: Deploy → Manage deployments → ดินสอ → New version → Deploy (URL เดิมใช้ต่อได้)
 *
 * แท็บที่สร้างอัตโนมัติ
 *  - "2.1#1", "2.1#2", ... : 1 แถวต่อการส่ง 1 ครั้ง (ส่งซ้ำได้ ครูใช้แถวล่าสุด) คอลัมน์คำตอบเพิ่มเองตามช่องที่ส่งมา
 *  - "Activity_Summary"    : 1 แถวต่อนักเรียน แสดงเวลาส่งล่าสุดของแต่ละกิจกรรม
 *  - "Project_*"           : โครงงานกลุ่มหน่วยที่ 3 (ดูส่วนท้ายไฟล์)
 */

// (ไม่บังคับ) ใส่รหัสชีตฐานข้อมูลหลัก CT-M4 เพื่อตรวจว่ารหัสนักเรียน/อีเมลอยู่ในแท็บ Students_Roster
// เว้นว่างไว้ = ไม่ตรวจ (บันทึกทุกการส่ง และใส่ "verified" = no)
var ROSTER_SPREADSHEET_ID = "1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY";
// ถ้าว่าง ใช้ชีตที่ผูกกับสคริปต์นี้
// ชีตคำตอบกิจกรรมในบัญชี kru-an@hatyaiwit.ac.th (ย้าย 2026-12-18; ชีตเดิม 1Zlv5ww… ใน Gmail เป็นสำเนาเก่า)
var ACTIVITY_SPREADSHEET_ID = "1LA-M05gyEWzfiFlkvrHGI1ICD5WpNIR_12B138C0_WI";

var BASE_HEADERS = ["timestamp", "student_id", "email", "room", "no", "name", "partner", "verified"];
var SUMMARY_SHEET = "Activity_Summary";
var MAX_CELL = 45000; // Google Sheet จำกัด 50,000 ตัวอักษรต่อช่อง
var TZ = "Asia/Bangkok";

function book_() {
  return ACTIVITY_SPREADSHEET_ID ? SpreadsheetApp.openById(ACTIVITY_SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function setup() {
  var ss = book_();
  summarySheet_(ss);
  ["2.1#1", "2.1#2"].forEach(function (a) { activitySheet_(ss, a); });
  return "ok";
}

function summarySheet_(ss) {
  var sh = ss.getSheetByName(SUMMARY_SHEET);
  if (!sh) {
    sh = ss.insertSheet(SUMMARY_SHEET, 0);
    sh.appendRow(["student_id", "room", "no", "name", "email", "last_update"]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 6).setFontWeight("bold").setBackground("#dbeafe");
  }
  return sh;
}

function activitySheet_(ss, activity) {
  var name = String(activity).replace(/[\[\]\*\?\/\\:]/g, "_").slice(0, 90);
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(BASE_HEADERS);
    sh.setFrozenRows(1);
    sh.setFrozenColumns(6);
    sh.getRange(1, 1, 1, BASE_HEADERS.length).setFontWeight("bold").setBackground("#dcfce7");
  }
  return sh;
}

function clip_(v) {
  var s = v == null ? "" : String(v);
  if (s.length > MAX_CELL) s = s.slice(0, MAX_CELL) + " …(ตัดเกินความยาว)";
  // กันสูตรที่นักเรียนพิมพ์ขึ้นต้นด้วย = + - @
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function verify_(st) {
  if (!ROSTER_SPREADSHEET_ID || !st.id) return "no";
  try {
    var sh = SpreadsheetApp.openById(ROSTER_SPREADSHEET_ID).getSheetByName("Students_Roster");
    if (!sh) return "no";
    var rows = sh.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === String(st.id).trim()) {
        var em = String(rows[i][6] || "").trim().toLowerCase();
        return !em || !st.email || em === String(st.email).trim().toLowerCase() ? "yes" : "email_mismatch";
      }
    }
    return "not_in_roster";
  } catch (e) {
    return "no";
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (String(data.action || "").indexOf("project_") === 0) return json_(projectPost_(data, lock));
    if (data.action === "grade_activity") return json_(gradeActivity_(data, lock));
    if (data.action === "grade_activity_bulk") return json_(gradeActivityBulk_(data, lock));
    if (data.action === "revise_request") return json_(reviseRequest_(data, lock));
    if (data.action === "reviseActivity") return json_(reviseActivity_(data, lock));
    if (String(data.action || "").indexOf("assess_") === 0) return json_(assessPost_(data, lock));
    if (data.action !== "submitActivity") return json_({ ok: false, error: "unknown_action" });
    var activity = String(data.activity || "").trim();
    if (!/^\d+\.\d+#\d+$/.test(activity)) return json_({ ok: false, error: "bad_activity" });
    var st = data.student || {};
    if (!st.name || !st.room) return json_({ ok: false, error: "missing_student" });
    var fields = data.fields || {};
    var verified = verify_(st);

    lock.waitLock(20000);
    var ss = book_();
    var sh = activitySheet_(ss, activity);
    var lastCol = sh.getLastColumn();
    var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
    Object.keys(fields).forEach(function (k) {
      if (headers.indexOf(k) < 0) {
        headers.push(k);
        sh.getRange(1, headers.length).setValue(k).setFontWeight("bold").setBackground("#dcfce7");
      }
    });
    var now = new Date();
    var row = headers.map(function (h) {
      switch (h) {
        case "timestamp": return now;
        case "student_id": return clip_(st.id);
        case "email": return clip_(st.email);
        case "room": return "'" + String(st.room).replace(/^'/, "");
        case "no": return clip_(st.no);
        case "name": return clip_(st.name);
        case "partner": return clip_(st.partner);
        case "verified": return verified;
        default: return Object.prototype.hasOwnProperty.call(fields, h) ? clip_(fields[h]) : "";
      }
    });
    sh.appendRow(row);
    var rowNo = sh.getLastRow();

    // สรุป 1 แถวต่อนักเรียน
    var sum = summarySheet_(ss);
    var sHead = sum.getRange(1, 1, 1, sum.getLastColumn()).getValues()[0].map(String);
    var col = sHead.indexOf(activity) + 1;
    if (!col) {
      col = sHead.length + 1;
      sum.getRange(1, col).setValue(activity).setFontWeight("bold").setBackground("#dbeafe");
    }
    var key = st.id ? String(st.id) : String(st.room) + "-" + String(st.no);
    var ids = sum.getLastRow() > 1 ? sum.getRange(2, 1, sum.getLastRow() - 1, 1).getValues() : [];
    var r = 0;
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).replace(/^'/, "") === key) { r = i + 2; break; }
    if (!r) {
      r = sum.getLastRow() + 1;
      sum.getRange(r, 1, 1, 5).setValues([["'" + key, "'" + String(st.room).replace(/^'/, ""), clip_(st.no), clip_(st.name), clip_(st.email)]]);
    }
    sum.getRange(r, 6).setValue(now);
    sum.getRange(r, col).setValue(now);
    return json_({ ok: true, row: rowNo, verified: verified });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (String(p.action || "").indexOf("project_") === 0) {
    try { return json_(projectGet_(p)); } catch (err) { return json_({ ok: false, error: String(err) }); }
  }
  if (p.action === "teacher_activity_report" || p.action === "teacher_activity_detail" || p.action === "admin_activity_stats") {
    try { return json_(teacherGet_(p)); } catch (err2) { return json_({ ok: false, error: String(err2) }); }
  }
  if (String(p.action || "").indexOf("assess_") === 0) {
    try { return json_(assessGet_(p)); } catch (err5) { return json_({ ok: false, error: String(err5) }); }
  }
  if (p.action === "my_submission") {
    try { return json_(mySubmission_(p)); } catch (err3) { return json_({ ok: false, error: String(err3) }); }
  }
  if (p.action === "status" && p.studentId) {
    var sum = book_().getSheetByName(SUMMARY_SHEET);
    if (!sum || sum.getLastRow() < 2) return json_({ ok: true, submissions: {} });
    var vals = sum.getDataRange().getValues(), head = vals[0];
    for (var i = 1; i < vals.length; i++) {
      if (String(vals[i][0]).replace(/^'/, "") === String(p.studentId)) {
        var out = {};
        for (var c = 6; c < head.length; c++) if (vals[i][c]) out[head[c]] = new Date(vals[i][c]).toISOString();
        var rv = {};
        try { rv = rvPublic_(p.studentId); } catch (e4) {}
        return json_({ ok: true, submissions: out, grades: studentGrades_(p.studentId), revise: rv });
      }
    }
    return json_({ ok: true, submissions: {} });
  }
  return json_({ ok: true, service: "ct-m4-activities", time: Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd HH:mm:ss") });
}

/* ==========================================================================
 * โครงงานกลุ่ม หน่วยที่ 3 (กระบวนการออกแบบเชิงวิศวกรรม) — ครูสั่ง 2026-12-17
 * --------------------------------------------------------------------------
 * นักเรียนทำงานและส่งงานเป็นกลุ่ม: หัวหน้ากลุ่มสร้างกลุ่ม ได้ "รหัสกลุ่ม" ให้เพื่อนในห้องเดียวกันกรอกเข้าร่วม
 * งานส่งของกลุ่ม 5 ชิ้น
 *   proposal = ① ข้อเสนอโครงร่าง (ผลจากขั้นที่ 1–3) ครูต้อง "อนุมัติ" ก่อนจึงส่งชิ้นอื่นได้
 *   build    = ② ชิ้นงาน + แผนงานและการแบ่งหน้าที่ (ขั้นที่ 4)
 *   clip     = ③ คลิปสาธิต แสดงการทดสอบอย่างน้อย 3 กรณี (ขั้นที่ 5–6)
 *   report   = ④ รายงาน 5 บท (ขั้นที่ 6)
 *   expo     = ⑤ นำเสนอในนิทรรศการโครงงานเทคโนโลยี (ขั้นที่ 6)
 * รายบุคคล: บันทึก Logbook (ลงชื่อผู้บันทึก) และประเมินตนเอง/เพื่อนในกลุ่ม
 *
 * แท็บ (สร้างอัตโนมัติ)
 *   Project_Groups      1 แถวต่อกลุ่ม + สถานะงานส่งแต่ละชิ้น (ครูแก้ในชีตได้ เช่น ย้ายสมาชิก/ลบกลุ่ม)
 *   Project_Members     1 แถวต่อสมาชิก (ลบแถว = เอาออกจากกลุ่ม)
 *   Project_Submissions 1 แถวต่อการบันทึก/ส่ง 1 ครั้ง (แถวล่าสุดของกลุ่ม+ชิ้นงาน คือฉบับปัจจุบัน)
 *   Project_Logbook     1 แถวต่อบันทึก
 *   Project_PeerEval    1 แถวต่อการประเมิน 1 คน (ประเมินซ้ำ = ใช้แถวล่าสุด)
 *   Project_Reviews     1 แถวต่อการตรวจ 1 รอบ (ข้อเสนอโครงร่าง: ผล "ผ่าน/ปรับปรุง" + ข้อเสนอแนะ รายหัวข้อ)
 * ไฟล์ที่นักเรียนอัปโหลด (ข้อเสนอโครงร่าง .docx/.pdf) เก็บในโฟลเดอร์ Google Drive ของเจ้าของสคริปต์
 *   → หลังวางโค้ดรุ่นนี้ ให้เลือกฟังก์ชัน setupProjectFolder แล้วกด Run 1 ครั้ง (อนุญาตสิทธิ์ Drive) ก่อน Deploy
 * สถานะงานส่ง: ว่าง = ยังไม่ส่ง | draft = บันทึกร่าง | submitted = ส่งแล้ว รอครูตรวจ | approved = ผ่าน/อนุมัติ | revise = ให้แก้ไข
 * ========================================================================== */

var PROJECT_ITEMS = ["proposal", "build", "clip", "report", "expo"];
// ครูกำหนด 2026-12-18: กลุ่มละ 3 คน ให้มี 4 คนได้เฉพาะเมื่อในห้องเหลือนักเรียนที่ยังไม่มีกลุ่มเพียง 1–2 คน
var PROJECT_MIN_MEMBERS = 3;
var PROJECT_BASE_MEMBERS = 3;
var PROJECT_MAX_MEMBERS = 4;
// Client ID เดียวกับการลงชื่อเข้าใช้ด้วย Google ในแอป (ใช้ตรวจสิทธิ์ครูตอนอนุมัติงาน)
var PROJECT_GOOGLE_CLIENT_ID = "170790815313-4gmmlfmptpijvqeras3ebdgps4oo30na.apps.googleusercontent.com";

var PG_HEAD = ["group_code", "room", "group_name", "project_title", "leader_id", "created_at", "updated_at"];
PROJECT_ITEMS.forEach(function (it) { PG_HEAD.push(it + "_status", it + "_note"); });
var PM_HEAD = ["group_code", "student_id", "email", "room", "no", "name", "role", "joined_at"];
var PS_HEAD = ["timestamp", "group_code", "item", "state", "by_id", "by_name"];
var PL_HEAD = ["timestamp", "group_code", "student_id", "name", "work_date", "did", "problem", "fix", "next", "evidence"];
// ครูสั่ง 2026-12-18: ข้อเสนอโครงร่างใช้แบบฟอร์มของครู (Google Docs) นักเรียนดาวน์โหลดไปกรอกแล้วอัปโหลดกลับ
// ครูตรวจได้หลายรอบ แยกประเมินรายหัวข้อตามแบบฟอร์ม (ผ่าน / ต้องปรับปรุง + ข้อเสนอแนะ) จนผ่านทุกหัวข้อ
var PROPOSAL_CRITERIA = ["title", "background", "objective", "method", "tools", "budget", "plan", "outcome", "references"];
var PROJECT_FILE_MAX = 10 * 1024 * 1024;
var PROJECT_FILE_TYPES = {
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/msword": ".doc"
};
var PR_HEAD = ["timestamp", "group_code", "item", "round", "teacher", "result", "general_note"];
PROPOSAL_CRITERIA.forEach(function (k) { PR_HEAD.push("c_" + k, "n_" + k); });
var PE_HEAD = ["timestamp", "group_code", "rater_id", "rater_name", "target_id", "target_name", "is_self",
  "responsibility", "participation", "communication", "quality", "total", "comment"];

function pSheet_(name, head) {
  var ss = book_();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(head);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, head.length).setFontWeight("bold").setBackground("#ffedd5");
  }
  return sh;
}

function pRows_(sh) {
  var v = sh.getDataRange().getValues();
  var head = v[0].map(String);
  var out = [];
  for (var i = 1; i < v.length; i++) {
    var o = { _row: i + 1 };
    for (var c = 0; c < head.length; c++) o[head[c]] = v[i][c];
    out.push(o);
  }
  return { head: head, rows: out };
}

function pStr_(v) { return String(v == null ? "" : v).replace(/^'/, "").trim(); }
function pIso_(v) { return v instanceof Date ? v.toISOString() : pStr_(v); }

function pSetCell_(sh, head, row, col, val) {
  var c = head.indexOf(col);
  if (c < 0) return;
  sh.getRange(row, c + 1).setValue(val);
}

/** ตรวจว่าผู้ส่งเป็นนักเรียนในรายชื่อ (รหัส + อีเมลตรงกับ Students_Roster) */
function pStudent_(st) {
  st = st || {};
  if (!st.id || !st.email) return null;
  var v = verify_(st);
  if (v === "email_mismatch" || v === "not_in_roster") return null;
  return {
    id: pStr_(st.id), email: pStr_(st.email).toLowerCase(), room: pStr_(st.room),
    no: pStr_(st.no), name: pStr_(st.name)
  };
}

/** ครู: ตรวจ Google ID token แล้วหาอีเมลในแท็บ Teachers ของชีตหลัก */
function pTeacher_(idToken) {
  if (!idToken) return null;
  var resp = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (resp.getResponseCode() !== 200) return null;
  var t = JSON.parse(resp.getContentText() || "{}");
  if (t.aud !== PROJECT_GOOGLE_CLIENT_ID || String(t.email_verified) !== "true") return null;
  if (Number(t.exp || 0) * 1000 < Date.now()) return null;
  var email = String(t.email || "").trim().toLowerCase();
  var sh = SpreadsheetApp.openById(ROSTER_SPREADSHEET_ID).getSheetByName("Teachers");
  if (!sh) return null;
  var rows = sh.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][2] || "").trim().toLowerCase() === email && String(rows[i][5] || "TRUE").toUpperCase() !== "FALSE") {
      return { email: email, name: String(rows[i][1] || ""), role: String(rows[i][3] || "teacher").trim().toLowerCase(),
        rooms: String(rows[i][6] == null ? "" : rows[i][6]).split(/[,;\s]+/).map(pRoomNum_).filter(function (x) { return /\d+\/\d+/.test(x); }) };
    }
  }
  return null;
}

function pRoomKey_(r) { return pStr_(r).replace(/\s/g, ""); }
/** ครูสั่ง 2026-12-18: ครูแต่ละคนเห็น/ตรวจได้เฉพาะห้องที่สอน (แท็บ Teachers คอลัมน์ G rooms; ว่าง = ทุกห้อง, admin เห็นทั้งหมด) */
function pRoomNum_(r) { return pStr_(r).replace(/[^0-9/]/g, ""); }
function pSees_(t, room) {
  if (!t || t.role === "admin" || !t.rooms || !t.rooms.length) return true;
  return t.rooms.indexOf(pRoomNum_(room)) >= 0;
}
/** ห้องของนักเรียนจากงานล่าสุดในกิจกรรม (ไม่พบ = ไม่มีสิทธิ์ ยกเว้นครูที่เห็นทุกห้อง) */
function pSeesStudent_(t, act, studentId) {
  if (!t || t.role === "admin" || !t.rooms || !t.rooms.length) return true;
  var last = rvLastRow_(act, studentId);
  return !!(last && pSees_(t, last.row.room));
}

/** จำนวนนักเรียนในห้อง (ตาม Students_Roster) ที่ยังไม่มีกลุ่ม */
function pUngrouped_(room) {
  var key = pRoomKey_(room);
  var inGroup = {};
  pRows_(pSheet_("Project_Members", PM_HEAD)).rows.forEach(function (m) { inGroup[pStr_(m.student_id)] = true; });
  var sh = SpreadsheetApp.openById(ROSTER_SPREADSHEET_ID).getSheetByName("Students_Roster");
  if (!sh) return -1;
  var rows = sh.getDataRange().getValues(), n = 0, total = 0;
  for (var i = 1; i < rows.length; i++) {
    if (pRoomKey_(rows[i][1]) !== key || String(rows[i][7] || "TRUE").toUpperCase() === "FALSE") continue;
    total++;
    if (!inGroup[pStr_(rows[i][0])]) n++;
  }
  return total ? n : -1; // -1 = หาห้องในรายชื่อไม่พบ (ไม่ตรวจเงื่อนไขคนที่ 4 / การตั้งกลุ่ม)
}

function pMemberOf_(studentId) {
  var m = pRows_(pSheet_("Project_Members", PM_HEAD));
  for (var i = 0; i < m.rows.length; i++) if (pStr_(m.rows[i].student_id) === studentId) return m.rows[i];
  return null;
}

function pGroup_(code) {
  var g = pRows_(pSheet_("Project_Groups", PG_HEAD));
  for (var i = 0; i < g.rows.length; i++) if (pStr_(g.rows[i].group_code) === code) return { sh: pSheet_("Project_Groups", PG_HEAD), head: g.head, row: g.rows[i] };
  return null;
}

function pNewCode_() {
  var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (var n = 0; n < 50; n++) {
    var c = "";
    for (var i = 0; i < 5; i++) c += chars.charAt(Math.floor(Math.random() * chars.length));
    if (!pGroup_(c)) return c;
  }
  throw new Error("code_failed");
}

/** ข้อมูลกลุ่มทั้งหมดที่สมาชิกเห็น */
function pGroupView_(code, viewerId) {
  var g = pGroup_(code);
  if (!g) return null;
  var r = g.row;
  var members = pRows_(pSheet_("Project_Members", PM_HEAD)).rows
    .filter(function (m) { return pStr_(m.group_code) === code; })
    .map(function (m) { return { id: pStr_(m.student_id), name: pStr_(m.name), no: pStr_(m.no), role: pStr_(m.role), leader: pStr_(m.student_id) === pStr_(r.leader_id) }; });
  var items = {};
  PROJECT_ITEMS.forEach(function (it) { items[it] = { status: pStr_(r[it + "_status"]), note: pStr_(r[it + "_note"]), fields: {}, at: "", by: "" }; });
  var subs = pRows_(pSheet_("Project_Submissions", PS_HEAD));
  subs.rows.forEach(function (s) {
    if (pStr_(s.group_code) !== code || !items[pStr_(s.item)]) return;
    var f = {};
    subs.head.forEach(function (h) { if (PS_HEAD.indexOf(h) < 0 && s[h] !== "") f[h] = pStr_(s[h]); });
    var it = items[pStr_(s.item)];
    it.fields = f; it.at = pIso_(s.timestamp); it.by = pStr_(s.by_name); it.state = pStr_(s.state);
  });
  var logs = pRows_(pSheet_("Project_Logbook", PL_HEAD)).rows
    .filter(function (l) { return pStr_(l.group_code) === code; })
    .map(function (l) { return { at: pIso_(l.timestamp), name: pStr_(l.name), date: pStr_(l.work_date), did: pStr_(l.did), problem: pStr_(l.problem), fix: pStr_(l.fix), next: pStr_(l.next), evidence: pStr_(l.evidence) }; });
  // ประวัติการตรวจ (ทุกรอบ)
  var reviews = {};
  PROJECT_ITEMS.forEach(function (it) { reviews[it] = []; });
  pRows_(pSheet_("Project_Reviews", PR_HEAD)).rows.forEach(function (rv) {
    if (pStr_(rv.group_code) !== code || !reviews[pStr_(rv.item)]) return;
    var crit = {};
    PROPOSAL_CRITERIA.forEach(function (k) {
      if (pStr_(rv["c_" + k])) crit[k] = { pass: pStr_(rv["c_" + k]) === "ผ่าน", note: pStr_(rv["n_" + k]) };
    });
    reviews[pStr_(rv.item)].push({ at: pIso_(rv.timestamp), round: Number(rv.round) || 0, teacher: pStr_(rv.teacher), result: pStr_(rv.result), note: pStr_(rv.general_note), criteria: crit });
  });
  // จำนวนรอบที่ส่งแล้วของแต่ละชิ้น
  PROJECT_ITEMS.forEach(function (it) { items[it].round = 0; });
  subs.rows.forEach(function (s2) {
    if (pStr_(s2.group_code) === code && items[pStr_(s2.item)] && pStr_(s2.state) === "submitted") items[pStr_(s2.item)].round++;
  });
  var peerDone = {};
  if (viewerId) {
    pRows_(pSheet_("Project_PeerEval", PE_HEAD)).rows.forEach(function (e) {
      if (pStr_(e.group_code) === code && pStr_(e.rater_id) === viewerId) peerDone[pStr_(e.target_id)] = true;
    });
  }
  return {
    code: code, room: pStr_(r.room), groupName: pStr_(r.group_name), projectTitle: pStr_(r.project_title),
    leaderId: pStr_(r.leader_id), members: members, items: items, reviews: reviews, logbook: logs, peerDone: peerDone,
    minMembers: PROJECT_MIN_MEMBERS, baseMembers: PROJECT_BASE_MEMBERS, maxMembers: PROJECT_MAX_MEMBERS
  };
}

/** โฟลเดอร์เก็บไฟล์ที่นักเรียนอัปโหลด (สร้างครั้งแรกใน Drive ของเจ้าของสคริปต์) */
function pFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("PROJECT_FOLDER_ID");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder("CT-M4 ไฟล์โครงงานกลุ่มของนักเรียน (หน่วยที่ 3)");
  props.setProperty("PROJECT_FOLDER_ID", f.getId());
  return f;
}

/** ครูกด Run ฟังก์ชันนี้ 1 ครั้ง เพื่ออนุญาตให้สคริปต์บันทึกไฟล์ลง Google Drive */
function setupProjectFolder() {
  var f = pFolder_();
  Logger.log("โฟลเดอร์เก็บไฟล์: " + f.getUrl());
  return f.getUrl();
}

function pSaveFile_(file, gc, item, st) {
  var mime = String(file.mimeType || "");
  var ext = PROJECT_FILE_TYPES[mime];
  if (!ext) return { error: "bad_file_type" };
  var bytes;
  try { bytes = Utilities.base64Decode(String(file.base64)); } catch (e) { return { error: "bad_file" }; }
  if (!bytes.length || bytes.length > PROJECT_FILE_MAX) return { error: "file_too_big" };
  var g = pGroup_(gc);
  var name = [pStr_(g.row.room).replace("/", "-"), gc, item, Utilities.formatDate(new Date(), TZ, "yyyyMMdd-HHmm"),
    String(file.name || "file").replace(/[\\\/:*?"<>|]/g, "_").slice(0, 80)].join("_");
  if (name.slice(-ext.length).toLowerCase() !== ext) name += ext;
  try {
    var f = pFolder_().createFile(Utilities.newBlob(bytes, mime, name));
    f.setDescription("อัปโหลดโดย " + st.name + " (" + st.email + ") กลุ่ม " + gc);
    return { url: f.getUrl(), name: name };
  } catch (e2) {
    return { error: "drive_not_authorized" };
  }
}

function projectGet_(p) {
  if (p.action === "project_my") {
    var st = pStudent_({ id: p.studentId, email: p.email });
    if (!st) return { ok: false, error: "not_verified" };
    var m = pMemberOf_(st.id);
    return { ok: true, group: m ? pGroupView_(pStr_(m.group_code), st.id) : null };
  }
  if (p.action === "project_all") {
    var t = pTeacher_(p.idToken);
    if (!t) return { ok: false, error: "teacher_only" };
    var codes = pRows_(pSheet_("Project_Groups", PG_HEAD)).rows.map(function (r) { return pStr_(r.group_code); });
    var evals = pRows_(pSheet_("Project_PeerEval", PE_HEAD)).rows;
    var groups = codes.map(function (c) {
      var v = pGroupView_(c, "");
      if (!pSees_(t, v.room)) return null;
      // ค่าเฉลี่ยคะแนนที่เพื่อนประเมิน (ไม่รวมประเมินตนเอง) และคะแนนประเมินตนเองล่าสุด ต่อสมาชิก
      v.members.forEach(function (mm) {
        var latest = {};
        evals.forEach(function (e) {
          if (pStr_(e.group_code) === c && pStr_(e.target_id) === mm.id) latest[pStr_(e.rater_id)] = e;
        });
        var peers = [], self = "";
        Object.keys(latest).forEach(function (k) {
          if (k === mm.id) self = Number(latest[k].total) || "";
          else peers.push(Number(latest[k].total) || 0);
        });
        mm.peerAvg = peers.length ? Math.round(peers.reduce(function (a, b) { return a + b; }, 0) / peers.length * 10) / 10 : "";
        mm.peerCount = peers.length;
        mm.self = self;
      });
      return v;
    }).filter(Boolean);
    return { ok: true, teacher: t.name, rooms: t.rooms || [], groups: groups };
  }
  return { ok: false, error: "unknown_action" };
}

function projectPost_(data, lock) {
  var a = data.action;
  if (a === "project_review") {
    var t = pTeacher_(data.idToken);
    if (!t) return { ok: false, error: "teacher_only" };
    lock.waitLock(20000);
    var g0 = pGroup_(pStr_(data.code));
    if (!g0) return { ok: false, error: "no_group" };
    if (!pSees_(t, g0.row.room)) return { ok: false, error: "not_your_room" };
    if (PROJECT_ITEMS.indexOf(data.item) < 0) return { ok: false, error: "bad_item" };
    var status = data.status;
    var crit = data.criteria || null;
    if (crit) {
      // ประเมินรายหัวข้อ: ผ่านทุกหัวข้อ = อนุมัติ, มีหัวข้อต้องปรับปรุง = ให้แก้ไข
      var all = PROPOSAL_CRITERIA.every(function (k) { return crit[k] && crit[k].pass === true; });
      var missing = PROPOSAL_CRITERIA.some(function (k) { return !crit[k] || (crit[k].pass !== true && crit[k].pass !== false); });
      if (missing) return { ok: false, error: "criteria_incomplete" };
      status = all ? "approved" : "revise";
    }
    if (["approved", "revise", "submitted"].indexOf(status) < 0) return { ok: false, error: "bad_status" };
    pSetCell_(g0.sh, g0.head, g0.row._row, data.item + "_status", status);
    pSetCell_(g0.sh, g0.head, g0.row._row, data.item + "_note", clip_(data.note || ""));
    if (status !== "submitted") {
      var rounds = pGroupView_(pStr_(g0.row.group_code), "").items[data.item].round;
      var rrow = PR_HEAD.map(function (h) {
        if (h === "timestamp") return new Date();
        if (h === "group_code") return pStr_(g0.row.group_code);
        if (h === "item") return data.item;
        if (h === "round") return rounds;
        if (h === "teacher") return t.name || t.email;
        if (h === "result") return status;
        if (h === "general_note") return clip_(data.note || "");
        if (crit && h.indexOf("c_") === 0) return crit[h.slice(2)].pass ? "ผ่าน" : "ปรับปรุง";
        if (crit && h.indexOf("n_") === 0) return clip_(crit[h.slice(2)].note || "");
        return "";
      });
      pSheet_("Project_Reviews", PR_HEAD).appendRow(rrow);
    }
    pSetCell_(g0.sh, g0.head, g0.row._row, "updated_at", new Date());
    return { ok: true, group: pGroupView_(g0.row.group_code ? pStr_(g0.row.group_code) : "", "") };
  }

  var st = pStudent_(data.student);
  if (!st) return { ok: false, error: "not_verified" };
  lock.waitLock(20000);
  var now = new Date();
  var mine = pMemberOf_(st.id);

  if (a === "project_create") {
    if (mine) return { ok: false, error: "already_in_group", group: pGroupView_(pStr_(mine.group_code), st.id) };
    // ถ้าในห้องเหลือคนไม่มีกลุ่ม (รวมตัวเอง) ไม่ถึง 3 คน ตั้งกลุ่มใหม่ไม่ได้ ให้เข้าร่วมกลุ่มที่มี 3 คนแทน
    var free0 = pUngrouped_(st.room);
    if (free0 >= 0 && free0 < PROJECT_BASE_MEMBERS) return { ok: false, error: "join_existing", ungrouped: free0 };
    var code = pNewCode_();
    var row = PG_HEAD.map(function (h) {
      switch (h) {
        case "group_code": return code;
        case "room": return "'" + st.room;
        case "group_name": return clip_(data.groupName || "");
        case "leader_id": return "'" + st.id;
        case "created_at": case "updated_at": return now;
        default: return "";
      }
    });
    pSheet_("Project_Groups", PG_HEAD).appendRow(row);
    pSheet_("Project_Members", PM_HEAD).appendRow([code, "'" + st.id, st.email, "'" + st.room, st.no, clip_(st.name), "", now]);
    return { ok: true, group: pGroupView_(code, st.id) };
  }

  if (a === "project_join") {
    if (mine) return { ok: false, error: "already_in_group", group: pGroupView_(pStr_(mine.group_code), st.id) };
    var jc = pStr_(data.code).toUpperCase();
    var g = pGroup_(jc);
    if (!g) return { ok: false, error: "no_group" };
    if (pStr_(g.row.room) && st.room && pStr_(g.row.room) !== st.room) return { ok: false, error: "other_room" };
    var view = pGroupView_(jc, st.id);
    if (view.members.length >= PROJECT_MAX_MEMBERS) return { ok: false, error: "group_full" };
    if (view.members.length >= PROJECT_BASE_MEMBERS) {
      // คนที่ 4: อนุญาตเมื่อในห้องเหลือคนไม่มีกลุ่ม (รวมตัวเอง) เพียง 1–2 คน
      var free = pUngrouped_(st.room);
      if (free > 2) return { ok: false, error: "group_full_3", ungrouped: free };
    }
    pSheet_("Project_Members", PM_HEAD).appendRow([jc, "'" + st.id, st.email, "'" + st.room, st.no, clip_(st.name), "", now]);
    return { ok: true, group: pGroupView_(jc, st.id) };
  }

  if (!mine) return { ok: false, error: "no_group" };
  var gc = pStr_(mine.group_code);
  var grp = pGroup_(gc);
  if (!grp) return { ok: false, error: "no_group" };

  if (a === "project_leave") {
    if (pStr_(grp.row.proposal_status) === "approved") return { ok: false, error: "locked_after_approval" };
    pSheet_("Project_Members", PM_HEAD).deleteRow(mine._row);
    var left = pGroupView_(gc, "");
    if (!left.members.length) grp.sh.deleteRow(grp.row._row);
    else if (pStr_(grp.row.leader_id) === st.id) pSetCell_(grp.sh, grp.head, grp.row._row, "leader_id", "'" + left.members[0].id);
    return { ok: true, group: null };
  }

  if (a === "project_team") {
    // ตั้งชื่อกลุ่ม/บทบาทของสมาชิก (ใครในกลุ่มก็แก้ได้ ระบบเก็บค่าล่าสุด)
    if (data.groupName != null) pSetCell_(grp.sh, grp.head, grp.row._row, "group_name", clip_(data.groupName));
    var roles = data.roles || {};
    var msh = pSheet_("Project_Members", PM_HEAD);
    pRows_(msh).rows.forEach(function (m) {
      if (pStr_(m.group_code) === gc && Object.prototype.hasOwnProperty.call(roles, pStr_(m.student_id))) {
        msh.getRange(m._row, PM_HEAD.indexOf("role") + 1).setValue(clip_(roles[pStr_(m.student_id)]));
      }
    });
    pSetCell_(grp.sh, grp.head, grp.row._row, "updated_at", now);
    return { ok: true, group: pGroupView_(gc, st.id) };
  }

  if (a === "project_submit") {
    var item = String(data.item || "");
    if (PROJECT_ITEMS.indexOf(item) < 0) return { ok: false, error: "bad_item" };
    var state = data.state === "submitted" ? "submitted" : "draft";
    if (item !== "proposal" && pStr_(grp.row.proposal_status) !== "approved") return { ok: false, error: "proposal_not_approved" };
    var cur = pStr_(grp.row[item + "_status"]);
    if (cur === "approved") return { ok: false, error: "already_approved" };
    var count = pGroupView_(gc, "").members.length;
    if (state === "submitted" && count < PROJECT_MIN_MEMBERS) return { ok: false, error: "too_few_members" };
    var fields = data.fields || {};
    if (data.file && data.file.base64) {
      var saved = pSaveFile_(data.file, gc, item, st);
      if (saved.error) return { ok: false, error: saved.error };
      fields.file_url = saved.url;
      fields.file_name = saved.name;
    }
    if (item === "proposal" && state === "submitted" && !fields.file_url && !fields.doc_link) return { ok: false, error: "file_required" };
    var ssh = pSheet_("Project_Submissions", PS_HEAD);
    var head = ssh.getRange(1, 1, 1, ssh.getLastColumn()).getValues()[0].map(String);
    Object.keys(fields).forEach(function (k) {
      if (!/^[a-z0-9_]{1,40}$/.test(k)) return;
      if (head.indexOf(k) < 0) {
        head.push(k);
        ssh.getRange(1, head.length).setValue(k).setFontWeight("bold").setBackground("#ffedd5");
      }
    });
    ssh.appendRow(head.map(function (h) {
      switch (h) {
        case "timestamp": return now;
        case "group_code": return gc;
        case "item": return item;
        case "state": return state;
        case "by_id": return "'" + st.id;
        case "by_name": return clip_(st.name);
        default: return Object.prototype.hasOwnProperty.call(fields, h) ? clip_(fields[h]) : "";
      }
    }));
    if (state === "submitted" || cur === "" || cur === "draft") pSetCell_(grp.sh, grp.head, grp.row._row, item + "_status", state === "submitted" ? "submitted" : (cur === "revise" ? "revise" : "draft"));
    if (item === "proposal" && fields.title) pSetCell_(grp.sh, grp.head, grp.row._row, "project_title", clip_(fields.title));
    pSetCell_(grp.sh, grp.head, grp.row._row, "updated_at", now);
    return { ok: true, group: pGroupView_(gc, st.id) };
  }

  if (a === "project_log") {
    var l = data.log || {};
    if (!pStr_(l.did)) return { ok: false, error: "empty_log" };
    pSheet_("Project_Logbook", PL_HEAD).appendRow([now, gc, "'" + st.id, clip_(st.name), clip_(l.date), clip_(l.did), clip_(l.problem), clip_(l.fix), clip_(l.next), clip_(l.evidence)]);
    return { ok: true, group: pGroupView_(gc, st.id) };
  }

  if (a === "project_peer") {
    var list = data.evals || [];
    var members = pGroupView_(gc, "").members;
    var esh = pSheet_("Project_PeerEval", PE_HEAD);
    list.forEach(function (ev) {
      var tgt = members.filter(function (m) { return m.id === pStr_(ev.targetId); })[0];
      if (!tgt) return;
      var sc = ["responsibility", "participation", "communication", "quality"].map(function (k) {
        var n = Math.round(Number(ev[k]) || 0); return n >= 1 && n <= 4 ? n : 0;
      });
      if (sc.indexOf(0) >= 0) return;
      esh.appendRow([now, gc, "'" + st.id, clip_(st.name), "'" + tgt.id, clip_(tgt.name), tgt.id === st.id ? "TRUE" : "FALSE",
        sc[0], sc[1], sc[2], sc[3], sc[0] + sc[1] + sc[2] + sc[3], clip_(ev.comment || "")]);
    });
    return { ok: true, group: pGroupView_(gc, st.id) };
  }

  return { ok: false, error: "unknown_action" };
}


/* ==========================================================================
 * รายงานสำหรับครู / ผู้ดูแลระบบ (ครูสั่ง 2026-12-18: แยกหน้าจอนักเรียน ครู admin)
 * --------------------------------------------------------------------------
 *  GET  action=teacher_activity_report&idToken=…   สรุปการส่งกิจกรรม 2.x#n ทุกคน (ฉบับล่าสุด + จำนวนครั้ง) + ผลการตรวจของครู
 *  GET  action=teacher_activity_detail&idToken=…&activity=2.1#1&studentId=…   คำตอบฉบับล่าสุดเต็ม (สำหรับตรวจ)
 *  POST action=grade_activity {idToken, activity, studentId, name, room, score, max, note}  บันทึกผลการตรวจ (แท็บ Activity_Grades)
 *  GET  action=admin_activity_stats&idToken=…      ปริมาณข้อมูลในชีตนี้ + ไฟล์ที่นักเรียนอัปโหลด (admin เท่านั้น)
 * ========================================================================== */
var AG_HEAD = ["timestamp", "activity", "student_id", "name", "room", "score", "max", "note", "teacher"];
var REPORT_KEEP = ["mode", "gameTotal", "video", "photo", "wokwi", "tinkercad", "partner", "verified", "ai_score", "review", "ai_feedback", "ai_detail", "auto_flags", "revision_round", "revised_parts"];

function isActivitySheet_(name) { return /^\d+\.\d+#\d+$/.test(name); }
function aKey_(row) {
  var id = pStr_(row.student_id);
  return id || (pStr_(row.room) + "-" + pStr_(row.no));
}

function teacherGet_(p) {
  var t = pTeacher_(p.idToken);
  if (!t) return { ok: false, error: "teacher_only" };
  var ss = book_();
  if (p.action === "teacher_activity_report") {
    var acts = {};
    ss.getSheets().forEach(function (sh) {
      var name = sh.getName();
      if (!isActivitySheet_(name) || sh.getLastRow() < 2) return;
      var data = pRows_(sh);
      var per = {};
      data.rows.forEach(function (r) {
        var k = aKey_(r);
        if (!k || !pSees_(t, r.room)) return;
        var cur = per[k] || (per[k] = { n: 0 });
        cur.n++;
        cur.at = pIso_(r.timestamp);
        cur.row = r._row;
        cur.id = pStr_(r.student_id); cur.room = pStr_(r.room); cur.no = pStr_(r.no); cur.name = pStr_(r.name);
        REPORT_KEEP.forEach(function (f) { if (r[f] !== undefined && r[f] !== "") cur[f] = pStr_(r[f]).slice(0, f === "ai_feedback" ? 800 : 300); else delete cur[f]; });
      });
      acts[name] = per;
    });
    var mine = {}; // คีย์ act|id ที่ครูคนนี้เห็น
    Object.keys(acts).forEach(function (a) { Object.keys(acts[a]).forEach(function (k) { mine[a + "|" + k] = 1; }); });
    var grades = {};
    var gsh = ss.getSheetByName("Activity_Grades");
    if (gsh && gsh.getLastRow() > 1) {
      pRows_(gsh).rows.forEach(function (g) {
        if (!mine[pStr_(g.activity) + "|" + pStr_(g.student_id)]) return;
        grades[pStr_(g.activity) + "|" + pStr_(g.student_id)] = {
          score: g.score === "" ? "" : Number(g.score), max: Number(g.max) || "", note: pStr_(g.note), by: pStr_(g.teacher), at: pIso_(g.timestamp)
        };
      });
    }
    var revise = {};
    var rq = ss.getSheetByName("Activity_Revise");
    if (rq && rq.getLastRow() > 1) {
      pRows_(rq).rows.forEach(function (q) {
        var k = pStr_(q.activity) + "|" + pStr_(q.student_id);
        if (!mine[k]) return;
        var o = revise[k] || (revise[k] = { used: 0, max: REVISE_MAX, pending: null });
        if (pStr_(q.state) === "submitted") { o.used++; o.lastAt = pIso_(q.submitted_at) || pIso_(q.timestamp); }
        o.pending = pStr_(q.state) === "requested" ? { round: Number(q.round) || 1, parts: pStr_(q.parts).split(",").filter(Boolean), note: pStr_(q.note), at: pIso_(q.timestamp) } : null;
      });
    }
    return { ok: true, teacher: t.name, rooms: t.rooms || [], activities: acts, grades: grades, revise: revise };
  }
  if (p.action === "teacher_activity_detail") {
    var act = String(p.activity || "");
    if (!isActivitySheet_(act)) return { ok: false, error: "bad_activity" };
    var sh2 = ss.getSheetByName(act);
    if (!sh2) return { ok: true, found: false };
    var d = pRows_(sh2), last = null;
    d.rows.forEach(function (r) { if (aKey_(r) === String(p.studentId || "")) last = r; });
    if (!last) return { ok: true, found: false };
    if (!pSees_(t, last.room)) return { ok: false, error: "not_your_room" };
    var fields = {};
    d.head.forEach(function (h) { if (h && last[h] !== "" && last[h] != null) fields[h] = h === "timestamp" ? pIso_(last[h]) : pStr_(last[h]); });
    var prev = null;
    var fromRow = Number(pStr_(last.revised_from_row));
    if (fromRow) d.rows.forEach(function (r) { if (r._row === fromRow) { prev = {}; Object.keys(rvParts_(act)).forEach(function (k) { prev[k] = pStr_(r[k]); }); prev._score = pStr_(r.ai_score); } });
    var hist = [];
    var gsh2 = ss.getSheetByName("Activity_Grades");
    if (gsh2 && gsh2.getLastRow() > 1) pRows_(gsh2).rows.forEach(function (g) {
      if (pStr_(g.activity) === act && pStr_(g.student_id) === String(p.studentId)) hist.push({ score: pStr_(g.score), max: pStr_(g.max), note: pStr_(g.note), by: pStr_(g.teacher), at: pIso_(g.timestamp) });
    });
    var rvs = null;
    try { rvs = rvPublic_(p.studentId)[act] || { used: 0, max: REVISE_MAX, pending: null }; } catch (e5) {}
    return { ok: true, found: true, fields: fields, order: d.head, prev: prev, history: hist, revise: rvs, parts: rvParts_(act) };
  }
  if (p.action === "admin_activity_stats") {
    if (t.role !== "admin") return { ok: false, error: "admin_only" };
    var sheets = ss.getSheets().map(function (sh) {
      return { name: sh.getName(), rows: Math.max(0, sh.getLastRow() - 1), cols: sh.getLastColumn(), cells: sh.getMaxRows() * sh.getMaxColumns() };
    });
    var files = { count: 0, bytes: 0, folder: "" };
    try {
      var fid = PropertiesService.getScriptProperties().getProperty("PROJECT_FOLDER_ID");
      if (fid) {
        var folder = DriveApp.getFolderById(fid);
        files.folder = folder.getUrl();
        var it = folder.getFiles();
        while (it.hasNext() && files.count < 5000) { var f = it.next(); files.count++; files.bytes += f.getSize(); }
      }
    } catch (e) { files.error = "no_drive_access"; }
    return { ok: true, spreadsheet: { id: ss.getId(), name: ss.getName(), url: ss.getUrl(), sheets: sheets }, files: files };
  }
  return { ok: false, error: "unknown_action" };
}

/** ครูยืนยันคะแนนหลายงานพร้อมกัน (เช่น คะแนนจาก AI ของงานที่ "ผ่านเกณฑ์") */
/** ผลตรวจที่ครูยืนยันแล้ว (ล่าสุดต่อกิจกรรม) ให้นักเรียนเห็นคะแนนและข้อเสนอแนะ */
function studentGrades_(studentId) {
  var out = {};
  try {
    var sh = book_().getSheetByName("Activity_Grades");
    if (!sh || sh.getLastRow() < 2) return out;
    pRows_(sh).rows.forEach(function (g) {
      if (pStr_(g.student_id) !== String(studentId) || g.score === "") return;
      out[pStr_(g.activity)] = { score: Number(g.score), max: Number(g.max) || 10, note: pStr_(g.note), at: pIso_(g.timestamp) };
    });
  } catch (e) {}
  return out;
}

function gradeActivityBulk_(data, lock) {
  var t = pTeacher_(data.idToken);
  if (!t) return { ok: false, error: "teacher_only" };
  var items = (data.items || []).slice(0, 400), out = [], now = new Date();
  items.forEach(function (it) {
    var act = String(it.activity || ""), sc = Number(it.score);
    if (!isActivitySheet_(act) || !it.studentId || isNaN(sc) || sc < 0 || sc > 1000) return;
    if (!pSeesStudent_(t, act, it.studentId)) return;
    out.push([now, act, "'" + pStr_(it.studentId), clip_(it.name), "'" + pStr_(it.room), sc, Number(it.max) || 10,
      clip_(String(it.note || "").slice(0, 2000)), (t.name || t.email) + " (ยืนยันผล AI)"]);
  });
  if (!out.length) return { ok: false, error: "no_items" };
  lock.waitLock(20000);
  var sh = pSheet_("Activity_Grades", AG_HEAD);
  sh.getRange(sh.getLastRow() + 1, 1, out.length, out[0].length).setValues(out);
  return { ok: true, saved: out.length, at: now.toISOString(), by: (t.name || t.email) + " (ยืนยันผล AI)" };
}

function gradeActivity_(data, lock) {
  var t = pTeacher_(data.idToken);
  if (!t) return { ok: false, error: "teacher_only" };
  var act = String(data.activity || "");
  if (!isActivitySheet_(act) || !data.studentId) return { ok: false, error: "bad_request" };
  var score = data.score === "" || data.score == null ? "" : Number(data.score);
  if (score !== "" && (isNaN(score) || score < 0 || score > 1000)) return { ok: false, error: "bad_score" };
  if (!pSeesStudent_(t, act, data.studentId)) return { ok: false, error: "not_your_room" };
  lock.waitLock(20000);
  var sh = pSheet_("Activity_Grades", AG_HEAD);
  sh.appendRow([new Date(), act, "'" + pStr_(data.studentId), clip_(data.name), "'" + pStr_(data.room), score,
    Number(data.max) || 10, clip_(String(data.note || "").slice(0, 2000)), t.name || t.email]);
  return { ok: true, at: new Date().toISOString(), by: t.name || t.email };
}

/* ==========================================================================
 * ตรวจคำตอบกิจกรรม #1 อัตโนมัติ (ครูสั่ง 2026-12-18)
 * --------------------------------------------------------------------------
 * ทำงานเป็นรอบทุก 10 นาที (Trigger) ตรวจแถวที่ยังไม่ได้ตรวจในแท็บ 2.1#1, 2.2#1, 2.3#1, 2.4#1
 *   1) ตรวจตามกฎ: ช่องว่าง/สั้นเกิน ตัวอักษรมั่ว คำตอบไม่เกี่ยวกับสถานการณ์ ช่องที่ตอบซ้ำกัน
 *      ข้อความยาวผิดปกติหรือมีร่องรอยคัดลอก ลิงก์งานจำลอง และการวางข้อความยาว (จากหน้ากิจกรรม)
 *   2) เทียบความคล้ายกับคำตอบของนักเรียนคนอื่นในกิจกรรมเดียวกัน (ไม่นับเพื่อนคู่)
 *   3) ให้ Gemini ตรวจตามรูบริก 5 ด้าน ด้านละ 2 คะแนน (เต็ม 10) และเขียนคำแนะนำถึงนักเรียน
 *      ส่งเฉพาะคำตอบ ไม่ส่งชื่อ อีเมล หรือรหัสนักเรียน
 *   ผลลงคอลัมน์ auto_flags, similar_to, ai_score, ai_detail, ai_feedback, review, graded_at
 *   review = "ผ่านเกณฑ์" หรือ "ควรดู: เหตุผล" ครูยืนยันคะแนนในหน้าครู (แท็บ Activity_Grades) นักเรียนจึงเห็นผล
 *
 * ตั้งค่าครั้งเดียว
 *   1) Project Settings (รูปเฟือง) → Script Properties → Add script property
 *      GEMINI_API_KEY = (API key ของครู)   (ไม่ต้องใส่ในโค้ด)
 *      GEMINI_MODEL   = gemini-3.5-flash-lite   (ไม่บังคับ)
 *   2) เลือกฟังก์ชัน setupAutoGrade แล้วกด Run (อนุญาตสิทธิ์ "เชื่อมต่อบริการภายนอก")
 *   ตรวจใหม่ทั้งแถว: ลบค่าในคอลัมน์ graded_at ของแถวนั้น รอบถัดไปจะตรวจให้ใหม่
 * ========================================================================== */
var AUTO_GRADE_ACTS = ["2.1#1", "2.2#1", "2.3#1", "2.4#1", "2.1#2", "2.2#2", "2.3#2", "2.4#2"];
function agIsP2_(act) { return /#2$/.test(String(act)); }
var AUTO_COLS = ["auto_flags", "similar_to", "ai_score", "ai_detail", "ai_feedback", "review", "graded_at"];
var GEMINI_MODEL_DEFAULT = "gemini-3.5-flash-lite";
var GEMINI_FALLBACK = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.5-flash"];
var AUTO_PER_RUN_MS = 4.5 * 60 * 1000;
var SIMILAR_MIN = 0.72;

var AG_SCENARIO = {
  "2.1#1": {
    title: "ระบบไฟส่องสว่างอัตโนมัติ",
    brief: "ห้องเรียนเปิดไฟทิ้งไว้แม้แสงสว่างเพียงพอ ทำให้เปลืองไฟ ให้ออกแบบระบบด้วย Arduino Uno + LDR (เซนเซอร์วัดแสง) + LED จำลองใน Tinkercad: ค่าแสงจาก LDR น้อยกว่าเกณฑ์ (เช่น 500) ให้ LED ติด ไม่เช่นนั้นให้ดับ",
    io: "Input = ค่าความสว่างจาก LDR; Process = เปรียบเทียบกับค่าเกณฑ์; Output = เปิด/ปิด LED",
    words1: ["แสง", "สว่าง", "มืด", "LDR"], words2: ["LDR", "ตัวต้านทานปรับค่าตามแสง", "photoresistor", "เซนเซอร์แสง", "light"],
    link: /tinkercad\.com|wokwi\.com/i
  },
  "2.2#1": {
    title: "ระบบแจ้งเตือนอุณหภูมิห้องเรียน",
    brief: "ช่วงบ่ายห้องเรียนร้อน นักเรียนขาดสมาธิ ให้ออกแบบระบบด้วย Arduino Uno + DHT22 (ขา 2) + LED แดง (ขา 9) / LED เขียว (ขา 8) จำลองใน Wokwi: อุณหภูมิสูงกว่าเกณฑ์ 30 °C ให้ LED แดงติด ไม่เช่นนั้นให้ LED เขียวติด",
    io: "Input = อุณหภูมิจาก DHT22 (°C); Process = เปรียบเทียบกับ 30 °C; Output = LED แดง/เขียว",
    words1: ["อุณหภูมิ", "ร้อน", "องศา", "°C", "DHT"], words2: ["DHT"],
    link: /wokwi\.com/i
  },
  "2.3#1": {
    title: "ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย",
    brief: "มีคนเข้าใกล้พื้นที่อันตรายโดยไม่รู้ตัว ให้ออกแบบระบบด้วย Arduino Uno + HC-SR04 (Trig 9, Echo 10) + LED (12) + Buzzer (8) จำลองใน Wokwi: ระยะน้อยกว่า 50 cm ให้ LED ติดและ Buzzer ดัง ไม่เช่นนั้นให้ดับ/เงียบ",
    io: "Input = ระยะทางจาก HC-SR04 (cm); Process = เปรียบเทียบกับ 50 cm; Output = LED + Buzzer",
    words1: ["ระยะ", "ใกล้", "ห่าง", "cm", "ซม", "อัลตรา", "HC-SR04", "SR04"], words2: ["HC-SR04", "SR04", "อัลตรา", "ultrasonic"],
    link: /wokwi\.com/i
  },
  "2.4#1": {
    title: "ระบบช่วยจอดรถในพื้นที่จำกัด",
    brief: "จอดรถในพื้นที่แคบกะระยะยาก ให้ออกแบบระบบด้วย Arduino Uno + HC-SR04 + LED เขียว (5) เหลือง (6) แดง (7) จำลองใน Wokwi: ระยะมากกว่า 100 cm เขียว, 50–100 cm เหลือง, 20–49 cm แดง, น้อยกว่า 20 cm แดงกะพริบ/เตือนให้หยุด",
    io: "Input = ระยะทางจาก HC-SR04 (cm); Process = เปรียบเทียบหลายช่วงระยะ; Output = LED 3 สี",
    words1: ["ระยะ", "จอด", "ห่าง", "cm", "ซม", "อัลตรา", "HC-SR04", "SR04"], words2: ["HC-SR04", "SR04", "อัลตรา", "ultrasonic"],
    link: /wokwi\.com/i
  }
};
var AG_PARTS = [["step1", "ขั้นที่ 1 วิเคราะห์ปัญหา"], ["step2", "ขั้นที่ 2 สืบค้นด้วย AI"], ["step3", "ขั้นที่ 3 วางแผน/อัลกอริทึม"],
  ["step4", "ขั้นที่ 4 จำลองและทดสอบ"], ["conclusion", "บทสรุป"]];
/* ครั้งที่ 2 (ครูเลือก A+B+C 2026-12-18): ต่อวงจรจริง ทดสอบ ปรับปรุง สะท้อนคิด ต่อยอด
   ช่องที่ 3 = true คือคำตอบเขียนเองของนักเรียน (ตรวจความสมบูรณ์) ส่วน part1/part2 เป็นข้อความที่หน้ากิจกรรมสรุปให้ */
var AG_PARTS2 = [["part1", "ขั้นที่ 4 ต่อวงจรจริง", false], ["part2", "ขั้นที่ 4 ผลการทดสอบ", false], ["extraTest", "ขั้นที่ 5 ทดสอบเพิ่มเติม/ปรับปรุง", true],
  ["reflect", "ขั้นที่ 5 สะท้อนคิด", true], ["ideas", "แนวคิดต่อยอดสู่โครงงาน", true]];
var AG_HW2 = {
  "2.1#2": "ต่อวงจรจริงบนบอร์ด: ครั้งแรกทดลอง LED กะพริบ แล้วต่อ LDR วัดแสง ทดสอบในที่มืด/สว่าง ให้ LED ติดเมื่อค่าแสงต่ำกว่าเกณฑ์",
  "2.2#2": "ต่อวงจรจริงด้วย DHT11 (แทน DHT22 ในการจำลอง) ขา 2, LED แดงขา 9 เขียวขา 8 ตั้ง TEMP_LIMIT เอง ทดสอบกับอุณหภูมิจริง",
  "2.3#2": "ต่อวงจรจริง HC-SR04 (Trig 9, Echo 10) LED ขา 12 Buzzer ขา 8 ทดสอบระยะใกล้/ไกลกว่า 50 cm",
  "2.4#2": "ต่อวงจรจริง HC-SR04 + LED เขียว 5 เหลือง 6 แดง 7 ทดสอบหลายช่วงระยะ (>100, 50–100, 20–49, <20 cm)"
};
function agParts_(act) { return agIsP2_(act) ? AG_PARTS2 : AG_PARTS; }

/** กดรันครั้งเดียว: ตรวจ key สร้าง Trigger ทุก 10 นาที แล้วตรวจรอบแรกทันที */
function setupAutoGrade() {
  var key = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
  if (!key) throw new Error("ยังไม่ได้ตั้ง GEMINI_API_KEY: Project Settings → Script Properties → Add script property");
  var test = agGemini_("ตอบเป็น JSON {\"ok\":true}", null);
  if (!test || test.ok !== true) throw new Error("เรียก Gemini ไม่สำเร็จ ตรวจ API key อีกครั้ง");
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "autoGradePending") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("autoGradePending").timeBased().everyMinutes(10).create();
  return autoGradePending();
}

/** หยุดตรวจอัตโนมัติ */
function stopAutoGrade() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "autoGradePending") ScriptApp.deleteTrigger(t); });
  return "stopped";
}

function autoGradePending() {
  var props = PropertiesService.getScriptProperties();
  var running = Number(props.getProperty("AG_RUNNING") || 0);
  if (running && Date.now() - running < 6 * 60 * 1000) return "busy";
  props.setProperty("AG_RUNNING", String(Date.now()));
  var start = Date.now(), done = 0, note = "";
  try {
    var ss = book_();
    for (var a = 0; a < AUTO_GRADE_ACTS.length; a++) {
      var act = AUTO_GRADE_ACTS[a];
      var sh = ss.getSheetByName(act);
      if (!sh || sh.getLastRow() < 2) continue;
      var head = agEnsureCols_(sh);
      var vals = sh.getRange(1, 1, sh.getLastRow(), head.length).getValues();
      var rows = [];
      for (var i = 1; i < vals.length; i++) {
        var o = { _row: i + 1 };
        head.forEach(function (h, c) { o[h] = vals[i][c]; });
        rows.push(o);
      }
      var sims = agSimilarity_(rows, act);
      for (var k = 0; k < rows.length; k++) {
        var r = rows[k];
        if (pStr_(r.graded_at)) continue;
        if (agIsP2_(act) ? (!pStr_(r.reflect) && !pStr_(r.extraTest) && !pStr_(r.ideas)) : (!pStr_(r.step1) && !pStr_(r.conclusion))) continue;
        if (Date.now() - start > AUTO_PER_RUN_MS) { note = "time"; break; }
        var res;
        try { res = agGradeRow_(act, r, sims[k]); }
        catch (err) { if (err && err.rate) { note = "rate_limit"; break; } res = { flags: [], aiError: String(err).slice(0, 200) }; }
        agWrite_(sh, head, r._row, res);
        done++;
        Utilities.sleep(1200);
      }
      if (note) break;
    }
  } finally {
    props.deleteProperty("AG_RUNNING");
  }
  return "graded " + done + (note ? " (" + note + ")" : "");
}

function agEnsureCols_(sh) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    AUTO_COLS.forEach(function (c) {
      if (head.indexOf(c) < 0) {
        head.push(c);
        sh.getRange(1, head.length).setValue(c).setFontWeight("bold").setBackground("#fef3c7");
      }
    });
    return head;
  } finally { lock.releaseLock(); }
}

function agWrite_(sh, head, row, res) {
  var put = function (col, v) { var c = head.indexOf(col); if (c >= 0) sh.getRange(row, c + 1).setValue(v); };
  var flags = res.flags || [];
  put("auto_flags", flags.join(" · ") || "-");
  put("similar_to", res.similar || "-");
  if (res.skip) {
    put("ai_score", ""); put("ai_detail", res.skip); put("ai_feedback", ""); put("review", "ไม่ต้องตรวจ: " + res.skip);
  } else if (res.ai) {
    var ai = res.ai;
    put("ai_score", ai.total);
    put("ai_detail", ai.detail);
    put("ai_feedback", clip_(ai.feedback || ""));
    var why = [];
    if (flags.length) why.push(flags.length + " ข้อสังเกตจากการตรวจตามกฎ");
    if (res.similar) why.push("คำตอบคล้ายเพื่อน");
    if (ai.total < 6) why.push("คะแนน AI ต่ำกว่า 6");
    if (ai.needs_review) why.push(ai.teacher_note || "AI แนะนำให้ครูดู");
    put("review", why.length ? "ควรดู: " + why.join(" · ") : "ผ่านเกณฑ์");
  } else {
    put("ai_score", ""); put("ai_detail", "AI ตรวจไม่สำเร็จ: " + (res.aiError || "")); put("ai_feedback", "");
    put("review", "ควรดู: AI ตรวจไม่สำเร็จ" + (flags.length ? " · " + flags.length + " ข้อสังเกต" : ""));
  }
  put("graded_at", new Date());
}

/* ---------- ตรวจตามกฎ ---------- */
function agNorm_(s) { return pStr_(s).toLowerCase().replace(/\s+/g, " ").trim(); }
function agHas_(s, words) { var t = agNorm_(s); return words.some(function (w) { return t.indexOf(String(w).toLowerCase()) >= 0; }); }
function agGibberish_(s) {
  var t = pStr_(s);
  if (!t) return false;
  if (/(.)\1{4,}/.test(t.replace(/[\s.\-=_*•·]/g, ""))) return true;           // ตัวอักษรเดียวซ้ำยาว
  if (/(.{2,6})\1{3,}/.test(t.replace(/\s/g, ""))) return true;                 // ชุดตัวอักษรซ้ำ เช่น sdfsdfsdfsdf
  var latin = t.match(/[a-z]{4,}/gi) || [];
  var mash = latin.filter(function (w) { return !/[aeiouy]/i.test(w) && !/^(html|http|https|ldr|dht|pwm|gnd|vcc|led)$/i.test(w); });
  if (mash.length >= 2) return true;                                            // คำมั่ว เช่น sdfcxv
  return false;
}
/** ตัดหัวข้อที่หน้ากิจกรรมเติมให้ (เช่น "1.1 ปัญหา:") เพื่อดูเฉพาะคำตอบของนักเรียน */
function agStripLabels_(s) {
  return pStr_(s).replace(/(^|\n|\|)\s*(ความคิดแรก|\d\.\d\s*[^:\n|]{0,40}|ขั้นที่\s*\d[^:\n]{0,40}|ai ที่ใช้|input|process|output|เงื่อนไข|สรุปความรู้|ตรวจสอบคำตอบ ai|แก้ปัญหาได้|[0-9])\s*[:.)]/gi, "$1");
}
function agRules_(act, r) {
  if (agIsP2_(act)) return agRules2_(act, r);
  var sc = AG_SCENARIO[act], flags = [];
  AG_PARTS.forEach(function (p) {
    var raw = pStr_(r[p[0]]), own = agStripLabels_(raw).replace(/[\s\-–|:;.,()]/g, "");
    if (own.length < 15) flags.push(p[1] + " ไม่สมบูรณ์");
    else if (agGibberish_(raw)) flags.push(p[1] + " มีตัวอักษรมั่ว/ไม่มีความหมาย");
    if (raw.length > 2500) flags.push(p[1] + " ยาวผิดปกติ (" + raw.length + " ตัวอักษร)");
    if (/\$\\|\\(ge|le|times)\b|```|\*\*|^#{1,3} /m.test(raw)) flags.push(p[1] + " มีร่องรอยคัดลอกจาก AI/เว็บ");
  });
  if (sc) {
    if (pStr_(r.step1) && !agHas_(r.step1, sc.words1)) flags.push("ขั้นที่ 1 ไม่ได้พูดถึงสถานการณ์ (" + sc.words1.slice(0, 3).join("/") + ")");
    var allTxt = AG_PARTS.map(function (p) { return pStr_(r[p[0]]); }).join(" ");
    if (allTxt && !agHas_(allTxt, sc.words2)) flags.push("ไม่ได้ระบุเซนเซอร์ที่ใช้ (" + sc.words2[0] + ")");
    var link = pStr_(r.wokwi) || pStr_(r.tinkercad) || pStr_(r.step4);
    if (!sc.link.test(link)) flags.push("ไม่มีลิงก์งานจำลองที่ใช้ได้");
  }
  var seen = {};
  AG_PARTS.forEach(function (p) {
    var t = agNorm_(agStripLabels_(r[p[0]]));
    if (t.length < 15) return;
    if (seen[t]) flags.push(p[1] + " ตอบเหมือน" + seen[t]); else seen[t] = p[1];
  });
  var q = pStr_(r.quality);
  if (q) { try { var qo = JSON.parse(q); if (qo.paste && qo.paste.n) flags.push("วางข้อความยาว " + qo.paste.n + " ครั้ง (" + qo.paste.fields.join(", ") + ")"); } catch (e) {} }
  return flags;
}

/** ตรวจตามกฎ ครั้งที่ 2 */
function agRules2_(act, r) {
  var flags = [];
  AG_PARTS2.forEach(function (p) {
    if (!(p[0] in r)) return; // กิจกรรมนี้ไม่มีช่องนี้ (เช่น 2.1#2 ไม่มี extraTest)
    var raw = pStr_(r[p[0]]);
    if (p[2]) {
      var own = agStripLabels_(raw).replace(/(ทำได้ดี|ปัญหาและวิธีแก้|การทำงานร่วมกัน|ข้อเสนอแนะครั้งต่อไป|ทดสอบเพิ่มเติม|ปรับปรุง|แนวคิดต่อยอด)\s*:/g, "").replace(/[\s\-–|:;.,()0-9]/g, "");
      if (own.length < 20) flags.push(p[1] + " ไม่สมบูรณ์");
    }
    if (agGibberish_(raw)) flags.push(p[1] + " มีตัวอักษรมั่ว/ไม่มีความหมาย");
    if (raw.length > 2500) flags.push(p[1] + " ยาวผิดปกติ (" + raw.length + " ตัวอักษร)");
    if (/\$\\|\\(ge|le|times)\b|```|\*\*|^#{1,3} /m.test(raw)) flags.push(p[1] + " มีร่องรอยคัดลอกจาก AI/เว็บ");
  });
  if ("photo" in r && !/^https:\/\/(drive|docs)\.google\.com\//.test(pStr_(r.photo))) flags.push("ไม่มีลิงก์รูปวงจรจริงที่ใช้ได้");
  var v = pStr_(r.video);
  if ("video" in r && !/^https:\/\/(drive\.google\.com|docs\.google\.com|youtu\.be|(www\.)?youtube\.com)\//.test(v)) flags.push("ไม่มีลิงก์คลิปนำเสนอที่ใช้ได้");
  var seen = {};
  AG_PARTS2.forEach(function (p) {
    if (!p[2]) return;
    var t = agNorm_(agStripLabels_(r[p[0]]));
    if (t.length < 15) return;
    if (seen[t]) flags.push(p[1] + " ตอบเหมือน" + seen[t]); else seen[t] = p[1];
  });
  var q = pStr_(r.quality);
  if (q) { try { var qo = JSON.parse(q); if (qo.paste && qo.paste.n) flags.push("วางข้อความยาว " + qo.paste.n + " ครั้ง (" + qo.paste.fields.join(", ") + ")"); } catch (e) {} }
  return flags;
}

/* ---------- ความคล้ายระหว่างนักเรียน ---------- */
function agGrams_(s) {
  var t = agStripLabels_(s).toLowerCase().replace(/[^a-z0-9ก-๙]/g, "");
  var g = {};
  for (var i = 0; i + 4 <= t.length; i++) g[t.substr(i, 4)] = 1;
  return g;
}
function agSimilarity_(rows, act) {
  var sets = rows.map(function (r) { return agGrams_((agIsP2_(act) ? [r.extraTest, r.reflect, r.ideas, r.challenge] : [r.step1, r.step2, r.step3, r.conclusion]).join(" ")); });
  var df = {};
  sets.forEach(function (g) { Object.keys(g).forEach(function (k) { df[k] = (df[k] || 0) + 1; }); });
  var common = Math.max(3, Math.ceil(rows.length * 0.3)); // ข้อความที่หลายคนมีเหมือนกัน (หัวข้อ/โจทย์) ไม่นับ
  var keys = sets.map(function (g) { return Object.keys(g).filter(function (k) { return df[k] < common; }); });
  return rows.map(function (r, i) {
    var a = keys[i]; if (a.length < 40) return "";
    var me = pStr_(r.student_id), best = 0, who = "";
    var mate = String(pStr_(r.partner)).replace(/\D/g, "");
    for (var j = 0; j < rows.length; j++) {
      if (j === i) continue;
      var o = rows[j];
      if (pStr_(o.student_id) && pStr_(o.student_id) === me) continue;
      if (mate && String(pStr_(o.no)) === mate && pStr_(o.room) === pStr_(r.room)) continue; // เพื่อนคู่
      var b = sets[j], inter = 0;
      for (var x = 0; x < a.length; x++) if (b[a[x]] && df[a[x]] < common) inter++;
      var bl = keys[j].length; if (bl < 40) continue;
      var jac = inter / (a.length + bl - inter);
      if (jac > best) { best = jac; who = "ห้อง " + pStr_(o.room) + " เลขที่ " + pStr_(o.no) + " " + pStr_(o.name); }
    }
    return best >= SIMILAR_MIN ? who + " (" + Math.round(best * 100) + "%)" : "";
  });
}

/* ---------- Gemini ---------- */
function agGradeRow_(act, r, similar) {
  var flags = agRules_(act, r);
  if (/ครูเติม/.test(pStr_(r.mode))) return { flags: [], similar: "", skip: "คำตอบตัวอย่างที่ครูเติมให้ (ศึกษานอกเวลา)" };
  var ai = agAskAI_(act, r);
  return { flags: flags, similar: similar, ai: ai };
}

function agPrompt2_(act, r) {
  var sc = AG_SCENARIO[act.replace("#2", "#1")] || { title: act, brief: "", io: "" };
  var parts = AG_PARTS2.filter(function (p) { return p[0] in r; }).map(function (p) { return "### " + p[1] + "\n" + (pStr_(r[p[0]]).slice(0, 3000) || "(ว่าง)"); }).join("\n\n");
  parts += "\n\n### โจทย์ท้าทาย (ส่วนเสริม ไม่บังคับ)\n" + (pStr_(r.challenge) || "-");
  parts += "\n\n### ประเมินตนเอง\n" + (pStr_(r.selfEval) || "-");
  parts += "\n\n### ลิงก์รูปวงจรจริง / คลิปนำเสนอ\n" + (pStr_(r.photo) || "-") + " / " + (pStr_(r.video) || "-");
  return [
    "คุณเป็นครูวิทยาการคำนวณ ม.4 ตรวจใบกิจกรรมครั้งที่ 2 \"" + sc.title + "\" (กิจกรรม " + act + ") ตามกระบวนการออกแบบเชิงวิศวกรรม ขั้นที่ 4 (สร้างจริง) ขั้นที่ 5 (ทดสอบ ประเมิน สะท้อนคิด) และขั้นที่ 6 (นำเสนอ)",
    "สถานการณ์: " + sc.brief,
    "ครั้งนี้: " + (AG_HW2[act] || "ต่อวงจรจริงตามที่ออกแบบในครั้งที่ 1"),
    "",
    "รูบริก 5 ด้าน ด้านละ 0–2 คะแนน (2 = ครบ ถูกต้อง เจาะจง ด้วยคำพูดของตนเอง, 1 = มีบางส่วน/กว้างเกินไป, 0 = ไม่มี ไม่เกี่ยวข้อง หรือมั่ว)",
    "build: ต่อวงจรจริงและอัปโหลดโปรแกรมสำเร็จ ตอบคำถามระหว่างต่อวงจรได้ถูกต้อง",
    "test: ผลทดสอบแต่ละกรณีสอดคล้องกับเงื่อนไขและค่าเกณฑ์ของสถานการณ์",
    "improve: บอกการทดสอบเพิ่มเติมและสิ่งที่ปรับปรุงได้เจาะจง (ทำอะไร ผลเป็นอย่างไร)",
    "reflect: สะท้อนคิดบอกสิ่งที่ทำได้ดี ปัญหาที่พบพร้อมวิธีแก้ และข้อเสนอแนะครั้งต่อไป อย่างมีเหตุผล",
    "ideas: ระบุปัญหาจริงอย่างน้อย 2 ปัญหา และแนวคิดต่อยอดสู่โครงงานที่ใช้ความรู้จากกิจกรรมนี้ได้ชัดเจน",
    "",
    "ห้ามหักคะแนนเพราะไม่ได้ทำโจทย์ท้าทาย (เป็นส่วนเสริม) ระบบตรวจลิงก์รูป/คลิปแยกแล้ว ไม่ต้องให้คะแนนคลิป",
    "หักคะแนนเมื่อ: ตอบไม่ตรงคำถาม ตอบกว้าง ๆ ตัวอักษรมั่ว หรือคัดลอกข้อความยาวจาก AI/เว็บโดยไม่สรุปเอง",
    "",
    "คำตอบของนักเรียน:",
    parts,
    "",
    "ตอบเป็น JSON เท่านั้น ภาษาไทย:",
    "scores: {build, test, improve, reflect, ideas} เป็นจำนวนเต็ม 0–2",
    "off_topic: รายการชื่อหัวข้อ (ภาษาไทย ตามหัวข้อ ### ด้านบน) ที่ตอบไม่ตรงคำถามหรือไม่เกี่ยวข้อง (ว่างได้)",
    "copied: true ถ้ามีลักษณะคัดลอกข้อความยาวจาก AI/เว็บโดยไม่สรุปเอง",
    "feedback: คำแนะนำถึงนักเรียน เขียนในฐานะครูผู้หญิง (ลงท้าย ค่ะ/นะคะ ห้ามใช้ ครับ) 2–3 ประโยค สุภาพ ให้กำลังใจ ชมสิ่งที่ทำได้ดี 1 อย่าง และบอกสิ่งที่ควรปรับ 1–2 อย่างแบบเจาะจง ไม่เกิน 350 ตัวอักษร",
    "teacher_note: ข้อสังเกตสั้น ๆ ถึงครู ไม่เกิน 120 ตัวอักษร",
    "needs_review: true ถ้าครูควรอ่านงานนี้เอง (ตัดสินยาก คำตอบแปลก หรือสงสัยคัดลอก)"
  ].join("\n");
}

function agPrompt_(act, r) {
  if (agIsP2_(act)) return agPrompt2_(act, r);
  var sc = AG_SCENARIO[act];
  var parts = AG_PARTS.map(function (p) { return "### " + p[1] + "\n" + (pStr_(r[p[0]]).slice(0, 3000) || "(ว่าง)"); }).join("\n\n");
  parts += "\n\n### ลิงก์งานจำลอง\n" + (pStr_(r.wokwi) || pStr_(r.tinkercad) || "-");
  return [
    "คุณเป็นครูวิทยาการคำนวณ ม.4 ตรวจใบกิจกรรม \"" + sc.title + "\" (กิจกรรม " + act + ") ตามกระบวนการออกแบบเชิงวิศวกรรม ขั้นที่ 1–4",
    "สถานการณ์: " + sc.brief,
    "คำตอบที่คาดหวังโดยสรุป: " + sc.io,
    "",
    "รูบริก 5 ด้าน ด้านละ 0–2 คะแนน (2 = ครบ ถูกต้อง ตรงสถานการณ์ ด้วยคำพูดของตนเอง, 1 = มีบางส่วน/คลุมเครือ/บางข้อไม่ตรงคำถาม, 0 = ไม่มี ไม่เกี่ยวข้อง หรือมั่ว)",
    "analyze: ปัญหา เป้าหมาย ประโยชน์ ชัดเจนและตรงสถานการณ์",
    "ipo: Input, Process, Output และเงื่อนไข (มีค่าเกณฑ์) ถูกต้องตามสถานการณ์",
    "research: ระบุอุปกรณ์ถูกต้อง สรุปความรู้จาก AI ด้วยคำพูดของตนเอง และบอกวิธีตรวจสอบคำตอบของ AI",
    "algorithm: ขั้นตอนการทำงานเรียงลำดับสมเหตุสมผล (รับค่า → เปรียบเทียบ → แสดงผล → วนซ้ำ)",
    "reflect: ผลการจำลอง/กรณีทดสอบสอดคล้องกับเงื่อนไข และบทสรุปตอบคำถามพร้อมเหตุผล",
    "",
    "ข้อสังเกต: นักเรียนบางคนพิมพ์คำตอบสลับช่อง ให้พิจารณาคำตอบทั้งหมดรวมกัน ไม่หักคะแนนเพราะอยู่ผิดช่อง",
    "หักคะแนนเมื่อ: ตอบไม่ตรงคำถาม ตอบกว้าง ๆ ไม่ระบุสิ่งที่สถานการณ์ต้องการ ตัวอักษรมั่ว หรือคัดลอกข้อความยาวจาก AI/เว็บโดยไม่สรุปเอง (เช่น มีสัญลักษณ์ LaTeX/Markdown สำนวนบทความ)",
    "",
    "คำตอบของนักเรียน:",
    parts,
    "",
    "ตอบเป็น JSON เท่านั้น ภาษาไทย:",
    "scores: {analyze, ipo, research, algorithm, reflect} เป็นจำนวนเต็ม 0–2",
    "off_topic: รายการชื่อขั้น (ภาษาไทย เช่น \"ขั้นที่ 2 สืบค้นด้วย AI\") ที่ตอบไม่ตรงคำถามหรือไม่เกี่ยวข้อง (ว่างได้)",
    "copied: true ถ้ามีลักษณะคัดลอกข้อความยาวจาก AI/เว็บโดยไม่สรุปเอง",
    "feedback: คำแนะนำถึงนักเรียน เขียนในฐานะครูผู้หญิง (ลงท้าย ค่ะ/นะคะ ห้ามใช้ ครับ) 2–3 ประโยค สุภาพ ให้กำลังใจ ชมสิ่งที่ทำได้ดี 1 อย่าง และบอกสิ่งที่ควรปรับ 1–2 อย่างแบบเจาะจง ไม่เกิน 350 ตัวอักษร",
    "teacher_note: ข้อสังเกตสั้น ๆ ถึงครู ไม่เกิน 120 ตัวอักษร",
    "needs_review: true ถ้าครูควรอ่านงานนี้เอง (ตัดสินยาก คำตอบแปลก หรือสงสัยคัดลอก)"
  ].join("\n");
}

var AG_SCHEMA = {
  type: "OBJECT",
  properties: {
    scores: { type: "OBJECT", properties: { analyze: { type: "INTEGER" }, ipo: { type: "INTEGER" }, research: { type: "INTEGER" }, algorithm: { type: "INTEGER" }, reflect: { type: "INTEGER" } },
      required: ["analyze", "ipo", "research", "algorithm", "reflect"] },
    off_topic: { type: "ARRAY", items: { type: "STRING" } },
    copied: { type: "BOOLEAN" },
    feedback: { type: "STRING" },
    teacher_note: { type: "STRING" },
    needs_review: { type: "BOOLEAN" }
  },
  required: ["scores", "off_topic", "copied", "feedback", "teacher_note", "needs_review"]
};

var AG_NAMES1 = { analyze: "วิเคราะห์", ipo: "IPO", research: "สืบค้น", algorithm: "อัลกอริทึม", reflect: "ทดสอบ/สรุป" };
var AG_NAMES2 = { build: "ต่อวงจร", test: "ทดสอบ", improve: "ปรับปรุง", reflect: "สะท้อนคิด", ideas: "ต่อยอด" };
function agSchema_(names) {
  var sc = JSON.parse(JSON.stringify(AG_SCHEMA)), props = {};
  Object.keys(names).forEach(function (k) { props[k] = { type: "INTEGER" }; });
  sc.properties.scores = { type: "OBJECT", properties: props, required: Object.keys(names) };
  return sc;
}
function agAskAI_(act, r) {
  var names = agIsP2_(act) ? AG_NAMES2 : AG_NAMES1;
  var o = agGemini_(agPrompt_(act, r), agSchema_(names));
  var s = o.scores || {};
  var total = 0, parts = [];
  Object.keys(names).forEach(function (k) { var v = Math.max(0, Math.min(2, Math.round(Number(s[k]) || 0))); total += v; parts.push(names[k] + " " + v + "/2"); });
  var detail = parts.join(" · ");
  if (o.off_topic && o.off_topic.length) detail += " | ไม่ตรงคำถาม: " + o.off_topic.join(", ");
  if (o.copied) detail += " | มีลักษณะคัดลอก";
  if (o.teacher_note) detail += " | " + o.teacher_note;
  return { total: total, detail: detail, feedback: String(o.feedback || "").slice(0, 600), teacher_note: o.teacher_note || "",
    needs_review: Boolean(o.needs_review || o.copied || (o.off_topic && o.off_topic.length)) };
}

function agGemini_(prompt, schema) {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty("GEMINI_API_KEY");
  if (!key) throw new Error("no_api_key");
  var model = props.getProperty("GEMINI_MODEL") || GEMINI_MODEL_DEFAULT;
  var models = [model].concat(GEMINI_FALLBACK.filter(function (m) { return m !== model; }));
  var cfg = { temperature: 0.2, responseMimeType: "application/json" };
  if (schema) cfg.responseSchema = schema;
  var body = JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: cfg });
  var res, code = 0;
  // ระบบ Gemini ตอบ 503 (คนใช้มาก) หรือ 429 (เกินโควตา) เป็นพัก ๆ: ลองซ้ำ/เปลี่ยนรุ่น ก่อนยอมแพ้รอบนี้
  for (var attempt = 0; attempt < 4; attempt++) {
    res = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/models/" + models[attempt % models.length] + ":generateContent", {
      method: "post", contentType: "application/json", muteHttpExceptions: true,
      headers: { "x-goog-api-key": key }, payload: body
    });
    code = res.getResponseCode();
    if (code !== 429 && code !== 503) break;
    Utilities.sleep(3000 * (attempt + 1));
  }
  if (code === 429 || code === 503) { var e = new Error("rate_limit " + code); e.rate = true; throw e; }
  if (code !== 200) throw new Error("gemini_" + code + " " + res.getContentText().slice(0, 200));
  var d = JSON.parse(res.getContentText());
  var text = ((((d.candidates || [])[0] || {}).content || {}).parts || []).map(function (p) { return p.thought ? "" : (p.text || ""); }).join("");
  return JSON.parse(text.replace(/^```(json)?|```$/g, "").trim());
}

/* ==========================================================================
 * ส่งกลับให้แก้ไข (ครูสั่ง 2026-12-18): แก้ได้ไม่เกิน 2 ครั้ง ใช้คะแนนล่าสุด
 * --------------------------------------------------------------------------
 *  แท็บ Activity_Revise    : คำขอแก้ไขจากครู 1 แถวต่อครั้ง (ขั้นที่ต้องแก้ + ข้อเสนอแนะ) state = requested/submitted
 *  แท็บ Activity_Revisions : บันทึกการปรับปรุงงาน 1 แถวต่อขั้นที่แก้ (คำตอบก่อน/หลัง)
 *  งานที่แก้แล้วเป็นแถวใหม่ในแท็บกิจกรรมเดิม: revision_round, revised_parts, revised_from_row
 *  ระบบตรวจอัตโนมัติจะตรวจแถวใหม่ให้เอง คะแนนที่ครูบันทึกล่าสุดคือคะแนนที่ใช้
 *  GET  action=my_submission {studentId, email, activity}       คำตอบล่าสุดของนักเรียน (ใช้ในหน้าแก้ไข)
 *  POST action=revise_request {idToken, items:[{activity, studentId, name, room, parts:[], note}]}
 *  POST action=reviseActivity {activity, student:{id,email,...}, parts:{step1:"..."}, quality}
 * ========================================================================== */
var REVISE_MAX = 2;
var RQ_HEAD = ["timestamp", "activity", "student_id", "name", "room", "round", "parts", "note", "teacher", "state", "submitted_at"];
var RV_HEAD = ["timestamp", "activity", "student_id", "name", "room", "round", "part", "before", "after", "from_row", "new_row"];
var REVISE_PARTS = { step1: "ขั้นที่ 1 วิเคราะห์ปัญหา", step2: "ขั้นที่ 2 สืบค้นด้วย AI", step3: "ขั้นที่ 3 วางแผน/อัลกอริทึม", step4: "ขั้นที่ 4 จำลองและทดสอบ", conclusion: "บทสรุป" };
var REVISE_PARTS2 = { part2: "ขั้นที่ 4 ผลการทดสอบ", extraTest: "ขั้นที่ 5 ทดสอบเพิ่มเติม/ปรับปรุง", reflect: "ขั้นที่ 5 สะท้อนคิด", ideas: "แนวคิดต่อยอดสู่โครงงาน", challenge: "โจทย์ท้าทาย" };
function rvParts_(act) { return agIsP2_(act) ? REVISE_PARTS2 : REVISE_PARTS; }

function rvLastRow_(act, studentId) {
  var sh = book_().getSheetByName(act);
  if (!sh || sh.getLastRow() < 2) return null;
  var d = pRows_(sh), last = null;
  d.rows.forEach(function (r) { if (aKey_(r) === String(studentId)) last = r; });
  return last ? { sh: sh, head: d.head, row: last } : null;
}
/** คำขอแก้ไขทั้งหมดของนักเรียนคนหนึ่ง แยกตามกิจกรรม {act: {requests:[...], pending: obj|null, used: n}} */
function rvState_(studentId) {
  var out = {};
  var sh = book_().getSheetByName("Activity_Revise");
  if (!sh || sh.getLastRow() < 2) return out;
  pRows_(sh).rows.forEach(function (q) {
    if (pStr_(q.student_id) !== String(studentId)) return;
    var a = pStr_(q.activity), o = out[a] || (out[a] = { requests: [], pending: null, used: 0 });
    var it = { row: q._row, round: Number(q.round) || 1, parts: pStr_(q.parts).split(",").filter(Boolean), note: pStr_(q.note), at: pIso_(q.timestamp), state: pStr_(q.state), teacher: pStr_(q.teacher) };
    o.requests.push(it);
    if (it.state === "submitted") { o.used++; o.lastAt = pIso_(q.submitted_at) || it.at; }
    o.pending = it.state === "requested" ? it : null;
  });
  return out;
}
function rvPublic_(studentId) {
  var st = rvState_(studentId), out = {};
  Object.keys(st).forEach(function (a) {
    var s = st[a];
    out[a] = { used: s.used, max: REVISE_MAX, lastAt: s.lastAt || "", pending: s.pending ? { round: s.pending.round, parts: s.pending.parts, note: s.pending.note, at: s.pending.at } : null };
  });
  return out;
}

function mySubmission_(p) {
  var act = String(p.activity || "");
  if (!isActivitySheet_(act) || !p.studentId) return { ok: false, error: "bad_request" };
  var last = rvLastRow_(act, p.studentId);
  if (!last) return { ok: true, found: false };
  var em = pStr_(last.row.email).toLowerCase();
  if (em && String(p.email || "").trim().toLowerCase() !== em) return { ok: false, error: "email_mismatch" };
  var fields = {};
  Object.keys(rvParts_(act)).forEach(function (k) { if (last.row[k] !== undefined) fields[k] = pStr_(last.row[k]); });
  ["wokwi", "tinkercad", "revision_round"].forEach(function (k) { if (last.row[k] !== undefined) fields[k] = pStr_(last.row[k]); });
  return { ok: true, found: true, fields: fields, at: pIso_(last.row.timestamp), revise: rvPublic_(p.studentId)[act] || { used: 0, max: REVISE_MAX, pending: null } };
}

function reviseRequest_(data, lock) {
  var t = pTeacher_(data.idToken);
  if (!t) return { ok: false, error: "teacher_only" };
  var items = (data.items || []).slice(0, 300), saved = 0, skipped = [], now = new Date();
  lock.waitLock(20000);
  var sh = pSheet_("Activity_Revise", RQ_HEAD);
  var cache = {};
  items.forEach(function (it) {
    var act = String(it.activity || ""), id = pStr_(it.studentId);
    var parts = (it.parts || []).filter(function (k) { return rvParts_(act)[k]; });
    if (!isActivitySheet_(act) || !id || !parts.length) { skipped.push(id + ":bad"); return; }
    if (!pSeesStudent_(t, act, id)) { skipped.push(id + ":not_your_room"); return; }
    var st = cache[id] || (cache[id] = rvState_(id));
    var s = st[act] || { used: 0, pending: null, requests: [] };
    if (s.used >= REVISE_MAX) { skipped.push(id + ":max"); return; }
    if (s.pending) sh.getRange(s.pending.row, RQ_HEAD.indexOf("state") + 1).setValue("replaced");
    sh.appendRow([now, act, "'" + id, clip_(it.name), "'" + pStr_(it.room), s.used + 1, parts.join(","), clip_(String(it.note || "").slice(0, 2000)), t.name || t.email, "requested", ""]);
    saved++;
  });
  return { ok: true, saved: saved, skipped: skipped, at: now.toISOString(), by: t.name || t.email };
}

function reviseActivity_(data, lock) {
  var act = String(data.activity || "");
  var st = data.student || {};
  if (!isActivitySheet_(act) || !st.id) return { ok: false, error: "bad_request" };
  var parts = data.parts || {};
  lock.waitLock(20000);
  var state = rvState_(st.id)[act];
  var pend = state && state.pending;
  if (!pend) return { ok: false, error: "no_revise_request" };
  if (state.used >= REVISE_MAX) return { ok: false, error: "max_revisions" };
  var last = rvLastRow_(act, st.id);
  if (!last) return { ok: false, error: "no_submission" };
  var em = pStr_(last.row.email).toLowerCase();
  if (em && String(st.email || "").trim().toLowerCase() !== em) return { ok: false, error: "email_mismatch" };
  var changed = pend.parts.filter(function (k) { return typeof parts[k] === "string" && parts[k].trim() && parts[k].trim() !== pStr_(last.row[k]); });
  if (!changed.length) return { ok: false, error: "nothing_changed" };
  var sh = last.sh, head = last.head.slice();
  ["revision_round", "revised_parts", "revised_from_row", "quality"].forEach(function (c) {
    if (head.indexOf(c) < 0) { head.push(c); sh.getRange(1, head.length).setValue(c).setFontWeight("bold").setBackground("#e0e7ff"); }
  });
  var round = state.used + 1, now = new Date();
  var row = head.map(function (h) {
    if (h === "timestamp") return now;
    if (h === "room") return "'" + pStr_(last.row.room);
    if (h === "student_id") return "'" + pStr_(last.row.student_id);
    if (AUTO_COLS.indexOf(h) >= 0) return "";
    if (h === "revision_round") return round;
    if (h === "revised_parts") return changed.map(function (k) { return rvParts_(act)[k]; }).join(", ");
    if (h === "revised_from_row") return last.row._row;
    if (h === "quality") return clip_(data.quality || "");
    if (changed.indexOf(h) >= 0) return clip_(parts[h].trim());
    var v = last.row[h];
    return v instanceof Date ? v : clip_(pStr_(v));
  });
  sh.appendRow(row);
  var newRow = sh.getLastRow();
  var log = pSheet_("Activity_Revisions", RV_HEAD);
  changed.forEach(function (k) {
    log.appendRow([now, act, "'" + pStr_(st.id), clip_(pStr_(last.row.name)), "'" + pStr_(last.row.room), round, rvParts_(act)[k], clip_(pStr_(last.row[k])), clip_(parts[k].trim()), last.row._row, newRow]);
  });
  var rq = book_().getSheetByName("Activity_Revise");
  rq.getRange(pend.row, RQ_HEAD.indexOf("state") + 1, 1, 2).setValues([["submitted", now]]);
  // อัปเดตเวลาส่งล่าสุดในสรุป
  try {
    var sum = summarySheet_(book_());
    var sHead = sum.getRange(1, 1, 1, sum.getLastColumn()).getValues()[0].map(String);
    var col = sHead.indexOf(act) + 1;
    var ids = sum.getLastRow() > 1 ? sum.getRange(2, 1, sum.getLastRow() - 1, 1).getValues() : [];
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).replace(/^'/, "") === String(st.id)) { sum.getRange(i + 2, 6).setValue(now); if (col) sum.getRange(i + 2, col).setValue(now); break; }
  } catch (e) {}
  return { ok: true, round: round, parts: changed, row: newRow };
}

/* ==========================================================================
 * ประเมินคุณลักษณะอันพึงประสงค์ + สมรรถนะหลัก — ครูสั่ง 2026-12-19
 * --------------------------------------------------------------------------
 * Assess_Plans   : แผน (หน่วย/ชิ้นงาน → ตัวชี้วัดคุณลักษณะ/สมรรถนะ, ผู้ประเมิน, วิธีสรุป) ใช้ร่วมกันทุกครู
 * Assess_Records : ผลการประเมิน 1 แถว = (แผน, ผู้ประเมิน, นักเรียนที่ถูกประเมิน) values = JSON {รหัสตัวชี้วัด: ระดับ}
 *                  type teacher (rater_id = "teacher" ครูที่สอนร่วมกันใช้ผลชุดเดียวกัน) / self / peer
 * ครูเห็นและให้ผลได้เฉพาะห้องที่สอน (pSees_) นักเรียนยืนยันตัวตนด้วยรหัส+อีเมล (verify_)
 * คุณลักษณะ ระดับ 0–3 · สมรรถนะ ระดับ 1–4 (= 7–10 ของ ม.4)
 * ========================================================================== */
var AS_PLAN_HEAD = ["id", "unit", "work", "char", "comp", "note", "self", "peer", "mix", "deleted", "by", "at"];
var AS_REC_HEAD = ["key", "plan", "type", "rater_id", "target_id", "room", "no", "values", "by", "at"];
var AS_CODE_RE = /^([1-8]\.[1-4]|SM|CTC|STM|CRT|PRB|CM|TW|AC|SC)$/;

function asRoster_() {
  var sh = SpreadsheetApp.openById(ROSTER_SPREADSHEET_ID).getSheetByName("Students_Roster");
  var byId = {}, bySeat = {};
  if (!sh) return { byId: byId, bySeat: bySeat };
  var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    var id = pStr_(v[i][0]);
    if (!id || String(v[i][7] || "TRUE").toUpperCase() === "FALSE") continue;
    var o = { id: id, room: pRoomNum_(v[i][1]), no: pStr_(v[i][2]), email: pStr_(v[i][6]).toLowerCase() };
    byId[id] = o;
    bySeat[o.room + "|" + o.no] = o;
  }
  return { byId: byId, bySeat: bySeat };
}
function asPlans_() {
  var sh = pSheet_("Assess_Plans", AS_PLAN_HEAD);
  return pRows_(sh).rows.filter(function (r) { return pStr_(r.id) && String(r.deleted).toUpperCase() !== "TRUE"; }).map(function (r) {
    var arr = function (x) { try { var a = JSON.parse(pStr_(x) || "[]"); return Array.isArray(a) ? a.filter(function (c) { return AS_CODE_RE.test(c); }) : []; } catch (e) { return []; } };
    return { id: pStr_(r.id), unit: pStr_(r.unit), work: pStr_(r.work), char: arr(r.char), comp: arr(r.comp), note: pStr_(r.note),
      self: String(r.self).toUpperCase() === "TRUE", peer: pStr_(r.peer), mix: pStr_(r.mix) || "teacher", by: pStr_(r.by), at: pIso_(r.at) };
  });
}
function asVals_(v, plan) {
  var out = {};
  var codes = plan ? plan.char.concat(plan.comp) : null;
  Object.keys(v || {}).forEach(function (c) {
    if (!AS_CODE_RE.test(c) || (codes && codes.indexOf(c) < 0)) return;
    var n = Number(v[c]);
    var isChar = /^\d/.test(c);
    if (v[c] === null || v[c] === "") { out[c] = null; return; }
    if (isFinite(n) && Math.round(n) === n && (isChar ? n >= 0 && n <= 3 : n >= 1 && n <= 4)) out[c] = n;
  });
  return out;
}
function asUpsert_(sh, head, key, fields) {
  var data = pRows_(sh);
  var hit = null;
  for (var i = 0; i < data.rows.length; i++) if (pStr_(data.rows[i].key) === key) { hit = data.rows[i]; break; }
  var row = AS_REC_HEAD.map(function (h) { return h === "key" ? key : fields[h] !== undefined ? fields[h] : hit ? hit[h] : ""; });
  if (hit) sh.getRange(hit._row, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
}
function asParse_(s) { try { return JSON.parse(pStr_(s) || "{}") || {}; } catch (e) { return {}; } }

function assessGet_(p) {
  if (p.action === "assess_state") {
    var t = pTeacher_(p.idToken);
    if (!t) return { ok: false, error: "teacher_only" };
    var plans = asPlans_();
    var out = { ok: true, plans: plans, scores: {}, self: {}, peer: {}, rooms: t.role === "admin" ? [] : t.rooms };
    var sh = pSheet_("Assess_Records", AS_REC_HEAD);
    pRows_(sh).rows.forEach(function (r) {
      if (!pSees_(t, r.room)) return;
      var plan = pStr_(r.plan), type = pStr_(r.type), v = asParse_(r.values);
      if (type === "teacher") (out.scores[plan] = out.scores[plan] || {})[pStr_(r.target_id)] = v;
      else if (type === "self") (out.self[plan] = out.self[plan] || {})[pStr_(r.target_id)] = v;
      else if (type === "peer") {
        var seat = pRoomNum_(r.room) + "|" + pStr_(r.no);
        ((out.peer[plan] = out.peer[plan] || {})[seat] = out.peer[plan][seat] || {})[pStr_(r.rater_id)] = v;
      }
    });
    return out;
  }
  if (p.action === "assess_my") {
    var me = asStudent_({ id: p.studentId, email: p.email });
    if (!me) return { ok: false, error: "not_student" };
    var plans2 = asPlans_().filter(function (x) { return x.self || x.peer; });
    var mine = { self: {}, peer: {} };
    pRows_(pSheet_("Assess_Records", AS_REC_HEAD)).rows.forEach(function (r) {
      if (pStr_(r.rater_id) !== me.id) return;
      if (pStr_(r.type) === "self") mine.self[pStr_(r.plan)] = asParse_(r.values);
      if (pStr_(r.type) === "peer") (mine.peer[pStr_(r.plan)] = mine.peer[pStr_(r.plan)] || []).push({ no: pStr_(r.no), values: asParse_(r.values) });
    });
    return { ok: true, plans: plans2, mine: mine, me: { room: me.room, no: me.no } };
  }
  return { ok: false, error: "unknown_action" };
}
function asStudent_(st) {
  if (!st || !st.id || !st.email) return null;
  var R = asRoster_();
  var o = R.byId[pStr_(st.id)];
  if (!o || (o.email && o.email !== pStr_(st.email).toLowerCase())) return null;
  return o;
}

function assessPost_(data, lock) {
  var a = data.action, now = new Date();
  if (a === "assess_plan" || a === "assess_score") {
    var t = pTeacher_(data.idToken);
    if (!t) return { ok: false, error: "teacher_only" };
    lock.waitLock(20000);
    if (a === "assess_plan") {
      var sh = pSheet_("Assess_Plans", AS_PLAN_HEAD);
      var pl = data.plan || {};
      var rows = pRows_(sh).rows;
      var id = pStr_(pl.id);
      var hit = null;
      rows.forEach(function (r) { if (id && pStr_(r.id) === id) hit = r; });
      if (data.remove) {
        if (hit) pSetCell_(sh, AS_PLAN_HEAD, hit._row, "deleted", "TRUE");
        return { ok: true, removed: id };
      }
      var codes = function (x) { return (Array.isArray(x) ? x : []).filter(function (c) { return AS_CODE_RE.test(c); }); };
      var work = clip_(pStr_(pl.work)).slice(0, 120), unit = /^u[1-3]$/.test(pl.unit) ? pl.unit : "";
      if (!work || !unit) return { ok: false, error: "missing_fields" };
      var ch = codes(pl.char), co = codes(pl.comp);
      if (!ch.length && !co.length) return { ok: false, error: "no_indicators" };
      if (!hit) id = "P" + Utilities.formatDate(now, TZ, "yyMMddHHmmss") + Math.floor(Math.random() * 90 + 10);
      var row = [id, unit, work, JSON.stringify(ch), JSON.stringify(co), clip_(pStr_(pl.note)).slice(0, 200), pl.self ? "TRUE" : "FALSE",
        ["", "pair", "group", "choose"].indexOf(pl.peer) >= 0 ? pl.peer : "", pl.mix === "avg" ? "avg" : "teacher", "", t.name || t.email, now];
      if (hit) sh.getRange(hit._row, 1, 1, row.length).setValues([row]);
      else sh.appendRow(row);
      return { ok: true, id: id };
    }
    // assess_score: items [{plan, sid, code, lv}] lv = null ลบผล
    var plans = {};
    asPlans_().forEach(function (x) { plans[x.id] = x; });
    var R = asRoster_();
    var rs = pSheet_("Assess_Records", AS_REC_HEAD);
    var cur = {}, rowOf = {};
    pRows_(rs).rows.forEach(function (r) { cur[pStr_(r.key)] = asParse_(r.values); rowOf[pStr_(r.key)] = r._row; });
    var grouped = {}, skipped = [];
    (Array.isArray(data.items) ? data.items : []).slice(0, 2000).forEach(function (it) {
      var plan = plans[pStr_(it.plan)], st = R.byId[pStr_(it.sid)];
      if (!plan || !st) { skipped.push(pStr_(it.sid) + ":not_found"); return; }
      if (!pSees_(t, st.room)) { skipped.push(st.id + ":not_your_room"); return; }
      var key = plan.id + "|teacher|teacher|" + st.id;
      var g = grouped[key] = grouped[key] || { plan: plan, st: st, v: cur[key] || {} };
      var one = {}; one[pStr_(it.code)] = it.lv === null || it.lv === "" ? null : Number(it.lv);
      var clean = asVals_(one, plan);
      Object.keys(clean).forEach(function (c) { if (clean[c] === null) delete g.v[c]; else g.v[c] = clean[c]; });
    });
    var appendRows = [];
    Object.keys(grouped).forEach(function (k) {
      var g = grouped[k];
      var row = [k, g.plan.id, "teacher", "teacher", g.st.id, "'" + g.st.room, "'" + g.st.no, JSON.stringify(g.v), t.name || t.email, now];
      if (rowOf[k]) rs.getRange(rowOf[k], 1, 1, row.length).setValues([row]);
      else appendRows.push(row);
    });
    if (appendRows.length) {
      var start = rs.getLastRow() + 1;
      rs.getRange(start, 1, appendRows.length, appendRows[0].length).setValues(appendRows);
    }
    return { ok: true, saved: Object.keys(grouped).length, skipped: skipped, at: now.toISOString() };
  }
  if (a === "assess_student") {
    var me = asStudent_(data.student);
    if (!me) return { ok: false, error: "not_student" };
    var plan2 = null;
    asPlans_().forEach(function (x) { if (x.id === pStr_(data.plan)) plan2 = x; });
    if (!plan2) return { ok: false, error: "plan_not_found" };
    var kind = data.kind === "peer" ? "peer" : "self";
    if (kind === "self" && !plan2.self) return { ok: false, error: "self_closed" };
    if (kind === "peer" && !plan2.peer) return { ok: false, error: "peer_closed" };
    var vals = asVals_(data.values, plan2);
    var need = plan2.char.concat(plan2.comp);
    if (need.some(function (c) { return vals[c] === undefined || vals[c] === null; })) return { ok: false, error: "incomplete" };
    var target = me;
    if (kind === "peer") {
      var R2 = asRoster_();
      target = R2.bySeat[me.room + "|" + pStr_(data.peerNo).replace(/\D/g, "")];
      if (!target) return { ok: false, error: "peer_not_found" };
      if (target.id === me.id) return { ok: false, error: "peer_is_self" };
      if (plan2.peer === "group") {
        var g1 = pMemberOf_(me.id), g2 = pMemberOf_(target.id);
        if (!g1 || !g2 || pStr_(g1.code || g1.group_code) !== pStr_(g2.code || g2.group_code)) return { ok: false, error: "not_same_group" };
      }
    }
    lock.waitLock(20000);
    var rs2 = pSheet_("Assess_Records", AS_REC_HEAD);
    if (kind === "peer" && plan2.peer !== "group") {
      // คู่ / เลือกเอง ประเมินเพื่อนได้ 1 คน: เปลี่ยนคนได้ เก็บคนล่าสุด
      var rows2 = pRows_(rs2).rows;
      for (var i = rows2.length - 1; i >= 0; i--) {
        var r = rows2[i];
        if (pStr_(r.plan) === plan2.id && pStr_(r.type) === "peer" && pStr_(r.rater_id) === me.id && pStr_(r.target_id) !== target.id) rs2.deleteRow(r._row);
      }
    }
    asUpsert_(rs2, AS_REC_HEAD, plan2.id + "|" + kind + "|" + me.id + "|" + target.id,
      { plan: plan2.id, type: kind, rater_id: me.id, target_id: target.id, room: "'" + target.room, no: "'" + target.no, values: JSON.stringify(vals), by: me.id, at: now });
    return { ok: true, at: now.toISOString() };
  }
  return { ok: false, error: "unknown_action" };
}

