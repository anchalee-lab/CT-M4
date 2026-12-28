/* ==========================================================================
   กำกับการเรียน: เปิดกิจกรรมทีละลำดับ — ครูสั่ง 2026-12-28
   - หน่วยที่ 1 และ 3: กิจกรรมถัดไปเปิดเมื่อกิจกรรมก่อนหน้าเสร็จ
       บทเรียน/แบบทดสอบท้ายหน่วย = ผ่านเกณฑ์ 80% · ก่อนเรียน = ส่งแล้ว · กิจกรรม 2.x#n = ส่งงานแล้ว (ไม่ต้องรอครูตรวจ)
   - หน่วยที่ 2: ครูเลือกรายห้องว่าให้ข้ามได้หรือไม่ (สิทธิ์ skip-unit2) ค่าเริ่มต้น = ทำตามลำดับ
       ถ้าให้ข้ามได้ ยังคงกติกาเดิมว่าต้องส่งครั้งที่ 1 ก่อนครั้งที่ 2 ของกิจกรรมเดียวกัน
   - ครูอนุญาตเป็นกรณีได้ทั้งรายคนและรายห้อง (แท็บ "ลำดับการเรียน" → ชีตแท็บ Lesson_Grants)
   - งานที่เคยทำหรือทำค้างไว้ก่อนแล้ว ไม่ถูกล็อก
   - แบบวัดการคิดขั้นสูง แบบประเมิน เกม ห้องทดลอง และขั้นท้าทาย ไม่อยู่ในลำดับ
   - มีผลเฉพาะนักเรียนที่เข้าสู่ระบบ และเมื่อ Code.gs รองรับ lessonPath แล้วเท่านั้น (สคริปต์เก่า = ไม่ล็อก)
   ต้องโหลดก่อน main.js
   ========================================================================== */
(function () {
  "use strict";
  const chk = (key, unit, title, pages) => ({ key, type: "check", unit, title, pages });
  const act = (key, title) => ({ key, type: "act", unit: "unit2", title, pages: ["activity-" + key.replace(/[.#]/g, "-") + ".html"] });
  const steps = (n, name) => [`unit3-step${n}-${name}.html`, 1, 2, 3].map((x) => (typeof x === "number" ? `unit3-step${n}-${x}.html` : x));
  /* หน้าแรกของ pages คือหน้าที่พานักเรียนไปทำ; unit3-1 ถึง unit3-4 เป็นหน้ารุ่นเดิมที่ยังมีแบบประเมินชุดเดียวกัน */
  const SEQ = [
    { key: "pre-unit1", type: "pre", unit: "unit1", title: "แบบทดสอบก่อนเรียน หน่วยที่ 1", pages: ["unit1-0-pretest.html"] },
    chk("u1-c1", "unit1", "1.1 ความหมายและความสำคัญ", ["unit1-1-meaning.html"]),
    chk("u1-c2", "unit1", "1.2 4 องค์ประกอบหลัก", ["unit1-2-four-pillars.html"]),
    chk("u1-c5", "unit1", "1.3 การแยกส่วนและการย่อยปัญหา", ["unit1-3-decomposition.html"]),
    chk("u1-c3", "unit1", "1.4 การคิดเชิงนามธรรม", ["unit1-4-abstraction.html"]),
    chk("u1-c6", "unit1", "1.5 การหารูปแบบ", ["unit1-5-pattern-recognition.html"]),
    chk("u1-c7", "unit1", "1.6 อัลกอริทึม", ["unit1-6-algorithm.html"]),
    chk("u1-c4", "unit1", "1.7 กรณีศึกษา", ["unit1-7-case-study.html"]),
    { key: "quiz-unit1", type: "quiz", unit: "unit1", title: "1.8 แบบทดสอบท้ายหน่วยที่ 1", pages: ["unit1-8-unit-test.html"] },
    { key: "pre-unit2", type: "pre", unit: "unit2", title: "แบบทดสอบก่อนเรียน หน่วยที่ 2", pages: ["unit2-0-pretest.html"] },
    chk("u2-c1", "unit2", "2.1 กระบวนการแก้ปัญหา & IPO", ["unit2-1-problem-solving-ipo.html"]),
    chk("u2-c2", "unit2", "2.2 รหัสลำลอง", ["unit2-2-pseudocode.html"]),
    chk("u2-c3", "unit2", "2.3 ผังงาน", ["unit2-3-flowchart.html"]),
    act("2.1#1", "2.4.1 ส่องสว่างอัตโนมัติ ครั้งที่ 1"),
    act("2.1#2", "2.4.1 ส่องสว่างอัตโนมัติ ครั้งที่ 2"),
    act("2.2#1", "2.4.2 แจ้งเตือนอุณหภูมิห้องเรียน ครั้งที่ 1"),
    act("2.2#2", "2.4.2 แจ้งเตือนอุณหภูมิห้องเรียน ครั้งที่ 2"),
    act("2.3#1", "2.4.3 แจ้งเตือนพื้นที่อันตราย ครั้งที่ 1"),
    act("2.3#2", "2.4.3 แจ้งเตือนพื้นที่อันตราย ครั้งที่ 2"),
    act("2.4#1", "2.4.4 ช่วยจอดรถในพื้นที่จำกัด ครั้งที่ 1"),
    act("2.4#2", "2.4.4 ช่วยจอดรถในพื้นที่จำกัด ครั้งที่ 2"),
    { key: "quiz-unit2", type: "quiz", unit: "unit2", title: "2.5 แบบทดสอบท้ายหน่วยที่ 2", pages: ["unit2-5-unit-test.html"] },
    chk("u3-c1", "unit3", "ขั้นที่ 1 ระบุปัญหา", steps(1, "identify-problem").concat("unit3-1-problem-scope.html")),
    chk("u3-c2", "unit3", "ขั้นที่ 2 รวบรวมข้อมูลและแนวคิด", steps(2, "gather-ideas").concat("unit3-2-integration.html")),
    chk("u3-c3", "unit3", "ขั้นที่ 3–4 ออกแบบ วางแผน และดำเนินการ", steps(3, "design-solution").concat(steps(4, "plan-build"), "unit3-3-planning-execution.html")),
    chk("u3-c4", "unit3", "ขั้นที่ 5–6 ทดสอบ ปรับปรุง และนำเสนอ", steps(5, "test-improve").concat(steps(6, "present"), "unit3-4-testing-report.html")),
    // แบบทดสอบท้ายหน่วยที่ 3 อยู่ในหน้ารวมของหน่วย จึงล็อกเฉพาะส่วนแบบทดสอบ (#quiz)
    { key: "quiz-unit3", type: "quiz", unit: "unit3", title: "แบบทดสอบท้ายหน่วยที่ 3", pages: [], href: "unit3-project-development.html#quiz" }
  ];
  const SKIP2 = "skip-unit2", ALL = "*";
  const BY_KEY = {}, BY_PAGE = {};
  SEQ.forEach((n, i) => {
    n.i = i;
    n.href = n.href || n.pages[0];
    BY_KEY[n.key] = n;
    n.pages.forEach((p) => { BY_PAGE[p] = n; });
  });

  /** คำนวณสถานะจากข้อมูลล้วน (หน้าครูใช้ร่วมกัน): p = { done:Set, tried:Set, open:Set } → { key: { done, open, need } }
      need = กิจกรรมที่ต้องทำให้เสร็จก่อน (เฉพาะเมื่อยังล็อก) */
  function compute(p) {
    const skip2 = p.open.has(SKIP2), out = {};
    SEQ.forEach((n, i) => {
      let prev = SEQ[i - 1] || null;
      if (skip2 && n.unit === "unit2") prev = /#2$/.test(n.key) ? prev : null;
      else if (skip2 && n.key === "u3-c1") prev = BY_KEY["quiz-unit1"];
      const done = p.done.has(n.key);
      const open = done || p.tried.has(n.key) || p.open.has(ALL) || p.open.has(n.key) || !prev || p.done.has(prev.key);
      out[n.key] = { done, open, need: open ? null : prev };
    });
    return out;
  }
  /** กิจกรรมถัดไปที่ควรทำ: ข้ามแบบทดสอบก่อนเรียนถ้าเริ่มเรียนหน่วยนั้นไปแล้ว */
  function nextOf(p) {
    const st = compute(p);
    return SEQ.find((n, i) => !st[n.key].done && st[n.key].open &&
      !(n.type === "pre" && (p.done.has(SEQ[i + 1].key) || p.tried.has(SEQ[i + 1].key)))) || null;
  }

  /* ---------- ข้อมูลของนักเรียนที่เข้าสู่ระบบ ---------- */
  const CACHE_KEY = "ct_m4_path_v1";
  const FRESH = 5 * 60 * 1000;
  function readJSON(key) { try { return JSON.parse(localStorage.getItem(key) || "null") || {}; } catch (_) { return {}; } }
  function student() {
    const S = window.StudentStore;
    if (!S || (window.SheetsSync && window.SheetsSync.getTeacherSession())) return null;
    const st = S.getActiveStudent();
    return st && st.id !== S.GUEST_ID && st.email ? st : null;
  }
  function cacheOf(st) {
    const c = readJSON(CACHE_KEY);
    return st && c.id === st.id ? c : null;
  }
  function progress(st) {
    const c = cacheOf(st) || {};
    const done = new Set((c.done || []).concat(c.acts || [])), tried = new Set(c.tried || []);
    const pre = readJSON("ct_m4_prepost_v1")[st.id] || {};
    const acts = readJSON("ctm4app_u2_progress_v1")["id:" + st.id] || {};
    SEQ.forEach((n) => {
      const rec = n.type === "check" ? (st.checklist || {})[n.key] : n.type === "quiz" ? (st.unitQuiz || {})[n.unit]
        : n.type === "act" ? acts[n.key] : (pre[n.unit] || {}).pre;
      if (!rec) return;
      if (n.type === "pre" || (n.type === "act" ? rec.submitted : rec.passed)) done.add(n.key);
      // กิจกรรมบันทึกตั้งแต่เปิดหน้า (ขั้นที่ 0–1) จึงนับว่าเริ่มทำเมื่อผ่านขั้นแรกแล้ว
      else if (n.type !== "act" || rec.maxStep > 1) tried.add(n.key);
    });
    return { done, tried, open: new Set(c.open || []) };
  }

  let checking = false; // กำลังถามชีต
  let map = null;       // สถานะล่าสุด (null = ไม่ใช้ระบบล็อก)
  function recompute() {
    const st = student(), c = cacheOf(st);
    // ยังไม่เคยได้คำตอบจากชีต: ถือว่าล็อกชั่วคราวเฉพาะระหว่างตรวจ ถ้าตรวจไม่สำเร็จให้เปิดไว้
    map = st && (c ? c.enabled : checking) ? compute(progress(st)) : null;
  }
  const lockedOf = (key) => Boolean(map && map[key] && !map[key].open);

  let actSyncPromise = null;
  function activitySync() {
    if (window.ActivitySync) return Promise.resolve(window.ActivitySync);
    if (!actSyncPromise) actSyncPromise = new Promise((resolve) => {
      const sc = document.createElement("script");
      sc.src = "assets/js/activity-sync.js";
      sc.onload = () => resolve(window.ActivitySync || null);
      sc.onerror = () => resolve(null);
      document.head.appendChild(sc);
    });
    return actSyncPromise;
  }
  const timeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);

  async function refresh() {
    const st = student();
    if (!st || checking || !window.SheetsSync) return;
    checking = true; update();
    const old = cacheOf(st);
    const [d, sub] = await Promise.all([
      timeout(window.SheetsSync.apiGet("lessonPath", { email: st.email }), 12000),
      timeout(activitySync().then((A) => (A ? A.fetchStatus(st.id) : null)), 12000)
    ]);
    checking = false;
    if (d) {
      const c = { id: st.id, t: Date.now(), enabled: d.path === true, done: d.done || [], tried: d.tried || [], open: d.open || [],
        acts: sub ? Object.keys(sub) : (old && old.acts) || [] };
      // สคริปต์ตอบข้อผิดพลาดชั่วคราว: ใช้ข้อมูลเดิมต่อ
      if (!(d.ok === false && old)) try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch (_) {}
    }
    update();
  }

  /* ---------- แสดงผล ---------- */
  const file = () => (location.pathname || "").split("/").pop() || "index.html";
  const isTh = () => localStorage.getItem("ct_m4_lang") !== "en";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function needText(n) {
    if (isTh()) return n.type === "act" ? "ส่งงาน" : n.type === "pre" ? "ทำและส่ง" : "ทำแบบประเมินให้ผ่านเกณฑ์ 80% ใน";
    return n.type === "act" ? "submit" : n.type === "pre" ? "complete" : "score at least 80% in";
  }
  function cardHtml(n) {
    const need = map[n.key].need, th = isTh();
    if (checking && !cacheOf(student())) return `<div class="ct-gate-card"><div class="ct-gate-icon" aria-hidden="true">⏳</div><p>${th ? "กำลังตรวจสอบความก้าวหน้าของนักเรียน..." : "Checking your progress..."}</p></div>`;
    return `<div class="ct-gate-card">
      <div class="ct-gate-icon" aria-hidden="true">🔒</div>
      <h2>${th ? "ยังไม่เปิดให้ทำ" : "Not open yet"}: ${esc(n.title)}</h2>
      <p>${th ? "ต้อง" : "First, "}${needText(need)} <b>${esc(need.title)}</b> ${th ? "ก่อน แล้วกิจกรรมนี้จะเปิดให้เอง" : "and this activity will open."}</p>
      <div class="ct-gate-actions">
        <a href="${esc(need.href)}" class="btn btn-primary">${th ? "ไปทำ" : "Go to "}${th && /^แบบ|^ขั้น/.test(need.title) ? "" : " "}${esc(need.title)}</a>
        <button type="button" class="btn btn-outline" data-path-check ${checking ? "disabled" : ""}>${checking ? (th ? "กำลังตรวจสอบ..." : "Checking...") : th ? "ตรวจสอบอีกครั้ง" : "Check again"}</button>
      </div>
      <p class="ct-path-note">${th ? "ถ้าทำเสร็จแล้วหรือครูอนุญาตแล้ว ให้กด “ตรวจสอบอีกครั้ง”" : "Already finished, or your teacher has given permission? Press “Check again”."}</p></div>`;
  }
  function place(id, html, put) {
    let el = document.getElementById(id);
    if (!html) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement("section");
      el.id = id;
      el.className = "ct-login-gate";
      el.setAttribute("role", "status");
      put(el);
    }
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  const LINKS = ".sidebar-sublink, .unit-pager a, .checklist-card-item a, .act-sess a, a.qn";
  function decorate() {
    document.querySelectorAll(LINKS).forEach((a) => {
      const [f, h] = (a.getAttribute("href") || "").split("#");
      const n = f === "unit3-project-development.html" && h ? BY_KEY["quiz-unit3"] : BY_PAGE[f];
      const on = Boolean(n && lockedOf(n.key));
      if (on === a.classList.contains("ct-locked")) return;
      a.classList.toggle("ct-locked", on);
      if (on) {
        a.dataset.title = a.title;
        a.title = (isTh() ? "ยังล็อก ต้องทำให้เสร็จก่อน: " : "Locked. Finish first: ") + map[n.key].need.title;
      } else a.title = a.dataset.title || "";
    });
  }
  function draw() {
    const page = BY_PAGE[file()], locked = Boolean(page && lockedOf(page.key));
    document.body.classList.toggle("ct-path-locked", locked);
    place("ct-path-gate", locked ? cardHtml(page) : "", (el) => {
      const header = document.querySelector(".site-header");
      if (header) header.insertAdjacentElement("afterend", el); else document.body.prepend(el);
    });
    const quiz = file() === "unit3-project-development.html" && document.getElementById("unit-quiz");
    if (quiz) {
      const lockQuiz = lockedOf("quiz-unit3");
      quiz.hidden = lockQuiz;
      place("ct-path-quiz", lockQuiz ? cardHtml(BY_KEY["quiz-unit3"]) : "", (el) => quiz.insertAdjacentElement("beforebegin", el));
    }
    decorate();
  }
  let last = "";
  function update() {
    recompute();
    if (!document.body) return;
    draw();
    const sig = JSON.stringify(map && SEQ.map((n) => map[n.key].open));
    if (sig !== last) { last = sig; window.dispatchEvent(new CustomEvent("ct:pathchange")); }
  }

  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-path-check]")) refresh(); });
  window.addEventListener("ct:studentchange", update);
  window.addEventListener("ct:prepostchange", update);
  window.addEventListener("ct:langchange", update);
  // กิจกรรม 2.x อยู่ใน iframe บันทึกการส่งงานลง localStorage จึงรับทราบผ่าน event นี้
  window.addEventListener("storage", (e) => { if (!e.key || /^(ctm4app_u2_progress_v1|ct_m4_students_v1|ct_m4_prepost_v1|ct_m4_path_v1)$/.test(e.key)) update(); });
  document.addEventListener("DOMContentLoaded", () => {
    const st = student();
    if (!st) return;
    update();
    const c = cacheOf(st), age = c ? Date.now() - c.t : Infinity, page = BY_PAGE[file()];
    if (age > FRESH || age < 0 || (page && lockedOf(page.key))) refresh();
  });

  window.CTPath = {
    SEQ, SKIP2, ALL, byKey: (k) => BY_KEY[k], compute, nextOf, refresh, decorate,
    isLocked: lockedOf,
    active: () => Boolean(map),
    /** ครูอนุญาตกิจกรรมนี้โดยตรง (หน้ากิจกรรม 2.x#2 ใช้ข้ามเงื่อนไขครั้งที่ 1) */
    granted: (key) => { const st = student(), c = cacheOf(st); return Boolean(c && c.enabled && c.open && (c.open.includes(key) || c.open.includes(ALL))); },
    next: () => { const st = student(); return map && st ? nextOf(progress(st)) : null; }
  };
})();
