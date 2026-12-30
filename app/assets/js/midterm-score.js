/* ==========================================================================
   คะแนนกลางภาคของฉัน (midterm-score.html) — ครูสั่ง 2026-12-28
   นักเรียนเห็นเฉพาะคะแนนของตนเองหลังเข้าสู่ระบบ: ส่ง Google ID token ให้ Code.gs (midtermScore)
   สคริปต์หาอีเมลจาก token เอง จึงเปิดดูคะแนนของคนอื่นด้วยอีเมลไม่ได้
   ========================================================================== */
(function () {
  "use strict";
  const root = document.getElementById("ms-app");
  if (!root) return;
  const SS = window.SheetsSync;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => (n == null ? "–" : String(Math.round(n * 100) / 100));
  const card = (html) => { root.innerHTML = `<section class="td-card">${html}</section>`; };

  function roundHtml(no, m) {
    const wait = '<span class="td-chip td-chip-warn">รอครูบันทึก</span>';
    const head = `<h3>กลางภาค ครั้งที่ ${no}</h3>`;
    if (!m) return `${head}<p>🔒 ครูยังไม่เปิดให้ดูคะแนน</p>`;
    if (m.exam == null && m.extra == null) return `${head}<p>ครูยังไม่ได้บันทึกคะแนนของนักเรียน</p>`;
    return `${head}
      <div class="ms-total"><span>คะแนนรวม</span><strong>${m.total == null ? "–" : fmt(m.total)}<small>/20</small></strong>${m.total == null ? "<span>จะแสดงเมื่อมีคะแนนครบทั้งสองส่วน</span>" : ""}</div>
      <table class="td-table"><tbody>
        <tr><td>คะแนนข้อสอบกลางภาค</td><td class="ms-n">${m.exam == null ? wait : `<b>${fmt(m.exam)}</b>/16`}</td></tr>
        <tr><td>คะแนนที่ครูให้เพิ่ม</td><td class="ms-n">${m.extra == null ? wait : `<b>${fmt(m.extra)}</b>/4`}</td></tr></tbody></table>
      ${m.at ? `<p class="td-mut">ปรับปรุงล่าสุด ${esc(new Date(m.at).toLocaleString("th-TH", { dateStyle: "long", timeStyle: "short" }))} น.</p>` : ""}`;
  }
  function show(student, m1, m2, sample) {
    card(`${sample ? `<div class="callout">👁️ มุมมองครู: นี่คือตัวอย่างหน้าจอด้วยคะแนนสมมุติ</div>` : ""}
      <h2>${esc(student.name)}</h2><p class="td-mut">ม.${esc(student.room)} เลขที่ ${esc(student.no)}</p>
      ${roundHtml(1, m1)}${roundHtml(2, m2)}
      <p class="td-mut">หากคะแนนไม่ถูกต้อง ให้แจ้งครูผู้สอน</p>`);
  }
  async function askSignIn(note) {
    card(`<h2>🔑 ยืนยันตัวตนเพื่อดูคะแนน</h2><p>กดปุ่มด้านล่างแล้วเลือกบัญชีโรงเรียนของตนเอง</p><div id="ms-google"></div><p class="aa-bad" id="ms-note" role="status">${note || ""}</p>`);
    const ok = await SS.renderReauthButton(document.getElementById("ms-google"), () => {
      if (SS.getStudentToken()) load();
      else askSignIn("บัญชี Google ที่เลือกไม่ตรงกับนักเรียนที่เข้าสู่ระบบอยู่ กรุณาเลือกบัญชีของตนเอง หรือออกจากระบบแล้วเข้าใหม่");
    });
    if (!ok) document.getElementById("ms-note").textContent = "โหลดปุ่ม Google ไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วรีเฟรชหน้า";
  }
  /** ลิงก์สอบปรับคะแนนครั้งที่ 1 (ครูสั่ง 2026-12-30): แสดงแม้ครูยังไม่เปิดให้ดูคะแนน */
  function showRetake() {
    const box = document.getElementById("ms-retake");
    if (!box || !window.CT_MIDTERM_RETAKE_URL) return;
    box.innerHTML = `<section class="td-card"><h2>✍️ สอบปรับคะแนนกลางภาค ครั้งที่ 1</h2>
      <p>ทำข้อสอบใน Google Form ด้วยบัญชีโรงเรียนของตนเอง</p>
      <a class="btn btn-primary" href="${esc(window.CT_MIDTERM_RETAKE_URL)}" target="_blank" rel="noopener">เข้าสอบปรับคะแนน ↗</a></section>`;
  }
  async function load() {
    const st = window.StudentStore.getActiveStudent();
    const tok = SS.getStudentToken();
    if (SS.getTeacherSession() || (st && st.id !== window.StudentStore.GUEST_ID && st.email)) showRetake();
    if (!tok && SS.getTeacherSession()) {
      show({ name: "เด็กชายตัวอย่าง ใจดี", room: "4/12", no: "1" }, { exam: 12.5, extra: 3.5, total: 16, at: "" }, { exam: 14, extra: 4, total: 18, at: "" }, true);
      return;
    }
    if (!st || st.id === window.StudentStore.GUEST_ID || !st.email) { root.innerHTML = ""; return; } // main.js แสดงกล่องให้เข้าสู่ระบบ (PRIVATE_PAGES)
    if (!tok) { askSignIn(); return; }
    card("<p>⏳ กำลังโหลดคะแนน...</p>");
    const d = await SS.apiGet("midtermScore", { idToken: tok });
    if (d && d.ok && !d.midterm && !d.midterm2) { // ครูยังไม่เปิดห้องนี้ (closed) หรือสคริปต์รุ่นก่อนที่ยังไม่มีคำสั่งนี้
      card(`<h2>🔒 ครูยังไม่เปิดให้ดูคะแนนกลางภาค</h2><p>ครูกำลังตรวจสอบคะแนน เมื่อครูเปิดแล้วจะเห็นคะแนนที่หน้านี้</p>`);
      return;
    }
    if (d && d.ok) { show(d.student, d.midterm, d.midterm2); return; }
    if (d && d.error === "login_required") { SS.setStudentToken(null); askSignIn(); return; }
    card(`<div class="callout">${d && d.error === "not_registered" ? "ไม่พบบัญชีนี้ในรายชื่อนักเรียน กรุณาแจ้งครูผู้สอน"
      : "โหลดคะแนนไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่"}</div>
      <button type="button" class="btn btn-outline" id="ms-retry">ลองใหม่</button>`);
    document.getElementById("ms-retry").addEventListener("click", load);
  }
  load();
})();
