/* ==========================================================================
   Computing Science M.4 — Global Classroom Screen Pen & Highlighter Overlay
   Allows teachers to draw, circle, and highlight over ANY lesson page
   ========================================================================== */

(function () {
  "use strict";

  const COLORS = [
    { name: "แดง", hex: "#ef4444" },
    { name: "น้ำเงิน", hex: "#2563eb" },
    { name: "เขียว", hex: "#16a34a" },
    { name: "ส้ม", hex: "#f97316" },
    { name: "ม่วง", hex: "#9333ea" },
    { name: "เหลืองเน้นข้อความ", hex: "#facc15" }
  ];

  let active = false;
  let mode = "pen"; // "pen" | "highlighter" | "eraser"
  let color = "#ef4444";
  let size = 4;
  let drawing = false;
  let strokes = [];
  let currentStroke = null;

  let canvas = null;
  let ctx = null;
  let toolbar = null;

  function ensureUI() {
    if (canvas) return;

    canvas = document.createElement("canvas");
    canvas.id = "ct-pen-overlay";
    Object.assign(canvas.style, {
      position: "fixed",
      inset: "0",
      width: "100vw",
      height: "100vh",
      zIndex: "1300",
      pointerEvents: "none",
      display: "none",
      touchAction: "none"
    });
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");

    toolbar = document.createElement("div");
    toolbar.id = "ct-pen-toolbar";
    Object.assign(toolbar.style, {
      position: "fixed",
      top: "78px",
      right: "1rem",
      zIndex: "1350",
      display: "none",
      flexWrap: "wrap",
      alignItems: "center",
      gap: "0.4rem",
      padding: "0.55rem 0.75rem",
      background: "var(--bg-surface, #fff)",
      border: "2px solid var(--brand-primary, #1d4ed8)",
      borderRadius: "14px",
      boxShadow: "0 12px 30px rgba(15,23,42,0.22)",
      maxWidth: "calc(100vw - 2rem)"
    });
    document.body.appendChild(toolbar);

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }
    resize();
    window.addEventListener("resize", resize);

    function getPos(e) {
      if (e.touches && e.touches[0]) {
        return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
      return { x: e.clientX, y: e.clientY };
    }

    function startDraw(e) {
      if (!active) return;
      e.preventDefault();
      drawing = true;
      const p = getPos(e);
      currentStroke = {
        mode,
        color,
        size: mode === "highlighter" ? size * 4.5 : mode === "eraser" ? size * 5 : size,
        points: [p]
      };
      strokes.push(currentStroke);
      redraw();
    }

    function moveDraw(e) {
      if (!drawing || !currentStroke) return;
      e.preventDefault();
      currentStroke.points.push(getPos(e));
      redraw();
    }

    function endDraw() {
      drawing = false;
      currentStroke = null;
    }

    canvas.addEventListener("mousedown", startDraw);
    canvas.addEventListener("mousemove", moveDraw);
    window.addEventListener("mouseup", endDraw);
    canvas.addEventListener("touchstart", startDraw, { passive: false });
    canvas.addEventListener("touchmove", moveDraw, { passive: false });
    window.addEventListener("touchend", endDraw);

    renderToolbar();
  }

  function redraw() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    strokes.forEach((s) => {
      if (!s.points.length) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = s.size;

      if (s.mode === "eraser") {
        ctx.globalCompositeOperation = "destination-out";
        ctx.strokeStyle = "rgba(0,0,0,1)";
      } else if (s.mode === "highlighter") {
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = s.color;
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.strokeStyle = s.color;
      }

      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      if (s.points.length === 1) {
        ctx.lineTo(s.points[0].x + 0.1, s.points[0].y + 0.1);
      }
      ctx.stroke();
      ctx.restore();
    });
  }

  function renderToolbar() {
    if (!toolbar) return;
    toolbar.innerHTML = `
      <button type="button" class="tts-btn ${mode === "pen" ? "primary" : ""}" data-pen-mode="pen">ปากกา</button>
      <button type="button" class="tts-btn ${mode === "highlighter" ? "primary" : ""}" data-pen-mode="highlighter">เน้นข้อความ</button>
      <button type="button" class="tts-btn ${mode === "eraser" ? "primary" : ""}" data-pen-mode="eraser">ยางลบ</button>
      <span style="display:inline-flex; gap:4px; align-items:center; margin:0 4px;">
        ${COLORS.map(
          (c) =>
            `<button type="button" title="${c.name}" data-pen-color="${c.hex}" style="width:22px;height:22px;border-radius:999px;border:${
              color === c.hex ? "3px solid var(--text-primary, #0f172a)" : "1px solid #cbd5e1"
            };background:${c.hex};cursor:pointer;"></button>`
        ).join("")}
      </span>
      <button type="button" class="tts-btn" data-pen-size="cycle">ขนาด: ${size === 3 ? "S" : size === 5 ? "M" : "L"}</button>
      <button type="button" class="tts-btn" data-pen-act="undo">ย้อนกลับ</button>
      <button type="button" class="tts-btn" data-pen-act="clear">ล้าง</button>
      <button type="button" class="tts-btn" data-pen-act="close">ปิดปากกา</button>
    `;

    toolbar.querySelectorAll("[data-pen-mode]").forEach((b) => {
      b.addEventListener("click", () => {
        mode = b.getAttribute("data-pen-mode");
        if (mode === "highlighter" && color === "#ef4444") color = "#facc15";
        renderToolbar();
      });
    });

    toolbar.querySelectorAll("[data-pen-color]").forEach((b) => {
      b.addEventListener("click", () => {
        color = b.getAttribute("data-pen-color");
        if (mode === "eraser") mode = "pen";
        renderToolbar();
      });
    });

    toolbar.querySelector("[data-pen-size]").addEventListener("click", () => {
      size = size === 3 ? 5 : size === 5 ? 8 : 3;
      renderToolbar();
    });

    toolbar.querySelector("[data-pen-act='undo']").addEventListener("click", () => {
      strokes.pop();
      redraw();
    });

    toolbar.querySelector("[data-pen-act='clear']").addEventListener("click", () => {
      strokes = [];
      redraw();
    });

    toolbar.querySelector("[data-pen-act='close']").addEventListener("click", () => {
      setActive(false);
    });
  }

  function setActive(state) {
    ensureUI();
    active = state;
    canvas.style.display = active ? "block" : "none";
    canvas.style.pointerEvents = active ? "auto" : "none";
    canvas.style.cursor = active ? "crosshair" : "default";
    toolbar.style.display = active ? "flex" : "none";

    const navBtn = document.getElementById("pen-toggle");
    if (navBtn) {
      navBtn.classList.toggle("is-active", active);
      navBtn.setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  function isTeacherOrAdmin() {
    const sess = window.SheetsSync && window.SheetsSync.getTeacherSession();
    return Boolean(sess && (sess.role === "teacher" || sess.role === "admin"));
  }

  function injectNavbarPenButton() {
    if (!isTeacherOrAdmin()) return;
    const controls = document.querySelector(".nav-controls");
    if (!controls || document.getElementById("pen-toggle")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "pen-toggle";
    btn.className = "icon-btn";
    btn.setAttribute("aria-label", "เปิด/ปิด ปากกาและเน้นข้อความบนหน้าจอ (สำหรับครู)");
    btn.setAttribute("title", "ปากกา & เน้นข้อความบนหน้าจอ (สำหรับครู)");
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>';
    btn.addEventListener("click", () => setActive(!active));
    controls.insertBefore(btn, controls.firstChild);
  }

  window.ClassroomPen = {
    toggle: () => { if (isTeacherOrAdmin()) setActive(!active); },
    open: () => { if (isTeacherOrAdmin()) setActive(true); },
    close: () => setActive(false)
  };

  document.addEventListener("DOMContentLoaded", injectNavbarPenButton);
})();
