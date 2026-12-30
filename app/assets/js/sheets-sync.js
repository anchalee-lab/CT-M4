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

  /* ---------- Google ID token ของครู (อายุ 1 ชั่วโมง) ----------
     รายงานครู/admin ต้องแนบ token ที่ยังไม่หมดอายุ ถ้าหมดแล้วจะขอใหม่แบบเงียบ ๆ (auto select)
     ถ้าขอเงียบไม่ได้ หน้าแดชบอร์ดจะแสดงปุ่ม "ลงชื่อเข้าใช้อีกครั้ง" (renderReauthButton) */
  function tokenExp(tok) {
    try {
      const part = String(tok || "").split(".")[1];
      const json = JSON.parse(decodeURIComponent(escape(atob(part.replace(/-/g, "+").replace(/_/g, "/")))));
      return Number(json.exp || 0) * 1000;
    } catch (_) { return 0; }
  }
  function tokenValid(tok) { return tokenExp(tok) - Date.now() > 90 * 1000; }

  let gsiPromise = null;
  function loadGsi() {
    if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve(true);
    if (gsiPromise) return gsiPromise;
    gsiPromise = new Promise((resolve) => {
      const sc = document.createElement("script");
      sc.src = "https://accounts.google.com/gsi/client";
      sc.async = true;
      sc.onload = () => resolve(true);
      sc.onerror = () => { gsiPromise = null; resolve(false); };
      document.head.appendChild(sc);
    });
    return gsiPromise;
  }

  function tokenEmail(tok) {
    try {
      const part = String(tok || "").split(".")[1];
      return String(JSON.parse(decodeURIComponent(escape(atob(part.replace(/-/g, "+").replace(/_/g, "/"))))).email || "").toLowerCase();
    } catch (_) { return ""; }
  }

  /* ---------- Google ID token ของนักเรียน (ใช้ดูคะแนนกลางภาค) ----------
     เก็บใน sessionStorage: ปิดแท็บแล้วหาย, ใช้ได้เฉพาะเมื่อเป็นบัญชีเดียวกับนักเรียนที่เข้าสู่ระบบอยู่ */
  const STUDENT_TOKEN_KEY = "ct_m4_student_token";
  function activeStudentEmail() {
    const st = window.StudentStore && window.StudentStore.getActiveStudent();
    return st && st.id !== window.StudentStore.GUEST_ID && st.email ? String(st.email).trim().toLowerCase() : "";
  }
  function setStudentToken(tok) {
    try {
      if (tok) sessionStorage.setItem(STUDENT_TOKEN_KEY, tok);
      else sessionStorage.removeItem(STUDENT_TOKEN_KEY);
    } catch (_) {}
  }
  function getStudentToken() {
    let tok = "";
    try { tok = sessionStorage.getItem(STUDENT_TOKEN_KEY) || ""; } catch (_) {}
    const email = activeStudentEmail();
    return tok && email && tokenValid(tok) && tokenEmail(tok) === email ? tok : null;
  }

  let reauthWaiters = [];
  function onFreshCredential(resp) {
    const tok = resp && resp.credential;
    const t = getTeacherSession();
    if (tok && !t) setStudentToken(tok);
    if (tok && t) setTeacherSession(Object.assign({}, t, { idToken: tok, tokenAt: Date.now() }));
    const w = reauthWaiters; reauthWaiters = [];
    w.forEach((fn) => fn(tok || null));
  }
  let gsiInited = false;
  async function initGsi() {
    if (!(await loadGsi())) return false;
    if (!gsiInited) {
      const t = getTeacherSession();
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID, callback: onFreshCredential, auto_select: true, ux_mode: "popup",
        login_hint: (t && t.email) || activeStudentEmail() || undefined
      });
      gsiInited = true;
    }
    return true;
  }

  /** คืน ID token ของครูที่ยังใช้ได้ (ขอใหม่แบบเงียบถ้าหมดอายุ) หรือ null */
  async function getFreshIdToken() {
    const t = getTeacherSession();
    if (!t) return null;
    if (tokenValid(t.idToken)) return t.idToken;
    if (!(await initGsi())) return null;
    return new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      reauthWaiters.push(finish);
      try {
        window.google.accounts.id.prompt((n) => {
          if (n && (n.isNotDisplayed && n.isNotDisplayed() || n.isSkippedMoment && n.isSkippedMoment())) finish(null);
        });
      } catch (_) { finish(null); }
      setTimeout(() => finish(null), 12000);
    });
  }

  /** แสดงปุ่ม Google ให้ครู (หรือนักเรียนในหน้าคะแนน) ลงชื่อเข้าใช้อีกครั้งเพื่อต่ออายุ token แล้วเรียก onDone(token) */
  async function renderReauthButton(el, onDone) {
    if (!el || !(await initGsi())) return false;
    reauthWaiters.push((tok) => { if (tok && onDone) onDone(tok); });
    window.google.accounts.id.renderButton(el, { theme: "filled_blue", size: "large", shape: "pill", text: "signin_with", locale: "th" });
    return true;
  }

  /* ---------- โหมดการแสดงผลของครู (ครูสั่ง 2026-12-18) ----------
     "teacher" = การจัดการสำหรับครู, "admin" = การจัดการสำหรับผู้ดูแลระบบ (เฉพาะ role admin), "student" = ดูหน้าจอแบบนักเรียน */
  const VIEW_MODE_KEY = "ct_m4_view_mode";
  function getViewMode() {
    const t = getTeacherSession();
    if (!t || (t.role !== "teacher" && t.role !== "admin")) return "student";
    let m = "";
    try { m = localStorage.getItem(VIEW_MODE_KEY) || ""; } catch (_) {}
    if (m === "admin" && t.role !== "admin") m = "teacher";
    return m === "student" || m === "admin" || m === "teacher" ? m : "teacher";
  }
  function setViewMode(m) {
    try { localStorage.setItem(VIEW_MODE_KEY, m); } catch (_) {}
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

  /** ส่งร่องรอย "ลองคิด" 1 ครั้ง → แท็บ Try_Logs (เฉพาะนักเรียนที่เข้าสู่ระบบแล้ว) */
  async function logTryAttempt(info) {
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
        body: JSON.stringify(Object.assign({ action: "tryLog", email: st.email }, info || {}))
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: "network_error" };
    }
  }

  /** ส่งผลแบบทดสอบก่อน/หลังเรียน (คะแนน + ผลรายข้อ) → แท็บ PrePost_Tests */
  /** แบบวัดสมรรถนะการคิดขั้นสูง: ส่งคำตอบปลายเปิด (Code.gs action hotLog → แท็บ HOT_Tests) */
  async function logHot(info) {
    if (!window.StudentStore) return { ok: false, reason: "no_store" };
    const st = window.StudentStore.getActiveStudent();
    if (!st || st.id === window.StudentStore.GUEST_ID || !st.email) return { ok: false, reason: "guest" };
    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) return { ok: false, reason: "not_configured" };
    try {
      await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({ action: "hotLog", email: st.email }, info || {})) });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: "network_error" };
    }
  }

  async function logPrePost(info) {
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
        body: JSON.stringify(Object.assign({ action: "prePostLog", email: st.email }, info || {}))
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: "network_error" };
    }
  }

  /** ส่งผลเกมการเรียนรู้ 1 รอบ → แท็บ Game_Logs (เฉพาะนักเรียนที่เข้าสู่ระบบแล้ว) */
  async function logGame(info) {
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
        body: JSON.stringify(Object.assign({ action: "gameLog", email: st.email }, info || {}))
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: "network_error" };
    }
  }

  /** เรียก GET action ทั่วไปของ Code.gs แล้วคืน JSON (null ถ้าเชื่อมต่อไม่ได้) */
  /** บันทึกการสอบ (เข้าสอบ/ออกจากหน้าสอบ/สอบเสร็จ) ส่งยอดสะสมทุกครั้ง ครั้งที่ส่งไม่ถึงจึงถูกแทนด้วยครั้งถัดไป */
  function sendExamLog(info) {
    const url = getWebAppUrl();
    if (!url || !url.startsWith("https://script.google.com/")) return;
    try {
      fetch(url, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({ action: "examLog" }, info)) }).catch(() => {});
    } catch (_) {}
  }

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
    logTryAttempt,
    logPrePost,
    logHot,
    logGame,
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
    setTeacherSession,
    setStudentToken,
    sendExamLog,
    getStudentToken,
    getFreshIdToken,
    renderReauthButton,
    getViewMode,
    setViewMode
  };
})();
