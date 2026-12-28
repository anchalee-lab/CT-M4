/* ==========================================================================
   แท็บ "คะแนนกลางภาค" ในแผงควบคุมครู — ครูสั่ง 2026-12-28
   คะแนนกลางภาค 20 = คะแนนข้อสอบ (เต็ม 32 ÷ 2 = 16) + คะแนนเพิ่มที่ครูกรอกทีละคน ทีละห้อง (4)
     1) อัปโหลดไฟล์คะแนนข้อสอบ .xlsx/.csv → จับคู่ด้วยรหัสนักเรียน (หรือห้อง+เลขที่) → ตรวจตัวอย่าง → ยืนยัน
     2) กรอกคะแนนเพิ่มในตารางของห้อง → บันทึก
   ฝั่งชีต: Code.gs POST midtermSave (kind raw/extra) → แท็บ Midterm_Scores; อ่านผ่าน teacherReport (s.midterm)
   นักเรียนดูของตนเองที่ midterm-score.html เฉพาะห้องที่ครูเปิด (POST midtermGate; ค่าเริ่มต้น = ปิด)
   ใช้: window.TDMidterm.init({ root, state, visible, render }) แล้วเรียก .view()
   ========================================================================== */
(function () {
  "use strict";
  const RAW_MAX = 32, EXTRA_MAX = 4;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const roomKey = (r) => String(r == null ? "" : r).replace(/[^0-9/]/g, "");
  const fmt = (n) => (n == null ? "–" : String(Math.round(n * 100) / 100));
  const text = (v) => (v == null ? "" : String(v).trim());

  let C = null; // { root, state, visible, render }
  const M = { draft: {}, busy: "", msg: "", bad: false, file: null, sheets: null, col: "", parsed: null, fileError: "", upMsg: "" };

  /** ข้อความ → คะแนน (ทศนิยมไม่เกิน 2 ตำแหน่ง) หรือ null ถ้าไม่ใช่ตัวเลขในช่วง 0–max */
  function toScore(v, max) {
    const t = text(v);
    if (!/^\d+(\.\d+)?$/.test(t)) return null;
    const n = Math.round(Number(t) * 100) / 100;
    return n <= max ? n : null;
  }
  const scoreOf = (s) => {
    const m = s.midterm || {};
    const raw = m.raw == null ? null : m.raw, extra = m.extra == null ? null : m.extra;
    return { raw, exam: raw == null ? null : raw / 2, extra, total: raw == null || extra == null ? null : raw / 2 + extra };
  };
  const draftOf = (s) => (s.id in M.draft ? M.draft[s.id] : null);
  const dirtyIds = () => Object.keys(M.draft);

  /* ---------- อ่านไฟล์คะแนน ---------- */
  const ID_RE = /รหัส|student_?id|^id$/i, ROOM_RE = /ห้อง|room|class/i, NO_RE = /เลขที่|^no\.?$|number/i, NAME_RE = /ชื่อ|สกุล|คำนำหน้า|name|อีเมล|e-?mail/i;
  function headerOf(rows) {
    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const h = Array.from(rows[i] || [], text);
      const id = h.findIndex((x) => ID_RE.test(x)), room = h.findIndex((x) => ROOM_RE.test(x)), no = h.findIndex((x) => NO_RE.test(x));
      if (id >= 0 || (room >= 0 && no >= 0)) {
        const scores = h.map((x, k) => ({ x, k })).filter((o) => o.x && ![id, room, no].includes(o.k) && !NAME_RE.test(o.x));
        return { row: i, id, room, no, scores };
      }
    }
    return null;
  }
  function pickColumn(names) {
    const rules = [/32|ดิบ|raw/i, /กลางภาค|midterm/i, /คะแนน|score/i];
    for (const re of rules) { const hit = names.find((n) => re.test(n)); if (hit) return hit; }
    return names[0] || "";
  }
  function roomCell(v) {
    if (v && typeof v === "object" && "date" in v) { // Excel เปลี่ยน 4/12 เป็นวันที่
      const d = window.XlsxLite.serialToDM(v.date);
      return d.m <= 6 && d.d > 6 ? d.m + "/" + d.d : d.d + "/" + d.m;
    }
    return roomKey(v);
  }
  function parse() {
    const heads = M.sheets.map((sh) => ({ sh, h: headerOf(sh.rows) })).filter((x) => x.h && x.h.scores.length);
    if (!heads.length) throw new Error("ไม่พบหัวคอลัมน์ \"รหัสนักเรียน\" (หรือ \"ห้อง\" กับ \"เลขที่\") และคอลัมน์คะแนน กรุณาใช้แม่แบบจากหน้านี้");
    const names = [];
    heads.forEach((x) => x.h.scores.forEach((o) => { if (!names.includes(o.x)) names.push(o.x); }));
    if (!names.includes(M.col)) M.col = pickColumn(names);
    const byId = {}, bySeat = {};
    C.state.students.forEach((s) => { byId[s.id] = s; bySeat[s.roomKey + "#" + s.no] = s; });
    const rows = [], problems = [], seen = {};
    let blank = 0;
    heads.forEach(({ sh, h }) => {
      const col = h.scores.find((o) => o.x === M.col);
      if (!col) return;
      for (let i = h.row + 1; i < sh.rows.length; i++) {
        const r = sh.rows[i] || [];
        const id = h.id >= 0 ? text(r[h.id]).replace(/^'/, "").replace(/\.0+$/, "").replace(/\s/g, "") : "";
        const room = h.room >= 0 ? roomCell(r[h.room]) : "", no = h.no >= 0 ? text(r[h.no]).replace(/\.0+$/, "") : "";
        if (!id && !(room && no)) continue;
        const cell = r[col.k], v = cell && typeof cell === "object" ? "วันที่" : text(cell);
        if (v === "") { blank++; continue; }
        const s = id ? byId[id] : bySeat[room + "#" + no];
        const where = (heads.length > 1 ? sh.name + " " : "") + "แถว " + (i + 1);
        const who = s ? `ม.${s.roomKey} เลขที่ ${s.no} ${s.name}` : id ? "รหัส " + id : `ม.${room} เลขที่ ${no}`;
        const raw = toScore(v, RAW_MAX);
        if (!s) problems.push([where, who, "ไม่พบนักเรียนคนนี้ในห้องที่ครูดูแล"]);
        else if (raw == null) problems.push([where, who, `"${v}" ไม่ใช่คะแนน 0–${RAW_MAX} (ขาดสอบให้เว้นว่าง)`]);
        else if (seen[s.id]) { problems.push([where, who, "ซ้ำกับ " + seen[s.id].where + " จึงไม่ใช้ทั้งสองแถว"]); seen[s.id].dup = true; }
        else { seen[s.id] = { s, raw, where }; rows.push(seen[s.id]); }
      }
    });
    const ok = rows.filter((x) => !x.dup);
    M.parsed = { names, rows: ok, problems, blank };
    if (!ok.length && !problems.length) M.fileError = "คอลัมน์ \"" + M.col + "\" ยังไม่มีคะแนน";
  }
  function reparse() {
    M.fileError = ""; M.parsed = null;
    try { parse(); } catch (e) { M.fileError = String((e && e.message) || e); }
    C.render();
  }
  async function onFile(file) {
    if (!file) return;
    M.file = file; M.sheets = null; M.parsed = null; M.col = ""; M.fileError = ""; M.upMsg = "";
    if (file.size > 5 * 1048576) { M.fileError = "ไฟล์ใหญ่เกิน 5 MB"; C.render(); return; }
    try { M.sheets = await window.XlsxLite.read(file); } catch (e) {
      const m = String((e && e.message) || e);
      M.fileError = m === "old_xls" ? "ไฟล์ .xls รุ่นเก่ายังไม่รองรับ กรุณาบันทึกเป็น .xlsx"
        : m === "browser_no_decompress" ? "เบราว์เซอร์นี้อ่าน .xlsx ไม่ได้ กรุณาอัปเดตเบราว์เซอร์ หรือบันทึกเป็น CSV UTF-8"
        : "อ่านไฟล์ไม่ได้ กรุณาใช้ไฟล์ .xlsx หรือ .csv";
      C.render(); return;
    }
    reparse();
  }
  function template() {
    const rooms = C.state.room ? [C.state.room] : C.state.rooms;
    const rows = [["รหัสนักเรียน", "ห้อง", "เลขที่", "ชื่อ-สกุล", "คะแนนกลางภาค (เต็ม 32)"]];
    rooms.forEach((rm) => roomList(rm).forEach((s) => rows.push([s.id, s.roomKey, String(s.no), s.name, scoreOf(s).raw])));
    const blob = window.XlsxLite.write([{ name: "คะแนนกลางภาค", rows, cols: [14, 9, 8, 32, 26], textCols: [0, 1, 2], header: true }]);
    window.XlsxLite.download(blob, `CT-M4_midterm_${C.state.room ? "M" + C.state.room.replace("/", "-") : rooms.length + "rooms"}.xlsx`);
  }

  /* ---------- บันทึก ---------- */
  const ERR = { teacher_only: "การลงชื่อเข้าใช้หมดอายุ กรุณาลงชื่อเข้าใช้อีกครั้ง", network: "ส่งข้อมูลไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่" };
  const ROW_ERR = { not_in_roster: "ไม่อยู่ในรายชื่อ", not_your_room: "ไม่ใช่ห้องที่ครูสอน", bad_score: "คะแนนไม่ถูกต้อง", duplicate: "ซ้ำ" };
  async function send(kind, rows) {
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) return { ok: false, error: "teacher_only" };
    try {
      const r = await fetch(window.SheetsSync.getWebAppUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "midtermSave", idToken: tok, kind, rows, fileName: kind === "raw" && M.file ? M.file.name : "" }) });
      return await r.json();
    } catch (_) { return { ok: false, error: "network" }; }
  }
  async function setGate(rooms, open) {
    if (M.busy || !rooms.length) return;
    const label = rooms.length > 1 ? rooms.length + " ห้อง" : "ม." + rooms[0];
    if (open && !confirm(`เปิดให้นักเรียน ${label} เห็นคะแนนกลางภาคของตนเองใช่ไหม`)) return;
    M.busy = "gate"; M.gateMsg = ""; C.render();
    const tok = await window.SheetsSync.getFreshIdToken();
    let d = { ok: false, error: "teacher_only" };
    if (tok) {
      try {
        const r = await fetch(window.SheetsSync.getWebAppUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "midtermGate", idToken: tok, rooms, open }) });
        d = await r.json();
      } catch (_) { d = { ok: false, error: "network" }; }
    }
    M.busy = "";
    if (d && d.ok && d.gate) { C.state.R.midtermGate = d.gate; M.gateMsg = open ? `✅ เปิดให้ ${esc(label)} เห็นคะแนนแล้ว` : `🔒 ปิด ${esc(label)} แล้ว`; }
    else M.gateMsg = "⚠️ " + errText(d);
    C.render();
  }
  function errText(d) {
    if (d && d.error === "invalid_rows") return "ยังไม่ได้บันทึก: " + (d.errors || []).slice(0, 5).map((e) => `รหัส ${esc(e.id)} ${ROW_ERR[e.error] || ""}`).join(", ");
    return "บันทึกไม่สำเร็จ " + (ERR[d && d.error] || "สคริปต์ของชีตหลักอาจยังเป็นรุ่นเก่า (วาง Code.gs แล้ว Deploy → New version)");
  }
  async function saveRaw() {
    if (M.busy || !M.parsed) return;
    const items = M.parsed.rows;
    M.busy = "raw"; M.upMsg = ""; C.render();
    const d = await send("raw", items.map((x) => ({ id: x.s.id, v: x.raw })));
    M.busy = "";
    if (d && d.ok && d.saved) {
      items.forEach((x) => { x.s.midterm = Object.assign({}, x.s.midterm, { raw: x.raw, rawAt: d.at }); });
      M.upMsg = `✅ บันทึกคะแนนข้อสอบ ${d.saved} คนแล้ว`; M.bad = false;
      M.parsed = null; M.sheets = null; M.file = null;
    } else { M.fileError = errText(d); }
    C.render();
  }
  async function saveExtra() {
    if (M.busy) return;
    const ids = dirtyIds();
    const wrong = ids.filter((id) => text(M.draft[id]) !== "" && toScore(M.draft[id], EXTRA_MAX) == null);
    if (wrong.length) { M.msg = `⚠️ คะแนนเพิ่มต้องเป็นตัวเลข 0–${EXTRA_MAX} (ยังไม่ถูกต้อง ${wrong.length} คน)`; M.bad = true; C.render(); return; }
    if (!ids.length) return;
    const sent = Object.assign({}, M.draft);
    M.busy = "extra"; M.msg = ""; C.render();
    const d = await send("extra", ids.map((id) => ({ id, v: text(sent[id]) })));
    M.busy = "";
    if (d && d.ok && d.saved) {
      const byId = {};
      C.state.students.forEach((s) => { byId[s.id] = s; });
      ids.forEach((id) => {
        if (byId[id]) byId[id].midterm = Object.assign({}, byId[id].midterm, { extra: toScore(sent[id], EXTRA_MAX), extraAt: d.at });
        if (M.draft[id] === sent[id]) delete M.draft[id];
      });
      M.msg = `✅ บันทึกคะแนนเพิ่ม ${d.saved} คนแล้ว`; M.bad = false;
    } else { M.msg = errText(d); M.bad = true; }
    C.render();
  }

  /* ---------- หน้าจอ ---------- */
  function roomList(rm) {
    return C.state.students.filter((s) => s.roomKey === rm).sort((a, b) => (Number(a.no) || 999) - (Number(b.no) || 999));
  }
  function viewPreview() {
    const p = M.parsed;
    const changed = p.rows.filter((x) => { const o = scoreOf(x.s).raw; return o != null && o !== x.raw; }).length;
    const rooms = {};
    p.rows.forEach((x) => { rooms[x.s.roomKey] = (rooms[x.s.roomKey] || 0) + 1; });
    return `<div class="aa-preview td-card">
      <h3>ตรวจก่อนบันทึก</h3>
      <p>ไฟล์ <b>${esc(M.file.name)}</b> · ใช้คะแนนจากคอลัมน์ ${p.names.length > 1
        ? `<select data-mt-col>${p.names.map((n) => `<option ${n === M.col ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>` : `<b>${esc(M.col)}</b>`}</p>
      <p>พร้อมบันทึก <b>${p.rows.length}</b> คน ${Object.keys(rooms).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((r) => `<span class="td-chip td-chip-ok">ม.${esc(r)}: ${rooms[r]}/${roomList(r).length} คน</span>`).join(" ")}
        ${changed ? `<span class="td-chip td-chip-warn">แก้คะแนนเดิม ${changed} คน</span>` : ""} ${p.blank ? `<span class="td-mut">· ช่องว่าง ${p.blank} คน (ไม่บันทึก)</span>` : ""}</p>
      ${p.problems.length ? `<div class="callout aa-err" role="alert"><b>มี ${p.problems.length} แถวที่จะไม่ถูกบันทึก</b></div>
        <div class="td-scroll mt-short"><table class="td-table td-small"><thead><tr><th>แถว</th><th>นักเรียน</th><th>ปัญหา</th></tr></thead><tbody>
        ${p.problems.map((x) => `<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td><td class="aa-bad">${esc(x[2])}</td></tr>`).join("")}</tbody></table></div>` : ""}
      ${p.rows.length ? `<div class="td-scroll mt-short"><table class="td-table td-small mt-num"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ-สกุล</th><th>คะแนนดิบ (/32)</th><th>นักเรียนจะเห็น (/16)</th></tr></thead><tbody>
        ${p.rows.map((x) => { const o = scoreOf(x.s).raw; return `<tr><td>${esc(x.s.roomKey)}</td><td>${esc(x.s.no)}</td><td>${esc(x.s.name)}</td><td>${o != null && o !== x.raw ? `<s class="td-mut">${fmt(o)}</s> ` : ""}${fmt(x.raw)}</td><td><b>${fmt(x.raw / 2)}</b></td></tr>`; }).join("")}</tbody></table></div>` : ""}
      <div class="aa-actions"><button type="button" class="btn btn-primary" data-mt="save-raw" ${M.busy || !p.rows.length ? "disabled" : ""}>${M.busy === "raw" ? "⏳ กำลังบันทึก..." : `✅ ยืนยันบันทึก ${p.rows.length} คน`}</button>
        <button type="button" class="btn btn-outline" data-mt="cancel" ${M.busy ? "disabled" : ""}>ยกเลิก</button></div></div>`;
  }
  function viewUpload() {
    const rm = C.state.room;
    return `<section class="td-card"><h2>1) อัปโหลดคะแนนข้อสอบกลางภาค <small class="td-mut">(เต็ม 32)</small></h2>
      <p>ใส่คะแนนดิบเต็ม 32 ระบบหาร 2 ให้เอง · 1 ไฟล์ใส่ได้หลายห้อง · อัปโหลดซ้ำได้ คะแนนใหม่จะแทนคะแนนเดิม</p>
      <div class="aa-actions"><button type="button" class="btn btn-outline" data-mt="tpl">⬇️ แม่แบบพร้อมรายชื่อ ${rm ? "ม." + esc(rm) : "ทุกห้อง"} (.xlsx)</button></div>
      <label class="aa-drop" data-mt-drop><input type="file" data-mt-file accept=".xlsx,.csv" class="mt-file">
        <span class="aa-drop-icon" aria-hidden="true">📤</span><b>${M.file ? esc(M.file.name) : "เลือกไฟล์คะแนน หรือลากไฟล์มาวางที่นี่"}</b>
        <span class="td-mut">.xlsx หรือ .csv ที่มีคอลัมน์รหัสนักเรียน (หรือห้องกับเลขที่) และคะแนน</span></label>
      ${M.fileError ? `<div class="callout aa-err" role="alert">${M.sheets ? M.fileError : esc(M.fileError)}</div>` : ""}
      ${M.upMsg ? `<div class="callout aa-ok" role="status">${M.upMsg}</div>` : ""}
      ${M.parsed && (M.parsed.rows.length || M.parsed.problems.length || M.parsed.names.length > 1) ? viewPreview() : ""}</section>`;
  }
  function totalText(s, typed) {
    const x = scoreOf(s), ex = typed == null ? x.extra : toScore(typed, EXTRA_MAX);
    return x.exam == null || ex == null ? "–" : fmt(x.exam + ex);
  }
  function saveBar() {
    const n = dirtyIds().length;
    return `<button type="button" class="btn btn-primary" data-mt="save-extra" ${n && !M.busy ? "" : "disabled"}>${M.busy === "extra" ? "⏳ กำลังบันทึก..." : `💾 บันทึกคะแนนเพิ่ม${n ? ` (${n} คน)` : ""}`}</button>`;
  }
  function viewEntry() {
    const st = C.state;
    const chips = `<div class="aa-rooms">${st.rooms.map((rm) => {
      const L = roomList(rm), a = L.filter((s) => scoreOf(s).raw != null).length, b = L.filter((s) => scoreOf(s).extra != null).length;
      return `<button type="button" class="aa-room ${st.room === rm ? "on" : ""}" data-mt-room="${esc(rm)}" aria-pressed="${st.room === rm}">ม.${esc(rm)} <small>ข้อสอบ ${a}/${L.length} · เพิ่ม ${b}/${L.length}</small></button>`;
    }).join("")}</div>`;
    const head = `<div class="td-toolbar"><h2>2) กรอกคะแนนเพิ่มรายคน <small class="td-mut">(เต็ม 4)</small></h2>${st.room ? `<button type="button" class="btn btn-outline btn-sm" data-csv="midterm">⬇️ CSV</button>` : ""}</div>`;
    if (!st.room) return `<section class="td-card">${head}<p>เลือกห้องที่จะกรอกคะแนน</p>${chips}</section>`;
    const list = C.visible();
    const tot = list.map((s) => scoreOf(s).total).filter((x) => x != null);
    return `<section class="td-card">${head}${chips}
      <p class="td-mut">พิมพ์คะแนน 0–4 แล้วกด Enter เพื่อไปคนถัดไป (ใส่ทศนิยมได้ เช่น 3.5) เสร็จแล้วกดบันทึก${tot.length ? ` · เฉลี่ยรวมของห้อง ${fmt(tot.reduce((a, b) => a + b, 0) / tot.length)}/20 (${tot.length} คน)` : ""}</p>
      <div class="td-scroll"><table class="td-table mt-num"><thead><tr><th>เลขที่</th><th>รหัส</th><th>ชื่อ-สกุล</th><th>ข้อสอบดิบ (/32)</th><th>หาร 2 (/16)</th><th>คะแนนเพิ่ม (/4)</th><th>รวม (/20)</th></tr></thead><tbody>
      ${list.map((s) => { const x = scoreOf(s), d = draftOf(s); const val = d == null ? (x.extra == null ? "" : fmt(x.extra)) : d;
        const bad = text(val) !== "" && toScore(val, EXTRA_MAX) == null;
        return `<tr><td>${esc(s.no)}</td><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td>${fmt(x.raw)}</td><td>${fmt(x.exam)}</td>
          <td><input class="mt-in ${d != null ? "mt-dirty" : ""}" data-mt-extra="${esc(s.id)}" inputmode="decimal" autocomplete="off" maxlength="5" value="${esc(val)}" aria-label="คะแนนเพิ่มของ ${esc(s.name)}" ${bad ? 'aria-invalid="true"' : ""} ${M.busy === "extra" ? "disabled" : ""}></td>
          <td><b data-mt-total>${totalText(s, d)}</b></td></tr>`; }).join("") || `<tr><td colspan="7" class="td-mut">ไม่พบนักเรียน</td></tr>`}</tbody></table></div>
      <div class="aa-actions mt-bar"><span data-mt-bar>${saveBar()}</span><span role="status" class="${M.bad ? "aa-bad" : ""}" data-mt-msg>${M.msg}</span></div></section>`;
  }
  function viewGate() {
    const gate = C.state.R.midtermGate, rooms = C.state.rooms;
    if (!gate) return `<section class="td-card"><h2>👁️ การมองเห็นของนักเรียน</h2><p><span class="td-chip td-chip-bad">🔒 ปิดทุกห้อง</span></p>
      <p>ปุ่มเปิดให้นักเรียนเห็นจะใช้ได้หลังวาง Code.gs ชุดใหม่ แล้ว Deploy → Manage deployments → New version</p></section>`;
    const on = rooms.filter((r) => gate[r]), off = rooms.filter((r) => !gate[r]), dis = M.busy ? "disabled" : "";
    return `<section class="td-card"><h2>👁️ การมองเห็นของนักเรียน</h2>
      <p>ห้องที่ปิดอยู่ นักเรียนจะไม่เห็นคะแนน ครูกรอกและแก้คะแนนได้ตามปกติ</p>
      <div class="aa-rooms">${rooms.map((r) => `<span class="aa-room ${gate[r] ? "on" : ""}">ม.${esc(r)} <small>${gate[r] ? "✅ เปิดอยู่" : "🔒 ปิดอยู่"}</small>
        <button type="button" class="td-link" data-mt-gate="${esc(r)}" data-mt-open="${gate[r] ? "" : "1"}" aria-label="${gate[r] ? "ปิด" : "เปิด"} ม.${esc(r)}" ${dis}>${gate[r] ? "ปิด" : "เปิดให้เห็น"}</button></span>`).join("")}</div>
      <div class="aa-actions"><button type="button" class="btn btn-outline btn-sm" data-mt="gate-on" ${off.length && !M.busy ? "" : "disabled"}>เปิดทุกห้อง</button>
        <button type="button" class="btn btn-outline btn-sm" data-mt="gate-off" ${on.length && !M.busy ? "" : "disabled"}>ปิดทุกห้อง</button>
        <span role="status">${M.busy === "gate" ? "⏳ กำลังบันทึก..." : M.gateMsg || ""}</span></div></section>`;
  }
  function view() {
    if (!C.state.R.hasMidterm) return `<section class="td-card"><div class="callout"><b>ยังใช้คะแนนกลางภาคไม่ได้</b> สคริปต์ของชีตหลัก (data-CT-M4) ยังเป็นรุ่นเก่า กรุณาวาง Code.gs ชุดใหม่ แล้ว Deploy → Manage deployments → New version</div></section>`;
    return `<section class="td-card mt-formula"><h2>📝 คะแนนกลางภาค 20 คะแนน</h2>
      <p><b>ข้อสอบ 32 ÷ 2 = 16</b> + <b>คะแนนเพิ่มที่ครูกรอก 4</b> = <b>20</b></p>
      <p class="td-mut">นักเรียนเห็นคะแนนเมื่อครูเปิดห้องแล้วเท่านั้น เห็นเฉพาะของตนเอง และไม่เห็นคะแนนดิบเต็ม 32</p></section>
      ${viewGate()}${viewUpload()}${viewEntry()}`;
  }

  function init(ctx) {
    C = ctx;
    C.root.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-mt-room]");
      if (rm) { C.state.room = rm.dataset.mtRoom; try { sessionStorage.setItem("td_room", C.state.room); } catch (_) {} M.msg = ""; C.render(); return; }
      const gt = e.target.closest("[data-mt-gate]");
      if (gt) { setGate([gt.dataset.mtGate], gt.dataset.mtOpen === "1"); return; }
      const b = e.target.closest("[data-mt]");
      if (!b) return;
      if (b.dataset.mt === "tpl") template();
      if (b.dataset.mt === "save-raw") saveRaw();
      if (b.dataset.mt === "save-extra") saveExtra();
      if (b.dataset.mt === "gate-on") setGate(C.state.rooms.filter((r) => !C.state.R.midtermGate[r]), true);
      if (b.dataset.mt === "gate-off") setGate(C.state.rooms.filter((r) => C.state.R.midtermGate[r]), false);
      if (b.dataset.mt === "cancel") { M.parsed = null; M.sheets = null; M.file = null; M.fileError = ""; C.render(); }
    });
    C.root.addEventListener("change", (e) => {
      if (e.target.matches("[data-mt-file]")) onFile(e.target.files[0]);
      if (e.target.matches("[data-mt-col]")) { M.col = e.target.value; reparse(); }
    });
    C.root.addEventListener("input", (e) => {
      const id = e.target.dataset && e.target.dataset.mtExtra;
      if (!id) return;
      const s = C.state.students.find((x) => x.id === id), v = text(e.target.value), old = scoreOf(s).extra;
      if (v === (old == null ? "" : fmt(old))) delete M.draft[id]; else M.draft[id] = v;
      const bad = v !== "" && toScore(v, EXTRA_MAX) == null;
      e.target.classList.toggle("mt-dirty", id in M.draft);
      if (bad) e.target.setAttribute("aria-invalid", "true"); else e.target.removeAttribute("aria-invalid");
      e.target.closest("tr").querySelector("[data-mt-total]").textContent = totalText(s, v);
      C.root.querySelector("[data-mt-bar]").innerHTML = saveBar();
      M.msg = ""; M.bad = false; C.root.querySelector("[data-mt-msg]").textContent = "";
    });
    C.root.addEventListener("keydown", (e) => {
      if (!e.target.matches("[data-mt-extra]") || !["Enter", "ArrowDown", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      const all = Array.from(C.root.querySelectorAll("[data-mt-extra]"));
      const nx = all[all.indexOf(e.target) + (e.key === "ArrowUp" ? -1 : 1)];
      if (nx) { nx.focus(); nx.select(); }
    });
    ["dragover", "dragleave", "drop"].forEach((ev) => C.root.addEventListener(ev, (e) => {
      const z = e.target.closest && e.target.closest("[data-mt-drop]");
      if (!z) return;
      e.preventDefault();
      z.classList.toggle("over", ev === "dragover");
      if (ev === "drop" && e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]);
    }));
    window.addEventListener("beforeunload", (e) => { if (dirtyIds().length) { e.preventDefault(); e.returnValue = ""; } });
  }

  window.TDMidterm = { init, view, scoreOf, fmt };
})();
