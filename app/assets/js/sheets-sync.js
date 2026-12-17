/* ==========================================================================
   Computing Science M.4 — Google Sheets Cloud Sync Client
   Target Spreadsheet ID: 1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY
   ========================================================================== */

(function () {
  "use strict";

  const SPREADSHEET_ID = "1bYYmXNz4Mn5BhfSIo0EFx9XRYD3XH2Iotoa5lRW66BY";
  const STORAGE_URL_KEY = "ct_m4_sheets_webapp_url";

  // URL ของ Google Apps Script Web App ที่ Deploy แล้ว (ลงท้ายด้วย /exec)
  const DEFAULT_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbwIRP0zSt_axB5-0lG-tcmL6aIrl3ccDT103iEn3ZEJ2TNT5zoax33mOyr34FT0LeUV6Q/exec";

  // OAuth Client ID สำหรับปุ่ม "ลงชื่อเข้าใช้ด้วย Google" (ว่าง = ใช้การเข้าสู่ระบบแบบเดิม)
  const GOOGLE_CLIENT_ID = "170790815313-4gmmlfmptpijvqeras3ebdgps4oo30na.apps.googleusercontent.com";

  const RETIRED_WEB_APP_IDS = ["AKfycbyCTCpQj0n1tx2XL3uwzfAhsFX290eLC3Zir3vpf83VEZQV6Lpm_vsZlnwoMFFDwLkH"];

  function getWebAppUrl() {
    let saved = (localStorage.getItem(STORAGE_URL_KEY) || "").trim();
    // URL เดิมที่เลิกใช้แล้ว (ก่อนรองรับ Sign in with Google) → ล้างทิ้งให้ใช้ค่าเริ่มต้นใหม่
    if (saved && RETIRED_WEB_APP_IDS.some((id) => saved.includes(id))) {
      localStorage.removeItem(STORAGE_URL_KEY);
      saved = "";
    }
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
    // ส่งเฉพาะนักเรียนที่ยืนยันอีเมลกับรายชื่อในชีตแล้ว (ชื่อจึงตรงกับชีตเสมอ)
    if (!st || st.id === window.StudentStore.GUEST_ID || !st.email) {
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

  /**
   * ตรวจสอบสิทธิ์ครูผู้สอน / Admin จากแท็บ Teachers
   */
  async function verifyTeacher(email, pin) {
    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) {
      return { ok: false, reason: "not_configured" };
    }
    const query =
      url +
      (url.includes("?") ? "&" : "?") +
      "action=verifyTeacher&email=" +
      encodeURIComponent((email || "").trim().toLowerCase()) +
      "&pin=" +
      encodeURIComponent((pin || "").trim());
    try {
      const resp = await fetch(query, { method: "GET" });
      if (!resp.ok) return { ok: false, reason: "http_error" };
      return await resp.json();
    } catch (err) {
      return { ok: false, reason: "network_error", error: String(err) };
    }
  }

  async function getRooms() {
    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) return { ok: false, rooms: [] };
    try {
      const resp = await fetch(url + (url.includes("?") ? "&" : "?") + "action=getRooms");
      return await resp.json();
    } catch (_) {
      return { ok: false, rooms: [] };
    }
  }

  async function getRosterByRoom(room) {
    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) return { ok: false, students: [] };
    try {
      const resp = await fetch(
        url + (url.includes("?") ? "&" : "?") + "action=getRoster&room=" + encodeURIComponent(room || "")
      );
      return await resp.json();
    } catch (_) {
      return { ok: false, students: [] };
    }
  }

  async function adminPostAction(payload) {
    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) {
      return { ok: false, reason: "not_configured" };
    }
    try {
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

  /** ส่ง ID token จาก Google ให้สคริปต์ตรวจ แล้วจับคู่กับแท็บ Teachers / Students_Roster */
  async function googleLogin(credential) {
    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) return { ok: false, reason: "not_configured" };
    try {
      const resp = await fetch(url + (url.includes("?") ? "&" : "?") + "action=googleLogin&credential=" + encodeURIComponent(credential || ""));
      if (!resp.ok) return { ok: false, reason: "http_error" };
      return await resp.json();
    } catch (err) {
      return { ok: false, reason: "network_error", error: String(err) };
    }
  }

  const TEACHER_SESSION_KEY = "ct_m4_teacher_session";

  function getTeacherSession() {
    try {
      const raw = localStorage.getItem(TEACHER_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function setTeacherSession(teacherObj) {
    if (teacherObj) {
      localStorage.setItem(TEACHER_SESSION_KEY, JSON.stringify(teacherObj));
    } else {
      localStorage.removeItem(TEACHER_SESSION_KEY);
    }
  }

  /**
   * นับผู้เข้าใช้เว็บ (ส่งไปที่ Code.gs action=visit) แล้วคืนสถิติ
   * count: "1" = นับครั้งเข้าเว็บ (+ผู้ใช้), "u" = นับเฉพาะผู้ใช้ที่เพิ่งเข้าสู่ระบบ, "0" = อ่านอย่างเดียว
   */
  async function recordVisit(count, user) {
    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) return { ok: false, reason: "not_configured" };
    try {
      const q = "action=visit&count=" + encodeURIComponent(count || "0") + "&user=" + encodeURIComponent(user || "");
      const resp = await fetch(url + (url.includes("?") ? "&" : "?") + q);
      if (!resp.ok) return { ok: false, reason: "http_error" };
      return await resp.json();
    } catch (err) {
      return { ok: false, reason: "network_error" };
    }
  }

  /** ส่งผลห้องทดลอง Arduino จำลอง 1 ครั้ง (เฉพาะนักเรียนที่เข้าสู่ระบบแล้ว) */
  async function logSimAttempt(info) {
    if (!window.StudentStore) return { ok: false, reason: "no_store" };
    const st = window.StudentStore.getActiveStudent();
    if (!st || st.id === window.StudentStore.GUEST_ID || !st.email) return { ok: false, reason: "guest" };
    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) return { ok: false, reason: "not_configured" };
    try {
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({ action: "simLog", email: st.email }, info || {}))
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: "network_error" };
    }
  }

  /** เรียก GET action ทั่วไปของ Code.gs แล้วคืน JSON (null ถ้าเชื่อมต่อไม่ได้) */
  async function apiGet(action, params) {
    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) return null;
    const q = new URLSearchParams(Object.assign({ action: action }, params || {})).toString();
    try {
      const resp = await fetch(url + (url.includes("?") ? "&" : "?") + q);
      if (!resp.ok) return null;
      return await resp.json();
    } catch (_) {
      return null;
    }
  }

  window.SheetsSync = {
    apiGet,
    logSimAttempt,
    recordVisit,
    SPREADSHEET_ID,
    SHEET_URL: `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`,
    getWebAppUrl,
    setWebAppUrl,
    isConfigured,
    syncActiveStudent,
    verifyStudentByEmail,
    verifyTeacher,
    getRooms,
    getRosterByRoom,
    adminPostAction,
    GOOGLE_CLIENT_ID,
    googleLogin,
    getTeacherSession,
    setTeacherSession
  };
})();
