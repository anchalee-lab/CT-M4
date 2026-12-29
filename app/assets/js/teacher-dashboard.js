/* ==========================================================================
   การจัดการสำหรับครู (teacher-dashboard.html) — ครูสั่ง 2026-12-18
   รายงานการเข้าร่วมกิจกรรม (ภาพรวม/รายบุคคล), คะแนนรายหน่วย, ภาระงานและการตรวจงาน,
   หน่วยที่ 3 รายกลุ่ม
   แหล่งข้อมูล (อ่านอย่างเดียว ยกเว้นการบันทึกผลตรวจกิจกรรมหน่วยที่ 2):
     - Code.gs        action=teacherReport          (ชีตหลัก data-CT-M4)
     - Activities.gs  action=teacher_activity_report (ชีตคำตอบกิจกรรม) + project_all (โครงงานกลุ่ม)
   ทุกคำขอแนบ Google ID token ของครู (ตรวจกับแท็บ Teachers ฝั่งสคริปต์)
   ========================================================================== */
(function () {
  "use strict";
  const root = document.getElementById("td-app");
  if (!root) return;

  /* ---------- นิยามหัวข้อแต่ละหน่วย (ลำดับตามเมนูของแอป) ---------- */
  const UNITS = {
    unit1: {
      title: "หน่วยที่ 1 แนวคิดเชิงคำนวณ", color: "#2563eb",
      items: [
        ["u1-c1", "1.1 ความหมาย"], ["u1-c2", "1.2 4 องค์ประกอบ"], ["u1-c5", "1.3 แยกส่วน"], ["u1-c3", "1.4 นามธรรม"],
        ["u1-c6", "1.5 รูปแบบ"], ["u1-c7", "1.6 อัลกอริทึม"], ["u1-c4", "1.7 กรณีศึกษา"], ["quiz-unit1", "1.8 ทดสอบท้ายหน่วย"]
      ]
    },
    unit2: {
      title: "หน่วยที่ 2 อัลกอริทึม", color: "#059669",
      items: [["u2-c1", "2.1 IPO"], ["u2-c2", "2.2 รหัสลำลอง"], ["u2-c3", "2.3 ผังงาน"], ["quiz-unit2", "ทดสอบท้ายหน่วย"]]
    },
    unit3: {
      title: "หน่วยที่ 3 พัฒนาโครงงาน", color: "#d97706",
      items: [["u3-c1", "ขั้น 1 ปัญหา/ขอบเขต"], ["u3-c2", "ขั้น 2 บูรณาการ"], ["u3-c3", "ขั้น 4 วางแผน"], ["u3-c4", "ขั้น 6 ทดสอบ/รายงาน"], ["quiz-unit3", "ทดสอบท้ายหน่วย"]]
    }
  };
  const ACTS = [
    ["2.1#1", "2.4.1 ส่องสว่าง ครั้งที่ 1"], ["2.1#2", "2.4.1 ส่องสว่าง ครั้งที่ 2"],
    ["2.2#1", "2.4.2 อุณหภูมิ ครั้งที่ 1"], ["2.2#2", "2.4.2 อุณหภูมิ ครั้งที่ 2"],
    ["2.3#1", "2.4.3 พื้นที่อันตราย ครั้งที่ 1"], ["2.3#2", "2.4.3 พื้นที่อันตราย ครั้งที่ 2"],
    ["2.4#1", "2.4.4 จอดรถ ครั้งที่ 1"], ["2.4#2", "2.4.4 จอดรถ ครั้งที่ 2"]
  ];
  const ACT_PAGE = { "2.1#1": "activity-2-1-1.html", "2.1#2": "activity-2-1-2.html", "2.2#1": "activity-2-2-1.html", "2.2#2": "activity-2-2-2.html",
    "2.3#1": "activity-2-3-1.html", "2.3#2": "activity-2-3-2.html", "2.4#1": "activity-2-4-1.html", "2.4#2": "activity-2-4-2.html" };
  const P_ITEMS = [["proposal", "① โครงร่าง"], ["build", "② ชิ้นงาน+แผน"], ["clip", "③ คลิปสาธิต"], ["report", "④ รายงาน 5 บท"], ["expo", "⑤ นำเสนอ"]];
  const P_STATUS = { "": ["ยังไม่ส่ง", "none"], draft: ["ร่าง", "draft"], submitted: ["รอตรวจ", "wait"], approved: ["ผ่าน", "ok"], revise: ["ให้แก้ไข", "fix"] };
  const GRADE_MAX = 10;
  const REVISE_MAX = 2;
  /* หมวดของแผงควบคุม เรียงและใช้สี/ไอคอนตามเมนูของนักเรียน (ครูสั่ง 2026-12-28)
     เพิ่ม/ย้ายแท็บที่นี่ แล้วปรับ teacherGroups ใน main.js ให้ตรงกัน · รหัสแท็บ (#...) ใช้เป็นลิงก์ อย่าเปลี่ยน */
  const TAB_GROUPS = [
    { icon: "🏫", title: "ชั้นเรียน", sub: "ภาพรวม · เช็คชื่อ", color: "#1e3a8a",
      tabs: [["overview", "📈 ภาพรวม"], ["students", "👤 รายบุคคล"], ["attendance", "✅ เช็คชื่อ"], ["attendance-report", "📊 รายงานการเข้าเรียน"], ["path", "🔓 ลำดับการเรียน"]] },
    { icon: "🧠", title: "หน่วยที่ 1", sub: "แนวคิดเชิงคำนวณ", color: UNITS.unit1.color,
      tabs: [["unit1", "📖 บทเรียน 1.1–1.8"], ["unit1-test", "📝 ก่อนเรียน–หลังเรียน"], ["hot", "🧩 การคิดขั้นสูง"]] },
    { icon: "🤖", title: "หน่วยที่ 2", sub: "อัลกอริทึม & สมองกลฝังตัว", color: UNITS.unit2.color,
      tabs: [["unit2", "📖 บทเรียน 2.1–2.3"], ["unit2-act", "🔧 กิจกรรม 2.4 สมองกลฝังตัว"], ["unit2-test", "📝 ก่อนเรียน–หลังเรียน"]] },
    { icon: "🚀", title: "หน่วยที่ 3", sub: "พัฒนาโครงงาน", color: UNITS.unit3.color,
      tabs: [["unit3", "👥 โครงงานกลุ่ม"], ["unit3-step", "📖 แบบประเมินรายขั้น"], ["hot3", "🧩 การคิดขั้นสูง"]] },
    { icon: "🎮", title: "เกมการเรียนรู้", sub: "Crossword · นักสืบ", color: "#db2777",
      tabs: [["games", "🎮 คะแนนเกม"]] },
    { icon: "📥", title: "ตรวจงาน", sub: "งานรอตรวจ · กลางภาค", color: "#7c3aed",
      tabs: [["queue", "📥 งานรอตรวจ"], ["midterm", "📝 คะแนนกลางภาค"]] }
  ];
  const TABS = [].concat(...TAB_GROUPS.map((g) => g.tabs));
  /* เกมการเรียนรู้: key = ชื่อเกมในแท็บ Game_Logs, ด่านจับคู่ด้วยคำขึ้นต้น เช่น "ตอนที่ 1" (เกมใหม่เพิ่มที่นี่) */
  const GAMES = [
    { key: "Crossword", id: "crossword", title: "🧩 เกม Crossword", color: "#c2410c",
      levels: [["ตอนที่ 1", "แนวคิดเชิงคำนวณ"], ["ตอนที่ 2", "ไมโครคอนโทรลเลอร์และเซนเซอร์"], ["ตอนที่ 3", "โครงงานเทคโนโลยี"]],
      note: "เล่นเป็นคู่หรือทีม ใช้คะแนนรวมของทีม คะแนนที่นักเรียนเติมเองดูได้ในรายบุคคล (คำว่า “เอง”)" },
    { key: "นักสืบแยกปัญหา", id: "detective", title: "🕵️ เกมนักสืบแยกปัญหา", color: "#0f766e",
      levels: [["คดีที่ 1", "ของหายล้นโต๊ะ"], ["คดีที่ 2", "คิวห้องสมุดไม่ขยับ"], ["คดีที่ 3", "ค่าไฟพุ่งไม่ทราบสาเหตุ"],
        ["คดีที่ 4", "พื้นลื่นปริศนา"], ["คดีที่ 5", "ชิ้นส่วนที่หายไปจากกล่อง"], ["คดีที่ 6", "ตารางกีฬาสีชนกัน"]], note: "" },
    { key: "ถอดรหัสรูปแบบ", id: "pattern", title: "🔐 เกมถอดรหัสรูปแบบ", color: "#6d28d9",
      levels: [["ห้องที่ 1", "ห้องศิลปะ"], ["ห้องที่ 2", "ห้องคณิตศาสตร์"], ["ห้องที่ 3", "ห้องกิจการนักเรียน"], ["ห้องที่ 4", "ห้องระบบสมองกล"], ["ห้องที่ 5", "ห้องนิรภัย"]],
      note: "โจทย์สุ่มใหม่ทุกรอบ" },
    { key: "ผังงานต่อให้ครบ", id: "flowchart", title: "🧭 เกมผังงานต่อให้ครบ", color: "#0369a1",
      levels: [["ด่านที่ 1", "ทำทีละขั้น"], ["ด่านที่ 2", "สองทางเลือก"], ["ด่านที่ 3", "ระบบที่ทำงานตลอดเวลา"], ["ด่านที่ 4", "หลายทางเลือก"], ["ด่านที่ 5", "วนซ้ำแบบนับรอบ"]],
      note: "ด่านละ 2 ผัง ช่องว่างเปลี่ยนทุกรอบ" },
    { key: "หาบั๊กให้เจอ", id: "debug", title: "🐞 เกมหาบั๊กให้เจอ", color: "#b91c1c",
      levels: [["ด่านที่ 1", "ไฟกะพริบ"], ["ด่านที่ 2", "ไฟส่องสว่างอัตโนมัติ"], ["ด่านที่ 3", "แจ้งเตือนอุณหภูมิ"], ["ด่านที่ 4", "เตือนพื้นที่อันตราย"], ["ด่านที่ 5", "ช่วยจอดรถ"]],
      note: "รอบละ 5 งานซ่อม (โค้ด 3 วงจร 2) สุ่มใหม่ทุกรอบ" },
    { key: "พา Kamome กลับรัง", id: "kamome", title: "🐦 เกมพา Kamome กลับรัง", color: "#0e7490",
      levels: [["ด่านที่ 1", "ชายหาด"], ["ด่านที่ 2", "ท่าเรือ"], ["ด่านที่ 3", "หมอกทะเล"], ["ด่านที่ 4", "เมืองใหญ่"], ["ด่านที่ 5", "ฝ่าพายุ"]],
      note: "ไม่มีโบนัสเวลา คะแนนมาจากการถึงรังและการใช้คำสั่งน้อย" },
    { key: "นักประดิษฐ์จับคู่", id: "inventor", title: "🛠️ เกมนักประดิษฐ์จับคู่", color: "#b45309",
      levels: [["ย่านที่ 1", "โรงเรียน"], ["ย่านที่ 2", "บ้านและครอบครัว"], ["ย่านที่ 3", "สวนและแปลงเกษตร"], ["ย่านที่ 4", "ถนนและที่สาธารณะ"]],
      note: "สุ่มปัญหา 3 จาก 5 เรื่องทุกรอบ" }
  ];
  const ALL_ITEM_IDS = [].concat(UNITS.unit1.items, UNITS.unit2.items, UNITS.unit3.items).map((x) => x[0]);

  const state = {
    tab: "overview", room: "", q: "", loading: true, error: "", warn: [],
    R: null, A: null, P: null, students: [], open: null, grade: null, sort: "no", hotg: null, hotBusy: ""
  };
  try { state.room = sessionStorage.getItem("td_room") || ""; } catch (_) {}

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const normRoom = (r) => String(r || "").replace(/[^0-9/]/g, "");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const DAY = 864e5;
  function fmtDate(iso, withTime) {
    if (!iso) return "–";
    const d = new Date(iso);
    if (isNaN(d)) return esc(iso);
    return d.toLocaleDateString("th-TH", { day: "numeric", month: "short" }) + (withTime ? " " + d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) : "");
  }
  function daysAgo(iso) {
    if (!iso) return Infinity;
    const d = new Date(iso.length === 10 ? iso + "T12:00:00+07:00" : iso);
    return isNaN(d) ? Infinity : Math.floor((Date.now() - d.getTime()) / DAY);
  }
  const isGoodUrl = (u) => /^https:\/\//.test(String(u || ""));

  /* ---------- โหลดข้อมูล ---------- */
  function actUrl() { return window.ActivitySync && window.ActivitySync.url ? window.ActivitySync.url() : ""; }
  async function actGet(params) {
    const u = actUrl();
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(u)) return { ok: false, error: "not_configured" };
    try {
      const r = await fetch(u + "?" + new URLSearchParams(params).toString());
      return await r.json();
    } catch (e) { return { ok: false, error: "network_error" }; }
  }
  async function actPost(body) {
    try {
      const r = await fetch(actUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
      return await r.json();
    } catch (e) { return { ok: false, error: "network_error" }; }
  }

  async function load() {
    state.loading = true; state.error = ""; state.warn = []; render();
    const t = window.SheetsSync && window.SheetsSync.getTeacherSession();
    if (!t || (t.role !== "teacher" && t.role !== "admin")) {
      state.loading = false; state.error = "login"; render(); return;
    }
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) { state.loading = false; state.error = "reauth"; render(); return; }
    const [R, A, P] = await Promise.all([
      window.SheetsSync.apiGet("teacherReport", { idToken: tok }),
      actGet({ action: "teacher_activity_report", idToken: tok }),
      actGet({ action: "project_all", idToken: tok })
    ]);
    if (R && R.ok === false && R.error === "teacher_only") { state.loading = false; state.error = "reauth"; render(); return; }
    if (!R || !R.ok || !Array.isArray(R.students)) {
      state.loading = false;
      state.error = R && R.service ? "old_code" : "ดึงข้อมูลจากชีตหลักไม่สำเร็จ" + (R && R.error ? " (" + esc(R.error) + ")" : " กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่");
      render(); return;
    }
    state.R = R;
    if (A && A.ok && A.activities) state.A = A;
    else { state.A = { activities: {}, grades: {} }; state.warn.push(A && A.ok ? "สคริปต์ชีตคำตอบกิจกรรม (Activities.gs) ยังเป็นรุ่นเก่า จึงยังไม่แสดงการส่งกิจกรรมหน่วยที่ 2 — วางโค้ดใหม่แล้ว Deploy เป็น New version" : "ดึงข้อมูลกิจกรรมหน่วยที่ 2 ไม่สำเร็จ" + (A && A.error ? " (" + esc(A.error) + ")" : "")); }
    if (P && P.ok && Array.isArray(P.groups)) state.P = P.groups.filter(Boolean);
    else { state.P = []; state.warn.push("ดึงข้อมูลโครงงานกลุ่มหน่วยที่ 3 ไม่สำเร็จ" + (P && P.error ? " (" + esc(P.error) + ")" : "")); }
    build();
    state.loading = false;
    render();
  }

  /* รวมข้อมูลทุกแหล่งเป็น 1 แถวต่อนักเรียน */
  function build() {
    const groupOf = {};
    (state.P || []).forEach((g) => (g.members || []).forEach((m) => { groupOf[m.id] = g; }));
    const acts = (state.A && state.A.activities) || {};
    const grades = (state.A && state.A.grades) || {};
    const byRoomNo = {};
    state.students = state.R.students.filter((s) => s.active).map((s) => {
      const st = Object.assign({}, s);
      st.roomKey = normRoom(s.room);
      byRoomNo[st.roomKey + "-" + String(s.no)] = st;
      st.acts = {};
      st.group = groupOf[s.id] || null;
      const done = (ids) => ids.filter((id) => st.items[id] && st.items[id].p).length;
      st.u1 = done(UNITS.unit1.items.map((x) => x[0]));
      st.u2 = done(UNITS.unit2.items.map((x) => x[0]));
      st.u3 = done(UNITS.unit3.items.map((x) => x[0]));
      st.score = ALL_ITEM_IDS.reduce((a, id) => a + (st.items[id] ? st.items[id].s : 0), 0);
      st.lastAny = [st.lastSeen, st.lastAttempt, st.updated, st.sim && st.sim.last].concat(gameRounds(st).map((x) => x.last)).filter(Boolean).sort().pop() || "";
      return st;
    });
    const byId = {};
    state.students.forEach((s) => { byId[s.id] = s; });
    Object.keys(acts).forEach((act) => {
      Object.keys(acts[act]).forEach((k) => {
        const rec = acts[act][k];
        const st = byId[rec.id] || byRoomNo[normRoom(rec.room) + "-" + String(rec.no)];
        if (!st) return;
        const g = grades[act + "|" + (rec.id || k)];
        const rv = ((state.A && state.A.revise) || {})[act + "|" + (rec.id || k)] || null;
        st.acts[act] = Object.assign({ key: rec.id || k, grade: g || null, revise: rv }, rec);
        if (rec.at && rec.at > st.lastAny) st.lastAny = rec.at;
      });
    });
    state.students.forEach((s) => {
      s.actN = Object.keys(s.acts).length;
      s.milestones = s.u1 + s.u2 + s.u3;
      s.status = !s.lastAny && !s.visits ? "never" : daysAgo(s.lastAny) > 7 ? "idle" : "ok";
    });
    const totalMs = UNITS.unit1.items.length + UNITS.unit2.items.length + UNITS.unit3.items.length;
    state.totalMs = totalMs;
    state.students.forEach((s) => { s.prog = pct(s.milestones + s.actN, totalMs + ACTS.length); });
    state.rooms = (state.R.rooms || []).map(normRoom).filter((r, i, a) => r && a.indexOf(r) === i);
    if (state.room && !state.rooms.includes(state.room)) state.room = "";
  }

  function visible() {
    const q = state.q.trim().toLowerCase();
    let list = state.students.filter((s) => (!state.room || s.roomKey === state.room) &&
      (!q || (s.name + " " + s.id + " " + s.no + " " + s.email).toLowerCase().includes(q)));
    const k = state.sort;
    const cmpRoomNo = (a, b) => a.roomKey.localeCompare(b.roomKey, undefined, { numeric: true }) || (Number(a.no) || 0) - (Number(b.no) || 0);
    list.sort(k === "prog" ? (a, b) => b.prog - a.prog || cmpRoomNo(a, b) : k === "last" ? (a, b) => (a.lastAny || "").localeCompare(b.lastAny || "") || cmpRoomNo(a, b) : cmpRoomNo);
    return list;
  }
  function groupsVisible() {
    return (state.P || []).filter((g) => !state.room || normRoom(g.room) === state.room)
      .sort((a, b) => normRoom(a.room).localeCompare(normRoom(b.room), undefined, { numeric: true }) || String(a.code).localeCompare(String(b.code)));
  }

  /* ---------- ส่วนประกอบหน้าจอ ---------- */
  const STATUS_CHIP = {
    never: '<span class="td-chip td-chip-bad">⛔ ยังไม่เคยเข้า</span>',
    idle: '<span class="td-chip td-chip-warn">⏸ ไม่เคลื่อนไหว &gt;7 วัน</span>',
    ok: '<span class="td-chip td-chip-ok">✓ ปกติ</span>'
  };
  function bar(p, color) {
    return `<span class="td-bar" title="${p}%"><span class="td-bar-fill" style="width:${Math.max(0, Math.min(100, p))}%;${color ? "background:" + color : ""}"></span></span>`;
  }
  function tile(label, value, sub, tone) {
    return `<div class="td-tile ${tone ? "td-tile-" + tone : ""}"><div class="td-tile-label">${label}</div><div class="td-tile-value">${value}</div>${sub ? `<div class="td-tile-sub">${sub}</div>` : ""}</div>`;
  }
  function cell(rec, tries) {
    if (!rec) return `<td class="td-c td-c-none" title="ยังไม่ทำ">–</td>`;
    const cls = rec.p ? "td-c-ok" : "td-c-try";
    return `<td class="td-c ${cls}" title="${rec.p ? "ผ่าน" : "ยังไม่ผ่าน"} · ${rec.s}/${rec.t}${tries ? " · ทำ " + tries + " ครั้ง" : ""}">${rec.s}/${rec.t}${rec.p ? "" : " ✗"}</td>`;
  }
  function triesOf(st, id) {
    if (!st.tries) return 0;
    if (id === "quiz-unit1") return st.tries["unit1"] || st.tries["quiz-unit1"] || 0;
    if (id === "quiz-unit2") return st.tries["unit2"] || st.tries["quiz-unit2"] || 0;
    if (id === "quiz-unit3") return st.tries["unit3"] || st.tries["quiz-unit3"] || 0;
    return st.tries[id] || 0;
  }
  function actCell(st, act) {
    const a = st.acts[act];
    if (!a) return `<td class="td-c td-c-none" title="ยังไม่ส่ง">–</td>`;
    const g = a.grade;
    if (g && g.score !== "" && g.score != null) return `<td class="td-c td-c-ok"><button type="button" class="td-cellbtn" data-grade="${esc(act)}|${esc(st.id)}" title="ตรวจแล้ว ${g.score}/${g.max || GRADE_MAX} · ${esc(g.by)}">${g.score}/${g.max || GRADE_MAX}</button></td>`;
    return `<td class="td-c td-c-wait"><button type="button" class="td-cellbtn" data-grade="${esc(act)}|${esc(st.id)}" title="ส่งแล้ว ${fmtDate(a.at, true)} (${a.n} ครั้ง) · รอตรวจ">ส่งแล้ว</button></td>`;
  }
  function pChip(status) {
    const s = P_STATUS[status || ""] || P_STATUS[""];
    return `<span class="td-pchip td-p-${s[1]}">${s[0]}</span>`;
  }

  /* ---------- แท็บ: ภาพรวม ---------- */
  function viewOverview() {
    const list = visible();
    const n = list.length;
    const entered = list.filter((s) => s.status !== "never").length;
    const active7 = list.filter((s) => daysAgo(s.lastAny) <= 7).length;
    const avgProg = n ? Math.round(list.reduce((a, s) => a + s.prog, 0) / n) : 0;
    const subs = list.reduce((a, s) => a + s.actN, 0);
    const q = queueCounts();
    const roomsRows = (state.room ? [state.room] : state.rooms).map((rm) => {
      const L = state.students.filter((s) => s.roomKey === rm);
      const c = L.length || 1;
      const ent = L.filter((s) => s.status !== "never").length;
      const a7 = L.filter((s) => daysAgo(s.lastAny) <= 7).length;
      const u1 = Math.round(L.reduce((a, s) => a + s.u1, 0) / c / UNITS.unit1.items.length * 100);
      const u2 = Math.round(L.reduce((a, s) => a + s.u2, 0) / c / UNITS.unit2.items.length * 100);
      const ac = Math.round(L.reduce((a, s) => a + s.actN, 0) / c / ACTS.length * 100);
      const u3 = Math.round(L.reduce((a, s) => a + s.u3, 0) / c / UNITS.unit3.items.length * 100);
      const G = (state.P || []).filter((g) => normRoom(g.room) === rm);
      const ung = L.filter((s) => !s.group).length;
      const prog = Math.round(L.reduce((a, s) => a + s.prog, 0) / c);
      return `<tr><th scope="row"><button type="button" class="td-link" data-room="${esc(rm)}">ม.${esc(rm)}</button></th><td>${L.length}</td>
        <td>${ent} <small class="td-mut">(${pct(ent, L.length)}%)</small></td><td>${a7}</td>
        <td>${bar(u1, UNITS.unit1.color)} ${u1}%</td><td>${bar(u2, UNITS.unit2.color)} ${u2}%</td><td>${bar(ac, UNITS.unit2.color)} ${ac}%</td>
        <td>${bar(u3, UNITS.unit3.color)} ${u3}%</td><td>${G.length} กลุ่ม${ung ? ` <small class="td-mut">· ไม่มีกลุ่ม ${ung}</small>` : ""}</td>
        <td><b>${prog}%</b></td></tr>`;
    }).join("");
    const follow = list.filter((s) => s.status !== "ok").slice(0, 60);
    return `
      <div class="td-tiles">
        ${tile("นักเรียน" + (state.room ? " ม." + esc(state.room) : "ทั้งหมด"), n, state.room ? "" : state.rooms.length + " ห้อง")}
        ${tile("เข้าใช้แอปแล้ว", entered, pct(entered, n) + "% ของนักเรียน")}
        ${tile("เคลื่อนไหวใน 7 วัน", active7, pct(active7, n) + "%")}
        ${tile("ความคืบหน้าเฉลี่ย", avgProg + "%", "หัวข้อที่ผ่าน + กิจกรรมที่ส่ง")}
        ${tile("ส่งกิจกรรมหน่วยที่ 2", subs, "จาก " + n * ACTS.length + " ชิ้น (" + pct(subs, n * ACTS.length) + "%)")}
        ${tile("งานรอตรวจ", q.total, `<button type="button" class="td-link" data-tab="queue">ดูรายการ →</button>`, q.total ? "warn" : "")}
      </div>
      <section class="td-card">
        <h2>การเข้าร่วมกิจกรรมรายห้อง</h2>
        <p class="td-mut">ร้อยละ = สัดส่วนหัวข้อที่ผ่านเกณฑ์ (หรือกิจกรรมที่ส่ง) เฉลี่ยของนักเรียนในห้อง · กดชื่อห้องเพื่อดูเฉพาะห้องนั้น</p>
        <div class="td-scroll"><table class="td-table td-nowrap">
          <thead><tr><th>ห้อง</th><th>นักเรียน</th><th>เข้าใช้แล้ว</th><th>เคลื่อนไหว 7 วัน</th><th>หน่วยที่ 1</th><th>หน่วยที่ 2 บทเรียน</th><th>กิจกรรม 2.x</th><th>หน่วยที่ 3</th><th>กลุ่มโครงงาน</th><th>รวม</th></tr></thead>
          <tbody>${roomsRows || `<tr><td colspan="10" class="td-mut">ยังไม่มีรายชื่อนักเรียนในแท็บ Students_Roster</td></tr>`}</tbody>
        </table></div>
      </section>
      <section class="td-card">
        <h2>จำนวนครั้งที่นักเรียนทำแบบประเมินในแอป (21 วันล่าสุด · ทุกห้อง)</h2>
        ${dailyChart(state.R.logDaily || {}, 21, "ครั้ง")}
      </section>
      <section class="td-card">
        <h2>นักเรียนที่ควรติดตาม <small class="td-mut">(${follow.length} คน)</small></h2>
        ${follow.length ? `<div class="td-scroll"><table class="td-table"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ</th><th>สถานะ</th><th>เคลื่อนไหวล่าสุด</th><th>ความคืบหน้า</th></tr></thead><tbody>
          ${follow.map((s) => `<tr class="td-row" data-open="${esc(s.id)}"><td>${esc(s.room)}</td><td>${esc(s.no)}</td><td>${esc(s.name)}</td><td>${STATUS_CHIP[s.status]}</td><td>${fmtDate(s.lastAny)}</td><td>${bar(s.prog)} ${s.prog}%</td></tr>`).join("")}
        </tbody></table></div>` : `<p class="td-mut">ทุกคนเข้าใช้และเคลื่อนไหวภายใน 7 วัน 🎉</p>`}
      </section>`;
  }

  function dailyChart(map, days, unit) {
    const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const arr = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(new Date(today + "T12:00:00Z").getTime() - i * DAY).toISOString().slice(0, 10);
      arr.push([d, Number(map[d] || 0)]);
    }
    const max = Math.max(1, ...arr.map((x) => x[1]));
    const total = arr.reduce((a, x) => a + x[1], 0);
    if (!total) return `<p class="td-mut">ยังไม่มีข้อมูลในช่วงนี้</p>`;
    return `<div class="td-chart" role="img" aria-label="กราฟแท่งรายวัน">
      <div class="td-chart-max">${max}</div>
      <div class="td-chart-bars">${arr.map(([d, v]) => {
        const dt = new Date(d + "T12:00:00Z");
        return `<div class="td-chart-col" tabindex="0"><span class="td-chart-tip">${dt.toLocaleDateString("th-TH", { weekday: "short", day: "numeric", month: "short" })}: <b>${v}</b> ${unit}</span>
          <span class="td-chart-bar" style="height:${v ? Math.max(3, (v / max) * 100) : 0}%"></span>
          <span class="td-chart-x">${dt.getUTCDate()}</span></div>`;
      }).join("")}</div></div>
      <details class="td-details"><summary>ดูเป็นตาราง</summary><table class="td-table td-small"><tbody>${arr.filter((x) => x[1]).map(([d, v]) => `<tr><td>${d}</td><td>${v} ${unit}</td></tr>`).join("")}</tbody></table></details>`;
  }

  /* ---------- แท็บ: รายบุคคล ---------- */
  function viewStudents() {
    const list = visible();
    const rows = list.map((s) => `<tr class="td-row" data-open="${esc(s.id)}">
        <td>${esc(s.room)}</td><td>${esc(s.no)}</td><td class="td-name">${esc(s.name)}</td>
        <td>${fmtDate(s.lastAny)}</td><td>${s.visits || 0}</td>
        <td>${s.u1}/${UNITS.unit1.items.length}</td><td>${s.u2}/${UNITS.unit2.items.length}</td><td>${s.actN}/${ACTS.length}</td><td>${s.u3}/${UNITS.unit3.items.length}</td>
        <td>${s.group ? esc(s.group.groupName || s.group.code) : '<span class="td-mut">–</span>'}</td>
        <td>${s.score}</td><td>${bar(s.prog)} ${s.prog}%</td><td>${STATUS_CHIP[s.status]}</td></tr>`).join("");
    return `<section class="td-card">
      <div class="td-toolbar">
        <h2>รายงานรายบุคคล <small class="td-mut">(${list.length} คน)</small></h2>
        <label>เรียงตาม <select data-sort>
          <option value="no" ${state.sort === "no" ? "selected" : ""}>ห้อง/เลขที่</option>
          <option value="prog" ${state.sort === "prog" ? "selected" : ""}>ความคืบหน้ามาก→น้อย</option>
          <option value="last" ${state.sort === "last" ? "selected" : ""}>เคลื่อนไหวล่าสุด (นานสุดก่อน)</option></select></label>
        <button type="button" class="btn btn-outline btn-sm" data-csv="students">⬇️ CSV</button>
      </div>
      <p class="td-mut">กดที่แถวเพื่อดูรายละเอียดของนักเรียนแต่ละคน (คะแนนรายหัวข้อ จำนวนครั้งที่ทำ งานที่ส่ง และกลุ่มโครงงาน)</p>
      <div class="td-scroll"><table class="td-table">
        <thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ-สกุล</th><th>เคลื่อนไหวล่าสุด</th><th>เข้าแอป (ครั้ง)</th><th>หน่วย 1</th><th>หน่วย 2</th><th>กิจกรรม 2.x</th><th>หน่วย 3</th><th>กลุ่ม</th><th>คะแนน</th><th>ความคืบหน้า</th><th>สถานะ</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="13" class="td-mut">ไม่พบนักเรียน</td></tr>`}</tbody>
      </table></div></section>`;
  }

  function viewStudentDetail(s) {
    const unitBlock = (uid) => {
      const U = UNITS[uid];
      return `<h4 style="color:${U.color}">${U.title}</h4><table class="td-table td-small"><tbody>
        ${U.items.map(([id, label]) => { const r = s.items[id]; const tr = triesOf(s, id);
          return `<tr><td>${label}</td><td>${r ? `${r.s}/${r.t} ${r.p ? '<span class="td-chip td-chip-ok">ผ่าน</span>' : '<span class="td-chip td-chip-warn">ยังไม่ผ่าน</span>'}` : '<span class="td-mut">ยังไม่ทำ</span>'}</td><td class="td-mut">${tr ? "ทำ " + tr + " ครั้ง" : ""}</td></tr>`; }).join("")}
      </tbody></table>`;
    };
    const actRows = ACTS.map(([act, label]) => {
      const a = s.acts[act];
      if (!a) return `<tr><td>${act}</td><td>${label}</td><td class="td-mut" colspan="3">ยังไม่ส่ง</td></tr>`;
      const g = a.grade;
      return `<tr><td>${act}</td><td>${label}</td><td>${fmtDate(a.at, true)}${a.n > 1 ? ` <small class="td-mut">(ส่ง ${a.n} ครั้ง)</small>` : ""}</td>
        <td>${a.gameTotal ? "เกม " + esc(a.gameTotal) : ""}${isGoodUrl(a.video) ? ` · <a href="${esc(a.video)}" target="_blank" rel="noopener">คลิป</a>` : ""}${isGoodUrl(a.photo) ? ` · <a href="${esc(a.photo)}" target="_blank" rel="noopener">รูปวงจร</a>` : ""}</td>
        <td>${g && g.score !== "" ? `<b>${g.score}/${g.max || GRADE_MAX}</b>` : ""} <button type="button" class="btn btn-outline btn-sm" data-grade="${esc(act)}|${esc(s.id)}">${g && g.score !== "" ? "แก้ผลตรวจ" : "ตรวจ"}</button></td></tr>`;
    }).join("");
    const g = s.group;
    return `<div class="td-modal-back" data-close="1"></div>
      <div class="td-modal" role="dialog" aria-modal="true" aria-label="รายละเอียดนักเรียน">
        <button type="button" class="td-x" data-close="1" aria-label="ปิด">✕</button>
        <h3>${esc(s.name)}</h3>
        <p class="td-mut">ห้อง ${esc(s.room)} · เลขที่ ${esc(s.no)} · รหัส ${esc(s.id)} · ${esc(s.email)}</p>
        <div class="td-tiles td-tiles-sm">
          ${tile("ความคืบหน้า", s.prog + "%")}${tile("คะแนนสะสม", s.score)}
          ${tile("เข้าแอป", (s.visits || 0) + " ครั้ง", s.firstSeen ? "ครั้งแรก " + fmtDate(s.firstSeen) : "")}
          ${tile("ทำแบบประเมิน", (s.attempts || 0) + " ครั้ง", (s.activeDays || 0) + " วันที่เข้าเรียน")}
          ${[["midterm", "กลางภาค ครั้งที่ 1"], ["midterm2", "กลางภาค ครั้งที่ 2"]].filter(([k]) => s[k]).map(([k, label]) => { const x = window.TDMidterm.scoreOf(s, k), f = window.TDMidterm.fmt; return tile(label, f(x.total) + "/20", `ข้อสอบ ${f(x.exam)}/16 · เพิ่ม ${f(x.extra)}/4`); }).join("")}
          ${tile("ห้องทดลองจำลอง", (s.sim ? s.sim.n : 0) + " ครั้ง", s.sim && s.sim.n ? "ผ่าน " + s.sim.pass + " ครั้ง" : "")}
        </div>
        <div class="td-grid2">
          <div>${unitBlock("unit1")}${unitBlock("unit2")}${unitBlock("unit3")}</div>
          <div>
            <h4 style="color:${UNITS.unit2.color}">กิจกรรมระบบสมองกลฝังตัว (หน่วยที่ 2)</h4>
            <table class="td-table td-small"><tbody>${actRows}</tbody></table>
            <h4 style="color:${UNITS.unit3.color}">โครงงานกลุ่ม (หน่วยที่ 3)</h4>
            ${g ? `<p><b>${esc(g.groupName || "-")}</b> · รหัส ${esc(g.code)}<br>${esc(g.projectTitle || "ยังไม่ตั้งชื่อโครงงาน")}</p>
              <p class="td-mut">สมาชิก: ${(g.members || []).map((m) => esc(m.no + " " + m.name) + (m.role ? " (" + esc(m.role) + ")" : "")).join(", ")}</p>
              <div class="td-pchips">${P_ITEMS.map(([k, l]) => `<span>${l} ${pChip(g.items && g.items[k] && g.items[k].status)}</span>`).join("")}</div>
              <p><a class="btn btn-outline btn-sm" href="project-team.html#${esc(g.code)}">เปิดงานกลุ่ม →</a></p>` : `<p class="td-mut">ยังไม่มีกลุ่ม</p>`}
            <h4 style="color:#c2410c">เกมการเรียนรู้ (รอบที่ดีที่สุดของแต่ละด่าน)</h4>
            ${gameRounds(s).length ? `<table class="td-table td-small"><tbody>${gameRounds(s).map((x) => `<tr><td>${esc(x.game)}<br><small class="td-mut">${esc(x.level)}</small></td><td><b>${x.s}/${x.t}</b>${x.b ? ` +${x.b}` : ""}</td><td>${esc(x.mode)}<br><small class="td-mut">${esc(x.res)}${x.sec ? " · เวลา " + mmss(x.sec) : ""}</small></td><td class="td-mut">${x.n} รอบ<br><small>${fmtDate(x.last, true)}</small></td></tr>`).join("")}</tbody></table>` : `<p class="td-mut">ยังไม่มีคะแนนเกม</p>`}
          </div>
        </div>
      </div>`;
  }

  /* ---------- แท็บ: หน่วยที่ 1 / 2 / 3 ---------- */
  function unitMatrix(uid, extraCols) {
    const U = UNITS[uid];
    const list = visible();
    const n = list.length || 1;
    const foot = U.items.map(([id]) => {
      const done = list.filter((s) => s.items[id]).length;
      const pass = list.filter((s) => s.items[id] && s.items[id].p).length;
      const avg = done ? (list.reduce((a, s) => a + (s.items[id] ? s.items[id].s : 0), 0) / done).toFixed(1) : "–";
      return `<td class="td-foot"><b>${pct(pass, list.length)}%</b> ผ่าน<br><small>ทำ ${done}/${list.length} · เฉลี่ย ${avg}</small></td>`;
    }).join("");
    void n;
    return `<div class="td-scroll"><table class="td-table td-matrix">
      <thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ-สกุล</th>${U.items.map(([, l]) => `<th>${l}</th>`).join("")}${extraCols ? extraCols.head : ""}<th>ผ่าน</th></tr></thead>
      <tbody>${list.map((s) => `<tr><td>${esc(s.room)}</td><td>${esc(s.no)}</td><td class="td-name"><button type="button" class="td-link" data-open="${esc(s.id)}">${esc(s.name)}</button></td>
        ${U.items.map(([id]) => cell(s.items[id], triesOf(s, id))).join("")}${extraCols ? extraCols.row(s) : ""}
        <td><b>${s[uid === "unit1" ? "u1" : uid === "unit2" ? "u2" : "u3"]}/${U.items.length}</b></td></tr>`).join("") || `<tr><td colspan="20" class="td-mut">ไม่พบนักเรียน</td></tr>`}</tbody>
      <tfoot><tr><td colspan="3" class="td-foot">สรุป (${list.length} คน)</td>${foot}${extraCols ? extraCols.foot(list) : ""}<td></td></tr></tfoot>
    </table></div>`;
  }
  const LEGEND = `<p class="td-legend"><span class="td-c td-c-ok">ผ่าน</span><span class="td-c td-c-try">ทำแล้ว ยังไม่ผ่าน ✗</span><span class="td-c td-c-none">ยังไม่ทำ</span> · ชี้ที่ช่องเพื่อดูจำนวนครั้งที่ทำ</p>`;

  /* คะแนนระหว่างเรียน (%) = เฉลี่ยร้อยละของแบบประเมินรายบท (ไม่รวมแบบทดสอบท้ายหน่วย)
     + หน่วยที่ 2 รวมคะแนนกิจกรรม 2.x ที่ครูตรวจแล้ว · null = ยังไม่มีคะแนน */
  function duringOf(s, uid) {
    const parts = [];
    UNITS[uid].items.forEach(([id]) => { const r = s.items[id]; if (id.indexOf("quiz-") !== 0 && r && r.t) parts.push(r.s / r.t); });
    if (uid === "unit2") ACTS.forEach(([a]) => { const g = s.acts[a] && s.acts[a].grade; if (g && g.score !== "" && g.score != null) parts.push(Number(g.score) / (Number(g.max) || GRADE_MAX)); });
    return parts.length ? { p: Math.round(parts.reduce((x, y) => x + y, 0) / parts.length * 100), n: parts.length } : null;
  }
  const DURING_NOTE = {
    unit1: "แบบประเมินรายบท 1.1–1.7",
    unit2: "แบบประเมินบท 2.1–2.3 + คะแนนกิจกรรม 2.1–2.4 ที่ครูตรวจแล้ว",
    unit3: "แบบประเมินรายขั้น"
  };

  /* เปรียบเทียบคะแนนก่อนเรียน–หลังเรียน (แท็บ PrePost_Tests) ใช้หลังเรียนครั้งแรกเป็นคะแนนหลัก */
  function prePostCard(uid) {
    const list = visible();
    const rows = list.map((s) => ({ s, pp: (s.prepost && s.prepost[uid]) || {} }));
    const pairs = rows.filter((r) => r.pp.pre && r.pp.post);
    const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
    const sd = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / (a.length - 1)); };
    const pre = pairs.map((r) => r.pp.pre.s), post = pairs.map((r) => r.pp.post.s), d = pairs.map((r) => r.pp.post.s - r.pp.pre.s);
    const tval = d.length > 1 && sd(d) > 0 ? mean(d) / (sd(d) / Math.sqrt(d.length)) : null;
    const tot = (pairs[0] && pairs[0].pp.post.t) || 10;
    const nPre = rows.filter((r) => r.pp.pre).length, nPost = rows.filter((r) => r.pp.post).length;
    const f2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
    const stat = (label, val, sub) => `<div class="td-tile"><div class="td-tile-label">${label}</div><div class="td-tile-value">${val}</div>${sub ? `<div class="td-tile-sub">${sub}</div>` : ""}</div>`;
    const cell = (x) => (x ? `<b>${x.s}</b>/${x.t}` : `<span class="td-mut">–</span>`);
    const durs = rows.map((r) => duringOf(r.s, uid)).filter(Boolean).map((x) => x.p);
    const pc = (x) => (x ? Math.round(x.s / x.t * 100) + "%" : "");
    return `<section class="td-card"><div class="td-toolbar"><h2 style="color:${UNITS[uid].color}">📈 เปรียบเทียบก่อนเรียน–ระหว่างเรียน–หลังเรียน</h2>
      <button type="button" class="btn btn-outline btn-sm" data-csv="prepost-${uid}">⬇️ CSV</button></div>
      <div class="td-tiles td-tiles-sm">${stat("ทำก่อนเรียนแล้ว", `${nPre}/${list.length}`)}${stat("ทำหลังเรียนแล้ว", `${nPost}/${list.length}`)}
      ${stat("ค่าเฉลี่ยก่อนเรียน", pairs.length ? f2(mean(pre)) : "–", pairs.length ? `S.D. ${f2(sd(pre))} · เต็ม ${tot}` : "")}
      ${stat("ระหว่างเรียน (ร้อยละ)", durs.length ? f2(mean(durs)) + "%" : "–", durs.length ? `เฉลี่ย ${durs.length} คน` : "ยังไม่มีคะแนน")}
      ${stat("ค่าเฉลี่ยหลังเรียน", pairs.length ? f2(mean(post)) : "–", pairs.length ? `S.D. ${f2(sd(post))} · ครั้งแรก` : "")}
      ${stat("ผลต่างเฉลี่ย", pairs.length ? (mean(d) >= 0 ? "+" : "") + f2(mean(d)) : "–", pairs.length ? `คะแนนสูงขึ้น ${d.filter((x) => x > 0).length}/${pairs.length} คน` : "")}
      ${stat("t (dependent)", tval == null ? "–" : f2(tval), pairs.length > 1 ? `df = ${pairs.length - 1} · n = ${pairs.length} คู่` : "ต้องมีอย่างน้อย 2 คู่")}</div>
      <p class="td-mut" style="font-size:.82rem">คิดจากนักเรียนที่มีทั้งคะแนนก่อนเรียนและหลังเรียน (หลังเรียนใช้ครั้งแรก) · ค่า t คำนวณแบบ paired t-test ใช้เทียบค่าวิกฤตที่ระดับนัยสำคัญ .05 · ผลรายข้อดูได้ในแท็บ PrePost_Tests · ระหว่างเรียน = ${DURING_NOTE[uid] || "แบบประเมินรายบท"} (คิดเป็นร้อยละ)</p>
      <div class="td-scroll"><table class="td-table"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ-สกุล</th><th>ก่อนเรียน</th><th>ระหว่างเรียน</th><th>หลังเรียน (ครั้งแรก)</th><th>หลังเรียน (สูงสุด)</th><th>ผลต่าง</th></tr></thead><tbody>
      ${rows.map(({ s, pp }) => { const g = pp.pre && pp.post ? pp.post.s - pp.pre.s : null; return `<tr><td>${esc(s.room)}</td><td>${esc(s.no)}</td><td>${esc(s.name)}</td><td>${cell(pp.pre)} <small class="td-mut">${pc(pp.pre)}</small></td><td>${(() => { const d0 = duringOf(s, uid); return d0 ? `<b>${d0.p}%</b> <small class="td-mut">(${d0.n} รายการ)</small>` : '<span class="td-mut">–</span>'; })()}</td><td>${cell(pp.post)} <small class="td-mut">${pc(pp.post)}</small></td><td>${pp.post ? `${pp.post.best}/${pp.post.t} <span class="td-mut">(${pp.post.n} ครั้ง)</span>` : '<span class="td-mut">–</span>'}</td><td>${g == null ? '<span class="td-mut">–</span>' : `<b style="color:${g > 0 ? "#15803d" : g < 0 ? "#c2410c" : "inherit"}">${g > 0 ? "+" : ""}${g}</b>`}</td></tr>`; }).join("") || `<tr><td colspan="8" class="td-mut">ไม่พบนักเรียน</td></tr>`}
      </tbody></table></div></section>`;
  }

  function viewUnit1() {
    return `<section class="td-card"><div class="td-toolbar"><h2 style="color:${UNITS.unit1.color}">🧠 ${UNITS.unit1.title} · คะแนนรายหัวข้อ</h2>
      <button type="button" class="btn btn-outline btn-sm" data-csv="unit1">⬇️ CSV</button></div>${LEGEND}${unitMatrix("unit1")}</section>`;
  }

  function viewUnit2() {
    return `<section class="td-card"><div class="td-toolbar"><h2 style="color:${UNITS.unit2.color}">🤖 ${UNITS.unit2.title} · บทเรียน 2.1–2.3</h2>
      <button type="button" class="btn btn-outline btn-sm" data-csv="unit2">⬇️ CSV</button></div>${LEGEND}
      ${unitMatrix("unit2", { head: "<th>ห้องทดลองจำลอง</th>", row: (s) => `<td class="td-c">${s.sim && s.sim.n ? `${s.sim.pass}/${s.sim.n}` : "–"}</td>`, foot: (L) => `<td class="td-foot"><small>ลองแล้ว ${L.filter((s) => s.sim && s.sim.n).length} คน</small></td>` })}</section>`;
  }

  function viewUnit2Acts() {
    const list = visible();
    const actHead = ACTS.map(([a]) => `<th title="${esc(ACTS.find((x) => x[0] === a)[1])}">${a}</th>`).join("");
    const actFoot = ACTS.map(([a]) => {
      const sub = list.filter((s) => s.acts[a]).length;
      const gr = list.filter((s) => s.acts[a] && s.acts[a].grade && s.acts[a].grade.score !== "").length;
      return `<td class="td-foot"><b>${pct(sub, list.length)}%</b> ส่ง<br><small>ส่ง ${sub} · ตรวจ ${gr}</small></td>`;
    }).join("");
    return `<section class="td-card"><div class="td-toolbar"><h2 style="color:${UNITS.unit2.color}">2.4 ระบบสมองกลฝังตัว · การส่งและการตรวจกิจกรรม</h2>
        <button type="button" class="btn btn-outline btn-sm" data-csv="acts">⬇️ CSV</button></div>
      <p class="td-legend"><span class="td-c td-c-ok">8/10</span> ตรวจแล้ว <span class="td-c td-c-wait">ส่งแล้ว</span> รอตรวจ <span class="td-c td-c-none">–</span> ยังไม่ส่ง · กดที่ช่องเพื่อเปิดคำตอบ ดูคลิป/รูปวงจร และให้คะแนน (เต็ม ${GRADE_MAX})</p>
      <div class="td-scroll"><table class="td-table td-matrix">
        <thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ-สกุล</th>${actHead}<th>ส่งแล้ว</th></tr></thead>
        <tbody>${list.map((s) => `<tr><td>${esc(s.room)}</td><td>${esc(s.no)}</td><td class="td-name"><button type="button" class="td-link" data-open="${esc(s.id)}">${esc(s.name)}</button></td>${ACTS.map(([a]) => actCell(s, a)).join("")}<td><b>${s.actN}/${ACTS.length}</b></td></tr>`).join("")}</tbody>
        <tfoot><tr><td colspan="3" class="td-foot">สรุป (${list.length} คน)</td>${actFoot}<td></td></tr></tfoot>
      </table></div></section>`;
  }

  /* ---------- แท็บ: เกมการเรียนรู้ ---------- */
  function gameLevel(s, G, prefix) {
    const lv = (s.games && s.games[G.key]) || {};
    const k = Object.keys(lv).find((n) => n === prefix || n.indexOf(prefix + " ") === 0);
    return k ? lv[k] : null;
  }
  function gameRounds(s) {
    const out = [];
    Object.keys(s.games || {}).forEach((g) => Object.keys(s.games[g]).forEach((l) => out.push(Object.assign({ game: g, level: l }, s.games[g][l]))));
    return out;
  }
  const mmss = (sec) => (sec ? Math.floor(sec / 60) + ":" + String(Math.round(sec % 60)).padStart(2, "0") : "");
  function viewGames() {
    if (!state.R.hasGames) return `<section class="td-card"><h2>🎮 คะแนนเกมการเรียนรู้</h2><div class="callout"><b>ยังแสดงคะแนนเกมไม่ได้ เพราะสคริปต์ของชีต data-CT-M4 เป็นรุ่นก่อนหน้า</b> กรุณาวาง Code.gs รุ่นใหม่ แล้ว Deploy → Manage deployments → New version คะแนนที่นักเรียนเล่นไว้แล้วอยู่ในแท็บ Game_Logs และจะขึ้นที่นี่หลังอัปเดต</div></section>`;
    const list = visible();
    return GAMES.map((G) => {
      const data = list.map((s) => ({ s, lv: G.levels.map(([p]) => gameLevel(s, G, p)) }));
      const played = data.filter((d) => d.lv.some(Boolean));
      const bests = [].concat(...played.map((d) => d.lv.filter((x) => x && x.t).map((x) => x.s / x.t)));
      const rounds = played.reduce((a, d) => a + d.lv.reduce((n, x) => n + (x ? x.n : 0), 0), 0);
      const cellOf = (x) => (x ? `<td class="td-c ${x.s >= x.t ? "td-c-ok" : "td-c-try"}" title="${esc([x.mode, x.res, x.sec ? "เวลา " + mmss(x.sec) : ""].filter(Boolean).join(" · "))}">${x.s}/${x.t}${x.b ? ` <b>+${x.b}</b>` : ""}<br><small>${x.n} รอบ</small></td>` : `<td class="td-c td-c-none" title="ยังไม่เล่น">–</td>`);
      return `<section class="td-card"><div class="td-toolbar"><h2 style="color:${G.color}">${G.title}</h2>
        <button type="button" class="btn btn-outline btn-sm" data-csv="game-${G.id}">⬇️ CSV</button></div>
        <div class="td-tiles td-tiles-sm">${tile("เล่นแล้ว", `${played.length}/${list.length} คน`, pct(played.length, list.length) + "%")}${tile("เล่นทั้งหมด", rounds + " รอบ")}${tile("ความถูกต้องเฉลี่ย", bests.length ? Math.round(bests.reduce((a, b) => a + b, 0) / bests.length * 100) + "%" : "–", "คิดจากรอบที่ดีที่สุดของแต่ละด่าน")}</div>
        <p class="td-mut">แต่ละช่องคือรอบที่ได้คะแนนสูงสุด: คะแนนความถูกต้อง/คะแนนเต็ม <b>+โบนัสเวลา</b> และจำนวนรอบที่เล่น · กดชื่อเพื่อดูรายละเอียด${G.note ? " · " + G.note : ""}</p>
        <div class="td-scroll"><table class="td-table td-matrix"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ-สกุล</th>${G.levels.map(([p, t]) => `<th>${p}${t ? `<br><small>${t}</small>` : ""}</th>`).join("")}<th>เล่นล่าสุด</th></tr></thead>
        <tbody>${data.map(({ s, lv }) => `<tr><td>${esc(s.room)}</td><td>${esc(s.no)}</td><td class="td-name"><button type="button" class="td-link" data-open="${esc(s.id)}">${esc(s.name)}</button></td>${lv.map(cellOf).join("")}<td>${fmtDate(lv.filter(Boolean).map((x) => x.last).sort().pop(), true)}</td></tr>`).join("") || `<tr><td colspan="${G.levels.length + 4}" class="td-mut">ไม่พบนักเรียน</td></tr>`}</tbody>
        </table></div></section>`;
    }).join("");
  }

  /* ---------- แท็บ: แบบวัดสมรรถนะการคิดขั้นสูง (เปิด/ปิดรายห้อง + ให้ระดับ) ---------- */
  /* ครั้งที่วัด: ก่อนเรียน (ต้นหน่วยที่ 1) · หลังหน่วยที่ 1 (หลังบท 1.7) · หลังจบหน่วยที่ 3 (ครูสั่ง 2026-12-26) */
  const HOT_ADM = {
    pre: { u: "unit1", kind: "pre", label: "ก่อนเรียน (ก่อนบท 1.1)", short: "ก่อนเรียน" },
    post: { u: "unit1", kind: "post", label: "หลังหน่วยที่ 1 (หลังบท 1.7)", short: "หลังหน่วยที่ 1" },
    post3: { u: "unit3", kind: "post", label: "หลังจบหน่วยที่ 3", short: "หลังหน่วยที่ 3" }
  };
  const HOT_KEYS = ["pre", "post", "post3"];
  const HT = () => window.HotTest || { DIMS: [], LEVELS: {}, RUBRIC: [], SETS: {} };
  const hotOf = (s, k) => { const a = HOT_ADM[k]; return (a && s.hot && s.hot[a.u] && s.hot[a.u][a.kind]) || null; };
  const hotGraded = (x) => !!(x && x.lv && x.lv.some((v) => v != null && v !== ""));
  function hotGateOpen(room, k) { const a = HOT_ADM[k], g = (state.R && state.R.hotGate) || {}; return !!(a && g[a.u] && g[a.u][a.kind] && g[a.u][a.kind][room]); }
  /* แต่ละหน่วยเปิด/ปิดและให้ระดับเฉพาะครั้งที่นักเรียนทำในหน่วยนั้น · สรุปของหน่วยที่ 3 เทียบครบทั้ง 3 ครั้ง */
  const hotKeysOf = (tab) => (tab === "hot3" ? ["post3"] : ["pre", "post"]);
  function viewHot() {
    const keys = hotKeysOf(state.tab);
    const sumKeys = state.tab === "hot3" ? HOT_KEYS : keys;
    const { DIMS, LEVELS } = HT();
    const rooms = ((state.R && state.R.rooms) || []).map(normRoom);
    const all = state.students;
    const gateRows = rooms.map((rm) => {
      const L = all.filter((s) => s.roomKey === rm);
      const cell = (kind) => {
        const on = hotGateOpen(rm, kind);
        const sent = L.filter((s) => hotOf(s, kind)).length;
        const busy = state.hotBusy === rm + "|" + kind;
        return `<td><span class="td-c ${on ? "td-c-ok" : "td-c-none"}">${on ? "🟢 เปิดอยู่" : "🔒 ปิด"}</span>
          <button type="button" class="btn btn-sm ${on ? "btn-outline" : "btn-primary"}" data-hotgate="${esc(rm)}|${kind}|${on ? 0 : 1}" ${busy ? "disabled" : ""}>${busy ? "กำลังบันทึก…" : on ? "ปิด" : "เปิด"}</button>
          <small class="td-mut">ส่งแล้ว ${sent}/${L.length}</small></td>`;
      };
      return `<tr><td><b>ม.${esc(rm)}</b></td>${keys.map(cell).join("")}</tr>`;
    }).join("");
    const list = visible();
    const pct = (arr) => (arr.length ? Math.round(arr.filter((v) => v >= 8).length / arr.length * 100) : null);
    const med = (arr) => { if (!arr.length) return null; const a = arr.slice().sort((x, y) => x - y); const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
    const lvTxt = (v) => (v == null ? "–" : v >= 10 ? "10" : v <= 6 ? "<7" : String(v));
    const tiles = DIMS.map((d, i) => {
      const v = sumKeys.map((k) => list.map((s) => hotOf(s, k)).filter(hotGraded).map((x) => Number(x.lv[i])).filter((n) => n >= 6));
      const arrow = (fn) => v.map((a) => { const r = fn(a); return r == null ? "–" : r; }).join(" → ");
      return `<div class="td-tile"><div class="td-tile-label">${d.code} ${d.name}</div>
        <div class="td-tile-value">${arrow((a) => (pct(a) == null ? null : pct(a) + "%"))}</div>
        <div class="td-tile-sub">ระดับ 8 ขึ้นไป (${sumKeys.map((k) => HOT_ADM[k].short).join(" → ")}) · มัธยฐาน ${arrow((a) => (med(a) == null ? null : lvTxt(med(a))))} · ประเมินแล้ว ${v.map((a) => a.length).join("/")} คน</div></div>`;
    }).join("");
    const cell = (s, k) => {
      const x = hotOf(s, k);
      if (!x) return `<td colspan="1"><span class="td-mut">ยังไม่ส่ง</span></td>`;
      const lv = hotGraded(x) ? x.lv.map((v) => lvTxt(v == null || v === "" ? null : Number(v))).join(" · ") : "";
      return `<td><small class="td-mut">ชุด ${esc(x.set)}</small> ${lv ? `<b>${lv}</b>` : `<span class="td-c td-c-wait">รอประเมิน</span>`}${x.pastes ? ` <span title="วางข้อความ ${x.pastes} ครั้ง">📋${x.pastes}</span>` : ""}
        <button type="button" class="btn btn-outline btn-sm" data-hotgrade="${esc(s.id)}|${k}">${lv ? "แก้ระดับ" : "ประเมิน"}</button></td>`;
    };
    const wait = list.filter((s) => keys.some((k) => hotOf(s, k) && !hotGraded(hotOf(s, k)))).length;
    return `<section class="td-card"><div class="td-toolbar"><h2 style="color:#7c3aed">🧩 แบบวัดสมรรถนะการคิดขั้นสูง · เปิด/ปิดรายห้อง</h2>
        <a class="btn btn-outline btn-sm" href="unit1-0-hot-pre.html">ดูตัวอย่างแบบวัด</a></div>
      <p class="td-mut">นักเรียนจะเห็นเมนูและทำแบบวัดได้เฉพาะห้องที่ครูเปิด ให้ทำพร้อมกันในคาบ แล้วกดปิดเมื่อหมดเวลา (นักเรียนที่เปิดหน้าค้างไว้ยังกดส่งได้) · เลขที่คี่ทำชุด ก ก่อนเรียน / ชุด ข หลังเรียนทั้ง 2 ครั้ง เลขที่คู่สลับกัน</p>
      <div class="td-scroll"><table class="td-table"><thead><tr><th>ห้อง</th>${keys.map((k) => `<th>${HOT_ADM[k].label}</th>`).join("")}</tr></thead><tbody>${gateRows || `<tr><td colspan="4" class="td-mut">ไม่พบห้องเรียน</td></tr>`}</tbody></table></div></section>
      <section class="td-card"><div class="td-toolbar"><h2 style="color:#7c3aed">📊 สรุปผลรายด้าน${state.room ? " · ม." + esc(state.room) : " · ทุกห้อง"}</h2>
        <button type="button" class="btn btn-outline btn-sm" data-csv="hot">⬇️ CSV</button></div>
        <div class="td-tiles td-tiles-sm">${tiles}</div>
        <p class="td-mut" style="font-size:.82rem">เกณฑ์ที่ตั้งไว้: ร้อยละ 70 ของนักเรียนได้ระดับ 8 ขึ้นไปในแต่ละด้านหลังจบหน่วยที่ 3 · ข้อมูลเป็นระดับขั้น เทียบก่อน–หลังด้วย Wilcoxon signed-rank (ไม่ใช้ t-test) · คำตอบและระดับเก็บในแท็บ HOT_Tests</p></section>
      <section class="td-card"><div class="td-toolbar"><h2 style="color:#7c3aed">✍️ อ่านคำตอบและให้ระดับ</h2>${wait ? `<span class="td-badge">${wait} รอประเมิน</span>` : ""}</div>
        <p class="td-legend">ระดับเรียงตาม STM · CTC · PRB · CRT (ข้อ 1–4) · &lt;7 = ต่ำกว่าระดับ 7 · 📋 = จำนวนครั้งที่วางข้อความยาว</p>
        <div class="td-scroll"><table class="td-table"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ-สกุล</th>${keys.map((k) => `<th>${HOT_ADM[k].short}</th>`).join("")}</tr></thead>
        <tbody>${list.map((s) => `<tr><td>${esc(s.room)}</td><td>${esc(s.no)}</td><td>${esc(s.name)}</td>${keys.map((k) => cell(s, k)).join("")}</tr>`).join("") || `<tr><td colspan="6" class="td-mut">ไม่พบนักเรียน</td></tr>`}</tbody></table></div></section>
      ${state.hotg ? viewHotGrade() : ""}`;
    void LEVELS;
  }
  function viewHotGrade() {
    const { DIMS, LEVELS, RUBRIC, SETS } = HT();
    const [id, k] = state.hotg;
    const s = state.students.find((x) => x.id === id);
    const x = s && hotOf(s, k);
    if (!x) return "";
    const S = SETS[x.set] || { title: "", q: [] };
    return `<div class="td-modal-back" data-hotclose="1"></div>
      <div class="td-modal td-modal-wide" role="dialog" aria-modal="true" aria-label="ประเมินแบบวัดการคิดขั้นสูง">
        <button type="button" class="td-x" data-hotclose="1" aria-label="ปิด">✕</button>
        <h3>${esc(s.name)} <small class="td-mut">ม.${esc(s.room)} เลขที่ ${esc(s.no)}</small></h3>
        <p class="td-mut">${esc((HOT_ADM[k] || {}).short || "")} · ชุด ${esc(x.set)}: ${esc(S.title)} · ส่งเมื่อ ${fmtDate(x.at, true)} · ใช้เวลา ${x.minutes || "-"} นาที${x.pastes ? ` · <b style="color:#c2410c">วางข้อความ ${x.pastes} ครั้ง</b>` : ""}${x.by ? ` · ประเมินล่าสุดโดย ${esc(x.by)}` : ""}</p>
        <form data-hotform>
          ${DIMS.map((d, i) => `<div class="td-hot-q"><div class="td-hot-qt"><b>ข้อ ${i + 1} · ${d.code} ${d.name}</b><br><span class="td-mut">${esc(S.q[i] || "")}</span></div>
            <div class="td-hot-ans">${esc(x.ans[i] || "") || '<span class="td-mut">(ไม่ได้ตอบ)</span>'}</div>
            <div class="td-hot-lv">${[6, 7, 8, 9, 10].map((l) => `<label class="td-hot-pick"><input type="radio" name="lv${i}" value="${l}" ${Number(x.lv[i]) === l ? "checked" : ""} required> ${esc(LEVELS[l])}</label>`).join("")}</div>
            <details class="hot-rub"><summary>ดูรูบริก ${d.code}</summary><ul>${[7, 8, 9, 10].map((l) => `<li><b>${esc(LEVELS[l])}:</b> ${esc(RUBRIC[i][l])}</li>`).join("")}</ul></details></div>`).join("")}
          <label class="td-mut">ข้อเสนอแนะถึงนักเรียน (ไม่บังคับ)<textarea name="note" rows="2" style="width:100%">${esc(x.note || "")}</textarea></label>
          <div class="td-hot-msg" role="status"></div>
          <p><button type="submit" class="btn btn-primary">บันทึกระดับ</button> <button type="button" class="btn btn-outline" data-hotnext="1">บันทึกแล้วไปคนถัดไปที่รอประเมิน →</button></p>
        </form>
      </div>`;
  }
  async function saveHot(form, next) {
    const [id, k] = state.hotg;
    const s = state.students.find((x) => x.id === id);
    const lv = [0, 1, 2, 3].map((i) => { const r = form.querySelector(`input[name="lv${i}"]:checked`); return r ? Number(r.value) : null; });
    const msg = form.querySelector(".td-hot-msg");
    if (lv.some((v) => v == null)) { msg.textContent = "กรุณาเลือกระดับให้ครบทั้ง 4 ข้อ"; msg.style.color = "#c2410c"; return; }
    const note = form.querySelector('[name="note"]').value.trim();
    msg.textContent = "กำลังบันทึก…"; msg.style.color = "";
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) { msg.textContent = "กรุณาลงชื่อเข้าใช้ด้วย Google อีกครั้ง"; return; }
    const d = await window.SheetsSync.apiGet("hotGrade", { idToken: tok, email: s.email, unit: HOT_ADM[k].u, kind: HOT_ADM[k].kind, lv: lv.join(","), note });
    if (!d || !d.ok) { msg.textContent = "บันทึกไม่สำเร็จ" + (d && d.error ? ` (${d.error === "not_your_room" ? "ไม่ใช่ห้องที่ครูสอน" : d.error})` : " — สคริปต์ชีตหลักอาจยังเป็นรุ่นเก่า"); msg.style.color = "#c2410c"; return; }
    const x = hotOf(s, k); x.lv = lv; x.note = note; x.by = d.by; x.gradedAt = d.at;
    if (next) {
      const L = visible(); const order = [];
      L.forEach((st) => hotKeysOf(state.tab).forEach((kk) => { const y = hotOf(st, kk); if (y && !hotGraded(y)) order.push([st.id, kk]); }));
      state.hotg = order[0] || null;
    } else state.hotg = null;
    render();
  }
  async function setHotGate(rm, kind, open) {
    state.hotBusy = rm + "|" + kind; render();
    const tok = await window.SheetsSync.getFreshIdToken();
    const d = tok ? await window.SheetsSync.apiGet("hotGateSet", { idToken: tok, unit: HOT_ADM[kind].u, kind: HOT_ADM[kind].kind, rooms: rm, open: open ? "1" : "0" }) : null;
    state.hotBusy = "";
    if (d && d.ok && d.gate) state.R.hotGate = d.gate;
    else alert("เปิด/ปิดแบบวัดไม่สำเร็จ" + (d && d.error ? " (" + d.error + ")" : " — กรุณาวาง Code.gs รุ่นใหม่แล้ว Deploy เป็น New version"));
    render();
  }

  function viewUnit3() {
    const G = groupsVisible();
    const list = visible();
    const ungrouped = list.filter((s) => !s.group);
    const cards = G.map((g) => {
      const items = g.items || {};
      const logs = (g.logbook || []).length;
      const lastLog = (g.logbook || []).map((l) => l.at).sort().pop();
      return `<article class="td-group">
        <header><span class="td-gcode">${esc(g.code)}</span><b>${esc(g.groupName || "กลุ่ม " + g.code)}</b> <span class="td-mut">ม.${esc(normRoom(g.room))}</span></header>
        <p class="td-gtitle">${esc(g.projectTitle || "ยังไม่ตั้งชื่อโครงงาน")}</p>
        <table class="td-table td-small"><thead><tr><th>สมาชิก</th><th>บทบาท</th><th>เพื่อนประเมิน</th><th>ประเมินตนเอง</th></tr></thead><tbody>
          ${(g.members || []).map((m) => `<tr><td>${m.leader ? "⭐ " : ""}${esc(m.no)} ${esc(m.name)}</td><td>${esc(m.role || "–")}</td><td>${m.peerAvg !== "" && m.peerAvg != null ? esc(m.peerAvg) + ` <small class="td-mut">(${m.peerCount} คน)</small>` : "–"}</td><td>${m.self !== "" && m.self != null ? esc(m.self) : "–"}</td></tr>`).join("")}
        </tbody></table>
        <div class="td-pchips">${P_ITEMS.map(([k, l]) => `<span>${l} ${pChip(items[k] && items[k].status)}${items[k] && items[k].round > 1 ? ` <small class="td-mut">รอบ ${items[k].round}</small>` : ""}</span>`).join("")}</div>
        <p class="td-mut">Logbook ${logs} รายการ${lastLog ? " · ล่าสุด " + fmtDate(lastLog) : ""}</p>
        <div class="td-gact"><a class="btn btn-primary btn-sm" href="project-team.html#${esc(g.code)}">ตรวจงานกลุ่ม →</a>
          ${items.proposal && items.proposal.status === "submitted" ? `<a class="btn btn-outline btn-sm" href="project-review.html">📝 ตรวจโครงร่าง</a>` : ""}</div>
      </article>`;
    }).join("");
    const itemSum = P_ITEMS.map(([k, l]) => {
      const c = { "": 0, draft: 0, submitted: 0, approved: 0, revise: 0 };
      G.forEach((g) => { const s = (g.items && g.items[k] && g.items[k].status) || ""; c[s] = (c[s] || 0) + 1; });
      return `<tr><td>${l}</td><td>${c.approved}</td><td>${c.submitted}</td><td>${c.revise}</td><td>${c.draft}</td><td>${c[""]}</td></tr>`;
    }).join("");
    return `<section class="td-card"><div class="td-toolbar"><h2 style="color:${UNITS.unit3.color}">🚀 โครงงานกลุ่ม ${state.room ? "ม." + esc(state.room) : "ทุกห้อง"} <small class="td-mut">(${G.length} กลุ่ม)</small></h2>
        <button type="button" class="btn btn-outline btn-sm" data-csv="groups">⬇️ CSV</button></div>
      <div class="td-scroll"><table class="td-table td-small"><thead><tr><th>งานส่งของกลุ่ม</th><th>ผ่าน</th><th>รอตรวจ</th><th>ให้แก้ไข</th><th>ร่าง</th><th>ยังไม่ส่ง</th></tr></thead><tbody>${itemSum}</tbody></table></div>
      ${ungrouped.length ? `<div class="callout td-callout"><b>ยังไม่มีกลุ่ม ${ungrouped.length} คน:</b> ${ungrouped.slice(0, 80).map((s) => esc((state.room ? "" : s.room + " ") + "เลขที่ " + s.no + " " + s.name)).join(", ")}</div>` : ""}
      <div class="td-groups">${cards || `<p class="td-mut">ยังไม่มีกลุ่มโครงงาน</p>`}</div></section>`;
  }

  function viewUnit3Steps() {
    return `<section class="td-card"><div class="td-toolbar"><h2 style="color:${UNITS.unit3.color}">🚀 แบบประเมินรายบุคคลหน่วยที่ 3</h2>
        <button type="button" class="btn btn-outline btn-sm" data-csv="unit3">⬇️ CSV</button></div>${LEGEND}
        ${unitMatrix("unit3", { head: "<th>กลุ่ม</th>", row: (s) => `<td>${s.group ? esc(s.group.code) : "–"}</td>`, foot: () => "<td></td>" })}</section>`;
  }

  /* ---------- แท็บ: ภาระงาน / งานรอตรวจ ---------- */
  /* ---------- ส่งกลับให้แก้ไข (ครูสั่ง 2026-12-18: แก้ได้ไม่เกิน 2 ครั้ง ใช้คะแนนล่าสุด) ---------- */
  const REVISE_PARTS1 = [["step1", "ขั้นที่ 1"], ["step2", "ขั้นที่ 2"], ["step3", "ขั้นที่ 3"], ["step4", "ขั้นที่ 4"], ["conclusion", "บทสรุป"]];
  const REVISE_PARTS2 = [["part2", "ผลการทดสอบ"], ["extraTest", "ทดสอบเพิ่มเติม/ปรับปรุง"], ["reflect", "สะท้อนคิด"], ["ideas", "แนวคิดต่อยอด"], ["challenge", "โจทย์ท้าทาย"]];
  const revParts = (act) => (/#2$/.test(act) ? REVISE_PARTS2 : REVISE_PARTS1);
  const partName = (k) => (REVISE_PARTS1.concat(REVISE_PARTS2).find((x) => x[0] === k) || [, k])[1];
  const isGraded = (x) => !!(x && x.grade && x.grade.score !== "");
  /** ต้องตรวจ: ยังไม่มีคะแนน หรือส่งงานที่แก้ไขหลังครูให้คะแนนครั้งก่อน */
  function needsGrade(x) {
    if (!x) return false;
    if (x.revise && x.revise.pending) return false;
    if (!isGraded(x)) return true;
    return !!(x.revision_round && x.at && x.grade.at && String(x.at) > String(x.grade.at));
  }
  const waitingStudent = (x) => !!(x && x.revise && x.revise.pending);
  /** เดาขั้นที่ควรแก้จากผลตรวจเบื้องต้น */
  function guessParts(x, act) {
    const t = [x.auto_flags, x.ai_detail, x.review].join(" ");
    const out = new Set();
    if (/#2$/.test(act || "")) {
      const sc2 = (name) => { const m = t.match(new RegExp(name + " (\\d)/2")); return m ? Number(m[1]) : 2; };
      if (/ผลการทดสอบ/.test(t) || sc2("ทดสอบ") === 0) out.add("part2");
      if (/ทดสอบเพิ่มเติม|ปรับปรุง/.test(String(x.auto_flags || "")) || sc2("ปรับปรุง") === 0) out.add("extraTest");
      if (/สะท้อนคิด/.test(String(x.auto_flags || "")) || sc2("สะท้อนคิด") === 0) out.add("reflect");
      if (/ต่อยอด/.test(String(x.auto_flags || "")) || sc2("ต่อยอด") === 0) out.add("ideas");
      return REVISE_PARTS2.map((p) => p[0]).filter((k) => out.has(k));
    }
    (t.match(/ขั้นที่\s*([1-4])/g) || []).forEach((m) => out.add("step" + m.replace(/\D/g, "")));
    if (/บทสรุป|สรุป [01]\/|ทดสอบ\/สรุป 0/.test(t)) out.add("conclusion");
    const sc = (name) => { const m = t.match(new RegExp(name + " (\\d)/2")); return m ? Number(m[1]) : 2; };
    if (sc("วิเคราะห์") === 0 || sc("IPO") === 0) out.add("step1");
    if (sc("สืบค้น") === 0) out.add("step2");
    if (sc("อัลกอริทึม") === 0) out.add("step3");
    if (sc("ทดสอบ\\/สรุป") === 0) { out.add("step4"); out.add("conclusion"); }
    if (/ไม่มีลิงก์งานจำลอง/.test(t)) out.add("step4");
    return REVISE_PARTS1.map((p) => p[0]).filter((k) => out.has(k));
  }
  function revTag(x) {
    if (!x) return "";
    const rv = x.revise;
    if (rv && rv.pending) return `<span class="td-chip td-chip-warn" title="${esc(rv.pending.note || "")}">ส่งกลับแก้ไข ครั้งที่ ${rv.pending.round} รอนักเรียน</span>`;
    if (x.revision_round) return `<span class="td-chip td-chip-rev">แก้ไขแล้ว ครั้งที่ ${esc(x.revision_round)}${x.revised_parts ? ": " + esc(x.revised_parts) : ""}</span>`;
    return "";
  }
  async function sendRevise(items, msgEl) {
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) { msgEl.textContent = "การลงชื่อเข้าใช้หมดอายุ กรุณาลงชื่อเข้าใช้อีกครั้ง"; return null; }
    msgEl.textContent = "กำลังส่งกลับให้นักเรียนแก้ไข...";
    const d = await actPost({ action: "revise_request", idToken: tok, items: items.map(({ s, ...it }) => it) });
    if (!d || !d.ok) { msgEl.textContent = "ส่งไม่สำเร็จ" + (d && d.error ? " (" + d.error + ")" : "") + (d && d.error === "unknown_action" ? " · ต้องวาง Activities.gs รุ่นใหม่ก่อน" : ""); return null; }
    const skip = new Set((d.skipped || []).map((x) => String(x).split(":")[0]));
    items.forEach((it) => {
      if (skip.has(String(it.studentId))) return;
      const x = it.s.acts[it.activity];
      const used = (x.revise && x.revise.used) || 0;
      x.revise = { used, max: REVISE_MAX, pending: { round: used + 1, parts: it.parts, note: it.note, at: d.at } };
    });
    return d;
  }
  async function bulkRevise() {
    const msg = document.getElementById("td-bulkmsg");
    const items = [];
    visible().forEach((s) => ACTS.forEach(([a]) => {
      const x = s.acts[a];
      if (!needsGrade(x) || !/^ควรดู/.test(x.review || "") || !(Number(x.ai_score) < 6) || x.ai_score === undefined || x.ai_score === "") return;
      if (x.revise && x.revise.used >= REVISE_MAX) return;
      const parts = guessParts(x, a);
      if (parts.length) items.push({ activity: a, studentId: x.key, name: s.name, room: s.room, parts, note: x.ai_feedback || "", s });
    }));
    if (!items.length) { msg.textContent = "ไม่มีงานที่ระบบระบุขั้นที่ควรแก้ได้"; return; }
    if (!confirm(`ส่งกลับให้นักเรียนแก้ไข ${items.length} งาน (คะแนน AI ต่ำกว่า 6) พร้อมคำแนะนำจาก AI?\nนักเรียนแก้ได้ไม่เกิน ${REVISE_MAX} ครั้ง`)) return;
    const d = await sendRevise(items, msg);
    if (d) render();
  }

  function queueCounts() {
    const list = visible();
    let u2 = 0;
    list.forEach((s) => ACTS.forEach(([a]) => { if (needsGrade(s.acts[a])) u2++; }));
    let u3 = 0;
    groupsVisible().forEach((g) => P_ITEMS.forEach(([k]) => { if (g.items && g.items[k] && g.items[k].status === "submitted") u3++; }));
    return { u2, u3, total: u2 + u3 };
  }
  function viewQueue() {
    const list = visible();
    const q = queueCounts();
    const workload = ACTS.map(([a, label]) => {
      const sub = list.filter((s) => s.acts[a]);
      const gr = sub.filter((s) => !needsGrade(s.acts[a]) && isGraded(s.acts[a]));
      const avg = gr.length ? (gr.reduce((x, s) => x + Number(s.acts[a].grade.score || 0), 0) / gr.length).toFixed(1) : "–";
      return `<tr><td>${a}</td><td>${label}</td><td>${sub.length}</td><td>${list.length - sub.length}</td><td>${gr.length}</td><td>${sub.filter((s) => needsGrade(s.acts[a])).length ? `<b class="td-warn">${sub.filter((s) => needsGrade(s.acts[a])).length}</b>` : 0}</td><td>${avg}</td><td><a href="${ACT_PAGE[a]}?as=student" class="td-mut">เปิดกิจกรรม</a></td></tr>`;
    }).join("");
    const pend = [];
    list.forEach((s) => ACTS.forEach(([a]) => { const x = s.acts[a]; if (needsGrade(x)) pend.push({ s, a, x }); }));
    const waitRv = [];
    list.forEach((s) => ACTS.forEach(([a]) => { const x = s.acts[a]; if (waitingStudent(x)) waitRv.push({ s, a, x }); }));
    const lowAI = pend.filter((p) => /^ควรดู/.test(p.x.review || "") && p.x.ai_score !== undefined && p.x.ai_score !== "" && Number(p.x.ai_score) < 6 && !(p.x.revise && p.x.revise.used >= REVISE_MAX) && guessParts(p.x, p.a).length);
    const rank = (x) => (/^ควรดู/.test(x.review || "") ? 0 : x.review ? 2 : 1);
    pend.sort((p1, p2) => rank(p1.x) - rank(p2.x) || String(p1.x.at).localeCompare(String(p2.x.at)));
    const okAI = pend.filter((p) => /^ผ่านเกณฑ์/.test(p.x.review || "") && p.x.ai_score !== undefined && p.x.ai_score !== "");
    const nLook = pend.filter((p) => /^ควรดู/.test(p.x.review || "")).length;
    const gp = [];
    groupsVisible().forEach((g) => P_ITEMS.forEach(([k, l]) => { const it = g.items && g.items[k]; if (it && it.status === "submitted") gp.push({ g, k, l, it }); }));
    gp.sort((a, b) => String(a.it.at).localeCompare(String(b.it.at)));
    return `<div class="td-tiles">
        ${tile("งานรอตรวจทั้งหมด", q.total, "", q.total ? "warn" : "")}
        ${tile("กิจกรรมหน่วยที่ 2 รอตรวจ", q.u2, "รายบุคคล/คู่")}
        ${tile("งานกลุ่มหน่วยที่ 3 รอตรวจ", q.u3, "ส่งแล้ว รอครู")}
      </div>
      <section class="td-card"><h2>ภาระงานกิจกรรมหน่วยที่ 2 ${state.room ? "ม." + esc(state.room) : "ทุกห้อง"}</h2>
        <div class="td-scroll"><table class="td-table"><thead><tr><th>รหัส</th><th>กิจกรรม</th><th>ส่งแล้ว</th><th>ยังไม่ส่ง</th><th>ตรวจแล้ว</th><th>รอตรวจ</th><th>คะแนนเฉลี่ย</th><th></th></tr></thead><tbody>${workload}</tbody></table></div></section>
      <section class="td-card"><h2>งานกลุ่มหน่วยที่ 3 ที่รอตรวจ <small class="td-mut">(${gp.length})</small></h2>
        ${gp.length ? `<div class="td-scroll"><table class="td-table"><thead><tr><th>ส่งเมื่อ</th><th>ห้อง</th><th>กลุ่ม</th><th>งาน</th><th>รอบ</th><th></th></tr></thead><tbody>
          ${gp.map((x) => `<tr><td>${fmtDate(x.it.at, true)}</td><td>${esc(normRoom(x.g.room))}</td><td>${esc(x.g.code)} ${esc(x.g.groupName || "")}</td><td>${x.l}</td><td>${x.it.round || 1}</td>
            <td><a class="btn btn-primary btn-sm" href="${x.k === "proposal" ? "project-review.html" : "project-team.html#" + esc(x.g.code)}">ตรวจ →</a></td></tr>`).join("")}</tbody></table></div>` : `<p class="td-mut">ไม่มีงานกลุ่มที่รอตรวจ</p>`}</section>
      <section class="td-card"><h2>กิจกรรมหน่วยที่ 2 ที่รอตรวจ <small class="td-mut">(${pend.length} · งาน "ควรดู" แสดงก่อน)</small></h2>
        <div class="td-ai-bar">🤖 ระบบตรวจเบื้องต้นแล้ว: <b>${okAI.length}</b> งานผ่านเกณฑ์ · <b class="td-warn">${nLook}</b> งานควรดู
          ${okAI.length ? `<button type="button" class="btn btn-primary btn-sm" data-bulkai="1">✔ ยืนยันคะแนน AI ของงานที่ผ่านเกณฑ์ (${okAI.length} งาน)</button>` : ""}
          ${lowAI.length ? `<button type="button" class="btn btn-outline btn-sm" data-bulkrev="1">✏️ ส่งกลับให้แก้ไขงานที่ AI ให้ต่ำกว่า 6 (${lowAI.length} งาน)</button>` : ""}
          <span class="td-msg" id="td-bulkmsg"></span>
          <div class="td-mut" style="font-size:.85rem">คะแนนและคำแนะนำจาก AI จะยังไม่ถึงนักเรียนจนกว่าครูจะยืนยัน · งานที่ "ควรดู" ให้กด "ตรวจ" เพื่ออ่านและแก้คะแนนเอง หรือส่งกลับให้แก้ไข (ไม่เกิน ${REVISE_MAX} ครั้ง ใช้คะแนนล่าสุด)</div></div>
        ${pend.length ? `<div class="td-scroll"><table class="td-table"><thead><tr><th>ส่งเมื่อ</th><th>ห้อง</th><th>เลขที่</th><th>ชื่อ</th><th>กิจกรรม</th><th>เกมทบทวน</th><th>AI</th><th>ผลตรวจเบื้องต้น</th><th></th></tr></thead><tbody>
          ${pend.slice(0, 300).map((p) => `<tr><td>${fmtDate(p.x.at, true)}</td><td>${esc(p.s.room)}</td><td>${esc(p.s.no)}</td><td>${esc(p.s.name)}</td><td>${p.a}</td><td>${esc(p.x.gameTotal || "–")}</td>
            <td>${p.x.ai_score !== undefined && p.x.ai_score !== "" ? `<b>${esc(p.x.ai_score)}</b>/10` : "–"}</td><td>${aiChip(p.x.review)} ${revTag(p.x)}</td>
            <td><button type="button" class="btn btn-primary btn-sm" data-grade="${esc(p.a)}|${esc(p.s.id)}">ตรวจ</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="td-mut">ไม่มีกิจกรรมที่รอตรวจ</p>`}</section>
      <section class="td-card"><h2>ส่งกลับให้แก้ไข รอนักเรียนส่งงานใหม่ <small class="td-mut">(${waitRv.length})</small></h2>
        ${waitRv.length ? `<div class="td-scroll"><table class="td-table"><thead><tr><th>ส่งกลับเมื่อ</th><th>ห้อง</th><th>เลขที่</th><th>ชื่อ</th><th>กิจกรรม</th><th>ครั้งที่</th><th>ขั้นที่ต้องแก้</th><th></th></tr></thead><tbody>
          ${waitRv.slice(0, 300).map((p) => `<tr><td>${fmtDate(p.x.revise.pending.at, true)}</td><td>${esc(p.s.room)}</td><td>${esc(p.s.no)}</td><td>${esc(p.s.name)}</td><td>${p.a}</td><td>${p.x.revise.pending.round}/${REVISE_MAX}</td><td>${p.x.revise.pending.parts.map(partName).join(", ")}</td>
            <td><button type="button" class="btn btn-outline btn-sm" data-grade="${esc(p.a)}|${esc(p.s.id)}">ดู</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="td-mut">ไม่มีงานที่รอนักเรียนแก้ไข</p>`}</section>`;
  }

  function aiChip(review) {
    const r = String(review || "");
    if (!r) return `<span class="td-mut" title="ระบบยังไม่ได้ตรวจ (ตรวจทุก 10 นาที)">รอระบบตรวจ</span>`;
    if (/^ผ่านเกณฑ์/.test(r)) return `<span class="td-chip td-chip-ok">ผ่านเกณฑ์</span>`;
    if (/^ไม่ต้องตรวจ/.test(r)) return `<span class="td-chip">${esc(r.replace(/^ไม่ต้องตรวจ:\s*/, ""))}</span>`;
    return `<span class="td-chip td-chip-warn" title="${esc(r)}">ควรดู</span> <small class="td-mut">${esc(r.replace(/^ควรดู:\s*/, "").slice(0, 80))}</small>`;
  }
  async function bulkConfirmAI() {
    const msg = document.getElementById("td-bulkmsg");
    const items = [];
    visible().forEach((s) => ACTS.forEach(([a]) => {
      const x = s.acts[a];
      if (needsGrade(x) && /^ผ่านเกณฑ์/.test(x.review || "") && x.ai_score !== undefined && x.ai_score !== "")
        items.push({ activity: a, studentId: x.key, name: s.name, room: s.room, score: Number(x.ai_score), max: GRADE_MAX, note: x.ai_feedback || "", s });
    }));
    if (!items.length) return;
    if (!confirm(`ยืนยันคะแนนจาก AI ${items.length} งาน และส่งคำแนะนำให้นักเรียนเห็น?`)) return;
    msg.textContent = "กำลังบันทึก...";
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) { msg.textContent = "การลงชื่อเข้าใช้หมดอายุ กรุณาลงชื่อเข้าใช้อีกครั้ง"; return; }
    const d = await actPost({ action: "grade_activity_bulk", idToken: tok, items: items.map(({ s, ...it }) => it) });
    if (!d || !d.ok) { msg.textContent = "บันทึกไม่สำเร็จ" + (d && d.error ? " (" + d.error + ")" : "") + (d && d.error === "unknown_action" ? " · ต้องวาง Activities.gs รุ่นใหม่ก่อน" : ""); return; }
    items.forEach((it) => { it.s.acts[it.activity].grade = { score: it.score, max: GRADE_MAX, note: it.note, by: d.by, at: d.at }; });
    render();
  }

  /* ---------- หน้าต่างตรวจกิจกรรมหน่วยที่ 2 ---------- */
  const FIELD_LABEL = {
    timestamp: "เวลาส่ง", who: "ผู้ส่ง", partner: "เลขที่ของคู่", mode: "รูปแบบ", gameTotal: "คะแนนเกมทบทวน (ครั้งแรก)",
    step1: "ขั้นที่ 1", step2: "ขั้นที่ 2", step3: "ขั้นที่ 3", step4: "ขั้นที่ 4", wokwi: "ลิงก์ Wokwi", tinkercad: "ลิงก์ Tinkercad",
    pretest: "แบบทดสอบก่อนเรียน", conclusion: "สรุป", helper: "การใช้ตัวช่วย", part1: "ต่อวงจรจริง", part2: "ผลการทดสอบ",
    extraTest: "ทดสอบเพิ่มเติม/ปรับปรุง", challenge: "โจทย์ท้าทาย", ideas: "แนวคิดต่อยอดสู่โครงงาน", selfEval: "ประเมินตนเอง",
    reflect: "สะท้อนคิด", video: "คลิปนำเสนอ", photo: "รูปวงจรจริง", revision_round: "แก้ไขงานครั้งที่", revised_parts: "ขั้นที่แก้ไข"
  };
  const HIDE_FIELDS = ["student_id", "email", "room", "no", "name", "verified", "quality", "auto_flags", "similar_to", "ai_score", "ai_detail", "ai_feedback", "review", "graded_at", "revised_from_row"];
  function aiBox(f) {
    if (!f || (!f.review && !f.ai_score)) return `<div class="td-aibox td-mut">🤖 ระบบยังไม่ได้ตรวจงานนี้ (ตรวจอัตโนมัติทุก 10 นาที)</div>`;
    const row = (label, v) => (v && v !== "-" ? `<div><b>${label}</b> ${esc(v)}</div>` : "");
    return `<div class="td-aibox">
      <div class="td-aihead">🤖 ผลตรวจเบื้องต้น ${f.ai_score !== undefined && f.ai_score !== "" ? `<b class="td-aiscore">${esc(f.ai_score)}/10</b>` : ""} ${aiChip(f.review)}</div>
      ${row("รายด้าน:", f.ai_detail)}${row("ข้อสังเกตจากระบบ:", f.auto_flags)}${row("คล้ายกับ:", f.similar_to)}
      ${f.ai_feedback ? `<div><b>คำแนะนำที่ร่างให้นักเรียน:</b> ${esc(f.ai_feedback)}</div>` : ""}
      ${f.quality ? (() => { try { const q = JSON.parse(f.quality); return q.paste && q.paste.n ? `<div><b>วางข้อความยาว:</b> ${q.paste.n} ครั้ง</div>` : ""; } catch (e) { return ""; } })() : ""}
    </div>`;
  }
  function reviseBox(gs, a) {
    const rv = (a && a.revise) || { used: 0, pending: null };
    if (rv.pending) return `<div class="td-rvbox"><b>✏️ ส่งกลับให้แก้ไขแล้ว (ครั้งที่ ${rv.pending.round} จาก ${REVISE_MAX})</b> · ${rv.pending.parts.map(partName).join(", ")} · ${fmtDate(rv.pending.at, true)}
      ${rv.pending.note ? `<div class="td-mut">💬 ${esc(rv.pending.note)}</div>` : ""}<div class="td-mut">รอนักเรียนส่งงานที่แก้ไข (ถ้าส่งกลับอีกครั้งตอนนี้ จะแทนที่คำขอเดิม)</div>${reviseForm(gs, a, rv)}</div>`;
    if (rv.used >= REVISE_MAX) return `<div class="td-rvbox td-mut">นักเรียนแก้ไขงานนี้ครบ ${REVISE_MAX} ครั้งแล้ว ส่งกลับเพิ่มไม่ได้ ให้คะแนนจากฉบับล่าสุด</div>`;
    return `<div class="td-rvbox"><b>✏️ ส่งกลับให้นักเรียนแก้ไข</b> <small class="td-mut">(แก้ไปแล้ว ${rv.used}/${REVISE_MAX} ครั้ง · ใช้คะแนนล่าสุด)</small>${reviseForm(gs, a, rv)}</div>`;
  }
  function reviseForm(gs, a, rv) {
    const pre = rv.pending ? rv.pending.parts : guessParts(gs.fields || {}, gs.act);
    const note = rv.pending ? rv.pending.note : (gs.fields && gs.fields.ai_feedback) || "";
    return `<form class="td-rvform" data-revform="1">
      <div class="td-rvparts">${revParts(gs.act).map(([k, l]) => `<label><input type="checkbox" name="part" value="${k}" ${pre.includes(k) ? "checked" : ""}> ${l}</label>`).join("")}</div>
      <label>คำแนะนำถึงนักเรียน (บอกว่าต้องแก้อะไร)<textarea name="rvnote" rows="3">${esc(note)}</textarea></label>
      <div class="td-gact"><button type="button" class="btn btn-outline" data-revsend="1">✏️ ส่งกลับให้แก้ไข</button><span class="td-msg" id="td-rvmsg"></span></div>
      ${!rv.pending && pre.length ? `<div class="td-mut" style="font-size:.85rem">ติ๊กไว้ให้ตามผลตรวจเบื้องต้นของระบบ ปรับได้</div>` : ""}
    </form>`;
  }
  async function reviseOne(form) {
    const gs = state.grade;
    const s = state.students.find((x) => x.id === gs.id);
    const msg = document.getElementById("td-rvmsg");
    const parts = [...form.querySelectorAll("input[name=part]:checked")].map((x) => x.value);
    if (!parts.length) { msg.textContent = "เลือกอย่างน้อย 1 ขั้นที่ต้องแก้"; return; }
    const note = form.rvnote.value.trim();
    if (!note) { msg.textContent = "เขียนคำแนะนำให้นักเรียนทราบว่าต้องแก้อะไร"; return; }
    const x = s.acts[gs.act];
    const d = await sendRevise([{ activity: gs.act, studentId: x.key, name: s.name, room: s.room, parts, note, s }], msg);
    if (!d) return;
    if (d.saved) { state.grade = null; render(); }
    else msg.textContent = "ส่งไม่ได้: " + ((d.skipped || []).join(", ") || "ไม่ทราบสาเหตุ");
  }
  function viewGrade() {
    const gs = state.grade;
    const s = state.students.find((x) => x.id === gs.id);
    const a = s && s.acts[gs.act];
    const label = (ACTS.find((x) => x[0] === gs.act) || [, gs.act])[1];
    const g0 = a && a.grade;
    const g = g0 && !needsGrade(a) ? g0 : null; // งานที่แก้แล้ว: เติมคะแนนจากผลตรวจใหม่ ไม่ใช้คะแนนเดิม
    let body = `<p>⏳ กำลังโหลดคำตอบ...</p>`;
    if (gs.error) body = `<div class="callout">${esc(gs.error)}</div>`;
    else if (gs.fields) {
      body = `<dl class="td-answers">${gs.order.filter((h) => gs.fields[h] && !HIDE_FIELDS.includes(h) && !/^gameR\d/.test(h)).map((h) => {
        const v = gs.fields[h];
        const val = h === "timestamp" ? fmtDate(v, true) : isGoodUrl(v) && !/\s/.test(v) ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v).replace(/\n/g, "<br>");
        const old = gs.prev && gs.prev[h] !== undefined && gs.prev[h] !== v ? gs.prev[h] : null;
        if (old !== null) return `<dt>${esc(FIELD_LABEL[h] || h)} <span class="td-chip td-chip-rev">แก้ไขแล้ว</span></dt><dd>${val}<details class="td-rvold"><summary>ดูคำตอบก่อนแก้</summary>${esc(old).replace(/\n/g, "<br>") || "(ว่าง)"}</details></dd>`;
        return `<dt>${esc(FIELD_LABEL[h] || h)}</dt><dd>${val}</dd>`;
      }).join("")}</dl>`;
    }
    return `<div class="td-modal-back" data-close="1"></div>
      <div class="td-modal" role="dialog" aria-modal="true" aria-label="ตรวจกิจกรรม">
        <button type="button" class="td-x" data-close="1" aria-label="ปิด">✕</button>
        <h3>ตรวจกิจกรรม ${esc(gs.act)} · ${esc(label)}</h3>
        <p class="td-mut">${s ? `ห้อง ${esc(s.room)} เลขที่ ${esc(s.no)} ${esc(s.name)}` : ""}${a ? ` · ส่ง ${a.n} ครั้ง (แสดงฉบับล่าสุด)` : ""} ${revTag(a)}</p>
        ${gs.fields ? aiBox(gs.fields) : ""}
        ${body}
        <form class="td-gradeform" data-gradeform="1">
          <label>คะแนน <input type="number" name="score" min="0" max="${GRADE_MAX}" step="0.5" value="${g && g.score !== "" ? esc(g.score) : gs.fields && gs.fields.ai_score !== undefined && gs.fields.ai_score !== "" ? esc(gs.fields.ai_score) : ""}" required> / ${GRADE_MAX}${!(g && g.score !== "") && gs.fields && gs.fields.ai_score ? ` <small class="td-mut">(เติมจากคะแนน AI แก้ได้)</small>` : ""}</label>
          <label>ข้อเสนอแนะถึงนักเรียน (ถ้ามี)<textarea name="note" rows="3">${g ? esc(g.note) : gs.fields && gs.fields.ai_feedback ? esc(gs.fields.ai_feedback) : ""}</textarea></label>
          ${g0 && !g ? `<p class="td-mut">คะแนนก่อนแก้ไข: ${esc(g0.score)}/${GRADE_MAX} (บันทึกใหม่จะเป็นคะแนนล่าสุดที่ใช้)</p>` : ""}
          ${g ? `<p class="td-mut">ตรวจล่าสุดโดย ${esc(g.by)} ${fmtDate(g.at, true)}</p>` : ""}
          <div class="td-gact"><button type="submit" class="btn btn-primary">💾 บันทึกผลตรวจ</button>
            <button type="button" class="btn btn-outline" data-next="1">บันทึกแล้วไปงานถัดไป →</button><span class="td-msg" id="td-gmsg"></span></div>
        </form>
        ${gs.fields ? reviseBox(gs, a) : ""}
        ${gs.history && gs.history.length ? `<div class="td-rvhist"><b>ประวัติการให้คะแนน</b> <small class="td-mut">(ใช้คะแนนล่าสุด)</small><ol>${gs.history.map((h) => `<li>${fmtDate(h.at, true)} · <b>${esc(h.score)}</b>/${esc(h.max || GRADE_MAX)} · ${esc(h.by)}</li>`).join("")}</ol></div>` : ""}
      </div>`;
  }
  async function openGrade(act, id) {
    state.grade = { act, id };
    state.open = null;
    render();
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) { state.grade.error = "การลงชื่อเข้าใช้หมดอายุ กรุณาปิดหน้าต่างนี้แล้วลงชื่อเข้าใช้อีกครั้ง"; render(); return; }
    const s = state.students.find((x) => x.id === id);
    const key = s && s.acts[act] ? s.acts[act].key : id;
    const d = await actGet({ action: "teacher_activity_detail", idToken: tok, activity: act, studentId: key });
    if (!state.grade || state.grade.act !== act || state.grade.id !== id) return;
    if (d && d.ok && d.found) {
      state.grade.fields = d.fields; state.grade.order = d.order;
      state.grade.prev = d.prev || null; state.grade.history = d.history || [];
      if (d.revise && s && s.acts[act]) s.acts[act].revise = d.revise;
    }
    else state.grade.error = d && d.ok ? "ไม่พบคำตอบในชีต" : "โหลดคำตอบไม่สำเร็จ" + (d && d.error ? " (" + d.error + ")" : "");
    render();
  }
  async function saveGrade(form, goNext) {
    const gs = state.grade;
    const s = state.students.find((x) => x.id === gs.id);
    const msg = document.getElementById("td-gmsg");
    const score = form.score.value.trim();
    if (score === "" || isNaN(Number(score)) || Number(score) < 0 || Number(score) > GRADE_MAX) { msg.textContent = "ใส่คะแนน 0–" + GRADE_MAX; return; }
    msg.textContent = "กำลังบันทึก...";
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) { msg.textContent = "การลงชื่อเข้าใช้หมดอายุ กรุณาลงชื่อเข้าใช้อีกครั้ง"; return; }
    const key = s.acts[gs.act] ? s.acts[gs.act].key : s.id;
    const d = await actPost({ action: "grade_activity", idToken: tok, activity: gs.act, studentId: key, name: s.name, room: s.room, score: Number(score), max: GRADE_MAX, note: form.note.value.trim() });
    if (!d || !d.ok) { msg.textContent = "บันทึกไม่สำเร็จ" + (d && d.error ? " (" + d.error + ")" : ""); return; }
    s.acts[gs.act].grade = { score: Number(score), max: GRADE_MAX, note: form.note.value.trim(), by: d.by, at: d.at };
    if (goNext) {
      const list = visible();
      let nxt = null;
      list.some((x) => ACTS.some(([a]) => { const r = x.acts[a]; if (needsGrade(r)) { nxt = [a, x.id]; return true; } return false; }));
      if (nxt) { openGrade(nxt[0], nxt[1]); return; }
    }
    state.grade = null;
    render();
  }

  /* ---------- CSV ---------- */
  function csv(kind) {
    const list = visible();
    let head = [], rows = [];
    const base = (s) => [s.room, s.no, s.id, s.name];
    const itemVal = (s, id) => (s.items[id] ? s.items[id].s + "/" + s.items[id].t + (s.items[id].p ? " ผ่าน" : "") : "");
    if (kind === "students") {
      head = ["ห้อง", "เลขที่", "รหัส", "ชื่อ", "เคลื่อนไหวล่าสุด", "เข้าแอป(ครั้ง)", "ทำแบบประเมิน(ครั้ง)", "หน่วย1 ผ่าน", "หน่วย2 ผ่าน", "กิจกรรม2.x ส่ง", "หน่วย3 ผ่าน", "กลุ่ม", "คะแนน", "ความคืบหน้า%", "สถานะ"];
      rows = list.map((s) => base(s).concat([s.lastAny, s.visits || 0, s.attempts || 0, s.u1, s.u2, s.actN, s.u3, s.group ? s.group.code : "", s.score, s.prog, { never: "ยังไม่เคยเข้า", idle: "ไม่เคลื่อนไหว>7วัน", ok: "ปกติ" }[s.status]]));
    } else if (kind === "unit1" || kind === "unit2" || kind === "unit3") {
      const U = UNITS[kind];
      head = ["ห้อง", "เลขที่", "รหัส", "ชื่อ"].concat(U.items.map((x) => x[1]));
      rows = list.map((s) => base(s).concat(U.items.map(([id]) => itemVal(s, id))));
    } else if (kind.indexOf("prepost-") === 0) {
      const uid = kind.slice(8);
      head = ["ห้อง", "เลขที่", "รหัส", "ชื่อ", "ก่อนเรียน", "ระหว่างเรียน (%)", "หลังเรียน (ครั้งแรก)", "หลังเรียน (สูงสุด)", "จำนวนครั้งหลังเรียน", "เต็ม", "ผลต่าง (ครั้งแรก)"];
      rows = list.map((s) => { const pp = (s.prepost && s.prepost[uid]) || {}; const d0 = duringOf(s, uid); return base(s).concat([pp.pre ? pp.pre.s : "", d0 ? d0.p : "", pp.post ? pp.post.s : "", pp.post ? pp.post.best : "", pp.post ? pp.post.n : "", (pp.post || pp.pre || {}).t || "", pp.pre && pp.post ? pp.post.s - pp.pre.s : ""]); });
    } else if (kind.indexOf("game-") === 0) {
      const G = GAMES.find((x) => x.id === kind.slice(5));
      head = ["ห้อง", "เลขที่", "รหัส", "ชื่อ"];
      G.levels.forEach(([p]) => { head = head.concat([p + " คะแนน", p + " เต็ม", p + " โบนัส", p + " เวลา (วินาที)", p + " วิธีเล่น", p + " ผล", p + " จำนวนรอบ"]); });
      rows = list.map((s) => G.levels.reduce((r, [p]) => { const x = gameLevel(s, G, p); return r.concat(x ? [x.s, x.t, x.b, x.sec, x.mode, x.res, x.n] : ["", "", "", "", "", "", ""]); }, base(s)));
    } else if (kind === "midterm" || kind === "midterm2") {
      head = ["ห้อง", "เลขที่", "รหัส", "ชื่อ", "ข้อสอบดิบ (/32)", "ข้อสอบหาร 2 (/16)", "คะแนนเพิ่ม (/4)", "รวมกลางภาค (/20)"];
      rows = list.map((s) => { const x = window.TDMidterm.scoreOf(s, kind); return base(s).concat([x.raw, x.exam, x.extra, x.total]); });
    } else if (kind === "attendance") {
      ({ head, rows } = window.TDAttendance.table());
    } else if (kind === "hot") {
      head = ["ห้อง", "เลขที่", "รหัส", "ชื่อ"];
      HOT_KEYS.map((k) => HOT_ADM[k].short).forEach((l) => { head = head.concat([l + " ชุด", l + " STM", l + " CTC", l + " PRB", l + " CRT", l + " วางข้อความ", l + " นาที"]); });
      rows = list.map((s) => { let r = base(s); HOT_KEYS.forEach((k) => { const x = hotOf(s, k); r = r.concat(x ? [x.set].concat([0, 1, 2, 3].map((i) => (x.lv && x.lv[i] != null ? x.lv[i] : "")), [x.pastes || 0, x.minutes || ""]) : ["", "", "", "", "", "", ""]); }); return r; });
    } else if (kind === "acts") {
      head = ["ห้อง", "เลขที่", "รหัส", "ชื่อ"].concat(ACTS.map(([a]) => a + " ส่ง"), ACTS.map(([a]) => a + " คะแนน"));
      rows = list.map((s) => base(s).concat(ACTS.map(([a]) => (s.acts[a] ? s.acts[a].at : "")), ACTS.map(([a]) => (s.acts[a] && s.acts[a].grade ? s.acts[a].grade.score : ""))));
    } else if (kind === "groups") {
      head = ["ห้อง", "รหัสกลุ่ม", "ชื่อกลุ่ม", "ชื่อโครงงาน", "สมาชิก"].concat(P_ITEMS.map((x) => x[1]), ["Logbook"]);
      rows = groupsVisible().map((g) => [normRoom(g.room), g.code, g.groupName, g.projectTitle, (g.members || []).map((m) => m.no + " " + m.name).join("; ")]
        .concat(P_ITEMS.map(([k]) => (P_STATUS[(g.items && g.items[k] && g.items[k].status) || ""] || P_STATUS[""])[0]), [(g.logbook || []).length]));
    }
    const text = "\ufeff" + [head].concat(rows).map((r) => r.map((v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    a.download = `CT-M4_${kind}_${state.room ? state.room.replace("/", "-") : "all"}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- แสดงผล ---------- */
  function render() {
    if (state.loading) { root.innerHTML = `<section class="td-card"><p>⏳ กำลังรวบรวมข้อมูลจากชีต (ชีตหลัก + ชีตคำตอบกิจกรรม + โครงงานกลุ่ม)...</p></section>`; return; }
    if (state.error === "login") { root.innerHTML = `<section class="td-card"><div class="callout">หน้านี้สำหรับครูผู้สอน กรุณา <a href="login.html?next=teacher-dashboard.html">ลงชื่อเข้าใช้ด้วยบัญชีครู</a></div></section>`; return; }
    if (state.error === "reauth") {
      root.innerHTML = `<section class="td-card"><h2>🔑 กรุณาลงชื่อเข้าใช้อีกครั้ง</h2><p>เพื่อความปลอดภัยของข้อมูลนักเรียน การลงชื่อเข้าใช้ของครูมีอายุ 1 ชั่วโมง กดปุ่มด้านล่างเพื่อต่ออายุ แล้วระบบจะโหลดรายงานให้ทันที</p><div id="td-reauth"></div><p class="td-mut">ถ้าไม่เห็นปุ่ม ให้ <a href="login.html?next=teacher-dashboard.html">ไปหน้าเข้าสู่ระบบ</a></p></section>`;
      window.SheetsSync.renderReauthButton(document.getElementById("td-reauth"), () => load());
      return;
    }
    if (state.error === "old_code") { root.innerHTML = `<section class="td-card"><div class="callout"><b>สคริปต์ของชีตหลัก (data-CT-M4) ยังเป็นรุ่นเก่า</b> ยังไม่มีคำสั่ง teacherReport — กรุณาวางโค้ด <code>app/google-apps-script/Code.gs</code> รุ่นใหม่ แล้ว Deploy → Manage deployments → New version</div></section>`; return; }
    if (state.error) { root.innerHTML = `<section class="td-card"><div class="callout">${state.error}</div><button class="btn btn-outline" data-reload="1" type="button">ลองใหม่</button></section>`; return; }
    const views = { overview: viewOverview, students: viewStudents, attendance: window.TDAttendance.view, "attendance-report": window.TDAttendanceReport.view, path: window.TDPath.view, unit1: viewUnit1, "unit1-test": () => prePostCard("unit1"), unit2: viewUnit2, "unit2-act": viewUnit2Acts, "unit2-test": () => prePostCard("unit2"), unit3: viewUnit3, "unit3-step": viewUnit3Steps, midterm: window.TDMidterm.view, hot: viewHot, hot3: viewHot, games: viewGames, queue: viewQueue };
    const q = queueCounts();
    window.CTStaffNav.sync(q.total);
    const cur = TAB_GROUPS.find((g) => g.tabs.some((t) => t[0] === state.tab));
    const badge = (tabs) => (q.total && tabs.some((t) => t[0] === "queue") ? ` <span class="td-badge">${q.total}</span>` : "");
    const open = state.open && state.students.find((s) => s.id === state.open);
    root.innerHTML = `
      ${state.warn.map((w) => `<div class="callout td-callout" role="alert">⚠️ ${w}</div>`).join("")}
      <div class="td-filters">
        <label>ห้อง <select data-room-select>
          <option value="">${state.R.teacher && state.R.teacher.rooms && state.R.teacher.rooms.length && state.R.teacher.role !== "admin" ? "ห้องที่สอน" : "ทุกห้อง"} (${state.rooms.length})</option>
          ${state.rooms.map((r) => `<option value="${esc(r)}" ${state.room === r ? "selected" : ""}>ม.${esc(r)}</option>`).join("")}</select></label>
        <label class="td-search">ค้นหา <input type="search" data-q value="${esc(state.q)}" placeholder="ชื่อ / เลขที่ / รหัส"></label>
        ${state.R.teacher && state.R.teacher.rooms && state.R.teacher.rooms.length && state.R.teacher.role !== "admin" ? `<span class="td-mut" title="กำหนดในแท็บ Teachers คอลัมน์ rooms">👩‍🏫 แสดงเฉพาะห้องที่ครูสอน</span>` : ""}
        <span class="td-mut td-upd">ข้อมูล ณ ${fmtDate(state.R.generatedAt, true)} <button type="button" class="td-link" data-reload="1">⟳ โหลดใหม่</button></span>
      </div>
      <nav class="td-cats" aria-label="หมวดของการจัดการสำหรับครู">${TAB_GROUPS.map((g) => `<button type="button" class="td-cat ${g === cur ? "on" : ""}" ${g === cur ? 'aria-current="true"' : ""} data-tab="${g.tabs[0][0]}" style="--c:${g.color}">
        <span class="td-cat-icon" aria-hidden="true">${g.icon}</span><span class="td-cat-text"><b>${g.title}${badge(g.tabs)}</b><small>${g.sub}</small></span></button>`).join("")}</nav>
      ${cur.tabs.length > 1 ? `<div class="td-tabs td-subtabs" role="tablist" aria-label="${cur.title}" style="--c:${cur.color}">${cur.tabs.map((t) => `<button type="button" role="tab" class="td-tab ${state.tab === t[0] ? "on" : ""}" aria-selected="${state.tab === t[0]}" data-tab="${t[0]}">${t[1]}${badge([t])}</button>`).join("")}</div>` : ""}
      <div class="td-view">${views[state.tab]()}</div>
      ${open ? viewStudentDetail(open) : ""}
      ${state.grade ? viewGrade() : ""}`;
  }

  function setTab(k) {
    if (!TABS.some((t) => t[0] === k)) k = "overview";
    state.tab = k;
    if (location.hash !== "#" + k) history.replaceState(null, "", "#" + k);
    window.CTStaffNav.sync();
    render();
  }
  window.addEventListener("hashchange", () => setTab((location.hash || "").slice(1)));

  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (t) { setTab(t.dataset.tab); return; }
    const r = e.target.closest("[data-room]");
    if (r) { state.room = r.dataset.room; try { sessionStorage.setItem("td_room", state.room); } catch (_) {} setTab("students"); return; }
    const hg = e.target.closest("[data-hotgate]");
    if (hg) { const [rm, kind, op] = hg.dataset.hotgate.split("|"); setHotGate(rm, kind, op === "1"); return; }
    const hgr = e.target.closest("[data-hotgrade]");
    if (hgr) { state.hotg = hgr.dataset.hotgrade.split("|"); render(); return; }
    if (e.target.closest("[data-hotclose]")) { state.hotg = null; render(); return; }
    if (e.target.closest("[data-hotnext]")) { saveHot(e.target.closest("form"), true); return; }
    if (e.target.closest("[data-bulkai]")) { bulkConfirmAI(); return; }
    if (e.target.closest("[data-bulkrev]")) { bulkRevise(); return; }
    if (e.target.closest("[data-revsend]")) { reviseOne(e.target.closest("form")); return; }
    const g = e.target.closest("[data-grade]");
    if (g) { const [act, id] = g.dataset.grade.split("|"); openGrade(act, id); return; }
    const o = e.target.closest("[data-open]");
    if (o && !e.target.closest("a")) { state.open = o.dataset.open; render(); return; }
    if (e.target.closest("[data-close]")) { state.open = null; state.grade = null; render(); return; }
    const c = e.target.closest("[data-csv]");
    if (c) { csv(c.dataset.csv); return; }
    if (e.target.closest("[data-reload]")) { load(); return; }
    const nx = e.target.closest("[data-next]");
    if (nx) { saveGrade(nx.closest("form"), true); }
  });
  root.addEventListener("submit", (e) => {
    const hf = e.target.closest("[data-hotform]");
    if (hf) { e.preventDefault(); saveHot(hf, false); return; }
    const f = e.target.closest("[data-gradeform]");
    if (f) { e.preventDefault(); saveGrade(f, false); }
    if (e.target.closest("[data-revform]")) { e.preventDefault(); reviseOne(e.target.closest("[data-revform]")); }
  });
  root.addEventListener("change", (e) => {
    if (e.target.matches("[data-room-select]")) { state.room = e.target.value; try { sessionStorage.setItem("td_room", state.room); } catch (_) {} render(); }
    if (e.target.matches("[data-sort]")) { state.sort = e.target.value; render(); }
  });
  let qTimer = null;
  root.addEventListener("input", (e) => {
    if (!e.target.matches("[data-q]")) return;
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      state.q = e.target.value;
      render();
      const inp = root.querySelector("[data-q]");
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }, 250);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && (state.open || state.grade || state.hotg)) { state.open = null; state.grade = null; state.hotg = null; render(); } });

  window.TDAttendance.init({ root, state, visible, render });
  window.TDAttendanceReport.init({ root, state, visible, render });
  window.TDMidterm.init({ root, state, visible, render });
  window.TDPath.init({ root, state, visible, render });
  state.tab = TABS.some((t) => t[0] === (location.hash || "").slice(1)) ? location.hash.slice(1) : "overview";
  load();
})();
