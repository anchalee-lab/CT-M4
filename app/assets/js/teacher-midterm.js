/* ==========================================================================
   แท็บ "คะแนนกลางภาค" ในการจัดการสำหรับครู — ครูสั่ง 2026-12-28
   คะแนนกลางภาค 20 = คะแนนข้อสอบ (เต็ม 32 ÷ 2 = 16) + คะแนนเพิ่มที่ครูกรอกทีละคน ทีละห้อง (4)
     1) อัปโหลดไฟล์คะแนนข้อสอบ .xlsx/.csv → จับคู่ด้วยรหัสนักเรียน (หรือห้อง+เลขที่) → ตรวจตัวอย่าง → ยืนยัน
     2) คะแนนเพิ่ม: อัปโหลดไฟล์แบบเดียวกัน หรือกรอกในตารางของห้อง → บันทึก
   ฝั่งชีต: Code.gs POST midtermSave (kind raw/extra) → แท็บ Midterm_Scores / Midterm_Scores_2; อ่านผ่าน teacherReport (s.midterm / s.midterm2)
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
  const newM = () => ({ draft: {}, busy: "", msg: "", bad: false });
  // การอัปโหลดของแต่ละส่วน: raw = คะแนนข้อสอบ (32), extra = คะแนนเพิ่ม (4)
  const upload = (kind, max, title, head, rules, avoid) => ({ kind, max, title, head, rules, avoid, file: null, sheets: null, col: "", parsed: null, fileError: "", upMsg: "" });
  const newUP = (no) => ({
    raw: upload("raw", RAW_MAX, "คะแนนข้อสอบ", `คะแนนกลางภาค ครั้งที่ ${no} (เต็ม 32)`, [/32|ดิบ|raw/i, /กลางภาค|midterm/i, /คะแนน|score/i], /เพิ่ม|เต็ม\s*4|\/\s*4|ส่วนที่\s*2/),
    extra: upload("extra", EXTRA_MAX, "คะแนนเพิ่ม", `คะแนนเพิ่ม ครั้งที่ ${no} (เต็ม 4)`, [/เพิ่ม|เต็ม\s*4|\/\s*4|ส่วนที่\s*2|extra/i, /คะแนน|score/i], /32|ดิบ|raw/i)
  });
  /* กลางภาค 2 ครั้ง โครงสร้างเดียวกัน แยกแท็บชีต แยกการมองเห็น และแยกตัวเลขที่พิมพ์ค้าง
     key = ชื่อฟิลด์คะแนนใน teacherReport; M/UP/R ชี้ไปครั้งที่เลือกอยู่ (สลับไม่ได้ระหว่างบันทึก) */
  const ROUNDS = [
    { no: 1, key: "midterm", gate: "midtermGate", has: "hasMidterm", M: newM(), UP: newUP(1) },
    { no: 2, key: "midterm2", gate: "midtermGate2", has: "hasMidterm2", M: newM(), UP: newUP(2) }
  ];
  let R = ROUNDS[0], M = R.M, UP = R.UP;
  function setRound(no) {
    if (M.busy) return;
    R = ROUNDS.find((x) => x.no === no) || ROUNDS[0]; M = R.M; UP = R.UP;
    C.render();
  }

  /** ข้อความ → คะแนน (ทศนิยมไม่เกิน 2 ตำแหน่ง) หรือ null ถ้าไม่ใช่ตัวเลขในช่วง 0–max */
  function toScore(v, max) {
    const t = text(v);
    if (!/^\d+(\.\d+)?$/.test(t)) return null;
    const n = Math.round(Number(t) * 100) / 100;
    return n <= max ? n : null;
  }
  const scoreOf = (s, key) => {
    const m = s[key || R.key] || {};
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
  function pickColumn(U, names) {
    const fit = names.filter((n) => !U.avoid.test(n)), pool = fit.length ? fit : names;
    for (const re of U.rules) { const hit = pool.find((n) => re.test(n)); if (hit) return hit; }
    return pool[0] || "";
  }
  function roomCell(v) {
    if (v && typeof v === "object" && "date" in v) { // Excel เปลี่ยน 4/12 เป็นวันที่
      const d = window.XlsxLite.serialToDM(v.date);
      return d.m <= 6 && d.d > 6 ? d.m + "/" + d.d : d.d + "/" + d.m;
    }
    return roomKey(v);
  }
  function parse(U) {
    const heads = U.sheets.map((sh) => ({ sh, h: headerOf(sh.rows) })).filter((x) => x.h && x.h.scores.length);
    if (!heads.length) throw new Error("ไม่พบหัวคอลัมน์ \"รหัสนักเรียน\" (หรือ \"ห้อง\" กับ \"เลขที่\") และคอลัมน์คะแนน กรุณาใช้แม่แบบจากหน้านี้");
    const names = [];
    heads.forEach((x) => x.h.scores.forEach((o) => { if (!names.includes(o.x)) names.push(o.x); }));
    if (!names.includes(U.col)) U.col = pickColumn(U, names);
    const byId = {}, bySeat = {};
    C.state.students.forEach((s) => { byId[s.id] = s; bySeat[s.roomKey + "#" + s.no] = s; });
    const rows = [], problems = [], seen = {};
    let blank = 0;
    heads.forEach(({ sh, h }) => {
      const col = h.scores.find((o) => o.x === U.col);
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
        const score = toScore(v, U.max);
        if (!s) problems.push([where, who, "ไม่พบนักเรียนคนนี้ในห้องที่ครูดูแล"]);
        else if (score == null) problems.push([where, who, `"${v}" ไม่ใช่คะแนน 0–${U.max} (ยังไม่มีคะแนนให้เว้นว่าง)`]);
        else if (seen[s.id]) { problems.push([where, who, "ซ้ำกับ " + seen[s.id].where + " จึงไม่ใช้ทั้งสองแถว"]); seen[s.id].dup = true; }
        else { seen[s.id] = { s, score, where }; rows.push(seen[s.id]); }
      }
    });
    const ok = rows.filter((x) => !x.dup);
    U.parsed = { names, rows: ok, problems, blank };
    if (!ok.length && !problems.length) U.fileError = "คอลัมน์ \"" + U.col + "\" ยังไม่มีคะแนน";
  }
  function reparse(U) {
    U.fileError = ""; U.parsed = null;
    try { parse(U); } catch (e) { U.fileError = String((e && e.message) || e); }
    C.render();
  }
  async function onFile(U, file) {
    if (!file) return;
    U.file = file; U.sheets = null; U.parsed = null; U.col = ""; U.fileError = ""; U.upMsg = "";
    if (file.size > 5 * 1048576) { U.fileError = "ไฟล์ใหญ่เกิน 5 MB"; C.render(); return; }
    try { U.sheets = await window.XlsxLite.read(file); } catch (e) {
      const m = String((e && e.message) || e);
      U.fileError = m === "old_xls" ? "ไฟล์ .xls รุ่นเก่ายังไม่รองรับ กรุณาบันทึกเป็น .xlsx"
        : m === "browser_no_decompress" ? "เบราว์เซอร์นี้อ่าน .xlsx ไม่ได้ กรุณาอัปเดตเบราว์เซอร์ หรือบันทึกเป็น CSV UTF-8"
        : "อ่านไฟล์ไม่ได้ กรุณาใช้ไฟล์ .xlsx หรือ .csv";
      C.render(); return;
    }
    reparse(U);
  }
  function template(U) {
    const rooms = C.state.room ? [C.state.room] : C.state.rooms;
    const rows = [["รหัสนักเรียน", "ห้อง", "เลขที่", "ชื่อ-สกุล", U.head]];
    rooms.forEach((rm) => roomList(rm).forEach((s) => rows.push([s.id, s.roomKey, String(s.no), s.name, scoreOf(s)[U.kind]])));
    const blob = window.XlsxLite.write([{ name: U.title, rows, cols: [14, 9, 8, 32, 26], textCols: [0, 1, 2], header: true }]);
    window.XlsxLite.download(blob, `CT-M4_midterm${R.no}_${U.kind === "raw" ? "exam32" : "extra4"}_${C.state.room ? "M" + C.state.room.replace("/", "-") : rooms.length + "rooms"}.xlsx`);
  }

  /* ---------- บันทึก ---------- */
  const ERR = { teacher_only: "การลงชื่อเข้าใช้หมดอายุ กรุณาลงชื่อเข้าใช้อีกครั้ง", network: "ส่งข้อมูลไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่" };
  const ROW_ERR = { not_in_roster: "ไม่อยู่ในรายชื่อ", not_your_room: "ไม่ใช่ห้องที่ครูสอน", bad_score: "คะแนนไม่ถูกต้อง", duplicate: "ซ้ำ" };
  async function send(kind, rows) {
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) return { ok: false, error: "teacher_only" };
    try {
      const r = await fetch(window.SheetsSync.getWebAppUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "midtermSave", round: R.no, idToken: tok, kind, rows, fileName: kind === "raw" && UP.raw.file ? UP.raw.file.name : "" }) });
      return await r.json();
    } catch (_) { return { ok: false, error: "network" }; }
  }
  async function setGate(rooms, open) {
    if (M.busy || !rooms.length) return;
    const label = rooms.length > 1 ? rooms.length + " ห้อง" : "ม." + rooms[0];
    if (open && !confirm(`เปิดให้นักเรียน ${label} เห็นคะแนนกลางภาค ครั้งที่ ${R.no} ของตนเองใช่ไหม`)) return;
    M.busy = "gate"; M.gateMsg = ""; C.render();
    const tok = await window.SheetsSync.getFreshIdToken();
    let d = { ok: false, error: "teacher_only" };
    if (tok) {
      try {
        const r = await fetch(window.SheetsSync.getWebAppUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "midtermGate", round: R.no, idToken: tok, rooms, open }) });
        d = await r.json();
      } catch (_) { d = { ok: false, error: "network" }; }
    }
    M.busy = "";
    if (d && d.ok && d.gate) { C.state.R[R.gate] = d.gate; M.gateMsg = open ? `✅ เปิดให้ ${esc(label)} เห็นคะแนนแล้ว` : `🔒 ปิด ${esc(label)} แล้ว`; }
    else M.gateMsg = "⚠️ " + errText(d);
    C.render();
  }
  /* ---------- ลิงก์สอบปรับคะแนน ครั้งที่ 1: เปิด/ปิดรายห้อง (ครูสั่ง 2026-12-30) ----------
     ใช้ hotGateSet เดิม (unit mtretake1, kind pre) ค่าเริ่มต้น = ปิดทุกห้อง */
  let rtMsg = "";
  const retakeGate = () => ((C.state.R.hotGate || {}).mtretake1 || {}).pre || {};
  async function setRetake(rooms, open) {
    if (M.busy || !rooms.length) return;
    const label = rooms.length > 1 ? rooms.length + " ห้อง" : "ม." + rooms[0];
    if (open && !confirm(`เปิดลิงก์สอบปรับคะแนนกลางภาค ครั้งที่ 1 ให้ ${label} ใช่ไหม`)) return;
    M.busy = "retake"; rtMsg = ""; C.render();
    const tok = await window.SheetsSync.getFreshIdToken();
    const d = tok ? await window.SheetsSync.apiGet("hotGateSet", { idToken: tok, unit: "mtretake1", kind: "pre", rooms: rooms.join(","), open: open ? "1" : "0" }) : { ok: false, error: "teacher_only" };
    M.busy = "";
    if (d && d.ok && d.gate) {
      C.state.R.hotGate = d.gate;
      const g = retakeGate(), miss = rooms.filter((r) => !!g[r] !== open);
      rtMsg = miss.length ? `⚠️ ยังไม่ได้เปลี่ยน ม.${esc(miss.join(", "))} (ไม่ใช่ห้องที่ครูสอน)` : open ? `✅ เปิดลิงก์ให้ ${esc(label)} แล้ว` : `🔒 ปิดลิงก์ ${esc(label)} แล้ว`;
    } else rtMsg = "⚠️ บันทึกไม่สำเร็จ " + (ERR[d ? d.error : "network"] || "กรุณาลองใหม่");
    C.render();
  }
  function viewRetake() {
    if (R.no !== 1) return "";
    const g = retakeGate(), rooms = C.state.rooms, dis = M.busy ? "disabled" : "";
    const on = rooms.filter((r) => g[r]);
    return `<section class="td-card" id="mt-retake"><h2>✍️ ลิงก์สอบปรับคะแนน ครั้งที่ 1</h2>
      <p>นักเรียนเห็นลิงก์เฉพาะห้องที่เปิดอยู่ ทั้งในเมนูซ้ายและหน้าคะแนนกลางภาค ${window.CTRetake ? `· <a href="${esc(window.CTRetake.url)}" target="_blank" rel="noopener">ดูแบบทดสอบ ↗</a>` : ""}</p>
      <div class="aa-rooms">${rooms.map((r) => `<span class="aa-room ${g[r] ? "on" : ""}">ม.${esc(r)} <small>${g[r] ? "✅ เปิดอยู่" : "🔒 ปิดอยู่"}</small>
        <button type="button" class="td-link" data-mt-retake="${esc(r)}" data-mt-open="${g[r] ? "" : "1"}" aria-label="${g[r] ? "ปิด" : "เปิด"}ลิงก์สอบ ม.${esc(r)}" ${dis}>${g[r] ? "ปิด" : "เปิดลิงก์"}</button></span>`).join("")}</div>
      <div class="aa-actions"><button type="button" class="btn btn-outline btn-sm" data-mt="retake-on" ${on.length < rooms.length && !M.busy ? "" : "disabled"}>เปิดทุกห้อง</button>
        <button type="button" class="btn btn-outline btn-sm" data-mt="retake-off" ${on.length && !M.busy ? "" : "disabled"}>ปิดทุกห้อง</button>
        <span role="status">${M.busy === "retake" ? "⏳ กำลังบันทึก..." : rtMsg}</span></div></section>`;
  }
  function errText(d) {
    if (d && d.error === "invalid_rows") return "ยังไม่ได้บันทึก: " + (d.errors || []).slice(0, 5).map((e) => `รหัส ${esc(e.id)} ${ROW_ERR[e.error] || ""}`).join(", ");
    return "บันทึกไม่สำเร็จ " + (ERR[d && d.error] || "สคริปต์ของชีตหลักอาจยังเป็นรุ่นเก่า (วาง Code.gs แล้ว Deploy → New version)");
  }
  async function saveUpload(U) {
    if (M.busy || !U.parsed) return;
    const items = U.parsed.rows;
    M.busy = "up-" + U.kind; U.upMsg = ""; U.fileError = ""; C.render();
    const d = await send(U.kind, items.map((x) => ({ id: x.s.id, v: x.score })));
    M.busy = "";
    if (d && d.ok && d.saved) {
      items.forEach((x) => {
        x.s[R.key] = Object.assign({}, x.s[R.key], { [U.kind]: x.score, [U.kind + "At"]: d.at });
        if (U.kind === "extra") delete M.draft[x.s.id]; // คะแนนจากไฟล์แทนตัวเลขที่พิมพ์ค้างไว้
      });
      U.upMsg = `✅ บันทึก${U.title} ครั้งที่ ${R.no} จำนวน ${d.saved} คนแล้ว`;
      U.parsed = null; U.sheets = null; U.file = null;
    } else { U.fileError = errText(d); }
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
        if (byId[id]) byId[id][R.key] = Object.assign({}, byId[id][R.key], { extra: toScore(sent[id], EXTRA_MAX), extraAt: d.at });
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
  function viewPreview(U) {
    const p = U.parsed;
    const changed = p.rows.filter((x) => { const o = scoreOf(x.s)[U.kind]; return o != null && o !== x.score; }).length;
    const rooms = {};
    p.rows.forEach((x) => { rooms[x.s.roomKey] = (rooms[x.s.roomKey] || 0) + 1; });
    return `<div class="aa-preview td-card">
      <h3>ตรวจก่อนบันทึก</h3>
      <p>ไฟล์ <b>${esc(U.file.name)}</b> · ใช้คะแนนจากคอลัมน์ ${p.names.length > 1
        ? `<select data-mt-col="${U.kind}">${p.names.map((n) => `<option ${n === U.col ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>` : `<b>${esc(U.col)}</b>`}</p>
      <p>พร้อมบันทึก <b>${p.rows.length}</b> คน ${Object.keys(rooms).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((r) => `<span class="td-chip td-chip-ok">ม.${esc(r)}: ${rooms[r]}/${roomList(r).length} คน</span>`).join(" ")}
        ${changed ? `<span class="td-chip td-chip-warn">แก้คะแนนเดิม ${changed} คน</span>` : ""} ${p.blank ? `<span class="td-mut">· ช่องว่าง ${p.blank} คน (ไม่บันทึก)</span>` : ""}</p>
      ${p.problems.length ? `<div class="callout aa-err" role="alert"><b>มี ${p.problems.length} แถวที่จะไม่ถูกบันทึก</b></div>
        <div class="td-scroll mt-short"><table class="td-table td-small"><thead><tr><th>แถว</th><th>นักเรียน</th><th>ปัญหา</th></tr></thead><tbody>
        ${p.problems.map((x) => `<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td><td class="aa-bad">${esc(x[2])}</td></tr>`).join("")}</tbody></table></div>` : ""}
      ${p.rows.length ? `<div class="td-scroll mt-short"><table class="td-table td-small mt-num"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ-สกุล</th>${U.kind === "raw" ? "<th>คะแนนดิบ (/32)</th><th>หาร 2 (/16)</th>" : "<th>คะแนนเพิ่ม (/4)</th><th>รวม (/20)</th>"}</tr></thead><tbody>
        ${p.rows.map((x) => { const now = scoreOf(x.s), o = now[U.kind]; return `<tr><td>${esc(x.s.roomKey)}</td><td>${esc(x.s.no)}</td><td>${esc(x.s.name)}</td><td>${o != null && o !== x.score ? `<s class="td-mut">${fmt(o)}</s> ` : ""}${fmt(x.score)}</td><td><b>${fmt(U.kind === "raw" ? x.score / 2 : now.exam == null ? null : now.exam + x.score)}</b></td></tr>`; }).join("")}</tbody></table></div>` : ""}
      <div class="aa-actions"><button type="button" class="btn btn-primary" data-mt="save-up" data-kind="${U.kind}" ${M.busy || !p.rows.length ? "disabled" : ""}>${M.busy === "up-" + U.kind ? "⏳ กำลังบันทึก..." : `✅ ยืนยันบันทึก ครั้งที่ ${R.no} (${p.rows.length} คน)`}</button>
        <button type="button" class="btn btn-outline" data-mt="cancel" data-kind="${U.kind}" ${M.busy ? "disabled" : ""}>ยกเลิก</button></div></div>`;
  }
  function uploadBox(U) {
    const rm = C.state.room;
    return `<div class="aa-actions"><button type="button" class="btn btn-outline" data-mt="tpl" data-kind="${U.kind}">⬇️ แม่แบบ${U.title} ${rm ? "ม." + esc(rm) : "ทุกห้อง"} (.xlsx)</button></div>
      <label class="aa-drop" data-mt-drop="${U.kind}"><input type="file" data-mt-file="${U.kind}" accept=".xlsx,.csv" class="mt-file">
        <span class="aa-drop-icon" aria-hidden="true">📤</span><b>${U.file ? esc(U.file.name) : `เลือกไฟล์${U.title} (เต็ม ${U.max}) หรือลากไฟล์มาวางที่นี่`}</b>
        <span class="td-mut">.xlsx หรือ .csv ที่มีคอลัมน์รหัสนักเรียน (หรือห้องกับเลขที่) และคะแนน</span></label>
      ${U.fileError ? `<div class="callout aa-err" role="alert">${U.sheets ? U.fileError : esc(U.fileError)}</div>` : ""}
      ${U.upMsg ? `<div class="callout aa-ok" role="status">${U.upMsg}</div>` : ""}
      ${U.parsed && (U.parsed.rows.length || U.parsed.problems.length || U.parsed.names.length > 1) ? viewPreview(U) : ""}`;
  }
  function viewUpload() {
    return `<section class="td-card"><h2>ส่วนที่ 1 คะแนนข้อสอบกลางภาค ครั้งที่ ${R.no} <small class="td-mut">(เต็ม 32)</small></h2>
      <p>ใส่คะแนนดิบเต็ม 32 ระบบหาร 2 ให้เอง · 1 ไฟล์ใส่ได้หลายห้อง · อัปโหลดซ้ำได้ คะแนนใหม่จะแทนคะแนนเดิม</p>
      ${uploadBox(UP.raw)}</section>`;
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
    const head = `<div class="td-toolbar"><h2>ส่วนที่ 2 คะแนนเพิ่ม ครั้งที่ ${R.no} <small class="td-mut">(เต็ม 4)</small></h2>${st.room ? `<button type="button" class="btn btn-outline btn-sm" data-csv="${R.key}">⬇️ CSV</button>` : ""}</div>
      <p>อัปโหลดเป็นไฟล์ หรือพิมพ์ทีละคนในตารางด้านล่าง ใช้สลับกันได้ คะแนนที่บันทึกหลังสุดจะแทนคะแนนเดิม</p>${uploadBox(UP.extra)}
      <h3>พิมพ์คะแนนทีละคน</h3>`;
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
    const gate = C.state.R[R.gate], rooms = C.state.rooms;
    if (!gate) return `<section class="td-card"><h2>👁️ การมองเห็นของนักเรียน ครั้งที่ ${R.no}</h2><p><span class="td-chip td-chip-bad">🔒 ปิดทุกห้อง</span></p>
      <p>ปุ่มเปิดให้นักเรียนเห็นจะใช้ได้หลังวาง Code.gs ชุดใหม่ แล้ว Deploy → Manage deployments → New version</p></section>`;
    const on = rooms.filter((r) => gate[r]), off = rooms.filter((r) => !gate[r]), dis = M.busy ? "disabled" : "";
    return `<section class="td-card"><h2>👁️ การมองเห็นของนักเรียน ครั้งที่ ${R.no}</h2>
      <p>ห้องที่ปิดอยู่ นักเรียนจะไม่เห็นคะแนน ครูกรอกและแก้คะแนนได้ตามปกติ</p>
      <div class="aa-rooms">${rooms.map((r) => `<span class="aa-room ${gate[r] ? "on" : ""}">ม.${esc(r)} <small>${gate[r] ? "✅ เปิดอยู่" : "🔒 ปิดอยู่"}</small>
        <button type="button" class="td-link" data-mt-gate="${esc(r)}" data-mt-open="${gate[r] ? "" : "1"}" aria-label="${gate[r] ? "ปิด" : "เปิด"} ม.${esc(r)}" ${dis}>${gate[r] ? "ปิด" : "เปิดให้เห็น"}</button></span>`).join("")}</div>
      <div class="aa-actions"><button type="button" class="btn btn-outline btn-sm" data-mt="gate-on" ${off.length && !M.busy ? "" : "disabled"}>เปิดทุกห้อง</button>
        <button type="button" class="btn btn-outline btn-sm" data-mt="gate-off" ${on.length && !M.busy ? "" : "disabled"}>ปิดทุกห้อง</button>
        <span role="status">${M.busy === "gate" ? "⏳ กำลังบันทึก..." : M.gateMsg || ""}</span></div></section>`;
  }
  function view() {
    const tabs = `<div class="mt-rounds" role="group" aria-label="เลือกครั้งที่สอบกลางภาค">${ROUNDS.map((x) => `<button type="button" class="btn ${x === R ? "btn-primary" : "btn-outline"}" data-mt-round="${x.no}" aria-pressed="${x === R}" ${M.busy ? "disabled" : ""}>กลางภาค ครั้งที่ ${x.no}${Object.keys(x.M.draft).length ? " · ยังไม่บันทึก" : ""}</button>`).join("")}</div>`;
    if (!C.state.R[R.has]) return `${tabs}<section class="td-card"><div class="callout"><b>ยังใช้คะแนนกลางภาค ครั้งที่ ${R.no} ไม่ได้</b> สคริปต์ของชีตหลัก (data-CT-M4) ยังเป็นรุ่นเก่า กรุณาวาง Code.gs ชุดใหม่ แล้ว Deploy → Manage deployments → New version</div></section>`;
    return `${tabs}<section class="td-card mt-formula"><h2>📝 คะแนนกลางภาค ครั้งที่ ${R.no} (20 คะแนน)</h2>
      <p><b>ข้อสอบ 32 ÷ 2 = 16</b> + <b>คะแนนเพิ่มที่ครูกรอก 4</b> = <b>20</b></p>
      <p class="td-mut">นักเรียนเห็นคะแนนเมื่อครูเปิดห้องแล้วเท่านั้น เห็นเฉพาะของตนเอง และไม่เห็นคะแนนดิบเต็ม 32</p></section>
      ${viewGate()}${viewRetake()}${viewUpload()}${viewEntry()}`;
  }

  function init(ctx) {
    C = ctx;
    C.root.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-mt-room]");
      if (rm) { C.state.room = rm.dataset.mtRoom; try { sessionStorage.setItem("td_room", C.state.room); } catch (_) {} M.msg = ""; C.render(); return; }
      const rd = e.target.closest("[data-mt-round]");
      if (rd) { setRound(Number(rd.dataset.mtRound)); return; }
      const gt = e.target.closest("[data-mt-gate]");
      if (gt) { setGate([gt.dataset.mtGate], gt.dataset.mtOpen === "1"); return; }
      const rt = e.target.closest("[data-mt-retake]");
      if (rt) { setRetake([rt.dataset.mtRetake], rt.dataset.mtOpen === "1"); return; }
      const b = e.target.closest("[data-mt]");
      if (!b) return;
      const U = UP[b.dataset.kind];
      if (b.dataset.mt === "tpl") template(U);
      if (b.dataset.mt === "save-up") saveUpload(U);
      if (b.dataset.mt === "save-extra") saveExtra();
      if (b.dataset.mt === "gate-on") setGate(C.state.rooms.filter((r) => !C.state.R[R.gate][r]), true);
      if (b.dataset.mt === "gate-off") setGate(C.state.rooms.filter((r) => C.state.R[R.gate][r]), false);
      if (b.dataset.mt === "retake-on") setRetake(C.state.rooms.filter((r) => !retakeGate()[r]), true);
      if (b.dataset.mt === "retake-off") setRetake(C.state.rooms.filter((r) => retakeGate()[r]), false);
      if (b.dataset.mt === "cancel") { U.parsed = null; U.sheets = null; U.file = null; U.fileError = ""; C.render(); }
    });
    C.root.addEventListener("change", (e) => {
      if (e.target.matches("[data-mt-file]")) onFile(UP[e.target.dataset.mtFile], e.target.files[0]);
      if (e.target.matches("[data-mt-col]")) { const U = UP[e.target.dataset.mtCol]; U.col = e.target.value; reparse(U); }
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
      if (ev === "drop" && e.dataTransfer.files[0]) onFile(UP[z.dataset.mtDrop], e.dataTransfer.files[0]);
    }));
    window.addEventListener("beforeunload", (e) => { if (ROUNDS.some((x) => Object.keys(x.M.draft).length)) { e.preventDefault(); e.returnValue = ""; } });
  }

  window.TDMidterm = { init, view, scoreOf, fmt };
})();
