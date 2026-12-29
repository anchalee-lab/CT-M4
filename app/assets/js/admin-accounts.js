/* ==========================================================================
   การจัดการสำหรับผู้ดูแลระบบ: นำเข้ารายชื่อนักเรียน + บัญชีครู — ครูสั่ง 2026-12-19
   ขั้นตอน: เลือกห้อง → ดาวน์โหลดแม่แบบ (.xlsx) → กรอก → อัปโหลด → ตรวจ → ดูตัวอย่างการเปลี่ยนแปลง → ยืนยัน
   ฝั่งชีต: Code.gs GET rosterExport, POST importRoster (dryRun ก่อน) / saveTeacher (เฉพาะ admin)
   ========================================================================== */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n || 0).toLocaleString("th-TH");
  const roomSort = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  const roomKey = (r) => String(r == null ? "" : r).replace(/^'/, "").replace(/[^0-9/]/g, "");

  // คอลัมน์ของแม่แบบ (หัวตารางภาษาไทย; ตอนอ่านจับคู่ด้วยคำสำคัญ จึงรับไฟล์ที่ใช้หัวอังกฤษของชีตได้ด้วย)
  const COLS = [
    { key: "id", head: "รหัสนักเรียน", width: 14, match: /รหัส|student_?id|^id$/i },
    { key: "room", head: "ห้อง (เช่น 4/12)", width: 14, match: /ห้อง|room|class/i },
    { key: "no", head: "เลขที่", width: 8, match: /เลขที่|^no\.?$|number/i },
    { key: "prefix", head: "คำนำหน้า", width: 11, match: /คำนำหน้า|prefix|title/i },
    { key: "first", head: "ชื่อ", width: 18, match: /^ชื่อ$|^ชื่อจริง|first/i },
    { key: "last", head: "นามสกุล", width: 18, match: /นามสกุล|last|surname/i },
    { key: "email", head: "อีเมลโรงเรียน", width: 30, match: /อีเมล|e-?mail|gmail/i },
    { key: "active", head: "สถานะ (TRUE = ใช้งาน, FALSE = ย้ายออก)", width: 20, match: /สถานะ|active/i }
  ];

  const S = {
    loading: false, error: "", data: null, sel: new Set(), newRooms: "", withNames: true,
    file: null, parsed: null, clientErrors: [], skipped: 0, deactivate: false,
    checking: false, preview: null, serverErrors: null, applying: false, done: null,
    tEdit: null, tMsg: "", tSaving: false
  };
  let el = null, kind = "roster", onReauth = null;

  async function token() {
    const t = await window.SheetsSync.getFreshIdToken();
    if (!t) { S.error = "reauth"; render(); }
    return t;
  }
  async function post(payload) {
    const url = window.SheetsSync.getWebAppUrl();
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
      return await r.json();
    } catch (e) { return { ok: false, error: "network" }; }
  }
  async function load(force) {
    if (S.data && !force) return;
    S.loading = true; S.error = ""; render();
    const tok = await token();
    if (!tok) { S.loading = false; return; }
    const d = await window.SheetsSync.apiGet("rosterExport", { idToken: tok });
    S.loading = false;
    if (!d) S.error = "ดึงรายชื่อจากชีตหลักไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่";
    else if (d.ok === false && d.error === "admin_only") S.error = "บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ";
    else if (d.ok === false && d.error === "teacher_only") S.error = "reauth";
    else if (!d.students) S.error = "old_code";
    else S.data = d;
    render();
  }
  function rooms() {
    const m = {};
    (S.data ? S.data.students : []).forEach((s) => {
      if (!s.room) return;
      m[s.room] = m[s.room] || { room: s.room, active: 0, off: 0 };
      m[s.room][s.active ? "active" : "off"]++;
    });
    return Object.values(m).sort((a, b) => roomSort(a.room, b.room));
  }
  function selectedRooms() {
    const extra = String(S.newRooms || "").split(/[,;\s]+/).map(roomKey).filter((r) => /^\d{1,2}\/\d{1,2}$/.test(r));
    return Array.from(new Set(Array.from(S.sel).concat(extra))).sort(roomSort);
  }

  /* ---------- ดาวน์โหลดแม่แบบ ---------- */
  function downloadTemplate(blank) {
    const rs = selectedRooms();
    if (!rs.length) { alert("กรุณาเลือกห้องอย่างน้อย 1 ห้อง หรือพิมพ์ห้องใหม่"); return; }
    const rows = [COLS.map((c) => c.head)];
    const styles = {};
    rs.forEach((room) => {
      const list = blank ? [] : S.data.students.filter((s) => s.room === room).sort((a, b) => (Number(a.no) || 999) - (Number(b.no) || 999));
      list.forEach((s) => rows.push([s.id, s.room, s.no, s.prefix, s.first, s.last, s.email, s.active ? "TRUE" : "FALSE"]));
      // แถวว่างสำหรับเพิ่มนักเรียน (มีห้องและเลขที่ถัดไปให้แล้ว แถวที่ไม่มีรหัสและชื่อจะถูกข้าม)
      const maxNo = list.reduce((a, s) => Math.max(a, Number(s.no) || 0), 0);
      const extra = blank ? 45 : 5;
      for (let i = 1; i <= extra; i++) { rows.push(["", room, String(maxNo + i), "", "", "", "", ""]); styles[rows.length - 1] = 3; }
    });
    const dom = (S.data && S.data.domain) || "";
    const help = [
      ["วิธีกรอกแม่แบบนำเข้ารายชื่อนักเรียน"],
      [""],
      ["1. กรอกในแผ่นงาน \"รายชื่อนักเรียน\" 1 แถวต่อนักเรียน 1 คน ใส่ได้หลายห้องในไฟล์เดียว"],
      ["2. รหัสนักเรียน ห้อง เลขที่ และชื่อ ต้องมีทุกแถว (แถวที่ไม่มีทั้งรหัสและชื่อ ระบบจะข้าม)"],
      ["3. ห้องพิมพ์แบบ 4/12 (ช่องตั้งเป็นข้อความไว้แล้ว Excel จะไม่เปลี่ยนเป็นวันที่)"],
      ["4. อีเมลโรงเรียนใช้ลงชื่อเข้าใช้ด้วย Google" + (dom ? " ถ้าเว้นว่าง ระบบจะใส่ รหัสนักเรียน@" + dom + " ให้" : "")],
      ["5. นักเรียนที่มีรหัสอยู่แล้วในระบบ จะถูกแก้ไขตามไฟล์ (ห้อง เลขที่ ชื่อ อีเมล) คะแนนเดิมยังอยู่ครบ"],
      ["6. นักเรียนที่ย้ายออก ให้ใส่สถานะ FALSE ระบบจะปิดการใช้งาน ไม่ลบข้อมูล"],
      ["7. อย่าเปลี่ยนชื่อหัวคอลัมน์ บันทึกเป็น .xlsx (หรือ CSV UTF-8) แล้วอัปโหลดที่หน้าการจัดการสำหรับผู้ดูแลระบบ"],
      ["8. ใช้ Google Sheets ได้: เปิดไฟล์นี้ แก้ไข แล้ว ไฟล์ → ดาวน์โหลด → Microsoft Excel (.xlsx)"]
    ];
    const blob = window.XlsxLite.write([
      { name: "รายชื่อนักเรียน", rows, cols: COLS.map((c) => c.width), textCols: [0, 1, 2, 6], header: true, styles },
      { name: "วิธีกรอก", rows: help, cols: [110] }
    ]);
    // ชื่อไฟล์ภาษาอังกฤษ (บางเบราว์เซอร์เปลี่ยนชื่อไฟล์ภาษาไทยเป็น "download")
    const tag = rs.length <= 3 ? rs.map((r) => "M" + r.replace("/", "-")).join("_") : rs.length + "rooms";
    window.XlsxLite.download(blob, `CT-M4_roster_${tag}${blank ? "_blank" : ""}.xlsx`);
  }

  /* ---------- อ่านไฟล์ที่อัปโหลด ---------- */
  // ชั้น (ม.4) อยู่ทั้งในวันหรือเดือน แล้วแต่ภาษาของ Excel: ตัวที่ ≤ 6 คือชั้น
  function dmToRoom(dm) {
    if (dm.m <= 6 && dm.d > 6) return dm.m + "/" + dm.d;
    return dm.d + "/" + dm.m;
  }
  function cellText(v, key) {
    if (v == null) return "";
    if (typeof v === "object" && "date" in v) {
      // Excel เปลี่ยน 4/12 เป็นวันที่: แปลงกลับเป็นห้อง (ชั้นคือ 4 จึงดูว่าวันหรือเดือนเป็น 4)
      const dm = window.XlsxLite.serialToDM(v.date);
      if (key === "room") return dmToRoom(dm);
      return String(v.date);
    }
    if (typeof v === "number") {
      if (key === "room" && v > 1000) return dmToRoom(window.XlsxLite.serialToDM(v));
      return String(v);
    }
    return String(v).trim();
  }
  function parseRows(sheets) {
    const sh = sheets.find((s) => /รายชื่อ|roster/i.test(s.name)) || sheets[0];
    if (!sh) throw new Error("ไม่พบข้อมูลในไฟล์");
    let hi = -1, map = null;
    for (let i = 0; i < Math.min(sh.rows.length, 10); i++) {
      const r = (sh.rows[i] || []).map((x) => String(x == null ? "" : x).trim());
      const m = {};
      COLS.forEach((c) => {
        const j = r.findIndex((h, k) => h && c.match.test(h) && !Object.values(m).includes(k));
        if (j >= 0) m[c.key] = j;
      });
      if (m.id != null && m.first != null) { hi = i; map = m; break; }
    }
    if (hi < 0) throw new Error("ไม่พบหัวคอลัมน์ \"รหัสนักเรียน\" และ \"ชื่อ\" กรุณาใช้แม่แบบที่ดาวน์โหลดจากหน้านี้");
    const missing = ["room", "no"].filter((k) => map[k] == null).map((k) => COLS.find((c) => c.key === k).head);
    if (missing.length) throw new Error("ไฟล์ไม่มีคอลัมน์ " + missing.join(", "));
    const dom = (S.data && S.data.domain) || "";
    const out = [], errors = [];
    let skipped = 0;
    for (let i = hi + 1; i < sh.rows.length; i++) {
      const r = sh.rows[i] || [];
      const o = { line: i + 1 };
      COLS.forEach((c) => { o[c.key] = map[c.key] == null ? "" : cellText(r[map[c.key]], c.key); });
      if (!o.id && !o.first && !o.last && !o.email) { skipped++; continue; }
      o.id = o.id.replace(/\.0+$/, "").replace(/\s+/g, "");
      o.room = roomKey(o.room);
      o.no = o.no.replace(/\.0+$/, "");
      o.email = o.email.toLowerCase();
      if (!o.email && dom && o.id) { o.email = o.id + "@" + dom; o.autoEmail = true; }
      o.active = !/^(false|0|no|ไม่|ย้าย|ปิด)/i.test(String(o.active || "").trim());
      const bad = [];
      if (!/^[0-9A-Za-z-]{2,20}$/.test(o.id)) bad.push(o.id ? "รหัสนักเรียนไม่ถูกต้อง" : "ไม่มีรหัสนักเรียน");
      if (!/^\d{1,2}\/\d{1,2}$/.test(o.room)) bad.push("ห้องต้องเป็นแบบ 4/12");
      if (!/^\d{1,3}$/.test(o.no)) bad.push("เลขที่ต้องเป็นตัวเลข");
      if (!o.first) bad.push("ไม่มีชื่อ");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) bad.push(o.email ? "อีเมลไม่ถูกต้อง" : "ไม่มีอีเมล");
      if (bad.length) errors.push({ line: o.line, id: o.id, name: (o.prefix + o.first + " " + o.last).trim(), problems: bad });
      out.push(o);
    }
    // ซ้ำกันในไฟล์
    const seen = { id: {}, email: {}, seat: {} };
    out.forEach((o) => {
      const add = (msg) => {
        const e = errors.find((x) => x.line === o.line);
        if (e) e.problems.push(msg); else errors.push({ line: o.line, id: o.id, name: (o.prefix + o.first + " " + o.last).trim(), problems: [msg] });
      };
      if (o.id && seen.id[o.id]) add("รหัสซ้ำกับแถว " + seen.id[o.id]);
      if (o.email && seen.email[o.email]) add("อีเมลซ้ำกับแถว " + seen.email[o.email]);
      const seat = o.room + "#" + o.no;
      if (o.active && o.room && o.no && seen.seat[seat]) add("ห้อง " + o.room + " เลขที่ " + o.no + " ซ้ำกับแถว " + seen.seat[seat]);
      if (o.id) seen.id[o.id] = seen.id[o.id] || o.line;
      if (o.email) seen.email[o.email] = seen.email[o.email] || o.line;
      if (o.active && o.room && o.no) seen.seat[seat] = seen.seat[seat] || o.line;
    });
    errors.sort((a, b) => a.line - b.line);
    return { rows: out, errors, skipped, sheet: sh.name };
  }
  async function onFile(file) {
    S.file = file; S.parsed = null; S.clientErrors = []; S.preview = null; S.serverErrors = null; S.done = null; S.fileError = "";
    if (!file) { render(); return; }
    if (file.size > 5 * 1048576) { S.fileError = "ไฟล์ใหญ่เกิน 5 MB"; render(); return; }
    S.checking = true; render();
    try {
      const sheets = await window.XlsxLite.read(file);
      const p = parseRows(sheets);
      S.parsed = p; S.clientErrors = p.errors; S.skipped = p.skipped;
      if (!p.rows.length) S.fileError = "ไม่พบรายชื่อนักเรียนในไฟล์";
      else if (!p.errors.length) await dryRun();
    } catch (e) {
      const m = String(e && e.message || e);
      S.fileError = m === "old_xls" ? "ไฟล์ .xls รุ่นเก่ายังไม่รองรับ กรุณาบันทึกเป็น .xlsx (Excel → บันทึกเป็น → Excel Workbook)"
        : m === "browser_no_decompress" ? "เบราว์เซอร์นี้อ่าน .xlsx ไม่ได้ กรุณาอัปเดตเบราว์เซอร์ หรือบันทึกเป็น CSV UTF-8"
        : m === "not_zip" || m === "bad_xml" ? "อ่านไฟล์ไม่ได้ กรุณาใช้ไฟล์ .xlsx หรือ .csv จากแม่แบบ" : m;
    }
    S.checking = false; render();
  }
  function payloadRows() {
    return S.parsed.rows.map((o) => ({ line: o.line, id: o.id, room: o.room, no: o.no, prefix: o.prefix, first: o.first, last: o.last, email: o.email, active: o.active }));
  }
  async function dryRun() {
    S.checking = true; S.preview = null; S.serverErrors = null; render();
    const tok = await token();
    if (!tok) { S.checking = false; return; }
    const d = await post({ action: "importRoster", dryRun: true, deactivateMissing: S.deactivate, adminToken: tok, rows: payloadRows(), fileName: S.file ? S.file.name : "" });
    S.checking = false;
    if (d && d.ok && d.summary) S.preview = d.summary;
    else if (d && d.error === "invalid_rows") S.serverErrors = d.errors || [];
    else if (d && d.error === "unauthorized_admin") S.error = "reauth";
    else S.fileError = d && d.error === "network" ? "ส่งข้อมูลไปตรวจไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่"
      : "สคริปต์ของชีตหลักยังไม่รองรับการนำเข้ารายชื่อ (วาง Code.gs รุ่นใหม่แล้ว Deploy → New version)" + (d && d.error ? " [" + esc(d.error) + "]" : "");
    render();
  }
  async function apply() {
    if (!S.preview) return;
    S.applying = true; render();
    const tok = await token();
    if (!tok) { S.applying = false; return; }
    const d = await post({ action: "importRoster", dryRun: false, deactivateMissing: S.deactivate, adminToken: tok, rows: payloadRows(), fileName: S.file ? S.file.name : "" });
    S.applying = false;
    if (d && d.ok) {
      S.done = d.summary; S.preview = null; S.parsed = null; S.file = null;
      await load(true);
      return;
    }
    if (d && d.error === "invalid_rows") S.serverErrors = d.errors || [];
    else S.fileError = "บันทึกไม่สำเร็จ" + (d && d.error ? " (" + esc(d.error) + ")" : "") + " ลองกดยืนยันอีกครั้ง";
    render();
  }

  /* ---------- หน้าจอ ---------- */
  function errorTable(list, title) {
    return `<div class="callout aa-err" role="alert"><b>${title}</b> แก้ในไฟล์แล้วอัปโหลดใหม่ (เลขแถวตรงกับแถวใน Excel)</div>
      <div class="td-scroll"><table class="td-table td-small"><thead><tr><th>แถว</th><th>รหัส</th><th>ชื่อ</th><th>ปัญหา</th></tr></thead><tbody>
      ${list.slice(0, 200).map((e) => `<tr><td>${e.line}</td><td>${esc(e.id)}</td><td>${esc(e.name)}</td><td class="aa-bad">${e.problems.map(esc).join(" · ")}</td></tr>`).join("")}
      </tbody></table></div>${list.length > 200 ? `<p class="td-mut">แสดง 200 จาก ${num(list.length)} แถว</p>` : ""}`;
  }
  function viewPreview(p) {
    const roomsRows = p.rooms.map((r) => `<tr><td>ม.${esc(r.room)}</td><td>${num(r.total)}</td><td>${r.added ? `<span class="td-chip td-chip-ok">+${r.added}</span>` : "0"}</td><td>${r.updated ? `<span class="td-chip td-chip-warn">${r.updated}</span>` : "0"}</td><td>${r.deactivated ? `<span class="td-chip td-chip-bad">${r.deactivated}</span>` : "0"}</td><td>${r.same}</td></tr>`).join("");
    const nothing = !p.added && !p.updated && !p.deactivated;
    return `<section class="td-card aa-preview"><h2>ขั้นที่ 3 ตรวจการเปลี่ยนแปลงก่อนบันทึก</h2>
      <p>ไฟล์ <b>${esc(S.file ? S.file.name : "")}</b> · นักเรียน ${num(p.total)} คน${S.skipped ? ` · ข้ามแถวว่าง ${num(S.skipped)} แถว` : ""}${S.parsed && S.parsed.rows.some((o) => o.autoEmail) ? ` · ใส่อีเมลให้อัตโนมัติ ${num(S.parsed.rows.filter((o) => o.autoEmail).length)} คน` : ""}</p>
      <div class="td-tiles">
        <div class="td-tile"><div class="td-tile-label">เพิ่มใหม่</div><div class="td-tile-value">${num(p.added)}</div></div>
        <div class="td-tile"><div class="td-tile-label">แก้ไขข้อมูล</div><div class="td-tile-value">${num(p.updated)}</div></div>
        <div class="td-tile"><div class="td-tile-label">ปิดการใช้งาน</div><div class="td-tile-value">${num(p.deactivated)}</div></div>
        <div class="td-tile"><div class="td-tile-label">ไม่เปลี่ยนแปลง</div><div class="td-tile-value">${num(p.same)}</div></div>
      </div>
      <div class="td-scroll"><table class="td-table td-small"><thead><tr><th>ห้อง</th><th>ในไฟล์</th><th>เพิ่มใหม่</th><th>แก้ไข</th><th>ปิดการใช้งาน</th><th>เหมือนเดิม</th></tr></thead><tbody>${roomsRows}</tbody></table></div>
      ${p.warnings && p.warnings.length ? `<div class="callout td-callout">⚠️ เลขที่ซ้ำกับนักเรียนที่มีอยู่ในชีต (บันทึกได้ แต่ควรตรวจ):<ul>${p.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>` : ""}
      ${p.addedList.length ? `<details class="td-details" ${p.added <= 50 ? "open" : ""}><summary>นักเรียนที่จะเพิ่มใหม่ (${num(p.added)})</summary><div class="td-scroll"><table class="td-table td-small"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>รหัส</th><th>ชื่อ</th><th>อีเมล</th></tr></thead><tbody>
        ${p.addedList.map((s) => `<tr><td>${esc(s.room)}</td><td>${esc(s.no)}</td><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td>${esc(s.email)}</td></tr>`).join("")}</tbody></table></div></details>` : ""}
      ${p.updatedList.length ? `<details class="td-details" open><summary>นักเรียนที่ข้อมูลจะเปลี่ยน (${num(p.updated)})</summary><div class="td-scroll"><table class="td-table td-small"><thead><tr><th>รหัส</th><th>ชื่อ</th><th>สิ่งที่เปลี่ยน</th></tr></thead><tbody>
        ${p.updatedList.map((u) => `<tr><td>${esc(u.id)}</td><td>${esc(u.name)}</td><td>${u.changes.map((c) => `${esc(c.field)}: <s>${esc(c.from) || "(ว่าง)"}</s> → <b>${esc(c.to) || "(ว่าง)"}</b>`).join("<br>")}</td></tr>`).join("")}</tbody></table></div></details>` : ""}
      ${p.deactivatedList.length ? `<details class="td-details" open><summary>นักเรียนที่จะปิดการใช้งาน เพราะไม่อยู่ในไฟล์ (${num(p.deactivated)})</summary><div class="td-scroll"><table class="td-table td-small"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>รหัส</th><th>ชื่อ</th></tr></thead><tbody>
        ${p.deactivatedList.map((s) => `<tr><td>${esc(s.room)}</td><td>${esc(s.no)}</td><td>${esc(s.id)}</td><td>${esc(s.name)}</td></tr>`).join("")}</tbody></table></div></details>` : ""}
      <div class="aa-actions">
        ${nothing ? `<p class="td-mut">ข้อมูลในไฟล์ตรงกับชีตแล้ว ไม่มีอะไรต้องบันทึก</p>`
          : `<button type="button" class="btn btn-primary" data-aa="apply" ${S.applying ? "disabled" : ""}>${S.applying ? "⏳ กำลังบันทึกลงชีต..." : `✅ ยืนยันบันทึกลงชีต (${num(p.added + p.updated + p.deactivated)} รายการ)`}</button>`}
        <button type="button" class="btn btn-outline" data-aa="cancel" ${S.applying ? "disabled" : ""}>ยกเลิก</button>
      </div></section>`;
  }
  function viewRoster() {
    const rs = rooms();
    const totalActive = rs.reduce((a, r) => a + r.active, 0);
    const sel = selectedRooms();
    const done = S.done ? `<div class="callout aa-ok" role="status">✅ บันทึกเรียบร้อย: เพิ่มใหม่ ${num(S.done.added)} คน · แก้ไข ${num(S.done.updated)} คน · ปิดการใช้งาน ${num(S.done.deactivated)} คน (ห้อง ${S.done.rooms.map((r) => esc(r.room)).join(", ")}) นักเรียนลงชื่อเข้าใช้ด้วยอีเมลโรงเรียนได้ทันที</div>` : "";
    return `${done}
      <section class="td-card"><div class="td-toolbar"><h2>👥 รายชื่อนักเรียนในระบบ</h2><button type="button" class="td-link" data-aa="reload">⟳ โหลดใหม่</button></div>
        <p class="td-mut">ใช้งานอยู่ ${num(totalActive)} คน ใน ${rs.length} ห้อง (แท็บ Students_Roster)</p>
        <div class="aa-rooms">${rs.map((r) => `<label class="aa-room ${S.sel.has(r.room) ? "on" : ""}"><input type="checkbox" data-room="${esc(r.room)}" ${S.sel.has(r.room) ? "checked" : ""}> ม.${esc(r.room)} <small>${r.active} คน${r.off ? ` · ปิด ${r.off}` : ""}</small></label>`).join("")}</div>
        <p class="aa-quick"><button type="button" class="td-link" data-aa="all">เลือกทุกห้อง</button> · <button type="button" class="td-link" data-aa="none">ล้างที่เลือก</button></p>
      </section>
      <section class="td-card"><h2>ขั้นที่ 1 ดาวน์โหลดแม่แบบ</h2>
        <p>เลือกห้องจากรายการด้านบน (เลือกได้หลายห้อง) หรือพิมพ์ห้องใหม่ที่ยังไม่มีในระบบ</p>
        <div class="td-filters"><label>ห้องใหม่ <input type="text" id="aa-newrooms" placeholder="เช่น 4/20, 4/21" value="${esc(S.newRooms)}" size="18"></label></div>
        <p>ห้องที่จะอยู่ในแม่แบบ: ${sel.length ? sel.map((r) => `<span class="td-chip td-chip-ok">ม.${esc(r)}</span>`).join(" ") : `<span class="td-mut">ยังไม่ได้เลือก</span>`}</p>
        <div class="aa-actions">
          <button type="button" class="btn btn-primary" data-aa="tpl" ${sel.length ? "" : "disabled"}>⬇️ แม่แบบพร้อมรายชื่อปัจจุบัน (.xlsx)</button>
          <button type="button" class="btn btn-outline" data-aa="tpl-blank" ${sel.length ? "" : "disabled"}>⬇️ แม่แบบว่าง (.xlsx)</button>
        </div>
        <p class="td-mut">แม่แบบพร้อมรายชื่อ ใช้แก้ไขหรือเพิ่มนักเรียนในห้องที่มีอยู่ · แม่แบบว่าง ใช้กับห้องใหม่ (มีห้องและเลขที่ 1–45 รอไว้ แถวที่ไม่กรอกจะถูกข้าม) · ดูวิธีกรอกในแผ่นงาน "วิธีกรอก" ของไฟล์</p>
      </section>
      <section class="td-card"><h2>ขั้นที่ 2 อัปโหลดไฟล์ที่กรอกแล้ว</h2>
        <label class="aa-drop" id="aa-drop"><input type="file" id="aa-file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>
          <span class="aa-drop-icon" aria-hidden="true">📤</span><b>${S.file ? esc(S.file.name) : "เลือกไฟล์ หรือลากไฟล์มาวางที่นี่"}</b><span class="td-mut">รองรับ .xlsx และ .csv (UTF-8) · หลายห้องในไฟล์เดียวได้</span></label>
        <label class="aa-check"><input type="checkbox" id="aa-deact" ${S.deactivate ? "checked" : ""}> ปิดการใช้งานนักเรียนที่ <b>ไม่อยู่ในไฟล์</b> (เฉพาะห้องที่มีในไฟล์ เช่น นักเรียนย้ายออก) ข้อมูลและคะแนนเดิมไม่ถูกลบ</label>
        ${S.checking ? `<p>⏳ กำลังอ่านและตรวจไฟล์...</p>` : ""}
        ${S.fileError ? `<div class="callout aa-err" role="alert">${S.fileError}</div>` : ""}
        ${S.clientErrors.length ? errorTable(S.clientErrors, `พบข้อมูลที่ต้องแก้ ${num(S.clientErrors.length)} แถว ยังไม่ได้บันทึกอะไรลงชีต`) : ""}
        ${S.serverErrors && S.serverErrors.length ? errorTable(S.serverErrors, `ชีตแจ้งว่าข้อมูลต้องแก้ ${num(S.serverErrors.length)} แถว ยังไม่ได้บันทึกอะไรลงชีต`) : ""}
      </section>
      ${S.preview ? viewPreview(S.preview) : ""}`;
  }

  function viewTeachers() {
    const list = (S.data.teachers || []).slice().sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name, "th") : a.role === "admin" ? -1 : 1));
    const allRooms = rooms().map((r) => r.room);
    const e = S.tEdit || { name: "", email: "", role: "teacher", rooms: [], active: true, isNew: true };
    return `<section class="td-card"><div class="td-toolbar"><h2>👩‍🏫 บัญชีครูและผู้ดูแลระบบ</h2><button type="button" class="btn btn-outline btn-sm" data-aa="t-new">➕ เพิ่มครู</button></div>
      <p class="td-mut">ครูลงชื่อเข้าใช้ด้วย Google ตามอีเมลในแท็บ Teachers · ครูจะเห็นงานนักเรียนเฉพาะห้องที่สอน (ไม่ระบุห้อง = ทุกห้อง)</p>
      <div class="td-scroll"><table class="td-table"><thead><tr><th>ชื่อ</th><th>อีเมล</th><th>สิทธิ์</th><th>ห้องที่สอน</th><th>สถานะ</th><th></th></tr></thead><tbody>
      ${list.map((t) => `<tr><td>${esc(t.name)}</td><td>${esc(t.email)}</td><td>${t.role === "admin" ? '<span class="td-chip td-chip-bad">ผู้ดูแลระบบ</span>' : '<span class="td-chip td-chip-ok">ครู</span>'}</td>
        <td>${t.rooms.length ? t.rooms.map((r) => "ม." + esc(r)).join(", ") : '<span class="td-mut">ทุกห้อง</span>'}</td><td>${t.active ? "ใช้งาน" : '<span class="td-mut">ปิด</span>'}</td>
        <td><button type="button" class="td-link" data-tedit="${esc(t.email)}">แก้ไข</button></td></tr>`).join("") || `<tr><td colspan="6" class="td-mut">ยังไม่มีบัญชีครู</td></tr>`}
      </tbody></table></div></section>
      ${S.tEdit ? `<section class="td-card" id="aa-tform"><h2>${e.isNew ? "➕ เพิ่มครู" : "✏️ แก้ไขบัญชีครู"}</h2>
        <form class="aa-tform" data-aa-form="teacher">
          <label>ชื่อ-นามสกุล <input name="name" required value="${esc(e.name)}" maxlength="80"></label>
          <label>อีเมลที่ใช้ลงชื่อเข้าใช้ <input name="email" type="email" required value="${esc(e.email)}" ${e.isNew ? "" : "readonly"} maxlength="120"></label>
          <label>สิทธิ์ <select name="role"><option value="teacher" ${e.role !== "admin" ? "selected" : ""}>ครูผู้สอน</option><option value="admin" ${e.role === "admin" ? "selected" : ""}>ผู้ดูแลระบบ (admin)</option></select></label>
          <label class="aa-check"><input type="checkbox" name="active" ${e.active ? "checked" : ""}> ใช้งานอยู่</label>
          <fieldset class="aa-fs"><legend>ห้องที่สอน (ไม่เลือก = เห็นทุกห้อง)</legend>
            <div class="aa-rooms">${allRooms.map((r) => `<label class="aa-room ${e.rooms.includes(r) ? "on" : ""}"><input type="checkbox" name="rooms" value="${esc(r)}" ${e.rooms.includes(r) ? "checked" : ""}> ม.${esc(r)}</label>`).join("")}</div></fieldset>
          <div class="aa-actions"><button type="submit" class="btn btn-primary" ${S.tSaving ? "disabled" : ""}>${S.tSaving ? "⏳ กำลังบันทึก..." : "💾 บันทึก"}</button><button type="button" class="btn btn-outline" data-aa="t-cancel">ยกเลิก</button></div>
          ${S.tMsg ? `<p role="status">${S.tMsg}</p>` : ""}
        </form></section>` : S.tMsg ? `<div class="callout aa-ok" role="status">${S.tMsg}</div>` : ""}`;
  }

  function render() {
    if (!el) return;
    if (S.error === "reauth") {
      el.innerHTML = `<section class="td-card"><h2>🔑 กรุณาลงชื่อเข้าใช้อีกครั้ง</h2><p>การลงชื่อเข้าใช้มีอายุ 1 ชั่วโมง กดปุ่มด้านล่างเพื่อต่ออายุ</p><div id="aa-reauth"></div></section>`;
      window.SheetsSync.renderReauthButton(document.getElementById("aa-reauth"), () => { S.error = ""; load(true); });
      return;
    }
    if (S.error === "old_code") { el.innerHTML = `<section class="td-card"><div class="callout"><b>สคริปต์ของชีตหลักยังเป็นรุ่นเก่า</b> ยังไม่มีคำสั่งนำเข้ารายชื่อ — วางโค้ด <code>app/google-apps-script/Code.gs</code> รุ่นใหม่ใน Apps Script ของชีต data-CT-M4 แล้ว Deploy → Manage deployments → New version</div></section>`; return; }
    if (S.error) { el.innerHTML = `<section class="td-card"><div class="callout">${esc(S.error)}</div><button class="btn btn-outline" data-aa="reload" type="button">ลองใหม่</button></section>`; return; }
    if (S.loading || !S.data) { el.innerHTML = `<section class="td-card"><p>⏳ กำลังโหลดรายชื่อจากชีต...</p></section>`; return; }
    el.innerHTML = kind === "teachers" ? viewTeachers() : viewRoster();
  }

  function bind(root) {
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-aa]");
      const te = e.target.closest("[data-tedit]");
      if (te) {
        const t = (S.data.teachers || []).find((x) => x.email === te.dataset.tedit);
        if (t) { S.tEdit = Object.assign({}, t, { rooms: t.rooms.slice() }); S.tMsg = ""; render(); const f = document.getElementById("aa-tform"); if (f) f.scrollIntoView({ behavior: "smooth" }); }
        return;
      }
      if (!b) return;
      const a = b.dataset.aa;
      if (a === "reload") load(true);
      else if (a === "all") { rooms().forEach((r) => S.sel.add(r.room)); render(); }
      else if (a === "none") { S.sel.clear(); render(); }
      else if (a === "tpl") downloadTemplate(false);
      else if (a === "tpl-blank") downloadTemplate(true);
      else if (a === "apply") apply();
      else if (a === "cancel") { S.preview = null; S.parsed = null; S.file = null; S.clientErrors = []; S.serverErrors = null; S.fileError = ""; render(); }
      else if (a === "t-new") { S.tEdit = { name: "", email: "", role: "teacher", rooms: [], active: true, isNew: true }; S.tMsg = ""; render(); const f = document.getElementById("aa-tform"); if (f) f.scrollIntoView({ behavior: "smooth" }); }
      else if (a === "t-cancel") { S.tEdit = null; S.tMsg = ""; render(); }
    });
    root.addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.room) { if (t.checked) S.sel.add(t.dataset.room); else S.sel.delete(t.dataset.room); S.done = null; render(); }
      else if (t.id === "aa-file") onFile(t.files && t.files[0]);
      else if (t.id === "aa-deact") { S.deactivate = t.checked; if (S.parsed && !S.clientErrors.length) dryRun(); }
      else if (t.name === "rooms" && t.closest("[data-aa-form]")) t.closest(".aa-room").classList.toggle("on", t.checked);
    });
    root.addEventListener("input", (e) => {
      if (e.target.id === "aa-newrooms") {
        S.newRooms = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const n = document.getElementById("aa-newrooms");
        if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) {} }
      }
    });
    root.addEventListener("dragover", (e) => { const d = e.target.closest("#aa-drop"); if (d) { e.preventDefault(); d.classList.add("over"); } });
    root.addEventListener("dragleave", (e) => { const d = e.target.closest("#aa-drop"); if (d) d.classList.remove("over"); });
    root.addEventListener("drop", (e) => {
      const d = e.target.closest("#aa-drop");
      if (!d) return;
      e.preventDefault();
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) onFile(f);
    });
    root.addEventListener("submit", async (e) => {
      const f = e.target.closest("[data-aa-form='teacher']");
      if (!f) return;
      e.preventDefault();
      const fd = new FormData(f);
      const teacher = { name: String(fd.get("name") || "").trim(), email: String(fd.get("email") || "").trim().toLowerCase(), role: fd.get("role"), active: Boolean(fd.get("active")), rooms: fd.getAll("rooms") };
      S.tSaving = true; S.tMsg = ""; S.tEdit = Object.assign({}, S.tEdit, teacher); render();
      const tok = await token();
      if (!tok) { S.tSaving = false; return; }
      const d = await post({ action: "saveTeacher", adminToken: tok, teacher });
      S.tSaving = false;
      if (d && d.ok) { S.tEdit = null; S.tMsg = `✅ บันทึกบัญชีของ ${esc(teacher.name)} แล้ว`; await load(true); return; }
      S.tMsg = d && d.error === "last_admin" ? "⚠️ ปิดหรือลดสิทธิ์ผู้ดูแลระบบคนสุดท้ายไม่ได้" : d && d.error === "missing_fields" ? "⚠️ กรุณากรอกชื่อและอีเมลให้ถูกต้อง" : "⚠️ บันทึกไม่สำเร็จ" + (d && d.error ? " (" + esc(d.error) + ")" : "") + " ถ้าสคริปต์ยังเป็นรุ่นเก่า ต้องวาง Code.gs ใหม่ก่อน";
      render();
    });
  }

  window.AdminAccounts = {
    mount(container, which) {
      const fresh = el !== container;
      el = container; kind = which === "teachers" ? "teachers" : "roster";
      if (fresh) bind(container);
      render();
      load(false);
    }
  };
})();
