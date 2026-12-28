/* ==========================================================================
   ความพึงพอใจต่อแอป (teacher-satisfaction.html) — ครูสั่ง 2026-12-28
   โหมด admin: #results สรุปค่าเฉลี่ย / S.D. / แปลผล รายข้อ รายด้าน + เปิด/ปิดรายห้อง, #form ฉบับครู, #preview ดูฉบับนักเรียน
   S.D. = ส่วนเบี่ยงเบนมาตรฐานของกลุ่มตัวอย่าง (หาร n−1); รายด้านและภาพรวมคิดจากค่าเฉลี่ยของผู้ตอบแต่ละคน
   ========================================================================== */
(function () {
  "use strict";
  const root = document.getElementById("ts-app");
  if (!root) return;
  const SS = window.SheetsSync, SF = window.SatisForm, esc = SF.esc;
  // ครูสั่ง 2026-12-28: ครูเห็นเฉพาะแบบประเมินฉบับครู; ผู้ดูแลระบบ (โหมด admin) ดูผลทั้งสองฉบับ + เปิด/ปิด
  const ADMIN_TABS = [["results", "📊 สรุปผล"], ["preview", "👁️ ดูฉบับนักเรียน"], ["previewT", "👁️ ดูฉบับครู"]];
  const TEACHER_TABS = [["form", "✍️ แบบประเมินฉบับครู"]];
  let TABS = TEACHER_TABS;
  const S = { tab: "", d: null, kind: "student", room: "", busy: false, msg: "" };

  const f2 = (n) => (n == null ? "–" : n.toFixed(2));
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const sd = (a) => { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / (a.length - 1)); };
  /** แปลผลจากค่าเฉลี่ยที่ปัดทศนิยม 2 ตำแหน่งแล้ว */
  function level(m) {
    if (m == null) return "–";
    const v = Math.round((m + 1e-9) * 100) / 100;
    return v >= 4.51 ? "มากที่สุด" : v >= 3.51 ? "มาก" : v >= 2.51 ? "ปานกลาง" : v >= 1.51 ? "น้อย" : "น้อยที่สุด";
  }
  function stats(kind, rows) {
    let k = 0;
    const groups = SF.FORMS[kind].groups.map(([name, items]) => {
      const from = k; k += items.length;
      const per = rows.map((r) => mean(r.a.slice(from, from + items.length)));
      return { name, m: mean(per), sd: sd(per), items: items.map((t, i) => { const v = rows.map((r) => r.a[from + i]); return { no: from + i + 1, t, m: mean(v), sd: sd(v), r: itemTotal(rows, from + i), dist: [5, 4, 3, 2, 1].map((L) => v.filter((x) => x === L).length) }; }) };
    });
    const all = rows.map((r) => mean(r.a));
    return { groups, m: mean(all), sd: sd(all), alpha: alpha(rows) };
  }
  /** ค่าความเชื่อมั่นครอนบาคแอลฟา (แสดงเมื่อมีผู้ตอบ ≥ 30 คน) */
  function alpha(rows) {
    if (rows.length < 30) return null;
    const k = rows[0].a.length, va = (a) => sd(a) * sd(a);
    const tot = va(rows.map((r) => r.a.reduce((x, y) => x + y, 0)));
    if (!tot) return null;
    let sum = 0;
    for (let i = 0; i < k; i++) sum += va(rows.map((r) => r.a[i]));
    return (k / (k - 1)) * (1 - sum / tot);
  }
  /** ค่าอำนาจจำแนกรายข้อ: สหสัมพันธ์เพียร์สันของคะแนนข้อกับคะแนนรวมของข้ออื่น (แสดงเมื่อมีผู้ตอบ ≥ 30 คน) */
  function itemTotal(rows, i) {
    if (rows.length < 30) return null;
    const x = rows.map((r) => r.a[i]), y = rows.map((r) => r.a.reduce((p, q) => p + q, 0) - r.a[i]);
    const mx = mean(x), my = mean(y), den = sd(x) * sd(y) * (rows.length - 1);
    return den ? x.reduce((p, v, k) => p + (v - mx) * (y[k] - my), 0) / den : null;
  }
  const rowsNow = () => (S.kind === "teacher" ? S.d.teacher || [] : S.d.student.filter((r) => !S.room || r.room === S.room));
  const roomsOf = () => Object.keys(S.d.rooms).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  function gateView() {
    const g = S.d.gate, rooms = roomsOf(), dis = S.busy ? "disabled" : "";
    const chip = (key, label, sub) => `<span class="aa-room ${g[key] ? "on" : ""}">${label} <small>${g[key] ? "✅ เปิดอยู่" : "🔒 ปิดอยู่"} · ${sub}</small>
      <button type="button" class="td-link" data-gate="${esc(key)}" data-on="${g[key] ? "" : "1"}" aria-label="${g[key] ? "ปิด" : "เปิด"} ${label}" ${dis}>${g[key] ? "ปิด" : "เปิด"}</button></span>`;
    return `<section class="td-card"><h2>เปิด/ปิดแบบประเมิน</h2><p>ผู้ตอบจะเห็นแบบประเมินเมื่อเปิดแล้วเท่านั้น</p>
      <div class="aa-rooms">${rooms.map((r) => chip(r, "ม." + esc(r), `ส่งแล้ว ${S.d.student.filter((x) => x.room === r).length}/${S.d.rooms[r]}`)).join("")}
      ${S.d.admin ? chip("teacher", "ฉบับครู", `ส่งแล้ว ${S.d.teacher.length} จากบัญชีครู/admin ${S.d.teacherTotal} บัญชี`) : ""}</div>
      <div class="aa-actions"><button type="button" class="btn btn-outline btn-sm" data-all="1" ${dis}>เปิดทุกห้อง</button><button type="button" class="btn btn-outline btn-sm" data-all="" ${dis}>ปิดทุกห้อง</button><span role="status">${S.busy ? "⏳ กำลังบันทึก..." : S.msg}</span></div></section>`;
  }
  function resultsView() {
    const rows = rowsNow(), n = rows.length, x = stats(S.kind, rows);
    const st = S.kind === "student"; // ค่าอำนาจจำแนกคำนวณเฉพาะฉบับนักเรียน (ครูมีจำนวนน้อย)
    const tr = (cls, a, m, s, dist, r) => `<tr class="${cls}">${a}${dist || `<td></td>`}<td>${f2(m)}</td><td>${f2(s)}</td><td>${level(m)}</td>${st ? `<td>${dist ? f2(r) : ""}</td>` : ""}</tr>`;
    const bar = (d) => `<td><span class="sat-dist" role="img" aria-label="${[5, 4, 3, 2, 1].map((L, i) => `ระดับ ${L} ${d[i]} คน`).join(", ")}">${d.map((c, i) => (c ? `<span class="sat-l${5 - i}" style="flex:${c}" title="ระดับ ${5 - i}: ${c} คน">${c}</span>` : "")).join("")}</span></td>`;
    const say = (k, h) => { const L = rows.map((r) => r[k]).filter(Boolean); return `<details class="td-details"><summary>${h} (${L.length})</summary><ul>${L.map((t) => `<li>${esc(t)}</li>`).join("") || "<li>ยังไม่มีความคิดเห็น</li>"}</ul></details>`; };
    return `${gateView()}<section class="td-card"><div class="td-toolbar"><h2>ผลประเมิน</h2>
        <label>ฉบับ <select data-kind><option value="student">นักเรียน</option>${S.d.admin ? `<option value="teacher" ${S.kind === "teacher" ? "selected" : ""}>ครู</option>` : ""}</select></label>
        ${S.kind === "student" ? `<label>ห้อง <select data-room><option value="">ทุกห้อง</option>${roomsOf().map((r) => `<option ${S.room === r ? "selected" : ""} value="${esc(r)}">ม.${esc(r)}</option>`).join("")}</select></label>` : ""}
        <button type="button" class="btn btn-outline btn-sm" data-csv ${n ? "" : "disabled"}>⬇️ ตารางสรุป (CSV)</button><button type="button" class="btn btn-outline btn-sm" data-raw ${n ? "" : "disabled"}>⬇️ คำตอบรายแถว (CSV)</button>
        <button type="button" class="td-link" data-reload>⟳ โหลดใหม่</button></div>
      ${!n ? "<p>ยังไม่มีผู้ตอบ</p>" : `<div class="td-tiles">
        <div class="td-tile"><div class="td-tile-label">ผู้ตอบ</div><div class="td-tile-value">${n} คน</div></div>
        <div class="td-tile"><div class="td-tile-label">ค่าเฉลี่ยรวม</div><div class="td-tile-value">${f2(x.m)}</div><div class="td-tile-sub">S.D. ${f2(x.sd)}</div></div>
        <div class="td-tile"><div class="td-tile-label">ระดับความพึงพอใจ</div><div class="td-tile-value">${level(x.m)}</div></div>
        ${S.kind === "student" ? `<div class="td-tile"><div class="td-tile-label">ความเชื่อมั่น (α)</div><div class="td-tile-value">${f2(x.alpha)}</div><div class="td-tile-sub">${n < 30 ? "แสดงเมื่อตอบครบ 30 คน" : "ครอนบาคทั้งฉบับ"}</div></div>` : ""}</div>
      <div class="sat-legend" aria-hidden="true">${SF.LEVELS.map(([v, l]) => `<span><i class="sat-l${v}"></i>${v} ${l}</span>`).join("")}</div>
      <div class="td-scroll"><table class="td-table mt-num sat-table"><thead><tr><th>ข้อ</th><th>รายการประเมิน</th><th>จำนวนผู้ตอบแต่ละระดับ</th><th>ค่าเฉลี่ย</th><th>S.D.</th><th>แปลผล</th>${st ? "<th>อำนาจจำแนก (r)</th>" : ""}</tr></thead><tbody>
        ${x.groups.map((g) => tr("sat-g", `<th colspan="2" scope="rowgroup">${esc(g.name)}</th>`, g.m, g.sd) + g.items.map((i) => tr("", `<td>${i.no}</td><td>${esc(i.t)}</td>`, i.m, i.sd, bar(i.dist), i.r)).join("")).join("")}
        ${tr("sat-g", `<th colspan="2" scope="row">รวมทุกด้าน</th>`, x.m, x.sd)}</tbody></table></div>
      ${st ? `<p class="td-mut">ค่า r และ α แสดงเมื่อมีผู้ตอบตั้งแต่ 30 คน ใช้ตรวจคุณภาพเครื่องมือในรอบทดลองใช้ (เลือกดูเฉพาะห้องที่ทดลองใช้ได้)</p>` : ""}
      ${say("like", SF.FORMS[S.kind].open[0])}${say("improve", SF.FORMS[S.kind].open[1])}`}</section>`;
  }
  function download(name, rows) {
    const cell = (v) => { let t = String(v == null ? "" : v); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    a.download = `CT-M4_satisfaction_${S.kind}_${name}${S.kind === "student" && S.room ? "_M" + S.room.replace("/", "-") : ""}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function csvSummary() {
    const rows = rowsNow(), x = stats(S.kind, rows), out = [["ข้อ", "รายการประเมิน", "ระดับ 5", "ระดับ 4", "ระดับ 3", "ระดับ 2", "ระดับ 1", "ค่าเฉลี่ย", "S.D.", "แปลผล", "อำนาจจำแนก (r)"]];
    x.groups.forEach((g) => { out.push(["", g.name, "", "", "", "", "", f2(g.m), f2(g.sd), level(g.m)]); g.items.forEach((i) => out.push([i.no, i.t].concat(i.dist, [f2(i.m), f2(i.sd), level(i.m), S.kind === "student" ? f2(i.r) : ""]))); });
    out.push(["", `รวมทุกด้าน (n = ${rows.length})`, "", "", "", "", "", f2(x.m), f2(x.sd), level(x.m)]);
    if (x.alpha != null && S.kind === "student") out.push(["", "ความเชื่อมั่นทั้งฉบับ (Cronbach's alpha)", "", "", "", "", "", f2(x.alpha)]);
    download("summary", out);
  }
  function csvRaw() {
    const F = SF.FORMS[S.kind], st = S.kind === "student", head = st ? ["ห้อง", "อุปกรณ์"] : [];
    download("raw", [head.concat(Array.from({ length: 20 }, (_, i) => "ข้อ " + (i + 1)), F.open)].concat(rowsNow().map((r) => (st ? ["ม." + r.room, r.dev] : []).concat(r.a, [r.like, r.improve]))));
  }

  const shell = (inner) => { root.innerHTML = `<nav class="td-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" class="td-tab ${S.tab === k ? "on" : ""}" aria-selected="${S.tab === k}" data-tab="${k}">${l}</button>`).join("")}</nav><div id="ts-view">${inner}</div>`; return document.getElementById("ts-view"); };
  const note = (h) => `<section class="td-card">${h}</section>`;
  const OLD = note(`<div class="callout"><b>ยังใช้แบบประเมินไม่ได้</b> สคริปต์ของชีตหลัก (data-CT-M4) ยังเป็นรุ่นเก่า กรุณาวาง Code.gs ชุดใหม่ แล้ว Deploy → Manage deployments → New version</div>`);
  function reauth() {
    shell(note(`<h2>🔑 กรุณาลงชื่อเข้าใช้อีกครั้ง</h2><div id="ts-google"></div>`));
    SS.renderReauthButton(document.getElementById("ts-google"), () => show());
  }
  async function submit(data, authEl) {
    const tok = await SS.getFreshIdToken();
    const d = tok ? await SF.post(Object.assign({ action: "satisSave", idToken: tok }, data)) : { ok: false, error: "login_required" };
    if (d && d.ok) { shell(SF.THANKS); S.d = null; window.scrollTo(0, 0); return { ok: true }; }
    if (d && d.error === "login_required") SS.renderReauthButton(authEl, () => { authEl.textContent = "ลงชื่อเข้าใช้แล้ว กดส่งแบบประเมินได้เลย"; });
    return { ok: false, message: SF.errText(d) };
  }
  let seq = 0;
  async function show() {
    const me = ++seq, t = SS.getTeacherSession();
    const h = (location.hash || "").slice(1);
    const adminView = !!t && t.role === "admin" && SS.getViewMode && SS.getViewMode() === "admin";
    TABS = adminView ? ADMIN_TABS : TEACHER_TABS;
    if (adminView) {
      const bd = document.getElementById("ts-hero-badge"), sb = document.getElementById("ts-hero-sub");
      if (bd) bd.textContent = "สำหรับผู้ดูแลระบบ";
      if (sb) sb.textContent = "ผลแบบประเมินฉบับนักเรียนและฉบับครู พร้อมค่าเฉลี่ย S.D. การแปลผล ค่าคุณภาพเครื่องมือ และการเปิด/ปิดแบบประเมิน";
    }
    S.tab = TABS.some((x) => x[0] === h) ? h : TABS[0][0];
    document.querySelectorAll(".sidebar-sublink").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "teacher-satisfaction.html#" + S.tab));
    if (!t || (t.role !== "teacher" && t.role !== "admin")) { root.innerHTML = note(`<div class="callout">หน้านี้สำหรับครูผู้สอน กรุณา <a href="login.html?next=teacher-satisfaction.html">ลงชื่อเข้าใช้ด้วยบัญชีครู</a></div>`); return; }
    if (S.tab === "preview") {
      const v = shell(`<div class="callout">👁️ ตัวอย่างที่นักเรียนเห็น กดเลือกได้แต่ไม่บันทึก</div><div id="ts-pre"></div>`);
      SF.mount(v.querySelector("#ts-pre"), "student", { preview: true });
      return;
    }
    if (S.tab === "previewT") {
      const v = shell(`<div class="callout">👁️ ตัวอย่างฉบับครู กดเลือกได้แต่ไม่บันทึก</div><div id="ts-pre"></div>`);
      SF.mount(v.querySelector("#ts-pre"), "teacher", { preview: true });
      return;
    }
    if (S.tab === "results" && S.d) { shell(resultsView()); return; }
    shell(note("<p>⏳ กำลังโหลด...</p>"));
    const tok = await SS.getFreshIdToken();
    if (me !== seq) return;
    if (!tok) { reauth(); return; }
    const d = await SS.apiGet(S.tab === "form" ? "satisStatus" : "satisReport", { idToken: tok });
    if (me !== seq) return;
    if (d && d.error === "login_required") { reauth(); return; }
    if (d && d.ok && !("open" in d) && !d.gate) { shell(OLD); return; }
    if (!d || !d.ok) { shell(note(`<div class="callout">โหลดไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่</div><button type="button" class="btn btn-outline" data-reload>ลองใหม่</button>`)); return; }
    if (S.tab === "results") { S.d = d; shell(resultsView()); return; }
    if (d.done) { shell(SF.THANKS); return; }
    if (d.open) { SF.mount(shell(""), "teacher", { submit }); return; }
    const v = shell(`<div class="callout">🔒 ยังไม่เปิดรับคำตอบฉบับครู (ผู้ดูแลระบบจะเปิดให้ตอบ) ด้านล่างเป็นตัวอย่างข้อคำถาม</div><div id="ts-pre"></div>`);
    SF.mount(v.querySelector("#ts-pre"), "teacher", { preview: true });
  }
  async function setGate(rooms, open) {
    if (S.busy || !rooms.length) return;
    S.busy = true; S.msg = ""; shell(resultsView());
    const tok = await SS.getFreshIdToken();
    const d = tok ? await SF.post({ action: "satisGate", idToken: tok, rooms, open }) : { ok: false, error: "login_required" };
    S.busy = false;
    if (d && d.ok && d.gate) { S.d.gate = d.gate; S.msg = open ? "✅ เปิดแล้ว" : "🔒 ปิดแล้ว"; }
    else S.msg = "⚠️ บันทึกไม่สำเร็จ" + (d && d.error === "login_required" ? " กรุณาลงชื่อเข้าใช้อีกครั้ง" : "");
    if (S.tab === "results") shell(resultsView());
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.tab) { if (location.hash === "#" + b.dataset.tab) show(); else location.hash = b.dataset.tab; }
    else if ("gate" in b.dataset) setGate([b.dataset.gate], b.dataset.on === "1");
    else if ("all" in b.dataset) setGate(roomsOf(), b.dataset.all === "1");
    else if ("reload" in b.dataset) { S.d = null; show(); }
    else if ("csv" in b.dataset) csvSummary();
    else if ("raw" in b.dataset) csvRaw();
  });
  root.addEventListener("change", (e) => {
    if (e.target.matches("[data-kind]")) { S.kind = e.target.value; shell(resultsView()); }
    if (e.target.matches("[data-room]")) { S.room = e.target.value; shell(resultsView()); }
  });
  window.addEventListener("hashchange", show);
  // รอให้ main.js ตั้งโหมดครู/admin (?as=) ก่อน จึงเลือกแท็บตามโหมดได้ถูกต้อง
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show);
  else show();
})();
