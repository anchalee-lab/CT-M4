/* ==========================================================================
   โหมดผู้เยี่ยมชม (ดูอย่างเดียว) — ครูสั่ง 2026-12-19
   "อนุญาตให้ผู้อื่นเปิดดูได้ แต่ไม่สามารถทำกิจกรรม เช่น ตอบคำถาม ใด ๆ ได้"
   ผู้ที่ยังไม่ได้เข้าสู่ระบบ (ไม่ใช่นักเรียนในรายชื่อ และไม่ใช่ครู) ดูบทเรียนและกิจกรรมได้ทุกหน้า แต่
     - ช่องกรอก ตัวเลือก และกล่องติ๊กทุกช่องถูกปิด
     - ปุ่มที่ใช้ตอบ ตรวจคำตอบ เล่นเกม หรือส่งงาน กดไม่ได้ (ขึ้นข้อความแนะนำให้เข้าสู่ระบบ)
     - ปุ่มดูเนื้อหายังใช้ได้: แท็บ เปิด/ปิดหัวข้อ อ่านออกเสียง แถบขั้นตอนของกิจกรรม ลิงก์ทุกลิงก์
   ใช้: CTViewOnly.enable({ scope: "main", loginHref: "login.html" })
   ========================================================================== */
(function () {
  "use strict";
  if (window.CTViewOnly) return;

  // ปุ่มที่ใช้ดูเนื้อหา (ไม่บันทึกอะไร) จึงยังกดได้
  const ALLOW = [
    "[data-viewok]", "[role=tab]", "[aria-expanded]", "summary", ".tts-btn", ".lang-btn", ".icon-btn",
    ".td-tab", ".lab-tab", ".tool-tab-btn", ".role-tab-btn", ".gal-thumb", ".gal-close", ".sidebar-toggle-sub",
    ".chatbot-fab", ".chatbot-close", ".bit-close", ".bit-avatar", ".bn-item", ".ct-account-chip", ".ct-account-item",
    "nav#steps .step", ".step", "[data-step]", "#back", "#lab-copy", ".copy", "[data-copy]"
  ].join(",");
  // สิ่งที่กดแล้วเป็นการทำกิจกรรม
  const BLOCK = 'button, [role=button], input[type=button], input[type=submit], a[href="#act-send"], [draggable=true], .opt, .chip, .card-drag';

  let opts = null;
  let toastEl = null, toastTimer = 0;

  function toast(x, y) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "ct-vo-toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = `👀 โหมดเยี่ยมชม ดูเนื้อหาได้อย่างเดียว ${opts.loginHref ? `<a href="${opts.loginHref}" target="_top">เข้าสู่ระบบ</a> เพื่อทำกิจกรรม` : "เข้าสู่ระบบเพื่อทำกิจกรรม"}`;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function inScope(el) {
    if (!el || !el.closest) return false;
    if (el.closest(".ct-vo-toast, .ct-vo-banner")) return false;
    return opts.scope === "body" ? true : Boolean(el.closest(opts.scope));
  }

  function lock() {
    const root = opts.scope === "body" ? document.body : document.querySelectorAll(opts.scope);
    const roots = root instanceof NodeList ? Array.from(root) : [root];
    roots.forEach((r) => {
      r.querySelectorAll("input, textarea, select").forEach((el) => {
        if (el.type === "hidden" || el.closest("[data-viewok]") || el.dataset.voLocked) return;
        el.dataset.voLocked = "1";
        el.disabled = true;
        el.classList.add("ct-vo-locked");
        if (el.placeholder !== undefined && (el.tagName === "TEXTAREA" || el.type === "text")) el.placeholder = "โหมดเยี่ยมชม: เข้าสู่ระบบเพื่อตอบ";
      });
      r.querySelectorAll("[draggable=true]").forEach((el) => { el.setAttribute("draggable", "false"); el.dataset.voDrag = "1"; });
      r.querySelectorAll("[contenteditable=true]").forEach((el) => el.setAttribute("contenteditable", "false"));
    });
  }

  function block(e) {
    const t = e.target;
    if (!inScope(t)) return;
    if (t.closest && t.closest(ALLOW)) return;
    const hit = t.closest && t.closest(BLOCK);
    if (!hit) return;
    if (hit.tagName === "A" && hit.getAttribute("href") !== "#act-send") return;
    e.preventDefault();
    e.stopImmediatePropagation();
    toast();
  }

  function enable(o) {
    if (opts) return;
    opts = Object.assign({ scope: "main", loginHref: "" }, o || {});
    document.documentElement.classList.add("ct-viewonly");
    ["click", "pointerdown", "mousedown", "touchstart", "dragstart"].forEach((ev) =>
      document.addEventListener(ev, (e) => { if (ev === "click" || ev === "dragstart") block(e); else if (inScope(e.target) && e.target.closest && !e.target.closest(ALLOW) && e.target.closest("[data-vo-drag]")) e.preventDefault(); }, true));
    document.addEventListener("submit", (e) => { if (inScope(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); toast(); } }, true);
    document.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && inScope(e.target) && e.target.closest && !e.target.closest(ALLOW) && e.target.closest(BLOCK)) { e.preventDefault(); e.stopImmediatePropagation(); toast(); }
    }, true);
    const style = document.createElement("style");
    style.textContent = `
      .ct-vo-locked { cursor: not-allowed !important; opacity: .65; }
      html.ct-viewonly ${opts.scope === "body" ? "" : opts.scope + " "}button:not(.step):not([role=tab]):not(.tts-btn):not(.td-tab):not(.lab-tab):not([aria-expanded]):not([data-viewok]) { cursor: not-allowed; }
      .ct-vo-toast { position: fixed; left: 50%; bottom: 24px; transform: translate(-50%, 20px); opacity: 0; pointer-events: none; z-index: 99999;
        background: #0b1f4d; color: #fff; padding: .7rem 1.1rem; border-radius: 999px; font: 600 15px/1.4 Sarabun, system-ui, sans-serif; box-shadow: 0 10px 30px rgba(0,0,0,.25); transition: all .2s; max-width: calc(100vw - 32px); }
      .ct-vo-toast.show { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }
      .ct-vo-toast a { color: #fcd34d; text-decoration: underline; }`;
    document.head.appendChild(style);
    lock();
    let pending = false;
    new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; lock(); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  window.CTViewOnly = { enable, isOn: () => Boolean(opts) };
})();
