/* ==========================================================================
   แบบทดสอบก่อนเรียน / หลังเรียน ของกิจกรรมหน่วยที่ 2 (ระบบสมองกลฝังตัว)
   ครูสั่ง 2026-12-22: นักเรียนเปิดแบบทดสอบได้ทุกเวลา ไม่ต้องทำกิจกรรมให้เสร็จก่อน
   → แสดงการ์ดแบบทดสอบในหน้า 2.4.x และหน้ากิจกรรม (นอกกรอบกิจกรรม จึงไม่ติดล็อกขั้นตอน)
   วิธีเพิ่มลิงก์: ใส่ลิงก์ Google Form ใน TESTS ด้านล่าง (ว่าง = ยังไม่เปิด; ถ้าว่างทั้งคู่ การ์ดจะไม่แสดง)
   ========================================================================== */
(function () {
  "use strict";
  const TESTS = {
    "2.1": { pre: "", post: "" },
    "2.2": {
      pre: "https://docs.google.com/forms/d/1Ioe_v7rB37DU6dnIfHWoif17J5LfmfhSys2fRFVqyUg/viewform",
      post: "https://docs.google.com/forms/d/1_yr7U6atqIUCZpNDuz0YPpGIaqOvtzdGCbyr9MHcIaE/viewform"
    },
    "2.3": { pre: "", post: "" },
    "2.4": { pre: "", post: "" }
  };
  const DONE_KEY = "ct_m4_u2_tests_done_v1";
  function readDone() { try { return JSON.parse(localStorage.getItem(DONE_KEY) || "{}") || {}; } catch (_) { return {}; } }
  function who() {
    try {
      const id = localStorage.getItem("ct_m4_active_student_v1");
      return id && id !== "guest" ? id : "guest";
    } catch (_) { return "guest"; }
  }

  function render(el) {
    const act = el.getAttribute("data-u2-tests");
    const t = TESTS[act];
    if (!t || (!t.pre && !t.post)) { el.remove(); return; }
    const done = readDone()[who()] || {};
    const item = (kind, label, icon) => {
      const url = t[kind];
      const k = act + "-" + kind;
      return `<div class="u2t-item">
        <div class="u2t-head"><span class="u2t-ico" aria-hidden="true">${icon}</span><b>${label}</b></div>
        ${url
          ? `<a class="btn ${kind === "pre" ? "btn-primary" : "btn-outline"} btn-sm" href="${url}" target="_blank" rel="noopener">เปิด${label} ↗</a>
             <label class="u2t-chk"><input type="checkbox" data-k="${k}" ${done[k] ? "checked" : ""}> ทำแล้ว</label>`
          : `<span class="u2t-off">ครูยังไม่เปิด${label}</span>`}
      </div>`;
    };
    el.className = "u2t-card";
    el.innerHTML = `<div class="u2t-title">📝 แบบทดสอบกิจกรรม ${act} <span class="u2t-note">เปิดทำได้ทุกเวลา ไม่ต้องรอทำกิจกรรมให้เสร็จ</span></div>
      <div class="u2t-row">${item("pre", "แบบทดสอบก่อนเรียน", "🟦")}${item("post", "แบบทดสอบหลังเรียน", "🟩")}</div>
      <p class="u2t-hint">เข้าด้วยบัญชี @hatyaiwit.ac.th ของตนเอง ส่งได้ 1 ครั้ง ทำด้วยตนเองและไม่ใช้ AI · แบบทดสอบก่อนเรียนควรทำก่อนเริ่มครั้งที่ 1 ส่วนหลังเรียนทำเมื่อครูให้สัญญาณ</p>`;
    el.addEventListener("change", (e) => {
      const k = e.target && e.target.getAttribute("data-k");
      if (!k) return;
      const all = readDone();
      all[who()] = all[who()] || {};
      all[who()][k] = e.target.checked;
      try { localStorage.setItem(DONE_KEY, JSON.stringify(all)); } catch (_) {}
    });
  }
  const NAMES = { "2.1": "2.4.1 ระบบส่องสว่างอัตโนมัติ", "2.2": "2.4.2 ระบบแจ้งเตือนอุณหภูมิห้องเรียน", "2.3": "2.4.3 ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย", "2.4": "2.4.4 ระบบช่วยจอดรถในพื้นที่จำกัด" };
  /* รวมแบบทดสอบชนิดเดียว (pre/post) ของทุกกิจกรรมในหน้าเดียว เช่นหน้า "แบบทดสอบก่อนเรียน" */
  function renderAll(el) {
    const kind = el.getAttribute("data-u2-tests-all") === "post" ? "post" : "pre";
    const label = kind === "pre" ? "แบบทดสอบก่อนเรียน" : "แบบทดสอบหลังเรียน";
    const done = readDone()[who()] || {};
    const rows = Object.keys(TESTS).map((act) => {
      const url = TESTS[act][kind];
      const k = act + "-" + kind;
      return `<div class="u2t-item">
        <div class="u2t-head"><span class="u2t-ico" aria-hidden="true">${kind === "pre" ? "🟦" : "🟩"}</span><b>กิจกรรม ${act} · ${NAMES[act] || ""}</b></div>
        ${url ? `<a class="btn btn-primary btn-sm" href="${url}" target="_blank" rel="noopener">เปิด${label} ↗</a>
          <label class="u2t-chk"><input type="checkbox" data-k="${k}" ${done[k] ? "checked" : ""}> ทำแล้ว</label>`
          : `<span class="u2t-off">ครูยังไม่เปิด${label}ของกิจกรรมนี้</span>`}
      </div>`;
    }).join("");
    el.className = "u2t-card";
    el.innerHTML = `<div class="u2t-title">📝 ${label} หน่วยที่ 2 <span class="u2t-note">เปิดทำได้ทุกเวลา</span></div><div class="u2t-row u2t-list">${rows}</div>`;
    el.addEventListener("change", (e) => {
      const k = e.target && e.target.getAttribute("data-k");
      if (!k) return;
      const all = readDone();
      all[who()] = all[who()] || {};
      all[who()][k] = e.target.checked;
      try { localStorage.setItem(DONE_KEY, JSON.stringify(all)); } catch (_) {}
    });
  }
  function init() {
    document.querySelectorAll("[data-u2-tests]").forEach(render);
    document.querySelectorAll("[data-u2-tests-all]").forEach(renderAll);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.Unit2Tests = { TESTS };
})();
