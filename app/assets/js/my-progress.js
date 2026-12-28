/* ==========================================================================
   รายงานความก้าวหน้าของฉัน (my-progress.html) — ครูสั่ง 2026-12-28 นักเรียนดูเอง
   3 ส่วน: การเข้าร่วมชั้นเรียน · การทำกิจกรรม · คะแนนแต่ละหน่วยการเรียนรู้
   - แสดงข้อมูลในเครื่องทันที แล้วเติมข้อมูลจากชีต
   - Code.gs myProgress ใช้ Google ID token จึงเปิดดูของคนอื่นด้วยอีเมลหรือรหัสไม่ได้
   - คะแนนกลางภาคแสดงเฉพาะเมื่อครูเปิดให้ห้องนั้น (สคริปต์ไม่ส่งคะแนนที่ยังปิดอยู่มาเลย)
   ========================================================================== */
(function () {
  "use strict";
  const root = document.getElementById("mp-app");
  if (!root) return;
  const SS = window.SheetsSync, Store = window.StudentStore, Act = window.ActivitySync;
  const MIN_RATE = 80; // เท่ากับหน้าเช็คชื่อของครู (teacher-attendance.js)
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => String(Math.round(n * 100) / 100);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const day = (v) => {
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? v + "T12:00:00+07:00" : v);
    return isNaN(d) ? "" : d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit", timeZone: "Asia/Bangkok" });
  };
  const chip = (cls, text) => `<span class="td-chip ${cls}">${text}</span>`;
  const meter = (p) => `<div class="mp-meter" aria-hidden="true"><span style="width:${Math.max(0, Math.min(100, p))}%"></span></div>`;
  const row = (title, sub, score, status, note) => `<li><div>${title}${sub ? `<small>${sub}</small>` : ""}</div><span class="mp-score">${score}</span>${status}${note ? `<div class="mp-note">${note}</div>` : ""}</li>`;

  const ZONES = window.CTQuest.ZONES;
  const ACTS = ZONES.find((z) => z.id === "unit2").nodes.filter((n) => n.type === "act");
  const HOT_NAMES = [["unit1", "pre", "ก่อนเรียน"], ["unit1", "post", "หลังเรียนหน่วยที่ 1"], ["unit3", "post", "หลังเรียนหน่วยที่ 3"]];
  const HOT_DIMS = ["การคิดเชิงระบบ", "การคิดอย่างมีวิจารณญาณ", "การแก้ปัญหา", "การคิดสร้างสรรค์"];
  const HOT_LEVELS = { 6: "ต่ำกว่า 7", 7: "7 เริ่มต้น", 8: "8 กำลังพัฒนา", 9: "9 สามารถ", 10: "10 เหนือความคาดหวัง" };
  const PROJECT = [["proposal", "ข้อเสนอโครงร่างโครงงาน"], ["build", "ชิ้นงาน"], ["clip", "คลิปสาธิตการทำงานของชิ้นงาน"], ["report", "รายงาน 5 บท"], ["expo", "นำเสนอในนิทรรศการ"]];
  const PROJECT_STATUS = { "": ["mp-none", "ยังไม่ส่ง"], draft: ["mp-none", "บันทึกร่างแล้ว"], submitted: ["td-c-wait", "⏳ รอครูตรวจ"], approved: ["td-chip-ok", "✓ ผ่านแล้ว"], revise: ["td-chip-warn", "✏️ ให้แก้ไข"] };
  const GAME_NAMES = { "Crossword": ["🧩 Crossword", "../crossword/"], "นักสืบแยกปัญหา": ["🕵️ นักสืบแยกปัญหา", "detective-game.html"], "ถอดรหัสรูปแบบ": ["🔐 ถอดรหัสรูปแบบ", "pattern-game.html"], "ผังงานต่อให้ครบ": ["🧭 ผังงานต่อให้ครบ", "flowchart-game.html"], "หาบั๊กให้เจอ": ["🐞 หาบั๊กให้เจอ", "debug-game.html"], "พา Kamome กลับรัง": ["🐦 พา Kamome กลับรัง", "kamome-game.html"], "นักประดิษฐ์จับคู่": ["🛠️ นักประดิษฐ์จับคู่", "inventor-game.html"] };
  const LEAVE = ["ลาป่วย", "ลากิจ", "ลา"];

  /* srv: undefined = กำลังโหลด, null = โหลดไม่สำเร็จ, "signin" = ต้องยืนยันตัวตน, "old" = สคริปต์ยังไม่รองรับ, object = ข้อมูล
     acts/group: undefined = กำลังโหลด, null = โหลดไม่สำเร็จ */
  const state = { st: null, srv: undefined, acts: undefined, group: undefined, sample: false };
  const srv = () => (state.srv && typeof state.srv === "object" ? state.srv : null);

  /* ---------- รวมคะแนนในเครื่องกับในชีต (ใช้คะแนนที่ดีที่สุด) ---------- */
  function itemOf(node) {
    const st = state.st;
    const l = node.type === "quiz" ? (st.unitQuiz || {})[node.unit] : (st.checklist || {})[node.id];
    const s = srv() && srv().items && srv().items[node.type === "quiz" ? "quiz-" + node.unit : node.id];
    if (!l && !s) return null;
    const a = l ? { s: l.score, t: l.total, p: l.passed, n: l.attempts || 0 } : { s: -1, t: 0, p: false, n: 0 };
    const b = s || { s: -1, t: 0, p: false, n: 0 };
    const best = b.s > a.s ? b : a;
    return { s: best.s, t: best.t, p: a.p || b.p, n: Math.max(a.n, b.n) };
  }
  const lessons = (z) => z.nodes.filter((n) => n.type === "check" || n.type === "quiz");
  // บท 1.x/2.x ใส่เลขบทนำหน้า ส่วนหน่วยที่ 3 ชื่อมีเลขขั้นอยู่แล้ว
  const titleOf = (n) => (/^\d/.test(n.label) ? n.label + " " : "") + n.title;
  function actOf(n) {
    const a = state.acts, local = state.sample ? null : Act.getProgress()[n.act];
    const at = a && a.sub[n.act];
    return { sent: Boolean(at || (local && local.submitted)), at: at || "", grade: a && a.grades[n.act], rev: a && a.revise[n.act] };
  }

  /* ---------- ส่วนบน: ภาพรวม + สิ่งที่ควรทำต่อ ---------- */
  function nextSteps() {
    const out = [];
    ACTS.forEach((n) => {
      const r = actOf(n).rev;
      if (r && r.pending) out.push(["✏️", "แก้ไขงาน " + n.title, "ครูส่งกลับให้แก้ไข" + (r.pending.note ? ": " + r.pending.note : ""), "activity-revise.html?act=" + encodeURIComponent(n.act), "แก้ไขงาน"]);
    });
    if (state.group) PROJECT.forEach(([id, name]) => {
      if (((state.group.items || {})[id] || {}).status === "revise") out.push(["✏️", "แก้ไข" + name, "ครูให้กลุ่มปรับปรุง", "project-team.html#" + id, "ดูข้อเสนอแนะ"]);
    });
    const all = [].concat(...ZONES.map((z) => z.nodes));
    all.filter((n) => n.type === "check" || n.type === "quiz").forEach((n) => {
      const x = itemOf(n);
      if (x && !x.p) out.push(["🔁", titleOf(n), `ได้ ${x.s}/${x.t} ทบทวนแล้วทำใหม่ให้ผ่านเกณฑ์ 80%`, n.href, "ทำอีกครั้ง"]);
    });
    const todo = all.find((n) => (n.type === "act" ? !actOf(n).sent : n.type !== "sim" && !itemOf(n)));
    // ระบบเปิดทีละกิจกรรม: แนะนำกิจกรรมที่เปิดอยู่จริง
    const open = !state.sample && window.CTPath ? window.CTPath.next() : null;
    if (open && !out.some((x) => x[3] === open.href)) out.push(["▶️", open.title, "กิจกรรมถัดไปที่เปิดให้ทำ", open.href, "ไปทำ"]);
    else if (!open && todo) out.push(["▶️", titleOf(todo), "ยังไม่ได้ทำ", todo.href, "เริ่มทำ"]);
    return out.slice(0, 4);
  }
  function headHtml() {
    const st = state.st, d = srv(), who = (d && d.student) || st;
    const nodes = [].concat(...ZONES.map(lessons));
    const passed = nodes.filter((n) => { const x = itemOf(n); return x && x.p; }).length;
    const sent = ACTS.filter((n) => actOf(n).sent).length;
    const at = d && d.attendance;
    const tile = (href, label, value, sub) => `<a class="td-tile mp-tile" href="${href}"><div class="td-tile-label">${label}</div><div class="td-tile-value">${value}</div><div class="td-tile-sub">${sub}</div></a>`;
    const next = nextSteps();
    return `<div class="mp-head"><div><h2>${esc(who.name)}</h2><p class="td-mut">ม.${esc(who.room)}${who.no ? " เลขที่ " + esc(who.no) : ""}</p></div>
        <button type="button" class="btn btn-outline btn-sm no-print" id="mp-print">🖨️ พิมพ์ / บันทึก PDF</button></div>
      <p class="mp-only-print"><b>รายงานความก้าวหน้า รายวิชาวิทยาการคำนวณ ม.4</b> ณ วันที่ ${esc(day(new Date().toISOString()))}</p>
      <div class="td-tiles mp-tiles">
        ${tile("#attendance", "🗓️ เวลาเรียน", at && at.total ? pct(at.present, at.total) + "%" : "–", at && at.total ? `${at.present} จาก ${at.total} ครั้ง` : d && at ? "ยังไม่มีบันทึก" : "ดูรายละเอียดด้านล่าง")}
        ${tile("#activities", "🛠️ กิจกรรมที่ส่ง", `${sent}/${ACTS.length}`, "ระบบสมองกลฝังตัว")}
        ${tile("#scores", "📘 บทเรียนและแบบทดสอบที่ผ่าน", `${passed}/${nodes.length}`, "ทั้ง 3 หน่วย")}
      </div>
      ${next.length ? `<section class="td-card"><h2>สิ่งที่ควรทำต่อ</h2><ul class="mp-next">${next.map((x) => `<li><span aria-hidden="true">${x[0]}</span><div><b>${esc(x[1])}</b><small>${esc(x[2])}</small></div><a class="btn btn-outline btn-sm no-print" href="${esc(x[3])}">${x[4]}</a></li>`).join("")}</ul></section>` : ""}`;
  }

  /* ---------- ข้อความแทนข้อมูลที่ยังไม่มี ---------- */
  function pendingHtml(part) {
    if (state.srv === undefined) return "<p>⏳ กำลังโหลดข้อมูล...</p>";
    if (state.srv === "signin") return `<p class="td-mut">🔑 ยืนยันตัวตนด้วยปุ่ม Google ด้านบนเพื่อดู${part}</p>`;
    if (state.srv === "old") return `<p class="td-mut">ส่วนนี้ยังไม่เปิดใช้งาน กรุณารอครูแจ้ง</p>`;
    return `<p>โหลด${part}ไม่สำเร็จ <button type="button" class="btn btn-outline btn-sm no-print" data-retry>ลองใหม่</button></p>`;
  }

  /* ---------- 1) การเข้าร่วมชั้นเรียน ---------- */
  function attendanceHtml() {
    const d = srv(), a = d && d.attendance;
    let body;
    if (!a) body = pendingHtml("เวลาเรียน");
    else if (!a.total) body = "<p>ครูยังไม่มีบันทึกการเช็คชื่อของนักเรียน</p>";
    else {
      const p = pct(a.present, a.total), c = a.counts;
      const leave = LEAVE.reduce((n, k) => n + (c[k] || 0), 0);
      const tile = (l, v) => `<div class="td-tile"><div class="td-tile-label">${l}</div><div class="td-tile-value">${v}</div></div>`;
      // ใช้สัดส่วนจริงเทียบเกณฑ์ ไม่ใช้ค่าที่ปัดเศษแล้ว
      const ok = a.present * 100 >= MIN_RATE * a.total;
      body = `<div class="mp-unit-sum"><span>เข้าเรียน <b>${a.present}</b> จาก ${a.total} ครั้ง (<b>${p}%</b>)</span>${ok ? chip("td-chip-ok", `✓ ถึงเกณฑ์ ${MIN_RATE}%`) : chip("td-chip-warn", `⚠️ ต่ำกว่าเกณฑ์ ${MIN_RATE}%`)}</div>
        ${meter(p)}
        <div class="td-tiles td-tiles-sm mp-tiles">${tile("มาเรียน", c["มา"] || 0)}${tile("สาย", c["สาย"] || 0)}${tile("กิจกรรมโรงเรียน", c["กิจกรรม"] || 0)}${tile("ลา", leave)}${tile("ขาด", c["ขาด"] || 0)}</div>
        ${a.other.length ? `<h3>วันที่สาย ลา ขาด หรือร่วมกิจกรรม</h3><ul class="mp-days">${a.other.map((x) => `<li>${esc(day(x.date))} <b>${esc(x.s)}</b></li>`).join("")}</ul>` : "<p>มาเรียนตรงเวลาทุกครั้ง เยี่ยมมาก!</p>"}
        <p class="td-mut">นับจากวันที่ครูเช็คชื่อในระบบ ${esc(day(a.from))} ถึง ${esc(day(a.to))} มาสายและร่วมกิจกรรมของโรงเรียนนับเป็นเวลาเรียน หากไม่ถูกต้องให้แจ้งครูผู้สอน</p>`;
    }
    return `<section class="td-card" id="attendance"><h2>🗓️ รายงานการเข้าร่วมชั้นเรียน</h2>${body}</section>`;
  }

  /* ---------- 2) การทำกิจกรรม ---------- */
  function activitiesHtml() {
    const d = srv();
    const acts = ACTS.map((n) => {
      const x = actOf(n), g = x.grade, r = x.rev;
      const waiting = g && r && r.used && !r.pending && r.lastAt && (!g.at || String(r.lastAt) > String(g.at));
      const status = r && r.pending ? chip("td-chip-warn", "✏️ ให้แก้ไข") : !x.sent ? chip("mp-none", "ยังไม่ส่ง")
        : !g || waiting ? chip("td-c-wait", "⏳ รอครูตรวจ") : chip("td-chip-ok", "✓ ตรวจแล้ว");
      return row(`<a href="${esc(n.href)}">${esc(n.title)}</a>`, x.at ? "ส่งเมื่อ " + esc(day(x.at)) : "", g ? `<b>${num(g.score)}</b>/${num(g.max || 10)}` : "–", status,
        (g && g.note ? "💬 " + esc(g.note) : "") + (waiting ? (g.note ? "<br>" : "") + "คะแนนนี้เป็นของงานก่อนแก้ไข" : ""));
    }).join("");
    const G = state.group;
    const project = G === undefined ? "<p>⏳ กำลังโหลดข้อมูล...</p>" : G === null ? "<p class=\"td-mut\">โหลดข้อมูลโครงงานไม่สำเร็จ ลองรีเฟรชหน้านี้</p>"
      : !G ? `<p class="td-mut">ยังไม่มีกลุ่มโครงงาน <a class="no-print" href="project-team.html">สร้างหรือเข้าร่วมกลุ่ม</a></p>`
        : `<p>กลุ่ม <b>${esc(G.groupName || G.code)}</b>${G.projectTitle ? " · " + esc(G.projectTitle) : ""}</p><ul class="mp-list">${PROJECT.map(([id, name]) => {
          const it = (G.items || {})[id] || {}, s = PROJECT_STATUS[it.status || ""] || PROJECT_STATUS[""];
          return row(`<a href="project-team.html#${id}">${name}</a>`, it.at ? "ล่าสุด " + esc(day(it.at)) : "", "", chip(s[0], s[1]), it.note ? "💬 " + esc(it.note) : "");
        }).join("")}</ul>`;
    let play = "";
    if (d) {
      const games = d.games || {}, sim = d.sim || { n: 0, done: 0 };
      const names = Object.keys(GAME_NAMES).concat(Object.keys(games).filter((k) => !GAME_NAMES[k]));
      play = `<h3>เกมการเรียนรู้และห้องทดลอง</h3><ul class="mp-list">
        ${row('<a href="arduino-lab.html">🔬 ห้องทดลอง Arduino จำลอง</a>', sim.n ? `ลองแล้ว ${sim.n} ครั้ง` : "", "", sim.done ? chip("td-chip-ok", `✓ ผ่าน ${sim.done} ภารกิจ`) : chip("mp-none", sim.n ? "ยังไม่ผ่าน" : "ยังไม่ได้ทำ"))}
        ${names.map((k) => {
          const lv = games[k] ? Object.keys(games[k]).map((x) => games[k][x]) : [];
          const [name, href] = GAME_NAMES[k] || [k, ""];
          const s = lv.reduce((n, x) => n + x.s, 0), t = lv.reduce((n, x) => n + x.t, 0);
          return row(href ? `<a href="${href}">${esc(name)}</a>` : esc(name), lv.length ? `เล่น ${lv.length} ด่าน รวม ${lv.reduce((n, x) => n + x.n, 0)} รอบ คะแนนจากรอบที่ดีที่สุดของแต่ละด่าน` : "", lv.length ? `<b>${num(s)}</b>/${num(t)}` : "–", lv.length ? chip("td-chip-ok", "✓ เล่นแล้ว") : chip("mp-none", "ยังไม่ได้เล่น"));
        }).join("")}</ul>`;
    }
    return `<section class="td-card" id="activities"><h2>🛠️ รายงานการทำกิจกรรม</h2>
      <h3>กิจกรรมระบบสมองกลฝังตัว (หน่วยที่ 2)</h3>
      ${state.acts === undefined ? "<p>⏳ กำลังโหลดผลตรวจจากครู...</p>" : state.acts === null ? '<p class="td-mut">โหลดผลตรวจจากครูไม่สำเร็จ รายการนี้แสดงเฉพาะที่บันทึกในเครื่องนี้ ลองรีเฟรชหน้า</p>' : ""}
      <ul class="mp-list">${acts}</ul>
      <h3>โครงงานกลุ่ม (หน่วยที่ 3)</h3>${project}${play}</section>`;
  }

  /* ---------- 3) คะแนนแต่ละหน่วย ---------- */
  function tryText(id) {
    const t = srv() && srv().tries;
    if (!t) return "";
    const keys = Object.keys(t).filter((k) => k.split("|")[0] === id).sort();
    return keys.length ? "ลองคิด: " + keys.map((k) => esc(t[k].verdict)).join(" / ") : "";
  }
  function growthHtml(z) {
    const u = srv() && srv().prepost && srv().prepost[z.id];
    if (!u || !u.pre) return "";
    const bar = (label, x) => `<span>${label}</span>${meter(pct(x.s, x.t))}<b>${num(x.s)}/${num(x.t)}</b>`;
    const diff = u.post && u.pre.t === u.post.t ? u.post.s - u.pre.s : null;
    return `<h3>ก่อนเรียน เทียบ หลังเรียน</h3><div class="mp-growth">${bar("ก่อนเรียน", u.pre)}${u.post ? bar("หลังเรียน", u.post) : ""}</div>
      <p class="td-mut">${!u.post ? "ทำแบบทดสอบท้ายหน่วยแล้วจะเห็นพัฒนาการของตนเอง" : (diff > 0 ? `คะแนนเพิ่มขึ้น ${num(diff)} คะแนน ` : diff === 0 ? "คะแนนเท่าเดิม " : diff < 0 ? "ลองทบทวนบทเรียนแล้วทำแบบทดสอบอีกครั้ง " : "") + "(หลังเรียนใช้คะแนนครั้งแรก)"}</p>`;
  }
  function unitHtml(z) {
    const list = lessons(z), xs = list.map(itemOf);
    const s = xs.reduce((n, x) => n + (x ? x.s : 0), 0);
    const t = list.reduce((n, node, i) => n + (xs[i] ? xs[i].t : node.type === "quiz" ? ((window.UNIT_QUIZZES || {})[node.unit] || []).length : 5), 0);
    return `<section class="td-card"><h2>${z.icon} ${esc(z.title)}</h2>
      <div class="mp-unit-sum"><span>คะแนนรวม <b>${num(s)}/${num(t)}</b></span><span>ผ่านแล้ว <b>${xs.filter((x) => x && x.p).length}/${list.length}</b> รายการ</span></div>${meter(pct(s, t))}
      <ul class="mp-list">${list.map((n, i) => {
        const x = xs[i], sub = [x && x.n ? `ทำแล้ว ${x.n} ครั้ง` : "", n.type === "check" ? tryText(n.id) : ""].filter(Boolean).join(" · ");
        return row(`<a href="${esc(n.href)}">${esc(titleOf(n))}</a>`, sub, x ? `<b>${num(x.s)}</b>/${num(x.t)}` : "–", !x ? chip("mp-none", "ยังไม่ได้ทำ") : x.p ? chip("td-chip-ok", "✓ ผ่าน") : chip("td-chip-warn", "ยังไม่ผ่าน"));
      }).join("")}</ul>${growthHtml(z)}</section>`;
  }
  function hotHtml() {
    const h = srv() && srv().hot;
    const got = h ? HOT_NAMES.map(([u, k, name]) => ({ name, x: h[u] && h[u][k] })).filter((c) => c.x) : [];
    if (!got.length) return "";
    const graded = (x) => x.lv && x.lv.some((v) => v != null);
    return `<section class="td-card"><h2>🧠 แบบวัดการคิดขั้นสูง</h2><div class="td-scroll"><table class="td-table"><thead><tr><th>ด้าน</th>${got.map((c) => `<th>${c.name}</th>`).join("")}</tr></thead>
      <tbody>${HOT_DIMS.map((n, i) => `<tr><td>${n}</td>${got.map((c) => `<td>${!graded(c.x) ? "รอครูประเมิน" : c.x.lv[i] == null ? "–" : esc(HOT_LEVELS[c.x.lv[i]] || c.x.lv[i])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      ${got.filter((c) => c.x.note).map((c) => `<p>💬 ${c.name}: ${esc(c.x.note)}</p>`).join("")}</section>`;
  }
  function midtermHtml() {
    const m = srv() && srv().midterm;
    if (!m) return "";
    const rounds = [m.m1, m.m2].map((x, i) => ({ no: i + 1, x })).filter((r) => r.x);
    if (!rounds.length) return "";
    const v = (n, max) => (n == null ? "รอครูบันทึก" : `<b>${num(n)}</b>/${max}`);
    return `<section class="td-card"><h2>📝 คะแนนกลางภาค</h2><div class="td-scroll"><table class="td-table"><thead><tr><th>ครั้งที่</th><th>ข้อสอบ</th><th>คะแนนเพิ่ม</th><th>รวม</th></tr></thead>
      <tbody>${rounds.map((r) => `<tr><td>${r.no}</td><td>${v(r.x.exam, 16)}</td><td>${v(r.x.extra, 4)}</td><td>${v(r.x.total, 20)}</td></tr>`).join("")}</tbody></table></div></section>`;
  }

  /* ---------- วาดหน้า ---------- */
  function render() {
    const open = state.srv === "signin";
    root.innerHTML = `${state.sample ? '<div class="callout">👁️ มุมมองครู: นี่คือตัวอย่างหน้าจอของนักเรียนด้วยข้อมูลสมมุติ</div>' : ""}
      ${open ? '<section class="td-card no-print"><h2>🔑 ยืนยันตัวตนเพื่อดูรายงานฉบับเต็ม</h2><p>กดปุ่มด้านล่างแล้วเลือกบัญชีโรงเรียนของตนเอง จึงจะเห็นเวลาเรียนและคะแนนที่บันทึกไว้ในระบบ</p><div id="mp-google"></div><p class="aa-bad" id="mp-note" role="status"></p></section>' : ""}
      ${headHtml()}${attendanceHtml()}${activitiesHtml()}
      <section id="scores"><h2 class="mp-sec">📘 รายงานคะแนนแต่ละหน่วยการเรียนรู้</h2>${state.srv && typeof state.srv === "object" ? "" : state.srv === undefined ? '<p class="td-mut">⏳ กำลังโหลดคะแนนล่าสุดจากระบบ...</p>' : '<p class="td-mut">คะแนนด้านล่างมาจากที่บันทึกในเครื่องนี้เท่านั้น อาจไม่ครบ</p>'}
      ${ZONES.map(unitHtml).join("")}${hotHtml()}${midtermHtml()}</section>`;
    document.getElementById("mp-print").addEventListener("click", () => window.print());
    root.querySelectorAll("[data-retry]").forEach((b) => b.addEventListener("click", loadMain));
    if (open) mountSignIn();
  }
  let mounted = 0; // หน้าถูกวาดใหม่ได้หลายครั้งก่อนกดปุ่ม ให้ตอบสนองเฉพาะปุ่มล่าสุด
  async function mountSignIn() {
    const my = ++mounted;
    const ok = await SS.renderReauthButton(document.getElementById("mp-google"), () => {
      if (my !== mounted) return;
      if (SS.getStudentToken()) { loadMain(); return; }
      mountSignIn();
      const note = document.getElementById("mp-note");
      if (note) note.textContent = "บัญชี Google ที่เลือกไม่ตรงกับนักเรียนที่เข้าสู่ระบบอยู่ กรุณาเลือกบัญชีของตนเอง";
    });
    const note = document.getElementById("mp-note");
    if (!ok && note) note.textContent = "โหลดปุ่ม Google ไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วรีเฟรชหน้า";
  }

  async function loadMain() {
    const tok = SS.getStudentToken();
    if (!tok) { state.srv = "signin"; render(); return; }
    state.srv = undefined; render();
    const d = await SS.apiGet("myProgress", { idToken: tok });
    if (d && d.ok) state.srv = d.progress ? d : "old";
    else if (d && d.error === "login_required") { SS.setStudentToken(null); state.srv = "signin"; }
    else state.srv = null;
    render();
  }
  async function loadActs() {
    const sub = await Act.fetchStatus(state.st.id);
    state.acts = sub ? { sub, grades: Act.getGrades(), revise: Act.getRevise() } : null;
    render();
  }
  async function loadGroup() {
    try {
      const q = new URLSearchParams({ action: "project_my", studentId: state.st.id, email: state.st.email });
      const d = await (await fetch(Act.url() + "?" + q)).json();
      state.group = d && d.ok && "group" in d ? d.group || false : null;
    } catch (_) { state.group = null; }
    render();
  }

  function sample() {
    const ago = (n) => new Date(Date.now() - n * 864e5).toISOString();
    const items = {}, put = (k, s, t, n) => { items[k] = { s, t, p: s >= t * 0.8, n }; };
    put("u1-c1", 5, 5, 1); put("u1-c2", 4, 5, 2); put("u1-c5", 5, 5, 1); put("u1-c3", 4, 5, 1); put("u1-c6", 4, 5, 3); put("u1-c7", 5, 5, 2); put("u1-c4", 4, 5, 1);
    put("quiz-unit1", 9, 10, 2); put("u2-c1", 5, 5, 1); put("u2-c2", 3, 5, 1);
    state.sample = true;
    state.st = { id: "00000", name: "เด็กชายตัวอย่าง ใจดี", room: "4/12", no: "1", checklist: {}, unitQuiz: {} };
    state.acts = {
      sub: { "2.1#1": ago(30), "2.1#2": ago(23), "2.2#1": ago(9) },
      grades: { "2.1#1": { score: 9, max: 10, note: "วิเคราะห์เงื่อนไขได้ชัดเจน" }, "2.1#2": { score: 8, max: 10, note: "" } },
      revise: { "2.2#1": { used: 0, max: 2, pending: { round: 1, parts: ["step3"], note: "ระบุค่าอุณหภูมิที่ใช้เป็นเกณฑ์ให้ชัดเจน" } } }
    };
    state.group = { groupName: "Smart Farm", projectTitle: "ระบบรดน้ำแปลงผักอัตโนมัติ", items: { proposal: { status: "submitted", at: ago(2) } } };
    state.srv = {
      items, tries: { "u1-c5|all": { verdict: "ถูกต้อง ตรงประเด็น" }, "u1-c3|all": { verdict: "ตรงประเด็นบางส่วน" } },
      prepost: { unit1: { pre: { s: 5, t: 10 }, post: { s: 8, t: 10 } }, unit2: { pre: { s: 4, t: 10 } } },
      hot: { unit1: { pre: { lv: [7, 7, 8, 7], note: "" }, post: { lv: [null, null, null, null], note: "" } } },
      games: { "นักสืบแยกปัญหา": { "คดีที่ 1": { s: 9, t: 10, n: 2 }, "คดีที่ 2": { s: 7, t: 10, n: 1 } } }, sim: { n: 7, done: 3 },
      attendance: { total: 12, present: 11, counts: { "มา": 9, "สาย": 1, "กิจกรรม": 1, "ลาป่วย": 1 }, from: ago(40).slice(0, 10), to: ago(1).slice(0, 10), other: [{ date: ago(12).slice(0, 10), s: "ลาป่วย" }, { date: ago(19).slice(0, 10), s: "กิจกรรม" }, { date: ago(26).slice(0, 10), s: "สาย" }] },
      midterm: null
    };
  }

  function start() {
    const st = Store.getActiveStudent();
    const isStudent = st && st.id !== Store.GUEST_ID && st.email;
    if (!isStudent) {
      if (SS.getTeacherSession()) { sample(); render(); }
      return; // ผู้ที่ยังไม่เข้าสู่ระบบ: main.js แสดงกล่องให้เข้าสู่ระบบ (PRIVATE_PAGES)
    }
    state.st = st;
    loadMain(); loadActs(); loadGroup();
  }
  start();
})();
