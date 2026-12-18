/* ==========================================================================
   CT-M4 (แอปรวม) — ตัวช่วยตรวจคำตอบขณะกรอก ในกิจกรรมครั้งที่ 1 (2.1#1–2.4#1)
   ครูสั่ง 2026-12-18: นักเรียนบางคนตอบไม่ตรงคำถาม ตอบไม่สมบูรณ์ หรือคัดลอกข้อความยาวจากเว็บ
   - จำกัดความยาวแต่ละช่อง + ตัวนับตัวอักษร
   - เตือนเมื่อวางข้อความยาว และบันทึกจำนวนครั้งส่งให้ครู (ช่อง quality)
   - ตรวจคำสำคัญของสถานการณ์ ตัวอักษรมั่ว คำตอบซ้ำกันหลายช่อง ร่องรอยคัดลอกจาก AI
   - ถ้ายังมีปัญหา จะไม่ให้กด "ถัดไป"/"ส่ง" และชี้ไปยังช่องที่ต้องแก้
   ไม่แก้โค้ดของหน้ากิจกรรม: ทำงานจากภายนอกผ่าน DOM
   ========================================================================== */
(function () {
  "use strict";
  const m = location.pathname.match(/activities\/(a2\d-[12])\//);
  const ACT = m ? m[1] : "";
  if (!ACT) return;
  const PART2 = /-2$/.test(ACT); // ครั้งที่ 2: ต่อวงจรจริง ทดสอบ ประเมิน สะท้อนคิด

  /* ---------- ความยาวสูงสุดต่อช่อง (ตัวอักษร) ---------- */
  const LIMIT = {
    first: 400, problem: 300, goal: 300, benefit: 300, inp: 200, proc: 250, out: 250, cond: 300, need: 400,
    dSensor: 100, dLight: 100, dOut: 100, dBoard: 100, dOther: 200, aiOther: 40,
    dhtDiff: 600, dhtRead: 600, q23: 700, q24: 700, aiSrc: 250, c1: 500, c2: 500, link: 200,
    // ครั้งที่ 2 (เพิ่ม 2026-12-18)
    bq: 400, ex1: 500, ex2: 500, ch1: 500, ch2: 500, r1: 400, r2: 500, r4: 400, ideaPlan: 600
  };
  const LIMIT_RQ = 400, LIMIT_IDEA = 150;
  const LIMIT_PLAN = 200, LIMIT_DEV = 120, LIMIT_TEXT = 300, LIMIT_AREA = 600;

  /* ---------- คำสำคัญตามสถานการณ์: ต้องมีอย่างน้อย 1 คำในแต่ละกลุ่ม ---------- */
  const IFW = ["ถ้า", "หาก", "เมื่อ", "if", "<", ">", "≥", "≤", "น้อย", "มาก", "เกิน", "ต่ำ", "สูง", "ไม่เช่นนั้น"];
  const BOARD = ["arduino", "อาดุ", "อาร์ดู", "uno", "บอร์ด", "ไมโคร"];
  const DIST = ["ระยะ", "ห่าง", "ใกล้", "cm", "ซม", "เซนติเมตร", "อัลตรา", "hc", "sr04"];
  const SONAR = ["hc-sr04", "sr04", "hc sr04", "อัลตรา", "ultrasonic"];
  const KW = {
    "a21-1": {
      inp: [["แสง", "สว่าง", "ldr", "มืด", "light"]],
      out: [["ไฟ", "led", "หลอด", "สว่าง", "เปิด", "ปิด"]],
      cond: [IFW, ["แสง", "สว่าง", "ldr", "มืด", "ค่า"]],
      dSensor: [["ldr", "แสง", "photo", "light"]], dLight: [["led", "หลอด", "ไฟ"]], dBoard: [BOARD]
    },
    "a22-1": {
      inp: [["อุณหภูมิ", "ร้อน", "องศา", "°", "dht", "temp"]],
      out: [["led", "ไฟ", "แดง", "เขียว", "แจ้งเตือน", "เสียง", "buzzer", "หลอด"]],
      cond: [IFW, ["อุณหภูมิ", "องศา", "°", "temp", "ร้อน", "30"]],
      dSensor: [["dht"]], dOut: [["led", "หลอด", "ไฟ", "buzzer", "จอ", "lcd", "เสียง"]], dBoard: [BOARD],
      dhtDiff: [["dht11", "dht22", "dht 11", "dht 22", "แม่นยำ", "ช่วง", "ละเอียด", "ราคา"]],
      dhtRead: [["dht", "ขา", "pin", "ไลบรารี", "library", "read", "อ่าน"]]
    },
    "a23-1": {
      inp: [DIST], out: [["led", "ไฟ", "buzzer", "บัซ", "เสียง", "แจ้งเตือน"]],
      cond: [IFW, ["ระยะ", "cm", "ซม", "50", "ใกล้", "ห่าง"]], dev0: [SONAR]
    },
    "a24-1": {
      inp: [DIST], out: [["led", "ไฟ", "เขียว", "เหลือง", "แดง"]],
      cond: [IFW, ["ระยะ", "cm", "ซม", "100", "50", "20", "ใกล้", "ห่าง"]], dev0: [SONAR]
    }
  }[ACT] || {};
  const KW_C = { c1: [["ถูก", "ผิด", "ได้", "ไม่", "แก้", "ทำงาน", "ตรง"]], c2: [["พรอมท์", "พรอมต์", "prompt", "ai", "เอไอ", "คำตอบ", "วิเคราะห์", "คำสั่ง", "ชัดเจน"]] };

  const PASTE_KEY = "ct_m4_guard_paste_" + ACT;
  const PASTE_MIN = 120;

  /* ---------- เครื่องมือตรวจ ---------- */
  const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  function gibberish(t) {
    t = String(t || "");
    if (!t.trim()) return false;
    if (/(.)\1{4,}/.test(t.replace(/[\s.\-=_*•·]/g, ""))) return true;
    if (/(.{2,6})\1{3,}/.test(t.replace(/\s/g, ""))) return true;
    const latin = t.match(/[a-z]{4,}/gi) || [];
    return latin.filter((w) => !/[aeiouy]/i.test(w) && !/^(html|http|https|ldr|dht|pwm|gnd|vcc|led)$/i.test(w)).length >= 1 && !/[ก-๙]/.test(t);
  }
  function aiMarks(t) { return /\$\\|\\(ge|le|times)\b|```|\*\*|^#{1,3} /m.test(String(t || "")); }
  function keyOf(el) {
    if (el.id) return el.id;
    if (el.dataset.plan != null) return "plan" + el.dataset.plan;
    if (el.dataset.dev != null) return "dev" + el.dataset.dev;
    if (el.dataset.rq != null) return "rq" + el.dataset.rq;
    if (el.dataset.idea != null) return "idea" + el.dataset.idea;
    return "";
  }
  function limitOf(el) {
    const k = keyOf(el);
    if (LIMIT[k]) return LIMIT[k];
    if (/^plan/.test(k)) return LIMIT_PLAN;
    if (/^dev/.test(k)) return LIMIT_DEV;
    if (/^rq/.test(k)) return LIMIT_RQ;
    if (/^idea\d/.test(k)) return LIMIT_IDEA;
    return el.tagName === "TEXTAREA" ? LIMIT_AREA : LIMIT_TEXT;
  }
  function watched(el) {
    if (!el || !(el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && el.type === "text"))) return false;
    const k = keyOf(el);
    if (!k || ["room", "no", "name", "partner", "link", "video", "actphoto", "whopartner"].includes(k)) return false;
    return !el.closest(".hint, .helper, #game, .game");
  }
  /** ปัญหาของช่อง: {block:true|false, msg} หรือ null */
  function check(el, all) {
    const k = keyOf(el), v = el.value || "", t = v.trim(), lim = limitOf(el);
    if (v.length > lim) return { block: true, msg: `ยาวเกิน ${lim} ตัวอักษร ให้สรุปให้สั้นลงด้วยคำพูดของตนเอง` };
    if (!t) return null; // ช่องว่าง หน้ากิจกรรมตรวจเองอยู่แล้ว
    if (gibberish(t)) return { block: true, msg: "ดูเหมือนพิมพ์ตัวอักษรมั่ว ให้ตอบเป็นประโยคที่มีความหมาย" };
    if (aiMarks(t)) return { block: true, msg: "มีสัญลักษณ์ที่ติดมาจาก AI/เว็บ (เช่น ** ## $) ให้ลบออกและสรุปด้วยคำพูดของตนเอง" };
    if (el.tagName === "TEXTAREA" && t.length < 8 && !/^dev|^plan/.test(k)) return { block: true, msg: "คำตอบสั้นเกินไป ให้อธิบายเพิ่มอีกเล็กน้อย" };
    const kk = /^dev0$/.test(k) ? "dev0" : k;
    const groups = KW[kk] || KW_C[kk];
    if (groups) {
      const n = norm(t);
      const miss = groups.find((g) => !g.some((w) => n.includes(String(w).toLowerCase())));
      if (miss) return { block: true, msg: hintFor(kk) };
    }
    if (t.length >= 12) {
      const same = all.find((o) => o !== el && norm(o.value) === norm(t));
      if (same && all.indexOf(same) < all.indexOf(el)) return { block: true, msg: "ตอบเหมือนช่องก่อนหน้าทุกตัวอักษร ให้ตอบให้ตรงกับคำถามของช่องนี้" };
    }
    return null;
  }
  function hintFor(k) {
    const H = {
      inp: "ยังไม่ตรงคำถาม: Input คือข้อมูลที่ระบบรับเข้ามาจากเซนเซอร์ในสถานการณ์นี้",
      out: "ยังไม่ตรงคำถาม: Output คือสิ่งที่ระบบแสดงผล/แจ้งเตือน (เช่น LED หรือเสียง)",
      cond: "ยังไม่ตรงคำถาม: เขียนเงื่อนไขแบบ \"ถ้า … ให้ … ไม่เช่นนั้น …\" พร้อมค่าที่ใช้ตัดสินใจ",
      dSensor: "ระบุชื่อเซนเซอร์ที่ใช้ในสถานการณ์นี้", dev0: "ระบุชื่อเซนเซอร์ที่ใช้ในสถานการณ์นี้ (เช่น HC-SR04)",
      dOut: "ระบุอุปกรณ์ที่ใช้แสดงผลการแจ้งเตือน", dLight: "ระบุอุปกรณ์ที่ใช้ส่องสว่าง", dBoard: "ระบุชื่อบอร์ดไมโครคอนโทรลเลอร์",
      dhtDiff: "ยังไม่ตรงคำถาม: เปรียบเทียบ DHT11 กับ DHT22 (เช่น ความแม่นยำ ช่วงที่วัดได้)",
      dhtRead: "ยังไม่ตรงคำถาม: บอกขาที่ต่อ และไลบรารี/คำสั่งที่ใช้อ่านค่าอุณหภูมิ",
      c1: "ตอบว่าข้อมูลจาก AI ทำงานถูกต้องหรือไม่ และต้องแก้อะไร",
      c2: "ตอบว่าการวิเคราะห์ปัญหามีผลต่อพรอมท์และคำตอบของ AI อย่างไร"
    };
    return H[k] || "คำตอบยังไม่ตรงกับคำถาม";
  }

  /* ---------- แสดงผลใต้ช่อง ---------- */
  const CSS = `.ag-line{display:flex;justify-content:space-between;gap:.6rem;font-size:.82rem;margin-top:.2rem;opacity:.85}
    .ag-line .ag-msg{color:#b42318;font-weight:600}
    .ag-line .ag-cnt.over{color:#b42318;font-weight:700}
    .ag-bad{outline:2px solid #f04438 !important;outline-offset:1px}
    .ag-box{border:1px solid #f04438;background:#fff4f2;color:#7a271a;border-radius:12px;padding:.7rem .9rem;margin:.6rem 0}
    .ag-box ul{margin:.3rem 0 0 1.1rem;padding:0}
    .ag-toast{position:fixed;left:50%;bottom:1.2rem;transform:translateX(-50%);background:#0b1f4d;color:#fff;padding:.7rem 1rem;border-radius:12px;
      max-width:min(92vw,560px);font-size:.92rem;z-index:9999;box-shadow:0 6px 24px rgba(0,0,0,.25)}`;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);

  const seen = new WeakSet();
  function fields() { return Array.from(document.querySelectorAll("textarea, input[type=text]")).filter(watched); }
  function lineOf(el) {
    let ln = el.nextElementSibling;
    if (!ln || !ln.classList || !ln.classList.contains("ag-line")) {
      ln = document.createElement("div");
      ln.className = "ag-line";
      ln.innerHTML = '<span class="ag-msg"></span><span class="ag-cnt"></span>';
      el.insertAdjacentElement("afterend", ln);
    }
    return ln;
  }
  function paint(el, all) {
    const lim = limitOf(el), n = (el.value || "").length, p = check(el, all || fields());
    const ln = lineOf(el);
    const cnt = ln.querySelector(".ag-cnt");
    const ct = n ? `${n}/${lim}` : "", mt = p ? p.msg : "", msg = ln.querySelector(".ag-msg");
    if (cnt.textContent !== ct) cnt.textContent = ct;
    cnt.classList.toggle("over", n > lim);
    if (msg.textContent !== mt) msg.textContent = mt;
    el.classList.toggle("ag-bad", Boolean(p && p.block));
    return p;
  }
  function attach(el) {
    if (seen.has(el)) return;
    seen.add(el);
    const lim = limitOf(el);
    if ((el.value || "").length <= lim) el.maxLength = lim;
    el.addEventListener("input", () => paint(el));
    el.addEventListener("blur", () => paint(el));
    el.addEventListener("paste", (e) => {
      const txt = (e.clipboardData || window.clipboardData) ? (e.clipboardData || window.clipboardData).getData("text") : "";
      if (txt.length >= PASTE_MIN) {
        notePaste(keyOf(el), txt.length);
        toast(txt.length > lim
          ? `ข้อความที่วางยาว ${txt.length} ตัวอักษร เกินที่ช่องนี้รับได้ (${lim}) ระบบตัดส่วนเกินออก ให้อ่านแล้วสรุปด้วยคำพูดของตนเอง`
          : "วางข้อความยาวจากที่อื่น: อ่านแล้วสรุปด้วยคำพูดของตนเองนะคะ (ระบบบันทึกการวางข้อความให้ครูทราบ)");
      }
      setTimeout(() => paint(el), 0);
    });
  }
  function scan() {
    const all = fields();
    all.forEach((el) => { attach(el); if ((el.value || "").trim()) paint(el, all); });
  }
  let toastTimer = 0;
  function toast(msg) {
    let t = document.querySelector(".ag-toast");
    if (!t) { t = document.createElement("div"); t.className = "ag-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), 6000);
  }
  function readPaste() { try { return JSON.parse(localStorage.getItem(PASTE_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function notePaste(k, len) {
    const p = readPaste();
    p.n = (p.n || 0) + 1;
    p.f = p.f || {};
    p.f[k] = Math.max(p.f[k] || 0, len);
    try { localStorage.setItem(PASTE_KEY, JSON.stringify(p)); } catch (e) {}
  }

  /* ---------- กันการไปขั้นถัดไป/ส่ง เมื่อยังมีช่องที่ต้องแก้ ---------- */
  function problems() {
    const all = fields();
    return all.map((el) => ({ el, p: paint(el, all) })).filter((x) => x.p && x.p.block);
  }
  function showBox(list, isSend, btn) {
    const panel = document.querySelector("#app .panel, #app section") || document.getElementById("app") || document.body;
    let box = document.querySelector(".ag-box");
    if (!box) { box = document.createElement("div"); box.className = "ag-box"; box.setAttribute("role", "alert"); }
    box.innerHTML = isSend ? "<b>ยังส่งไม่ได้ ให้กลับไปแก้คำตอบในขั้นที่ระบุก่อน</b> (กดชื่อขั้นที่แถบด้านบน)<ul></ul>" : "<b>ยังไปต่อไม่ได้ ให้แก้คำตอบก่อน</b><ul></ul>";
    const ul = box.querySelector("ul");
    list.slice(0, 6).forEach((x) => {
      const li = document.createElement("li");
      const lab = x.el && x.el.closest("label");
      const k = x.el ? keyOf(x.el) : "";
      const name = x.name || (NAME[k] || /^(plan|dev|rq|idea)\d/.test(k) ? nameOf(k) : (lab ? lab.textContent.trim().slice(0, 40) : k));
      li.textContent = `${name}: ${x.p.msg}`;
      ul.appendChild(li);
    });
    const actions = (btn && btn.closest(".actions")) || panel.querySelector(".actions");
    if (actions) actions.insertAdjacentElement("beforebegin", box); else if (btn && btn.parentElement) btn.parentElement.insertAdjacentElement("beforebegin", box); else panel.appendChild(box);
  }
  /* ตรวจคำตอบที่บันทึกไว้ทั้งหมด (ใช้ตอนกดส่ง ซึ่งหน้าสรุปไม่มีช่องกรอกให้เห็น) */
  const STEP_OF = (k) => PART2
    ? (/^bq$/.test(k) ? "ต่อวงจรจริง" : /^ex/.test(k) ? "ขั้นที่ 5 ทดสอบและปรับปรุง" : /^ch/.test(k) ? "โจทย์ท้าทาย"
      : /^(r\d|rq)/.test(k) ? "สะท้อนคิด" : "แนวคิดต่อยอด")
    : /^(first|problem|goal|benefit|inp|proc|out|cond|need)$/.test(k) ? "ขั้นที่ 1"
    : /^plan/.test(k) ? "ขั้นที่ 3" : /^c[12]$/.test(k) ? "บทสรุป" : "ขั้นที่ 2";
  const NAME = { first: "ความคิดแรก", problem: "1.1 ปัญหา", goal: "1.2 เป้าหมาย", benefit: "1.3 ประโยชน์", inp: "Input", proc: "Process",
    out: "Output", cond: "เงื่อนไข", need: "1.5 สิ่งที่ต้องรู้เพิ่ม", dSensor: "เซนเซอร์", dLight: "อุปกรณ์ส่องสว่าง", dOut: "อุปกรณ์แสดงผล",
    dBoard: "บอร์ด", dOther: "อุปกรณ์อื่น", dhtDiff: "2.3", dhtRead: "2.4", q23: "2.3", q24: "2.4", aiSrc: "แหล่งตรวจสอบ", c1: "บทสรุปข้อ 1", c2: "บทสรุปข้อ 2",
    bq: "คำถามลองคิด", ex1: "ทดสอบเพิ่มเติม", ex2: "การปรับปรุง", ch1: "ข้อ 1", ch2: "ข้อ 2", r1: "สิ่งที่ทำได้ดี", r2: "ปัญหาและวิธีแก้",
    r4: "ข้อเสนอแนะครั้งต่อไป", ideaPlan: "แนวคิดต่อยอด" };
  const nameOf = (k) => NAME[k] || (/^plan(\d)/.test(k) ? "ขั้นตอนที่ " + (+k.slice(4) + 1) : /^dev/.test(k) ? "อุปกรณ์"
    : /^rq(\d)/.test(k) ? "คำถามสะท้อนคิดข้อ " + (+k.slice(2) + 1) : /^idea(\d)/.test(k) ? "ปัญหาที่พบข้อ " + (+k.slice(4) + 1) : k);
  function dataProblems() {
    let D0 = null;
    try { D0 = typeof D !== "undefined" ? D : null; } catch (e) { D0 = null; } // eslint-disable-line no-undef
    if (!D0) return [];
    const items = [];
    Object.keys(LIMIT).forEach((k) => { if (k !== "link" && k !== "aiOther" && typeof D0[k] === "string") items.push({ id: k, value: D0[k], tagName: PART2 ? "TEXTAREA" : "X", dataset: {} }); });
    const each = (o, fn) => { if (o && typeof o === "object") Object.keys(o).forEach((i) => fn(o[i], i)); };
    each(D0.plan, (v, i) => items.push({ id: "", value: String(v || ""), tagName: "X", dataset: { plan: String(i) } }));
    each(D0.dev, (v, i) => items.push({ id: "", value: String(v || ""), tagName: "X", dataset: { dev: String(i) } }));
    if (PART2) {
      each(D0.rq, (v, i) => items.push({ id: "", value: String(v || ""), tagName: "TEXTAREA", dataset: { rq: String(i) } }));
      each(D0.ideas, (v, i) => items.push({ id: "", value: String(v || ""), tagName: "X", dataset: { idea: String(i) } }));
    }
    return items.map((el) => ({ el, p: check(el, items) })).filter((x) => x.p && x.p.block)
      .map((x) => { const k = keyOf(x.el); return { el: null, p: x.p, name: STEP_OF(k) + " · " + nameOf(k) }; });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest('#next, a[href="#act-send"]');
    if (!b || b.disabled) return;
    const isSend = b.matches('a[href="#act-send"]');
    let list = [];
    try { list = isSend ? dataProblems() : problems(); } catch (err) { return; }
    const old = document.querySelector(".ag-box");
    if (!list.length) { if (old) old.remove(); return; }
    e.preventDefault();
    e.stopImmediatePropagation();
    showBox(list, isSend, b);
    if (list[0].el) { list[0].el.scrollIntoView({ behavior: "smooth", block: "center" }); list[0].el.focus({ preventScroll: true }); }
  }, true);

  /* ---------- แนบข้อมูลการวางข้อความไปกับการส่งงาน ---------- */
  function wrapSubmit() {
    const A = window.ActivitySync;
    if (!A || !A.submit || A.submit.__guard) return;
    const orig = A.submit;
    const wrapped = function (activity, who, fieldsObj) {
      const p = readPaste();
      const q = { v: 1, paste: { n: p.n || 0, fields: Object.keys(p.f || {}) } };
      return orig.call(this, activity, who, Object.assign({}, fieldsObj || {}, { quality: JSON.stringify(q) }));
    };
    wrapped.__guard = true;
    A.submit = wrapped;
  }

  function start() {
    wrapSubmit();
    scan();
    const root = document.getElementById("app") || document.body;
    new MutationObserver(() => { clearTimeout(start._t); start._t = setTimeout(scan, 30); }).observe(root, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.AnswerGuard = { check, problems, gibberish };
})();
