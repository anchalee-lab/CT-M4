/* แบบวัดสมรรถนะการคิดขั้นสูง (สถานการณ์ ชุด ก/ข) — หน่วยที่ 1
 * - หน้า: <div id="hot-test" data-unit="unit1" data-kind="pre|post"></div>
 * - นักเรียนเห็นเมนู/ทำได้เฉพาะเมื่อครูเปิดแบบวัดให้ห้องของตน (Code.gs action=hotGate, ครูเปิดที่ teacher-dashboard.html#hot)
 * - สลับชุดตามเลขที่: เลขที่คี่ ก่อนเรียน = ชุด ก / หลังเรียน = ชุด ข · เลขที่คู่สลับกัน (counterbalance)
 * - ส่งได้ครั้งเดียวต่อประเภท คำตอบลงแท็บ HOT_Tests (action hotLog) ครูให้ระดับ 7–10 ในหน้าครู
 * - ข้อ 1 = STM เชิงระบบ · ข้อ 2 = CTC วิจารณญาณ · ข้อ 3 = PRB แก้ปัญหา · ข้อ 4 = CRT สร้างสรรค์
 */
(function () {
  "use strict";

  const DIMS = [
    { code: "STM", name: "การคิดเชิงระบบ" },
    { code: "CTC", name: "การคิดอย่างมีวิจารณญาณ" },
    { code: "PRB", name: "การแก้ปัญหา" },
    { code: "CRT", name: "การคิดสร้างสรรค์" }
  ];
  const LEVELS = { 6: "ต่ำกว่า 7", 7: "7 เริ่มต้น", 8: "8 กำลังพัฒนา", 9: "9 สามารถ", 10: "10 เหนือความคาดหวัง" };
  const RUBRIC = [
    { 7: "แยกส่วนย่อยได้ 2–3 ส่วน บอกแยกกันโดยไม่อธิบายความเชื่อมโยง",
      8: "แยกได้ ≥ 4 ส่วน บอกความเชื่อมโยงแบบต่อกันเป็นลำดับ ตอบผลกระทบได้แต่ยังไม่มีเหตุผล",
      9: "แยกได้ ≥ 4 ส่วน อธิบายความเชื่อมโยงและชี้จุดคอขวดได้ ตอบว่าการเพิ่มส่วนอื่นไม่ช่วยเพราะคอขวดยังอยู่",
      10: "ทำได้ครบระดับ 9 และเห็นผลต่อเนื่องหลายทอด เช่น คอขวดย้ายไปจุดใหม่" },
    { 7: "เห็นด้วยหรือไม่เห็นด้วยตามความรู้สึก ไม่อ้างข้อมูล",
      8: "อ้างข้อมูลในตาราง 1 แถว แต่ยังแยกข้อมูลที่ไม่เกี่ยวข้องออกไม่ครบ",
      9: "ใช้ข้อมูลหลายแถวหักล้างข้อสรุป ตัดข้อมูลไม่เกี่ยวข้องได้ครบ และบอกรูปแบบพร้อมเหตุผล",
      10: "ทำได้ครบระดับ 9 และบอกข้อจำกัดของข้อมูล หรือข้อมูลที่ควรเก็บเพิ่ม" },
    { 7: "มีขั้นตอน แต่ไม่เรียงลำดับ หรือไม่มีเงื่อนไข",
      8: "ขั้นตอนเรียงลำดับ ≥ 5 ขั้น มีเงื่อนไข 1 จุด แต่ไม่บอกวิธีตรวจผล",
      9: "ขั้นตอนถูกต้อง มีเงื่อนไขตรงกับสาเหตุจริง และบอกวิธีวัดผลก่อน–หลังได้ชัด",
      10: "ทำได้ครบระดับ 9 และรองรับกรณีพิเศษ หรือเสนอทางเลือกสำรอง" },
    { 7: "เสนอแนวทางทั่วไป (เพิ่มคน ขยายเวลา) ไม่มี IPO",
      8: "ใช้เทคโนโลยี ระบุ IPO ได้บางส่วน มีข้อดีหรือข้อจำกัดอย่างใดอย่างหนึ่ง",
      9: "แนวทางแปลกใหม่และแก้ที่คอขวด ระบุ IPO ครบ ข้อดี 2 ข้อ ข้อจำกัด 1 ข้อ และบอกการต่อยอดเป็นโครงงาน",
      10: "ทำได้ครบระดับ 9 และผสานหลายแนวคิดอย่างเป็นไปได้จริง มีรายละเอียดพอเริ่มทำโครงงาน" }
  ];

  const tbl = (head, rows) => `<div class="table-wrap"><table class="hot-tbl"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
  const DAYS = ["ข้อมูลที่เก็บ", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์"];
  const SETS = {
    "ก": {
      title: "แถวยาวที่โรงอาหารช่วงพักกลางวัน",
      story: "โรงเรียนแห่งหนึ่งมีนักเรียนประมาณ 3,000 คน พักกลางวันพร้อมกันเวลา 12.00–12.50 น. โรงอาหารมีร้าน 10 ร้าน และจ่ายเงินด้วยบัตรนักเรียนที่ต้องเติมเงินที่จุดเติมเงิน 1 จุด นักเรียนหลายคนบ่นว่าต่อแถวนานจนกินข้าวไม่ทันและเข้าเรียนคาบบ่ายสาย สภานักเรียนเก็บข้อมูลไว้ 1 สัปดาห์ ดังนี้",
      table: tbl(DAYS, [
        ["เวลารอเฉลี่ยที่ร้านอาหาร (นาที)", 12, 11, 13, 12, 6],
        ["เวลารอเฉลี่ยที่จุดเติมเงิน (นาที)", 15, 9, 10, 9, 4],
        ["จำนวนนักเรียนที่มาโรงเรียน (คน)", "2,950", "2,960", "2,940", "2,955", "2,100"],
        ["เมนูที่ขายดีที่สุด", "ข้าวมันไก่", "ก๋วยเตี๋ยว", "ข้าวมันไก่", "ข้าวผัด", "ก๋วยเตี๋ยว"],
        ["อุณหภูมิภายนอกตอนเที่ยง (°C)", 34, 33, 35, 34, 33]
      ]),
      note: "วันศุกร์ ม.5 ไปทัศนศึกษาทั้งระดับ และวันจันทร์เป็นวันที่นักเรียนส่วนใหญ่เติมเงินสำหรับทั้งสัปดาห์",
      q: [
        "แยก \"ระบบการซื้ออาหารกลางวัน\" ออกเป็นส่วนย่อยอย่างน้อย 4 ส่วน แล้วอธิบายว่าแต่ละส่วนเชื่อมโยงกันอย่างไร จากนั้นตอบว่า ถ้าเพิ่มร้านอาหารอีก 3 ร้านแต่จุดเติมเงินยังมี 1 จุดเท่าเดิม ปัญหาการรอจะลดลงหรือไม่ เพราะเหตุใด",
        "เพื่อนคนหนึ่งสรุปว่า \"แถวยาวเพราะอากาศร้อน คนเลยอยากซื้อน้ำเย็นกันเยอะ\" ให้ประเมินข้อสรุปนี้โดยใช้ข้อมูลในตาราง พร้อมบอกว่าข้อมูลใดจำเป็นและข้อมูลใดไม่เกี่ยวข้องกับการแก้ปัญหานี้ และนักเรียนเห็นรูปแบบอะไรจากข้อมูล",
        "เขียนขั้นตอนการแก้ปัญหา (อัลกอริทึม) เป็นข้อ ๆ หรือเป็นรหัสลำลอง อย่างน้อย 5 ขั้น โดยมีเงื่อนไข (ถ้า…แล้ว…) อย่างน้อย 1 จุด และบอกวิธีตรวจว่าวิธีนี้ช่วยลดเวลารอได้จริง (จะวัดอะไร เทียบกับอะไร)",
        "เสนอแนวทางใหม่ 1 แนวทาง ที่ใช้เทคโนโลยีหรือระบบสมองกลฝังตัว (เช่น เซนเซอร์ จอแสดงผล แอปพลิเคชัน) เพื่อลดเวลารอ ระบุข้อมูลเข้า การประมวลผล และข้อมูลออก บอกข้อดี 2 ข้อ ข้อจำกัด 1 ข้อ และบอกว่าจะต่อยอดเป็นโครงงานได้อย่างไร"
      ]
    },
    "ข": {
      title: "รถจักรยานยนต์ติดหน้าประตูโรงเรียนช่วงเช้า",
      story: "โรงเรียนแห่งหนึ่งมีนักเรียนขับรถจักรยานยนต์มาเองประมาณ 800 คน ต้องเข้าประตูโรงเรียนช่วง 7.00–7.40 น. รถทุกคันต้องผ่านจุดตรวจสติกเกอร์และหมวกนิรภัยที่ประตู ซึ่งมีครูเวร 1 คน แล้วจึงเข้าไปหาที่จอดในลานจอดรถ นักเรียนหลายคนบ่นว่ารถติดยาวถึงถนนหน้าโรงเรียนจนเข้าแถวเคารพธงชาติไม่ทัน สภานักเรียนเก็บข้อมูลไว้ 1 สัปดาห์ ดังนี้",
      table: tbl(DAYS, [
        ["เวลารอเฉลี่ยในลานจอดรถ (นาที)", 4, 4, 5, 4, 3],
        ["เวลารอเฉลี่ยที่จุดตรวจหน้าประตู (นาที)", 16, 10, 11, 10, 5],
        ["จำนวนรถจักรยานยนต์ที่เข้าโรงเรียน (คัน)", 790, 805, 798, 802, 520],
        ["สีรถที่พบมากที่สุด", "ดำ", "แดง", "ดำ", "ดำ", "ขาว"],
        ["ปริมาณฝนช่วงเช้า (มม.)", 0, 12, 0, 15, 0]
      ]),
      note: "วันศุกร์ ม.6 ไปทัศนศึกษาทั้งระดับ และวันจันทร์ครูเวรตรวจสติกเกอร์และหมวกนิรภัยละเอียดทุกคันตามนโยบายต้นสัปดาห์",
      q: [
        "แยก \"ระบบการนำรถเข้าโรงเรียนช่วงเช้า\" ออกเป็นส่วนย่อยอย่างน้อย 4 ส่วน แล้วอธิบายว่าแต่ละส่วนเชื่อมโยงกันอย่างไร จากนั้นตอบว่า ถ้าขยายลานจอดรถให้จอดได้เพิ่มอีก 200 คันแต่จุดตรวจหน้าประตูยังมีครูเวร 1 คนเท่าเดิม ปัญหารถติดจะลดลงหรือไม่ เพราะเหตุใด",
        "เพื่อนคนหนึ่งสรุปว่า \"รถติดเพราะฝนตก ทุกคนเลยขับช้า\" ให้ประเมินข้อสรุปนี้โดยใช้ข้อมูลในตาราง พร้อมบอกว่าข้อมูลใดจำเป็นและข้อมูลใดไม่เกี่ยวข้องกับการแก้ปัญหานี้ และนักเรียนเห็นรูปแบบอะไรจากข้อมูล",
        "เขียนขั้นตอนการแก้ปัญหา (อัลกอริทึม) เป็นข้อ ๆ หรือเป็นรหัสลำลอง อย่างน้อย 5 ขั้น โดยมีเงื่อนไข (ถ้า…แล้ว…) อย่างน้อย 1 จุด และบอกวิธีตรวจว่าวิธีนี้ช่วยลดเวลารอได้จริง (จะวัดอะไร เทียบกับอะไร)",
        "เสนอแนวทางใหม่ 1 แนวทาง ที่ใช้เทคโนโลยีหรือระบบสมองกลฝังตัว (เช่น เซนเซอร์ จอแสดงผล แอปพลิเคชัน) เพื่อลดเวลารอ ระบุข้อมูลเข้า การประมวลผล และข้อมูลออก บอกข้อดี 2 ข้อ ข้อจำกัด 1 ข้อ และบอกว่าจะต่อยอดเป็นโครงงานได้อย่างไร"
      ]
    }
  };
  const MIN_CHARS = 30, MAX_CHARS = 1500;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const student = () => { try { return window.StudentStore && window.StudentStore.getActiveStudent(); } catch (_) { return null; } };
  const isGuest = (st) => !st || !window.StudentStore || st.id === window.StudentStore.GUEST_ID;
  const teacherSess = () => { try { const t = window.SheetsSync && window.SheetsSync.getTeacherSession && window.SheetsSync.getTeacherSession(); return t && (t.role === "teacher" || t.role === "admin") ? t : null; } catch (_) { return null; } };
  /** ชุดของนักเรียน: เลขที่คี่ ก่อน=ก หลัง=ข · เลขที่คู่ ก่อน=ข หลัง=ก */
  function setFor(st, kind) {
    const no = parseInt(String((st && st.no) || "").replace(/\D/g, ""), 10);
    const odd = isNaN(no) ? true : no % 2 === 1;
    return (kind === "pre") === odd ? "ก" : "ข";
  }
  const KEY = "ct_m4_hot_v1";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) { return {}; } };
  const save = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (_) {} };
  const recOf = (st, unit, kind) => { const a = load(); return ((a[st.id] || {})[unit] || {})[kind] || null; };
  function setRec(st, unit, kind, val) {
    const a = load();
    a[st.id] = a[st.id] || {}; a[st.id][unit] = a[st.id][unit] || {};
    a[st.id][unit][kind] = Object.assign(a[st.id][unit][kind] || {}, val);
    save(a);
  }

  function scenarioHtml(S, setName) {
    return `<div class="hot-scn"><div class="hot-scn-tag">ชุด ${setName}</div>
      <h3>สถานการณ์: ${esc(S.title)}</h3><p>${esc(S.story)}</p>${S.table}
      <p class="hot-note"><b>หมายเหตุ:</b> ${esc(S.note)}</p></div>`;
  }

  /* ---------- ครู: ดูตัวอย่างทั้ง 2 ชุด + รูบริก (ไม่บันทึก) ---------- */
  function renderTeacher(el, unit, kind) {
    let cur = "ก";
    const draw = () => {
      const S = SETS[cur];
      el.innerHTML = `<div class="callout">โหมดครู: ดูตัวอย่างแบบวัดและรูบริก (ไม่บันทึก) · นักเรียนจะเห็นเมนูนี้เมื่อครูเปิดให้ห้องของตน ที่ <a href="teacher-dashboard.html#hot">หน้าครู → แบบวัดการคิดขั้นสูง</a> · เลขที่คี่ทำ${kind === "pre" ? "ชุด ก" : "ชุด ข"} เลขที่คู่ทำ${kind === "pre" ? "ชุด ข" : "ชุด ก"}</div>
        <div class="hot-tabs" role="tablist">${["ก", "ข"].map((k) => `<button type="button" class="btn btn-sm ${k === cur ? "btn-primary" : "btn-outline"}" data-set="${k}">ชุด ${k}</button>`).join(" ")}</div>
        ${scenarioHtml(S, cur)}
        ${S.q.map((q, i) => `<div class="quiz-question hot-q"><div class="quiz-q-title">ข้อ ${i + 1}. ${esc(q)}</div>
          <details class="hot-rub"><summary>รูบริก ${DIMS[i].code} ${DIMS[i].name}</summary><ul>${[7, 8, 9, 10].map((l) => `<li><b>ระดับ ${LEVELS[l]}:</b> ${esc(RUBRIC[i][l])}</li>`).join("")}</ul></details></div>`).join("")}`;
      el.querySelectorAll("[data-set]").forEach((b) => b.addEventListener("click", () => { cur = b.getAttribute("data-set"); draw(); }));
    };
    draw();
  }

  /* ---------- นักเรียน ---------- */
  function renderStudent(el, unit, kind) {
    const st = student();
    const label = kind === "pre" ? "ก่อนเรียน" : "หลังเรียน";
    if (isGuest(st)) { el.innerHTML = `<div class="callout">กรุณาเข้าสู่ระบบด้วยบัญชีนักเรียนก่อนทำแบบวัด</div>`; return; }
    const setName = setFor(st, kind);
    const S = SETS[setName];
    const draftKey = `ct_m4_hot_draft_${st.id}_${unit}_${kind}`;
    let draft = {}; try { draft = JSON.parse(localStorage.getItem(draftKey) || "{}") || {}; } catch (_) {}
    draft.a = draft.a || ["", "", "", ""]; draft.pastes = draft.pastes || 0; draft.start = draft.start || 0;
    const saveDraft = () => { try { localStorage.setItem(draftKey, JSON.stringify(draft)); } catch (_) {} };
    let server = null;

    const doneHtml = (rec) => {
      const lv = rec && rec.lv && rec.lv.some((x) => x != null) ? rec.lv : null;
      return `<div class="pp-done"><div class="pp-big">✓</div><div><b>ส่งแบบวัด${label}แล้ว</b>${rec && rec.at ? ` เมื่อ ${esc(new Date(rec.at).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}` : ""} (ชุด ${esc((rec && rec.set) || setName)})<br>
        ${lv ? "ครูประเมินแล้ว ผลรายด้านอยู่ด้านล่าง" : "ครูจะอ่านคำตอบและประเมินระดับการคิดของนักเรียนภายหลัง"}</div></div>
        ${lv ? `<div class="table-wrap"><table class="hot-tbl"><thead><tr><th>ด้าน</th><th>ระดับ</th></tr></thead><tbody>${DIMS.map((d, i) => `<tr><td>${d.name} (${d.code})</td><td>${lv[i] == null ? "–" : esc(LEVELS[lv[i]] || lv[i])}</td></tr>`).join("")}</tbody></table></div>${rec.note ? `<p class="hot-note"><b>ข้อเสนอแนะจากครู:</b> ${esc(rec.note)}</p>` : ""}` : ""}`;
    };

    const draw = () => {
      const local = recOf(st, unit, kind);
      const done = (server && server[kind]) || (local && local.at ? local : null);
      if (done) { el.innerHTML = doneHtml(Object.assign({}, local || {}, (server && server[kind]) || {})); return; }
      const open = window.CTHotGate && window.CTHotGate.open(`${unit}|${kind}`);
      if (!open) {
        el.innerHTML = `<div class="callout">🔒 ครูยังไม่เปิดแบบวัด${label}ให้ห้อง ${esc(st.room || "")} · กรุณารอสัญญาณจากครู แล้วกดปุ่มด้านล่าง</div>
          <p><button type="button" class="btn btn-outline btn-sm hot-recheck">ตรวจสอบอีกครั้ง</button></p>`;
        el.querySelector(".hot-recheck").addEventListener("click", async () => { if (window.CTHotGate) await window.CTHotGate.refresh(); draw(); });
        return;
      }
      if (!draft.start) { draft.start = Date.now(); saveDraft(); }
      el.innerHTML = `<div class="ig-steps-wrap"><ol class="ig-steps">
          <li><b>ทำด้วยตนเอง</b>ไม่ใช้ AI ไม่คัดลอกจากเพื่อนหรืออินเทอร์เน็ต ไม่มีคำตอบถูกผิดตายตัว</li>
          <li><b>อธิบายเหตุผล</b>ยิ่งอธิบายและอ้างข้อมูลในตารางชัดเจน ยิ่งแสดงการคิดได้ดี</li>
          <li><b>ส่งได้ครั้งเดียว</b>ระบบบันทึกร่างไว้ในเครื่องให้อัตโนมัติ ตรวจให้ครบก่อนกดส่ง</li></ol></div>
        ${scenarioHtml(S, setName)}
        ${S.q.map((q, i) => `<div class="quiz-question hot-q"><div class="quiz-q-title">ข้อ ${i + 1}. ${esc(q)}</div>
          <textarea class="hot-ans" data-i="${i}" rows="6" maxlength="${MAX_CHARS}" placeholder="พิมพ์คำตอบของนักเรียน…">${esc(draft.a[i])}</textarea>
          <div class="hot-count" data-c="${i}"></div></div>`).join("")}
        <div class="quiz-result-banner hot-msg" role="status" aria-live="polite"></div>
        <div class="quiz-actions"><button type="button" class="btn btn-primary hot-submit">ส่งคำตอบ (ส่งได้ครั้งเดียว)</button></div>`;
      const count = (i) => { const n = draft.a[i].trim().length; const c = el.querySelector(`[data-c="${i}"]`); c.textContent = `${n} ตัวอักษร${n < MIN_CHARS ? ` · อย่างน้อย ${MIN_CHARS}` : ""}`; c.classList.toggle("short", n < MIN_CHARS); };
      el.querySelectorAll(".hot-ans").forEach((ta) => {
        const i = +ta.getAttribute("data-i");
        count(i);
        ta.addEventListener("input", () => { draft.a[i] = ta.value; saveDraft(); count(i); });
        ta.addEventListener("paste", (e) => {
          const t = (e.clipboardData && e.clipboardData.getData("text")) || "";
          if (t.length >= 40) { draft.pastes++; saveDraft(); const m = el.querySelector(".hot-msg"); m.className = "quiz-result-banner show review hot-msg"; m.textContent = "ระบบบันทึกว่ามีการวางข้อความ แบบวัดนี้ต้องการความคิดของนักเรียนเอง กรุณาเขียนด้วยคำของตนเอง"; }
        });
      });
      el.querySelector(".hot-submit").addEventListener("click", async () => {
        const msg = el.querySelector(".hot-msg");
        const short = draft.a.map((a, i) => (a.trim().length < MIN_CHARS ? i + 1 : 0)).filter(Boolean);
        if (short.length) { msg.className = "quiz-result-banner show review hot-msg"; msg.textContent = `กรุณาตอบให้ครบและอธิบายให้มากขึ้น ข้อ ${short.join(", ")} (อย่างน้อย ${MIN_CHARS} ตัวอักษร)`; return; }
        if (!confirm("ยืนยันส่งคำตอบ? แบบวัดนี้ส่งได้ครั้งเดียว")) return;
        const minutes = Math.max(1, Math.round((Date.now() - (draft.start || Date.now())) / 60000));
        const at = new Date().toISOString();
        if (window.SheetsSync && window.SheetsSync.logHot) await window.SheetsSync.logHot({ unit, kind, set: setName, answers: draft.a.map((a) => a.trim()), pastes: draft.pastes, minutes });
        setRec(st, unit, kind, { set: setName, at });
        try { localStorage.removeItem(draftKey); } catch (_) {}
        draw();
      });
    };
    draw();
    window.addEventListener("ct:hotgate", draw);
    // สถานะจากชีต (กันทำซ้ำข้ามเครื่อง + ดูระดับที่ครูประเมิน)
    if (window.SheetsSync && window.SheetsSync.apiGet && st.email) {
      window.SheetsSync.apiGet("hotStatus", { email: st.email }).then((d) => {
        if (d && d.ok && d.units && d.units[unit]) { server = d.units[unit]; draw(); }
      });
    }
  }

  function init() {
    document.querySelectorAll("#hot-test[data-unit]").forEach((el) => {
      const unit = el.getAttribute("data-unit"), kind = el.getAttribute("data-kind") === "post" ? "post" : "pre";
      if (teacherSess()) renderTeacher(el, unit, kind); else renderStudent(el, unit, kind);
    });
  }
  window.HotTest = { SETS, DIMS, LEVELS, RUBRIC, setFor };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
