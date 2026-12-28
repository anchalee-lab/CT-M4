/* ==========================================================================
   แผนที่ภารกิจ + แบดจ์ + XP + การ์ด "ทำต่อจากที่ค้างไว้" (หน้าหลัก)
   - อ่านความคืบหน้าจาก StudentStore (Checklist / แบบทดสอบท้ายหน่วย)
     และ ActivitySync (กิจกรรม 2.x#n ทั้งในเครื่องและที่ส่งขึ้นชีตแล้ว)
   - ห้องทดลองจำลอง Arduino เก็บภารกิจที่ผ่านใน localStorage "ct_m4_sim_v1"
   ========================================================================== */
(function () {
  "use strict";

  const SIM_KEY = "ct_m4_sim_v1";
  const SEEN_BADGES_KEY = "ct_m4_seen_badges_v1";

  const ZONES = [
    {
      id: "unit1", icon: "📘", title: "หน่วยที่ 1 แนวคิดเชิงคำนวณ", color: "#2563eb",
      nodes: [
        { type: "check", id: "u1-c1", label: "1.1", title: "ความหมายและความสำคัญ", href: "unit1-1-meaning.html" },
        { type: "check", id: "u1-c2", label: "1.2", title: "4 องค์ประกอบหลัก", href: "unit1-2-four-pillars.html" },
        { type: "check", id: "u1-c5", label: "1.3", title: "การแยกส่วนและการย่อยปัญหา", href: "unit1-3-decomposition.html" },
        { type: "check", id: "u1-c3", label: "1.4", title: "การคิดเชิงนามธรรม", href: "unit1-4-abstraction.html" },
        { type: "check", id: "u1-c6", label: "1.5", title: "การหารูปแบบ", href: "unit1-5-pattern-recognition.html" },
        { type: "check", id: "u1-c7", label: "1.6", title: "อัลกอริทึม", href: "unit1-6-algorithm.html" },
        { type: "check", id: "u1-c4", label: "1.7", title: "กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ", href: "unit1-7-case-study.html" },
        { type: "quiz", unit: "unit1", label: "🏆", title: "1.8 แบบทดสอบท้ายหน่วย", href: "unit1-8-unit-test.html", boss: true }
      ]
    },
    {
      id: "unit2", icon: "📗", title: "หน่วยที่ 2 อัลกอริทึม", color: "#059669",
      nodes: [
        { type: "check", id: "u2-c1", label: "2.1", title: "กระบวนการแก้ปัญหา & IPO", href: "unit2-1-problem-solving-ipo.html" },
        { type: "check", id: "u2-c2", label: "2.2", title: "รหัสลำลอง", href: "unit2-2-pseudocode.html" },
        { type: "check", id: "u2-c3", label: "2.3", title: "ผังงาน", href: "unit2-3-flowchart.html" },
        { type: "sim", label: "🔬", title: "ห้องทดลอง Arduino จำลอง", href: "arduino-lab.html", need: 2 },
        { type: "act", act: "2.1#1", label: "💡1", title: "2.4.1 ส่องสว่างอัตโนมัติ ครั้งที่ 1", href: "activity-2-1-1.html" },
        { type: "act", act: "2.1#2", label: "💡2", title: "2.4.1 ส่องสว่างอัตโนมัติ ครั้งที่ 2", href: "activity-2-1-2.html" },
        { type: "act", act: "2.2#1", label: "🌡️1", title: "2.4.2 แจ้งเตือนอุณหภูมิห้องเรียน ครั้งที่ 1", href: "activity-2-2-1.html" },
        { type: "act", act: "2.2#2", label: "🌡️2", title: "2.4.2 แจ้งเตือนอุณหภูมิห้องเรียน ครั้งที่ 2", href: "activity-2-2-2.html" },
        { type: "act", act: "2.3#1", label: "🚨1", title: "2.4.3 แจ้งเตือนพื้นที่อันตราย ครั้งที่ 1", href: "activity-2-3-1.html" },
        { type: "act", act: "2.3#2", label: "🚨2", title: "2.4.3 แจ้งเตือนพื้นที่อันตราย ครั้งที่ 2", href: "activity-2-3-2.html" },
        { type: "act", act: "2.4#1", label: "🚗1", title: "2.4.4 ช่วยจอดรถในพื้นที่จำกัด ครั้งที่ 1", href: "activity-2-4-1.html" },
        { type: "act", act: "2.4#2", label: "🚗2", title: "2.4.4 ช่วยจอดรถในพื้นที่จำกัด ครั้งที่ 2", href: "activity-2-4-2.html" },
        { type: "quiz", unit: "unit2", label: "🏆", title: "2.5 แบบทดสอบท้ายหน่วย", href: "unit2-5-unit-test.html", boss: true }
      ]
    },
    {
      id: "unit3", icon: "📙", title: "หน่วยที่ 3 พัฒนาโครงงาน", color: "#d97706",
      nodes: [
        { type: "check", id: "u3-c1", label: "ข.1", title: "ขั้นที่ 1 ระบุปัญหา", href: "unit3-step1-identify-problem.html" },
        { type: "check", id: "u3-c2", label: "ข.2", title: "ขั้นที่ 2 รวบรวมข้อมูลและแนวคิด", href: "unit3-step2-gather-ideas.html" },
        { type: "check", id: "u3-c3", label: "ข.4", title: "ขั้นที่ 3–4 ออกแบบ วางแผน และดำเนินการ", href: "unit3-step4-plan-build.html" },
        { type: "check", id: "u3-c4", label: "ข.6", title: "ขั้นที่ 5–6 ทดสอบ ปรับปรุง และนำเสนอ", href: "unit3-step6-present.html" },
        { type: "quiz", unit: "unit3", label: "🏆", title: "แบบทดสอบท้ายหน่วยที่ 3", href: "unit3-project-development.html#unit-quiz", boss: true }
      ]
    }
  ];

  const XP = { check: 100, quiz: 150, quizPerfect: 50, act: 200, sim: 150 };

  const LEVELS = [
    { min: 0, name: "นักสำรวจมือใหม่", icon: "🌱" },
    { min: 300, name: "นักแยกปัญหา", icon: "🧩" },
    { min: 700, name: "นักคิดเชิงระบบ", icon: "🧠" },
    { min: 1200, name: "นักออกแบบอัลกอริทึม", icon: "🪜" },
    { min: 1800, name: "วิศวกรสมองกลฝังตัว", icon: "🤖" },
    { min: 2500, name: "นักพัฒนาโครงงาน", icon: "🚀" }
  ];

  function readJSON(key, fb) {
    try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fb : v; } catch (_) { return fb; }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function simMissionsDone() {
    const all = readJSON(SIM_KEY, {}) || {};
    let n = 0;
    Object.keys(all).forEach((sc) => { Object.keys(all[sc] || {}).forEach((m) => { if (all[sc][m]) n++; }); });
    return n;
  }

  function getContext(serverActs) {
    const S = window.StudentStore;
    const st = S ? S.getActiveStudent() : null;
    const loggedIn = Boolean(st && st.id !== S.GUEST_ID && st.email);
    const teacher = (function () {
      const t = readJSON("ct_m4_teacher_session", null);
      return t && (t.role === "teacher" || t.role === "admin") ? t : null;
    })();
    const A = window.ActivitySync;
    const localActs = loggedIn && A ? A.getProgress() : {};
    return { st: loggedIn ? st : null, loggedIn, teacher, localActs: localActs || {}, serverActs: serverActs || {} };
  }

  function nodeStatus(node, ctx) {
    if (node.type === "soon") return "soon";
    if (!ctx.st) return "todo";
    const st = ctx.st;
    if (node.type === "check") return st.checklist && st.checklist[node.id] && st.checklist[node.id].passed ? "done" : "todo";
    if (node.type === "quiz") return st.unitQuiz && st.unitQuiz[node.unit] && st.unitQuiz[node.unit].passed ? "done" : "todo";
    if (node.type === "act") return (ctx.localActs[node.act] && ctx.localActs[node.act].submitted) || ctx.serverActs[node.act] ? "done" : "todo";
    if (node.type === "sim") return simMissionsDone() >= node.need ? "done" : "todo";
    return "todo";
  }

  function computeXP(ctx) {
    let xp = 0;
    ZONES.forEach((z) => z.nodes.forEach((n) => {
      if (nodeStatus(n, ctx) !== "done") return;
      if (n.type === "quiz") {
        xp += XP.quiz;
        const q = ctx.st.unitQuiz[n.unit];
        if (q && q.total && q.score >= q.total) xp += XP.quizPerfect;
      } else {
        xp += XP[n.type] || 0;
      }
    }));
    return xp;
  }

  function levelOf(xp) {
    let i = 0;
    LEVELS.forEach((l, idx) => { if (xp >= l.min) i = idx; });
    const cur = LEVELS[i];
    const next = LEVELS[i + 1] || null;
    const pct = next ? Math.round(((xp - cur.min) / (next.min - cur.min)) * 100) : 100;
    return { idx: i + 1, cur, next, pct };
  }

  function badgeList(ctx) {
    const st = ctx.st;
    const chk = (id) => Boolean(st && st.checklist && st.checklist[id] && st.checklist[id].passed);
    const quiz = (u) => Boolean(st && st.unitQuiz && st.unitQuiz[u] && st.unitQuiz[u].passed);
    const perfect = Boolean(st && st.unitQuiz && Object.keys(st.unitQuiz).some((u) => {
      const q = st.unitQuiz[u]; return q && q.total && q.score >= q.total;
    }));
    const act = (a) => Boolean(st && ((ctx.localActs[a] && ctx.localActs[a].submitted) || ctx.serverActs[a]));
    return [
      { id: "decomp", icon: "🧩", name: "นักแยกส่วน", how: "ผ่านบท 1.3", got: chk("u1-c5") },
      { id: "abstract", icon: "🔍", name: "นักคิดนามธรรม", how: "ผ่านบท 1.4", got: chk("u1-c3") },
      { id: "pattern", icon: "🔁", name: "นักล่ารูปแบบ", how: "ผ่านบท 1.5", got: chk("u1-c6") },
      { id: "algo", icon: "🪜", name: "สถาปนิกอัลกอริทึม", how: "ผ่านบท 1.6", got: chk("u1-c7") },
      { id: "unit1", icon: "🏆", name: "พิชิตหน่วยที่ 1", how: "ผ่านแบบทดสอบท้ายหน่วยที่ 1", got: quiz("unit1") },
      { id: "perfect", icon: "⭐", name: "เต็มร้อย", how: "ได้คะแนนเต็มแบบทดสอบท้ายหน่วย", got: perfect },
      { id: "flow", icon: "🔀", name: "นักเขียนผังงาน", how: "ผ่านบท 2.2 และ 2.3", got: chk("u2-c2") && chk("u2-c3") },
      { id: "sim", icon: "🔬", name: "นักทดลองวงจร", how: "ผ่านภารกิจห้องทดลองจำลอง 4 ภารกิจ", got: Boolean(st) && simMissionsDone() >= 4 },
      { id: "light", icon: "💡", name: "วิศวกรแสงอัตโนมัติ", how: "ส่งกิจกรรม 2.4.1 ครบ 2 ครั้ง", got: act("2.1#1") && act("2.1#2") },
      { id: "unit2", icon: "🤖", name: "พิชิตหน่วยที่ 2", how: "ผ่านแบบทดสอบท้ายหน่วยที่ 2", got: quiz("unit2") },
      { id: "project", icon: "🚀", name: "นักพัฒนาโครงงาน", how: "ผ่านทุกบทของหน่วยที่ 3", got: ["u3-c1", "u3-c2", "u3-c3", "u3-c4"].every(chk) }
    ];
  }

  function nextNode(ctx) {
    const all = [].concat(...ZONES.map((z) => z.nodes.map((node) => ({ zone: z, node }))));
    const first = all.find((x) => x.node.type !== "soon" && nodeStatus(x.node, ctx) !== "done") || null;
    // ระบบเปิดทีละกิจกรรม: พาไปกิจกรรมที่เปิดอยู่จริง รวมแบบทดสอบก่อนเรียนซึ่งไม่มีในแผนที่ (ห้องทดลองไม่อยู่ในลำดับ)
    const p = ctx.st && first && first.node.type !== "sim" && window.CTPath ? window.CTPath.next() : null;
    if (!p) return first;
    return all.find((x) => x.node.href.split("#")[0] === p.href.split("#")[0]) ||
      { zone: ZONES.find((z) => z.id === p.unit), node: { type: p.type, title: p.title, href: p.href } };
  }

  function render(serverActs) {
    const host = document.getElementById("quest-map");
    if (!host) return;
    const ctx = getContext(serverActs);
    const xp = computeXP(ctx);
    const lv = levelOf(xp);
    const badges = badgeList(ctx);
    const next = nextNode(ctx);
    let markedCurrent = false;

    // การ์ดทำต่อ
    let cont;
    if (ctx.teacher && !ctx.st) {
      cont = `<div class="quest-continue is-teacher"><div class="qc-icon">👩‍🏫</div><div class="qc-body">
        <div class="qc-kicker">มุมมองครู</div><div class="qc-title">แผนที่ภารกิจที่นักเรียนจะเห็น</div>
        <div class="qc-sub">เมื่อนักเรียนเข้าสู่ระบบ ด่านที่ผ่านแล้วจะเป็นสีเขียว และมีปุ่มพาไปบทถัดไปที่ยังไม่ได้ทำ</div></div></div>`;
    } else if (!ctx.st) {
      cont = `<div class="quest-continue"><div class="qc-icon">🔑</div><div class="qc-body">
        <div class="qc-kicker">เริ่มภารกิจ</div><div class="qc-title">เข้าสู่ระบบเพื่อเก็บ XP และแบดจ์</div>
        <div class="qc-sub">ใช้บัญชี @hatyaiwit.ac.th ของตนเอง ระบบจะจำว่าเรียนถึงไหนแล้ว</div></div>
        <a class="btn btn-primary qc-btn" href="login.html?next=index.html%23quest">เข้าสู่ระบบ →</a></div>`;
    } else if (next) {
      cont = `<div class="quest-continue"><div class="qc-icon">${next.node.type === "act" ? "🛠️" : next.node.boss ? "🏆" : "▶️"}</div><div class="qc-body">
        <div class="qc-kicker">ทำต่อจากที่ค้างไว้ · ${esc(next.zone.title)}</div>
        <div class="qc-title">${esc(next.node.type === "check" ? next.node.label + " " + next.node.title : next.node.title)}</div>
        <div class="qc-sub">${next.node.type === "pre" ? "ส่งแล้วบทเรียนแรกของหน่วยจะเปิดให้ทำ" : `ผ่านด่านนี้รับ +${XP[next.node.type]} XP`}</div></div>
        <a class="btn btn-primary qc-btn" href="${esc(next.node.href)}">ไปต่อเลย →</a></div>`;
    } else {
      cont = `<div class="quest-continue is-complete"><div class="qc-icon">🎉</div><div class="qc-body">
        <div class="qc-kicker">ยอดเยี่ยม!</div><div class="qc-title">ผ่านทุกด่านที่เปิดอยู่แล้ว</div>
        <div class="qc-sub">รอกิจกรรมใหม่จากครู หรือกลับไปทบทวนบทที่ชอบได้เลย</div></div></div>`;
    }

    const name = ctx.st ? esc(ctx.st.name) : "นักเรียน";
    const levelBox = `<div class="quest-level">
        <div class="ql-badge" aria-hidden="true">${lv.cur.icon}</div>
        <div class="ql-body">
          <div class="ql-top"><span class="ql-name">ระดับ ${lv.idx} · ${esc(lv.cur.name)}</span><span class="ql-xp"><strong>${xp.toLocaleString("th-TH")}</strong> XP</span></div>
          <div class="ql-track" role="progressbar" aria-label="ความก้าวหน้าสู่ระดับถัดไป" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${lv.pct}"><div class="ql-fill" style="width:${lv.pct}%"></div></div>
          <div class="ql-next">${lv.next ? `อีก ${(lv.next.min - xp).toLocaleString("th-TH")} XP จะเป็น ${lv.next.icon} ${esc(lv.next.name)}` : "ระดับสูงสุดแล้ว เก่งมาก!"}</div>
        </div></div>`;

    const zonesHtml = ZONES.map((z) => {
      const done = z.nodes.filter((n) => nodeStatus(n, ctx) === "done").length;
      const total = z.nodes.filter((n) => n.type !== "soon").length;
      const nodes = z.nodes.map((n) => {
        let s = nodeStatus(n, ctx);
        if (s === "todo" && ctx.st && !markedCurrent && next && next.node === n) { s = "current"; markedCurrent = true; }
        const cls = `qn qn-${s}${n.boss ? " qn-boss" : ""}`;
        const inner = `<span class="qn-dot">${s === "done" ? "✓" : s === "soon" ? "🔒" : esc(n.label)}</span><span class="qn-title">${esc(n.title)}</span>`;
        const tip = s === "soon" ? "เร็ว ๆ นี้" : s === "done" ? "ผ่านแล้ว" : s === "current" ? "ด่านถัดไป" : "ยังไม่ผ่าน";
        return n.href && s !== "soon"
          ? `<a class="${cls}" href="${esc(n.href)}" title="${esc(n.title)} · ${tip}">${inner}</a>`
          : `<span class="${cls}" title="${esc(n.title)} · ${tip}">${inner}</span>`;
      }).join("");
      return `<div class="quest-zone" style="--zone:${z.color}">
        <div class="qz-head"><span class="qz-title">${z.icon} ${esc(z.title)}</span><span class="qz-count">${done}/${total} ด่าน</span></div>
        <div class="qz-path">${nodes}</div></div>`;
    }).join("");

    const got = badges.filter((b) => b.got).length;
    const badgesHtml = `<div class="quest-badges">
      <div class="qb-head"><h3>แบดจ์ของฉัน</h3><span>${got}/${badges.length}</span></div>
      <div class="qb-grid">${badges.map((b) => `<div class="qb ${b.got ? "qb-got" : ""}" title="${esc(b.how)}">
        <div class="qb-icon">${b.icon}</div><div class="qb-name">${esc(b.name)}</div><div class="qb-how">${b.got ? "ได้รับแล้ว" : esc(b.how)}</div></div>`).join("")}</div></div>`;

    host.innerHTML = `
      <div class="quest-head">
        <div><span class="section-kicker">แผนที่ภารกิจ</span><h2>เส้นทางการเรียนของ ${name}</h2></div>
        ${levelBox}
      </div>
      ${cont}
      <div class="quest-zones">${zonesHtml}</div>
      ${badgesHtml}
      <div class="quest-rooms" id="quest-rooms"></div>
      <p class="quest-note">XP: ผ่านบทเรียน +${XP.check} · ผ่านแบบทดสอบท้ายหน่วย +${XP.quiz} (เต็ม +${XP.quizPerfect}) · ส่งกิจกรรม +${XP.act} · ห้องทดลองจำลอง +${XP.sim}</p>`;

    if (window.CTPath) window.CTPath.decorate();
    if (ctx.st) celebrateNew(badges, ctx.st.id);
    renderRooms(ctx);
  }

  /* ---------------- (5) ความคืบหน้าเฉลี่ยของแต่ละห้อง (ไม่ระบุชื่อ) ---------------- */
  let roomCache = null;
  function renderRooms(ctx) {
    const host = document.getElementById("quest-rooms");
    if (!host) return;
    if (!roomCache || !roomCache.rooms || !roomCache.rooms.length) { host.innerHTML = ""; return; }
    const norm = (r) => String(r || "").replace(/[^0-9/]/g, "");
    const mine = ctx.st ? norm(ctx.st.room) : "";
    const rows = roomCache.rooms.slice().sort((a, b) => b.avgPct - a.avgPct);
    const top = rows[0] ? rows[0].avgPct : 0;
    host.innerHTML = `<div class="qr-head"><h3>🏁 ความคืบหน้าของแต่ละห้อง</h3><span>เฉลี่ยจากนักเรียนทุกคนในห้อง ไม่แสดงชื่อรายคน</span></div>
      <ol class="qr-list">${rows.map((r, i) => `<li class="qr-row ${norm(r.room) === mine ? "mine" : ""}">
        <span class="qr-rank">${i === 0 && r.avgPct > 0 ? "🥇" : i === 1 && r.avgPct > 0 ? "🥈" : i === 2 && r.avgPct > 0 ? "🥉" : i + 1}</span>
        <span class="qr-room">ม.${esc(r.room)}${norm(r.room) === mine ? " <em>ห้องของฉัน</em>" : ""}</span>
        <span class="qr-track"><span class="qr-fill" style="width:${Math.max(2, r.avgPct)}%"></span></span>
        <span class="qr-pct">${r.avgPct}%</span>
        <span class="qr-active">${r.active}/${r.students} คนเริ่มเรียนแล้ว</span></li>`).join("")}</ol>
      ${mine && rows.length && top > 0 ? `<p class="qr-cheer">${(() => {
        const m = rows.find((r) => norm(r.room) === mine);
        if (!m) return "";
        if (m.avgPct >= top) return "ห้องของเรานำอยู่! รักษาตำแหน่งไว้นะ 💪";
        return `ห้องของเราตามห้องที่นำอยู่ ${top - m.avgPct}% ช่วยกันผ่านบทเรียนเพิ่มอีกนิด แซงได้แน่นอน 🚀`;
      })()}</p>` : ""}`;
  }

  async function loadRooms() {
    if (!window.SheetsSync || !window.SheetsSync.apiGet) return;
    const r = await window.SheetsSync.apiGet("roomStats");
    if (r && r.ok && Array.isArray(r.rooms)) {
      roomCache = r;
      renderRooms(getContext(serverCache));
    }
  }

  function celebrateNew(badges, sid) {
    const seenAll = readJSON(SEEN_BADGES_KEY, {}) || {};
    const firstTime = !seenAll[sid];
    const seen = seenAll[sid] || [];
    const fresh = badges.filter((b) => b.got && seen.indexOf(b.id) === -1);
    seenAll[sid] = badges.filter((b) => b.got).map((b) => b.id);
    try { localStorage.setItem(SEEN_BADGES_KEY, JSON.stringify(seenAll)); } catch (_) {}
    if (firstTime || !fresh.length) return;
    if (window.CTBuddy) window.CTBuddy.confetti();
    const toast = document.createElement("div");
    toast.className = "quest-toast";
    toast.setAttribute("role", "status");
    toast.innerHTML = `<div class="qt-icon">${fresh[0].icon}</div><div><strong>ได้รับแบดจ์ใหม่!</strong><br>${fresh.map((b) => esc(b.name)).join(", ")}</div>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 50);
    setTimeout(() => { toast.classList.remove("show"); setTimeout(() => toast.remove(), 400); }, 5000);
  }

  let serverCache = null;
  async function init() {
    if (!document.getElementById("quest-map")) return;
    render(serverCache);
    loadRooms();
    const A = window.ActivitySync;
    const u = A && A.getUser && A.getUser();
    if (u && A.fetchStatus) {
      const sv = await A.fetchStatus(u.id);
      if (sv) { serverCache = sv; render(serverCache); }
    }
  }

  document.addEventListener("DOMContentLoaded", init);
  window.addEventListener("ct:studentchange", () => render(serverCache));
  window.addEventListener("ct:pathchange", () => render(serverCache));
  window.CTQuest = {
    render: () => render(serverCache), ZONES, simMissionsDone,
    next: () => {
      const n = nextNode(getContext(serverCache));
      return n ? (n.node.type === "check" ? n.node.label + " " + n.node.title : n.node.title) : "";
    }
  };
})();
