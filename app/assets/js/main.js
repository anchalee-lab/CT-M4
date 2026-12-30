/* ==========================================================================
   Computing Science M.4 — Core Interactive Controller
   Features: Theme Toggle, TH/EN i18n, Mobile Nav, Individual Student Profiles,
   Behaviorally-Aligned Checklist Quizzes (60 Qs), Unit Quizzes, & CSV Reports
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    theme: "ct_m4_theme",
    lang: "ct_m4_lang"
  };

  // ลิงก์สอบปรับคะแนนกลางภาค ครั้งที่ 1 (เมนูซ้าย + midterm-score.html) เปลี่ยนลิงก์แก้ที่นี่ที่เดียว
  const MIDTERM_RETAKE_URL = "https://forms.gle/TC1gkoz39R8bcRv97";

  let currentLang = localStorage.getItem(STORAGE_KEYS.lang) || "th";
  if (!window.SITE_I18N || !window.SITE_I18N[currentLang]) {
    currentLang = "th";
  }

  /* ------------------------------------------------------------------------
     Theme (Light / Dark Mode)
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);

    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
      btn.innerHTML =
        theme === "dark"
          ? '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>'
          : '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(saved || (prefersDark ? "dark" : "light"));

    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        applyTheme(current === "dark" ? "light" : "dark");
      });
    }
  }

  /* ------------------------------------------------------------------------
     Unified Left Sidebar Navigation (Hierarchical with Submenus)
     ------------------------------------------------------------------------ */
  let leftSidebarEl = null;
  let leftBackdropEl = null;

  function getCurrentFileName() {
    const p = (window.location.pathname || "").split("/").pop();
    return p || "index.html";
  }

  function closeLeftSidebar() {
    if (leftSidebarEl) leftSidebarEl.classList.remove("open");
    if (leftBackdropEl) leftBackdropEl.classList.remove("open");
    const toggle = document.getElementById("mobile-menu-btn");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }

  /* ---------- เปิด/ปิดแบบวัดการคิดขั้นสูงรายห้อง (Code.gs action=hotGate) ---------- */
  const HOT_GATE_KEY = "ct_m4_hot_gate_v1";
  function hotGateCache() { try { return JSON.parse(localStorage.getItem(HOT_GATE_KEY) || "{}") || {}; } catch (_) { return {}; } }
  function hotGateOpen(key) {
    const [u, k] = String(key).split("|");
    const st = window.StudentStore && window.StudentStore.getActiveStudent && window.StudentStore.getActiveStudent();
    const c = hotGateCache();
    if (!st || !st.room || c.room !== st.room || !c.units || !c.units[u]) return false;
    return !!c.units[u][k];
  }
  let hotGateFetched = false;
  /* ลิงก์สอบปรับคะแนนกลางภาค ครั้งที่ 1: เห็นเฉพาะห้องที่ครูเปิด (ครูสั่ง 2026-12-30)
     ใช้ hotGate เดิม unit "mtretake1" kind "pre" จึงไม่ต้องแก้ Code.gs; ไม่ใช้ค่าที่จำไว้ในเครื่อง ต้องได้คำตอบจากระบบก่อนจึงแสดง */
  let retakeRoom = "";
  function retakeOpen() {
    const st = window.StudentStore && window.StudentStore.getActiveStudent();
    return isStudentLoggedIn() && !!retakeRoom && st.room === retakeRoom;
  }
  function showRetakeLinks() {
    document.querySelectorAll("[data-retake]").forEach((el) => { el.hidden = !retakeOpen(); });
  }
  window.CTRetake = { open: retakeOpen, url: MIDTERM_RETAKE_URL };

  /* ---------- ระหว่างสอบ: ล็อกเนื้อหาในแอปบนเครื่องที่ใช้สอบ (ครูสั่ง 2026-12-30) ----------
     เริ่มเมื่อกด "เริ่มสอบ" ใน midterm-exam.html ปลดเมื่อครูปิดลิงก์ของห้อง หรือครบ 3 ชั่วโมง
     ผูกกับเครื่อง ไม่ผูกกับบัญชี จึงออกจากระบบเพื่อเปิดบทเรียนไม่ได้ */
  const EXAM_KEY = "ct_m4_exam_v1", EXAM_MAX_MS = 3 * 3600000;
  const EXAM_PAGES = ["midterm-exam.html", "midterm-score.html", "login.html"];
  function examGet() {
    try {
      const r = JSON.parse(localStorage.getItem(EXAM_KEY) || "null"), age = r ? Date.now() - r.t : -1;
      return r && r.room && age >= 0 && age < EXAM_MAX_MS ? r : null;
    } catch (_) { return null; }
  }
  function examSet(r) {
    try { if (r) localStorage.setItem(EXAM_KEY, JSON.stringify(r)); else localStorage.removeItem(EXAM_KEY); } catch (_) {}
  }
  function applyExamLock() {
    const teacher = window.SheetsSync && window.SheetsSync.getTeacherSession && window.SheetsSync.getTeacherSession();
    const on = !teacher && !!examGet() && !EXAM_PAGES.includes(getCurrentFileName());
    document.body.classList.toggle("ct-exam-locked", on);
    let el = document.getElementById("ct-exam-gate");
    if (!on) { if (el) el.remove(); return; }
    if (el) return;
    const isTh = currentLang === "th";
    el = document.createElement("section");
    el.id = "ct-exam-gate"; el.className = "ct-login-gate";
    el.innerHTML = `<div class="ct-gate-card"><div class="ct-gate-icon" aria-hidden="true">🔒</div>
      <h1>${isTh ? "อยู่ระหว่างสอบ" : "Exam in progress"}</h1>
      <p>${isTh ? "บทเรียนและกิจกรรมทั้งหมดปิดไว้จนกว่าครูจะปิดการสอบของห้อง" : "Lessons stay closed until your teacher ends the exam."}</p>
      <div class="ct-gate-actions"><a href="midterm-exam.html" class="btn btn-primary">${isTh ? "กลับไปหน้าสอบ" : "Back to the exam"}</a>
      <button type="button" class="btn btn-outline" data-exam-check>${isTh ? "ครูปิดการสอบแล้ว ตรวจสอบอีกครั้ง" : "Check again"}</button></div></div>`;
    el.querySelector("[data-exam-check]").addEventListener("click", checkExamClosed);
    const header = document.querySelector(".site-header");
    if (header) header.insertAdjacentElement("afterend", el); else document.body.prepend(el);
  }
  /** ถามระบบว่าครูปิดลิงก์ของห้องที่สอบแล้วหรือยัง (ติดต่อไม่ได้ = ล็อกต่อ) */
  async function checkExamClosed() {
    const r = examGet();
    if (!r || !window.SheetsSync || !window.SheetsSync.apiGet) { applyExamLock(); return; }
    const d = await window.SheetsSync.apiGet("hotGate", { room: r.room });
    if (d && d.ok && d.units && !(d.units.mtretake1 && d.units.mtretake1.pre)) examSet(null);
    applyExamLock();
  }
  window.CTExam = { get: examGet, set: examSet, check: checkExamClosed };
  window.addEventListener("storage", (e) => { if (e.key === EXAM_KEY || !e.key) applyExamLock(); }); // แท็บบทเรียนที่เปิดค้างไว้ก่อนสอบ
  window.addEventListener("pageshow", () => { if (document.body) applyExamLock(); });
  let gateCheckedAt = 0;
  document.addEventListener("visibilitychange", () => { // กลับมาที่หน้าเดิมหลังครูเปิด/ปิด
    if (document.visibilityState === "visible" && isStudentLoggedIn() && Date.now() - gateCheckedAt > 30000) window.CTHotGate.refresh();
  });
  async function refreshHotGate() {
    if (hotGateFetched || !window.SheetsSync || !window.SheetsSync.apiGet) return;
    const st = window.StudentStore && window.StudentStore.getActiveStudent && window.StudentStore.getActiveStudent();
    if (!st || !st.room || (window.StudentStore.GUEST_ID && st.id === window.StudentStore.GUEST_ID)) return;
    hotGateFetched = true; gateCheckedAt = Date.now();
    const d = await window.SheetsSync.apiGet("hotGate", { room: st.room });
    if (!d || !d.ok) return;
    try { localStorage.setItem(HOT_GATE_KEY, JSON.stringify({ room: st.room, units: d.units || {}, t: Date.now() })); } catch (_) {}
    document.querySelectorAll("li[data-hot]").forEach((li) => {
      if (li.querySelector(".active")) return;
      li.hidden = !hotGateOpen(li.getAttribute("data-hot"));
    });
    const satisLink = document.querySelector("[data-satis]"); // แบบประเมินความพึงพอใจ: เห็นเมนูเมื่อครูเปิดห้อง
    if (satisLink) satisLink.hidden = !hotGateOpen("satis|open") && !satisLink.classList.contains("active");
    retakeRoom = d.units && d.units.mtretake1 && d.units.mtretake1.pre ? st.room : "";
    showRetakeLinks();
    window.dispatchEvent(new CustomEvent("ct:hotgate", { detail: d.units || {} }));
  }
  window.CTHotGate = { open: hotGateOpen, refresh: () => { hotGateFetched = false; return refreshHotGate(); } };

  /* เมนู "เกมการเรียนรู้วิทยาการคำนวณ" (ครูสั่ง 2026-12-27) แสดงเฉพาะมุมมองนักเรียน ไม่แสดงในโหมดครู/admin: เพิ่มเกมใหม่ = เพิ่ม 1 รายการใน LEARNING_GAMES
     เกมที่อยู่นอกแอปเปิดในแท็บใหม่ เพราะไม่มีปุ่มกลับ ส่วนเกมที่เป็นหน้าในแอป (href เป็นชื่อไฟล์) เปิดในแท็บเดิม */
  const LEARNING_GAMES = [
    {
      href: "https://anchalee-lab.github.io/CT-M4/crossword/", icon: "🧩", g1: "#f97316", g2: "#db2777",
      title: { th: "เกม Crossword", en: "Crossword Game" },
      sub: { th: "ทายคำศัพท์แนวคิดเชิงคำนวณ", en: "Computational thinking words" }
    },
    {
      href: "detective-game.html", icon: "🕵️", g1: "#1e3a8a", g2: "#0f766e",
      title: { th: "นักสืบแยกปัญหา", en: "Problem Detective" },
      sub: { th: "แยก หา ตัด เรียง แข่งกับเวลา", en: "Sort the clues against the clock" }
    },
    {
      href: "pattern-game.html", icon: "🔐", g1: "#6d28d9", g2: "#1d4ed8",
      title: { th: "ถอดรหัสรูปแบบ", en: "Pattern Escape" },
      sub: { th: "หากฎ ไขประตูทีละบาน", en: "Find the rule, open the doors" }
    },
    {
      href: "flowchart-game.html", icon: "🧭", g1: "#0369a1", g2: "#15803d",
      title: { th: "ผังงานต่อให้ครบ", en: "Flowchart Fix-up" },
      sub: { th: "เติมสัญลักษณ์ แล้วกดรันดูผล", en: "Fill the gaps, then run it" }
    },
    {
      href: "debug-game.html", icon: "🐞", g1: "#b91c1c", g2: "#b45309",
      title: { th: "หาบั๊กให้เจอ", en: "Bug Hunt" },
      sub: { th: "ซ่อมโค้ดและวงจร Arduino", en: "Fix Arduino code and circuits" }
    },
    {
      href: "kamome-game.html", icon: "🐦", g1: "#0e7490", g2: "#1e3a8a",
      title: { th: "พา Kamome กลับรัง", en: "Bring Kamome Home" },
      sub: { th: "เรียงบล็อกคำสั่งให้สั้นที่สุด", en: "Guide the gull with few blocks" }
    },
    {
      href: "inventor-game.html", icon: "🛠️", g1: "#b45309", g2: "#0f766e",
      title: { th: "นักประดิษฐ์จับคู่", en: "Inventor Match" },
      sub: { th: "เลือกอุปกรณ์แก้ปัญหาให้อยู่ในงบ", en: "Pick parts that solve it on budget" }
    }
  ];
  function learningGamesHtml(isTh) {
    const lang = isTh ? "th" : "en";
    const curFile = getCurrentFileName();
    const linkAttrs = (g) => /^https?:/.test(g.href)
      ? `class="sb-feature" target="_blank" rel="noopener" title="${isTh ? "เปิดในแท็บใหม่" : "Opens in a new tab"}"`
      : `class="sb-feature ${curFile === g.href ? "active" : ""}"`;
    return `
        <li class="sb-card sb-games" style="--c:#db2777">
          <div class="sidebar-link sb-plain sb-games-head">
            <span class="sb-tile" aria-hidden="true">🎮</span>
            <span class="sb-text"><span class="sb-title">${isTh ? "เกมการเรียนรู้วิทยาการคำนวณ" : "Computing Science Learning Games"}</span></span>
          </div>
          <div class="sb-features">
            ${LEARNING_GAMES.map((g) => `<a href="${g.href}" ${linkAttrs(g)} style="--g1:${g.g1};--g2:${g.g2}">
              <span class="sb-feature-icon" aria-hidden="true">${g.icon}</span>
              <span class="sb-text"><span class="sb-title">${g.title[lang]}</span><span class="sb-sub">${g.sub[lang]}</span></span>
            </a>`).join("")}
          </div>
        </li>`;
  }

  function renderLeftSidebar() {
    const isTh = currentLang === "th";
    const curFile = getCurrentFileName();
    const curHash = window.location.hash || "";
    const teacherSess = window.SheetsSync && window.SheetsSync.getTeacherSession();
    const isTeacherOrAdmin = Boolean(teacherSess && (teacherSess.role === "teacher" || teacherSess.role === "admin"));
    const isAdmin = Boolean(teacherSess && teacherSess.role === "admin");

    if (!leftSidebarEl) {
      document.body.classList.add("has-left-sidebar");
      leftSidebarEl = document.createElement("aside");
      leftSidebarEl.className = "left-sidebar";
      leftSidebarEl.id = "ct-left-sidebar";
      leftSidebarEl.setAttribute("aria-label", "Main Sidebar Navigation");
      document.body.appendChild(leftSidebarEl);

      leftBackdropEl = document.createElement("div");
      leftBackdropEl.className = "left-sidebar-backdrop";
      leftBackdropEl.addEventListener("click", closeLeftSidebar);
      document.body.appendChild(leftBackdropEl);
    }

    const menuGroups = [
      {
        label: isTh ? "หน่วยที่ 1 แนวคิดเชิงคำนวณ" : "Unit 1: Computational Thinking",
        short: isTh ? "หน่วยที่ 1" : "Unit 1", sub: isTh ? "แนวคิดเชิงคำนวณ" : "Computational Thinking",
        unit: "unit1", color: "#2563eb",
        href: "unit1-computational-thinking.html",
        icon: "🧠",
        children: [
          { href: "unit1-0-pretest.html", label: isTh ? "📝 แบบทดสอบก่อนเรียน" : "📝 Unit 1 Pre-test" },
          { href: "unit1-0-hot-pre.html", hot: "unit1|pre", label: isTh ? "🧩 แบบวัดการคิดขั้นสูง (ก่อนเรียน)" : "🧩 HOT Assessment (pre)" },
          { href: "unit1-1-meaning.html", label: isTh ? "1.1 ความหมายและความสำคัญ" : "1.1 Meaning & Importance" },
          { href: "unit1-2-four-pillars.html", label: isTh ? "1.2 4 องค์ประกอบหลัก" : "1.2 The 4 Core Pillars" },
          { href: "unit1-3-decomposition.html", label: isTh ? "1.3 การแยกส่วนและการย่อยปัญหา" : "1.3 Decomposition" },
          { href: "unit1-4-abstraction.html", label: isTh ? "1.4 การคิดเชิงนามธรรม" : "1.4 Abstraction" },
          { href: "unit1-5-pattern-recognition.html", label: isTh ? "1.5 การหารูปแบบ" : "1.5 Pattern Recognition" },
          { href: "unit1-6-algorithm.html", label: isTh ? "1.6 อัลกอริทึม" : "1.6 Algorithm" },
          { href: "unit1-7-case-study.html", label: isTh ? "1.7 กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ" : "1.7 Case Studies" },
          { href: "unit1-7-hot-post.html", hot: "unit1|post", label: isTh ? "🧩 แบบวัดการคิดขั้นสูง (หลังเรียน)" : "🧩 HOT Assessment (post)" },
          { href: "unit1-8-unit-test.html", label: isTh ? "1.8 แบบทดสอบท้ายหน่วย" : "1.8 Unit 1 Test (10 Qs)" }
        ]
      },
      {
        label: isTh ? "หน่วยที่ 2 อัลกอริทึม" : "Unit 2: Algorithms",
        short: isTh ? "หน่วยที่ 2" : "Unit 2", sub: isTh ? "อัลกอริทึม & สมองกลฝังตัว" : "Algorithms & Embedded",
        unit: "unit2", color: "#059669",
        href: "unit2-algorithms.html",
        icon: "🤖",
        children: [
          { href: "unit2-0-pretest.html", label: isTh ? "📝 แบบทดสอบก่อนเรียน" : "📝 Pre-test" },
          { href: "unit2-1-problem-solving-ipo.html", label: isTh ? "2.1 กระบวนการแก้ปัญหา & IPO" : "2.1 4-Step Process & IPO" },
          { href: "unit2-2-pseudocode.html", label: isTh ? "2.2 รหัสลำลอง (Pseudocode)" : "2.2 Pseudocode" },
          { href: "unit2-3-flowchart.html", label: isTh ? "2.3 ผังงาน (Flowchart)" : "2.3 Flowcharts" },
          { href: "unit2-4-embedded-systems.html", fold: "u24", label: isTh ? "2.4 ระบบสมองกลฝังตัว" : "2.4 Embedded Systems" },
          { href: "arduino-lab.html", level: 2, label: isTh ? "🔬 ห้องทดลอง Arduino จำลอง" : "🔬 Arduino Simulator Lab" },
          { href: "unit2-4-1-automatic-lighting.html", level: 2, label: isTh ? "2.4.1 ระบบส่องสว่างอัตโนมัติ" : "2.4.1 Automatic Lighting" },
          { href: "activity-2-1-1.html", level: 3, label: isTh ? "ครั้งที่ 1 (2.1#1)" : "Session 1 (2.1#1)" },
          { href: "activity-2-1-2.html", level: 3, label: isTh ? "ครั้งที่ 2 (2.1#2)" : "Session 2 (2.1#2)" },
          { href: "unit2-4-2-temperature-alert.html", level: 2, label: isTh ? "2.4.2 ระบบแจ้งเตือนอุณหภูมิห้องเรียน" : "2.4.2 Classroom Temperature Alert" },
          { href: "activity-2-2-1.html", level: 3, label: isTh ? "ครั้งที่ 1 (2.2#1)" : "Session 1 (2.2#1)" },
          { href: "activity-2-2-2.html", level: 3, label: isTh ? "ครั้งที่ 2 (2.2#2)" : "Session 2 (2.2#2)" },
          { href: "unit2-4-3-danger-zone-alert.html", level: 2, label: isTh ? "2.4.3 ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย" : "2.4.3 Danger Zone Alert" },
          { href: "activity-2-3-1.html", level: 3, label: isTh ? "ครั้งที่ 1 (2.3#1)" : "Session 1 (2.3#1)" },
          { href: "activity-2-3-2.html", level: 3, label: isTh ? "ครั้งที่ 2 (2.3#2)" : "Session 2 (2.3#2)" },
          { href: "unit2-4-4-parking-assist.html", level: 2, label: isTh ? "2.4.4 ระบบช่วยจอดรถในพื้นที่จำกัด" : "2.4.4 Parking Assist" },
          { href: "activity-2-4-1.html", level: 3, label: isTh ? "ครั้งที่ 1 (2.4#1)" : "Session 1 (2.4#1)" },
          { href: "activity-2-4-2.html", level: 3, label: isTh ? "ครั้งที่ 2 (2.4#2)" : "Session 2 (2.4#2)" },
          { href: "unit2-5-unit-test.html", label: isTh ? "2.5 แบบทดสอบท้ายหน่วย" : "2.5 Unit 2 Test" }
        ]
      },
      {
        label: isTh ? "หน่วยที่ 3 พัฒนาโครงงาน" : "Unit 3: Project Development",
        short: isTh ? "หน่วยที่ 3" : "Unit 3", sub: isTh ? "พัฒนาโครงงาน · กระบวนการออกแบบเชิงวิศวกรรม" : "Project Dev · Engineering Design Process",
        unit: "unit3", color: "#d97706",
        href: "unit3-project-development.html",
        icon: "🚀",
        children: [
          { href: "project-team.html", label: isTh ? "👥 โครงงานกลุ่มของฉัน" : "👥 My Project Team" },
          { href: "unit3-step1-identify-problem.html", label: isTh ? "🔍 ขั้นที่ 1 ระบุปัญหา" : "🔍 Step 1: Identify the Problem" },
          { href: "unit3-step1-1.html", level: 2, label: "1.1 สำรวจปัญหาใกล้ตัว" },
          { href: "unit3-step1-2.html", level: 2, label: "1.2 วิเคราะห์สาเหตุและความเป็นไปได้" },
          { href: "unit3-step1-3.html", level: 2, label: "1.3 กำหนดวัตถุประสงค์และขอบเขต" },
          { href: "unit3-step2-gather-ideas.html", label: isTh ? "📚 ขั้นที่ 2 รวบรวมข้อมูลและแนวคิด" : "📚 Step 2: Gather Info & Ideas" },
          { href: "unit3-step2-1.html", level: 2, label: "2.1 สืบค้นข้อมูลอย่างรู้เท่าทัน" },
          { href: "unit3-step2-2.html", level: 2, label: "2.2 บูรณาการความรู้ข้ามวิชา" },
          { href: "unit3-step2-3.html", level: 2, label: "2.3 เทคโนโลยีและอุปกรณ์ที่เกี่ยวข้อง" },
          { href: "unit3-step3-design-solution.html", label: isTh ? "📐 ขั้นที่ 3 ออกแบบวิธีการแก้ปัญหา" : "📐 Step 3: Design the Solution" },
          { href: "unit3-step3-1.html", level: 2, label: "3.1 สร้างทางเลือกและตัดสินใจ" },
          { href: "unit3-step3-2.html", level: 2, label: "3.2 ออกแบบระบบและวงจร" },
          { href: "unit3-step3-3.html", level: 2, label: "3.3 ออกแบบอัลกอริทึม" },
          { href: "unit3-step4-plan-build.html", label: isTh ? "🛠️ ขั้นที่ 4 วางแผนและดำเนินการ" : "🛠️ Step 4: Plan & Build" },
          { href: "unit3-step4-1.html", level: 2, label: "4.1 แบ่งหน้าที่และทำแผนงาน" },
          { href: "unit3-step4-2.html", level: 2, label: "4.2 ลงมือสร้างชิ้นงาน" },
          { href: "unit3-step4-3.html", level: 2, label: "4.3 บันทึกการทำงาน (Logbook)" },
          { href: "unit3-step5-test-improve.html", label: isTh ? "🧪 ขั้นที่ 5 ทดสอบและปรับปรุง" : "🧪 Step 5: Test & Improve" },
          { href: "unit3-step5-1.html", level: 2, label: "5.1 วางแผนการทดสอบ" },
          { href: "unit3-step5-2.html", level: 2, label: "5.2 ประเมินผลตามวัตถุประสงค์" },
          { href: "unit3-step5-3.html", level: 2, label: "5.3 ปรับปรุงแก้ไขและทดสอบซ้ำ" },
          { href: "unit3-step6-present.html", label: isTh ? "🎤 ขั้นที่ 6 นำเสนอผลงาน" : "🎤 Step 6: Present" },
          { href: "unit3-step6-1.html", level: 2, label: "6.1 เขียนรายงานโครงงาน 5 บท" },
          { href: "unit3-step6-2.html", level: 2, label: "6.2 เตรียมสื่อและนำเสนอ" },
          { href: "unit3-step6-3.html", level: 2, label: "6.3 เผยแพร่และรับเกียรติบัตร" },
          { href: "unit3-hot-post.html", hot: "unit3|post", label: isTh ? "🧩 แบบวัดการคิดขั้นสูง (หลังจบหน่วยที่ 3)" : "🧩 HOT Assessment (after Unit 3)" },
          { href: "certificate.html", label: isTh ? "🏅 เกียรติบัตรผู้นำเสนอโครงงาน" : "🏅 Project Certificate" }
        ]
      }
    ];

    const viewMode = window.SheetsSync && window.SheetsSync.getViewMode ? window.SheetsSync.getViewMode() : "student";
    if (isTeacherOrAdmin && (viewMode === "teacher" || viewMode === "admin")) {
      renderStaffSidebar(viewMode, isAdmin, isTh, curFile, curHash);
      return;
    }
    delete leftSidebarEl.dataset.staff;

    // ครูสั่ง 2026-12-28: มุมมองนักเรียนต้องเหมือนที่นักเรียนเห็นจริง จึงไม่แสดงกลุ่ม "เครื่องมือครู" ที่นี่
    // (ครูเข้าเครื่องมือห้องเรียนได้จากเมนูซ้ายโหมดครู และเมนูบัญชีมุมขวาบน)

    const chevronSvg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>';

    // ความคืบหน้ารายหน่วย (เฉพาะนักเรียนที่เข้าสู่ระบบ)
    const stProg = (function () {
      const SS = window.StudentStore;
      if (!SS || !window.UNIT_CHECKLISTS) return null;
      const st = SS.getActiveStudent();
      if (!st || st.id === SS.GUEST_ID || !st.email) return null;
      return st;
    })();
    function unitProgress(uid) {
      if (!stProg || !uid) return null;
      const items = window.UNIT_CHECKLISTS[uid] || [];
      const done = items.filter((it) => stProg.checklist && stProg.checklist[it.id] && stProg.checklist[it.id].passed).length +
        (stProg.unitQuiz && stProg.unitQuiz[uid] && stProg.unitQuiz[uid].passed ? 1 : 0);
      const total = items.length + 1;
      return { done, total, pct: Math.round((done / total) * 100) };
    }

    const groupsHtml = menuGroups
      .map((g, idx) => {
        const isParentActive = curFile === g.href;
        const hasActiveChild = g.children.some((c) => {
          if (!c.href) return false;
          const [cFile, cHash] = c.href.split("#");
          return curFile === cFile && (!cHash || curHash === "#" + cHash);
        });
        const expanded = isParentActive || hasActiveChild;

        const prog = unitProgress(g.unit);
        return `
          <li class="sidebar-group sb-card ${expanded ? "expanded" : ""} ${isParentActive || hasActiveChild ? "is-current" : ""}" data-group-idx="${idx}" style="--c:${g.color || "var(--brand-primary)"}">
            <div class="sidebar-group-row">
              <a href="${g.href}" class="sidebar-link sb-unit-link ${isParentActive ? "active" : ""}" title="${g.label}">
                <span class="sb-tile" aria-hidden="true">${g.icon}</span>
                <span class="sb-text">
                  <span class="sb-title">${g.short || g.label}</span>
                  ${g.sub ? `<span class="sb-sub">${g.sub}</span>` : ""}
                  ${prog ? `<span class="sb-prog" title="${isTh ? "ผ่านแล้ว" : "Done"} ${prog.done}/${prog.total}"><span class="sb-prog-fill" style="width:${prog.pct}%"></span></span>` : ""}
                </span>
                ${prog ? `<span class="sb-count">${prog.done}/${prog.total}</span>` : ""}
              </a>
              <button type="button" class="sidebar-toggle-sub" aria-label="Toggle submenu" aria-expanded="${expanded ? "true" : "false"}">${chevronSvg}</button>
            </div>
            <ul class="sidebar-sublist">
              ${(function () {
                // เมนูย่อยที่ย่อ/ขยายได้ (เช่น 2.4): ข้อที่มี fold จะคลุมรายการ level 2–3 ที่ตามมาจนถึงข้อ level 1 ถัดไป
                let foldState = {};
                try { foldState = JSON.parse(localStorage.getItem("ct_m4_sb_fold") || "{}") || {}; } catch (_) {}
                const isHere = (c) => c.href && curFile === c.href.split("#")[0];
                let curFold = null;
                return g.children.map((c, i) => {
                  if (!c.level || c.level === 1) curFold = null;
                  if (c.fold) {
                    const kids = [];
                    for (let j = i + 1; j < g.children.length && g.children[j].level >= 2; j++) kids.push(g.children[j]);
                    const open = kids.some(isHere) || (foldState[c.fold] != null ? foldState[c.fold] : false);
                    curFold = { key: c.fold, open };
                    c._open = open; c._count = kids.length;
                  } else if (curFold && c.level >= 2) {
                    c._inFold = curFold;
                  }
                  return c;
                });
              })()
                .map((c) => {
                  const pad = c.level === 3 ? ' style="padding-left:2.6rem;font-size:.86em"' : c.level === 2 ? ' style="padding-left:1.7rem"' : "";
                  if (!c.href) return `<li><span class="sidebar-sublink" title="${isTh ? "กำลังจัดทำ" : "Coming soon"}"${pad.replace('style="', 'style="opacity:.55;cursor:default;')}>${c.label}</span></li>`;
                  const [cFile, cHash] = c.href.split("#");
                  const isAct = curFile === cFile && (!cHash || curHash === "#" + cHash);
                  if (c.fold) {
                    return `<li class="sb-fold-row"><a href="${c.href}" class="sidebar-sublink ${isAct ? "active" : ""}"${pad}>${c.label}</a><button type="button" class="sb-fold-btn" data-fold="${c.fold}" aria-expanded="${c._open ? "true" : "false"}" title="${c._open ? (isTh ? "ย่อเมนู" : "Collapse") : (isTh ? "ขยายเมนู" : "Expand")}">${c._open ? "−" : "+"}<span class="sb-fold-n">${c._open ? "" : c._count}</span></button></li>`;
                  }
                  const foldAttr = c._inFold ? ` data-fold-of="${c._inFold.key}"${c._inFold.open ? "" : " hidden"}` : "";
                  // แบบวัดการคิดขั้นสูง: นักเรียนเห็นเมนูเฉพาะเมื่อครูเปิดให้ห้องของตน (ครูเห็นเสมอ พร้อมสถานะ)
                  if (c.hot) {
                    const vis = isTeacherOrAdmin || hotGateOpen(c.hot);
                    return `<li data-hot="${c.hot}"${vis || isAct ? "" : " hidden"}><a href="${c.href}" class="sidebar-sublink ${isAct ? "active" : ""}"${pad}>${c.label}${isTeacherOrAdmin ? ' <small class="sb-hot-tag">เฉพาะเมื่อครูเปิด</small>' : ""}</a></li>`;
                  }
                  return `<li${foldAttr}><a href="${c.href}" class="sidebar-sublink ${isAct ? "active" : ""}"${pad}>${c.label}</a></li>`;
                })
                .join("")}
            </ul>
          </li>
        `;
      })
      .join("");

    leftSidebarEl.innerHTML = `
      <div class="sidebar-section-label">${isTh ? "เมนูหลักบทเรียน" : "Course Menu"}</div>
      <ul class="sidebar-nav">
        <li>
          <a href="index.html" class="sidebar-link sb-plain ${curFile === "index.html" ? "active" : ""}" style="--c:#0284c7">
            <span class="sb-tile" aria-hidden="true">🏠</span>
            <span class="sb-text"><span class="sb-title">${isTh ? "หน้าหลักรายวิชา" : "Course Home"}</span><span class="sb-sub">${isTh ? "แผนที่ภารกิจ · XP · แบดจ์" : "Quest map · XP · Badges"}</span></span>
          </a>
        </li>
        ${groupsHtml}
        ${learningGamesHtml(isTh)}
      </ul>
      <div class="sidebar-section-label sb-label-2">${isTh ? "สำรวจเพิ่มเติม" : "Explore"}</div>
      <div class="sb-features">
        ${isLoggedIn() ? `<a href="my-progress.html" class="sb-feature ${curFile === "my-progress.html" ? "active" : ""}" style="--g1:#1d4ed8;--g2:#0f766e">
          <span class="sb-feature-icon" aria-hidden="true">📊</span>
          <span class="sb-text"><span class="sb-title">${isTh ? "รายงานความก้าวหน้าของฉัน" : "My Progress Report"}</span><span class="sb-sub">${isTh ? "คะแนน · งาน · เวลาเรียน" : "Scores · Work · Attendance"}</span></span>
        </a>` : ""}
        <a href="arduino-lab.html" class="sb-feature ${curFile === "arduino-lab.html" ? "active" : ""}" style="--g1:#0ea5e9;--g2:#2563eb">
          <span class="sb-feature-icon" aria-hidden="true">🔬</span>
          <span class="sb-text"><span class="sb-title">${isTh ? "ห้องทดลอง Arduino" : "Arduino Lab"}</span><span class="sb-sub">${isTh ? "ลองตั้งเงื่อนไขก่อนต่อจริง" : "Try before you build"}</span></span>
        </a>
        <a href="gallery.html" class="sb-feature ${curFile === "gallery.html" ? "active" : ""}" style="--g1:#ec4899;--g2:#8b5cf6">
          <span class="sb-feature-icon" aria-hidden="true">🎬</span>
          <span class="sb-text"><span class="sb-title">${isTh ? "แกลเลอรีผลงาน" : "Showcase Gallery"}</span><span class="sb-sub">${isTh ? "คลิปผลงานที่ครูคัดเลือก" : "Selected student work"}</span></span>
        </a>
        <a href="certificate.html" class="sb-feature ${curFile === "certificate.html" ? "active" : ""}" style="--g1:#f59e0b;--g2:#ef4444">
          <span class="sb-feature-icon" aria-hidden="true">🏅</span>
          <span class="sb-text"><span class="sb-title">${isTh ? "เกียรติบัตรของฉัน" : "My Certificate"}</span><span class="sb-sub">${isTh ? "ผู้นำเสนอโครงงาน" : "Project presenters"}</span></span>
        </a>
        <a href="student-assessment.html" class="sb-feature ${curFile === "student-assessment.html" ? "active" : ""}" style="--g1:#0f766e;--g2:#65a30d">
          <span class="sb-feature-icon" aria-hidden="true">🌱</span>
          <span class="sb-text"><span class="sb-title">${isTh ? "ประเมินตนเองและเพื่อน" : "Self & Peer Assessment"}</span><span class="sb-sub">${isTh ? "คุณลักษณะ · สมรรถนะ" : "Characteristics · Competencies"}</span></span>
        </a>
        ${isLoggedIn() ? `<a href="midterm-score.html" class="sb-feature ${curFile === "midterm-score.html" ? "active" : ""}" style="--g1:#1e3a8a;--g2:#0ea5e9">
          <span class="sb-feature-icon" aria-hidden="true">📝</span>
          <span class="sb-text"><span class="sb-title">${isTh ? "คะแนนกลางภาคของฉัน" : "My Midterm Score"}</span><span class="sb-sub">${isTh ? "เห็นเฉพาะคะแนนของตนเอง" : "Only you can see it"}</span></span>
        </a>` : ""}
        ${isStudentLoggedIn() ? `<a href="midterm-exam.html" data-retake ${retakeOpen() ? "" : "hidden"} class="sb-feature ${curFile === "midterm-exam.html" ? "active" : ""}" style="--g1:#b45309;--g2:#dc2626">
          <span class="sb-feature-icon" aria-hidden="true">✍️</span>
          <span class="sb-text"><span class="sb-title">${isTh ? "สอบปรับคะแนนกลางภาค ครั้งที่ 1" : "Midterm 1 Score-Improvement Test"}</span><span class="sb-sub">${isTh ? "ระหว่างสอบ บทเรียนจะถูกปิด" : "Lessons are locked during the exam"}</span></span>
        </a>` : ""}
        ${isStudentLoggedIn() ? `<a href="satisfaction.html" data-satis ${hotGateOpen("satis|open") || curFile === "satisfaction.html" ? "" : "hidden"} class="sb-feature ${curFile === "satisfaction.html" ? "active" : ""}" style="--g1:#be185d;--g2:#7c3aed">
          <span class="sb-feature-icon" aria-hidden="true">💬</span>
          <span class="sb-text"><span class="sb-title">${isTh ? "ประเมินความพึงพอใจ" : "Satisfaction Survey"}</span><span class="sb-sub">${isTh ? "ไม่บันทึกชื่อผู้ตอบ" : "Your name is not recorded"}</span></span>
        </a>` : ""}
        <a href="tutor.html" class="sb-feature ${curFile === "tutor.html" ? "active" : ""}" style="--g1:#10b981;--g2:#0d9488">
          <span class="sb-feature-icon" aria-hidden="true">🎓</span>
          <span class="sb-text"><span class="sb-title">${isTh ? "Tutor ผู้ช่วย AI" : "AI Tutor"}</span><span class="sb-sub">${isTh ? "ถามได้ทุกบทเรียน" : "Ask about any lesson"}</span></span>
        </a>
      </div>
      <div class="sidebar-divider"></div>
      <div class="sidebar-qr-card">
        <div class="sidebar-qr-title">${isTh ? "สแกน QR เข้าห้องเรียน" : "Scan QR to Join"}</div>
        <img src="assets/images/app-qrcode.png" alt="QR Code เว็บไซต์วิทยาการคำนวณ ม.4" class="sidebar-qr-img" loading="lazy">
        <div class="sidebar-qr-actions">
          <a href="assets/images/app-qrcode.png" download="CT-M4-QRCode.png" class="btn btn-primary btn-sm">PNG</a>
          <a href="assets/images/app-qrcode.svg" download="CT-M4-QRCode.svg" class="btn btn-outline btn-sm">SVG</a>
        </div>
      </div>
    `;

    leftSidebarEl.querySelectorAll(".sidebar-toggle-sub").forEach((btn) => {
      btn.addEventListener("click", () => {
        const li = btn.closest(".sidebar-group");
        const isOpen = li.classList.toggle("expanded");
        btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
    });

    leftSidebarEl.querySelectorAll(".sb-fold-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const key = btn.getAttribute("data-fold");
        const open = btn.getAttribute("aria-expanded") !== "true";
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.title = open ? (isTh ? "ย่อเมนู" : "Collapse") : (isTh ? "ขยายเมนู" : "Expand");
        const kids = leftSidebarEl.querySelectorAll(`[data-fold-of="${key}"]`);
        kids.forEach((li) => { li.hidden = !open; });
        btn.innerHTML = (open ? "−" : "+") + `<span class="sb-fold-n">${open ? "" : kids.length}</span>`;
        try {
          const st = JSON.parse(localStorage.getItem("ct_m4_sb_fold") || "{}") || {};
          st[key] = open;
          localStorage.setItem("ct_m4_sb_fold", JSON.stringify(st));
        } catch (_) {}
      });
    });

    leftSidebarEl.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", closeLeftSidebar);
    });
    if (window.CTPath) window.CTPath.decorate(); // 🔒 กิจกรรมที่ยังไม่ถึงลำดับ
  }

  /* แถบเมนูซ้ายสำหรับโหมดครู / ผู้ดูแลระบบ (ครูสั่ง 2026-12-18: แยกหน้าจอนักเรียน ครู admin ให้ชัดเจน) */
  function renderStaffSidebar(mode, isAdmin, isTh, curFile, curHash) {
    leftSidebarEl.dataset.staff = mode;
    const chevronSvg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>';
    const teacherGroups = [
      // หมวดตรงกับ TAB_GROUPS ใน teacher-dashboard.js และเรียง/ใช้สีตามเมนูของนักเรียน (ครูสั่ง 2026-12-28)
      {
        short: "ชั้นเรียน", sub: "ภาพรวม · รายบุคคล · เช็คชื่อ", color: "#1e3a8a", icon: "🏫",
        href: "teacher-dashboard.html#overview",
        children: [
          { href: "teacher-dashboard.html#overview", label: "📈 ภาพรวมการเข้าร่วมกิจกรรม" },
          { href: "teacher-dashboard.html#students", label: "👤 รายบุคคล" },
          { href: "teacher-dashboard.html#attendance", label: "✅ เช็คชื่อเข้าเรียนรายวัน" },
          { href: "teacher-dashboard.html#attendance-report", label: "📊 รายงานการเข้าเรียนทั้งภาคเรียน" },
          { href: "teacher-dashboard.html#path", label: "🔓 ลำดับการเรียน · อนุญาตเป็นกรณี" }
        ]
      },
      {
        short: "หน่วยที่ 1", sub: "แนวคิดเชิงคำนวณ", color: "#2563eb", icon: "🧠",
        href: "teacher-dashboard.html#unit1",
        children: [
          { href: "teacher-dashboard.html#unit1", label: "📖 คะแนนบทเรียน 1.1–1.8" },
          { href: "teacher-dashboard.html#unit1-test", label: "📝 แบบทดสอบก่อนเรียน–หลังเรียน" },
          { href: "teacher-dashboard.html#hot", label: "🧩 แบบวัดการคิดขั้นสูง · เปิด/ปิด + ให้ระดับ" }
        ]
      },
      {
        short: "หน่วยที่ 2", sub: "อัลกอริทึม & สมองกลฝังตัว", color: "#059669", icon: "🤖",
        href: "teacher-dashboard.html#unit2",
        children: [
          { href: "teacher-dashboard.html#unit2", label: "📖 คะแนนบทเรียน 2.1–2.3" },
          { href: "teacher-dashboard.html#unit2-act", label: "🔧 กิจกรรม 2.4 ระบบสมองกลฝังตัว" },
          { href: "teacher-dashboard.html#unit2-test", label: "📝 แบบทดสอบก่อนเรียน–หลังเรียน" }
        ]
      },
      {
        short: "หน่วยที่ 3", sub: "พัฒนาโครงงาน", color: "#d97706", icon: "🚀",
        href: "teacher-dashboard.html#unit3",
        children: [
          { href: "teacher-dashboard.html#unit3", label: "👥 โครงงานกลุ่ม" },
          { href: "project-review.html", label: "📝 ตรวจข้อเสนอโครงร่าง" },
          { href: "project-team.html", label: "🔎 ความคืบหน้าและตรวจงานกลุ่ม" },
          { href: "teacher-dashboard.html#unit3-step", label: "📖 แบบประเมินรายขั้น" },
          { href: "teacher-dashboard.html#hot3", label: "🧩 แบบวัดการคิดขั้นสูง (หลังจบหน่วย)" }
        ]
      },
      {
        short: "เกมการเรียนรู้", sub: "Crossword · นักสืบแยกปัญหา", color: "#db2777", icon: "🎮",
        href: "teacher-dashboard.html#games",
        children: [
          { href: "teacher-dashboard.html#games", label: "🎮 คะแนนเกม" }
        ]
      },
      {
        short: "ตรวจงาน", sub: "งานรอตรวจ · กลางภาค", color: "#7c3aed", icon: "📥",
        href: "teacher-dashboard.html#queue",
        children: [
          { href: "teacher-dashboard.html#queue", label: "📥 งานรอตรวจ" },
          { href: "teacher-dashboard.html#midterm", label: "📝 คะแนนกลางภาค · อัปโหลด + กรอกเพิ่ม" }
        ]
      },
      {
        short: "คุณลักษณะ · สมรรถนะ", sub: "กำหนดชิ้นงาน · บันทึกผล · สรุป", color: "#0f766e", icon: "🌱",
        href: "teacher-assessment.html",
        children: [
          { href: "teacher-assessment.html#plan", label: "🗂️ แผนการประเมินรายหน่วย/ชิ้นงาน" },
          { href: "teacher-assessment.html#record", label: "✍️ บันทึกผลรายห้อง" },
          { href: "teacher-assessment.html#summary", label: "📋 สรุปผลรายคน" }
        ]
      },
      {
        // ครูสั่ง 2026-12-28: ครูเห็นเฉพาะแบบประเมินฉบับครู (สรุปผล + เปิด/ปิด ย้ายไปเมนูผู้ดูแลระบบ)
        short: "ความพึงพอใจต่อแอป", sub: "แบบประเมินฉบับครู", color: "#be185d", icon: "💬",
        href: "teacher-satisfaction.html#form",
        children: [
          { href: "teacher-satisfaction.html#form", label: "✍️ ทำแบบประเมินฉบับครู" }
        ]
      },
      {
        short: "เครื่องมือห้องเรียน", sub: "จับเวลา · สุ่มชื่อ · ปากกา", color: "#475569", icon: "🧰",
        href: "classroom-tools.html",
        children: [
          { href: "classroom-tools.html#timer", label: "⏱ นาฬิกาจับเวลา" },
          { href: "classroom-tools.html#wheel", label: "🎡 วงล้อสุ่มชื่อ" },
          { href: "classroom-tools.html#pen", label: "✏️ ปากกา & เน้นข้อความ" }
        ]
      }
    ];
    const adminGroups = [
      {
        short: "การจัดการสำหรับผู้ดูแลระบบ", sub: "การเข้าใช้ · ปริมาณข้อมูล", color: "#be123c", icon: "🛡️",
        href: "admin-dashboard.html",
        children: [
          { href: "admin-dashboard.html#usage", label: "ปริมาณการเข้าใช้งาน" },
          { href: "admin-dashboard.html#data", label: "ปริมาณข้อมูลในชีต" },
          { href: "admin-dashboard.html#system", label: "สถานะระบบและการเชื่อมต่อ" }
        ]
      },
      {
        short: "จัดการบัญชี", sub: "นำเข้ารายชื่อนักเรียน · บัญชีครู", color: "#0f766e", icon: "🔐",
        href: "admin-dashboard.html#roster",
        children: [
          { href: "admin-dashboard.html#roster", label: "👥 นำเข้ารายชื่อนักเรียน (Excel)" },
          { href: "admin-dashboard.html#teachers", label: "👩‍🏫 บัญชีครูและห้องที่สอน" }
        ]
      },
      {
        short: "ความพึงพอใจต่อแอป", sub: "ผลฉบับนักเรียน · ฉบับครู · เปิด/ปิด", color: "#be185d", icon: "💬",
        href: "teacher-satisfaction.html#results",
        children: [
          { href: "teacher-satisfaction.html#results", label: "📊 สรุปผล และเปิด/ปิดแบบประเมิน" },
          { href: "teacher-satisfaction.html#preview", label: "👁️ ดูฉบับนักเรียน" },
          { href: "teacher-satisfaction.html#previewT", label: "👁️ ดูฉบับครู" }
        ]
      }
    ];
    const groups = mode === "admin" ? adminGroups : teacherGroups;
    const isAct = (href) => {
      const [f, h] = href.split("#");
      return curFile === f && (!h || (curHash || (f === "teacher-dashboard.html" ? "#overview" : "")) === "#" + h);
    };
    const groupsHtml = groups.map((g, idx) => {
      // การจัดการสำหรับครูมีหลายหมวดในไฟล์เดียว จึงเปิดเฉพาะหมวดของแท็บปัจจุบัน
      const current = curFile === "teacher-dashboard.html" ? g.children.some((c) => isAct(c.href))
        : curFile === g.href.split("#")[0] || g.children.some((c) => c.href.split("#")[0] === curFile);
      return `
        <li class="sidebar-group sb-card ${current ? "expanded is-current" : ""}" data-group-idx="${idx}" style="--c:${g.color}">
          <div class="sidebar-group-row">
            <a href="${g.href}" class="sidebar-link sb-unit-link ${isAct(g.href) && !curHash ? "active" : ""}">
              <span class="sb-tile" aria-hidden="true">${g.icon}</span>
              <span class="sb-text"><span class="sb-title">${g.short}</span><span class="sb-sub">${g.sub}</span></span>
            </a>
            <button type="button" class="sidebar-toggle-sub" aria-label="Toggle submenu" aria-expanded="${current ? "true" : "false"}">${chevronSvg}</button>
          </div>
          <ul class="sidebar-sublist">
            ${g.children.map((c) => `<li><a href="${c.href}" class="sidebar-sublink ${isAct(c.href) ? "active" : ""}">${c.label}</a></li>`).join("")}
          </ul>
        </li>`;
    }).join("");
    const sw = [];
    if (mode === "admin") sw.push(`<a href="teacher-dashboard.html?as=teacher" class="sb-feature" style="--g1:#1e3a8a;--g2:#2563eb"><span class="sb-feature-icon" aria-hidden="true">📊</span><span class="sb-text"><span class="sb-title">สลับเป็นโหมดครู</span><span class="sb-sub">รายงานการเรียน · ตรวจงาน</span></span></a>`);
    if (mode === "teacher" && isAdmin) sw.push(`<a href="admin-dashboard.html?as=admin" class="sb-feature" style="--g1:#be123c;--g2:#e11d48"><span class="sb-feature-icon" aria-hidden="true">🛡️</span><span class="sb-text"><span class="sb-title">สลับเป็นโหมดผู้ดูแลระบบ</span><span class="sb-sub">การเข้าใช้ · ปริมาณข้อมูล</span></span></a>`);
    sw.push(`<a href="index.html?as=student" class="sb-feature" style="--g1:#059669;--g2:#0d9488"><span class="sb-feature-icon" aria-hidden="true">👁️</span><span class="sb-text"><span class="sb-title">ดูหน้าจอแบบนักเรียน</span><span class="sb-sub">เปิดบทเรียนและกิจกรรมแบบที่นักเรียนเห็น</span></span></a>`);
    leftSidebarEl.innerHTML = `
      <div class="sidebar-section-label">${mode === "admin" ? "เมนูผู้ดูแลระบบ" : "เมนูครูผู้สอน"}</div>
      <ul class="sidebar-nav">${groupsHtml}</ul>
      <div class="sidebar-section-label sb-label-2">สลับมุมมอง</div>
      <div class="sb-features">${sw.join("")}</div>`;
    leftSidebarEl.querySelectorAll(".sidebar-toggle-sub").forEach((btn) => {
      btn.addEventListener("click", () => {
        const li = btn.closest(".sidebar-group");
        const isOpen = li.classList.toggle("expanded");
        btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
    });
    leftSidebarEl.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeLeftSidebar));
    syncStaffSidebar();
  }

  /** หน้าครู/admin บนจอคอมใช้เมนูซ้ายอย่างเดียว (แท็บด้านบนซ่อนใน style.css ครูสั่ง 2026-12-28)
      จึงต้องเน้นลิงก์ของแท็บปัจจุบันเสมอ · queue = จำนวนงานรอตรวจที่แสดงในเมนู */
  const TAB_PAGES = ["teacher-dashboard.html", "admin-dashboard.html", "teacher-assessment.html", "teacher-satisfaction.html"];
  let staffQueue = 0;
  function syncStaffSidebar(queue) {
    if (typeof queue === "number") staffQueue = queue;
    if (!leftSidebarEl || !leftSidebarEl.dataset.staff) return;
    const file = getCurrentFileName();
    const links = [...leftSidebarEl.querySelectorAll(".sidebar-sublink")];
    const badge = staffQueue ? ` <span class="td-badge">${staffQueue}</span>` : "";
    links.forEach((a) => {
      if (a.getAttribute("href") !== "teacher-dashboard.html#queue") return;
      [a, a.closest(".sidebar-group").querySelector(".sb-title")].forEach((el) => {
        el.querySelectorAll(".td-badge").forEach((b) => b.remove());
        el.insertAdjacentHTML("beforeend", badge);
      });
    });
    const here = links.find((a) => a.getAttribute("href") === file + window.location.hash)
      || (TAB_PAGES.includes(file) ? links.find((a) => a.getAttribute("href").startsWith(file + "#")) : null);
    if (!here || here.classList.contains("active")) return;
    links.forEach((a) => a.classList.toggle("active", a === here));
    const li = here.closest(".sidebar-group");
    leftSidebarEl.querySelectorAll(".sidebar-group").forEach((g) => {
      g.classList.toggle("is-current", g === li);
      g.classList.toggle("expanded", g === li);
      g.querySelector(".sidebar-toggle-sub").setAttribute("aria-expanded", g === li ? "true" : "false");
    });
    here.scrollIntoView({ block: "nearest" });
  }
  window.CTStaffNav = { sync: syncStaffSidebar };
  window.addEventListener("hashchange", () => syncStaffSidebar());

  /* โหมดของครู: ?as=teacher|admin|student ในลิงก์ใช้สลับโหมด
     หน้าของครู (STAFF_PAGES) ใช้โหมดครู/admin; หน้าบทเรียนใช้โหมดนักเรียน; หน้าหลักในโหมดครูพาไปแผงควบคุม */
  const STAFF_PAGES = ["teacher-dashboard.html", "admin-dashboard.html", "classroom-tools.html", "project-review.html", "teacher-assessment.html", "teacher-satisfaction.html"];
  function resolveViewMode() {
    const SS = window.SheetsSync;
    if (!SS || !SS.getViewMode) return;
    const t = SS.getTeacherSession();
    if (!t || (t.role !== "teacher" && t.role !== "admin")) return;
    const params = new URLSearchParams(window.location.search);
    const as = params.get("as");
    if (as === "teacher" || as === "student" || (as === "admin" && t.role === "admin")) {
      SS.setViewMode(as);
      params.delete("as");
      const q = params.toString();
      history.replaceState(null, "", window.location.pathname + (q ? "?" + q : "") + window.location.hash);
    }
    const file = getCurrentFileName();
    let mode = SS.getViewMode();
    if (file === "admin-dashboard.html" && t.role === "admin") mode = "admin";
    else if (file === "teacher-dashboard.html" || file === "project-review.html" || file === "teacher-assessment.html") mode = "teacher";
    else if (file === "teacher-satisfaction.html") mode = t.role === "admin" && mode === "admin" ? "admin" : "teacher";
    else if (file === "classroom-tools.html" && mode === "student") mode = "teacher";
    else if (!STAFF_PAGES.includes(file) && file !== "index.html" && file !== "project-team.html" && mode !== "student") mode = "student";
    SS.setViewMode(mode);
    // ครูสั่ง 2026-12-19: โหมดผู้ดูแลระบบไม่ใช้เครื่องมือห้องเรียน (จัดการบัญชีย้ายไปการจัดการสำหรับผู้ดูแลระบบ)
    if (file === "classroom-tools.html" && (mode === "admin" || (window.location.hash === "#admin" && t.role === "admin"))) {
      window.location.replace("admin-dashboard.html?as=admin#roster");
      return;
    }
    if (file === "classroom-tools.html" && window.location.hash === "#admin") history.replaceState(null, "", window.location.pathname + "#timer");
    if (file === "index.html" && mode !== "student") {
      window.location.replace(mode === "admin" ? "admin-dashboard.html" : "teacher-dashboard.html");
      return;
    }
    document.body.classList.add("ct-view-" + mode);
  }

  function renderModeBar() {
    const SS = window.SheetsSync;
    const t = getTeacher();
    let bar = document.getElementById("ct-mode-bar");
    if (!t || !SS || !SS.getViewMode) { if (bar) bar.remove(); return; }
    const mode = SS.getViewMode();
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ct-mode-bar";
      const header = document.querySelector(".site-header");
      if (header) header.insertAdjacentElement("afterend", bar);
      else document.body.prepend(bar);
    }
    const label = { teacher: "📊 โหมดครูผู้สอน", admin: "🛡️ โหมดผู้ดูแลระบบ", student: "👁️ กำลังดูหน้าจอแบบนักเรียน" }[mode];
    const hint = mode === "student" ? "คะแนนที่ทำในโหมดนี้ไม่บันทึกเป็นของนักเรียน" : t.name;
    const btn = (m, href, txt) => m === mode ? `<span class="ct-mode-btn is-on" aria-current="true">${txt}</span>` : `<a class="ct-mode-btn" href="${href}">${txt}</a>`;
    bar.className = "ct-mode-bar ct-mode-" + mode;
    bar.innerHTML = `<div class="container ct-mode-inner">
        <span class="ct-mode-label"><b>${label}</b><small>${hint}</small></span>
        <span class="ct-mode-switch" role="group" aria-label="สลับมุมมอง">
          ${btn("teacher", "teacher-dashboard.html?as=teacher", "ครู")}
          ${t.role === "admin" ? btn("admin", "admin-dashboard.html?as=admin", "ผู้ดูแลระบบ") : ""}
          ${btn("student", "index.html?as=student", "มุมมองนักเรียน")}
        </span>
      </div>`;
  }

  function initMobileNav() {
    const toggle = document.getElementById("mobile-menu-btn");
    if (!toggle) return;

    toggle.addEventListener("click", () => {
      if (!leftSidebarEl) return;
      const isOpen = leftSidebarEl.classList.toggle("open");
      if (leftBackdropEl) leftBackdropEl.classList.toggle("open", isOpen);
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
  }

  /* ------------------------------------------------------------------------
     Language Switcher (TH / EN)
     ------------------------------------------------------------------------ */
  function t(key) {
    const dict = (window.SITE_I18N && window.SITE_I18N[currentLang]) || {};
    return dict[key] !== undefined ? dict[key] : key;
  }

  function applyLanguage(lang) {
    if (!window.SITE_I18N || !window.SITE_I18N[lang]) return;
    currentLang = lang;
    localStorage.setItem(STORAGE_KEYS.lang, lang);
    document.documentElement.setAttribute("lang", lang);

    const pageTitleKey = document.body.getAttribute("data-title-i18n");
    if (pageTitleKey) {
      document.title = t(pageTitleKey);
    }

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = t(key);
      if (val !== key) el.textContent = val;
    });

    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      const val = t(key);
      if (val !== key) el.innerHTML = val;
    });

    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      const val = t(key);
      if (val !== key) {
        el.setAttribute("aria-label", val);
        el.setAttribute("title", val);
      }
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const isActive = btn.getAttribute("data-lang") === lang;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });

    renderLeftSidebar();
    refreshHotGate();
    if (document.body.classList.contains("ct-exam-locked") || (examGet() && !EXAM_PAGES.includes(getCurrentFileName()))) checkExamClosed();
    renderStudentBar();
    renderChecklist();
    renderInlineChecklistQuiz();
    renderQuiz();
    renderHomeProgress();
    renderLearningRecordsSection();

    window.dispatchEvent(new CustomEvent("ct:langchange", { detail: { lang } }));
  }

  function initLanguageSwitcher() {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.getAttribute("data-lang");
        if (lang && lang !== currentLang) {
          applyLanguage(lang);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Student Profile Bar & Login/Switch Modal
     ------------------------------------------------------------------------ */
  let studentBarEl = null;
  let modalBackdrop = null;

  function ensureModal() {
    if (modalBackdrop) return modalBackdrop;
    modalBackdrop = document.createElement("div");
    modalBackdrop.className = "ct-modal-backdrop";
    modalBackdrop.setAttribute("role", "dialog");
    modalBackdrop.setAttribute("aria-modal", "true");
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
    document.body.appendChild(modalBackdrop);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalBackdrop.classList.contains("open")) {
        closeModal();
      }
    });
    return modalBackdrop;
  }

  function closeModal() {
    if (!modalBackdrop) return;
    modalBackdrop.classList.remove("open");
    modalBackdrop.innerHTML = "";
  }

  function openStudentModal() {
    if (!window.StudentStore) return;
    const backdrop = ensureModal();
    const isTh = currentLang === "th";
    const active = window.StudentStore.getActiveStudent();
    const students = window.StudentStore.listStudents(true);

    backdrop.innerHTML = `
      <div class="ct-modal">
        <div class="ct-modal-header">
          <div>
            <h3>${isTh ? "ระบบลงชื่อเข้าเรียนและบันทึกผลรายบุคคล" : "Student Profile & Learning Records"}</h3>
            <p>${isTh ? "กรอกรหัสนักเรียนและชื่อ-สกุล เพื่อเก็บคะแนนแบบทดสอบแยกตามบุคคลอัตโนมัติ" : "Enter your Student ID and Name to track your individual scores and progress."}</p>
          </div>
          <button type="button" class="chatbot-close" id="ct-modal-close" aria-label="Close">✕</button>
        </div>
        <div class="ct-modal-body">
          <form id="student-login-form">
            <div class="ct-form-grid">
              <div class="ct-field">
                <label for="st-id">${isTh ? "รหัสนักเรียน *" : "Student ID *"}</label>
                <input id="st-id" type="text" required placeholder="${isTh ? "เช่น 67001" : "e.g. 67001"}" value="${active.id !== "guest" ? active.id : ""}">
              </div>
              <div class="ct-field">
                <label for="st-name">${isTh ? "ชื่อ-สกุล *" : "Full Name *"}</label>
                <input id="st-name" type="text" required placeholder="${isTh ? "เช่น นายสมชาย ใจดี" : "e.g. Somchai Jaidee"}" value="${active.id !== "guest" ? active.name : ""}">
              </div>
              <div class="ct-field">
                <label for="st-room">${isTh ? "ห้องเรียน" : "Class / Room"}</label>
                <input id="st-room" type="text" placeholder="${isTh ? "เช่น ม.4/1" : "e.g. M.4/1"}" value="${active.id !== "guest" && active.room !== "-" ? active.room : ""}">
              </div>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:0.6rem; margin-bottom:1.35rem;">
              <button type="submit" class="btn btn-primary btn-sm">${isTh ? "บันทึก / เข้าสู่ระบบผู้เรียน" : "Save & Sign In"}</button>
              <button type="button" id="btn-export-my-csv" class="btn btn-outline btn-sm">${isTh ? "ส่งออกผลของฉัน (CSV)" : "Export My CSV"}</button>
              <button type="button" id="btn-export-all-csv" class="btn btn-outline btn-sm">${isTh ? "ส่งออกทุกคนในเครื่อง (CSV)" : "Export All CSV"}</button>
              <button type="button" id="btn-backup-json" class="btn btn-outline btn-sm">${isTh ? "สำรองข้อมูล (JSON)" : "Backup JSON"}</button>
              <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                ${isTh ? "นำเข้าข้อมูล (JSON)" : "Import JSON"}
                <input type="file" id="input-import-json" accept=".json" style="display:none;">
              </label>
            </div>
          </form>

          <h4>${isTh ? "สลับผู้เรียนที่บันทึกไว้ในเครื่องนี้" : "Switch Saved Student Profiles on This Device"} (${students.length})</h4>
          <div id="saved-students-list"></div>

          ${
            window.SheetsSync
              ? `
            <div style="margin-top:1.25rem; padding-top:1rem; border-top:1px solid var(--border-color);">
              <h4>${isTh ? "การเชื่อมต่อ Google Sheets (บันทึกข้อมูลออนไลน์)" : "Google Sheets Cloud Sync"}</h4>
              <p style="font-size:0.84rem; margin-bottom:0.65rem;">
                Sheet ID: <code>${window.SheetsSync.SPREADSHEET_ID}</code> •
                <a href="${window.SheetsSync.SHEET_URL}" target="_blank" rel="noopener">${isTh ? "เปิด Google Sheet ↗" : "Open Google Sheet ↗"}</a>
              </p>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
                <input id="sheets-webapp-url" type="url" style="flex:1 1 260px; padding:0.45rem 0.7rem; border-radius:8px; border:1px solid var(--border-strong); background:var(--bg-page); color:var(--text-primary); font-size:0.85rem;"
                  placeholder="https://script.google.com/macros/s/.../exec" value="${window.SheetsSync.getWebAppUrl()}">
                <button type="button" id="btn-save-sheets-url" class="btn btn-outline btn-sm">${isTh ? "บันทึก Web App URL" : "Save URL"}</button>
                <button type="button" id="btn-sync-sheet-now" class="btn btn-primary btn-sm">${isTh ? "ส่งข้อมูลขึ้น Sheet ทันที" : "Sync Now"}</button>
              </div>
            </div>`
              : ""
          }
        </div>
      </div>
    `;

    const listEl = backdrop.querySelector("#saved-students-list");
    students.forEach((st) => {
      const sum = window.StudentStore.computeSummary(st);
      const row = document.createElement("div");
      row.className = "student-list-item" + (st.id === active.id ? " active" : "");
      row.innerHTML = `
        <div>
          <strong>${st.name}</strong> <span class="student-meta-pill">${st.id}</span> <span class="student-meta-pill">${st.room}</span>
          <div style="font-size:0.8rem; color:var(--text-muted); margin-top:0.2rem;">
            ${isTh ? "คะแนนรวม" : "Total"}: ${sum.totalScore}/${sum.maxScore} (${sum.pct}%) • ${isTh ? "อัปเดต" : "Updated"}: ${window.StudentStore.formatDateTH(st.updatedAt)}
          </div>
        </div>
        <button type="button" class="btn ${st.id === active.id ? "btn-primary" : "btn-outline"} btn-sm" data-switch-id="${st.id}">
          ${st.id === active.id ? (isTh ? "กำลังใช้งาน" : "Active") : (isTh ? "เลือกผู้เรียนนี้" : "Switch")}
        </button>
      `;
      listEl.appendChild(row);
    });

    backdrop.querySelector("#ct-modal-close").addEventListener("click", closeModal);
    backdrop.querySelector("#student-login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = backdrop.querySelector("#st-id").value;
      const name = backdrop.querySelector("#st-name").value;
      const room = backdrop.querySelector("#st-room").value;
      if (window.StudentStore.registerOrLogin(id, name, room)) {
        closeModal();
      }
    });

    backdrop.querySelectorAll("[data-switch-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.StudentStore.setActiveStudent(btn.getAttribute("data-switch-id"));
        closeModal();
      });
    });

    backdrop.querySelector("#btn-export-my-csv").addEventListener("click", () => window.StudentStore.exportCSV(false));
    backdrop.querySelector("#btn-export-all-csv").addEventListener("click", () => window.StudentStore.exportCSV(true));
    backdrop.querySelector("#btn-backup-json").addEventListener("click", () => window.StudentStore.exportJSONBackup());
    const saveUrlBtn = backdrop.querySelector("#btn-save-sheets-url");
    if (saveUrlBtn && window.SheetsSync) {
      saveUrlBtn.addEventListener("click", () => {
        const val = backdrop.querySelector("#sheets-webapp-url").value;
        window.SheetsSync.setWebAppUrl(val);
        alert(isTh ? "บันทึก URL การเชื่อมต่อ Google Sheets แล้ว" : "Google Sheets Web App URL saved.");
      });
    }
    const syncNowBtn = backdrop.querySelector("#btn-sync-sheet-now");
    if (syncNowBtn && window.SheetsSync) {
      syncNowBtn.addEventListener("click", async () => {
        const res = await window.SheetsSync.syncActiveStudent({ type: "ManualSync", targetId: "summary", score: 0, total: 0, passed: true });
        if (res.ok) {
          alert(isTh ? "ส่งข้อมูลผู้เรียนขึ้น Google Sheet เรียบร้อยแล้ว!" : "Student record synced to Google Sheet!");
        } else if (res.reason === "guest") {
          alert(isTh ? "กรุณากรอกรหัสนักเรียนและชื่อ-สกุลก่อนส่งข้อมูลขึ้น Google Sheet" : "Please sign in with Student ID and Name first.");
        } else if (res.reason === "not_configured") {
          alert(isTh ? "กรุณาวาง URL ของ Google Apps Script Web App (/exec) แล้วกดบันทึกก่อนครับ" : "Please configure the Google Apps Script Web App URL first.");
        } else {
          alert(isTh ? "ไม่สามารถเชื่อมต่ออินเทอร์เน็ตได้ ข้อมูลยังถูกเก็บไว้ในเครื่องอย่างปลอดภัย" : "Offline: data remains safely stored locally.");
        }
      });
    }
    backdrop.querySelector("#input-import-json").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const ok = window.StudentStore.importJSONBackup(String(reader.result || ""));
        alert(
          ok
            ? isTh
              ? "นำเข้าข้อมูลการเรียนเรียบร้อยแล้ว"
              : "Learning records imported successfully."
            : isTh
            ? "ไฟล์ JSON ไม่ถูกต้อง"
            : "Invalid JSON backup file."
        );
        if (ok) openStudentModal();
      };
      reader.readAsText(file);
    });

    backdrop.classList.add("open");
  }

  /* Account control (top-right) + login gate
     - นักเรียน: ชิปชื่อ/คะแนน + เมนู (สรุปผล, ออกจากระบบ)
     - ครู: เพิ่มปุ่มส่งขึ้น Google Sheet / ส่งออก CSV / ตั้งค่า
     - ยังไม่เข้าสู่ระบบ: ดูได้ทุกหน้าแบบโหมดเยี่ยมชม (ทำกิจกรรมไม่ได้) ยกเว้น PRIVATE_PAGES ที่แสดงกล่องให้เข้าสู่ระบบ */
  const OPEN_PAGES = ["index.html", "login.html", "certificate.html", ""];

  function getTeacher() {
    const t = window.SheetsSync && window.SheetsSync.getTeacherSession && window.SheetsSync.getTeacherSession();
    return t && (t.role === "teacher" || t.role === "admin") ? t : null;
  }

  // นักเรียนถือว่าเข้าสู่ระบบแล้ว เมื่อยืนยันอีเมลกับแท็บรายชื่อนักเรียนผ่านหน้า login แล้วเท่านั้น
  // (มีอีเมลจากชีต) ชื่อที่แสดงทุกจุดจึงเป็นชื่อจากชีต ไม่ใช่ชื่อที่พิมพ์เอง
  function isStudentLoggedIn() {
    if (!window.StudentStore) return false;
    const st = window.StudentStore.getActiveStudent();
    return Boolean(st && st.id !== window.StudentStore.GUEST_ID && st.email);
  }

  function displayName() {
    if (isStudentLoggedIn()) return window.StudentStore.getActiveStudent().name;
    const t = getTeacher();
    return t ? t.name : "";
  }

  function isLoggedIn() {
    return isStudentLoggedIn() || Boolean(getTeacher());
  }

  function loginHref() {
    const file = getCurrentFileName();
    if (OPEN_PAGES.includes(file)) return "login.html";
    return "login.html?next=" + encodeURIComponent(file + (window.location.hash || ""));
  }

  // ครูสั่ง 2026-12-19: ผู้อื่นเปิดดูได้ทุกหน้า แต่ทำกิจกรรม/ตอบคำถามไม่ได้ (โหมดเยี่ยมชม)
  // ยกเว้นหน้าที่เป็นงานส่วนตัวของนักเรียน ยังต้องเข้าสู่ระบบก่อนเหมือนเดิม
  const PRIVATE_PAGES = ["project-team.html", "activity-revise.html", "midterm-score.html", "midterm-exam.html", "my-progress.html", "satisfaction.html"];
  function applyViewOnly(on) {
    let bar = document.getElementById("ct-vo-banner");
    if (!on) { if (bar) bar.remove(); return; }
    const isTh = currentLang === "th";
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ct-vo-banner";
      bar.className = "ct-vo-banner";
      const header = document.querySelector(".site-header");
      if (header) header.insertAdjacentElement("afterend", bar);
      else document.body.prepend(bar);
    }
    bar.innerHTML = `<div class="container ct-vo-inner"><span>👀 <b>${isTh ? "โหมดเยี่ยมชม" : "Visitor mode"}</b> ${isTh ? "เปิดดูบทเรียนและกิจกรรมได้ทุกหน้า แต่ตอบคำถาม ทำแบบทดสอบ เล่นเกม และส่งงานไม่ได้" : "You can view every lesson and activity, but cannot answer, take quizzes or submit work."}</span>
      <a href="${loginHref()}" class="btn btn-primary btn-sm">${isTh ? "นักเรียน/ครู เข้าสู่ระบบ" : "Student/teacher sign in"}</a></div>`;
    if (window.CTViewOnly) window.CTViewOnly.enable({ scope: "main", loginHref: loginHref() });
    else if (!document.getElementById("ct-vo-script")) {
      const sc = document.createElement("script");
      sc.id = "ct-vo-script";
      sc.src = "assets/js/view-only.js";
      sc.onload = () => window.CTViewOnly && window.CTViewOnly.enable({ scope: "main", loginHref: loginHref() });
      document.head.appendChild(sc);
    }
  }

  function applyLoginGate() {
    const file = getCurrentFileName();
    const guest = !OPEN_PAGES.includes(file) && !isLoggedIn();
    applyViewOnly(guest && !PRIVATE_PAGES.includes(file));
    const gated = guest && PRIVATE_PAGES.includes(file);
    document.body.classList.toggle("ct-gated", gated);
    let gate = document.getElementById("ct-login-gate");
    if (!gated) {
      if (gate) gate.remove();
      return;
    }
    const isTh = currentLang === "th";
    if (!gate) {
      gate = document.createElement("section");
      gate.id = "ct-login-gate";
      gate.className = "ct-login-gate";
      const header = document.querySelector(".site-header");
      if (header) header.insertAdjacentElement("afterend", gate);
      else document.body.prepend(gate);
    }
    gate.innerHTML = `
      <div class="ct-gate-card">
        <div class="ct-gate-icon" aria-hidden="true">🔐</div>
        <h1>${isTh ? "กรุณาเข้าสู่ระบบก่อนเข้าเรียน" : "Please sign in to continue"}</h1>
        <p>${
          isTh
            ? "บทเรียน แบบประเมิน และกิจกรรมทุกหน้าจะบันทึกคะแนนของนักเรียนแต่ละคน จึงต้องเข้าสู่ระบบด้วย Gmail และรหัสนักเรียนก่อน"
            : "Lessons, quizzes and activities record each student's scores, so please sign in with your Gmail and student ID first."
        }</p>
        <div class="ct-gate-actions">
          <a href="${loginHref()}" class="btn btn-primary">${isTh ? "เข้าสู่ระบบ" : "Sign in"}</a>
          <a href="index.html" class="btn btn-outline">${isTh ? "กลับหน้าหลัก" : "Back to home"}</a>
        </div>
      </div>`;
  }

  let accountEl = null;
  let accountDocBound = false;

  function renderStudentBar() {
    applyLoginGate();
    applyExamLock();
    renderModeBar();
    const controls = document.querySelector(".site-header .nav-controls");
    if (!controls) return;
    if (!accountEl) {
      accountEl = document.createElement("div");
      accountEl.className = "ct-account";
      const menuBtn = controls.querySelector("#mobile-menu-btn");
      if (menuBtn) controls.insertBefore(accountEl, menuBtn);
      else controls.appendChild(accountEl);
    }
    if (!accountDocBound) {
      accountDocBound = true;
      document.addEventListener("click", (e) => {
        if (accountEl && !accountEl.contains(e.target)) accountEl.classList.remove("open");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && accountEl) accountEl.classList.remove("open");
      });
    }

    const isTh = currentLang === "th";
    const teacher = getTeacher();
    const hasStudent = isStudentLoggedIn();

    if (!teacher && !hasStudent) {
      accountEl.innerHTML = `<a href="${loginHref()}" class="btn btn-primary btn-sm ct-account-login">
        <span aria-hidden="true">🔐</span><span>${isTh ? "เข้าสู่ระบบ" : "Sign in"}</span></a>`;
      return;
    }

    const st = window.StudentStore.getActiveStudent();
    const sum = window.StudentStore.computeSummary(st);
    const name = hasStudent ? st.name : teacher.name;
    const initial = (name || "U").trim().replace(/^(นาย|นางสาว|นาง|เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.)/, "").trim().charAt(0).toUpperCase();
    const roleLabel = teacher ? (teacher.role === "admin" ? "Admin" : isTh ? "ครูผู้สอน" : "Teacher") : "";

    const studentInfo = hasStudent
      ? `<div class="ct-account-meta">
           <span class="student-meta-pill">${isTh ? "รหัส" : "ID"} ${st.id}</span>
           ${st.room && st.room !== "-" ? `<span class="student-meta-pill">${isTh ? "ห้อง" : "Room"} ${st.room}</span>` : ""}
           ${st.no ? `<span class="student-meta-pill">${isTh ? "เลขที่" : "No."} ${st.no}</span>` : ""}
         </div>
         <div class="ct-account-score">
           <span>${isTh ? "คะแนนสะสม" : "Score"}</span>
           <strong>${sum.totalScore}/${sum.maxScore}</strong>
           <div class="progress-track surface-track"><div class="progress-fill" style="width:${sum.pct}%"></div></div>
           <small>${isTh ? "ความคืบหน้า" : "Progress"} ${sum.pct}%</small>
         </div>`
      : "";

    const teacherTools = teacher
      ? `<div class="ct-account-sep">${isTh ? "สลับมุมมอง" : "Switch view"}</div>
         <a class="ct-account-item" href="teacher-dashboard.html?as=teacher">📊 ${isTh ? "การจัดการสำหรับครู" : "Teacher dashboard"}</a>
         ${teacher.role === "admin" ? `<a class="ct-account-item" href="admin-dashboard.html?as=admin">🛡️ ${isTh ? "การจัดการสำหรับผู้ดูแลระบบ" : "Admin dashboard"}</a>` : ""}
         <a class="ct-account-item" href="index.html?as=student">👁️ ${isTh ? "ดูหน้าจอแบบนักเรียน" : "View as student"}</a>
         <div class="ct-account-sep">${isTh ? "สำหรับครูผู้สอน" : "Teacher tools"}</div>
         ${hasStudent ? `<button type="button" class="ct-account-item" data-act="sync">☁️ ${isTh ? "ส่งขึ้น Google Sheet" : "Sync to Google Sheet"}</button>` : ""}
         <button type="button" class="ct-account-item" data-act="csv-all">📄 ${isTh ? "ส่งออกผลทุกคนในเครื่อง (CSV)" : "Export all on device (CSV)"}</button>
         ${hasStudent ? `<button type="button" class="ct-account-item" data-act="csv-me">📄 ${isTh ? "ส่งออกผลผู้เรียนนี้ (CSV)" : "Export this student (CSV)"}</button>` : ""}
         <button type="button" class="ct-account-item" data-act="setup">⚙️ ${isTh ? "ตั้งค่า / สลับผู้เรียน" : "Settings / switch student"}</button>
         ${window.SheetsSync && window.SheetsSync.getViewMode && window.SheetsSync.getViewMode() === "admin" ? "" : `<a class="ct-account-item" href="classroom-tools.html">🧰 ${isTh ? "เครื่องมือห้องเรียน" : "Classroom tools"}</a>`}`
      : "";

    accountEl.innerHTML = `
      <button type="button" class="ct-account-chip" aria-haspopup="true" aria-expanded="false">
        <span class="student-avatar" aria-hidden="true">${initial}</span>
        <span class="ct-account-name">${name}</span>
        ${hasStudent ? `<span class="ct-account-pts">${sum.totalScore}/${sum.maxScore}</span>` : `<span class="ct-account-pts">${roleLabel}</span>`}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
      </button>
      <div class="ct-account-menu" role="menu">
        <div class="ct-account-head"><strong>${name}</strong>${roleLabel ? `<span class="bloom-tag">${roleLabel}</span>` : ""}</div>
        ${studentInfo}
        ${hasStudent ? `<a class="ct-account-item" href="my-progress.html">📊 ${isTh ? "รายงานความก้าวหน้าของฉัน" : "My progress report"}</a><a class="ct-account-item" href="midterm-score.html">📝 ${isTh ? "คะแนนกลางภาคของฉัน" : "My midterm score"}</a>` : ""}
        ${teacherTools}
        <div class="ct-account-sep"></div>
        <button type="button" class="ct-account-item ct-account-logout" data-act="logout">↩ ${isTh ? "ออกจากระบบ" : "Sign out"}</button>
      </div>`;

    const chip = accountEl.querySelector(".ct-account-chip");
    chip.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = accountEl.classList.toggle("open");
      chip.setAttribute("aria-expanded", open ? "true" : "false");
    });

    accountEl.querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const act = btn.getAttribute("data-act");
        accountEl.classList.remove("open");
        if (act === "logout") {
          try { localStorage.setItem("ct_m4_g_noauto", "1"); } catch (_) {}
          if (teacher && window.SheetsSync) window.SheetsSync.setTeacherSession(null);
          if (hasStudent) window.StudentStore.setActiveStudent(window.StudentStore.GUEST_ID);
          if (window.SheetsSync) window.SheetsSync.setStudentToken(null);
          window.location.href = "index.html";
        } else if (act === "csv-all") {
          window.StudentStore.exportCSV(true);
        } else if (act === "csv-me") {
          window.StudentStore.exportCSV(false);
        } else if (act === "setup") {
          openStudentModal();
        } else if (act === "sync" && window.SheetsSync) {
          const res = await window.SheetsSync.syncActiveStudent({ type: "ManualSync", targetId: "summary", score: 0, total: 0, passed: true });
          alert(res.ok ? (isTh ? "ส่งข้อมูลขึ้น Google Sheet เรียบร้อยแล้ว!" : "Synced to Google Sheet!") : (isTh ? "ส่งข้อมูลไม่สำเร็จ ข้อมูลยังเก็บอยู่ในเครื่อง" : "Sync failed; data is still stored locally."));
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Flowchart Symbol SVG Helper (Visual Quiz Graphics — Light/Dark Adaptive)
     ------------------------------------------------------------------------ */
  const FLOWCHART_SVGS = {
    terminator:
      '<svg width="96" height="40" viewBox="0 0 96 40" role="img" aria-label="Terminator symbol"><rect x="6" y="5" width="84" height="30" rx="15" fill="none" stroke="currentColor" stroke-width="2.6"></rect></svg>',
    parallelogram:
      '<svg width="96" height="40" viewBox="0 0 96 40" role="img" aria-label="Input/Output symbol"><polygon points="18,5 90,5 78,35 6,35" fill="none" stroke="currentColor" stroke-width="2.6"></polygon></svg>',
    process:
      '<svg width="96" height="40" viewBox="0 0 96 40" role="img" aria-label="Process symbol"><rect x="8" y="5" width="80" height="30" fill="none" stroke="currentColor" stroke-width="2.6"></rect></svg>',
    decision:
      '<svg width="96" height="50" viewBox="0 0 96 50" role="img" aria-label="Decision symbol"><polygon points="48,4 90,25 48,46 6,25" fill="none" stroke="currentColor" stroke-width="2.6"></polygon></svg>',
    connector:
      '<svg width="50" height="40" viewBox="0 0 50 40" role="img" aria-label="Connector symbol"><circle cx="25" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="2.6"></circle></svg>'
  };

  function renderSymbolMarkup(key, compact) {
    const svg = FLOWCHART_SVGS[key];
    if (!svg) return "";
    return compact
      ? `<span class="quiz-opt-symbol">${svg.replace('width="96"', 'width="68"').replace('height="50"', 'height="36"').replace('height="40"', 'height="28"').replace('width="50"', 'width="36"')}</span>`
      : `<div class="quiz-symbol-box">${svg}</div>`;
  }

  /* ------------------------------------------------------------------------
     Behaviorally-Aligned Checklist Quiz Modal (5 Questions per Item)
     ------------------------------------------------------------------------ */
  function openChecklistQuizModal(item) {
    if (!window.CHECKLIST_QUIZZES || !window.CHECKLIST_QUIZZES[item.id]) return;
    const quizDef = window.CHECKLIST_QUIZZES[item.id];
    const questions = quizDef.questions;
    const backdrop = ensureModal();
    const isTh = currentLang === "th";

    let selected = {};
    let graded = false;

    function renderModalContent() {
      const behaviorLabel = quizDef.behavior[currentLang] || quizDef.behavior.th;
      const itemTitle = item[currentLang] || item.th;

      backdrop.innerHTML = `
        <div class="ct-modal">
          <div class="ct-modal-header">
            <div>
              <h3>${isTh ? "ประเมินความเข้าใจ (5 ข้อ)" : "Check Your Understanding (5 Questions)"}</h3>
              <p>${itemTitle} • <strong>${behaviorLabel}</strong></p>
            </div>
            <button type="button" class="chatbot-close" id="ct-modal-close" aria-label="Close">✕</button>
          </div>
          <div class="ct-modal-body">
            <div id="modal-quiz-list"></div>
            <div id="modal-quiz-banner" class="quiz-result-banner" role="status" aria-live="polite"></div>
            <div class="quiz-actions">
              ${!graded ? `<button type="button" class="btn btn-primary" id="modal-quiz-submit">${isTh ? "ตรวจคำตอบและบันทึกผล" : "Check & Save Score"}</button>` : ""}
              ${graded ? `<button type="button" class="btn btn-outline" id="modal-quiz-retry">${isTh ? "ทำแบบทดสอบใหม่" : "Try Again"}</button>` : ""}
              ${graded ? `<button type="button" class="btn btn-primary" id="modal-quiz-done">${isTh ? "เสร็จสิ้น" : "Done"}</button>` : ""}
            </div>
          </div>
        </div>
      `;

      const listEl = backdrop.querySelector("#modal-quiz-list");
      questions.forEach((qObj, idx) => {
        const card = document.createElement("div");
        card.className = "quiz-question";

        const qTitle = document.createElement("div");
        qTitle.className = "quiz-q-title";
        qTitle.textContent = qObj.q[currentLang] || qObj.q.th;
        card.appendChild(qTitle);

        if (qObj.visual) {
          const vis = document.createElement("div");
          vis.innerHTML = renderSymbolMarkup(qObj.visual, false);
          card.appendChild(vis);
        }

        const optWrap = document.createElement("div");
        optWrap.className = "quiz-options";
        const opts = qObj.options[currentLang] || qObj.options.th;
        const chosen = selected[idx];

        opts.forEach((optTxt, oIdx) => {
          const lbl = document.createElement("label");
          lbl.className = "quiz-option";
          const radio = document.createElement("input");
          radio.type = "radio";
          radio.name = `mq-${idx}`;
          radio.checked = chosen === oIdx;
          radio.disabled = graded;

          if (graded) {
            if (oIdx === qObj.answer) lbl.classList.add("is-correct");
            else if (chosen === oIdx && chosen !== qObj.answer) lbl.classList.add("is-wrong");
          }

          radio.addEventListener("change", () => {
            selected[idx] = oIdx;
          });

          lbl.appendChild(radio);
          if (qObj.optionVisuals && qObj.optionVisuals[oIdx]) {
            const sym = document.createElement("span");
            sym.innerHTML = renderSymbolMarkup(qObj.optionVisuals[oIdx], true);
            lbl.appendChild(sym);
          }
          const span = document.createElement("span");
          span.textContent = optTxt;
          lbl.appendChild(span);
          optWrap.appendChild(lbl);
        });
        card.appendChild(optWrap);

        if (graded) {
          const isOk = chosen === qObj.answer;
          const exp = document.createElement("div");
          exp.className = "quiz-explanation show " + (isOk ? "correct" : "wrong");
          const prefix = isOk
            ? isTh ? "ถูกต้อง! " : "Correct! "
            : isTh ? "ยังไม่ถูกต้อง — " : "Not quite — ";
          exp.textContent = prefix + (qObj.explain[currentLang] || qObj.explain.th);
          card.appendChild(exp);
        }

        listEl.appendChild(card);
      });

      const banner = backdrop.querySelector("#modal-quiz-banner");
      if (graded) {
        let score = 0;
        questions.forEach((qObj, idx) => {
          if (selected[idx] === qObj.answer) score++;
        });
        const pass = score >= 4;
        banner.className = "quiz-result-banner show " + (pass ? "pass" : "review");
        banner.textContent = isTh
          ? pass
            ? `ผ่านเกณฑ์! ${displayName() || "คุณ"} ได้คะแนน ${score} / ${questions.length} — บันทึกสถานะผ่านในเช็กลิสต์เรียบร้อยแล้ว`
            : `${displayName() || "คุณ"} ได้คะแนน ${score} / ${questions.length} (ต้องได้ตั้งแต่ 4/5 ขึ้นไปจึงจะผ่านเกณฑ์) แนะนำให้ทบทวนคำอธิบายแล้วลองใหม่ครับ`
          : pass
          ? `Passed! You scored ${score} / ${questions.length} — Checklist item marked as mastered.`
          : `You scored ${score} / ${questions.length} (need ≥ 4/5 to pass). Review the explanations and try again.`;
      }

      backdrop.querySelector("#ct-modal-close").addEventListener("click", closeModal);

      const submitBtn = backdrop.querySelector("#modal-quiz-submit");
      if (submitBtn) {
        submitBtn.addEventListener("click", () => {
          const unanswered = questions.filter((_, idx) => selected[idx] === undefined).length;
          if (unanswered > 0) {
            banner.className = "quiz-result-banner show review";
            banner.textContent = isTh
              ? `กรุณาตอบให้ครบทุกข้อก่อนตรวจคำตอบ (เหลืออีก ${unanswered} ข้อ)`
              : `Please answer all questions first (${unanswered} remaining).`;
            return;
          }
          graded = true;
          let score = 0;
          questions.forEach((qObj, idx) => {
            if (selected[idx] === qObj.answer) score++;
          });
          if (window.StudentStore) {
            window.StudentStore.recordChecklistQuiz(item.id, score, questions.length);
          }
          renderModalContent();
        });
      }

      const retryBtn = backdrop.querySelector("#modal-quiz-retry");
      if (retryBtn) {
        retryBtn.addEventListener("click", () => {
          selected = {};
          graded = false;
          renderModalContent();
        });
      }

      const doneBtn = backdrop.querySelector("#modal-quiz-done");
      if (doneBtn) {
        doneBtn.addEventListener("click", closeModal);
      }
    }

    renderModalContent();
    backdrop.classList.add("open");
  }

  /* ------------------------------------------------------------------------
     Subtopic File Map (12 Dedicated Subtopic HTML Pages)
     ------------------------------------------------------------------------ */
  const SUBTOPIC_URLS = {
    "u1-c1": "unit1-1-meaning.html",
    "u1-c2": "unit1-2-four-pillars.html",
    "u1-c5": "unit1-3-decomposition.html",
    "u1-c3": "unit1-4-abstraction.html",
    "u1-c6": "unit1-5-pattern-recognition.html",
    "u1-c7": "unit1-6-algorithm.html",
    "u1-c4": "unit1-7-case-study.html",
    "u2-c1": "unit2-1-problem-solving-ipo.html",
    "u2-c2": "unit2-2-pseudocode.html",
    "u2-c3": "unit2-3-flowchart.html",
    "u3-c1": "unit3-step1-3.html",
    "u3-c2": "unit3-step2-3.html",
    "u3-c3": "unit3-step4-3.html",
    "u3-c4": "unit3-step6-3.html"
  };

  /* ------------------------------------------------------------------------
     Inline Behavioral Checklist Quiz (Embedded at Bottom of Each Subtopic Page)
     ------------------------------------------------------------------------ */
  let inlineQuizState = { id: null, selected: {}, graded: false };

  function renderInlineChecklistQuiz() {
    const container = document.getElementById("inline-checklist-quiz");
    if (!container || !window.CHECKLIST_QUIZZES || !window.StudentStore) return;

    const itemId = container.getAttribute("data-checklist-id");
    const quizDef = window.CHECKLIST_QUIZZES[itemId];
    if (!quizDef) return;

    if (inlineQuizState.id !== itemId) {
      inlineQuizState = { id: itemId, selected: {}, graded: false };
    }

    const isTh = currentLang === "th";
    const questions = quizDef.questions;
    const behaviorLabel = quizDef.behavior[currentLang] || quizDef.behavior.th;
    const st = window.StudentStore.getActiveStudent();
    const savedRec = st.checklist && st.checklist[itemId];

    // Find checklist item objective text
    let objectiveText = "";
    if (window.UNIT_CHECKLISTS) {
      Object.values(window.UNIT_CHECKLISTS).forEach((arr) => {
        arr.forEach((it) => {
          if (it.id === itemId) objectiveText = it[currentLang] || it.th;
        });
      });
    }

    const statusBadge = savedRec
      ? savedRec.passed
        ? `<span class="score-tag passed">${isTh ? `ผ่านเกณฑ์แล้ว (${savedRec.score}/${savedRec.total})` : `Mastered (${savedRec.score}/${savedRec.total})`}</span>`
        : `<span class="score-tag">${isTh ? `คะแนนสูงสุด ${savedRec.score}/${savedRec.total}` : `Best ${savedRec.score}/${savedRec.total}`}</span>`
      : `<span class="score-tag">${isTh ? "ยังไม่ทดสอบ" : "Not tested yet"}</span>`;

    container.innerHTML = `
      <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.65rem; margin-bottom:0.6rem;">
        <h2 style="border:none; padding:0; margin:0;">
          <span class="num-pill">✓</span>
          <span>${isTh ? "ประเมินความเข้าใจ (5 ข้อ)" : "Check Your Understanding (5 Questions)"}</span>
        </h2>
        <div class="checklist-tags" style="margin:0;">
          <span class="bloom-tag">${behaviorLabel}</span>
          ${statusBadge}
        </div>
      </div>
      ${objectiveText ? `<p style="margin-bottom:1rem;"><strong>${isTh ? "จุดประสงค์การเรียนรู้:" : "Learning Objective:"}</strong> ${objectiveText} (${isTh ? "เกณฑ์ผ่าน 4/5 ขึ้นไป" : "Pass ≥ 4/5"})</p>` : ""}
      <div class="inline-quiz-list"></div>
      <div class="quiz-result-banner inline-quiz-banner" role="status" aria-live="polite"></div>
      <div class="quiz-actions">
        ${!inlineQuizState.graded ? `<button type="button" class="btn btn-primary inline-quiz-submit">${isTh ? "ตรวจคำตอบและบันทึกคะแนน" : "Check & Save Score"}</button>` : ""}
        ${inlineQuizState.graded ? `<button type="button" class="btn btn-outline inline-quiz-retry">${isTh ? "ทำแบบทดสอบใหม่" : "Try Again"}</button>` : ""}
      </div>
    `;

    const listEl = container.querySelector(".inline-quiz-list");
    questions.forEach((qObj, idx) => {
      const card = document.createElement("div");
      card.className = "quiz-question";

      const qTitle = document.createElement("div");
      qTitle.className = "quiz-q-title";
      qTitle.textContent = qObj.q[currentLang] || qObj.q.th;
      card.appendChild(qTitle);

      if (qObj.visual) {
        const vis = document.createElement("div");
        vis.innerHTML = renderSymbolMarkup(qObj.visual, false);
        card.appendChild(vis);
      }

      const optWrap = document.createElement("div");
      optWrap.className = "quiz-options";
      const opts = qObj.options[currentLang] || qObj.options.th;
      const chosen = inlineQuizState.selected[idx];

      opts.forEach((optTxt, oIdx) => {
        const lbl = document.createElement("label");
        lbl.className = "quiz-option";
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = `iq-${idx}`;
        radio.checked = chosen === oIdx;
        radio.disabled = inlineQuizState.graded;

        if (inlineQuizState.graded) {
          if (oIdx === qObj.answer) lbl.classList.add("is-correct");
          else if (chosen === oIdx && chosen !== qObj.answer) lbl.classList.add("is-wrong");
        }

        radio.addEventListener("change", () => {
          inlineQuizState.selected[idx] = oIdx;
        });

        lbl.appendChild(radio);
        if (qObj.optionVisuals && qObj.optionVisuals[oIdx]) {
          const sym = document.createElement("span");
          sym.innerHTML = renderSymbolMarkup(qObj.optionVisuals[oIdx], true);
          lbl.appendChild(sym);
        }
        const span = document.createElement("span");
        span.textContent = optTxt;
        lbl.appendChild(span);
        optWrap.appendChild(lbl);
      });

      card.appendChild(optWrap);

      if (inlineQuizState.graded) {
        const isOk = chosen === qObj.answer;
        const exp = document.createElement("div");
        exp.className = "quiz-explanation show " + (isOk ? "correct" : "wrong");
        const prefix = isOk
          ? isTh ? "ถูกต้อง! " : "Correct! "
          : isTh ? "ยังไม่ถูกต้อง — " : "Not quite — ";
        exp.textContent = prefix + (qObj.explain[currentLang] || qObj.explain.th);
        card.appendChild(exp);
      }

      listEl.appendChild(card);
    });

    const banner = container.querySelector(".inline-quiz-banner");
    if (inlineQuizState.graded && banner) {
      let score = 0;
      questions.forEach((qObj, idx) => {
        if (inlineQuizState.selected[idx] === qObj.answer) score++;
      });
      const pass = score >= 4;
      banner.className = "quiz-result-banner show " + (pass ? "pass" : "review");
      banner.textContent = isTh
        ? pass
          ? `ยอดเยี่ยม! ${displayName() || "คุณ"} ได้คะแนน ${score} / ${questions.length} — ผ่านเกณฑ์และบันทึกคะแนนแล้ว`
          : `${displayName() || "คุณ"} ได้คะแนน ${score} / ${questions.length} (เกณฑ์ผ่าน 4/5 ขึ้นไป) ทบทวนคำอธิบายแล้วลองทำใหม่อีกครั้งครับ`
        : pass
        ? `Passed! You scored ${score} / ${questions.length} — Saved to your student record.`
        : `You scored ${score} / ${questions.length} (need ≥ 4/5). Review the explanations and try again.`;
    }

    const submitBtn = container.querySelector(".inline-quiz-submit");
    if (submitBtn) {
      submitBtn.addEventListener("click", () => {
        const unanswered = questions.filter((_, idx) => inlineQuizState.selected[idx] === undefined).length;
        if (unanswered > 0 && banner) {
          banner.className = "quiz-result-banner show review";
          banner.textContent = isTh
            ? `กรุณาเลือกคำตอบให้ครบทุกข้อก่อนตรวจคำตอบ (เหลืออีก ${unanswered} ข้อ)`
            : `Please answer all questions first (${unanswered} remaining).`;
          return;
        }
        inlineQuizState.graded = true;
        let score = 0;
        questions.forEach((qObj, idx) => {
          if (inlineQuizState.selected[idx] === qObj.answer) score++;
        });
        window.StudentStore.recordChecklistQuiz(itemId, score, questions.length);
        renderInlineChecklistQuiz();
      });
    }

    const retryBtn = container.querySelector(".inline-quiz-retry");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => {
        inlineQuizState.selected = {};
        inlineQuizState.graded = false;
        renderInlineChecklistQuiz();
      });
    }
  }

  /* ------------------------------------------------------------------------
     Interactive Behavioral Checklist Hub (Links to Each Subtopic Page)
     ------------------------------------------------------------------------ */
  function renderChecklist() {
    const container = document.getElementById("unit-checklist");
    if (!container || !window.UNIT_CHECKLISTS || !window.StudentStore) return;

    const unitId = container.getAttribute("data-unit");
    const items = window.UNIT_CHECKLISTS[unitId];
    if (!items) return;

    const st = window.StudentStore.getActiveStudent();
    const listEl = container.querySelector(".checklist-items");
    const progressText = container.querySelector(".checklist-progress-text");
    const progressFill = container.querySelector(".checklist-progress-fill");
    const resetBtn = container.querySelector(".checklist-reset-btn");
    const isTh = currentLang === "th";

    const done = items.filter((item) => st.checklist[item.id] && st.checklist[item.id].passed).length;
    const pct = Math.round((done / items.length) * 100);

    if (progressText) {
      progressText.textContent = isTh
        ? `ผ่านเกณฑ์แล้ว ${done} / ${items.length} รายการ (${pct}%)`
        : `Mastered ${done} / ${items.length} items (${pct}%)`;
    }
    if (progressFill) {
      progressFill.style.width = `${pct}%`;
    }

    if (listEl) {
      listEl.innerHTML = "";
      items.forEach((item) => {
        const rec = st.checklist[item.id];
        const passed = Boolean(rec && rec.passed);
        const quizDef = window.CHECKLIST_QUIZZES && window.CHECKLIST_QUIZZES[item.id];
        const behaviorText = quizDef ? quizDef.behavior[currentLang] || quizDef.behavior.th : "";

        const li = document.createElement("li");
        li.className = "checklist-card-item" + (passed ? " passed" : "");

        const scoreLabel = rec
          ? isTh
            ? `คะแนนสูงสุด ${rec.score}/${rec.total} ${passed ? "• ผ่านเกณฑ์" : "• ยังไม่ผ่าน"}`
            : `Best ${rec.score}/${rec.total} ${passed ? "• Passed" : "• Retry"}`
          : isTh
          ? "ยังไม่ทดสอบ (0/5)"
          : "Not tested (0/5)";

        const subUrl = SUBTOPIC_URLS[item.id];
        li.innerHTML = `
          <div class="checklist-card-main">
            <span class="checklist-status-icon" aria-hidden="true">${passed ? "✓" : "○"}</span>
            <div>
              <div>${item[currentLang] || item.th}</div>
              <div class="checklist-tags">
                ${behaviorText ? `<span class="bloom-tag">${behaviorText}</span>` : ""}
                <span class="score-tag ${passed ? "passed" : ""}">${scoreLabel}</span>
              </div>
            </div>
          </div>
          <a href="${subUrl || "#"}" class="btn ${passed ? "btn-outline" : "btn-primary"} btn-sm">
            ${isTh ? "เข้าเรียน & ทำแบบทดสอบ →" : "Study & Quiz (5 Qs) →"}
          </a>
        `;

        listEl.appendChild(li);
      });
      if (window.CTPath) window.CTPath.decorate();
    }

    if (resetBtn && !resetBtn.dataset.bound) {
      resetBtn.dataset.bound = "true";
      resetBtn.addEventListener("click", () => {
        if (
          confirm(
            currentLang === "th"
              ? "ต้องการรีเซ็ตคะแนนเช็กลิสต์ของหน่วยนี้สำหรับผู้เรียนปัจจุบันใช่หรือไม่?"
              : "Reset this unit's checklist scores for the current student?"
          )
        ) {
          window.StudentStore.resetUnitChecklist(unitId);
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     Interactive Unit Summary Quiz (5 Questions per Unit)
     ------------------------------------------------------------------------ */
  let quizSelectedAnswers = {};
  let quizGraded = false;

  function renderQuiz() {
    const container = document.getElementById("unit-quiz");
    if (!container || !window.UNIT_QUIZZES) return;

    const unitId = container.getAttribute("data-unit");
    const questions = window.UNIT_QUIZZES[unitId];
    if (!questions) return;

    const listEl = container.querySelector(".quiz-list");
    const submitBtn = container.querySelector(".quiz-submit-btn");
    const retryBtn = container.querySelector(".quiz-retry-btn");
    const resultBanner = container.querySelector(".quiz-result-banner");

    if (!listEl) return;
    listEl.innerHTML = "";

    questions.forEach((item) => {
      const card = document.createElement("div");
      card.className = "quiz-question";

      const title = document.createElement("div");
      title.className = "quiz-q-title";
      title.textContent = item.q[currentLang] || item.q.th;
      card.appendChild(title);

      if (item.visual) {
        const vis = document.createElement("div");
        vis.innerHTML = renderSymbolMarkup(item.visual, false);
        card.appendChild(vis);
      }

      const optionsWrap = document.createElement("div");
      optionsWrap.className = "quiz-options";

      const opts = item.options[currentLang] || item.options.th;
      const chosen = quizSelectedAnswers[item.id];

      opts.forEach((optText, oIndex) => {
        const label = document.createElement("label");
        label.className = "quiz-option";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = item.id;
        radio.value = String(oIndex);
        radio.checked = chosen === oIndex;
        radio.disabled = quizGraded;

        if (quizGraded) {
          if (oIndex === item.answer) label.classList.add("is-correct");
          else if (chosen === oIndex && chosen !== item.answer) label.classList.add("is-wrong");
        }

        radio.addEventListener("change", () => {
          quizSelectedAnswers[item.id] = oIndex;
        });

        label.appendChild(radio);
        if (item.optionVisuals && item.optionVisuals[oIndex]) {
          const sym = document.createElement("span");
          sym.innerHTML = renderSymbolMarkup(item.optionVisuals[oIndex], true);
          label.appendChild(sym);
        }
        const span = document.createElement("span");
        span.textContent = optText;
        label.appendChild(span);
        optionsWrap.appendChild(label);
      });

      card.appendChild(optionsWrap);

      const explain = document.createElement("div");
      explain.className = "quiz-explanation";
      if (quizGraded) {
        const isCorrect = chosen === item.answer;
        explain.classList.add("show", isCorrect ? "correct" : "wrong");
        const prefix = isCorrect
          ? currentLang === "th" ? "ถูกต้อง! " : "Correct! "
          : currentLang === "th" ? "ยังไม่ถูกต้อง — " : "Not quite — ";
        explain.textContent = prefix + (item.explain[currentLang] || item.explain.th);
      }
      card.appendChild(explain);
      listEl.appendChild(card);
    });

    if (resultBanner) {
      if (quizGraded) {
        let score = 0;
        questions.forEach((q) => {
          if (quizSelectedAnswers[q.id] === q.answer) score++;
        });
        const pass = score >= Math.ceil(questions.length * 0.8);
        resultBanner.className = "quiz-result-banner show " + (pass ? "pass" : "review");
        resultBanner.textContent =
          currentLang === "th"
            ? pass
              ? `ยอดเยี่ยม! ${displayName() || "คุณ"} ได้คะแนน ${score} / ${questions.length} (ผ่านเกณฑ์ 80% — บันทึกคะแนนและส่งให้ครูแล้ว)`
              : `${displayName() || "คุณ"} ได้คะแนน ${score} / ${questions.length} (เกณฑ์ผ่าน ${Math.ceil(questions.length * 0.8)}/${questions.length} บันทึกคะแนนแล้ว) — แนะนำให้ทบทวนคำอธิบายด้านบนแล้วลองทำใหม่อีกครั้ง`
            : pass
            ? `Great job! You scored ${score} / ${questions.length} (Passed ≥ 80% — Saved to profile)`
            : `You scored ${score} / ${questions.length} — Review the explanations above and try again.`;
      } else {
        resultBanner.className = "quiz-result-banner";
        resultBanner.textContent = "";
      }
    }

    if (submitBtn) {
      submitBtn.style.display = quizGraded ? "none" : "inline-flex";
      if (!submitBtn.dataset.bound) {
        submitBtn.dataset.bound = "true";
        submitBtn.addEventListener("click", () => {
          const unanswered = questions.filter((q) => quizSelectedAnswers[q.id] === undefined);
          if (unanswered.length > 0 && resultBanner) {
            resultBanner.className = "quiz-result-banner show review";
            resultBanner.textContent =
              currentLang === "th"
                ? `กรุณาเลือกคำตอบให้ครบทุกข้อก่อนตรวจคำตอบ (เหลืออีก ${unanswered.length} ข้อ)`
                : `Please answer all questions before checking (${unanswered.length} remaining).`;
            return;
          }

          quizGraded = true;
          let score = 0;
          questions.forEach((q) => {
            if (quizSelectedAnswers[q.id] === q.answer) score++;
          });

          if (window.StudentStore) {
            window.StudentStore.recordUnitQuiz(unitId, score, questions.length);
          }
          // ให้ prepost.js บันทึกผลหลังเรียนรายข้อ (เปรียบเทียบก่อน–หลังเรียน)
          window.dispatchEvent(new CustomEvent("ct:unitquizgraded", { detail: {
            unitId: unitId, score: score, total: questions.length,
            answers: questions.map((q) => quizSelectedAnswers[q.id]),
            correct: questions.map((q) => (quizSelectedAnswers[q.id] === q.answer ? 1 : 0))
          } }));
          renderQuiz();
        });
      }
    }

    if (retryBtn) {
      retryBtn.style.display = quizGraded ? "inline-flex" : "none";
      if (!retryBtn.dataset.bound) {
        retryBtn.dataset.bound = "true";
        retryBtn.addEventListener("click", () => {
          quizSelectedAnswers = {};
          quizGraded = false;
          renderQuiz();
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     Homepage Overall Progress & Student Learning Record Dashboard
     ------------------------------------------------------------------------ */
  function renderHomeProgress() {
    const overallFill = document.getElementById("overall-progress-fill");
    const overallPctEl = document.getElementById("overall-progress-pct");
    if (!overallFill || !window.UNIT_CHECKLISTS || !window.StudentStore) return;

    const st = window.StudentStore.getActiveStudent();
    const sum = window.StudentStore.computeSummary(st);
    const titleEl = document.querySelector('[data-i18n="home.progressTitle"]');
    if (titleEl && isStudentLoggedIn()) {
      titleEl.textContent = currentLang === "th" ? `ความก้าวหน้าการเรียนของ ${st.name}` : `${st.name}'s Learning Progress`;
    }

    ["unit1", "unit2", "unit3"].forEach((uid) => {
      const items = window.UNIT_CHECKLISTS[uid] || [];
      const unitDone = items.filter((item) => st.checklist[item.id] && st.checklist[item.id].passed).length;
      const qData = st.unitQuiz[uid];

      const miniCheck = document.getElementById(`${uid}-mini-check`);
      const miniQuiz = document.getElementById(`${uid}-mini-quiz`);
      if (miniCheck) {
        miniCheck.textContent = `${t("unit.miniChecklist")}: ${unitDone}/${items.length}`;
      }
      if (miniQuiz) {
        miniQuiz.textContent = qData
          ? `${t("unit.miniQuiz")}: ${qData.score}/${qData.total}`
          : `${t("unit.miniQuiz")}: ${t("unit.notTaken")}`;
      }
    });

    overallFill.style.width = `${sum.pct}%`;
    if (overallPctEl) overallPctEl.textContent = `${sum.pct}%`;

    const statCheck = document.getElementById("stat-checklist");
    const statQuiz = document.getElementById("stat-quiz");
    if (statCheck) statCheck.textContent = `${sum.passedChecks}/${sum.totalChecks}`;
    if (statQuiz) statQuiz.textContent = `${sum.passedQuizzes}/${sum.totalQuizzes}`;
  }

  function renderLearningRecordsSection() {
    const host = document.getElementById("learning-records-content");
    if (!host || !window.StudentStore) return;

    const isTh = currentLang === "th";
    const section = document.getElementById("learning-records");
    const teacher = getTeacher();
    if (!isLoggedIn()) {
      if (section) section.style.display = "none";
      host.innerHTML = "";
      return;
    }
    if (section) section.style.display = "";
    const active = window.StudentStore.getActiveStudent();
    const students = teacher
      ? window.StudentStore.listStudents(false)
      : [active];

    host.innerHTML = `
      <div class="section-header">
        <span class="section-eyebrow">${isTh ? "ระบบเก็บข้อมูลการเรียนรายบุคคล" : "Individual Learning Records"}</span>
        <h2>${isTh ? "ตารางสรุปผลการเรียนรู้รายบุคคล" : "Student Progress & Scoreboard"}</h2>
        <p>${
          isTh
            ? "บันทึกคะแนนแบบประเมินความรู้รายบท 14 หัวข้อ (70 ข้อ) และแบบทดสอบท้ายหน่วย 3 หน่วย (20 ข้อ) รวม 90 คะแนน ระบบส่งคะแนนขึ้น Google Sheet ของครูให้อัตโนมัติทุกครั้งที่ทำแบบประเมิน"
            : "Tracks 14 topic assessments (70 Qs) and 3 unit quizzes (20 Qs) = 90 points. Scores are sent to the teacher's Google Sheet automatically after every quiz."
        }</p>
      </div>

      ${teacher ? `<div class="record-actions-bar">
        <button type="button" class="btn btn-primary btn-sm" id="rec-login-btn">${isTh ? "ตั้งค่า / สลับผู้เรียน" : "Settings / Switch Student"}</button>
        <button type="button" class="btn btn-outline btn-sm" id="rec-export-me">${isTh ? "ส่งออกผลผู้เรียนที่ใช้งานอยู่ (CSV)" : "Export Active Student (CSV)"}</button>
        <button type="button" class="btn btn-outline btn-sm" id="rec-export-all">${isTh ? "ส่งออกผลนักเรียนทุกคนในเครื่อง (CSV)" : "Export All Students (CSV)"}</button>
        <button type="button" class="btn btn-outline btn-sm" id="rec-backup-json">${isTh ? "สำรองข้อมูล (JSON)" : "Backup JSON"}</button>
      </div>` : ""}

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>${isTh ? "รหัสนักเรียน" : "Student ID"}</th>
              <th>${isTh ? "ชื่อ-สกุล" : "Full Name"}</th>
              <th>${isTh ? "ห้อง" : "Room"}</th>
              <th>${isTh ? "เช็กลิสต์ผ่าน" : "Checklists"}</th>
              <th>${isTh ? "Quiz ท้ายหน่วย" : "Unit Quizzes"}</th>
              <th>${isTh ? "คะแนนรวม" : "Total"}</th>
              <th>${isTh ? "ความคืบหน้า" : "Progress"}</th>
              <th>${isTh ? "อัปเดตล่าสุด" : "Last Updated"}</th>
            </tr>
          </thead>
          <tbody>
            ${students
              .map((st) => {
                const s = window.StudentStore.computeSummary(st);
                const isAct = st.id === active.id;
                return `
                  <tr style="${isAct ? "background: var(--bg-tint);" : ""}">
                    <td><strong>${st.id}</strong></td>
                    <td>${st.name} ${isAct ? `<span class="bloom-tag">${isTh ? "กำลังใช้งาน" : "Active"}</span>` : ""}</td>
                    <td>${st.room}</td>
                    <td>${s.passedChecks} / ${s.totalChecks}</td>
                    <td>${s.passedQuizzes} / ${s.totalQuizzes}</td>
                    <td><strong>${s.totalScore} / ${s.maxScore}</strong></td>
                    <td>${s.pct}%</td>
                    <td>${window.StudentStore.formatDateTH(st.updatedAt)}</td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    if (!teacher) return;
    host.querySelector("#rec-login-btn").addEventListener("click", openStudentModal);
    host.querySelector("#rec-export-me").addEventListener("click", () => window.StudentStore.exportCSV(false));
    host.querySelector("#rec-export-all").addEventListener("click", () => window.StudentStore.exportCSV(true));
    host.querySelector("#rec-backup-json").addEventListener("click", () => window.StudentStore.exportJSONBackup());
  }

  /* ------------------------------------------------------------------------
     Boot & Events
     ------------------------------------------------------------------------ */
  /* ------------------------------------------------------------------------
     ตัวนับผู้เข้าใช้เว็บ (แสดงที่ส่วนท้ายทุกหน้า)
     - นับ 1 ครั้งต่อการเปิดเบราว์เซอร์ 1 รอบต่อวัน (sessionStorage)
     - ผู้ใช้ที่เข้าสู่ระบบนับเป็นรายคน (อีเมลนักเรียน/ครู)
     ------------------------------------------------------------------------ */
  const VISIT_KEY = "ct_m4_visit_v1";

  function currentVisitUser() {
    const t = getTeacher();
    if (t && t.email) return String(t.email).toLowerCase();
    if (isStudentLoggedIn()) return String(window.StudentStore.getActiveStudent().email || "").toLowerCase();
    return "";
  }

  function renderVisitCounter(stats) {
    const footer = document.querySelector(".site-footer .footer-inner");
    if (!footer || !stats || !stats.ok || typeof stats.total !== "number") return;
    let box = document.getElementById("visit-counter");
    if (!box) {
      box = document.createElement("div");
      box.id = "visit-counter";
      box.className = "visit-counter";
      footer.appendChild(box);
    }
    const n = (v) => Number(v || 0).toLocaleString("th-TH");
    const isTh = currentLang !== "en";
    box.innerHTML = isTh
      ? `<span class="vc-item" title="จำนวนครั้งที่เปิดเว็บวันนี้">👀 วันนี้ <strong>${n(stats.today)}</strong> ครั้ง</span>` +
        `<span class="vc-item" title="จำนวนครั้งที่เปิดเว็บทั้งหมด">📈 ทั้งหมด <strong>${n(stats.total)}</strong> ครั้ง</span>` +
        `<span class="vc-item" title="จำนวนคนที่เข้าสู่ระบบวันนี้ / ทั้งหมด">🧑‍🎓 ผู้เข้าใช้วันนี้ <strong>${n(stats.usersToday)}</strong> คน · ทั้งหมด <strong>${n(stats.users)}</strong> คน</span>`
      : `<span class="vc-item">👀 Today <strong>${n(stats.today)}</strong> visits</span>` +
        `<span class="vc-item">📈 Total <strong>${n(stats.total)}</strong> visits</span>` +
        `<span class="vc-item">🧑‍🎓 Users today <strong>${n(stats.usersToday)}</strong> · all <strong>${n(stats.users)}</strong></span>`;
  }

  async function trackVisit() {
    if (!window.SheetsSync || !window.SheetsSync.recordVisit) return;
    if (!document.querySelector(".site-footer .footer-inner")) return;
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
    const user = currentVisitUser();
    let prev = null;
    try { prev = JSON.parse(sessionStorage.getItem(VISIT_KEY) || "null"); } catch (_) { prev = null; }
    let count = "0";
    if (!prev || prev.date !== today) count = "1";
    else if (user && prev.user !== user) count = "u";
    const stats = await window.SheetsSync.recordVisit(count, user);
    if (stats && stats.ok && typeof stats.total === "number") {
      try { sessionStorage.setItem(VISIT_KEY, JSON.stringify({ date: today, user: user || (prev && prev.date === today ? prev.user : "") })); } catch (_) {}
      renderVisitCounter(stats);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    resolveViewMode();
    initTheme();
    initMobileNav();
    initLanguageSwitcher();
    applyLanguage(currentLang);
    trackVisit();
  });

  window.addEventListener("ct:studentchange", () => {
    renderLeftSidebar();
    renderStudentBar();
    renderChecklist();
    renderInlineChecklistQuiz();
    renderHomeProgress();
    renderLearningRecordsSection();
  });
})();
