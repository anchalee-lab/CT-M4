/* ==========================================================================
   แท็บ "รายงานการเข้าเรียน" ตลอดภาคเรียน ในการจัดการสำหรับครู — ครูสั่ง 2026-12-28
   ทุกห้อง: ตารางสรุปรายห้อง + รายชื่อที่ต่ำกว่าเกณฑ์
   รายห้อง: สรุป รายเดือน รายคน รายวันทั้งภาคเรียน และรายละเอียดวันที่สาย ลา ขาด หรือไปกิจกรรม
   ใช้ข้อมูลชุดเดียวกับแท็บเช็คชื่อ (TDAttendance.api) ไม่บันทึกอะไรลงชีต
   ใช้: window.TDAttendanceReport.init({ root, state, visible, render }) แล้วเรียก .view()
   ========================================================================== */
(function () {
  "use strict";
  const A = window.TDAttendance.api;
  const { STATUS, MARK, CLS, PRESENT, MIN_RATE, esc, thDate, shortDate, today } = A;
  let C = null;
  let term = "", themeWas = "";

  /* ---------- ภาคเรียน: 1 = พ.ค.–ต.ค., 2 = พ.ย.–เม.ย. ---------- */
  function termOf(d) {
    const y = Number(d.slice(0, 4)) + 543, m = Number(d.slice(5, 7));
    return m >= 5 && m <= 10 ? `1/${y}` : `2/${m >= 11 ? y : y - 1}`;
  }
  const termKey = (t) => t.split("/").reverse().join("-");
  const inTerm = (d) => termOf(d) === term;
  const monthName = (m) => thDate(m + "-01", { month: "long", year: "numeric" });
  const pctOf = (n, all) => (all ? Math.round(PRESENT.reduce((a, s) => a + (n[s] || 0), 0) / all * 1000) / 10 : null);
  const low = (r) => r != null && r < MIN_RATE;
  const rateHtml = (r) => (r == null ? "–" : `<span class="${low(r) ? "td-chip td-chip-bad" : ""}">${r}%</span>`);

  /** ผลของห้องในภาคเรียนที่เลือก */
  function roomData(rm) {
    const { rec, dates, rows } = A.summary(rm, inTerm);
    const n = {}, months = {};
    let all = 0;
    const known = {};
    rows.forEach((r) => {
      known[r.s.id] = 1;
      all += r.all;
      Object.keys(r.n).forEach((s) => { n[s] = (n[s] || 0) + r.n[s]; });
      r.away = dates.filter((d) => rec[d][r.s.id] && rec[d][r.s.id].s !== "มา").map((d) => Object.assign({ d }, rec[d][r.s.id]));
    });
    const gone = {};
    dates.forEach((d) => {
      const m = months[d.slice(0, 7)] = months[d.slice(0, 7)] || { days: 0, all: 0, n: {} };
      m.days++;
      Object.keys(rec[d]).forEach((id) => {
        if (!known[id]) { gone[id] = 1; return; }
        m.all++; m.n[rec[d][id].s] = (m.n[rec[d][id].s] || 0) + 1;
      });
    });
    return { rm, rec, dates, rows, n, all, rate: pctOf(n, all), low: rows.filter((r) => low(r.rate)), months, gone: Object.keys(gone) };
  }
  const colsOf = (list) => STATUS.filter(([s]) => s !== "ลา" || list.some((x) => x.n["ลา"]));
  const span = (list) => {
    const d = [].concat(...list.map((x) => x.dates)).sort();
    return d.length ? `${shortDate(d[0])} – ${shortDate(d[d.length - 1])}` : "";
  };

  /* ---------- หน้าจอ ---------- */
  const legend = (cols) => `<p class="at-legend">${cols.map(([s, c]) => `<span class="at-m at-${c}">${MARK[s]}</span> ${s === "ลา" ? "ลา (ไม่ระบุประเภท)" : s}`).join(" &nbsp; ")}</p>`;
  const awayHtml = (list) => list.map((x) => `<span class="ar-away"><span class="at-m at-${CLS[x.s]}">${esc(x.s)}</span> ${shortDate(x.d)}${x.note ? ` (${esc(x.note)})` : ""}</span>`).join(" ");
  const tile = (label, value, sub, warn) => `<div class="td-tile ${warn ? "td-tile-warn" : ""}"><div class="td-tile-label">${label}</div><div class="td-tile-value">${value}</div>${sub ? `<div class="td-tile-sub">${sub}</div>` : ""}</div>`;
  const table = (label, head, body, cls) => `<div class="td-scroll" tabindex="0" role="region" aria-label="${label}"><table class="td-table td-small mt-num ${cls || ""}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;

  function viewAll(list) {
    const cols = colsOf(list), all = list.reduce((a, x) => a + x.all, 0), n = {};
    list.forEach((x) => Object.keys(x.n).forEach((s) => { n[s] = (n[s] || 0) + x.n[s]; }));
    const lows = [].concat(...list.map((x) => x.low.map((r) => ({ x, r }))));
    return `<div class="td-tiles">${tile("ห้องที่มีผลเช็คชื่อ", list.filter((x) => x.dates.length).length, `จาก ${list.length} ห้อง`)}
        ${tile("เข้าเรียนเฉลี่ย", all ? pctOf(n, all) + "%" : "–", "มา + สาย + กิจกรรม")}
        ${tile(`ต่ำกว่า ${MIN_RATE}%`, lows.length + " คน", "", lows.length)}</div>
      <h3>สรุปรายห้อง</h3>
      ${table("สรุปรายห้อง", `<th>ห้อง</th><th>นักเรียน</th><th>เช็คแล้ว (วัน)</th>${cols.map(([s]) => `<th>${s}</th>`).join("")}<th>เข้าเรียนเฉลี่ย</th><th>ต่ำกว่า ${MIN_RATE}%</th>`,
        list.map((x) => `<tr><td><button type="button" class="td-link" data-at-room="${esc(x.rm)}">ม.${esc(x.rm)}</button></td><td>${x.rows.length}</td><td>${x.dates.length}</td>${cols.map(([s]) => `<td>${x.n[s] || 0}</td>`).join("")}<td>${rateHtml(x.rate)}</td><td>${x.low.length ? x.low.length + " คน" : "–"}</td></tr>`).join(""))}
      <p class="td-mut no-print">กดชื่อห้องเพื่อดูรายละเอียดรายคนและรายวัน</p>
      <h3>นักเรียนที่เข้าเรียนต่ำกว่า ${MIN_RATE}%</h3>
      ${lows.length ? table("นักเรียนที่เข้าเรียนต่ำกว่าเกณฑ์", `<th>ห้อง</th><th>เลขที่</th><th>ชื่อ-สกุล</th><th>เข้าเรียน</th><th>วันที่สาย ลา ขาด หรือไปกิจกรรม</th>`,
        lows.map(({ x, r }) => `<tr><td>ม.${esc(x.rm)}</td><td>${esc(r.s.no)}</td><td class="at-nw">${esc(r.s.name)}</td><td>${rateHtml(r.rate)}</td><td>${awayHtml(r.away)}</td></tr>`).join("")) : `<p>ไม่มี</p>`}`;
  }
  function viewRoom(x) {
    const cols = colsOf([x]), q = C.state.q.trim();
    const show = q ? C.visible().reduce((o, s) => { o[s.id] = 1; return o; }, {}) : null;
    const rows = show ? x.rows.filter((r) => show[r.s.id]) : x.rows, away = rows.filter((r) => r.away.length);
    return `<div class="td-tiles">${tile("เช็คชื่อแล้ว", x.dates.length + " วัน", span([x]))}${tile("นักเรียน", x.rows.length + " คน")}
        ${tile("เข้าเรียนเฉลี่ย", x.rate + "%", "มา + สาย + กิจกรรม")}${tile("ขาดเรียน", (x.n["ขาด"] || 0) + " ครั้ง", "รวมทั้งห้อง")}
        ${tile(`ต่ำกว่า ${MIN_RATE}%`, x.low.length + " คน", "", x.low.length)}</div>
      ${q ? `<div class="callout">ตารางรายคนแสดงเฉพาะที่ค้นหา "${esc(q)}" ล้างช่องค้นหาเพื่อดูทั้งห้อง</div>` : ""}
      <h3>สรุปรายเดือน</h3>
      ${table("สรุปรายเดือน", `<th>เดือน</th><th>เช็คแล้ว (วัน)</th>${cols.map(([s]) => `<th>${s}</th>`).join("")}<th>เข้าเรียนเฉลี่ย</th>`,
        Object.keys(x.months).sort().map((k) => { const m = x.months[k]; return `<tr><td>${monthName(k)}</td><td>${m.days}</td>${cols.map(([s]) => `<td>${m.n[s] || 0}</td>`).join("")}<td>${rateHtml(pctOf(m.n, m.all))}</td></tr>`; }).join(""))}
      <h3>สรุปรายคนและรายวัน</h3>${legend(cols)}
      ${table("สรุปรายคนและรายวัน", `<th>เลขที่</th><th>ชื่อ-สกุล</th>${cols.map(([s]) => `<th>${s}</th>`).join("")}<th>เข้าเรียน</th>${x.dates.map((d) => `<th class="ar-d">${thDate(d, { day: "numeric", month: "short" })}</th>`).join("")}`,
        rows.map((r) => `<tr><td>${esc(r.s.no)}</td><td class="at-nw">${esc(r.s.name)}</td>${cols.map(([s]) => `<td>${r.n[s] || 0}</td>`).join("")}<td>${rateHtml(r.rate)}</td>${x.dates.map((d) => { const v = x.rec[d][r.s.id]; return `<td class="ar-d">${v ? `<span class="at-m at-${CLS[v.s]}" title="${esc(v.s + (v.note ? " · " + v.note : ""))}">${MARK[v.s]}</span>` : "–"}</td>`; }).join("")}</tr>`).join(""), "ar-days")}
      <h3>รายละเอียดวันที่สาย ลา ขาด หรือไปกิจกรรม</h3>
      ${away.length ? table("รายละเอียดวันที่สาย ลา ขาด หรือไปกิจกรรม", `<th>เลขที่</th><th>ชื่อ-สกุล</th><th>เข้าเรียน</th><th>วันที่และสถานะ</th>`,
        away.map((r) => `<tr><td>${esc(r.s.no)}</td><td class="at-nw">${esc(r.s.name)}</td><td>${rateHtml(r.rate)}</td><td>${awayHtml(r.away)}</td></tr>`).join("")) : `<p>ทุกคนมาเรียนครบ</p>`}
      ${x.gone.length ? `<p class="td-mut">ไม่รวมรหัส ${x.gone.map(esc).join(", ")} ที่มีผลเช็คชื่อ แต่ไม่อยู่ในรายชื่อปัจจุบัน</p>` : ""}`;
  }
  const roomsNow = () => (C.state.room ? [C.state.room] : C.state.rooms);
  function view() {
    if (!C.state.R.hasAttendance) return window.TDAttendance.view();
    const rooms = roomsNow(), got = A.load(rooms);
    const head = (extra) => `<div class="td-toolbar"><h2>📊 รายงานการเข้าเรียน ${C.state.room ? "ม." + esc(C.state.room) : "ทุกห้องที่สอน"}</h2><span class="aa-actions no-print">${extra || ""}</span></div>`;
    if (got.error) return `<section class="td-card">${head()}<div class="callout aa-err" role="alert">โหลดผลเช็คชื่อไม่สำเร็จ: ${esc(got.error)}</div><button type="button" class="btn btn-outline" data-at="retry">ลองใหม่</button></section>`;
    if (!got.ready) return `<section class="td-card">${head()}<p>⏳ กำลังโหลดผลเช็คชื่อ ${rooms.length} ห้อง...</p></section>`;
    const terms = [...new Set([].concat(...rooms.map((r) => A.dates(r).map(termOf))))].sort((a, b) => (termKey(a) < termKey(b) ? 1 : -1));
    if (!terms.length) return `<section class="td-card">${head()}<p>ยังไม่มีผลเช็คชื่อ${C.state.room ? "ของห้องนี้" : ""}</p></section>`;
    if (terms.indexOf(term) < 0) term = terms[0];
    const list = rooms.map(roomData);
    return `<section class="td-card ar-report" data-ar-report>${head(`<label>ภาคเรียนที่ <select data-ar-term>${terms.map((t) => `<option ${t === term ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <button type="button" class="btn btn-outline btn-sm" data-ar="print">🖨️ พิมพ์ / PDF</button>
        <button type="button" class="btn btn-outline btn-sm" data-ar="xlsx">⬇️ Excel</button>`)}
      <p class="ar-sub">รายวิชาวิทยาการคำนวณ ชั้นมัธยมศึกษาปีที่ 4 · ภาคเรียนที่ ${term} · ข้อมูล ${span(list)}</p>
      <p class="td-mut">ร้อยละ = (มา + สาย + กิจกรรม) ÷ จำนวนวันที่มีผลเช็คชื่อของนักเรียนคนนั้น</p>
      ${C.state.room ? viewRoom(list[0]) : viewAll(list)}
      <div class="ar-sign"><p>ลงชื่อ ........................................................ ครูผู้สอน</p><p>(${esc((C.state.R.teacher || {}).name || "........................................................")})</p><p>พิมพ์วันที่ ${thDate(today(), { day: "numeric", month: "long", year: "numeric" })}</p></div></section>`;
  }

  /* ---------- Excel ---------- */
  function excel() {
    const list = roomsNow().map(roomData), cols = colsOf(list), names = cols.map((c) => c[0]);
    const pct = "เข้าเรียน (%)", w = names.map(() => 9);
    const sheets = [{ name: "สรุปรายห้อง", header: true, textCols: [0, 1], cols: [12, 10, 10, 14].concat(w, [14, 16]),
      rows: [["ภาคเรียนที่", "ห้อง", "นักเรียน", "เช็คแล้ว (วัน)"].concat(names, [pct, `ต่ำกว่า ${MIN_RATE}% (คน)`])]
        .concat(list.map((x) => [term, x.rm, x.rows.length, x.dates.length].concat(names.map((s) => x.n[s] || 0), [x.rate, x.low.length]))) }];
    list.filter((x) => x.dates.length).forEach((x) => sheets.push({ name: "ม." + x.rm.replace("/", "-"), header: true, textCols: [0, 1], cols: [8, 13, 30].concat(w, [14], x.dates.map(() => 11)),
      rows: [["เลขที่", "รหัสนักเรียน", "ชื่อ-สกุล"].concat(names, [pct], x.dates.map(shortDate))]
        .concat(x.rows.map((r) => [r.s.no, r.s.id, r.s.name].concat(names.map((s) => r.n[s] || 0), [r.rate], x.dates.map((d) => (x.rec[d][r.s.id] || {}).s || "")))) }));
    const away = [["ห้อง", "เลขที่", "รหัสนักเรียน", "ชื่อ-สกุล", "วันที่", "สถานะ", "หมายเหตุ"]];
    list.forEach((x) => x.rows.forEach((r) => r.away.forEach((v) => away.push([x.rm, r.s.no, r.s.id, r.s.name, shortDate(v.d), v.s, v.note]))));
    sheets.push({ name: "ขาด ลา สาย กิจกรรม", header: true, textCols: [0, 1, 2, 4, 6], cols: [9, 8, 13, 30, 13, 11, 40], rows: away });
    window.XlsxLite.download(window.XlsxLite.write(sheets), `CT-M4_attendance_${term.replace("/", "-")}_${C.state.room ? "M" + C.state.room.replace("/", "-") : list.length + "rooms"}.xlsx`);
  }

  /* ---------- พิมพ์: คัดลอกรายงานไปไว้นอกหน้าเว็บ เพื่อไม่ให้เมนูและธีมมืดติดไปด้วย ---------- */
  function printOn() {
    const el = C.root.querySelector("[data-ar-report]");
    if (!el || document.getElementById("ar-print")) return;
    const box = document.createElement("div");
    box.id = "ar-print";
    box.appendChild(el.cloneNode(true));
    const page = document.createElement("style");
    page.textContent = "@media print { @page { size: A4 landscape; margin: 10mm; } }";
    box.appendChild(page);
    const h = document.documentElement;
    themeWas = h.getAttribute("data-theme") || "";
    h.setAttribute("data-theme", "light");
    document.body.appendChild(box);
    document.body.classList.add("ar-printing");
  }
  function printOff() {
    const box = document.getElementById("ar-print");
    if (!box) return;
    if (themeWas) document.documentElement.setAttribute("data-theme", themeWas);
    else document.documentElement.removeAttribute("data-theme");
    box.remove();
    document.body.classList.remove("ar-printing");
  }

  function init(ctx) {
    C = ctx;
    C.root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ar]");
      if (!b) return;
      if (b.dataset.ar === "print") window.print();
      if (b.dataset.ar === "xlsx") excel();
    });
    C.root.addEventListener("change", (e) => { if (e.target.matches("[data-ar-term]")) { term = e.target.value; C.render(); } });
    window.addEventListener("beforeprint", printOn);
    window.addEventListener("afterprint", printOff);
  }
  window.TDAttendanceReport = { init, view };
})();
