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
 */

// (ไม่บังคับ) ใส่รหัสชีตฐานข้อมูลหลัก CT-M4 เพื่อตรวจว่ารหัสนักเรียน/อีเมลอยู่ในแท็บ Students_Roster
// เว้นว่างไว้ = ไม่ตรวจ (บันทึกทุกการส่ง และใส่ "verified" = no)
var ROSTER_SPREADSHEET_ID = "1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY";
// ถ้าว่าง ใช้ชีตที่ผูกกับสคริปต์นี้
var ACTIVITY_SPREADSHEET_ID = "1Zlv5wwCVGSm9fkjF96dgGn_l1xcs23GS1mX6TCnYh7Y";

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
