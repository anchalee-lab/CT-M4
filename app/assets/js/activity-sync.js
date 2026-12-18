/* ==========================================================================
   CT-M4 (แอปรวม) — ส่งคำตอบกิจกรรมย่อย "ระบบสมองกลฝังตัว" เข้า Google Sheet แยก
   ชีตนี้แยกจากฐานข้อมูลหลัก (Student_Summary/Quiz_Logs) ของเว็บเดิม
   ========================================================================== */
(function () {
  "use strict";

  /* ===== ตั้งค่าของครู =====
     วาง URL ของ Web App ที่ Deploy จากไฟล์ google-apps-script/Activities.gs (ลงท้ายด้วย /exec)
     ถ้ายังว่าง หน้ากิจกรรมจะแสดงปุ่ม "คัดลอกผลงาน" แทนการส่ง */
  const ACTIVITY_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbwk4FWKdAOqpz3MeMxXT87cbKhOpkvb_hCtVkODTTimemynedAibqF7Jj0Q9GXAoBCS/exec"; // ชีตคำตอบกิจกรรมในบัญชี kru-an (ย้าย 2026-12-18)

  const PROGRESS_KEY = "ctm4app_u2_progress_v1";
  const STUDENTS_KEY = "ct_m4_students_v1";
  const ACTIVE_KEY = "ct_m4_active_student_v1";

  function readJSON(key, fb) {
    try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fb : v; } catch (e) { return fb; }
  }
  function writeJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  function url() {
    let u = ACTIVITY_WEBAPP_URL;
    try { u = (localStorage.getItem("ctm4app_activity_url") || "").trim() || u; } catch (e) {}
    return u;
  }
  function isConfigured() { return /^https:\/\/script\.google\.com\/.+\/exec$/.test(url()); }

  /** ผู้เรียนที่เข้าสู่ระบบในเว็บหลัก (null ถ้ายังไม่เข้าสู่ระบบ) */
  function getUser() {
    const id = (function () { try { return localStorage.getItem(ACTIVE_KEY); } catch (e) { return null; } })();
    if (!id || id === "guest") return null;
    const st = (readJSON(STUDENTS_KEY, {}) || {})[id];
    if (!st || !st.email) return null; // ต้องยืนยันกับรายชื่อในชีตผ่านหน้า login แล้วเท่านั้น
    return { id: String(st.id), name: st.name || "", room: st.room && st.room !== "-" ? st.room : "", no: st.no ? String(st.no) : "", email: st.email || "" };
  }

  function isTeacher() {
    const t = readJSON("ct_m4_teacher_session", null);
    return Boolean(t && (t.role === "teacher" || t.role === "admin"));
  }

  function whoKey(room, no) {
    const u = getUser();
    if (u) return "id:" + u.id;
    return "rn:" + String(room || "").replace(/[^0-9/]/g, "") + "|" + String(no || "").trim();
  }
  function getProgress(key) { return (readJSON(PROGRESS_KEY, {}) || {})[key || whoKey()] || {}; }
  function record(act, room, no, info) {
    const all = readJSON(PROGRESS_KEY, {}) || {};
    const k = whoKey(room, no);
    const mine = all[k] || (all[k] = {});
    const prev = mine[act] || {};
    mine[act] = Object.assign(prev, info, { at: Date.now() });
    if (info && info.maxStep != null) mine[act].maxStep = Math.max(prev.maxStep || 0, info.maxStep);
    writeJSON(PROGRESS_KEY, all);
    return mine[act];
  }

  /**
   * ส่งคำตอบกิจกรรม
   * @param {string} activity เช่น "2.1#1"
   * @param {{room:string,no:string,name:string,partner?:string}} who
   * @param {object} fields คำตอบแต่ละช่อง
   * @returns {Promise<{ok:boolean, confirmed?:boolean, reason?:string}>}
   */
  async function submit(activity, who, fields) {
    if (!isConfigured()) return { ok: false, reason: "not_configured" };
    const u = getUser();
    const payload = {
      action: "submitActivity",
      activity: activity,
      student: {
        id: u ? u.id : "",
        email: u ? u.email : "",
        room: who.room || (u && u.room) || "",
        no: who.no || (u && u.no) || "",
        name: who.name || (u && u.name) || "",
        partner: who.partner || ""
      },
      fields: fields || {},
      client: { sentAt: new Date().toISOString(), page: location.pathname, ua: navigator.userAgent.slice(0, 160) }
    };
    const body = JSON.stringify(payload);
    try {
      const r = await fetch(url(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: body });
      const data = await r.json();
      return data && data.ok ? { ok: true, confirmed: true, row: data.row } : { ok: false, reason: (data && data.error) || "server_error" };
    } catch (err) {
      // บางเครือข่ายอ่านคำตอบจาก Apps Script ไม่ได้ (CORS) ลองส่งแบบไม่รอคำตอบ
      try {
        await fetch(url(), { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: body });
        return { ok: true, confirmed: false };
      } catch (e2) {
        return { ok: false, reason: "network_error" };
      }
    }
  }

  /** ดึงรายการกิจกรรมที่ส่งแล้วของนักเรียน (จากชีต) */
  async function fetchStatus(studentId) {
    if (!isConfigured() || !studentId) return null;
    try {
      const r = await fetch(url() + "?action=status&studentId=" + encodeURIComponent(studentId));
      const d = await r.json();
      if (d && d.ok) { lastGrades = d.grades || {}; setTimeout(showGrades, 0); }
      return d && d.ok ? d.submissions || {} : null;
    } catch (e) { return null; }
  }

  /** ผลตรวจที่ครูยืนยันแล้ว (คะแนน + ข้อเสนอแนะ) แสดงใต้สถานะกิจกรรมในหน้าหน่วย */
  let lastGrades = {};
  function showGrades() {
    document.querySelectorAll(".act-status[data-act]").forEach(function (el) {
      const g = lastGrades[el.dataset.act];
      const old = el.parentNode && el.parentNode.querySelector(".act-grade[data-for='" + el.dataset.act + "']");
      if (old) old.remove();
      if (!g) return;
      const box = document.createElement("div");
      box.className = "act-grade";
      box.dataset.for = el.dataset.act;
      box.style.cssText = "margin-top:.35rem;padding:.45rem .6rem;border-radius:10px;background:rgba(27,127,59,.08);font-size:.9rem;line-height:1.5";
      const b = document.createElement("b");
      b.textContent = "ผลตรวจจากครู: " + g.score + "/" + (g.max || 10);
      box.appendChild(b);
      if (g.note) { const p = document.createElement("div"); p.textContent = "💬 " + g.note; box.appendChild(p); }
      el.insertAdjacentElement("afterend", box);
    });
  }
  function getGrades() { return lastGrades; }

  window.ActivitySync = { url, isConfigured, getUser, isTeacher, submit, fetchStatus, getGrades, record, getProgress, whoKey };
})();
