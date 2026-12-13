/**
 * ============================================================================
 * Computing Science M.4 (วิทยาการคำนวณ ม.4) — Google Sheets Backend
 * Target Spreadsheet ID: 1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY
 *
 * โครงสร้างชีตที่สร้างให้อัตโนมัติ (2 แท็บ):
 *  1. Student_Summary — สรุปคะแนนรายบุคคล (1 แถวต่อ 1 รหัสนักเรียน อัปเดตทับอัตโนมัติ)
 *  2. Quiz_Logs       — ประวัติการทำแบบทดสอบทุกครั้ง (เก็บ Log เรียงตามเวลา)
 *
 * วิธีติดตั้ง (ใช้เวลา ~2 นาที):
 *  1. เปิด Google Sheet: https://docs.google.com/spreadsheets/d/1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY/edit
 *  2. ไปที่เมนู ส่วนขยาย (Extensions) -> Apps Script
 *  3. วางโค้ดนี้ทั้งหมดแทนโค้ดเดิม แล้วกด บันทึก (Ctrl+S)
 *  4. เลือกฟังก์ชัน setupSheets แล้วกด เรียกใช้ (Run) 1 ครั้ง เพื่อสร้างหัวตารางทั้ง 2 แท็บ
 *  5. กดปุ่ม ทำให้ใช้งานได้ (Deploy) -> การทำให้ใช้งานได้รายการใหม่ (New deployment)
 *     - ประเภท: เว็บแอป (Web app)
 *     - ดำเนินการในฐานะ: ฉัน (Me)
 *     - ผู้ที่มีสิทธิ์เข้าถึง: ทุกคน (Anyone)
 *  6. คัดลอก URL ของ Web App (ลงท้ายด้วย /exec) ไปวางใน assets/js/sheets-sync.js
 * ============================================================================
 */

const SPREADSHEET_ID = "1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY";
const SUMMARY_SHEET_NAME = "Student_Summary";
const LOG_SHEET_NAME = "Quiz_Logs";
const ROSTER_SHEET_NAME = "Students_Roster";

const SUMMARY_HEADERS = [
  "รหัสนักเรียน",
  "ชื่อ-สกุล",
  "ห้องเรียน",
  "เช็กลิสต์ผ่าน (/12)",
  "Quiz ท้ายหน่วยผ่าน (/3)",
  "คะแนนรวม (/75)",
  "ความคืบหน้า (%)",
  "U1.1 ความหมาย",
  "U1.2 4 องค์ประกอบ",
  "U1.3 นามธรรม",
  "U1.4 กรณีศึกษา",
  "U2.1 IPO",
  "U2.2 Pseudocode",
  "U2.3 Flowchart",
  "U2.4 Search & Sort",
  "U3.1 ปัญหา/ขอบเขต",
  "U3.2 บูรณาการ",
  "U3.3 วางแผน/พัฒนา",
  "U3.4 ทดสอบ/รายงาน",
  "Quiz หน่วย 1",
  "Quiz หน่วย 2",
  "Quiz หน่วย 3",
  "อัปเดตล่าสุด"
];

const LOG_HEADERS = [
  "วันเวลา",
  "รหัสนักเรียน",
  "ชื่อ-สกุล",
  "ห้องเรียน",
  "ประเภท",
  "รหัสหัวข้อ",
  "คะแนนที่ได้",
  "คะแนนเต็ม",
  "ผลการประเมิน"
];

/**
 * รันฟังก์ชันนี้ 1 ครั้งเพื่อสร้างและจัดรูปแบบทั้ง 2 ชีตให้พร้อมใช้งานทันที
 */
function setupSheets() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ensureSheetWithHeaders_(ss, SUMMARY_SHEET_NAME, SUMMARY_HEADERS);
  ensureSheetWithHeaders_(ss, LOG_SHEET_NAME, LOG_HEADERS);
}

function ensureSheetWithHeaders_(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  const isEmpty = firstRow.every((cell) => cell === "");
  if (isEmpty) {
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

/**
 * รับข้อมูล JSON ที่ส่งมาจากเว็บไซต์ (POST)
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const payload = JSON.parse(raw);

    if (!payload || !payload.student || !payload.student.id) {
      return jsonResponse_({ ok: false, error: "Missing student data" });
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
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
      timestamp
    ];

    // Upsert by Student ID (column A)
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

    // Append detailed quiz event log if present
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
 * ตรวจสอบสถานะการเชื่อมต่อ และตรวจสอบบัญชีอีเมลนักเรียนจากแท็บ Students_Roster (GET)
 * ตัวอย่าง: ?action=verifyEmail&email=53746@hatyaiwit.ac.th&studentId=53746
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    if (params.action === "verifyEmail") {
      const email = String(params.email || "").trim().toLowerCase();
      const studentId = String(params.studentId || "").trim();

      if (!email) {
        return jsonResponse_({ ok: true, found: false, reason: "empty_email" });
      }

      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      const rosterSheet = ss.getSheetByName(ROSTER_SHEET_NAME);
      if (!rosterSheet) {
        return jsonResponse_({ ok: false, error: "Students_Roster sheet not found" });
      }

      const values = rosterSheet.getDataRange().getValues();
      // Expected columns: student_id(0), room(1), no(2), prefix(3), first_name(4), last_name(5), email(6), active(7)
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

    return jsonResponse_({
      ok: true,
      service: "Computing Science M.4 Learning Records & Student Auth API",
      spreadsheetId: SPREADSHEET_ID
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
