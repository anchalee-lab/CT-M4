/* ==========================================================================
   แท็บ "ลำดับการเรียน" ในการจัดการสำหรับครู — ครูสั่ง 2026-12-28
   - หน่วยที่ 1 และ 3 ทำทีละกิจกรรม · หน่วยที่ 2 ครูเลือกรายห้องว่าให้ข้ามได้หรือไม่
   - อนุญาตเป็นกรณีได้ทั้งรายคนและรายห้อง
   - 2026-12-30 ครูสั่ง: ทุกกิจกรรมครูปลดล็อกได้ ไม่ต้องทำตามลำดับ → สวิตช์รายห้อง (สิทธิ์ *) และตารางกิจกรรม × ห้อง
   กติกาอยู่ใน learning-path.js (CTPath.compute) ใช้ร่วมกับหน้านักเรียน
   ฝั่งชีต: Code.gs POST pathGrant → แท็บ Lesson_Grants / teacherReport.pathGrants
   ใช้: window.TDPath.init({ root, state, visible, render }) แล้วเรียก .view()
   ========================================================================== */
(function () {
  "use strict";
  const P = window.CTPath, SKIP2 = P.SKIP2, ALL = P.ALL;
  const UNIT_NAMES = { unit1: "หน่วยที่ 1", unit2: "หน่วยที่ 2", unit3: "หน่วยที่ 3" };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let C = null;
  const S = { modal: null, busy: false, msg: "", bad: false, openUnits: {} }; // modal = { scope: "room"|"student", id }
  const label = (k) => (k === ALL ? "ทุกกิจกรรม" : k === SKIP2 ? "หน่วยที่ 2 ข้ามได้" : (P.byKey(k) || { title: k }).title);
  const grants = (scope, id) => ((C.state.R.pathGrants[scope === "room" ? "rooms" : "students"] || {})[id]) || {};

  function progress(s) {
    const done = new Set(), tried = new Set();
    P.SEQ.forEach((n) => {
      const it = (s.items || {})[n.key], log = n.type === "quiz" ? n.unit : n.key;
      if (n.type === "pre" ? s.prepost && s.prepost[n.unit] && s.prepost[n.unit].pre : n.type === "act" ? s.acts[n.key]
        : (it && it.p) || (s.passed && s.passed[log])) done.add(n.key);
      else if (it || (s.tries && s.tries[log])) tried.add(n.key);
    });
    const open = new Set(Object.keys(grants("room", s.roomKey)).concat(Object.keys(grants("student", s.id))));
    return { done, tried, open };
  }

  const ERR = {
    teacher_only: "การลงชื่อเข้าใช้หมดอายุ กรุณาลงชื่อเข้าใช้อีกครั้ง", network: "เชื่อมต่อไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่",
    not_your_room: "มีห้องที่ครูไม่ได้สอน", not_in_roster: "ไม่พบนักเรียนในรายชื่อปัจจุบัน กรุณากดโหลดใหม่"
  };
  function redraw() {
    const box = C.root.querySelector(".td-modal"), top = box ? box.scrollTop : 0;
    const y = window.scrollY, xs = [...C.root.querySelectorAll(".tp-unit .td-scroll")].map((el) => el.scrollLeft);
    const f = document.activeElement && document.activeElement.dataset ? document.activeElement.getAttribute("aria-label") : "";
    C.render();
    const now = C.root.querySelector(".td-modal");
    if (now) now.scrollTop = top;
    C.root.querySelectorAll(".tp-unit .td-scroll").forEach((el, i) => { el.scrollLeft = xs[i] || 0; });
    if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });
    if (f) S.focus = f;
    const back = !S.busy && S.focus && [...C.root.querySelectorAll(".tp-cell")].find((el) => el.getAttribute("aria-label") === S.focus);
    if (back) { back.focus({ preventScroll: true }); S.focus = ""; }
  }
  async function set(scope, targets, key, open) {
    if (S.busy) return;
    S.busy = true; S.msg = "⏳ กำลังบันทึก..."; S.bad = false; redraw();
    let d = { ok: false, error: "teacher_only" };
    const idToken = await window.SheetsSync.getFreshIdToken();
    if (idToken) {
      try {
        const r = await fetch(window.SheetsSync.getWebAppUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "pathGrant", idToken, scope, targets, key, label: label(key), open }) });
        d = await r.json();
      } catch (_) { d = { ok: false, error: "network" }; }
    }
    S.busy = false; S.bad = !d.ok;
    if (d.ok) {
      C.state.R.pathGrants = d.grants;
      const who = scope === "room" ? targets.map((r) => "ม." + r).join(", ") : (C.state.students.find((s) => s.id === targets[0]) || {}).name;
      S.msg = `✅ ${open ? "อนุญาต" : "ยกเลิก"} ${label(key)} · ${who}`;
    } else S.msg = "⚠️ ยังไม่ได้บันทึก: " + (ERR[d.error] || d.error || "สคริปต์ของชีตหลักไม่ตอบ");
    redraw();
  }
  const dis = () => (S.busy ? "disabled" : "");
  const btn = (scope, id, key, on, text, cls) => `<button type="button" class="btn ${cls || (on ? "btn-primary" : "btn-outline")} btn-sm" data-tp-set="${esc([scope, id, key, on ? 1 : 0].join("|"))}" ${dis()}>${text}</button>`;
  const chips = (scope, id) => Object.keys(grants(scope, id)).filter((k) => k !== SKIP2 || scope === "student").map((k) =>
    `<span class="tp-chip">${esc(label(k))} <button type="button" data-tp-set="${esc([scope, id, k, 0].join("|"))}" aria-label="ยกเลิกการอนุญาต ${esc(label(k))}" title="ยกเลิก" ${dis()}>✕</button></span>`).join("");
  const status = () => `<p role="status" class="${S.bad ? "aa-bad" : "td-mut"}">${esc(S.msg)}</p>`;

  /* ---------- ปลดล็อกทุกกิจกรรม รายห้อง ---------- */
  const roomsShown = () => (C.state.room ? [C.state.room] : C.state.rooms);
  const seg = (r, key, on, text) => {
    const now = Boolean(grants("room", r)[key]);
    return `<button type="button" class="${now === on ? "on" : ""}" aria-pressed="${now === on}" data-tp-set="${esc(["room", r, key, on ? 1 : 0].join("|"))}" ${S.busy || now === on ? "disabled" : ""}>${text}</button>`;
  };
  function allCard() {
    const rooms = roomsShown();
    const all = (on, text) => btn("room", rooms.join(","), ALL, on, text, "btn-outline");
    return `<section class="td-card" id="tp-all"><div class="td-toolbar"><h2>🔓 ปลดล็อกทุกกิจกรรม</h2>
        ${rooms.length > 1 ? `<span class="aa-actions">${all(true, "ปลดล็อกทุกห้อง")}${all(false, "ตามลำดับทุกห้อง")}</span>` : ""}</div>
      <p class="td-mut">ปลดล็อก = นักเรียนทั้งห้องเลือกทำกิจกรรมใดก่อนก็ได้ทั้ง 3 หน่วย เปลี่ยนกลับเป็นตามลำดับได้ทุกเมื่อ งานที่ทำไว้แล้วไม่หาย</p>
      <div class="tp-rooms">${rooms.map((r) => `<div class="tp-room" role="group" aria-label="ม.${esc(r)}"><b>ม.${esc(r)}</b><span class="tp-seg">${seg(r, ALL, false, "🔒 ตามลำดับ")}${seg(r, ALL, true, "🔓 ปลดล็อก")}</span></div>`).join("")}</div></section>`;
  }

  /* ---------- ปลดล็อกทีละกิจกรรม: กิจกรรม × ห้อง ---------- */
  function matrixCard() {
    const rooms = roomsShown();
    const cell = (n, r) => {
      const g = grants("room", r), viaAll = Boolean(g[ALL]);
      // หน่วยที่ 2 ข้ามได้ ยังล็อกครั้งที่ 2 ไว้จนกว่าจะส่งครั้งที่ 1
      const via = viaAll || (Boolean(g[SKIP2]) && n.unit === "unit2" && !/#2$/.test(n.key));
      const on = Boolean(g[n.key]);
      if (via) return `<td><span role="img" aria-label="ปลดล็อกแล้วจากการตั้งค่าของห้อง" title="${viaAll ? "ปลดล็อกทุกกิจกรรมแล้ว" : "หน่วยที่ 2 ข้ามได้"}">🔓</span></td>`;
      return `<td><button type="button" class="tp-cell ${on ? "on" : ""}" aria-pressed="${on}" aria-label="ปลดล็อก ${esc(n.title)} ม.${esc(r)}" data-tp-set="${esc(["room", r, n.key, on ? 0 : 1].join("|"))}" ${dis()}>${on ? "🔓 เปิด" : "🔒 ล็อก"}</button></td>`;
    };
    const unit = (u) => {
      const list = P.SEQ.filter((n) => n.unit === u && n.i > 0);
      const count = list.reduce((t, n) => t + rooms.filter((r) => grants("room", r)[n.key]).length, 0);
      return `<details class="tp-unit" data-tp-unit="${u}" ${S.openUnits[u] ? "open" : ""}><summary><b>${UNIT_NAMES[u]}</b> <span class="td-mut">${list.length} กิจกรรม${count ? ` · ปลดล็อกอยู่ ${count} รายการ` : ""}</span></summary>
        <div class="td-scroll" tabindex="0" role="region" aria-label="ปลดล็อกทีละกิจกรรม ${UNIT_NAMES[u]}"><table class="td-table tp-matrix"><thead><tr><th>กิจกรรม</th>${rooms.map((r) => `<th>ม.${esc(r)}</th>`).join("")}</tr></thead>
        <tbody>${list.map((n) => `<tr><th scope="row">${esc(n.title)}</th>${rooms.map((r) => cell(n, r)).join("")}</tr>`).join("")}</tbody></table></div></details>`;
    };
    return `<section class="td-card" id="tp-matrix"><h2>🗂️ ปลดล็อกทีละกิจกรรม</h2>
      <p class="td-mut">กดที่ช่องเพื่อสลับ · 🔒 ล็อก = เปิดเองเมื่อทำกิจกรรมก่อนหน้าเสร็จ · 🔓 เปิด = ทำได้ทันที</p>
      ${["unit1", "unit2", "unit3"].map(unit).join("")}</section>`;
  }

  /* ---------- หน่วยที่ 2: ข้ามได้หรือไม่ รายห้อง ---------- */
  function unit2Card() {
    const rooms = roomsShown();
    const all = (on, text) => btn("room", rooms.join(","), SKIP2, on, text, "btn-outline");
    return `<section class="td-card"><div class="td-toolbar"><h2>🤖 หน่วยที่ 2: ให้ข้ามกิจกรรมได้หรือไม่</h2>
        ${rooms.length > 1 ? `<span class="aa-actions">${all(true, "ข้ามได้ทุกห้อง")}${all(false, "ตามลำดับทุกห้อง")}</span>` : ""}</div>
      <p class="td-mut">ข้ามได้ = เปิดทุกกิจกรรมของหน่วยที่ 2 แต่ยังต้องส่งงานครั้งที่ 1 ก่อนทำครั้งที่ 2 ของเรื่องเดียวกัน</p>
      <div class="tp-rooms">${rooms.map((r) => {
        return `<div class="tp-room" role="group" aria-label="ม.${esc(r)}"><b>ม.${esc(r)}</b>${grants("room", r)[ALL] ? '<span class="td-chip td-chip-ok">🔓 ปลดล็อกทุกกิจกรรมแล้ว</span>' : `<span class="tp-seg">${seg(r, SKIP2, false, "🔒 ตามลำดับ")}${seg(r, SKIP2, true, "🔓 ข้ามได้")}</span>`}</div>`;
      }).join("")}</div></section>`;
  }

  /* ---------- อนุญาตเป็นกรณี ---------- */
  function studentsCard() {
    const room = C.state.room;
    const pick = `<div class="aa-rooms">${C.state.rooms.map((r) => `<button type="button" class="aa-room ${room === r ? "on" : ""}" data-tp-room="${esc(r)}" aria-pressed="${room === r}">ม.${esc(r)}</button>`).join("")}</div>`;
    const head = `<h2>👤 อนุญาตเป็นรายคน</h2><p class="td-mut">ตามปกติกิจกรรมถัดไปเปิดเองเมื่อทำกิจกรรมก่อนหน้าเสร็จ ใช้ส่วนนี้เมื่อต้องการให้นักเรียนบางคนทำก่อนลำดับ</p>${pick}`;
    if (!room) return `<section class="td-card">${head}<p>เลือกห้องเพื่อดูว่านักเรียนแต่ละคนทำถึงไหน</p></section>`;
    const roomChips = chips("room", room);
    const rows = C.visible().map((s) => {
      const p = progress(s), next = P.nextOf(p), n = next && s.tries ? s.tries[next.type === "quiz" ? next.unit : next.key] : 0;
      return `<tr><td>${esc(s.no)}</td><td>${esc(s.name)}</td>
        <td>${next ? esc(next.title) + (n && p.tried.has(next.key) ? `<br><span class="td-chip td-chip-warn">ทำแล้ว ${n} ครั้ง ยังไม่ผ่าน</span>` : "") : "ครบทุกกิจกรรมแล้ว"}</td>
        <td>${p.done.size}/${P.SEQ.length}</td><td>${chips("student", s.id) || "–"}</td>
        <td><button type="button" class="btn btn-outline btn-sm" data-tp-open="student|${esc(s.id)}" aria-label="อนุญาต ${esc(s.name)}">อนุญาต</button></td></tr>`;
    }).join("");
    return `<section class="td-card">${head}
      <div class="tp-roomrow"><b>ทั้งห้อง ม.${esc(room)}</b> ${roomChips || '<span class="td-mut">ยังไม่มีการอนุญาตทั้งห้อง</span>'}
        <button type="button" class="btn btn-outline btn-sm" data-tp-open="room|${esc(room)}">อนุญาตทั้งห้อง</button></div>
      <div class="td-scroll" tabindex="0" role="region" aria-label="ลำดับการเรียนรายคน"><table class="td-table tp-table"><thead><tr><th>เลขที่</th><th>ชื่อ-สกุล</th><th>กิจกรรมที่ต้องทำต่อ</th><th>เสร็จแล้ว</th><th>อนุญาตเฉพาะคนนี้</th><th></th></tr></thead>
      <tbody>${rows || '<tr><td colspan="6">ไม่พบนักเรียน</td></tr>'}</tbody></table></div></section>`;
  }

  function modalHtml() {
    if (!S.modal) return "";
    const { scope, id } = S.modal, isRoom = scope === "room";
    const s = isRoom ? null : C.state.students.find((x) => x.id === id);
    if (!isRoom && !s) return "";
    const list = isRoom ? C.state.students.filter((x) => x.roomKey === id).map(progress) : [];
    const st = s && P.compute(progress(s)), mine = grants(scope, id), viaRoom = s ? grants("room", s.roomKey) : {};
    const special = (k, name, note) => `<li><div><b>${name}</b><small>${note}</small></div>${viaRoom[k] ? '<span class="td-chip td-chip-ok">อนุญาตทั้งห้องแล้ว</span>' : ""}
      ${mine[k] ? btn(scope, id, k, false, "ยกเลิก") : btn(scope, id, k, true, "อนุญาต")}</li>`;
    const row = (n) => {
      const x = st && st[n.key];
      const note = isRoom ? `เสร็จแล้ว ${list.filter((p) => p.done.has(n.key)).length}/${list.length} คน` : x.done ? "✓ เสร็จแล้ว" : mine[n.key] ? "🔓 ครูอนุญาต" : viaRoom[n.key] ? "🔓 อนุญาตทั้งห้องแล้ว" : x.open ? "เปิดอยู่" : "🔒 รอ " + esc(x.need.title);
      return `<li><div>${esc(n.title)}<small>${note}</small></div>${mine[n.key] ? btn(scope, id, n.key, false, "ยกเลิก") : isRoom || !x.open ? btn(scope, id, n.key, true, "อนุญาต") : ""}</li>`;
    };
    return `<div class="td-modal-back" data-tp-close="1"></div>
      <div class="td-modal tp-modal" role="dialog" aria-modal="true" aria-label="อนุญาตเป็นกรณี">
        <button type="button" class="td-x" data-tp-close="1" aria-label="ปิด">✕</button>
        <h3>${isRoom ? "อนุญาตทั้งห้อง ม." + esc(id) : "อนุญาต " + esc(s.name)}</h3>
        <p class="td-mut">${isRoom ? "มีผลกับนักเรียนทุกคนในห้อง" : `ม.${esc(s.room)} เลขที่ ${esc(s.no)}`} · นักเรียนเห็นผลเมื่อเปิดหน้าหรือกด “ตรวจสอบอีกครั้ง”</p>
        ${status()}
        <ul class="tp-list">${special(ALL, "เปิดทุกกิจกรรม", "ไม่ต้องทำตามลำดับทั้ง 3 หน่วย")}${isRoom ? "" : special(SKIP2, "หน่วยที่ 2 ข้ามได้", "เฉพาะนักเรียนคนนี้")}</ul>
        ${Object.keys(UNIT_NAMES).map((u) => `<h4>${UNIT_NAMES[u]}</h4><ul class="tp-list">${P.SEQ.filter((n) => n.unit === u).map(row).join("")}</ul>`).join("")}
      </div>`;
  }

  function view() {
    if (!C.state.R.pathGrants) return `<section class="td-card"><div class="callout"><b>ยังไม่เริ่มใช้ระบบลำดับการเรียน</b> นักเรียนยังเปิดได้ทุกกิจกรรมตามเดิม ระบบจะเริ่มทำงานเมื่อวาง <code>Code.gs</code> ชุดใหม่ในสคริปต์ของชีตหลัก (data-CT-M4) แล้ว Deploy → Manage deployments → New version</div></section>`;
    return `${S.msg && !S.modal ? status() : ""}${allCard()}${matrixCard()}${unit2Card()}${studentsCard()}${modalHtml()}`;
  }

  function init(ctx) {
    C = ctx;
    C.root.addEventListener("click", (e) => {
      const q = (a) => e.target.closest(`[${a}]`);
      let x;
      if ((x = q("data-tp-set"))) {
        const [scope, id, key, on] = x.dataset.tpSet.split("|");
        set(scope, scope === "room" ? id.split(",") : [id], key, on === "1");
      } else if ((x = q("data-tp-open"))) {
        const [scope, id] = x.dataset.tpOpen.split("|");
        S.modal = { scope, id }; S.msg = ""; C.render();
      } else if (q("data-tp-close")) { S.modal = null; C.render(); }
      else if ((x = q("data-tp-room"))) {
        C.state.room = x.dataset.tpRoom;
        try { sessionStorage.setItem("td_room", C.state.room); } catch (_) {}
        S.msg = ""; C.render();
      }
    });
    C.root.addEventListener("toggle", (e) => { const u = e.target.dataset && e.target.dataset.tpUnit; if (u) S.openUnits[u] = e.target.open; }, true);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.modal) { S.modal = null; C.render(); } });
  }
  window.TDPath = { init, view };
})();
