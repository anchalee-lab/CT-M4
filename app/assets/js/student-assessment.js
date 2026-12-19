/* ==========================================================================
   นักเรียนประเมินตนเองและประเมินเพื่อน (student-assessment.html) — ครูสั่ง 2026-12-19 (ร่าง)
   แสดงเฉพาะชิ้นงานที่ครูเปิดให้ประเมินตนเอง/เพื่อน ในแผนการประเมินของครู (teacher-assessment.js)
   ร่าง: เก็บในเครื่อง (localStorage เดียวกับหน้าครู) — เมื่อครูอนุมัติจะส่งเข้าชีต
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

  let db = A.loadDB();
  db.self = db.self || {}; db.peer = db.peer || {};
  const save = () => { try { localStorage.setItem(A.KEY, JSON.stringify(db)); } catch (_) {} };
  const S = window.StudentStore && window.StudentStore.getActiveStudent();
  const me = S && S.email ? { id: String(S.id), room: String(S.room || "").replace(/[^0-9/]/g, ""), no: String(S.no || ""), name: S.name } : null;
  const state = { open: null, msg: {} };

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
    const mySelf = (db.self[p.id] || {})[me.id];
    const peerMap = db.peer[p.id] || {};
    const myPeer = Object.entries(peerMap).filter(([, raters]) => raters[me.id]).map(([k, raters]) => ({ target: k, vals: raters[me.id] }));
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
          <div class="aa-actions"><button type="submit" class="btn btn-primary">💾 บันทึกการประเมินตนเอง</button>${state.msg[p.id + "self"] ? `<span class="aa-ok-t">${state.msg[p.id + "self"]}</span>` : ""}</div></form>` : ""}
        ${p.peer ? `<form class="sa-form" data-form="peer" data-plan="${p.id}"><h3>👥 ประเมินเพื่อน <small class="td-mut">(${esc(peerLabel)})</small></h3>
          <label class="sa-peer">เลขที่ของเพื่อนที่ประเมิน (ห้อง ม.${esc(me.room)}) <input name="peerNo" inputmode="numeric" maxlength="3" required value="${esc(myPeer[0] ? myPeer[0].target.split("|")[1] : "")}" placeholder="เช่น 12"></label>
          ${p.peer === "group" ? `<p class="td-mut">ร่าง: เมื่อใช้จริง ระบบจะแสดงรายชื่อเพื่อนในกลุ่มโครงงานให้เลือก</p>` : ""}
          ${form(p, "peer", myPeer[0] && myPeer[0].vals)}
          <div class="aa-actions"><button type="submit" class="btn btn-primary">💾 บันทึกการประเมินเพื่อน</button>${state.msg[p.id + "peer"] ? `<span class="aa-ok-t">${state.msg[p.id + "peer"]}</span>` : ""}</div></form>` : ""}` : ""}
    </section>`;
  }
  function render() {
    if (!me) { root.innerHTML = `<section class="td-card"><div class="callout">หน้านี้สำหรับนักเรียน กรุณา <a href="login.html?next=student-assessment.html">เข้าสู่ระบบ</a></div></section>`; return; }
    const plans = db.plans.filter((p) => p.self || p.peer);
    root.innerHTML = `<div class="callout td-callout as-draft">🧪 <b>ร่างสำหรับให้ครูดู</b> ตอนนี้ผลเก็บในเครื่องนี้เท่านั้น</div>
      <p>สวัสดี <b>${esc(me.name)}</b> ม.${esc(me.room)} เลขที่ ${esc(me.no)} · ประเมินตามความจริง ผลนี้ใช้ประกอบการประเมินของครู</p>
      ${plans.length ? A.UNITS.map((u) => plans.filter((p) => p.unit === u.id).map(card).join("")).join("") : `<section class="td-card"><p class="td-mut">ตอนนี้ครูยังไม่ได้เปิดให้ประเมินตนเองหรือประเมินเพื่อน</p></section>`}`;
  }
  root.addEventListener("click", (e) => {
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
    const p = db.plans.find((x) => x.id === f.dataset.plan);
    const who = f.dataset.form;
    const vals = {};
    const codes = p.char.concat(p.comp).filter((c) => IND[c]);
    codes.forEach((c) => { const r = f.querySelector(`input[name="${who}|${p.id}|${c}"]:checked`); if (r) vals[c] = Number(r.value); });
    if (Object.keys(vals).length < codes.length) { state.msg[p.id + who] = `⚠️ ยังเลือกไม่ครบ (${Object.keys(vals).length}/${codes.length} ข้อ)`; render(); return; }
    if (who === "self") {
      (db.self[p.id] = db.self[p.id] || {})[me.id] = vals;
    } else {
      const no = String(new FormData(f).get("peerNo") || "").replace(/\D/g, "");
      if (!no || no === me.no) { state.msg[p.id + who] = "⚠️ ใส่เลขที่ของเพื่อน (ไม่ใช่เลขที่ของตนเอง)"; render(); return; }
      const all = db.peer[p.id] = db.peer[p.id] || {};
      Object.keys(all).forEach((k) => { if (all[k][me.id]) delete all[k][me.id]; }); // เปลี่ยนเพื่อนได้ เก็บล่าสุด
      (all[me.room + "|" + no] = all[me.room + "|" + no] || {})[me.id] = vals;
    }
    save();
    state.msg[p.id + who] = "✅ บันทึกแล้ว แก้ไขได้จนกว่าครูจะปิดการประเมิน";
    render();
  });
  render();
})();
