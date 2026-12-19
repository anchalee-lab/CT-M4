/* ==========================================================================
   นักเรียนประเมินตนเองและประเมินเพื่อน (student-assessment.html) — ครูสั่ง 2026-12-19 (ร่าง)
   แสดงเฉพาะชิ้นงานที่ครูเปิดให้ประเมินตนเอง/เพื่อน ในแผนการประเมินของครู (teacher-assessment.js)
   บันทึกลงชีตคำตอบกิจกรรม (Activities.gs: assess_my / assess_student) ยืนยันตัวตนด้วยรหัส+อีเมล
   ========================================================================== */
(function () {
  "use strict";
  const root = document.getElementById("sa-app");
  if (!root || !window.CTAssess) return;
  const A = window.CTAssess;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // คำอธิบายระดับแบบที่นักเรียนเข้าใจง่าย
  const CHAR_KID = [[3, "ดีเยี่ยม", "ทำได้สม่ำเสมอ เป็นแบบอย่างได้"], [2, "ดี", "ทำได้เป็นส่วนใหญ่"], [1, "ผ่าน", "ทำได้บ้าง ต้องมีคนเตือน"], [0, "ยังไม่ผ่าน", "ยังไม่ได้ทำ"]];
  const COMP_KID = [[4, "10 เหนือความคาดหวัง", "ทำได้ดีมากและช่วยคนอื่นได้"], [3, "9 สามารถ", "ทำได้ด้วยตนเอง"], [2, "8 กำลังพัฒนา", "ทำได้เมื่อมีคนแนะนำ"], [1, "7 เริ่มต้น", "เพิ่งเริ่มทำได้"]];
  const IND = {};
  A.CHAR.forEach((g) => g.ind.forEach(([id, t]) => { IND[id] = { kind: "char", g, text: t }; }));
  A.COMP.forEach((g) => g.ind.forEach(([id, t]) => { IND[id] = { kind: "comp", g, text: t }; }));

  const S = window.StudentStore && window.StudentStore.getActiveStudent();
  const me = S && S.email ? { id: String(S.id), email: String(S.email), room: String(S.room || "").replace(/[^0-9/]/g, ""), no: String(S.no || ""), name: S.name } : null;
  const state = { open: null, msg: {}, loading: true, error: "", busy: "" };
  let plans = [], mine = { self: {}, peer: {} };
  const apiUrl = () => (window.ActivitySync && window.ActivitySync.url()) || "";
  const ERR = { not_student: "ยืนยันตัวตนไม่ผ่าน ลองออกจากระบบแล้วเข้าใหม่", plan_not_found: "ครูลบชิ้นงานนี้แล้ว", self_closed: "ครูปิดการประเมินตนเองแล้ว",
    peer_closed: "ครูปิดการประเมินเพื่อนแล้ว", incomplete: "ยังเลือกไม่ครบทุกข้อ", peer_not_found: "ไม่พบเลขที่นี้ในห้องของเรา",
    peer_is_self: "ใส่เลขที่ของเพื่อน (ไม่ใช่ของตนเอง)", not_same_group: "เพื่อนคนนี้ไม่ได้อยู่กลุ่มโครงงานเดียวกับเรา", network: "เชื่อมต่อไม่ได้ ลองอีกครั้ง",
    unknown_action: "ระบบยังไม่เปิดใช้ (ครูต้องอัปเดตสคริปต์)" };
  async function load() {
    state.loading = true; render();
    let R = null;
    try { R = await (await fetch(apiUrl() + "?" + new URLSearchParams({ action: "assess_my", studentId: me.id, email: me.email }))).json(); } catch (_) {}
    state.loading = false;
    if (!R || !R.ok || !Array.isArray(R.plans)) { state.error = ERR[R && R.error] || "โหลดข้อมูลไม่สำเร็จ"; render(); return; }
    state.error = "";
    plans = R.plans; mine = R.mine || { self: {}, peer: {} };
    if (R.me && R.me.room) { me.room = String(R.me.room); me.no = String(R.me.no || me.no); }
    render();
  }

  function levels(kind, name, cur) {
    const L = kind === "char" ? CHAR_KID : COMP_KID;
    return `<div class="sa-lv">${L.map(([v, t, d]) => `<label class="sa-opt ${String(cur) === String(v) ? "on" : ""}"><input type="radio" name="${esc(name)}" value="${v}" ${String(cur) === String(v) ? "checked" : ""}><b>${t}</b><small>${d}</small></label>`).join("")}</div>`;
  }
  function form(p, who, cur) {
    const codes = p.char.concat(p.comp).filter((c) => IND[c]);
    return codes.map((c) => {
      const i = IND[c];
      const title = i.kind === "char" ? `${i.g.name} (${c}) ${i.text}` : i.g.ind.length > 1 ? `${i.g.name}: ${i.text}` : i.g.name;
      return `<div class="sa-q"><div class="sa-qt"><span class="as-chip as-${i.kind}">${i.kind === "char" ? "คุณลักษณะ" : "สมรรถนะ"}</span> ${esc(title)}</div>${levels(i.kind, `${who}|${p.id}|${c}`, cur && cur[c])}</div>`;
    }).join("");
  }
  function card(p) {
    const u = A.UNITS.find((x) => x.id === p.unit) || A.UNITS[0];
    const mySelf = mine.self[p.id];
    const myPeer = (mine.peer[p.id] || []).map((x) => ({ target: me.room + "|" + x.no, vals: x.values }));
    const peerLabel = (A.PEER.find((x) => x[0] === p.peer) || [])[1] || "";
    const done = (p.self ? (mySelf ? 1 : 0) : 0) + (p.peer ? (myPeer.length ? 1 : 0) : 0);
    const need = (p.self ? 1 : 0) + (p.peer ? 1 : 0);
    const open = state.open === p.id;
    return `<section class="td-card sa-card" style="--c:${u.color}">
      <div class="td-toolbar"><h2>${esc(p.work)} <small class="td-mut">· ${esc(u.name)}</small></h2>
        <span class="td-chip ${done >= need ? "td-chip-ok" : "td-chip-warn"}">${done >= need ? "ประเมินครบแล้ว" : `ยังไม่ประเมิน ${need - done} ส่วน`}</span>
        <button type="button" class="btn ${open ? "btn-outline" : "btn-primary"} btn-sm" data-open="${p.id}" aria-expanded="${open}">${open ? "ปิด" : done ? "ดู/แก้ไข" : "เริ่มประเมิน"}</button></div>
      ${p.note ? `<p class="td-mut">${esc(p.note)}</p>` : ""}
      ${open ? `
        ${p.self ? `<form class="sa-form" data-form="self" data-plan="${p.id}"><h3>🙋 ประเมินตนเอง</h3>${form(p, "self", mySelf)}
          <div class="aa-actions"><button type="submit" class="btn btn-primary" ${state.busy ? "disabled" : ""}>${state.busy === p.id + "self" ? "⏳ กำลังบันทึก..." : "💾 บันทึกการประเมินตนเอง"}</button>${state.msg[p.id + "self"] ? `<span class="aa-ok-t">${state.msg[p.id + "self"]}</span>` : ""}</div></form>` : ""}
        ${p.peer ? `<form class="sa-form" data-form="peer" data-plan="${p.id}"><h3>👥 ประเมินเพื่อน <small class="td-mut">(${esc(peerLabel)})</small></h3>
          <label class="sa-peer">เลขที่ของเพื่อนที่ประเมิน (ห้อง ม.${esc(me.room)}) <input name="peerNo" inputmode="numeric" maxlength="3" required value="${esc(myPeer[0] ? myPeer[0].target.split("|")[1] : "")}" placeholder="เช่น 12"></label>
          ${p.peer === "group" ? `<p class="td-mut">ประเมินเพื่อนในกลุ่มโครงงานได้ทุกคน ทีละคน${myPeer.length ? ` · ประเมินแล้ว: เลขที่ ${myPeer.map((x) => esc(x.target.split("|")[1])).join(", ")}` : ""}</p>` : ""}
          ${form(p, "peer", myPeer[0] && myPeer[0].vals)}
          <div class="aa-actions"><button type="submit" class="btn btn-primary" ${state.busy ? "disabled" : ""}>${state.busy === p.id + "peer" ? "⏳ กำลังบันทึก..." : "💾 บันทึกการประเมินเพื่อน"}</button>${state.msg[p.id + "peer"] ? `<span class="aa-ok-t">${state.msg[p.id + "peer"]}</span>` : ""}</div></form>` : ""}` : ""}
    </section>`;
  }
  function render() {
    if (!me) { root.innerHTML = `<section class="td-card"><div class="callout">หน้านี้สำหรับนักเรียน กรุณา <a href="login.html?next=student-assessment.html">เข้าสู่ระบบ</a></div></section>`; return; }
    if (state.loading) { root.innerHTML = `<section class="td-card"><p>⏳ กำลังโหลด...</p></section>`; return; }
    if (state.error) { root.innerHTML = `<section class="td-card"><div class="callout">${esc(state.error)}</div><button type="button" class="btn btn-outline" data-retry>ลองใหม่</button></section>`; return; }
    root.innerHTML = `<p>สวัสดี <b>${esc(me.name)}</b> ม.${esc(me.room)} เลขที่ ${esc(me.no)} · ประเมินตามความจริง ผลนี้ใช้ประกอบการประเมินของครู</p>
      ${plans.length ? A.UNITS.map((u) => plans.filter((p) => p.unit === u.id).map(card).join("")).join("") : `<section class="td-card"><p class="td-mut">ตอนนี้ครูยังไม่ได้เปิดให้ประเมินตนเองหรือประเมินเพื่อน</p></section>`}`;
  }
  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-retry]")) { load(); return; }
    const b = e.target.closest("[data-open]");
    if (b) { state.open = state.open === b.dataset.open ? null : b.dataset.open; render(); }
  });
  root.addEventListener("change", (e) => {
    if (e.target.type === "radio") e.target.closest(".sa-lv").querySelectorAll(".sa-opt").forEach((l) => l.classList.toggle("on", l.contains(e.target)));
  });
  root.addEventListener("submit", (e) => {
    const f = e.target.closest(".sa-form");
    if (!f) return;
    e.preventDefault();
    if (state.busy) return;
    const p = plans.find((x) => x.id === f.dataset.plan);
    const who = f.dataset.form;
    const vals = {};
    const codes = p.char.concat(p.comp).filter((c) => IND[c]);
    codes.forEach((c) => { const r = f.querySelector(`input[name="${who}|${p.id}|${c}"]:checked`); if (r) vals[c] = Number(r.value); });
    if (Object.keys(vals).length < codes.length) { state.msg[p.id + who] = `⚠️ ยังเลือกไม่ครบ (${Object.keys(vals).length}/${codes.length} ข้อ)`; render(); return; }
    let peerNo = "";
    if (who === "peer") {
      peerNo = String(new FormData(f).get("peerNo") || "").replace(/\D/g, "");
      if (!peerNo || peerNo === me.no) { state.msg[p.id + who] = "⚠️ ใส่เลขที่ของเพื่อน (ไม่ใช่เลขที่ของตนเอง)"; render(); return; }
    }
    state.busy = p.id + who; render();
    (async () => {
      let R = null;
      try {
        const r = await fetch(apiUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "assess_student", student: { id: me.id, email: me.email }, plan: p.id, kind: who, values: vals, peerNo }) });
        R = await r.json();
      } catch (_) { R = { ok: false, error: "network" }; }
      state.busy = "";
      if (R && R.ok) {
        if (who === "self") mine.self[p.id] = vals;
        else {
          const list = p.peer === "group" ? (mine.peer[p.id] || []).filter((x) => x.no !== peerNo) : [];
          list.unshift({ no: peerNo, values: vals }); mine.peer[p.id] = list;
        }
        state.msg[p.id + who] = "✅ บันทึกแล้ว แก้ไขได้จนกว่าครูจะปิดการประเมิน";
      } else state.msg[p.id + who] = "⚠️ " + (ERR[R && R.error] || "บันทึกไม่สำเร็จ");
      render();
    })();
  });
  if (me) load(); else { state.loading = false; render(); }
})();
