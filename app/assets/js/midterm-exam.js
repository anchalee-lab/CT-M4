/* ==========================================================================
   หน้าสอบปรับคะแนนกลางภาค ครั้งที่ 1 (midterm-exam.html) — ครูสั่ง 2026-12-30
   - เปิด Google Form ในหน้านี้แบบเต็มจอ และล็อกบทเรียนทั้งแอป (CTExam ใน main.js)
   - เบราว์เซอร์ไม่ให้เว็บปิดกั้นเว็บอื่น จึงใช้วิธีบังข้อสอบ นับครั้ง และส่งให้ครู (examLog ใน Code.gs) เมื่อออกจากหน้าสอบ
   - ถ้าฟอร์มไม่ขึ้นในกรอบ (เช่น ต้องลงชื่อเข้าใช้ Google) เปิดในแท็บใหม่ได้ โดยบันทึกให้ครูเห็น
   ========================================================================== */
(function () {
  "use strict";
  const root = document.getElementById("ex-app");
  if (!root) return;
  // ปลายทางของ MIDTERM_RETAKE_URL (forms.gle) ถ้าเปลี่ยนฟอร์มต้องแก้ทั้งสองที่
  const FORM = "https://docs.google.com/forms/d/e/1FAIpQLSe-xzDsUQvtVbyGGktV6u9y99gP6LqyFz0pWjjbT26y_weZTg/viewform";
  const X = window.CTExam, SS = window.SheetsSync, Store = window.StudentStore;
  const GRACE = 1500; // หลุดโฟกัสไม่ถึง 1.5 วินาทีไม่นับ
  let rec = null, stage = null, awayAt = 0, blurAt = 0, timer = null;

  const card = (html) => { root.innerHTML = `<section class="td-card">${html}</section>`; };
  const save = () => X.set(rec);
  const log = (state) => SS.sendExamLog({ email: rec.email, session: String(rec.t), leaves: rec.leaves, away: Math.round(rec.away), external: !!rec.external, state });

  function home() {
    if (stage) return;
    if (SS.getTeacherSession()) {
      card(`<h2>👁️ มุมมองครู</h2><p>นักเรียนห้องที่ครูเปิดจะเห็นข้อตกลงและปุ่มเริ่มสอบที่หน้านี้</p><a class="btn btn-primary" href="teacher-dashboard.html#midterm">ไปที่ปุ่มเปิด/ปิดลิงก์</a>`);
      return;
    }
    const st = Store.getActiveStudent();
    if (!st || st.id === Store.GUEST_ID || !st.email) { root.innerHTML = ""; return; }
    rec = X.get();
    if (rec && rec.id !== st.id) { card(`<h2>🔒 เครื่องนี้อยู่ระหว่างสอบของนักเรียนคนอื่น</h2><p>ใช้สอบได้เมื่อครูปิดการสอบของห้องนั้นแล้ว กรุณาแจ้งครู</p>`); return; }
    if (rec && rec.ended) {
      card(`<h2>✅ บันทึกว่าสอบเสร็จแล้ว</h2><p>บทเรียนจะเปิดอีกครั้งเมื่อครูปิดการสอบของห้อง</p>
        <div class="aa-actions"><button type="button" class="btn btn-outline" data-ex="start">ยังส่งไม่เรียบร้อย กลับเข้าหน้าสอบ</button></div>`);
      return;
    }
    if (!rec && !window.CTRetake.open()) { card(`<h2>🔒 ครูยังไม่เปิดสอบ</h2><p>เมื่อครูเปิดแล้ว ให้รีเฟรชหน้านี้</p>`); return; }
    card(`<h2>${rec ? "สอบค้างอยู่" : "ข้อตกลงก่อนเริ่มสอบ"}</h2><ul class="ex-rules">
      <li>บทเรียนและกิจกรรมทั้งหมดในแอปจะปิด จนกว่าครูจะปิดการสอบ</li>
      <li>ห้ามเปิดเว็บ แท็บ หรือแอปอื่น ทุกครั้งที่ออกจากหน้าสอบ ระบบจะบังข้อสอบ นับครั้ง และแจ้งครู</li>
      <li>ปิดการแจ้งเตือน และตั้งหน้าจอไม่ให้ดับก่อนเริ่ม</li>
      <li>ทำเสร็จแล้วกด "ส่ง" ใน Google Form ก่อน แล้วจึงกด "สอบเสร็จแล้ว"</li></ul>
      <button type="button" class="btn btn-primary" data-ex="start">${rec ? "กลับไปทำข้อสอบ" : "รับทราบ เริ่มสอบ"}</button>`);
  }

  function fullscreen() {
    const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (f && !document.fullscreenElement) try { const p = f.call(el); if (p && p.catch) p.catch(() => {}); } catch (_) {}
  }
  function start() {
    const st = Store.getActiveStudent();
    rec = X.get() || { id: st.id, room: st.room, email: st.email, t: Date.now(), leaves: 0, away: 0 };
    delete rec.ended;
    save(); fullscreen(); log("start");
    root.innerHTML = "";
    stage = document.createElement("div");
    stage.className = "ex-stage";
    stage.innerHTML = `<div class="ex-bar"><b>✍️ สอบปรับคะแนน ครั้งที่ 1</b><span data-ex-count></span>
        <button type="button" class="btn btn-outline btn-sm" data-ex="tab">ฟอร์มไม่ขึ้น? เปิดในแท็บใหม่</button>
        <button type="button" class="btn btn-primary btn-sm" data-ex="end">สอบเสร็จแล้ว</button></div>
      <iframe class="ex-frame" src="${FORM}?embedded=true" title="ข้อสอบปรับคะแนนกลางภาค ครั้งที่ 1"></iframe>
      <div class="ex-cover" role="alertdialog" aria-label="ออกจากหน้าสอบ" hidden></div>`;
    document.body.appendChild(stage);
    document.body.classList.add("ex-on");
    count();
    awayAt = blurAt = 0;
    timer = setInterval(watch, 500);
  }
  function count() { stage.querySelector("[data-ex-count]").textContent = rec.leaves ? `ออกจากหน้าสอบ ${rec.leaves} ครั้ง` : ""; }
  function cover(html) { const c = stage.querySelector(".ex-cover"); c.innerHTML = `<div class="ct-gate-card">${html}</div>`; c.hidden = false; }

  function leave() {
    if (!stage || awayAt || rec.external) return;
    awayAt = Date.now(); rec.leaves++; save(); count(); log("away");
    cover(`<div class="ct-gate-icon" aria-hidden="true">⚠️</div><h1>ออกจากหน้าสอบ ครั้งที่ ${rec.leaves}</h1><p>ระบบบันทึกและแจ้งครูแล้ว คำตอบที่ทำไว้ยังอยู่</p>
      <button type="button" class="btn btn-primary" data-ex="back">กลับไปทำข้อสอบ</button>`);
  }
  function back() {
    if (awayAt) { rec.away += (Date.now() - awayAt) / 1000; awayAt = 0; save(); log("start"); }
    blurAt = 0; stage.querySelector(".ex-cover").hidden = true; fullscreen();
  }
  /** hasFocus() เป็นจริงเมื่อพิมพ์อยู่ในกรอบ Google Form ด้วย จึงแยกการออกไปแอป/หน้าต่างอื่นได้ */
  function watch() {
    if (!stage || awayAt) return;
    if (document.hasFocus()) { blurAt = 0; return; }
    if (!blurAt) blurAt = Date.now(); else if (Date.now() - blurAt >= GRACE) leave();
  }
  function end() {
    if (!confirm('กด "ส่ง" ใน Google Form แล้วใช่ไหม\nถ้ายังไม่ส่ง คำตอบจะไม่ถึงครู')) { blurAt = 0; return; }
    clearInterval(timer);
    rec.ended = Date.now(); save(); log("end");
    stage.remove(); stage = null; document.body.classList.remove("ex-on");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    home();
  }
  function openTab() {
    if (!confirm("ใช้เมื่อฟอร์มไม่ขึ้นเท่านั้น ระบบจะบันทึกให้ครูทราบว่าสอบในแท็บใหม่")) { blurAt = 0; return; }
    rec.external = true; save(); log("start");
    window.open(FORM, "_blank", "noopener");
    cover(`<div class="ct-gate-icon" aria-hidden="true">↗</div><h1>กำลังสอบในแท็บใหม่</h1><p>ส่งคำตอบแล้วกลับมากด "สอบเสร็จแล้ว"</p>
      <div class="ct-gate-actions"><a class="btn btn-outline" href="${FORM}" target="_blank" rel="noopener">เปิดฟอร์มอีกครั้ง</a><button type="button" class="btn btn-primary" data-ex="end">สอบเสร็จแล้ว</button></div>`);
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-ex]");
    if (b) ({ start, back, end, tab: openTab })[b.dataset.ex]();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) leave(); });
  window.addEventListener("ct:hotgate", home);
  window.addEventListener("ct:studentchange", home);
  // ครูปิดการสอบแล้ว: ปลดล็อกเมื่อเปิดหน้านี้ใหม่ (ไม่ตัดคนที่กำลังทำข้อสอบอยู่)
  home();
  if (X.get()) X.check().then(home);
})();
