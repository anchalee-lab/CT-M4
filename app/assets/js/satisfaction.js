/* แบบประเมินความพึงพอใจ ฉบับนักเรียน (satisfaction.html): ยืนยันตัวตนด้วย Google ID token เหมือนหน้าคะแนนกลางภาค */
(function () {
  "use strict";
  const root = document.getElementById("sat-app");
  if (!root) return;
  const SS = window.SheetsSync, SF = window.SatisForm;
  const card = (html) => { root.innerHTML = `<section class="td-card">${html}</section>`; };

  async function askSignIn(note) {
    card(`<h2>🔑 ยืนยันตัวตนก่อนทำแบบประเมิน</h2><p>ใช้ตรวจว่าแต่ละคนส่งได้ 1 ครั้งเท่านั้น ระบบไม่บันทึกชื่อคู่กับคำตอบ</p><div id="sat-google"></div><p class="aa-bad" role="status" id="sat-note">${note || ""}</p>`);
    const ok = await SS.renderReauthButton(document.getElementById("sat-google"), () => {
      if (SS.getStudentToken()) load();
      else askSignIn("บัญชี Google ที่เลือกไม่ตรงกับนักเรียนที่เข้าสู่ระบบอยู่");
    });
    if (!ok) document.getElementById("sat-note").textContent = "โหลดปุ่ม Google ไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วรีเฟรชหน้า";
  }
  async function submit(data, authEl) {
    const tok = SS.getStudentToken();
    const d = tok ? await SF.post(Object.assign({ action: "satisSave", idToken: tok }, data)) : { ok: false, error: "login_required" };
    if (d && d.ok) { root.innerHTML = SF.THANKS; window.scrollTo(0, 0); return { ok: true }; }
    if (d && d.error === "login_required") { SS.setStudentToken(null); SS.renderReauthButton(authEl, () => { authEl.textContent = SS.getStudentToken() ? "ลงชื่อเข้าใช้แล้ว กดส่งแบบประเมินได้เลย" : "บัญชีไม่ตรงกับนักเรียนที่เข้าสู่ระบบอยู่"; }); }
    return { ok: false, message: SF.errText(d) };
  }
  async function load() {
    const st = window.StudentStore.getActiveStudent();
    if (!st || st.id === window.StudentStore.GUEST_ID || !st.email) {
      if (SS.getTeacherSession()) card(`<p>หน้านี้สำหรับนักเรียน ครูทำแบบประเมินฉบับครูได้ที่ <a href="teacher-satisfaction.html#form">ความพึงพอใจต่อแอป</a></p>`);
      else root.innerHTML = ""; // main.js แสดงกล่องให้เข้าสู่ระบบ (PRIVATE_PAGES)
      return;
    }
    const tok = SS.getStudentToken();
    if (!tok) { askSignIn(); return; }
    card("<p>⏳ กำลังโหลด...</p>");
    const d = await SS.apiGet("satisStatus", { idToken: tok });
    if (d && d.ok && d.done) { root.innerHTML = SF.THANKS; return; }
    if (d && d.ok && d.form === "student" && d.open) { SF.mount(root, "student", { submit }); return; }
    if (d && d.ok) { card("<h2>🔒 ครูยังไม่เปิดแบบประเมิน</h2><p>เมื่อครูเปิดแล้วจะทำแบบประเมินได้ที่หน้านี้</p>"); return; } // รวมสคริปต์รุ่นเก่าที่ยังไม่มีคำสั่งนี้
    if (d && d.error === "login_required") { SS.setStudentToken(null); askSignIn(); return; }
    card(`<div class="callout">${d && d.error === "not_registered" ? "ไม่พบบัญชีนี้ในรายชื่อนักเรียน กรุณาแจ้งครูผู้สอน" : "โหลดไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่"}</div><button type="button" class="btn btn-outline" id="sat-retry">ลองใหม่</button>`);
    document.getElementById("sat-retry").addEventListener("click", load);
  }
  load();
})();
