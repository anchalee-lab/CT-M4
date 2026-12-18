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
  if (p.action === "status" && p.studentId) {
    var sum = book_().getSheetByName(SUMMARY_SHEET);
    if (!sum || sum.getLastRow() < 2) return json_({ ok: true, submissions: {} });
    var vals = sum.getDataRange().getValues(), head = vals[0];
    for (var i = 1; i < vals.length; i++) {
      if (String(vals[i][0]).replace(/^'/, "") === String(p.studentId)) {
        var out = {};
        for (var c = 6; c < head.length; c++) if (vals[i][c]) out[head[c]] = new Date(vals[i][c]).toISOString();
        return json_({ ok: true, submissions: out });
      }
    }
    return json_({ ok: true, submissions: {} });
  }
  return json_({ ok: true, service: "ct-m4-activities", time: Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd HH:mm:ss") });
}

/* ==========================================================================
 * โครงงานกลุ่ม หน่วยที่ 3 (STEM 6 ขั้น) — ครูสั่ง 2026-12-17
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
      return { email: email, name: String(rows[i][1] || ""), role: String(rows[i][3] || "teacher").trim().toLowerCase() };
    }
  }
  return null;
}

function pRoomKey_(r) { return pStr_(r).replace(/\s/g, ""); }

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
    });
    return { ok: true, teacher: t.name, groups: groups };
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
var REPORT_KEEP = ["mode", "gameTotal", "video", "photo", "wokwi", "tinkercad", "partner", "verified"];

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
        if (!k) return;
        var cur = per[k] || (per[k] = { n: 0 });
        cur.n++;
        cur.at = pIso_(r.timestamp);
        cur.row = r._row;
        cur.id = pStr_(r.student_id); cur.room = pStr_(r.room); cur.no = pStr_(r.no); cur.name = pStr_(r.name);
        REPORT_KEEP.forEach(function (f) { if (r[f] !== undefined && r[f] !== "") cur[f] = pStr_(r[f]).slice(0, 300); });
      });
      acts[name] = per;
    });
    var grades = {};
    var gsh = ss.getSheetByName("Activity_Grades");
    if (gsh && gsh.getLastRow() > 1) {
      pRows_(gsh).rows.forEach(function (g) {
        grades[pStr_(g.activity) + "|" + pStr_(g.student_id)] = {
          score: g.score === "" ? "" : Number(g.score), max: Number(g.max) || "", note: pStr_(g.note), by: pStr_(g.teacher), at: pIso_(g.timestamp)
        };
      });
    }
    return { ok: true, teacher: t.name, activities: acts, grades: grades };
  }
  if (p.action === "teacher_activity_detail") {
    var act = String(p.activity || "");
    if (!isActivitySheet_(act)) return { ok: false, error: "bad_activity" };
    var sh2 = ss.getSheetByName(act);
    if (!sh2) return { ok: true, found: false };
    var d = pRows_(sh2), last = null;
    d.rows.forEach(function (r) { if (aKey_(r) === String(p.studentId || "")) last = r; });
    if (!last) return { ok: true, found: false };
    var fields = {};
    d.head.forEach(function (h) { if (h && last[h] !== "" && last[h] != null) fields[h] = h === "timestamp" ? pIso_(last[h]) : pStr_(last[h]); });
    return { ok: true, found: true, fields: fields, order: d.head };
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

function gradeActivity_(data, lock) {
  var t = pTeacher_(data.idToken);
  if (!t) return { ok: false, error: "teacher_only" };
  var act = String(data.activity || "");
  if (!isActivitySheet_(act) || !data.studentId) return { ok: false, error: "bad_request" };
  var score = data.score === "" || data.score == null ? "" : Number(data.score);
  if (score !== "" && (isNaN(score) || score < 0 || score > 1000)) return { ok: false, error: "bad_score" };
  lock.waitLock(20000);
  var sh = pSheet_("Activity_Grades", AG_HEAD);
  sh.appendRow([new Date(), act, "'" + pStr_(data.studentId), clip_(data.name), "'" + pStr_(data.room), score,
    Number(data.max) || 10, clip_(String(data.note || "").slice(0, 2000)), t.name || t.email]);
  return { ok: true, at: new Date().toISOString(), by: t.name || t.email };
}
