/* ==========================================================================
   แท็บ "เช็คชื่อเข้าเรียน" ในการจัดการสำหรับครู — ครูสั่ง 2026-12-28
   เลือกห้อง + วันที่ → กดสถานะรายคน (มา สาย กิจกรรม ลาป่วย ลากิจ ขาด) → บันทึกทั้งห้อง
   ฝั่งชีต: Code.gs GET attendance / POST attendanceSave, attendanceDelete
   → ไฟล์ Google Sheet แยก "CT-M4 เช็คชื่อเข้าเรียน" (สร้างอัตโนมัติในบัญชีเจ้าของสคริปต์)
   ใช้: window.TDAttendance.init({ root, state, visible, render }) แล้วเรียก .view()
   ========================================================================== */
(function () {
  "use strict";
  const STATUS = [["มา", "P"], ["สาย", "L"], ["กิจกรรม", "E"], ["ลาป่วย", "S"], ["ลากิจ", "B"], ["ลา", "V"], ["ขาด", "A"]];
  const MARK = { "มา": "/", "สาย": "ส", "กิจกรรม": "ก", "ลาป่วย": "ป", "ลากิจ": "ล", "ลา": "ลา", "ขาด": "ข" };
  const CLS = STATUS.reduce((o, [s, c]) => { o[s] = c; return o; }, {});
  const PRESENT = ["มา", "สาย", "กิจกรรม"]; // นับเป็นเวลาเรียน (กิจกรรม = ร่วมกิจกรรมของโรงเรียน)
  const MIN_RATE = 80;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // วันที่ตามเวลาไทย
  const thDate = (d, opt) => new Date(d + "T00:00:00Z").toLocaleDateString("th-TH", Object.assign({ timeZone: "UTC" }, opt || { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
  const shortDate = (d) => thDate(d, { day: "numeric", month: "short", year: "2-digit" });

  let C = null; // { root, state, visible, render }
  // draft เก็บแยกตาม "ห้อง|วันที่" จึงไม่หายเมื่อสลับห้องหรือวันก่อนบันทึก
  const S = { date: today(), src: null, days: {}, recs: {}, url: "", loading: "", error: "", any: false, draft: {}, busy: "", msg: "", bad: false, imp: { src: "" }, many: false };
  const key = () => C.state.room + "|" + S.date;

  /* ---------- ข้อมูล ---------- */
  function roomList(rm) {
    return C.state.students.filter((s) => s.roomKey === rm).sort((a, b) => (Number(a.no) || 999) - (Number(b.no) || 999));
  }
  const saved = (id) => ((S.recs[C.state.room] || {})[S.date] || {})[id] || null;
  const dayMeta = () => (S.days[C.state.room] || {})[S.date] || null;
  function current(id) {
    const d = (S.draft[key()] || {})[id], o = saved(id);
    return { s: d && d.s != null ? d.s : o ? o.s : "", note: d && d.note != null ? d.note : o ? o.note : "" };
  }
  function edit(id, change) {
    const k = key(), next = Object.assign(current(id), change), o = saved(id) || { s: "", note: "" };
    const box = S.draft[k] = S.draft[k] || {};
    if (next.s === o.s && next.note === o.note) delete box[id]; else box[id] = next;
    if (!Object.keys(box).length) delete S.draft[k];
    S.msg = "";
  }
  /** สคริปต์รุ่นก่อนยังไม่รู้จัก "กิจกรรม" จึงซ่อนปุ่มไว้จนกว่าจะวาง Code.gs ใหม่ */
  const hasEvent = () => (C.state.R.attendanceStatus || []).indexOf("กิจกรรม") >= 0;
  /** "ลา" (ไม่ระบุประเภท) มาจากระบบเดิมเท่านั้น จึงแสดงเฉพาะเมื่อมีข้อมูลนี้ (used) */
  const choices = (used) => STATUS.filter(([s]) => (s === "กิจกรรม" ? hasEvent() : s !== "ลา" || used));
  const isDirty = () => !!S.draft[key()];

  const ERR = {
    teacher_only: "การลงชื่อเข้าใช้หมดอายุ กรุณาลงชื่อเข้าใช้อีกครั้ง",
    network: "เชื่อมต่อไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่",
    not_your_room: "ห้องนี้ไม่ใช่ห้องที่ครูสอน",
    future_date: "ยังเช็คชื่อล่วงหน้าไม่ได้",
    conflict: "มีครูอีกท่านบันทึกห้องนี้ไปแล้วหลังจากที่ครูเปิดหน้า ระบบโหลดผลล่าสุดให้แล้ว รายการที่ครูแก้ยังอยู่ ตรวจอีกครั้งแล้วกดบันทึก",
    invalid_rows: "รายชื่อในห้องมีการเปลี่ยนแปลง กรุณากดโหลดใหม่ด้านบนแล้วบันทึกอีกครั้ง"
  };
  const errText = (d) => (d && (ERR[d.error] || d.error)) || "สคริปต์ของชีตหลักไม่ตอบ";

  async function load(room) {
    S.loading = room || "*"; S.error = "";
    const tok = await window.SheetsSync.getFreshIdToken();
    const src = C.state.R;
    const d = tok ? (await window.SheetsSync.apiGet("attendance", { idToken: tok, room })) || { ok: false, error: "network" } : { ok: false, error: "teacher_only" };
    if (S.loading === (room || "*")) S.loading = "";
    if (src === C.state.R) {
      if (d.ok && d.days) { S.days = d.days; if (room) S.recs[room] = d.recs || {}; S.url = d.url || ""; }
      else S.error = errText(d);
    }
    C.render();
    return !!d.ok;
  }
  async function post(body) {
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) return { ok: false, error: "teacher_only" };
    try {
      const r = await fetch(window.SheetsSync.getWebAppUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ idToken: tok }, body)) });
      return await r.json();
    } catch (_) { return { ok: false, error: "network" }; }
  }
  async function save() {
    if (S.busy || !C.state.room) return;
    const room = C.state.room, date = S.date, k = key(), list = roomList(room);
    const rows = list.map((s) => Object.assign({ id: s.id }, current(s.id)));
    if (rows.some((r) => !r.s)) return;
    const meta = dayMeta();
    S.busy = "save"; S.msg = ""; C.render();
    const d = await post({ action: "attendanceSave", room, date, rows, baseAt: meta ? meta.at : "" });
    S.busy = "";
    if (d.ok) {
      const rec = S.recs[room] = S.recs[room] || {};
      rec[date] = Object.assign({}, rec[date]);
      rows.forEach((r) => { rec[date][r.id] = { s: r.s, note: r.note }; });
      (S.days[room] = S.days[room] || {})[date] = { by: d.by, at: d.at };
      S.url = d.url || S.url;
      delete S.draft[k];
      S.msg = `✅ บันทึก ม.${room} วันที่ ${shortDate(date)} แล้ว ${d.saved} คน`; S.bad = false;
    } else {
      if (d.error === "conflict") await load(room);
      S.msg = "⚠️ ยังไม่ได้บันทึก: " + errText(d); S.bad = true;
    }
    C.render();
  }
  async function removeDay() {
    const room = C.state.room, date = S.date, meta = dayMeta();
    if (S.busy || !meta || !confirm(`ลบผลเช็คชื่อ ม.${room} วันที่ ${thDate(date)} ทั้งห้องใช่ไหม`)) return;
    S.busy = "delete"; S.msg = ""; C.render();
    const d = await post({ action: "attendanceDelete", room, date, baseAt: meta.at });
    S.busy = "";
    if (d.ok) {
      delete S.recs[room][date]; delete S.days[room][date]; delete S.draft[room + "|" + date];
      S.msg = `ลบผลเช็คชื่อวันที่ ${shortDate(date)} แล้ว`; S.bad = false;
    } else {
      if (d.error === "conflict") await load(room);
      S.msg = "⚠️ ยังไม่ได้ลบ: " + errText(d); S.bad = true;
    }
    C.render();
  }

  /* ---------- หน้าจอ ---------- */
  function barHtml() {
    const list = roomList(C.state.room), n = {};
    let left = 0;
    list.forEach((s) => { const v = current(s.id).s; if (v) n[v] = (n[v] || 0) + 1; else left++; });
    const canSave = !S.busy && !left && isDirty();
    return `<button type="button" class="btn btn-primary" data-at="save" ${canSave ? "" : "disabled"}>${S.busy === "save" ? "⏳ กำลังบันทึก..." : "💾 บันทึกเช็คชื่อ"}</button>
      <span class="at-counts">${choices(n["ลา"]).map(([s, c]) => `<span class="at-n at-${c}">${s} <b>${n[s] || 0}</b></span>`).join("")}${left ? `<span class="at-n">ยังไม่เช็ค <b>${left}</b></span>` : ""}</span>`;
  }
  function viewEntry() {
    const st = C.state, room = st.room;
    const chips = `<div class="aa-rooms">${st.rooms.map((rm) => {
      const m = (S.days[rm] || {})[S.date];
      return `<button type="button" class="aa-room ${room === rm ? "on" : ""}" data-at-room="${esc(rm)}" aria-pressed="${room === rm}">ม.${esc(rm)} <small>${S.draft[rm + "|" + S.date] ? "✏️ ยังไม่บันทึก" : m ? "✅ เช็คแล้ว" : "ยังไม่เช็ค"}</small></button>`;
    }).join("")}</div>`;
    const head = `<div class="td-toolbar"><h2>✅ เช็คชื่อเข้าเรียน</h2>${S.url ? `<a class="btn btn-outline btn-sm" href="${esc(S.url)}" target="_blank" rel="noopener">เปิด Google Sheet เช็คชื่อ</a>` : ""}</div>
      <p class="at-date"><label>วันที่ <input type="date" data-at-date value="${esc(S.date)}" max="${today()}"></label> <b>${thDate(S.date)}</b>
        ${S.date !== today() ? `<button type="button" class="td-link" data-at="today">กลับมาวันนี้</button>` : ""}</p>${chips}`;
    if (S.error) return `<section class="td-card">${head}<div class="callout aa-err" role="alert">โหลดผลเช็คชื่อไม่สำเร็จ: ${esc(S.error)}</div><button type="button" class="btn btn-outline" data-at="retry">ลองใหม่</button></section>`;
    if (!room) return `<section class="td-card">${head}<p>${S.loading ? "⏳ กำลังโหลด..." : "เลือกห้องที่จะเช็คชื่อ"}</p></section>`;
    if (!S.recs[room]) return `<section class="td-card">${head}<p>⏳ กำลังโหลดผลเช็คชื่อ ม.${esc(room)}...</p></section>`;
    const list = C.visible().slice().sort((a, b) => (Number(a.no) || 999) - (Number(b.no) || 999)), meta = dayMeta(), dis = S.busy ? "disabled" : "";
    return `<section class="td-card">${head}
      <div class="aa-actions"><button type="button" class="btn btn-outline btn-sm" data-at="rest" ${dis}>คนที่ยังไม่เช็ค = มา ทั้งหมด</button>
        <span class="td-mut">กดปุ่มนี้ก่อน แล้วแก้เฉพาะคนที่สาย ${hasEvent() ? "ไปกิจกรรม " : ""}ลา หรือขาด</span></div>
      ${hasEvent() ? "" : `<div class="callout">ปุ่ม <b>กิจกรรม</b> จะขึ้นหลังวาง Code.gs ชุดใหม่ แล้ว Deploy → Manage deployments → New version</div>`}
      ${meta ? `<p class="td-mut">บันทึกล่าสุดโดย ${esc(meta.by)} ${/T00:00:00/.test(meta.at) ? "" : `เวลา ${esc(meta.at.slice(11, 16))} น. `}(${shortDate(meta.at.slice(0, 10))}) แก้แล้วบันทึกซ้ำได้ <button type="button" class="td-link" data-at="delete" ${dis}>ลบผลของวันที่ ${shortDate(S.date)}</button></p>` : ""}
      <div class="at-list">${list.map((s) => { const v = current(s.id);
        return `<div class="at-row" role="group" aria-label="เลขที่ ${esc(s.no)} ${esc(s.name)}">
          <span class="at-no">${esc(s.no)}</span><span class="at-name">${esc(s.name)} <small class="td-mut">${esc(s.id)}</small></span>
          <span class="at-opts">${choices(v.s === "ลา" || (saved(s.id) || {}).s === "ลา").map(([t, c]) => `<label class="at-opt at-${c}"><input type="radio" name="at-${esc(s.id)}" data-at-id="${esc(s.id)}" value="${t}" ${v.s === t ? "checked" : ""} ${dis}><span>${t}</span></label>`).join("")}</span>
          <input class="at-note" data-at-note="${esc(s.id)}" value="${esc(v.note)}" maxlength="200" placeholder="หมายเหตุ" aria-label="หมายเหตุของ ${esc(s.name)}" ${dis}></div>`; }).join("") || `<p class="td-mut">ไม่พบนักเรียน</p>`}</div>
      <div class="aa-actions mt-bar"><span data-at-bar class="at-bar">${barHtml()}</span><span role="status" class="${S.bad ? "aa-bad" : ""}" data-at-msg>${esc(S.msg)}</span></div></section>`;
  }
  /** สรุปรายคนของห้อง: ร้อยละ = (มา + สาย + กิจกรรม) ÷ จำนวนวันที่มีผลเช็คชื่อของคนนั้น */
  function summary(room, keep) {
    const rec = S.recs[room] || {}, dates = Object.keys(rec).filter(keep || (() => true)).sort();
    const rows = roomList(room).map((s) => {
      const n = {}; let all = 0;
      dates.forEach((d) => { const r = rec[d][s.id]; if (r) { n[r.s] = (n[r.s] || 0) + 1; all++; } });
      return { s, n, all, rate: all ? Math.round(PRESENT.reduce((a, s) => a + (n[s] || 0), 0) / all * 1000) / 10 : null };
    });
    return { rec, dates, rows, cols: choices(rows.some((r) => r.n["ลา"])) };
  }
  function viewSummary() {
    const room = C.state.room;
    if (!room || !S.recs[room]) return "";
    const { rec, dates, rows, cols } = summary(room);
    if (!dates.length) return "";
    const low = rows.filter((r) => r.rate != null && r.rate < MIN_RATE).length;
    return `<section class="td-card"><div class="td-toolbar"><h2>📋 สรุปการเข้าเรียน ม.${esc(room)} <small class="td-mut">(เช็คแล้ว ${dates.length} วัน)</small></h2>
      <span class="aa-actions"><button type="button" class="btn btn-outline btn-sm" data-tab="attendance-report">📊 รายงานทั้งภาคเรียน</button>
      <button type="button" class="btn btn-outline btn-sm" data-csv="attendance">⬇️ CSV</button></span></div>
      <p class="td-mut">ร้อยละนับ มา + สาย + กิจกรรม ต่อจำนวนวันที่เช็คชื่อ · กดวันที่เพื่อเปิดแก้ไข${low ? ` · <span class="td-chip td-chip-bad">ต่ำกว่า ${MIN_RATE}% ${low} คน</span>` : ""}</p>
      <p class="at-legend">${cols.map(([s, c]) => `<span class="at-m at-${c}">${MARK[s]}</span> ${s === "ลา" ? "ลา (ไม่ระบุประเภท)" : s}`).join(" &nbsp; ")}</p>
      <div class="td-scroll" tabindex="0" role="region" aria-label="ตารางสรุปการเข้าเรียน"><table class="td-table td-small mt-num at-sum"><thead><tr><th>เลขที่</th><th>ชื่อ-สกุล</th><th>เข้าเรียน</th>${cols.map(([s]) => `<th>${s}</th>`).join("")}
        ${dates.map((d) => `<th><button type="button" class="td-link" data-at-open="${d}">${shortDate(d)}</button></th>`).join("")}</tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${esc(r.s.no)}</td><td class="at-nw">${esc(r.s.name)}</td><td>${r.rate == null ? "–" : `<span class="${r.rate < MIN_RATE ? "td-chip td-chip-bad" : ""}">${r.rate}%</span>`}</td>${cols.map(([s]) => `<td>${r.n[s] || 0}</td>`).join("")}
        ${dates.map((d) => { const x = rec[d][r.s.id]; return `<td>${x ? `<span class="at-m at-${CLS[x.s]}" title="${esc(x.s + (x.note ? " · " + x.note : ""))}">${MARK[x.s]}</span>` : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></section>`;
  }
  /** กดโหลดใหม่ = ข้อมูลชุดใหม่ จึงล้างผลเช็คชื่อที่จำไว้ */
  function fresh() {
    if (S.src === C.state.R) return;
    S.src = C.state.R; S.days = {}; S.recs = {}; S.error = ""; S.loading = ""; S.any = false; S.many = false;
  }
  /** โหลดผลของหลายห้องพร้อมกัน (ใช้ในรายงานทั้งภาคเรียน) เรียกซ้ำได้ทุกครั้งที่วาดหน้า */
  function loadRooms(rooms) {
    fresh();
    const need = rooms.filter((r) => !S.recs[r]);
    if (!need.length || S.error) return { ready: !need.length, error: S.error };
    if (!S.many) {
      S.many = true;
      const src = C.state.R;
      (async () => {
        const tok = await window.SheetsSync.getFreshIdToken();
        const got = tok ? await Promise.all(need.map((room) => window.SheetsSync.apiGet("attendance", { idToken: tok, room }))) : [{ ok: false, error: "teacher_only" }];
        if (src !== C.state.R) return;
        S.many = false;
        const bad = got.find((d) => !d || !d.ok || !d.days);
        if (bad !== undefined || got.length !== need.length) S.error = errText(bad || { error: "network" });
        else got.forEach((d, i) => { S.recs[need[i]] = d.recs || {}; S.days = d.days; S.url = d.url || S.url; });
        C.render();
      })();
    }
    return { ready: false, error: "" };
  }
  function view() {
    if (!C.state.R.hasAttendance) return `<section class="td-card"><div class="callout"><b>ยังใช้ระบบเช็คชื่อไม่ได้</b> สคริปต์ของชีตหลัก (data-CT-M4) ยังเป็นรุ่นเก่า กรุณาวาง Code.gs ชุดใหม่ แล้ว Deploy → Manage deployments → New version</div></section>`;
    fresh();
    const room = C.state.room;
    if (!S.error && S.loading !== (room || "*") && (room ? !S.recs[room] : !S.any)) {
      S.any = true; S.loading = room || "*";
      setTimeout(() => load(room), 0);
    }
    return viewEntry() + viewSummary() + viewImport();
  }
  /* ---------- นำเข้าจากระบบเช็คชื่อเดิม (ทำซ้ำได้ ไม่ทับวันที่เช็คในระบบใหม่แล้ว) ---------- */
  const IMP_ERR = {
    bad_link: "ลิงก์ไม่ถูกต้อง กรุณาวางลิงก์ Google Sheet ของระบบเดิม",
    source_denied: "เปิดชีตเดิมไม่ได้ บัญชีที่ Deploy สคริปต์ต้องมีสิทธิ์เปิดชีตนั้น",
    source_empty: "ไม่พบข้อมูลในแท็บ Attendance", source_columns: "แท็บ Attendance ไม่มีคอลัมน์ date, room, student_id, status",
    nothing_new: "ไม่มีข้อมูลใหม่ให้นำเข้า"
  };
  async function runImport(dryRun) {
    if (S.busy) return;
    const src = S.imp.src;
    S.busy = "import"; S.imp = { src, plan: dryRun ? null : S.imp.plan }; C.render();
    const d = await post({ action: "attendanceImport", source: src, dryRun });
    S.busy = "";
    if (!d.ok) S.imp = { src, msg: "⚠️ " + (IMP_ERR[d.error] || errText(d)), bad: true };
    else if (dryRun) S.imp = { src, plan: d };
    else {
      S.imp = { src, msg: `✅ นำเข้า ${d.saved} รายการ จาก ${d.days} คาบแล้ว` };
      S.days = {}; S.recs = {}; S.any = false; S.url = d.url || S.url;
    }
    C.render();
  }
  function viewImport() {
    if ((C.state.R.attendanceStatus || []).indexOf("ลา") < 0) return "";
    const m = S.imp, p = m.plan, dis = S.busy ? "disabled" : "";
    const why = (g) => {
      const other = Object.keys(g.other).map((r) => `ม.${esc(r)} ${g.other[r]} คน`).join(", ");
      const t = [];
      if (g.skip === "exists") t.push("มีผลเช็คชื่อในระบบใหม่แล้ว จึงไม่ทับ");
      if (g.skip === "wrong_room") t.push(`<b>บันทึกผิดห้อง</b> รายชื่อเป็นของ ${other} จึงไม่นำเข้า`);
      else if (other) t.push(`ไม่นำเข้ารายชื่อของห้องอื่น: ${other}`);
      if (g.bad.length) t.push("ไม่นำเข้า: " + g.bad.map((b) => esc(b.id) + " " + ({ not_in_roster: "ไม่อยู่ในรายชื่อ", bad_status: "สถานะ " + esc(b.s), duplicate: "ซ้ำ" }[b.error] || "")).join(", "));
      if (g.left.length) t.push("รวมนักเรียนที่ไม่อยู่ในรายชื่อปัจจุบัน: " + g.left.map(esc).join(", "));
      return t.join("<br>");
    };
    return `<section class="td-card"><details ${p || m.msg || S.busy === "import" ? "open" : ""}><summary><b>📥 นำเข้าข้อมูลจากระบบเช็คชื่อเดิม</b></summary>
      <p>วางลิงก์ Google Sheet ของระบบเดิม แล้วกดตรวจก่อน ระบบจะเพิ่มเฉพาะวันที่ยังไม่ได้เช็คในระบบใหม่ และไม่แก้ไขชีตเดิม</p>
      <div class="aa-actions at-date"><input type="url" class="at-src" data-at-src value="${esc(m.src)}" placeholder="https://docs.google.com/spreadsheets/d/..." aria-label="ลิงก์ชีตระบบเดิม" ${dis}>
        <button type="button" class="btn btn-outline btn-sm" data-at="import-check" ${dis}>${S.busy === "import" ? "⏳ กำลังทำงาน..." : "ตรวจข้อมูลเดิม"}</button></div>
      ${m.msg ? `<div class="callout ${m.bad ? "aa-err" : "aa-ok"}" role="status">${esc(m.msg)}</div>` : ""}
      ${p ? `<div class="td-scroll mt-short"><table class="td-table td-small mt-num"><thead><tr><th>ห้อง</th><th>วันที่</th><th>จะนำเข้า</th><th>หมายเหตุ</th></tr></thead><tbody>
        ${p.groups.map((g) => `<tr><td>ม.${esc(g.room)}</td><td class="at-nw">${shortDate(g.date)}</td><td>${g.skip ? "–" : g.n + " คน"}</td><td>${why(g)}</td></tr>`).join("")}</tbody></table></div>
        <div class="aa-actions"><button type="button" class="btn btn-primary" data-at="import-go" ${p.rows && !S.busy ? "" : "disabled"}>✅ ยืนยันนำเข้า ${p.rows} รายการ</button></div>` : ""}</details></section>`;
  }
  /** ใช้กับปุ่ม CSV ของการจัดการสำหรับครู */
  function table() {
    const { rec, dates, rows, cols } = summary(C.state.room);
    return {
      head: ["ห้อง", "เลขที่", "รหัส", "ชื่อ"].concat(cols.map((x) => x[0]), ["เข้าเรียน (%)"], dates),
      rows: rows.map((r) => [C.state.room, r.s.no, r.s.id, r.s.name].concat(cols.map(([s]) => r.n[s] || 0), [r.rate], dates.map((d) => (rec[d][r.s.id] ? rec[d][r.s.id].s : ""))))
    };
  }

  function refreshBar() {
    C.root.querySelector("[data-at-bar]").innerHTML = barHtml();
    const m = C.root.querySelector("[data-at-msg]");
    m.textContent = ""; m.className = "";
  }
  function init(ctx) {
    C = ctx;
    C.root.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-at-room]");
      if (rm) { C.state.room = rm.dataset.atRoom; try { sessionStorage.setItem("td_room", C.state.room); } catch (_) {} S.msg = ""; C.render(); return; }
      const op = e.target.closest("[data-at-open]");
      if (op) { S.date = op.dataset.atOpen; S.msg = ""; C.render(); C.root.scrollIntoView(); return; }
      const b = e.target.closest("[data-at]");
      if (!b) return;
      const a = b.dataset.at;
      if (a === "save") save();
      if (a === "delete") removeDay();
      if (a === "retry") { S.error = ""; S.any = false; C.render(); }
      if (a === "import-check") runImport(true);
      if (a === "import-go") runImport(false);
      if (a === "today") { S.date = today(); S.msg = ""; C.render(); }
      if (a === "rest") { roomList(C.state.room).forEach((s) => { if (!current(s.id).s) edit(s.id, { s: "มา" }); }); C.render(); }
    });
    C.root.addEventListener("change", (e) => {
      if (e.target.matches("[data-at-date]")) {
        const v = e.target.value;
        if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v <= today()) S.date = v;
        S.msg = ""; C.render();
      }
      if (e.target.matches("[data-at-id]")) { edit(e.target.dataset.atId, { s: e.target.value }); refreshBar(); }
    });
    C.root.addEventListener("input", (e) => {
      if (e.target.matches("[data-at-src]")) S.imp = { src: e.target.value };
      if (e.target.matches("[data-at-note]")) { edit(e.target.dataset.atNote, { note: e.target.value.trim() }); refreshBar(); }
    });
    window.addEventListener("beforeunload", (e) => { if (Object.keys(S.draft).length) { e.preventDefault(); e.returnValue = ""; } });
  }

  window.TDAttendance = { init, view, table,
    api: { STATUS, MARK, CLS, PRESENT, MIN_RATE, esc, thDate, shortDate, today, summary, load: loadRooms, dates: (room) => Object.keys(S.recs[room] || {}) } };
})();
