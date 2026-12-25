/* กล่อง "✍️ ลองคิด" หน่วยที่ 1 (1.3–1.6): ช่องตอบ + ตรวจอัตโนมัติ + ข้อคิดเห็น
 * ตรวจด้วยเกณฑ์ประเด็นสำคัญ (คำสำคัญหลายแบบต่อประเด็น) ในเครื่องนักเรียน ทันที ไม่ต้องต่อเน็ต
 * ผล 3 ระดับ: ถูกต้อง ตรงประเด็น / ตรงประเด็นบางส่วน / ควรปรับปรุงแก้ไข
 * ตัวอย่างคำตอบเปิดดูได้หลังกดตรวจแล้วอย่างน้อย 1 ครั้ง
 * คำตอบล่าสุดเก็บใน localStorage ct_m4_try_v1 แยกตามนักเรียน
 * หน้าไหนใช้ข้อใด ดูจาก data-checklist-id ของหน้า (u1-c5 1.3, u1-c3 1.4, u1-c6 1.5, u1-c7 1.6)
 */
(function () {
  "use strict";

  const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  const has = (text, words) => words.some((w) => (w instanceof RegExp ? w.test(text) : text.includes(w)));
  const countHits = (text, words) => words.filter((w) => (w instanceof RegExp ? w.test(text) : text.includes(w))).length;
  // นับจำนวนส่วนย่อยที่เขียน: บรรทัด, ข้อ 1) 2), ลูกศร, จุลภาค
  const parts = (raw) => {
    const s = String(raw || "");
    const byLine = s.split(/\n+/).filter((l) => l.trim().length > 1).length;
    const byNum = (s.match(/(^|\s|\()\d+\s*[).\.]/g) || []).length;
    const bySep = s.split(/[,，、→\->]+|\s-\s/).filter((l) => l.trim().length > 1).length;
    return Math.max(byLine, byNum, bySep);
  };
  const looksJunk = (raw) => {
    const s = String(raw || "").replace(/\s/g, "");
    if (s.length < 6) return true;
    if (/(.)\1{5,}/.test(s)) return true;
    return new Set(s).size < 4;
  };

  const SUBJECTS = ["คณิต", "วิทย", "ไทย", "อังกฤษ", "สังคม", "ฟิสิกส์", "เคมี", "ชีว", "ประวัติ", "คอม", "วิทยาการคำนวณ", "ภาษา", "สุขศึกษา", "พละ", "ศิลปะ", "การงาน", "ดนตรี", "จีน", "ญี่ปุ่น", "math", "english", "science"];

  /* แต่ละข้อ: fields = ช่องตอบ, checks = ประเด็นสำคัญ (ok(answers) → true/false, hint เมื่อยังไม่ผ่าน) */
  const TASKS = {
    "u1-c5": {
      fields: [{ id: "a", label: "คำตอบของฉัน (เขียนเป็นข้อ ๆ หรือขึ้นบรรทัดใหม่ทีละส่วน)", rows: 6, ph: "เช่น 1) …\n2) …\n3) …" }],
      checks: [
        { name: "ย่อยออกเป็นส่วนย่อยหลายส่วน (อย่างน้อย 3 ส่วน)", ok: (a) => parts(a.a) >= 3, hint: "ลองเขียนแยกเป็นข้อ ๆ อย่างน้อย 3 ข้อ แต่ละข้อเป็นงานที่ลงมือทำได้ทันที" },
        { name: "แยกตามวิชาที่ต้องสอบ", ok: (a) => countHits(norm(a.a), SUBJECTS) >= 2 || has(norm(a.a), ["แต่ละวิชา", "ทุกวิชา", "5 วิชา", "ห้าวิชา", "รายวิชา"]), hint: "ปัญหามี 5 วิชา ลองแยกงานตามวิชา เช่น คณิตศาสตร์ วิทยาศาสตร์ ภาษาอังกฤษ" },
        { name: "บอกขั้นตอนการเตรียมตัวที่ทำได้จริง", ok: (a) => countHits(norm(a.a), ["ทบทวน", "อ่าน", "สรุป", "แบบฝึก", "โจทย์", "ข้อสอบเก่า", "ท่อง", "จด", "ถามครู", "ติว", "ฝึกทำ", "รวบรวม", "บทที่", "สูตร", "ศัพท์"]) >= 2, hint: "ในแต่ละวิชาจะทำอะไรบ้าง เช่น รวบรวมบทที่ออกสอบ ทบทวนสูตร ทำแบบฝึก ทำข้อสอบเก่า" },
        { name: "จัดเวลาหรือตารางให้ทันใน 2 สัปดาห์", ok: (a) => has(norm(a.a), ["ตาราง", "วันละ", "ต่อวัน", "สัปดาห์", "14 วัน", "ชั่วโมง", "เวลา", "กำหนด", "แผน", "วันที่", "วันจันทร์", "เสาร์", "อาทิตย์", /\d+\s*วัน/]), hint: "มีเวลา 2 สัปดาห์ ลองบอกด้วยว่าจะแบ่งเวลาอย่างไร เช่น ทำตาราง 14 วัน วันละ 2 วิชา" },
      ],
      pass: 4, partial: 2,
    },
    "u1-c3": {
      fields: [
        { id: "keep", label: "ข้อมูลที่ต้องคงไว้", rows: 2, ph: "เช่น …" },
        { id: "cut", label: "ข้อมูลที่ตัดออกได้", rows: 2, ph: "เช่น …" },
        { id: "why", label: "เหตุผลที่ตัดออก", rows: 2, ph: "เพราะ …" },
      ],
      checks: [
        { name: "คงคะแนนเก็บและคะแนนสอบไว้", ok: (a) => has(norm(a.keep), ["คะแนนเก็บ", "เก็บคะแนน", "คะแนนระหว่างภาค"]) && has(norm(a.keep), ["คะแนนสอบ", "สอบ"]), hint: "การคิดเกรดต้องใช้คะแนนอะไรบ้าง? ทั้งคะแนนเก็บและคะแนนสอบต้องคงไว้" },
        { name: "คงเกณฑ์ช่วงคะแนนของแต่ละเกรดไว้", ok: (a) => has(norm(a.keep), ["เกณฑ์", "ช่วงคะแนน", "ช่วง"]), hint: "ถ้าไม่มีเกณฑ์ช่วงคะแนน โปรแกรมจะรู้ได้อย่างไรว่าคะแนนนี้ได้เกรดอะไร" },
        { name: "คงชื่อหรือรหัสนักเรียนไว้", ok: (a) => has(norm(a.keep), ["ชื่อ", "รหัส", "เลขที่", "เลขประจำตัว"]), hint: "ผลเกรดต้องบอกได้ว่าเป็นของนักเรียนคนใด จึงต้องมีชื่อหรือรหัสนักเรียน" },
        { name: "ตัดสีปากกาและที่นั่งสอบออก", ok: (a) => has(norm(a.cut), ["สีปากกา", "ปากกา"]) && has(norm(a.cut), ["ที่นั่ง"]) && !has(norm(a.keep), ["ปากกา", "ที่นั่ง"]), hint: "ข้อมูลใดไม่มีผลต่อการคิดเกรดเลย? (ดูสีปากกาและที่นั่งสอบ)" },
        { name: "ให้เหตุผลว่าไม่มีผลต่อการคิดเกรด", ok: (a) => has(norm(a.why), ["ไม่มีผล", "ไม่เกี่ยว", "ไม่จำเป็น", "ไม่ได้ใช้", "ไม่ใช้", "ไม่ส่งผล", "ไม่ช่วย", "ไม่ต้องใช้", "ไม่มีความสำคัญ", "ไม่สำคัญ"]), hint: "อธิบายว่าข้อมูลที่ตัดออก ไม่ส่งผลต่อการคิดเกรดอย่างไร" },
      ],
      pass: 5, partial: 3,
    },
    "u1-c6": {
      fields: [
        { id: "q1", label: "(1) จำนวนถัดไปคือ … เพราะ …", rows: 2, ph: "จำนวนถัดไปคือ … เพราะ …" },
        { id: "q2", label: "(2) ควรจัดรอบเก็บขยะอย่างไร", rows: 3, ph: "ถังหน้าโรงอาหาร … / ถังหน้าห้องสมุด …" },
      ],
      groups: [
        { title: "ข้อ (1) ลำดับจำนวน", checks: [0, 1] },
        { title: "ข้อ (2) รอบเก็บขยะ", checks: [2, 3, 4] },
      ],
      checks: [
        { name: "ตอบจำนวนถัดไปถูกต้อง (19)", ok: (a) => /(^|[^0-9])19([^0-9]|$)/.test(a.q1) || has(norm(a.q1), ["สิบเก้า"]), hint: "ดูว่าแต่ละจำนวนห่างกันเท่าไร 3 → 7 → 11 → 15 → ?" },
        { name: "บอกรูปแบบว่าเพิ่มทีละ 4", ok: (a) => has(norm(a.q1), ["ทีละ 4", "ทีละสี่", "+4", "+ 4", "บวก 4", "บวกสี่", "เพิ่ม 4", "เพิ่มขึ้น 4", "ห่างกัน 4", "ต่างกัน 4", "ครั้งละ 4"]), hint: "อธิบายรูปแบบที่พบด้วย เช่น เพิ่มขึ้นครั้งละเท่าไร" },
        { name: "ถังหน้าโรงอาหาร: เก็บทุกวัน", ok: (a) => has(norm(a.q2), ["โรงอาหาร"]) && has(norm(a.q2), ["ทุกวัน", "วันละ", "ทุก ๆ วัน", "ทุกๆวัน", "รายวัน"]), hint: "ถังหน้าโรงอาหารเต็มบ่อยแค่ไหน ควรเก็บถี่เท่าใด" },
        { name: "ถังหน้าโรงอาหาร: กำหนดเวลาตามรูปแบบ 12:40 น.", ok: (a) => has(norm(a.q2), ["12:40", "12.40", "เที่ยง", "พักกลางวัน", "หลังอาหาร", "ก่อนเต็ม", /1[23][:.]\d\d/]), hint: "รู้ว่าเต็มเวลา 12:40 น. ทุกวัน ลองระบุเวลาเก็บให้สอดคล้อง (ก่อนหรือหลังเวลานั้น)" },
        { name: "ถังหน้าห้องสมุด: เก็บวันศุกร์", ok: (a) => has(norm(a.q2), ["ห้องสมุด"]) && has(norm(a.q2), ["ศุกร์", "สัปดาห์ละ", "อาทิตย์ละ"]), hint: "ถังหน้าห้องสมุดเต็มเมื่อไร ควรเก็บวันไหน" },
      ],
      pass: 5, partial: 3,
    },
    "u1-c7": {
      fields: [{ id: "a", label: "อัลกอริทึมของฉัน (เขียนเป็นขั้นตอน 1) 2) 3) …)", rows: 7, ph: "1) …\n2) ถ้า … ให้ … มิฉะนั้น …\n3) …" }],
      checks: [
        { name: "เขียนเป็นลำดับขั้นตอน (อย่างน้อย 3 ขั้น)", ok: (a) => parts(a.a) >= 3, hint: "เขียนแยกเป็นขั้นตอน 1) 2) 3) ให้เห็นลำดับการทำงานก่อนหลัง" },
        { name: "มีการรับข้อมูลเข้า: อ่านค่าความชื้นดิน", ok: (a) => has(norm(a.a), ["ความชื้น"]) && has(norm(a.a), ["อ่าน", "วัด", "ตรวจ", "รับค่า", "เช็ค", "เช็ก", "input", "เซนเซอร์"]), hint: "ขั้นแรกระบบต้องรู้อะไรก่อน? ลองเขียนขั้น \"อ่านค่าความชื้นดินจากเซนเซอร์\"" },
        { name: "มีเงื่อนไขที่ชัดเจน (ถ้า … เกณฑ์ …)", ok: (a) => has(norm(a.a), ["ถ้า", "หาก", "if", "กรณี"]) && has(norm(a.a), [/\d/, "ต่ำ", "น้อยกว่า", "แห้ง", "มากกว่า", "<", ">"]), hint: "ใช้คำว่า \"ถ้า\" พร้อมเกณฑ์ที่วัดได้ เช่น ถ้าความชื้นต่ำกว่า 40% …" },
        { name: "บอกการทำงานทั้งเมื่อเงื่อนไขจริงและไม่จริง", ok: (a) => has(norm(a.a), ["เปิด", "รด", "ปั๊ม"]) && has(norm(a.a), ["ปิด", "หยุด", "มิฉะนั้น", "ไม่ต้อง", "ไม่รด", "else", "นอกจากนั้น", "ไม่เช่นนั้น"]), hint: "บอกให้ครบว่าดินแห้งจะทำอะไร (เปิดปั๊ม) และเมื่อไรจะปิดปั๊มหรือไม่ต้องรด" },
        { name: "มีการวนซ้ำ", ok: (a) => has(norm(a.a), ["วน", "ซ้ำ", "กลับไป", "ย้อนกลับ", "ทุก ๆ", "ทุกๆ", "ทุก ", "ตลอด", "loop", "repeat", "เรื่อย ๆ", "เรื่อยๆ"]), hint: "ระบบต้องตรวจซ้ำเรื่อย ๆ ลองเพิ่มขั้น \"รอ … แล้วกลับไปขั้นที่ 1\"" },
      ],
      pass: 5, partial: 3,
    },
  };

  const VERDICT = {
    pass: { cls: "ok", icon: "✅", title: "ถูกต้อง ตรงประเด็น", msg: "ครบทุกประเด็นสำคัญ เยี่ยมมาก! ลองเปิดดูตัวอย่างคำตอบเพื่อเทียบวิธีคิดได้" },
    partial: { cls: "mid", icon: "🟡", title: "ตรงประเด็นบางส่วน", msg: "มาถูกทางแล้ว เพิ่มประเด็นที่ยังขาดตามคำแนะนำด้านล่าง แล้วกดตรวจอีกครั้ง" },
    fix: { cls: "fix", icon: "✏️", title: "ควรปรับปรุงแก้ไข", msg: "ยังขาดประเด็นสำคัญหลายข้อ อ่านคำแนะนำด้านล่าง แก้คำตอบ แล้วกดตรวจอีกครั้ง" },
  };

  const KEY = "ct_m4_try_v1";
  const who = () => {
    try { const s = window.StudentStore && window.StudentStore.getActiveStudent(); return (s && (s.id || s.studentId || s.email)) || "guest"; } catch (_) { return "guest"; }
  };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) { return {}; } };
  // บันทึกผลล่าสุด + จำนวนครั้ง แยกตามข้อย่อย (part "all" หรือ "1","2" สำหรับข้อที่มีหลายข้อย่อย)
  const save = (taskId, answers, partLevels) => {
    try {
      const all = load(); const u = who(); all[u] = all[u] || {};
      const rec = all[u][taskId] || { parts: {} };
      rec.answers = answers; rec.parts = rec.parts || {};
      const at = new Date().toISOString();
      Object.keys(partLevels).forEach((p) => {
        const old = rec.parts[p] || { attempts: 0 };
        rec.parts[p] = { verdict: partLevels[p], attempts: (old.attempts || 0) + 1, at };
      });
      all[u][taskId] = rec;
      localStorage.setItem(KEY, JSON.stringify(all));
      return rec;
    } catch (_) { return null; }
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function grade(task, answers) {
    const empty = task.fields.filter((f) => !String(answers[f.id] || "").trim());
    if (empty.length === task.fields.length) return { error: "พิมพ์คำตอบก่อนกดตรวจนะ" };
    if (task.fields.every((f) => looksJunk(answers[f.id]))) return { error: "คำตอบสั้นหรือยังไม่เป็นข้อความ ลองเขียนอธิบายให้ชัดเจนขึ้น" };
    const res = task.checks.map((c) => ({ name: c.name, hint: c.hint, ok: !!c.ok(answers) }));
    const n = res.filter((r) => r.ok).length;
    const level = n >= task.pass ? "pass" : n >= task.partial ? "partial" : "fix";
    return { res, n, total: res.length, level };
  }

  const LEVEL_TH = { pass: "ถูกต้อง ตรงประเด็น", partial: "ตรงประเด็นบางส่วน", fix: "ควรปรับปรุงแก้ไข" };
  function groupLevel(sub) { return sub.every((r) => r.ok) ? "pass" : sub.some((r) => r.ok) ? "partial" : "fix"; }
  function partLevels(task, g) {
    if (!task.groups) return { all: g.level };
    const o = {};
    task.groups.forEach((gr, i) => { o[String(i + 1)] = groupLevel(gr.checks.map((k) => g.res[k])); });
    return o;
  }

  function resultHtml(task, g) {
    if (g.error) return `<div class="tc-result tc-fix"><b>⚠️ ${esc(g.error)}</b></div>`;
    const v = VERDICT[g.level];
    const row = (r) => `<li class="${r.ok ? "tc-y" : "tc-n"}"><span>${r.ok ? "✓" : "✗"}</span><div><b>${esc(r.name)}</b>${r.ok ? "" : `<div class="tc-hint">💡 ${esc(r.hint)}</div>`}</div></li>`;
    let list;
    if (task.groups) {
      list = task.groups.map((gr) => {
        const sub = gr.checks.map((i) => g.res[i]);
        return `<div class="tc-group"><div class="tc-gtitle">${esc(gr.title)} · ${LEVEL_TH[groupLevel(sub)]}</div><ul class="tc-list">${sub.map(row).join("")}</ul></div>`;
      }).join("");
    } else list = `<ul class="tc-list">${g.res.map(row).join("")}</ul>`;
    return `<div class="tc-result tc-${v.cls}" role="status">
      <div class="tc-verdict"><span class="tc-vicon">${v.icon}</span><div><b>${v.title}</b> <span class="tc-score">ครบ ${g.n}/${g.total} ประเด็น</span><div class="tc-msg">${v.msg}</div></div></div>
      <div class="tc-fb-title">ข้อคิดเห็นรายประเด็น</div>${list}</div>`;
  }

  function enhance(box, taskId) {
    const task = TASKS[taskId];
    if (!task || box.dataset.tcReady) return;
    box.dataset.tcReady = "1";
    const details = box.querySelector("details");
    const prev = ((load()[who()] || {})[taskId]) || null;
    const form = document.createElement("div");
    form.className = "tc-form";
    form.innerHTML = task.fields.map((f) => `<label class="tc-field"><span>${esc(f.label)}</span><textarea rows="${f.rows}" data-f="${f.id}" placeholder="${esc(f.ph || "")}" maxlength="1200"></textarea></label>`).join("") +
      `<div class="tc-actions"><button type="button" class="btn btn-primary tc-check">ตรวจคำตอบ</button><span class="tc-note">ระบบตรวจประเด็นสำคัญให้ทันที แก้แล้วตรวจซ้ำได้ไม่จำกัด</span></div><div class="tc-out"></div>`;
    if (details) box.insertBefore(form, details); else box.appendChild(form);
    const out = form.querySelector(".tc-out");
    const tas = form.querySelectorAll("textarea");
    if (prev && prev.answers) tas.forEach((t) => { t.value = prev.answers[t.dataset.f] || ""; });
    // ซ่อนตัวอย่างคำตอบจนกว่าจะตรวจอย่างน้อย 1 ครั้ง
    let lockNote = null;
    const lockDetails = (locked) => {
      if (!details) return;
      details.hidden = locked;
      if (locked && !lockNote) { lockNote = document.createElement("div"); lockNote.className = "tc-lock"; lockNote.textContent = "🔒 ตัวอย่างคำตอบจะเปิดให้ดูหลังจากกด \"ตรวจคำตอบ\" แล้ว"; details.after(lockNote); }
      if (!locked && lockNote) { lockNote.remove(); lockNote = null; }
    };
    lockDetails(!prev);
    const run = (silent) => {
      const answers = {};
      tas.forEach((t) => { answers[t.dataset.f] = t.value; });
      const g = grade(task, answers);
      out.innerHTML = resultHtml(task, g);
      if (g.error) return;
      lockDetails(false);
      if (silent) return;
      const levels = partLevels(task, g);
      const rec = save(taskId, answers, levels);
      // ส่งร่องรอยลงชีต (แท็บ Try_Logs) แยกแถวตามข้อย่อย
      if (window.SheetsSync && window.SheetsSync.logTryAttempt) {
        const lesson = (STRIP.find((x) => x.task === taskId) || {}).lesson || "";
        Object.keys(levels).forEach((p) => {
          const idx = task.groups ? task.groups[+p - 1].checks : g.res.map((_, i) => i);
          const fields = task.groups ? [task.fields[+p - 1]] : task.fields;
          window.SheetsSync.logTryAttempt({
            lesson, task: taskId, part: p,
            answer: fields.map((f) => (task.fields.length > 1 ? f.label + ": " : "") + (answers[f.id] || "")).join("\n"),
            verdict: LEVEL_TH[levels[p]],
            passed: idx.filter((i) => g.res[i].ok).map((i) => g.res[i].name).join(" | "),
            missing: idx.filter((i) => !g.res[i].ok).map((i) => g.res[i].name).join(" | "),
            attempt: rec && rec.parts[p] ? rec.parts[p].attempts : 1,
          });
        });
      }
      renderStrips();
    };
    form.querySelector(".tc-check").addEventListener("click", () => run(false));
    if (prev && prev.answers) run(true);
  }

  /* ---------- แถบร่องรอยกิจกรรม หน่วยที่ 1 (1.3–1.6) ---------- */
  const STRIP = [
    { lesson: "1.3", name: "แยกย่อยปัญหา", page: "unit1-3-decomposition.html", task: "u1-c5", parts: [["all", "ลองคิด"]] },
    { lesson: "1.4", name: "นามธรรม", page: "unit1-4-abstraction.html", task: "u1-c3", parts: [["all", "ลองคิด"]] },
    { lesson: "1.5", name: "รูปแบบ", page: "unit1-5-pattern-recognition.html", task: "u1-c6", parts: [["1", "ลองคิด ข้อ 1"], ["2", "ลองคิด ข้อ 2"]] },
    { lesson: "1.6", name: "อัลกอริทึม", page: "unit1-6-algorithm.html", task: "u1-c7", parts: [["all", "ลองคิด"]] },
  ];
  let serverItems = {};
  function partState(task, p) {
    const local = (((load()[who()] || {})[task] || {}).parts || {})[p];
    const srv = serverItems[task + "|" + p];
    if (!local && !srv) return null;
    if (!srv) return local;
    const lvl = { "ถูกต้อง ตรงประเด็น": "pass", "ตรงประเด็นบางส่วน": "partial", "ควรปรับปรุงแก้ไข": "fix" }[srv.verdict] || "fix";
    if (!local) return { verdict: lvl, attempts: srv.attempts, at: srv.at };
    return (srv.at > local.at) ? { verdict: lvl, attempts: Math.max(srv.attempts, local.attempts), at: srv.at } : { verdict: local.verdict, attempts: Math.max(srv.attempts, local.attempts), at: local.at };
  }
  function quizState(task) {
    try {
      const st = window.StudentStore && window.StudentStore.getActiveStudent();
      const r = st && st.checklist && st.checklist[task];
      if (!r) return null;
      return { verdict: r.passed ? "qpass" : "qfail", score: r.score };
    } catch (_) { return null; }
  }
  const fmt = (iso) => { try { return new Date(iso).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (_) { return ""; } };
  function stripHtml(curTask) {
    let done = 0, total = 0;
    const cards = STRIP.map((it) => {
      const segs = it.parts.map(([p, label]) => {
        total++;
        const s = partState(it.task, p);
        if (s) done++;
        const cls = s ? "ts-" + s.verdict : "ts-none";
        const txt = s ? `${LEVEL_TH[s.verdict]} · ${s.attempts} ครั้ง` : "ยังไม่ได้ทำ";
        return `<a class="ts-seg ${cls}" href="${it.page}#try" title="${esc(label + ": " + txt + (s && s.at ? " (ล่าสุด " + fmt(s.at) + ")" : ""))}"><span class="ts-lbl">${esc(label)}</span><span class="ts-val">${esc(txt)}</span></a>`;
      });
      total++;
      const q = quizState(it.task);
      if (q) done++;
      segs.push(`<a class="ts-seg ${q ? "ts-" + q.verdict : "ts-none"}" href="${it.page}#subtopic-quiz"><span class="ts-lbl">ประเมินความเข้าใจ</span><span class="ts-val">${q ? (q.verdict === "qpass" ? "ผ่าน" : "ยังไม่ผ่าน") + (q.score != null ? ` · ${q.score}/5` : "") : "ยังไม่ได้ทำ"}</span></a>`);
      return `<div class="ts-card${it.task === curTask ? " ts-here" : ""}"><div class="ts-head"><b>${it.lesson}</b> ${esc(it.name)}${it.task === curTask ? ' <span class="ts-badge">หน้านี้</span>' : ""}</div><div class="ts-segs">${segs.join("")}</div></div>`;
    }).join("");
    const pct = total ? Math.round((done / total) * 100) : 0;
    return `<div class="ts-top"><b>👣 ร่องรอยการทำกิจกรรม หน่วยที่ 1</b><span class="ts-count">ทำแล้ว ${done}/${total} กิจกรรม</span></div>
      <div class="ts-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
      <div class="ts-grid">${cards}</div>
      <div class="ts-legend"><span class="ts-dot ts-pass"></span>ถูกต้อง ตรงประเด็น / ผ่าน <span class="ts-dot ts-partial"></span>ตรงประเด็นบางส่วน <span class="ts-dot ts-fix"></span>ควรปรับปรุงแก้ไข / ยังไม่ผ่าน <span class="ts-dot ts-none"></span>ยังไม่ได้ทำ</div>`;
  }
  let curTaskId = null;
  function renderStrips() {
    document.querySelectorAll(".try-strip").forEach((el) => { el.innerHTML = stripHtml(curTaskId); });
  }
  async function syncServer() {
    try {
      const st = window.StudentStore && window.StudentStore.getActiveStudent();
      if (!st || !st.email || !window.SheetsSync || !window.SheetsSync.apiGet) return;
      const r = await window.SheetsSync.apiGet("tryStatus", { email: st.email });
      if (r && r.ok && r.items) { serverItems = r.items; renderStrips(); }
    } catch (_) {}
  }

  function init() {
    const q = document.querySelector("[data-checklist-id]");
    const id = q && q.getAttribute("data-checklist-id");
    if (!TASKS[id]) return;
    curTaskId = id;
    const boxes = document.querySelectorAll(".try-box");
    boxes.forEach((b, i) => { if (!i && !document.getElementById("try")) b.id = "try"; enhance(b, id); });
    // แถบร่องรอยไว้บนสุดของเนื้อหา
    const host = document.querySelector(".unit-content");
    if (host && !host.querySelector(".try-strip")) {
      const strip = document.createElement("section");
      strip.className = "lesson-block try-strip";
      host.insertBefore(strip, host.firstElementChild);
    }
    renderStrips();
    syncServer();
    window.addEventListener("ct:studentchange", renderStrips);
    // ผลประเมินความเข้าใจเปลี่ยน → อัปเดตแถบ
    document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#inline-checklist-quiz")) setTimeout(renderStrips, 400); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.TryCheck = { TASKS, grade };
})();
