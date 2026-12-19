/* ==========================================================================
   ประเมินคุณลักษณะอันพึงประสงค์ + สมรรถนะหลัก (teacher-assessment.html) — ครูสั่ง 2026-12-19 (ร่าง)
   1) แผนการประเมิน: ครูกำหนดเองว่าหน่วย/กิจกรรม/ชิ้นงานใด ประเมินตัวชี้วัดคุณลักษณะ / สมรรถนะใด
   2) บันทึกผล: เลือกแผน + ห้อง แล้วให้ระดับรายคน รายตัวชี้วัด (มีปุ่มให้ทั้งห้องได้ระดับเดียวกัน)
   3) สรุปผล: รายคน รายด้าน (เฉลี่ยทุกชิ้นงานที่ประเมิน) ส่งออก CSV
   ร่าง: เก็บข้อมูลในเครื่อง (localStorage) — เมื่อครูอนุมัติจะย้ายไปบันทึกในชีตคำตอบกิจกรรม เพื่อให้ครูที่สอนร่วมกันเห็นข้อมูลเดียวกัน
   รายชื่อนักเรียน: Code.gs action=teacherReport (กรองตามห้องที่ครูสอน)
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- คุณลักษณะอันพึงประสงค์ 8 ประการ (หลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน พ.ศ. 2551) ---------- */
  const CHAR = [
    { id: "c1", name: "รักชาติ ศาสน์ กษัตริย์", ind: [["1.1", "เป็นพลเมืองดีของชาติ"], ["1.2", "ธำรงไว้ซึ่งความเป็นชาติไทย"], ["1.3", "ศรัทธา ยึดมั่น และปฏิบัติตนตามหลักศาสนา"], ["1.4", "เคารพเทิดทูนสถาบันพระมหากษัตริย์"]] },
    { id: "c2", name: "ซื่อสัตย์สุจริต", ind: [["2.1", "ประพฤติตรงตามความเป็นจริงต่อตนเองทั้งทางกาย วาจา ใจ"], ["2.2", "ประพฤติตรงตามความเป็นจริงต่อผู้อื่นทั้งทางกาย วาจา ใจ"]] },
    { id: "c3", name: "มีวินัย", ind: [["3.1", "ปฏิบัติตามข้อตกลง กฎเกณฑ์ ระเบียบ ข้อบังคับของครอบครัว โรงเรียน และสังคม"]] },
    { id: "c4", name: "ใฝ่เรียนรู้", ind: [["4.1", "ตั้งใจ เพียรพยายามในการเรียนและเข้าร่วมกิจกรรมการเรียนรู้"], ["4.2", "แสวงหาความรู้จากแหล่งเรียนรู้ต่าง ๆ ด้วยการเลือกใช้สื่ออย่างเหมาะสม บันทึกความรู้ วิเคราะห์ สรุปเป็นองค์ความรู้ และนำไปใช้ได้"]] },
    { id: "c5", name: "อยู่อย่างพอเพียง", ind: [["5.1", "ดำเนินชีวิตอย่างพอประมาณ มีเหตุผล รอบคอบ มีคุณธรรม"], ["5.2", "มีภูมิคุ้มกันในตัวที่ดี ปรับตัวเพื่ออยู่ในสังคมได้อย่างมีความสุข"]] },
    { id: "c6", name: "มุ่งมั่นในการทำงาน", ind: [["6.1", "ตั้งใจและรับผิดชอบในการปฏิบัติหน้าที่การงาน"], ["6.2", "ทำงานด้วยความเพียรพยายามและอดทนเพื่อให้งานสำเร็จตามเป้าหมาย"]] },
    { id: "c7", name: "รักความเป็นไทย", ind: [["7.1", "ภาคภูมิใจในขนบธรรมเนียมประเพณี ศิลปวัฒนธรรมไทย และมีความกตัญญูกตเวที"], ["7.2", "เห็นคุณค่าและใช้ภาษาไทยในการสื่อสารได้อย่างถูกต้องเหมาะสม"], ["7.3", "อนุรักษ์และสืบทอดภูมิปัญญาไทย"]] },
    { id: "c8", name: "มีจิตสาธารณะ", ind: [["8.1", "ช่วยเหลือผู้อื่นด้วยความเต็มใจโดยไม่หวังผลตอบแทน"], ["8.2", "เข้าร่วมกิจกรรมที่เป็นประโยชน์ต่อโรงเรียน ชุมชน และสังคม"]] }
  ];
  const CHAR_LV = [[3, "ดีเยี่ยม"], [2, "ดี"], [1, "ผ่าน"], [0, "ไม่ผ่าน"]];

  /* ---------- สมรรถนะหลัก 6 ด้าน (แนวทางพื้นที่นวัตกรรมการศึกษา) ---------- */
  // ครูกำหนด 2026-12-19: เฉพาะ "การคิดขั้นสูง" มีองค์ประกอบย่อย 4 ด้าน (CTC/STM/CRT/PRB) ด้านอื่นประเมินทั้งด้าน ไม่มีข้อย่อย
  const COMP = [
    { id: "k1", short: "จัดการตนเอง", name: "การจัดการตนเอง", ind: [["SM", "การจัดการตนเอง", "จัดการตนเอง"]] },
    { id: "k2", short: "คิดขั้นสูง", name: "การคิดขั้นสูง", ind: [["CTC", "การคิดอย่างมีวิจารณญาณ", "วิจารณญาณ"], ["STM", "การคิดเชิงระบบ", "เชิงระบบ"], ["CRT", "การคิดสร้างสรรค์", "สร้างสรรค์"], ["PRB", "การคิดแก้ปัญหา", "แก้ปัญหา"]] },
    { id: "k3", short: "สื่อสาร", name: "การสื่อสาร", ind: [["CM", "การสื่อสาร", "สื่อสาร"]] },
    { id: "k4", short: "ทำงานเป็นทีม", name: "การรวมพลังทำงานเป็นทีม", ind: [["TW", "การรวมพลังทำงานเป็นทีม", "ทำงานเป็นทีม"]] },
    { id: "k5", short: "พลเมือง", name: "การเป็นพลเมืองที่เข้มแข็ง", ind: [["AC", "การเป็นพลเมืองที่เข้มแข็ง", "พลเมืองที่เข้มแข็ง"]] },
    { id: "k6", short: "ธรรมชาติและวิทยาการ", name: "การอยู่ร่วมกับธรรมชาติและวิทยาการอย่างยั่งยืน", ind: [["SC", "การอยู่ร่วมกับธรรมชาติและวิทยาการอย่างยั่งยืน", "อยู่ร่วมกับธรรมชาติและวิทยาการ"]] }
  ];
  const COMP_LV = [[4, "เหนือความคาดหวัง", 10], [3, "สามารถ", 9], [2, "กำลังพัฒนา", 8], [1, "เริ่มต้น", 7]];

  /* ---------- หน่วย / กิจกรรม / ชิ้นงาน ---------- */
  const UNITS = [
    { id: "u1", name: "หน่วยที่ 1 แนวคิดเชิงคำนวณ", color: "#2563eb", works: ["1.3 การแยกส่วนประกอบ", "1.4 การคิดเชิงนามธรรม", "1.5 การหารูปแบบ", "1.6 การออกแบบอัลกอริทึม", "1.7 กรณีศึกษาอินโฟกราฟิก", "1.8 แบบทดสอบท้ายหน่วย"] },
    { id: "u2", name: "หน่วยที่ 2 อัลกอริทึม", color: "#059669", works: ["2.1 การแก้ปัญหาด้วย IPO", "2.2 รหัสลำลอง", "2.3 ผังงาน", "กิจกรรม 2.1#1 ส่องสว่าง ครั้งที่ 1", "กิจกรรม 2.1#2 ส่องสว่าง ครั้งที่ 2", "กิจกรรม 2.2#1 อุณหภูมิ ครั้งที่ 1", "กิจกรรม 2.2#2 อุณหภูมิ ครั้งที่ 2", "กิจกรรม 2.3#1 พื้นที่อันตราย ครั้งที่ 1", "กิจกรรม 2.3#2 พื้นที่อันตราย ครั้งที่ 2", "กิจกรรม 2.4#1 จอดรถ ครั้งที่ 1", "กิจกรรม 2.4#2 จอดรถ ครั้งที่ 2"] },
    { id: "u3", name: "หน่วยที่ 3 พัฒนาโครงงาน", color: "#d97706", works: ["① ข้อเสนอโครงร่าง", "② ชิ้นงาน + แผนงาน + Logbook", "③ คลิปสาธิต", "④ รายงานโครงงาน 5 บท", "⑤ นำเสนอในนิทรรศการ", "การทำงานกลุ่มตลอดโครงงาน"] }
  ];
  const TABS = [["plan", "🗂️ แผนการประเมิน"], ["record", "✍️ บันทึกผล"], ["summary", "📋 สรุปผลรายคน"]];
  // ผู้ประเมิน (ครูสั่ง 2026-12-19: ครูเลือกเองรายชิ้นงาน ว่าให้นักเรียนประเมินตนเอง/ประเมินเพื่อนด้วยหรือไม่)
  const PEER = [["", "ไม่ให้ประเมินเพื่อน"], ["pair", "ประเมินเพื่อนคู่ที่ทำกิจกรรมด้วยกัน"], ["group", "ประเมินเพื่อนในกลุ่มโครงงาน (หน่วยที่ 3)"], ["choose", "นักเรียนเลือกเพื่อนในห้อง 1 คน"]];
  const MIX = [["teacher", "ใช้ผลของครู (ผลตนเอง/เพื่อนแสดงไว้เทียบ)"], ["avg", "เฉลี่ยครู + ตนเอง + เพื่อน เท่ากัน"]];

  // ตัวอย่างแผนเริ่มต้น (ครูแก้หรือลบได้)
  const SEED = [
    { unit: "u1", work: "1.7 กรณีศึกษาอินโฟกราฟิก", char: ["4.1", "4.2", "6.1"], comp: ["CTC", "STM"] },
    { unit: "u2", work: "กิจกรรม 2.1#2 ส่องสว่าง ครั้งที่ 2", char: ["3.1", "6.1", "6.2"], comp: ["PRB", "TW", "SC"] },
    { unit: "u2", work: "กิจกรรม 2.2#2 อุณหภูมิ ครั้งที่ 2", char: ["5.1", "6.2"], comp: ["CRT", "SC"] },
    { unit: "u3", work: "④ รายงานโครงงาน 5 บท", char: ["2.1", "4.2", "7.2"], comp: ["CM", "SM"], self: true },
    { unit: "u3", work: "⑤ นำเสนอในนิทรรศการ", char: ["8.2"], comp: ["CM", "TW", "AC"], self: true, peer: "group" }
  ];

  const IND = {};
  CHAR.forEach((c) => c.ind.forEach(([id, t]) => { IND[id] = { kind: "char", group: c, code: id, text: t }; }));
  COMP.forEach((c) => c.ind.forEach(([id, t, sh]) => { IND[id] = { kind: "comp", group: c, code: id, text: t, short: sh }; }));

  window.CTAssess = { CHAR, COMP, CHAR_LV, COMP_LV, UNITS, PEER };
  const root = document.getElementById("as-app");
  if (!root) return;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const normRoom = (r) => String(r || "").replace(/[^0-9/]/g, "");
  const unitOf = (id) => UNITS.find((u) => u.id === id) || UNITS[0];

  /* ---------- เก็บข้อมูล: ชีตคำตอบกิจกรรม (Activities.gs แท็บ Assess_Plans / Assess_Records) ---------- */
  let db = { plans: [], scores: {}, self: {}, peer: {} };
  const apiUrl = () => (window.ActivitySync && window.ActivitySync.url()) || "";
  async function asPost(body) {
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) return { ok: false, error: "reauth" };
    try {
      const r = await fetch(apiUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ idToken: tok }, body)) });
      return await r.json();
    } catch (e) { return { ok: false, error: "network" }; }
  }
  const ERR = { reauth: "กรุณาลงชื่อเข้าใช้อีกครั้ง", network: "เชื่อมต่อไม่ได้ ลองอีกครั้ง", teacher_only: "บัญชีนี้ไม่ใช่ครู", missing_fields: "ข้อมูลไม่ครบ", no_indicators: "กรุณาเลือกตัวชี้วัดอย่างน้อย 1 ข้อ", unknown_action: "สคริปต์ Activities.gs ยังเป็นรุ่นเก่า กรุณาวางไฟล์ใหม่แล้ว Deploy New version" };
  const errText = (R) => ERR[R && R.error] || (R && R.error) || "บันทึกไม่สำเร็จ";
  // คิวบันทึกผลของครู: รวมการเปลี่ยนแปลงแล้วส่งทีเดียว
  let queue = [], timer = 0, saving = false;
  function setSave(t, cls) { const el = document.getElementById("as-save"); if (el) { el.textContent = t; el.className = "as-save " + (cls || ""); } state.saveMsg = [t, cls]; }
  function queueScore(items) {
    queue = queue.concat(items);
    setSave("⏳ รอบันทึก...", "");
    clearTimeout(timer); timer = setTimeout(flush, 700);
  }
  async function flush() {
    if (saving) { clearTimeout(timer); timer = setTimeout(flush, 500); return; }
    if (!queue.length) return;
    const items = queue; queue = []; saving = true;
    setSave("⏳ กำลังบันทึกลงชีต...", "");
    const R = await asPost({ action: "assess_score", items });
    saving = false;
    if (R && R.ok) {
      const sk = (R.skipped || []).length;
      setSave(sk ? `⚠️ บันทึกแล้ว แต่ข้าม ${sk} รายการ (ไม่ใช่ห้องที่สอน)` : "✅ บันทึกลงชีตแล้ว " + new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }), sk ? "warn" : "ok");
    } else { queue = items.concat(queue); setSave("❌ " + errText(R) + " (จะลองใหม่เมื่อแก้ไขครั้งถัดไป)", "err"); }
  }
  window.addEventListener("beforeunload", (e) => { if (queue.length || saving) { e.preventDefault(); e.returnValue = ""; } });
  function whoBadges(p) {
    return `<span class="as-who">👩‍🏫 ครู</span>${p.self ? '<span class="as-who">🙋 ตนเอง</span>' : ""}${p.peer ? `<span class="as-who" title="${esc((PEER.find((x) => x[0] === p.peer) || [])[1] || "")}">👥 เพื่อน</span>` : ""}${(p.self || p.peer) && p.mix === "avg" ? '<br><small class="td-mut">สรุป: เฉลี่ยทุกผู้ประเมิน</small>' : ""}`;
  }
  // ผลจากนักเรียน (ตนเอง / เพื่อน) ของนักเรียนคนหนึ่งในชิ้นงานหนึ่ง: { self: {code: lv}, peer: {code: avg}, peerN }
  function studentSide(p, s) {
    const self = (db.self[p.id] || {})[s.id] || null;
    const byPeer = (db.peer[p.id] || {})[s.room + "|" + s.no] || {};
    const raters = Object.values(byPeer);
    const peer = {};
    if (raters.length) {
      p.char.concat(p.comp).forEach((c) => {
        const v = raters.map((r) => r[c]).filter((x) => x !== undefined && x !== "");
        if (v.length) peer[c] = v.reduce((a, b) => a + Number(b), 0) / v.length;
      });
    }
    return { self, peer, peerN: raters.length };
  }

  const state = { saveMsg: null, tab: "plan", loading: true, error: "", students: [], rooms: [], teacher: null, room: "", planId: "", edit: null, kindView: "char", unitView: "all", flash: "" };
  try { state.room = sessionStorage.getItem("td_room") || ""; state.planId = sessionStorage.getItem("as_plan") || ""; } catch (_) {}

  async function load() {
    state.loading = true; render();
    const t = window.SheetsSync && window.SheetsSync.getTeacherSession();
    if (!t || (t.role !== "teacher" && t.role !== "admin")) { state.loading = false; state.error = "login"; render(); return; }
    const tok = await window.SheetsSync.getFreshIdToken();
    if (!tok) { state.loading = false; state.error = "reauth"; render(); return; }
    const R = await window.SheetsSync.apiGet("teacherReport", { idToken: tok });
    state.loading = false;
    if (!R || !R.ok || !Array.isArray(R.students)) { state.error = R && R.error === "teacher_only" ? "reauth" : "ดึงรายชื่อนักเรียนไม่สำเร็จ"; render(); return; }
    state.teacher = R.teacher || null;
    state.students = R.students.filter((s) => s.active !== false).map((s) => ({ id: String(s.id), room: normRoom(s.room), no: Number(s.no) || 0, name: s.name || "" }));
    let A = null;
    try { A = await (await fetch(apiUrl() + "?" + new URLSearchParams({ action: "assess_state", idToken: tok }))).json(); } catch (_) {}
    if (!A || !A.ok || !Array.isArray(A.plans)) { state.error = A && A.error === "teacher_only" ? "reauth" : "old"; render(); return; }
    db = { plans: A.plans, scores: A.scores || {}, self: A.self || {}, peer: A.peer || {} };
    state.rooms = Array.from(new Set(state.students.map((s) => s.room).filter(Boolean))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (!state.rooms.includes(state.room)) state.room = state.rooms[0] || "";
    if (!db.plans.some((x) => x.id === state.planId)) state.planId = db.plans[0] ? db.plans[0].id : "";
    render();
  }

  /* ---------- แผนการประเมิน ---------- */
  function chips(codes, kind) {
    return codes.filter((c) => IND[c]).map((c) => `<span class="as-chip as-${kind}" title="${esc(IND[c].group.name + ": " + IND[c].text)}">${kind === "char" ? esc(c) + " " + esc(IND[c].group.name) : (IND[c].group.ind.length > 1 ? esc(IND[c].group.short) + ": " + esc(IND[c].short) : esc(IND[c].group.name))}</span>`).join("");
  }
  function coverage() {
    const usedChar = new Set(), usedComp = new Set();
    db.plans.forEach((p) => { p.char.forEach((c) => IND[c] && usedChar.add(IND[c].group.id)); p.comp.forEach((c) => IND[c] && usedComp.add(IND[c].group.id)); });
    return { char: CHAR.map((c) => [c, usedChar.has(c.id)]), comp: COMP.map((c) => [c, usedComp.has(c.id)]) };
  }
  function viewPlan() {
    const cov = coverage();
    const covRow = (list, title) => `<div class="as-cov"><b>${title}</b> ${list.map(([g, ok]) => `<span class="as-covi ${ok ? "ok" : ""}" title="${ok ? "มีชิ้นงานประเมินแล้ว" : "ยังไม่มีชิ้นงานใดประเมินข้อนี้"}">${ok ? "✓" : "○"} ${esc(g.name)}</span>`).join("")}</div>`;
    const byUnit = UNITS.map((u) => {
      const list = db.plans.filter((p) => p.unit === u.id);
      return `<section class="td-card as-unit" style="--c:${u.color}"><div class="td-toolbar"><h2>${esc(u.name)}</h2><button type="button" class="btn btn-outline btn-sm" data-new="${u.id}">➕ เพิ่มชิ้นงานที่ประเมิน</button></div>
        ${list.length ? `<div class="td-scroll"><table class="td-table as-plan"><thead><tr><th>กิจกรรม / ชิ้นงาน</th><th>คุณลักษณะอันพึงประสงค์</th><th>สมรรถนะหลัก</th><th>ผู้ประเมิน</th><th>บันทึกผลแล้ว</th><th></th></tr></thead><tbody>
          ${list.map((p) => {
            const sc = db.scores[p.id] || {};
            const done = Object.keys(sc).filter((k) => Object.keys(sc[k] || {}).length).length;
            return `<tr><td><b>${esc(p.work)}</b>${p.note ? `<br><small class="td-mut">${esc(p.note)}</small>` : ""}</td>
              <td>${chips(p.char, "char") || '<span class="td-mut">–</span>'}</td><td>${chips(p.comp, "comp") || '<span class="td-mut">–</span>'}</td>
              <td class="as-whocell">${whoBadges(p)}</td>
              <td>${done ? done + " คน" : '<span class="td-mut">ยังไม่บันทึก</span>'}${p.self || p.peer ? `<br><small class="td-mut">นักเรียนส่งแล้ว ${Object.keys(db.self[p.id] || {}).length + Object.keys(db.peer[p.id] || {}).length} รายการ</small>` : ""}</td>
              <td class="as-act"><button type="button" class="td-link" data-rec="${p.id}">บันทึกผล</button> · <button type="button" class="td-link" data-edit="${p.id}">แก้ไข</button> · <button type="button" class="td-link as-del" data-del="${p.id}">ลบ</button></td></tr>`;
          }).join("")}</tbody></table></div>` : `<p class="td-mut">ยังไม่ได้กำหนดชิ้นงานที่ประเมินในหน่วยนี้</p>`}
        ${state.edit && state.edit.unit === u.id ? viewEditor() : ""}</section>`;
    }).join("");
    return `<section class="td-card"><h2>ความครอบคลุมของแผนการประเมิน</h2>
        ${covRow(cov.char, "คุณลักษณะ 8 ประการ:")}${covRow(cov.comp, "สมรรถนะหลัก 6 ด้าน:")}
        <p class="td-mut">✓ = มีอย่างน้อย 1 ชิ้นงานที่ประเมินข้อนี้ · ○ = ยังไม่มี (ไม่จำเป็นต้องครบทุกข้อในรายวิชาเดียว)</p></section>${byUnit}`;
  }
  function viewEditor() {
    const e = state.edit;
    const u = unitOf(e.unit);
    const other = !u.works.includes(e.work);
    const group = (list, kind, sel) => list.map((g) => {
      if (g.ind.length === 1) {
        const id = g.ind[0][0];
        return `<div class="as-grp"><label class="as-ind as-ind1"><input type="checkbox" data-pick="${kind}" value="${esc(id)}" ${sel.includes(id) ? "checked" : ""}> <b>${esc(g.name)}</b></label></div>`;
      }
      const n = g.ind.filter(([id]) => sel.includes(id)).length;
      return `<details class="as-grp" ${n ? "open" : ""}><summary><b>${esc(g.name)}</b> ${n ? `<span class="td-chip td-chip-ok">เลือก ${n}</span>` : ""}</summary>
        ${g.ind.map(([id, t]) => `<label class="as-ind"><input type="checkbox" data-pick="${kind}" value="${esc(id)}" ${sel.includes(id) ? "checked" : ""}> <span><b>${esc(id)}</b> ${esc(t)}</span></label>`).join("")}</details>`;
    }).join("");
    return `<form class="as-editor" data-form="plan">
      <h3>${e.id ? "✏️ แก้ไขการประเมิน" : "➕ เพิ่มชิ้นงานที่ประเมิน"} · ${esc(u.name)}</h3>
      <div class="as-row"><label>กิจกรรม / ชิ้นงาน
        <select name="work">${u.works.map((w) => `<option ${w === e.work ? "selected" : ""}>${esc(w)}</option>`).join("")}<option value="__other" ${other ? "selected" : ""}>อื่น ๆ (พิมพ์เอง)</option></select></label>
        <label class="${other ? "" : "as-hide"}" id="as-otherwrap">ชื่อชิ้นงาน <input name="other" maxlength="80" value="${other ? esc(e.work) : ""}" placeholder="เช่น ใบงานเรื่อง..."></label></div>
      <label class="as-note">หมายเหตุ / วิธีประเมิน (ไม่บังคับ) <input name="note" maxlength="150" value="${esc(e.note || "")}" placeholder="เช่น สังเกตพฤติกรรมระหว่างต่อวงจร + ตรวจ Logbook"></label>
      <div class="as-cols">
        <fieldset><legend>คุณลักษณะอันพึงประสงค์ (ระดับ 3 ดีเยี่ยม · 2 ดี · 1 ผ่าน · 0 ไม่ผ่าน)</legend>${group(CHAR, "char", e.char)}</fieldset>
        <fieldset><legend>สมรรถนะหลัก (ระดับ 7 เริ่มต้น · 8 กำลังพัฒนา · 9 สามารถ · 10 เหนือความคาดหวัง)</legend>${group(COMP, "comp", e.comp)}</fieldset>
      </div>
      <fieldset class="as-whofs"><legend>ผู้ประเมิน</legend>
        <label class="as-ind as-ind1"><input type="checkbox" checked disabled> <span><b>ครูประเมิน</b> (ทุกชิ้นงาน)</span></label>
        <label class="as-ind as-ind1"><input type="checkbox" name="self" ${e.self ? "checked" : ""}> <span><b>นักเรียนประเมินตนเอง</b> ตามตัวชี้วัดที่เลือก</span></label>
        <div class="as-row"><label>นักเรียนประเมินเพื่อน <select name="peer">${PEER.map(([v, t]) => `<option value="${v}" ${(e.peer || "") === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <label>ผลสรุปของชิ้นงานนี้ <select name="mix">${MIX.map(([v, t]) => `<option value="${v}" ${(e.mix || "teacher") === v ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
        <p class="td-mut">เมื่อเปิดให้ประเมินตนเองหรือเพื่อน ชิ้นงานนี้จะขึ้นในหน้า "ประเมินตนเองและเพื่อน" ของนักเรียน</p>
      </fieldset>
      <div class="aa-actions"><button type="submit" class="btn btn-primary">💾 บันทึกแผน</button><button type="button" class="btn btn-outline" data-cancel="1">ยกเลิก</button>
        <span class="td-mut">เลือกแล้ว: คุณลักษณะ ${e.char.length} ตัวชี้วัด · สมรรถนะ ${e.comp.length} ตัวชี้วัด</span></div>
      ${e.err ? `<p class="aa-bad" role="alert">${esc(e.err)}</p>` : ""}
    </form>`;
  }

  /* ---------- บันทึกผล ---------- */
  function lvOptions(kind, v) {
    const L = kind === "char" ? CHAR_LV : COMP_LV;
    return `<option value="">–</option>` + L.map((l) => `<option value="${l[0]}" ${String(v) === String(l[0]) ? "selected" : ""}>${kind === "char" ? l[0] + " " + l[1] : l[2] + " " + l[1]}</option>`).join("");
  }
  function viewRecord() {
    const p = db.plans.find((x) => x.id === state.planId) || db.plans[0];
    if (!p) return `<section class="td-card"><p>ยังไม่มีแผนการประเมิน <button class="td-link" data-tab="plan">ไปสร้างแผน</button></p></section>`;
    state.planId = p.id;
    const studs = state.students.filter((s) => s.room === state.room).sort((a, b) => a.no - b.no);
    const sc = db.scores[p.id] || {};
    const cols = p.char.map((c) => ["char", c]).concat(p.comp.map((c) => ["comp", c])).filter(([, c]) => IND[c]);
    const done = studs.filter((s) => cols.every(([, c]) => sc[s.id] && sc[s.id][c] !== undefined && sc[s.id][c] !== "")).length;
    const planOpts = UNITS.map((u) => `<optgroup label="${esc(u.name)}">${db.plans.filter((x) => x.unit === u.id).map((x) => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(x.work)}</option>`).join("")}</optgroup>`).join("");
    return `<div class="td-filters">
        <label>ชิ้นงาน <select data-set="planId">${planOpts}</select></label>
        <label>ห้อง <select data-set="room">${state.rooms.map((r) => `<option ${r === state.room ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></label>
        <span class="td-mut">ประเมินครบแล้ว ${done}/${studs.length} คน</span>
        <span id="as-save" class="as-save ${state.saveMsg ? state.saveMsg[1] : ""}" role="status">${state.saveMsg ? esc(state.saveMsg[0]) : "บันทึกลงชีตอัตโนมัติ"}</span></div>
      <section class="td-card"><h2>✍️ ${esc(p.work)} <small class="td-mut">· ${esc(unitOf(p.unit).name)} · ม.${esc(state.room)}</small></h2>
      <p>ผู้ประเมิน: ${whoBadges(p)}</p>
      ${cols.length ? `<p class="td-mut">เลือกระดับในแถว "ให้ทั้งห้อง" เพื่อกรอกทุกคนพร้อมกัน แล้วแก้เฉพาะคนที่ต่างออกไป · บันทึกอัตโนมัติทุกครั้งที่เลือก${p.self || p.peer ? " · ใต้ช่องแสดงผลที่นักเรียนประเมินตนเอง/เพื่อนประเมิน" : ""}</p>
      <div class="td-scroll"><table class="td-table as-grid"><thead><tr><th>เลขที่</th><th>ชื่อ-สกุล</th>${cols.map(([k, c]) => `<th class="as-${k}" title="${esc(IND[c].group.name + ": " + IND[c].text)}">${k === "char" ? "คุณลักษณะ " + esc(c) : "สมรรถนะ " + esc(IND[c].group.short)}<br><small>${esc(k === "char" ? IND[c].group.name : IND[c].group.ind.length > 1 ? IND[c].short : "ทั้งด้าน")}</small></th>`).join("")}</tr>
        <tr class="as-all"><td colspan="2"><b>ให้ทั้งห้อง</b></td>${cols.map(([k, c]) => `<td><select data-all="${esc(c)}" data-kind="${k}" aria-label="ให้ทั้งห้อง ${esc(c)}">${lvOptions(k, "")}</select></td>`).join("")}</tr></thead>
        <tbody>${studs.map((s) => `<tr><td>${s.no || ""}</td><td>${esc(s.name)}</td>${cols.map(([k, c]) => {
          const v = sc[s.id] && sc[s.id][c];
          const ss = (p.self || p.peer) ? studentSide(p, s) : null;
          const fmt = (x) => (k === "comp" ? (Number(x) + 6).toFixed(Number.isInteger(Number(x)) ? 0 : 1) : Number(x).toFixed(Number.isInteger(Number(x)) ? 0 : 1));
          const side = ss ? `<div class="as-side">${p.self ? `ตนเอง ${ss.self && ss.self[c] !== undefined ? fmt(ss.self[c]) : "–"}` : ""}${p.self && p.peer ? " · " : ""}${p.peer ? `เพื่อน ${ss.peer[c] !== undefined ? fmt(ss.peer[c]) + (ss.peerN > 1 ? ` (${ss.peerN} คน)` : "") : "–"}` : ""}</div>` : "";
          return `<td><select class="as-lv as-lv-${v === undefined ? "x" : v}" data-sid="${esc(s.id)}" data-ind="${esc(c)}" aria-label="${esc(s.name)} ${esc(c)}">${lvOptions(k, v)}</select>${side}</td>`;
        }).join("")}</tr>`).join("") || `<tr><td colspan="${cols.length + 2}" class="td-mut">ไม่มีนักเรียนในห้องนี้</td></tr>`}</tbody></table></div>`
      : `<p class="td-mut">แผนนี้ยังไม่ได้เลือกตัวชี้วัด <button class="td-link" data-edit="${p.id}">แก้ไขแผน</button></p>`}
      ${state.flash ? `<p class="aa-ok" role="status">${esc(state.flash)}</p>` : ""}</section>`;
  }

  /* ---------- สรุปผล ---------- */
  function summarize(kind) {
    const groups = kind === "char" ? CHAR : COMP;
    const plans = db.plans.filter((p) => state.unitView === "all" || p.unit === state.unitView);
    const studs = state.students.filter((s) => s.room === state.room).sort((a, b) => a.no - b.no);
    return studs.map((s) => {
      const per = {};
      groups.forEach((g) => { per[g.id] = []; });
      plans.forEach((p) => {
        const sc = (db.scores[p.id] || {})[s.id] || {};
        const ss = p.mix === "avg" && (p.self || p.peer) ? studentSide(p, s) : null;
        (kind === "char" ? p.char : p.comp).forEach((c) => {
          if (!IND[c]) return;
          const vals = [sc[c]];
          if (ss) { if (p.self && ss.self) vals.push(ss.self[c]); if (p.peer) vals.push(ss.peer[c]); }
          const ok = vals.filter((v) => v !== undefined && v !== "" && v !== null).map(Number);
          if (sc[c] === undefined || sc[c] === "") return; // ต้องมีผลของครูก่อนจึงนับ
          per[IND[c].group.id].push(ok.reduce((a, b) => a + b, 0) / ok.length);
        });
      });
      const res = {};
      groups.forEach((g) => { const a = per[g.id]; res[g.id] = a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; });
      return { s, res };
    });
  }
  function charLabel(avg) {
    if (avg == null) return ["–", ""];
    const r = avg >= 2.5 ? 3 : avg >= 1.5 ? 2 : avg >= 1 ? 1 : 0;
    return [CHAR_LV.find((l) => l[0] === r)[1], "as-r" + r];
  }
  function compLabel(avg) {
    if (avg == null) return ["–", ""];
    const r = Math.min(4, Math.max(1, Math.round(avg)));
    const l = COMP_LV.find((x) => x[0] === r);
    return [l[2] + " " + l[1], "as-k" + r];
  }
  // ผลรวมคุณลักษณะรายคน: เฉลี่ยทุกข้อที่ประเมินแล้ว (ข้อใด "ไม่ผ่าน" = ภาพรวมไม่ผ่าน)
  function overallChar(res) {
    const v = Object.values(res).filter((x) => x != null);
    if (!v.length) return ["–", ""];
    if (v.some((x) => x < 1)) return ["ไม่ผ่าน", "as-r0"];
    return charLabel(v.reduce((a, b) => a + b, 0) / v.length);
  }
  function viewSummary() {
    const kind = state.kindView;
    const groups = kind === "char" ? CHAR : COMP;
    const rows = summarize(kind);
    const used = groups.filter((g) => rows.some((r) => r.res[g.id] != null));
    const label = kind === "char" ? charLabel : compLabel;
    return `<div class="td-filters">
        <label>ห้อง <select data-set="room">${state.rooms.map((r) => `<option ${r === state.room ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></label>
        <label>หน่วย <select data-set="unitView"><option value="all">ทุกหน่วย (ทั้งรายวิชา)</option>${UNITS.map((u) => `<option value="${u.id}" ${state.unitView === u.id ? "selected" : ""}>${esc(u.name)}</option>`).join("")}</select></label>
        <div class="as-seg" role="group"><button type="button" class="${kind === "char" ? "on" : ""}" data-set-kind="char">คุณลักษณะอันพึงประสงค์</button><button type="button" class="${kind === "comp" ? "on" : ""}" data-set-kind="comp">สมรรถนะหลัก</button></div>
        <button type="button" class="btn btn-outline btn-sm" data-csv="1">⬇️ ส่งออก CSV</button></div>
      <section class="td-card"><h2>📋 สรุป${kind === "char" ? "คุณลักษณะอันพึงประสงค์" : "สมรรถนะหลัก"} ม.${esc(state.room)}</h2>
        <p class="td-mut">${kind === "char" ? "ค่าเฉลี่ยของทุกชิ้นงานที่ประเมินข้อนั้น: ≥2.5 ดีเยี่ยม · ≥1.5 ดี · ≥1 ผ่าน · ต่ำกว่า 1 ไม่ผ่าน" : "ค่าเฉลี่ยของทุกชิ้นงานที่ประเมินด้านนั้น ปัดเป็นระดับ 7–10 (ม.4–6: 7 เริ่มต้น · 8 กำลังพัฒนา · 9 สามารถ · 10 เหนือความคาดหวัง)"} · แสดงเฉพาะข้อที่มีการประเมินแล้ว</p>
        ${used.length ? `<div class="td-scroll"><table class="td-table as-sum"><thead><tr><th>เลขที่</th><th>ชื่อ-สกุล</th>${used.map((g) => `<th>${esc(g.name)}</th>`).join("")}${kind === "char" ? "<th>ภาพรวม</th>" : ""}</tr></thead><tbody>
          ${rows.map(({ s, res }) => `<tr><td>${s.no || ""}</td><td>${esc(s.name)}</td>${used.map((g) => { const [t, c] = label(res[g.id]); return `<td><span class="as-res ${c}">${t}</span></td>`; }).join("")}${kind === "char" ? (() => { const [t, c] = overallChar(res); return `<td><span class="as-res ${c}"><b>${t}</b></span></td>`; })() : ""}</tr>`).join("")}
        </tbody></table></div>` : `<p class="td-mut">ยังไม่มีผลการประเมินของห้องนี้ ไปที่แท็บ "บันทึกผล"</p>`}</section>`;
  }
  function exportCsv() {
    const kind = state.kindView;
    const groups = kind === "char" ? CHAR : COMP;
    const rows = summarize(kind);
    const label = kind === "char" ? charLabel : compLabel;
    const head = ["ห้อง", "เลขที่", "รหัสนักเรียน", "ชื่อ-สกุล"].concat(groups.map((g) => g.name)).concat(kind === "char" ? ["ภาพรวม"] : []);
    const lines = [head].concat(rows.map(({ s, res }) => [s.room, s.no, s.id, s.name].concat(groups.map((g) => label(res[g.id])[0])).concat(kind === "char" ? [overallChar(res)[0]] : [])));
    const csv = "\uFEFF" + lines.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `CT-M4_${kind === "char" ? "characteristics" : "competencies"}_M${state.room.replace("/", "-")}.csv`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---------- หน้าจอหลัก ---------- */
  function render() {
    if (state.loading) { root.innerHTML = `<section class="td-card"><p>⏳ กำลังโหลดรายชื่อนักเรียน...</p></section>`; return; }
    if (state.error === "login") { root.innerHTML = `<section class="td-card"><div class="callout">หน้านี้สำหรับครูผู้สอน กรุณา <a href="login.html?next=teacher-assessment.html">ลงชื่อเข้าใช้</a></div></section>`; return; }
    if (state.error === "reauth") {
      root.innerHTML = `<section class="td-card"><h2>🔑 กรุณาลงชื่อเข้าใช้อีกครั้ง</h2><div id="as-reauth"></div></section>`;
      window.SheetsSync.renderReauthButton(document.getElementById("as-reauth"), () => { state.error = ""; load(); });
      return;
    }
    if (state.error === "old") { root.innerHTML = `<section class="td-card"><div class="callout">⚠️ ยังอ่านข้อมูลการประเมินจากชีตไม่ได้ สคริปต์ Activities.gs อาจยังเป็นรุ่นเก่า กรุณาวางไฟล์ใหม่ในชีตคำตอบกิจกรรม แล้ว Deploy → Manage deployments → New version</div><button type="button" class="btn btn-outline" data-retry>ลองใหม่</button></section>`; return; }
    if (state.error) { root.innerHTML = `<section class="td-card"><div class="callout">${esc(state.error)}</div></section>`; return; }
    const views = { plan: viewPlan, record: viewRecord, summary: viewSummary };
    root.innerHTML = `${db.plans.length ? "" : `<div class="callout td-callout">ยังไม่มีแผนการประเมิน ครูสร้างเองได้ในแต่ละหน่วย หรือ <button type="button" class="btn btn-outline btn-sm" data-seed>เริ่มจากแผนตัวอย่าง ${SEED.length} รายการ</button></div>`}
      <nav class="td-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" class="td-tab ${state.tab === k ? "on" : ""}" aria-selected="${state.tab === k}" data-tab="${k}">${l}</button>`).join("")}</nav>
      <div class="td-view">${views[state.tab]()}</div>`;
  }
  function setTab(k) {
    if (!TABS.some((t) => t[0] === k)) k = "plan";
    state.tab = k; state.flash = "";
    if (location.hash !== "#" + k) history.replaceState(null, "", "#" + k);
    document.querySelectorAll(".sidebar-sublink").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "teacher-assessment.html#" + k));
    render();
  }

  root.addEventListener("click", (e) => {
    const t = e.target;
    const q = (sel) => t.closest(sel);
    if (q("[data-tab]")) { setTab(q("[data-tab]").dataset.tab); return; }
    if (q("[data-new]")) { const u = q("[data-new]").dataset.new; state.edit = { unit: u, work: unitOf(u).works[0], char: [], comp: [], note: "", self: false, peer: "", mix: "teacher" }; render(); focusEditor(); return; }
    if (q("[data-edit]")) { const p = db.plans.find((x) => x.id === q("[data-edit]").dataset.edit); if (p) { state.tab = "plan"; state.edit = JSON.parse(JSON.stringify(p)); render(); focusEditor(); } return; }
    if (q("[data-cancel]")) { state.edit = null; render(); return; }
    if (q("[data-del]")) {
      const p = db.plans.find((x) => x.id === q("[data-del]").dataset.del);
      const n = p && db.scores[p.id] ? Object.keys(db.scores[p.id]).length : 0;
      if (p && confirm(`ลบการประเมิน "${p.work}"${n ? ` (ผลที่บันทึกไว้ ${n} คน ยังเก็บในชีต)` : ""}?`)) {
        asPost({ action: "assess_plan", remove: true, plan: { id: p.id } }).then((R) => {
          if (R && R.ok) { db.plans = db.plans.filter((x) => x !== p); if (state.planId === p.id) state.planId = db.plans[0] ? db.plans[0].id : ""; render(); } else alert(errText(R));
        });
      }
      return;
    }
    if (q("[data-retry]")) { state.error = ""; load(); return; }
    if (q("[data-seed]")) {
      const b = q("[data-seed]"); b.disabled = true; b.textContent = "⏳ กำลังสร้าง...";
      (async () => {
        for (const p of SEED) {
          const R = await asPost({ action: "assess_plan", plan: Object.assign({ self: false, peer: "", mix: "teacher" }, p) });
          if (!R || !R.ok) { alert(errText(R)); break; }
          db.plans.push(Object.assign({ id: R.id, self: false, peer: "", mix: "teacher" }, p));
        }
        if (!state.planId && db.plans[0]) state.planId = db.plans[0].id;
        render();
      })();
      return;
    }
    if (q("[data-rec]")) { state.planId = q("[data-rec]").dataset.rec; try { sessionStorage.setItem("as_plan", state.planId); } catch (_) {} setTab("record"); return; }
    if (q("[data-set-kind]")) { state.kindView = q("[data-set-kind]").dataset.setKind; render(); return; }
    if (q("[data-csv]")) exportCsv();
  });
  function focusEditor() { const f = root.querySelector(".as-editor"); if (f) f.scrollIntoView({ behavior: "smooth", block: "start" }); }
  root.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.set) {
      state[t.dataset.set] = t.value; state.flash = "";
      if (t.dataset.set === "room") try { sessionStorage.setItem("td_room", t.value); } catch (_) {}
      if (t.dataset.set === "planId") try { sessionStorage.setItem("as_plan", t.value); } catch (_) {}
      render(); return;
    }
    if (t.dataset.pick && state.edit) {
      const arr = state.edit[t.dataset.pick];
      const i = arr.indexOf(t.value);
      if (t.checked && i < 0) arr.push(t.value); else if (!t.checked && i >= 0) arr.splice(i, 1);
      const sp = root.querySelector(".as-editor .aa-actions .td-mut");
      if (sp) sp.textContent = `เลือกแล้ว: คุณลักษณะ ${state.edit.char.length} ตัวชี้วัด · สมรรถนะ ${state.edit.comp.length} ตัวชี้วัด`;
      return;
    }
    if (t.name === "work" && t.closest("[data-form=plan]")) { const w = root.querySelector("#as-otherwrap"); if (w) w.classList.toggle("as-hide", t.value !== "__other"); return; }
    if (t.dataset.sid) {
      const sc = db.scores[state.planId] = db.scores[state.planId] || {};
      const r = sc[t.dataset.sid] = sc[t.dataset.sid] || {};
      if (t.value === "") delete r[t.dataset.ind]; else r[t.dataset.ind] = Number(t.value);
      t.className = "as-lv as-lv-" + (t.value === "" ? "x" : t.value);
      queueScore([{ plan: state.planId, sid: t.dataset.sid, code: t.dataset.ind, lv: t.value === "" ? null : Number(t.value) }]);
      return;
    }
    if (t.dataset.all && t.value !== "") {
      const studs = state.students.filter((s) => s.room === state.room);
      const sc = db.scores[state.planId] = db.scores[state.planId] || {};
      studs.forEach((s) => { const r = sc[s.id] = sc[s.id] || {}; r[t.dataset.all] = Number(t.value); });
      queueScore(studs.map((s) => ({ plan: state.planId, sid: s.id, code: t.dataset.all, lv: Number(t.value) })));
      state.flash = `ให้ทั้งห้อง ${studs.length} คน ในตัวชี้วัด ${t.dataset.all} แล้ว แก้รายคนได้ในตาราง`;
      render();
    }
  });
  root.addEventListener("submit", (e) => {
    const f = e.target.closest("[data-form=plan]");
    if (!f || !state.edit) return;
    e.preventDefault();
    const fd = new FormData(f);
    let work = String(fd.get("work") || "");
    if (work === "__other") work = String(fd.get("other") || "").trim();
    const ed = state.edit;
    ed.note = String(fd.get("note") || "").trim();
    if (!work) { ed.err = "กรุณาระบุชื่อชิ้นงาน"; render(); return; }
    if (!ed.char.length && !ed.comp.length) { ed.err = "กรุณาเลือกตัวชี้วัดอย่างน้อย 1 ข้อ"; ed.work = work; render(); return; }
    const plan = { id: ed.id || "", unit: ed.unit, work, char: ed.char.slice(), comp: ed.comp.slice(), note: ed.note,
      self: Boolean(fd.get("self")), peer: String(fd.get("peer") || ""), mix: String(fd.get("mix") || "teacher") };
    const btn = f.querySelector("[type=submit]"); if (btn) { btn.disabled = true; btn.textContent = "⏳ กำลังบันทึก..."; }
    asPost({ action: "assess_plan", plan }).then((R) => {
      if (!R || !R.ok) { ed.err = errText(R); ed.work = work; render(); return; }
      plan.id = R.id;
      const i = db.plans.findIndex((x) => x.id === plan.id);
      if (i >= 0) db.plans[i] = plan; else db.plans.push(plan);
      if (!state.planId) state.planId = plan.id;
      state.edit = null;
      render();
    });
  });
  window.addEventListener("hashchange", () => setTab((location.hash || "").slice(1)));
  state.tab = TABS.some((t) => t[0] === (location.hash || "").slice(1)) ? location.hash.slice(1) : "plan";
  load();
})();
