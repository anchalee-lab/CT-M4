/* ==========================================================================
   แผงผู้ดูแลระบบ (admin-dashboard.html) — ครูสั่ง 2026-12-18
   ปริมาณการเข้าใช้งาน, ปริมาณข้อมูลในชีต/ไฟล์, สถานะการเชื่อมต่อระบบ (เฉพาะ role admin)
   แหล่งข้อมูล: Code.gs action=adminStats + Activities.gs action=admin_activity_stats (อ่านอย่างเดียว)
   ========================================================================== */
(function () {
  "use strict";
  const root = document.getElementById("ad-app");
  if (!root) return;

  const CELL_LIMIT = 10000000; // Google Sheets จำกัด 10 ล้านเซลล์ต่อไฟล์
  const TABS = [["usage", "📈 การเข้าใช้งาน"], ["data", "🗄️ ปริมาณข้อมูล"], ["roster", "👥 นำเข้ารายชื่อนักเรียน"], ["teachers", "👩‍🏫 บัญชีครู"], ["system", "🔌 สถานะระบบ"]];
  const state = { tab: "usage", loading: true, error: "", M: null, A: null, ping: null, warn: [] };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n || 0).toLocaleString("th-TH");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const DAY = 864e5;

  function actUrl() { return window.ActivitySync && window.ActivitySync.url ? window.ActivitySync.url() : ""; }
  async function timedGet(url) {
    const t0 = performance.now();
    try {
      const r = await fetch(url);
      const d = await r.json();
      return { ok: true, ms: Math.round(performance.now() - t0), data: d };
    } catch (e) { return { ok: false, ms: Math.round(performance.now() - t0) }; }
  }

  async function load() {
    state.loading = true; state.error = ""; state.warn = []; render();
    const t = window.SheetsSync && window.SheetsSync.getTeacherSession();
    if (!t || t.role !== "admin") { state.loading = false; state.error = t ? "not_admin" : "login"; render(); return; }
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) { state.loading = false; state.error = "reauth"; render(); return; }
    const mainUrl = window.SheetsSync.getWebAppUrl();
    const au = actUrl();
    const [M, A, pm, pa] = await Promise.all([
      window.SheetsSync.apiGet("adminStats", { idToken: tok }),
      au ? timedGet(au + "?" + new URLSearchParams({ action: "admin_activity_stats", idToken: tok })).then((x) => x.data || null) : null,
      timedGet(mainUrl),
      au ? timedGet(au) : Promise.resolve({ ok: false })
    ]);
    state.ping = { main: pm, act: pa, mainUrl, actUrl: au };
    if (M && M.ok === false && M.error === "teacher_only") { state.loading = false; state.error = "reauth"; render(); return; }
    if (M && M.ok === false && M.error === "admin_only") { state.loading = false; state.error = "not_admin"; render(); return; }
    if (!M || !M.ok || !M.spreadsheet) {
      state.loading = false;
      state.error = M && M.service ? "old_code" : "ดึงข้อมูลจากชีตหลักไม่สำเร็จ" + (M && M.error ? " (" + esc(M.error) + ")" : "");
      render(); return;
    }
    state.M = M;
    if (A && A.ok && A.spreadsheet) state.A = A;
    else state.warn.push(A && A.ok !== false ? "สคริปต์ชีตคำตอบกิจกรรม (Activities.gs) ยังเป็นรุ่นเก่า จึงยังไม่แสดงปริมาณข้อมูลของชีตนั้น" : "ดึงข้อมูลชีตคำตอบกิจกรรมไม่สำเร็จ" + (A && A.error ? " (" + esc(A.error) + ")" : ""));
    state.loading = false;
    render();
  }

  function tile(label, value, sub, tone) {
    return `<div class="td-tile ${tone ? "td-tile-" + tone : ""}"><div class="td-tile-label">${label}</div><div class="td-tile-value">${value}</div>${sub ? `<div class="td-tile-sub">${sub}</div>` : ""}</div>`;
  }
  function bar(p, color) {
    return `<span class="td-bar" title="${p}%"><span class="td-bar-fill" style="width:${Math.max(0, Math.min(100, p))}%;${color ? "background:" + color : ""}"></span></span>`;
  }
  function dailyChart(map, days, unit) {
    const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const arr = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(new Date(today + "T12:00:00Z").getTime() - i * DAY).toISOString().slice(0, 10);
      arr.push([d, Number(map[d] || 0)]);
    }
    const max = Math.max(1, ...arr.map((x) => x[1]));
    if (!arr.some((x) => x[1])) return `<p class="td-mut">ยังไม่มีข้อมูลในช่วงนี้</p>`;
    return `<div class="td-chart" role="img" aria-label="กราฟแท่งรายวัน">
      <div class="td-chart-max">${num(max)}</div>
      <div class="td-chart-bars">${arr.map(([d, v]) => {
        const dt = new Date(d + "T12:00:00Z");
        return `<div class="td-chart-col" tabindex="0"><span class="td-chart-tip">${dt.toLocaleDateString("th-TH", { weekday: "short", day: "numeric", month: "short" })}: <b>${num(v)}</b> ${unit}</span>
          <span class="td-chart-bar" style="height:${v ? Math.max(3, (v / max) * 100) : 0}%"></span><span class="td-chart-x">${dt.getUTCDate()}</span></div>`;
      }).join("")}</div></div>
      <details class="td-details"><summary>ดูเป็นตาราง</summary><table class="td-table td-small"><tbody>${arr.filter((x) => x[1]).map(([d, v]) => `<tr><td>${d}</td><td>${num(v)} ${unit}</td></tr>`).join("")}</tbody></table></details>`;
  }

  function viewUsage() {
    const M = state.M;
    const u = M.users || {};
    const daily = {};
    const dailyUsers = {};
    let total = 0, today = 0;
    (M.visitDaily || []).forEach((r) => { daily[r.day] = r.visits; dailyUsers[r.day] = r.users; total += r.visits; if (r.day === M.today) today = r.visits; });
    const last7 = Object.keys(daily).filter((d) => (Date.now() - new Date(d + "T12:00:00+07:00").getTime()) / DAY < 7).reduce((a, d) => a + daily[d], 0);
    const acc = M.accounts || {};
    const quiz = Object.values(M.logDaily || {}).reduce((a, b) => a + b, 0);
    const rooms = (M.rooms || []).map((r) => `<tr><td>ม.${esc(r.room)}</td><td>${r.students}</td><td>${r.users} <small class="td-mut">(${pct(r.users, r.students)}%)</small></td><td>${bar(pct(r.users, r.students))}</td><td>${num(r.visits)}</td><td>${r.users ? (r.visits / r.users).toFixed(1) : "–"}</td></tr>`).join("");
    return `<div class="td-tiles">
        ${tile("เข้าเว็บทั้งหมด", num(total), "ครั้ง (นับทุกการเปิดแอป)")}
        ${tile("เข้าเว็บวันนี้", num(today), "7 วันล่าสุด " + num(last7) + " ครั้ง")}
        ${tile("ผู้ใช้ที่เคยลงชื่อเข้าใช้", num(u.total), `นักเรียน ${num(u.students)} · ครู ${num(u.teachers)}${u.other ? " · อื่น ๆ " + num(u.other) : ""}`)}
        ${tile("นักเรียนที่เคยเข้าใช้", pct(u.students, acc.students) + "%", num(u.students) + " จาก " + num(acc.students) + " คนในรายชื่อ")}
        ${tile("ผู้ใช้ที่ใช้งานอยู่", num(u.active7), `วันนี้ ${num(u.today)} · 30 วัน ${num(u.active30)}`)}
        ${tile("ทำแบบประเมินทั้งหมด", num(quiz), "ครั้ง (Quiz_Logs)")}
      </div>
      <section class="td-card"><h2>จำนวนครั้งที่เข้าเว็บรายวัน (30 วันล่าสุด)</h2>${dailyChart(daily, 30, "ครั้ง")}</section>
      <section class="td-card"><h2>จำนวนผู้ใช้ที่ลงชื่อเข้าใช้รายวัน (30 วันล่าสุด)</h2>${dailyChart(dailyUsers, 30, "คน")}</section>
      <section class="td-card"><h2>จำนวนครั้งที่ทำแบบประเมินรายวัน (30 วันล่าสุด)</h2>${dailyChart(M.logDaily || {}, 30, "ครั้ง")}</section>
      <section class="td-card"><h2>การเข้าใช้งานรายห้อง</h2>
        <div class="td-scroll"><table class="td-table"><thead><tr><th>ห้อง</th><th>นักเรียนในรายชื่อ</th><th>เคยเข้าใช้</th><th></th><th>เข้าเว็บรวม (ครั้ง)</th><th>เฉลี่ยต่อคน</th></tr></thead>
        <tbody>${rooms || `<tr><td colspan="6" class="td-mut">ไม่มีข้อมูล</td></tr>`}</tbody></table></div>
        <p class="td-mut">บัญชีในระบบ: นักเรียน ${num(acc.students)} คน · ครู ${num(acc.teachers)} คน · ผู้ดูแลระบบ ${num(acc.admins)} คน</p></section>`;
  }

  function sheetTable(sp, title) {
    const sheets = (sp.sheets || []).slice().sort((a, b) => b.cells - a.cells);
    const cells = sheets.reduce((a, s) => a + s.cells, 0);
    const rows = sheets.reduce((a, s) => a + s.rows, 0);
    const used = pct(cells, CELL_LIMIT);
    return `<section class="td-card"><div class="td-toolbar"><h2>${title}</h2><a class="btn btn-outline btn-sm" href="${esc(sp.url)}" target="_blank" rel="noopener">เปิดชีต ↗</a></div>
      <p class="td-mut">${esc(sp.name)} · ${sheets.length} แท็บ · ข้อมูล ${num(rows)} แถว</p>
      <p>ใช้พื้นที่ ${num(cells)} เซลล์ จากขีดจำกัด ${num(CELL_LIMIT)} เซลล์ต่อไฟล์ (${used < 1 && cells ? "&lt;1" : used}%) ${bar(Math.max(used, cells ? 1 : 0), used > 80 ? "#dc2626" : used > 50 ? "#d97706" : "")}</p>
      <div class="td-scroll"><table class="td-table td-small"><thead><tr><th>แท็บ</th><th>แถวข้อมูล</th><th>คอลัมน์</th><th>เซลล์ที่จองไว้</th><th>สัดส่วน</th></tr></thead><tbody>
        ${sheets.map((s) => `<tr><td>${esc(s.name)}</td><td>${num(s.rows)}</td><td>${num(s.cols)}</td><td>${num(s.cells)}</td><td>${bar(pct(s.cells, cells))} ${pct(s.cells, cells)}%</td></tr>`).join("")}
      </tbody></table></div></section>`;
  }
  function viewData() {
    const M = state.M, A = state.A;
    const totalRows = (M.spreadsheet.sheets || []).concat(A ? A.spreadsheet.sheets : []).reduce((a, s) => a + s.rows, 0);
    const f = A && A.files;
    const mb = f ? (f.bytes / 1048576).toFixed(1) : "–";
    return `<div class="td-tiles">
        ${tile("แถวข้อมูลรวม (2 ชีต)", num(totalRows), "ชีตหลัก + ชีตคำตอบกิจกรรม")}
        ${tile("ชีตหลัก data-CT-M4", pct((M.spreadsheet.sheets || []).reduce((a, s) => a + s.cells, 0), CELL_LIMIT) + "%", "ของขีดจำกัด 10 ล้านเซลล์")}
        ${A ? tile("ชีตคำตอบกิจกรรม", pct(A.spreadsheet.sheets.reduce((a, s) => a + s.cells, 0), CELL_LIMIT) + "%", "ของขีดจำกัด 10 ล้านเซลล์") : ""}
        ${f ? tile("ไฟล์ที่นักเรียนอัปโหลด", num(f.count) + " ไฟล์", mb + " MB" + (f.error ? " · ยังไม่ได้อนุญาต Drive" : "")) : ""}
      </div>
      ${sheetTable(M.spreadsheet, "🗄️ ชีตหลัก (คะแนน รายชื่อ การเข้าใช้)")}
      ${A ? sheetTable(A.spreadsheet, "🗄️ ชีตคำตอบกิจกรรม (หน่วยที่ 2 และโครงงานกลุ่มหน่วยที่ 3)") : ""}
      ${f && f.folder ? `<section class="td-card"><h2>📁 โฟลเดอร์ไฟล์โครงงานกลุ่ม</h2><p>${num(f.count)} ไฟล์ · ${mb} MB <a class="btn btn-outline btn-sm" href="${esc(f.folder)}" target="_blank" rel="noopener">เปิดโฟลเดอร์ ↗</a></p></section>` : ""}`;
  }

  function viewSystem() {
    const p = state.ping || {};
    const row = (name, r, url, expect) => {
      const d = r && r.data;
      const ok = r && r.ok && d && d.ok !== false;
      const svc = d && d.service ? d.service : "";
      return `<tr><td>${name}</td><td>${ok ? '<span class="td-chip td-chip-ok">✓ เชื่อมต่อได้</span>' : '<span class="td-chip td-chip-bad">✗ เชื่อมต่อไม่ได้</span>'}</td><td>${r ? r.ms + " ms" : "–"}</td><td class="td-mut">${esc(svc)}${expect ? `<br>${expect}` : ""}</td><td><code class="td-url">${esc(String(url || "").replace(/^(https:\/\/script\.google\.com\/macros\/s\/.{10}).*(.{8}\/exec)$/, "$1…$2"))}</code></td></tr>`;
    };
    const t = window.SheetsSync.getTeacherSession() || {};
    return `<section class="td-card"><h2>🔌 การเชื่อมต่อ Apps Script</h2>
      <div class="td-scroll"><table class="td-table"><thead><tr><th>ระบบ</th><th>สถานะ</th><th>เวลาตอบสนอง</th><th>รายละเอียด</th><th>URL</th></tr></thead><tbody>
        ${row("ชีตหลัก (Code.gs)", p.main, p.mainUrl, state.M ? "รองรับรายงานครู/admin ✓" : "")}
        ${row("ชีตคำตอบกิจกรรม (Activities.gs)", p.act, p.actUrl, state.A ? "รองรับรายงานครู/admin ✓" : "ยังไม่รองรับรายงาน (ต้องวางโค้ดรุ่นใหม่)")}
      </tbody></table></div></section>
      <section class="td-card"><h2>👤 การลงชื่อเข้าใช้ของฉัน</h2>
        <p>${esc(t.name || "")} · ${esc(t.email || "")} · สิทธิ์ <b>${esc(String(t.role || "").toUpperCase())}</b></p>
        <p class="td-mut">การลงชื่อเข้าใช้ด้วย Google มีอายุ 1 ชั่วโมง ระบบจะต่ออายุให้อัตโนมัติเมื่อเปิดรายงาน</p>
        <p><a class="btn btn-outline btn-sm" href="admin-dashboard.html#roster">👥 นำเข้ารายชื่อนักเรียน</a>
          <a class="btn btn-outline btn-sm" href="admin-dashboard.html#teachers">👩‍🏫 บัญชีครู</a>
          <a class="btn btn-outline btn-sm" href="${esc(window.SheetsSync.SHEET_URL)}" target="_blank" rel="noopener">เปิดชีตหลัก ↗</a>
          ${state.A ? `<a class="btn btn-outline btn-sm" href="${esc(state.A.spreadsheet.url)}" target="_blank" rel="noopener">เปิดชีตคำตอบกิจกรรม ↗</a>` : ""}</p></section>`;
  }

  function render() {
    if (state.loading) { root.innerHTML = `<section class="td-card"><p>⏳ กำลังรวบรวมสถิติจากชีต...</p></section>`; return; }
    if (state.error === "login") { root.innerHTML = `<section class="td-card"><div class="callout">หน้านี้สำหรับผู้ดูแลระบบ กรุณา <a href="login.html?next=admin-dashboard.html">ลงชื่อเข้าใช้</a></div></section>`; return; }
    if (state.error === "not_admin") { root.innerHTML = `<section class="td-card"><div class="callout">บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ (role ในแท็บ Teachers ต้องเป็น admin) · <a href="teacher-dashboard.html?as=teacher">ไปแผงควบคุมครู</a></div></section>`; return; }
    if (state.error === "reauth") {
      root.innerHTML = `<section class="td-card"><h2>🔑 กรุณาลงชื่อเข้าใช้อีกครั้ง</h2><p>การลงชื่อเข้าใช้มีอายุ 1 ชั่วโมง กดปุ่มด้านล่างเพื่อต่ออายุ</p><div id="ad-reauth"></div></section>`;
      window.SheetsSync.renderReauthButton(document.getElementById("ad-reauth"), () => load());
      return;
    }
    if (state.error === "old_code") { root.innerHTML = `<section class="td-card"><div class="callout"><b>สคริปต์ของชีตหลักยังเป็นรุ่นเก่า</b> ยังไม่มีคำสั่ง adminStats — วางโค้ด <code>app/google-apps-script/Code.gs</code> รุ่นใหม่ แล้ว Deploy → Manage deployments → New version</div></section>`; return; }
    if (state.error) { root.innerHTML = `<section class="td-card"><div class="callout">${state.error}</div><button class="btn btn-outline" data-reload="1" type="button">ลองใหม่</button></section>`; return; }
    const acc = () => `<div id="aa-mount"></div>`;
    const views = { usage: viewUsage, data: viewData, system: viewSystem, roster: acc, teachers: acc };
    root.innerHTML = `${state.warn.map((w) => `<div class="callout td-callout" role="alert">⚠️ ${w}</div>`).join("")}
      <div class="td-filters"><span class="td-mut td-upd">ข้อมูล ณ ${new Date(state.M.generatedAt).toLocaleString("th-TH")} <button type="button" class="td-link" data-reload="1">⟳ โหลดใหม่</button></span></div>
      <nav class="td-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" class="td-tab ${state.tab === k ? "on" : ""}" aria-selected="${state.tab === k}" data-tab="${k}">${l}</button>`).join("")}</nav>
      <div class="td-view">${views[state.tab]()}</div>`;
    const m = document.getElementById("aa-mount");
    if (m && window.AdminAccounts) window.AdminAccounts.mount(m, state.tab);
  }
  function setTab(k) {
    if (!TABS.some((t) => t[0] === k)) k = "usage";
    state.tab = k;
    if (location.hash !== "#" + k) history.replaceState(null, "", "#" + k);
    document.querySelectorAll(".sidebar-sublink").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "admin-dashboard.html#" + k));
    render();
  }
  window.addEventListener("hashchange", () => setTab((location.hash || "").slice(1)));
  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (t) setTab(t.dataset.tab);
    if (e.target.closest("[data-reload]")) load();
  });
  state.tab = TABS.some((t) => t[0] === (location.hash || "").slice(1)) ? location.hash.slice(1) : "usage";
  load();
})();
