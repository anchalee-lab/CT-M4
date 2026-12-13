/* ==========================================================================
   Computing Science M.4 — Google Sheets Cloud Sync Client
   Target Spreadsheet ID: 1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY
   ========================================================================== */

(function () {
  "use strict";

  const SPREADSHEET_ID = "1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY";
  const STORAGE_URL_KEY = "ct_m4_sheets_webapp_url";

  // URL ของ Google Apps Script Web App ที่ Deploy แล้ว (ลงท้ายด้วย /exec)
  const DEFAULT_WEB_APP_URL = "https://script.google.com/a/macros/hatyaiwit.ac.th/s/AKfycbwIRP0zSt_axB5-0lG-tcmL6aIrl3ccDT103iEn3ZEJ2TNT5zoax33mOyr34FT0LeUV6Q/exec";

  function getWebAppUrl() {
    const saved = (localStorage.getItem(STORAGE_URL_KEY) || "").trim();
    return saved || DEFAULT_WEB_APP_URL;
  }

  function setWebAppUrl(url) {
    const clean = (url || "").trim();
    if (clean) {
      localStorage.setItem(STORAGE_URL_KEY, clean);
    } else {
      localStorage.removeItem(STORAGE_URL_KEY);
    }
    window.dispatchEvent(new CustomEvent("ct:sheetsconfig", { detail: { url: clean } }));
  }

  function isConfigured() {
    const url = getWebAppUrl();
    return Boolean(url && url.startsWith("https://script.google.com/"));
  }

  /**
   * ส่งข้อมูลการเรียนของนักเรียนปัจจุบันไปยัง Google Sheet
   * @param {object} [eventInfo] เช่น { type: "Checklist", targetId: "u1-c1", score: 5, total: 5, passed: true }
   * @returns {Promise<{ok: boolean, reason?: string}>}
   */
  async function syncActiveStudent(eventInfo) {
    if (!window.StudentStore) return { ok: false, reason: "no_store" };
    const st = window.StudentStore.getActiveStudent();
    if (!st || st.id === window.StudentStore.GUEST_ID) {
      return { ok: false, reason: "guest" };
    }

    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) {
      return { ok: false, reason: "not_configured" };
    }

    const payload = {
      spreadsheetId: SPREADSHEET_ID,
      student: st,
      summary: window.StudentStore.computeSummary(st),
      event: eventInfo || null
    };

    try {
      // ใช้ mode: "no-cors" + text/plain เพื่อหลีกเลี่ยง CORS preflight ของ Apps Script
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: "network_error", error: String(err) };
    }
  }

  /**
   * ตรวจสอบบัญชี Gmail ว่าอยู่ในรายชื่อนักเรียน (Students_Roster) หรือไม่
   * @param {string} email
   * @param {string} [studentId]
   * @returns {Promise<{ok: boolean, found?: boolean, student?: object, reason?: string}>}
   */
  async function verifyStudentByEmail(email, studentId) {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanId = (studentId || "").trim();
    if (!cleanEmail) return { ok: false, reason: "empty_email" };

    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) {
      return { ok: false, reason: "not_configured" };
    }

    const query =
      url +
      (url.includes("?") ? "&" : "?") +
      "action=verifyEmail&email=" +
      encodeURIComponent(cleanEmail) +
      (cleanId ? "&studentId=" + encodeURIComponent(cleanId) : "");

    try {
      const resp = await fetch(query, { method: "GET" });
      if (!resp.ok) return { ok: false, reason: "http_error" };
      const data = await resp.json();
      return data;
    } catch (err) {
      return { ok: false, reason: "network_error", error: String(err) };
    }
  }

  window.SheetsSync = {
    SPREADSHEET_ID,
    SHEET_URL: `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`,
    getWebAppUrl,
    setWebAppUrl,
    isConfigured,
    syncActiveStudent,
    verifyStudentByEmail
  };
})();
