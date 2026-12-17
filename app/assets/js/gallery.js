/* ==========================================================================
   (7) แกลเลอรีผลงาน: คลิปที่ครูคัดเลือกจากแท็บ Showcase ในชีตหลัก
   ========================================================================== */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function isTeacher() {
    try {
      const t = JSON.parse(localStorage.getItem("ct_m4_teacher_session") || "null");
      return Boolean(t && (t.role === "teacher" || t.role === "admin"));
    } catch (_) { return false; }
  }

  const TEACHER_HELP = `<div class="cert-teacher">
      <h3>👩‍🏫 วิธีเพิ่มผลงานในแกลเลอรี (สำหรับครู)</h3>
      <ol>
        <li>เปิดชีต data-CT-M4 แล้วไปที่แท็บ <b>Showcase</b> (ระบบสร้างให้แล้ว)</li>
        <li>หนึ่งแถวต่อผลงานหนึ่งชิ้น ให้ใส่ช่องแรกเป็น <b>TRUE</b> แล้วใส่ ชื่อผลงาน · ผู้จัดทำ · ห้อง · กิจกรรม/หน่วย (เช่น 2.4.1 หรือ โครงงานหน่วยที่ 3) · <b>ลิงก์คลิป Google Drive</b> · คำอธิบายสั้น</li>
        <li>ลิงก์คลิปคัดลอกได้จากคำตอบขั้นนำเสนอในชีตคำตอบกิจกรรม คลิปต้องแชร์แบบ "ทุกคนที่มีลิงก์"</li>
        <li>ถ้าต้องการซ่อนผลงานชิ้นใด ให้เปลี่ยนช่องแรกเป็น FALSE</li>
      </ol>
    </div>`;

  let items = [];
  let filter = "ทั้งหมด";

  function render() {
    const host = document.getElementById("gallery-app");
    const units = ["ทั้งหมด"].concat(Array.from(new Set(items.map((i) => i.unit).filter(Boolean))));
    const shown = items.filter((i) => filter === "ทั้งหมด" || i.unit === filter);
    host.innerHTML = `${isTeacher() ? TEACHER_HELP : ""}
      ${items.length ? `<div class="gal-filters" role="group" aria-label="กรองตามกิจกรรม">${units.map((u) =>
        `<button type="button" class="lab-tab ${u === filter ? "active" : ""}" data-u="${esc(u)}">${esc(u)}</button>`).join("")}</div>` : ""}
      ${shown.length ? `<div class="gal-grid">${shown.map((it, k) => `
        <article class="gal-card">
          <button type="button" class="gal-thumb" data-k="${items.indexOf(it)}" aria-label="เล่นคลิป ${esc(it.title)}">
            <img src="https://drive.google.com/thumbnail?id=${encodeURIComponent(it.fileId)}&sz=w640" alt="" loading="lazy" onerror="this.remove()">
            <span class="gal-play" aria-hidden="true">▶</span>
          </button>
          <div class="gal-body">
            ${it.unit ? `<span class="gal-unit">${esc(it.unit)}</span>` : ""}
            <h3>${esc(it.title || "ผลงานนักเรียน")}</h3>
            <div class="gal-by">${esc(it.by)}${it.room ? " · ม." + esc(String(it.room).replace(/^ม\.?/, "")) : ""}</div>
            ${it.desc ? `<p>${esc(it.desc)}</p>` : ""}
          </div>
        </article>`).join("")}</div>`
        : `<div class="cert-empty"><div class="cert-empty-icon">🎬</div><b>ยังไม่มีผลงานในแกลเลอรี</b><br>ครูจะคัดเลือกคลิปนำเสนอที่น่าสนใจมาแสดงที่นี่</div>`}`;
    host.querySelectorAll(".gal-filters button").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.u; render(); }));
    host.querySelectorAll(".gal-thumb").forEach((b) => b.addEventListener("click", () => openPlayer(items[Number(b.dataset.k)])));
  }

  function openPlayer(it) {
    const dlg = document.createElement("div");
    dlg.className = "gal-modal";
    dlg.setAttribute("role", "dialog");
    dlg.setAttribute("aria-modal", "true");
    dlg.innerHTML = `<div class="gal-modal-box">
      <div class="gal-modal-head"><b>${esc(it.title)}</b><button type="button" class="btn btn-outline btn-sm gal-close">ปิด ✕</button></div>
      <div class="gal-frame"><iframe src="https://drive.google.com/file/d/${encodeURIComponent(it.fileId)}/preview" allow="autoplay; fullscreen" allowfullscreen title="${esc(it.title)}"></iframe></div>
      <div class="gal-modal-foot">${esc(it.by)}${it.desc ? " — " + esc(it.desc) : ""}</div></div>`;
    const close = () => { dlg.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
    dlg.querySelector(".gal-close").addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    document.body.appendChild(dlg);
    dlg.querySelector(".gal-close").focus();
  }

  async function init() {
    const host = document.getElementById("gallery-app");
    if (!host) return;
    host.innerHTML = `<p class="cert-status">กำลังโหลดผลงาน…</p>`;
    const r = window.SheetsSync && (await window.SheetsSync.apiGet("showcase"));
    if (!r || !r.ok) {
      host.innerHTML = `${isTeacher() ? TEACHER_HELP : ""}<div class="cert-empty">ยังโหลดแกลเลอรีไม่ได้ ลองใหม่อีกครั้งภายหลัง</div>`;
      return;
    }
    items = r.items || [];
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
