/* ==========================================================================
   เกมผังงานต่อให้ครบ (flowchart-game.html) หน่วยที่ 2 อัลกอริทึม: บทเรียน 2.3 ผังงาน
   แต่ละด่านมี 2 ผัง เติมสัญลักษณ์ลงช่องว่างแล้วกด "รัน" ระบบจะเดินตามผังจริงด้วยข้อมูลทดสอบ
   จึงตัดสินจากผลการทำงาน ไม่ได้เทียบกับเฉลยตายตัว (ถ้าสลับบางช่องแล้วยังทำงานถูก ก็ผ่าน)
   เนื้อหาทั้งหมดอยู่ใน STAGES ที่เดียว 1 ผัง = { title, story, tests: [[ค่าที่ใส่, ข้อความ, ผลที่ควรได้]], nodes, why }
     node = { id, k: term/io/proc/dec, t, x: คอลัมน์ (0, .5, 1), y: แถว, next หรือ yes+no, back: true = เส้นวนกลับ
              do(s) หรือ test(s), need: ตัวแปรที่ต้องมีค่าก่อน, blank: 1 = อาจเป็นช่องว่าง 2 = ช่องว่างเสมอ
              twin: true = มีชิ้นลวงข้อความเดียวกันแต่ผิดสัญลักษณ์, d: [ชิ้นลวงที่คำสั่งผิด] }
   ชื่อสัญลักษณ์และสีตรงกับบทเรียน 2.3 (สั่งอุปกรณ์/รอ = การประมวลผล)
   ผลทุกรอบ (เฉพาะนักเรียนที่เข้าสู่ระบบ) ส่งไปแท็บ Game_Logs ผ่าน SheetsSync.logGame
   โครงหน้าใช้คลาส dt-* ร่วมกับเกมนักสืบแยกปัญหา (detective.css)
   ========================================================================== */
(function () {
  "use strict";

  const TIME_LIMIT = 360, PT = [50, 35, 20, 10], BONUS_EVERY = 6, MAX_STEPS = 60;
  const STORE = "ct_m4_flowchart_v1";

  const root = document.getElementById("flowgame");
  if (!root) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = (q) => root.querySelector(q);
  const $$ = (q) => Array.from(root.querySelectorAll(q));
  const clock = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ---------- สัญลักษณ์ (ชื่อตามตารางในบทเรียน 2.3) ---------- */
  const KIND = {
    term: ["จุดเริ่มต้น / สิ้นสุด", "สี่เหลี่ยมปลายมน", "บอกจุดเริ่มหรือจุดจบของการทำงาน"],
    io: ["การรับเข้า / แสดงผล", "สี่เหลี่ยมด้านขนาน", "รับข้อมูลเข้าหรือแสดงผลลัพธ์"],
    proc: ["การประมวลผล", "สี่เหลี่ยมผืนผ้า", "กำหนดค่า คำนวณ หรือสั่งอุปกรณ์"],
    dec: ["การตัดสินใจ", "สี่เหลี่ยมข้าวหลามตัด", "ตรวจเงื่อนไขแล้วแยกเป็น 2 ทาง"]
  };

  /* ---------- ตัวช่วยเขียนผัง ---------- */
  const term = (t) => ({ k: "term", t });
  const input = (...v) => ({ k: "io", t: "INPUT " + v.join(", "), do: (s) => v.forEach((x) => { s.v[x] = s.in[x]; }) });
  const output = (v) => ({ k: "io", t: "OUTPUT " + v, need: [v], do: (s) => s.p.push(String(s.v[v])) });
  const say = (m) => ({ k: "io", t: `แสดง "${m}"`, do: (s) => s.p.push(`"${m}"`) });
  const set = (v, expr, f, need) => ({ k: "proc", t: `${v} ← ${expr}`, need, do: (s) => { s.v[v] = f(s.v); } });
  const dev = (d, x) => ({ k: "proc", t: `${d} ← ${x}`, do: (s) => { s.dev[d] = x; } });
  const cond = (v, op, n) => ({
    k: "dec", t: `${v} ${op} ${n} ?`, need: typeof n === "string" ? [v, n] : [v],
    test: (s) => { const a = s.v[v], b = typeof n === "string" ? s.v[n] : n; return { "<": a < b, "<=": a <= b, ">": a > b, ">=": a >= b }[op]; }
  });
  const at = (id, x, y, op, more) => Object.assign({ id, x, y }, op, more);

  /* ---------- ด่านและผังงาน ---------- */
  const STAGES = [
    { id: "sequence", title: "ทำทีละขั้น", level: "ง่าย", icon: "🧮", goal: "ลำดับ รับค่า คำนวณ แสดงผล",
      charts: [
        { title: "เครื่องคิดเงินสหกรณ์", story: "รับราคาสินค้า (price) และจำนวนชิ้น (qty) แล้วแสดงราคารวม (total)",
          tests: [[{ price: 25, qty: 3 }, "price 25, qty 3", "75"], [{ price: 12, qty: 10 }, "price 12, qty 10", "120"]],
          nodes: [
            at("s", 0, 0, term("START"), { next: "in" }),
            at("in", 0, 1, input("price", "qty"), { next: "c", blank: 2, twin: true }),
            at("c", 0, 2, set("total", "price * qty", (v) => v.price * v.qty, ["price", "qty"]), { next: "o", blank: 2, twin: true, d: [set("total", "price + qty", (v) => v.price + v.qty, ["price", "qty"])] }),
            at("o", 0, 3, output("total"), { next: "e", blank: 2, twin: true, d: [output("price")] }),
            at("e", 0, 4, term("END"), { blank: 2, twin: true })
          ],
          why: "ต้องรับค่าก่อนจึงคำนวณได้ และต้องคำนวณก่อนจึงแสดงผลได้ การรับค่ากับการแสดงผลใช้สัญลักษณ์เดียวกัน" },
        { title: "คะแนนเฉลี่ยสองครั้ง", story: "รับคะแนนกลางภาค (mid) และปลายภาค (final) แล้วแสดงคะแนนเฉลี่ย (avg)",
          tests: [[{ mid: 60, final: 80 }, "mid 60, final 80", "70"], [{ mid: 45, final: 75 }, "mid 45, final 75", "60"]],
          nodes: [
            at("s", 0, 0, term("START"), { next: "in" }),
            at("in", 0, 1, input("mid", "final"), { next: "a", blank: 1, twin: true }),
            at("a", 0, 2, set("sum", "mid + final", (v) => v.mid + v.final, ["mid", "final"]), { next: "b", blank: 2, twin: true }),
            at("b", 0, 3, set("avg", "sum / 2", (v) => v.sum / 2, ["sum"]), { next: "o", blank: 2, twin: true, d: [set("avg", "mid + final / 2", (v) => v.mid + v.final / 2, ["mid", "final"])] }),
            at("o", 0, 4, output("avg"), { next: "e", blank: 2, twin: true, d: [output("sum")] }),
            at("e", 0, 5, term("END"), { blank: 1, twin: true })
          ],
          why: "รวมคะแนนก่อนแล้วค่อยหาร 2 ถ้าเขียน mid + final / 2 คอมพิวเตอร์จะหารเฉพาะ final" }
      ] },

    { id: "ifelse", title: "สองทางเลือก", level: "ง่าย", icon: "🔀", goal: "เงื่อนไขเดียว แยกเป็นใช่กับไม่ใช่",
      charts: [
        { title: "ตรวจผลสอบ", story: "รับคะแนน (score) ถ้าได้ตั้งแต่ 50 ขึ้นไปให้แสดงว่าผ่าน ไม่อย่างนั้นแสดงว่าไม่ผ่าน",
          tests: [[{ score: 72 }, "score 72", '"ผ่าน"'], [{ score: 50 }, "score 50", '"ผ่าน"'], [{ score: 49 }, "score 49", '"ไม่ผ่าน"']],
          nodes: [
            at("s", .5, 0, term("START"), { next: "in" }),
            at("in", .5, 1, input("score"), { next: "d", blank: 1, twin: true }),
            at("d", .5, 2, cond("score", ">=", 50), { yes: "y", no: "n", blank: 2, twin: true, d: [cond("score", ">", 50)] }),
            at("y", 0, 3, say("ผ่าน"), { next: "e", blank: 2, twin: true }),
            at("n", 1, 3, say("ไม่ผ่าน"), { next: "e", blank: 2 }),
            at("e", .5, 4, term("END"), { blank: 1, twin: true })
          ],
          why: "คำว่า ตั้งแต่ 50 ขึ้นไป รวม 50 ด้วย จึงต้องใช้ >= ถ้าใช้ > คนที่ได้ 50 พอดีจะไม่ผ่าน" },
        { title: "ส่วนลดสหกรณ์", story: "รับยอดซื้อ (total) ถ้าซื้อครบ 100 บาทลด 10 บาท แล้วแสดงยอดที่ต้องจ่าย (pay)",
          tests: [[{ total: 150 }, "total 150", "140"], [{ total: 100 }, "total 100", "90"], [{ total: 80 }, "total 80", "80"]],
          nodes: [
            at("s", .5, 0, term("START"), { next: "in" }),
            at("in", .5, 1, input("total"), { next: "d", blank: 1, twin: true }),
            at("d", .5, 2, cond("total", ">=", 100), { yes: "y", no: "n", blank: 2, twin: true, d: [cond("total", ">", 100)] }),
            at("y", 0, 3, set("pay", "total - 10", (v) => v.total - 10, ["total"]), { next: "o", blank: 2, twin: true }),
            at("n", 1, 3, set("pay", "total", (v) => v.total, ["total"]), { next: "o", blank: 2 }),
            at("o", .5, 4, output("pay"), { next: "e", blank: 2, twin: true, d: [output("total")] }),
            at("e", .5, 5, term("END"))
          ],
          why: "ทั้งสองทางคำนวณ pay ไม่เหมือนกัน แล้วกลับมารวมกันที่การแสดงผลจุดเดียว" }
      ] },

    { id: "sensor", title: "ระบบที่ทำงานตลอดเวลา", level: "ปานกลาง", icon: "🌱", goal: "อ่านเซนเซอร์แล้ววนกลับไปอ่านใหม่",
      charts: [
        { title: "ไฟส่องสว่างอัตโนมัติ", story: "อ่านค่าแสง (light) ถ้าน้อยกว่า 500 แปลว่ามืด ให้ LED ติด ไม่อย่างนั้นให้ LED ดับ แล้ววนอ่านค่าใหม่",
          tests: [[{ light: 300 }, "light 300", "LED = ติด"], [{ light: 500 }, "light 500", "LED = ดับ"], [{ light: 650 }, "light 650", "LED = ดับ"]],
          nodes: [
            at("s", .5, 0, term("START"), { next: "in" }),
            at("in", .5, 1, input("light"), { next: "d", blank: 2, twin: true, d: [output("light")] }),
            at("d", .5, 2, cond("light", "<", 500), { yes: "y", no: "n", blank: 2, twin: true, d: [cond("light", "<=", 500), cond("light", ">", 500)] }),
            at("y", 0, 3, dev("LED", "ติด"), { next: "w", blank: 2 }),
            at("n", 1, 3, dev("LED", "ดับ"), { next: "w", blank: 2 }),
            at("w", .5, 4, { k: "proc", t: "รอ 1 วินาที", do: () => {} }, { next: "in", back: true })
          ],
          why: "ระบบสมองกลไม่มีจุดสิ้นสุด เส้นวนกลับทำให้อ่านค่าแสงใหม่ทุกวินาที" },
        { title: "รดน้ำแปลงผัก", story: "อ่านความชื้นในดิน (moisture) ถ้าต่ำกว่า 40 ให้เปิดปั๊ม (pump) และแสดงว่าดินแห้ง ไม่อย่างนั้นปิดปั๊มและแสดงว่าดินชื้นพอ",
          tests: [[{ moisture: 25 }, "moisture 25", 'pump = ON · "ดินแห้ง"'], [{ moisture: 40 }, "moisture 40", 'pump = OFF · "ดินชื้นพอ"'], [{ moisture: 70 }, "moisture 70", 'pump = OFF · "ดินชื้นพอ"']],
          nodes: [
            at("s", .5, 0, term("START"), { next: "in" }),
            at("in", .5, 1, input("moisture"), { next: "d", blank: 1, twin: true }),
            at("d", .5, 2, cond("moisture", "<", 40), { yes: "y", no: "n", blank: 2, twin: true, d: [cond("moisture", ">", 40), cond("moisture", "<=", 40)] }),
            at("y", 0, 3, dev("pump", "ON"), { next: "y2", blank: 2 }),
            at("n", 1, 3, dev("pump", "OFF"), { next: "n2", blank: 2 }),
            at("y2", 0, 4, say("ดินแห้ง"), { next: "w", blank: 1, twin: true }),
            at("n2", 1, 4, say("ดินชื้นพอ"), { next: "w", blank: 1, twin: true }),
            at("w", .5, 5, { k: "proc", t: "รอ 1 วินาที", do: () => {} }, { next: "in", back: true })
          ],
          why: "สั่งปั๊มเป็นการประมวลผล แต่แสดงข้อความเป็นการแสดงผล จึงใช้คนละสัญลักษณ์ ส่วนค่า 40 ไม่น้อยกว่า 40 ปั๊มจึงปิด" }
      ] },

    { id: "elseif", title: "หลายทางเลือก", level: "ปานกลาง", icon: "🚦", goal: "ตรวจเงื่อนไขต่อกันให้ถูกลำดับ",
      charts: [
        { title: "ไฟช่วยจอดรถ", story: "อ่านระยะถึงผนัง (distance) ถ้าน้อยกว่า 20 ให้ไฟแดง ถ้าน้อยกว่า 50 ให้ไฟเหลือง นอกนั้นไฟเขียว",
          tests: [[{ distance: 10 }, "distance 10", "LED = แดง"], [{ distance: 20 }, "distance 20", "LED = เหลือง"], [{ distance: 35 }, "distance 35", "LED = เหลือง"], [{ distance: 50 }, "distance 50", "LED = เขียว"]],
          nodes: [
            at("s", 0, 0, term("START"), { next: "in" }),
            at("in", 0, 1, input("distance"), { next: "d1", blank: 1, twin: true }),
            at("d1", 0, 2, cond("distance", "<", 20), { yes: "a", no: "d2", blank: 2, twin: true, d: [cond("distance", "<=", 20)] }),
            at("a", 1, 2, dev("LED", "แดง"), { next: "w", blank: 2 }),
            at("d2", 0, 3, cond("distance", "<", 50), { yes: "b", no: "c", blank: 2, twin: true, d: [cond("distance", ">", 50)] }),
            at("b", 1, 3, dev("LED", "เหลือง"), { next: "w", blank: 2 }),
            at("c", 0, 4, dev("LED", "เขียว"), { next: "w", blank: 2 }),
            at("w", 0, 5, { k: "proc", t: "รอ 1 วินาที", do: () => {} }, { next: "in", back: true })
          ],
          why: "ต้องถามค่าที่แคบกว่าก่อน ถ้าถาม distance < 50 ก่อน ระยะ 10 จะได้ไฟเหลืองและไม่มีวันถึงไฟแดง" },
        { title: "เตือนฝุ่น PM2.5", story: "อ่านค่าฝุ่น (pm) ถ้าไม่เกิน 37.5 ให้ไฟเขียว ถ้าไม่เกิน 75 ให้ไฟส้ม นอกนั้นไฟแดง",
          tests: [[{ pm: 20 }, "pm 20", "LED = เขียว"], [{ pm: 37.5 }, "pm 37.5", "LED = เขียว"], [{ pm: 60 }, "pm 60", "LED = ส้ม"], [{ pm: 75 }, "pm 75", "LED = ส้ม"], [{ pm: 120 }, "pm 120", "LED = แดง"]],
          nodes: [
            at("s", 0, 0, term("START"), { next: "in" }),
            at("in", 0, 1, input("pm"), { next: "d1", blank: 1, twin: true }),
            at("d1", 0, 2, cond("pm", "<=", 37.5), { yes: "a", no: "d2", blank: 2, twin: true, d: [cond("pm", "<", 37.5)] }),
            at("a", 1, 2, dev("LED", "เขียว"), { next: "w", blank: 2 }),
            at("d2", 0, 3, cond("pm", "<=", 75), { yes: "b", no: "c", blank: 2, twin: true, d: [cond("pm", "<", 75), cond("pm", ">", 75)] }),
            at("b", 1, 3, dev("LED", "ส้ม"), { next: "w", blank: 2 }),
            at("c", 0, 4, dev("LED", "แดง"), { next: "w", blank: 2 }),
            at("w", 0, 5, { k: "proc", t: "รอ 5 วินาที", do: () => {} }, { next: "in", back: true })
          ],
          why: "เมื่อมาถึงเงื่อนไขที่สอง แปลว่า pm มากกว่า 37.5 แล้ว จึงถามแค่ pm <= 75 ก็พอ" }
      ] },

    { id: "count", title: "วนซ้ำแบบนับรอบ", level: "ท้าทาย", icon: "🔁", goal: "ตัวนับ เงื่อนไขหยุด และการเพิ่มค่า",
      charts: [
        { title: "ไฟกะพริบตามจำนวน", story: "รับจำนวนครั้ง (n) แล้วให้ LED กะพริบครบ n ครั้งพอดี โดยใช้ i นับรอบ",
          tests: [[{ n: 1 }, "n 1", "กะพริบ = 1 ครั้ง"], [{ n: 3 }, "n 3", "กะพริบ = 3 ครั้ง"]],
          nodes: [
            at("s", 0, 0, term("START"), { next: "in" }),
            at("in", 0, 1, input("n"), { next: "i", blank: 1, twin: true }),
            at("i", 0, 2, set("i", "1", () => 1), { next: "d", blank: 2, twin: true }),
            at("d", 0, 3, cond("i", "<=", "n"), { yes: "b", no: "e", blank: 2, twin: true, d: [cond("i", "<", "n"), cond("i", ">", "n")] }),
            at("b", 0, 4, { k: "proc", t: "LED กะพริบ 1 ครั้ง", do: (s) => { s.dev["กะพริบ"] = (parseInt(s.dev["กะพริบ"], 10) || 0) + 1 + " ครั้ง"; } }, { next: "u", blank: 2 }),
            at("u", 0, 5, set("i", "i + 1", (v) => v.i + 1, ["i"]), { next: "d", back: true, blank: 2, d: [set("i", "i - 1", (v) => v.i - 1, ["i"])] }),
            at("e", 1, 4, term("END"), { blank: 1, twin: true })
          ],
          why: "ตัวนับต้องเริ่มที่ 1 เพิ่มทีละ 1 และหยุดเมื่อเกิน n ถ้าลืมเพิ่มค่า i ผังจะวนไม่รู้จบ" },
        { title: "กระปุกออมสิน", story: "วันที่ 1 ออม 1 บาท วันที่ 2 ออม 2 บาท เพิ่มไปเรื่อย ๆ รับจำนวนวัน (n) แล้วแสดงเงินรวม (sum)",
          tests: [[{ n: 3 }, "n 3", "6"], [{ n: 5 }, "n 5", "15"]],
          nodes: [
            at("s", 0, 0, term("START"), { next: "in" }),
            at("in", 0, 1, input("n"), { next: "z" }),
            at("z", 0, 2, set("sum", "0", () => 0), { next: "i", blank: 2, twin: true }),
            at("i", 0, 3, set("day", "1", () => 1), { next: "d", blank: 1 }),
            at("d", 0, 4, cond("day", "<=", "n"), { yes: "b", no: "o", blank: 2, twin: true, d: [cond("day", "<", "n")] }),
            at("b", 0, 5, set("sum", "sum + day", (v) => v.sum + v.day, ["sum", "day"]), { next: "u", blank: 2, d: [set("sum", "sum + n", (v) => v.sum + v.n, ["sum", "n"])] }),
            at("u", 0, 6, set("day", "day + 1", (v) => v.day + 1, ["day"]), { next: "d", back: true, blank: 2 }),
            at("o", 1, 5, output("sum"), { next: "e", blank: 2, twin: true, d: [output("day")] }),
            at("e", 1, 6, term("END"))
          ],
          why: "ต้องบวกเงินของวันนี้ก่อน แล้วค่อยเลื่อนไปวันถัดไป ถ้าสลับกันจะได้เงินของวันพรุ่งนี้แทน" }
      ] }
  ];
  const MAX = PT[0] * 2;

  /* ---------- เตรียมผัง 1 รอบ: เลือกช่องว่างและชิ้นลวง ---------- */
  const TWIN = { term: "proc", io: "proc", proc: "io", dec: "proc" };
  function makeRound(chart) {
    const optional = shuffle(chart.nodes.filter((n) => n.blank === 1)); // ช่องที่อาจเฉลยให้ เปลี่ยนไปทุกครั้ง
    const shownFree = optional.length ? optional[0].id : "";
    const slots = chart.nodes.filter((n) => n.blank && n.id !== shownFree);
    const pieces = slots.map((n) => ({ k: n.k, op: n }));
    shuffle(slots.flatMap((n) => n.d || [])).slice(0, 2).forEach((op) => pieces.push({ k: op.k, op }));
    shuffle(slots.filter((n) => n.twin)).slice(0, 1).forEach((n) => pieces.push({ k: TWIN[n.k], op: n }));
    return { chart, slots: slots.map((n) => n.id), pieces: shuffle(pieces), put: {}, runs: 0, fails: 0, first: null, done: false, shown: false };
  }

  /* ---------- เดินตามผังจริง ---------- */
  function simulate(chart, itemAt) {
    const byId = {};
    chart.nodes.forEach((n) => { byId[n.id] = n; });
    const cases = [];
    for (let c = 0; c < chart.tests.length; c++) {
      const [vals, label, want] = chart.tests[c];
      const s = { in: vals, v: {}, p: [], dev: {} }, path = [];
      const fail = (node, msg) => ({ label, want, got: "", path, ok: false, bad: node, msg });
      // ระบบที่วนตลอดเวลา: ชุดทดสอบถัดไปเริ่มจากจุดที่เส้นวนกลับมา
      let id = c && cases[c - 1].loop ? cases[c - 1].loop : chart.nodes[0].id, res = null;
      while (!res) {
        const n = byId[id], it = itemAt(n), op = it.op;
        path.push(id);
        if (path.length > MAX_STEPS) { res = fail(id, "ผังวนไม่รู้จบ เงื่อนไขไม่มีวันเปลี่ยนเป็นไม่ใช่ ดูว่าตัวนับเพิ่มค่าถูกไหม"); break; }
        if (n.yes && op.k !== "dec") { res = fail(id, "ช่องนี้มีทางออก 2 ทาง ต้องเป็นการตัดสินใจ"); break; }
        if (!n.yes && op.k === "dec") { res = fail(id, "การตัดสินใจต้องมีทางออก 2 ทาง แต่ช่องนี้มีทางออกเดียว"); break; }
        if (it.k !== op.k) { res = fail(id, `คำสั่ง ${op.t} คือ${KIND[op.k][0]} ต้องใช้${KIND[op.k][1]}`); break; }
        if (op.k === "term" && op.t === "END" && n.next) { res = fail(id, "ผังจบตรงนี้ก่อนทำงานครบ"); break; }
        if (!n.next && !n.yes && op.k !== "term") { res = fail(id, "ผังยังไม่มีจุดสิ้นสุด"); break; }
        const miss = (op.need || []).find((v) => s.v[v] === undefined);
        if (miss) { res = fail(id, `ยังไม่มีค่า ${miss} ให้ใช้ ต้องรับค่าหรือกำหนดค่าก่อน`); break; }
        if (op.do) op.do(s);
        if (n.yes) { id = op.test(s) ? n.yes : n.no; continue; }
        const loops = n.back && n.next === "in"; // วนกลับไปอ่านเซนเซอร์ = จบ 1 ชุดทดสอบ
        if (n.next && !loops) { id = n.next; continue; }
        const got = Object.keys(s.dev).map((d) => `${d} = ${s.dev[d]}`).concat(s.p).join(" · ") || "ไม่มีผลออกมา";
        res = { label, want, got, path, ok: got === want, loop: loops ? n.next : "" };
        if (!res.ok) res.msg = `ใส่ ${label} ควรได้ ${want} แต่ผังนี้ได้ ${got} ลองไล่ตามเส้นทางสีส้ม`;
      }
      cases.push(res);
      if (!res.ok) break;
    }
    return { cases, ok: cases.every((x) => x.ok) };
  }
  const same = (it, n) => Boolean(it) && it.k === n.k && it.op.t === n.t;
  function itemsOf(r, solved) {
    return (n) => (solved || !r.slots.includes(n.id) ? { k: n.k, op: n } : r.pieces[r.put[n.id]]);
  }

  /* ---------- วาดผัง ---------- */
  const W = 172, H = 54, ROW = 80, RAIL = 24, COL = W + 32;
  const cx = (n) => RAIL + 4 + W / 2 + n.x * COL, top = (n) => 4 + n.y * ROW;
  function shapeSvg(k, t, x, y) { // x = กึ่งกลาง, y = ขอบบน
    const l = x - W / 2, r = x + W / 2, b = y + H, m = y + H / 2;
    const body = {
      term: `<rect x="${x - 62}" y="${y + 6}" width="124" height="${H - 12}" rx="${H / 2 - 6}"/>`,
      io: `<path d="M${l + 18} ${y + 4}H${r}L${r - 18} ${b - 4}H${l}z"/>`,
      proc: `<rect x="${l + 2}" y="${y + 4}" width="${W - 4}" height="${H - 8}"/>`,
      dec: `<path d="M${x} ${y}L${r} ${m} ${x} ${b} ${l} ${m}z"/>`
    }[k];
    return `<g class="fg-shape fg-${k}">${body}<text x="${x}" y="${m + 5}">${esc(t)}</text></g>`;
  }
  function edgePath(a, b, kind, chart) {
    const x1 = cx(a), x2 = cx(b), y1 = top(a) + H, y2 = top(b), mid = y2 - (ROW - H) / 2 - 1;
    if (kind === "back") return `M${x1} ${y1}V${y1 + 11}H12V${mid}H${x2}V${y2 - 2}`;
    if (kind === "yes" || kind === "no") {
      if (x1 === x2) return `M${x1} ${y1}V${y2 - 2}`;
      const side = x2 > x1 ? 1 : -1, sx = x1 + side * W / 2, sy = top(a) + H / 2;
      return a.y === b.y ? `M${sx} ${sy}H${x2 - side * (W / 2) - side * 2}` : `M${sx} ${sy}H${x2}V${y2 - 2}`;
    }
    if (x1 === x2) return `M${x1} ${y1}V${y2 - 2}`;
    // ทางขวาที่ยังมีทางเลือกอื่นอยู่ข้างล่าง ให้อ้อมขอบขวาลงมา
    const below = chart.nodes.some((n) => n.x === a.x && n.y > a.y && n.y < b.y);
    if (below || b.y - a.y > 1) { const rx = x1 + W / 2 + 14; return `M${x1 + W / 2} ${top(a) + H / 2}H${rx}V${mid}H${x2}V${y2 - 2}`; }
    return `M${x1} ${y1}V${mid}H${x2}V${y2 - 2}`;
  }
  function edgesOf(chart) {
    const byId = {}, out = [];
    chart.nodes.forEach((n) => { byId[n.id] = n; });
    chart.nodes.forEach((n) => {
      if (n.yes) ["yes", "no"].forEach((k) => out.push({ a: n, b: byId[n[k]], kind: k }));
      else if (n.next) out.push({ a: n, b: byId[n.next], kind: n.back ? "back" : "" });
    });
    return out;
  }
  let uid = 0;
  /* state: { item(n) → ชิ้นที่วางหรือ undefined, slots, live: กดได้, sel, hint } */
  function chartSvg(chart, st) {
    const maxX = Math.max(...chart.nodes.map((n) => n.x)), maxY = Math.max(...chart.nodes.map((n) => n.y));
    const w = RAIL + 8 + W + maxX * COL + (maxX ? 18 : RAIL), h = 8 + maxY * ROW + H + (chart.nodes.some((n) => n.back) ? 14 : 0);
    const mark = "fga" + (++uid);
    const edges = edgesOf(chart).map((e) => {
      const d = edgePath(e.a, e.b, e.kind, chart), down = cx(e.a) === cx(e.b), side = cx(e.b) > cx(e.a) ? 1 : -1;
      const lbl = e.kind === "yes" || e.kind === "no" ? (down
        ? `<text class="fg-${e.kind}" x="${cx(e.a) + 8}" y="${top(e.a) + H + 17}">${e.kind === "yes" ? "ใช่" : "ไม่ใช่"}</text>`
        : e.a.y === e.b.y ? `<text class="fg-${e.kind}" text-anchor="middle" x="${(cx(e.a) + cx(e.b)) / 2}" y="${top(e.a) + H / 2 - 8}">${e.kind === "yes" ? "ใช่" : "ไม่ใช่"}</text>`
        : `<text class="fg-${e.kind}" text-anchor="${side > 0 ? "start" : "end"}" x="${cx(e.b) + side * 8}" y="${top(e.a) + H + 8}">${e.kind === "yes" ? "ใช่" : "ไม่ใช่"}</text>`) : "";
      return `<path class="fg-edge" data-edge="${e.a.id}-${e.b.id}" d="${d}" marker-end="url(#${mark})"/>${lbl}`;
    }).join("");
    const nodes = chart.nodes.map((n) => {
      const it = st.item(n), slot = st.slots.includes(n.id), x = cx(n), y = top(n);
      const no = st.slots.indexOf(n.id) + 1;
      const draw = it ? shapeSvg(it.k, it.op.t, x, y) : `<rect class="fg-hole" x="${x - W / 2 + 2}" y="${y + 3}" width="${W - 4}" height="${H - 6}" rx="8"/><text class="fg-q" x="${x}" y="${y + H / 2 + 6}">ช่องที่ ${no}</text>`;
      if (!slot) return `<g data-node="${n.id}">${draw}</g>`;
      const live = st.live ? `role="button" tabindex="0" data-slot="${n.id}" aria-label="ช่องที่ ${no} ${it ? KIND[it.k][1] + " " + esc(it.op.t) + " กดเพื่อเอาออก" : "ว่าง"}"` : "";
      return `<g data-node="${n.id}" class="fg-slot ${it ? "full" : ""} ${st.sel === n.id ? "sel" : ""} ${st.hint === n.id ? "hint" : ""}" ${live}><rect class="fg-hit" x="${x - W / 2 - 4}" y="${y - 4}" width="${W + 8}" height="${H + 8}" rx="10"/>${draw}</g>`;
    }).join("");
    return `<svg class="fg-chart" viewBox="0 0 ${w} ${h}" style="--w:${w}px;--ar:${w / h}" role="${st.live ? "group" : "img"}" aria-label="ผังงาน ${esc(chart.title)}">
      <defs><marker id="${mark}" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path d="M0 1 10 5 0 9z" fill="#334155"/></marker></defs>${edges}${nodes}</svg>`;
  }
  const pieceSvg = (p) => `<svg viewBox="0 0 ${W + 6} ${H + 4}" aria-hidden="true">${shapeSvg(p.k, p.op.t, W / 2 + 3, 2)}</svg>`;

  /* ---------- สถิติในเครื่อง แยกตามนักเรียน ---------- */
  const studentId = () => (window.StudentStore ? window.StudentStore.getActiveStudent().id : "guest");
  function readAll() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (_) { return {}; } }
  const records = () => readAll()[studentId()] || {};
  function saveRecord(id, stars, total) {
    const all = readAll(), mine = all[studentId()] || (all[studentId()] = {});
    const r = mine[id] || (mine[id] = { plays: 0, stars: 0, best: 0 });
    r.plays++;
    r.stars = Math.max(r.stars, stars);
    r.best = Math.max(r.best, total);
    try { localStorage.setItem(STORE, JSON.stringify(all)); } catch (_) { /* พื้นที่เต็มหรือปิดไว้ */ }
    return r.plays;
  }
  const starsHtml = (n) => `<span class="dt-stars" role="img" aria-label="${n} จาก 3 ดาว">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}">★</i>`).join("")}</span>`;

  /* ---------- สถานะรอบที่กำลังเล่น (นาฬิกาหยุดระหว่างรันและตอนอ่านคำอธิบาย) ---------- */
  let g = null;
  function spent() { return Math.min(g.limit || Infinity, Math.floor((g.used + (g.since ? performance.now() - g.since : 0)) / 1000)); }
  function pause() { if (g.since) { g.used += performance.now() - g.since; g.since = 0; } }
  function resume() { if (!g.since) g.since = performance.now(); }
  function stopGame() {
    if (g) clearInterval(g.timer);
    g = null;
    endDrag();
    document.body.classList.remove("dt-playing");
  }
  function tick() {
    if (!g) return;
    const el = $("#dt-time"), left = g.limit ? g.limit - spent() : spent();
    if (el) { el.textContent = clock(left); el.classList.toggle("low", Boolean(g.limit) && left <= 30); }
    if (g.limit && left <= 0) finish(false);
  }
  const toTop = () => window.scrollTo(0, 0);
  function kamome(id) { // เปลี่ยน id ของ gradient ไม่ให้ชนกับ Kamome ที่มุมจอ
    const svg = window.CTBuddy && window.CTBuddy.svg;
    return svg ? svg.replace(/(id="|#)kb/g, `$1${id}kb`) : "";
  }

  /* ---------- หน้าเลือกด่าน ---------- */
  const legend = () => `<ul class="fg-legend">${Object.keys(KIND).map((k) => `<li><svg viewBox="0 0 ${W + 6} ${H + 4}" aria-hidden="true">${shapeSvg(k, "", W / 2 + 3, 2)}</svg><span><b>${KIND[k][0]}</b>${KIND[k][2]}</span></li>`).join("")}</ul>`;
  function showMenu() {
    stopGame();
    document.body.classList.remove("dt-inner");
    const rec = records();
    const staff = window.SheetsSync && window.SheetsSync.getTeacherSession();
    const teacher = Boolean(staff && (staff.role === "teacher" || staff.role === "admin"));
    root.innerHTML = `
      <section class="dt-intro">
        <div class="dt-kamome" aria-hidden="true">${kamome("f")}</div>
        <div>
          <h2>ผังงานขาดไปหลายชิ้น ช่วยต่อให้ครบ</h2>
          <p>เลือกให้ถูกทั้งสัญลักษณ์และคำสั่ง แล้วกดรัน Kamome จะเดินตามผังด้วยข้อมูลจริง</p>
        </div>
      </section>
      ${legend()}
      <h2 class="dt-h">เลือกด่าน</h2>
      <div class="dt-cases">${STAGES.map((c, i) => {
        const r = rec[c.id];
        return `<button type="button" class="dt-file" data-viewok data-stage="${i}">
          <span class="dt-tab">ด่านที่ ${i + 1} · ${c.level}</span>
          <span class="dt-file-in"><span class="dt-file-ic" aria-hidden="true">${c.icon}</span>
          <span><b>${esc(c.title)}</b><span class="dt-goal">${esc(c.goal)}</span>
          <span class="dt-best">${r ? `${starsHtml(r.stars)} สูงสุด ${r.best} คะแนน` : "ยังไม่ได้เล่น"}</span></span></span>
        </button>`;
      }).join("")}</div>
      ${teacher ? `<details class="dt-key"><summary>เฉลยผังงานทุกด่าน (เห็นเฉพาะครู)</summary><p>ช่องว่างและชิ้นลวงเปลี่ยนทุกครั้งที่เล่น แต่ผังที่สมบูรณ์เหมือนเดิม</p>${STAGES.map((c, i) => `<h3>ด่านที่ ${i + 1} ${esc(c.title)}</h3>${reviewHtml(c.charts.map((x) => ({ chart: x })), true)}`).join("")}</details>` : ""}`;
    $$("[data-stage]").forEach((b) => b.addEventListener("click", () => showBrief(+b.dataset.stage)));
  }

  /* ---------- หน้าอธิบายด่าน ---------- */
  function showBrief(i) {
    stopGame();
    const c = STAGES[i];
    document.body.classList.add("dt-inner");
    root.innerHTML = `
      <section class="dt-brief">
        <p class="dt-tag">ด่านที่ ${i + 1} · ระดับ${c.level}</p>
        <h2 tabindex="-1">${esc(c.title)}</h2>
        <p class="dt-story">มี 2 ผัง: ${c.charts.map((x) => esc(x.title)).join(" และ ")}</p>
        <ol class="dt-how">
          <li>ลากชิ้นส่วนไปวางในช่องว่าง หรือกดชิ้นส่วนแล้วกดช่อง</li>
          <li>มีชิ้นลวงปนอยู่ บางชิ้นคำสั่งผิด บางชิ้นใช้สัญลักษณ์ผิด</li>
          <li>กดรัน ผ่านครั้งแรกได้ ${PT[0]} คะแนน ถ้ารันไม่ผ่านหรือขอคำใบ้ คะแนนลดเหลือ ${PT.slice(1).join(", ")}</li>
          <li>นาฬิกาหยุดระหว่างรันและตอนอ่านคำอธิบาย</li>
        </ol>
        <div class="dt-actions">
          <button type="button" class="btn btn-primary" id="dt-timed">เริ่ม จับเวลา ${TIME_LIMIT / 60} นาที</button>
          <button type="button" class="btn btn-outline" id="dt-free">ฝึกแบบไม่จับเวลา</button>
          <button type="button" class="dt-link" id="dt-back" data-viewok>เลือกด่านอื่น</button>
        </div>
      </section>`;
    $("#dt-timed").addEventListener("click", () => start(i, true));
    $("#dt-free").addEventListener("click", () => start(i, false));
    $("#dt-back").addEventListener("click", showMenu);
    toTop(); $("h2").focus({ preventScroll: true });
  }

  /* ---------- เล่น ---------- */
  function start(i, timed) {
    stopGame();
    const c = STAGES[i];
    g = { i, c, rounds: c.charts.map(makeRound), at: 0, limit: timed ? TIME_LIMIT : 0, used: 0, since: 0, points: 0, busy: false, selP: -1, selS: "", hint: "", msg: "" };
    document.body.classList.add("dt-playing");
    root.innerHTML = `
      <section class="dt-play fg-play">
        <div class="dt-bar">
          <button type="button" class="dt-quit" id="dt-quit">ออก</button>
          <b class="dt-bar-title">${esc(c.title)}</b>
          <span class="dt-score"><span id="dt-pts">0</span> คะแนน</span>
          <span class="dt-time" id="dt-time" role="timer" aria-label="${timed ? "เวลาที่เหลือ" : "เวลาที่ใช้"}"></span>
        </div>
        <div class="fg-board">
          <div class="fg-info" id="fg-info"></div>
          <div class="fg-paper" id="fg-paper"></div>
          <div class="fg-dock" id="fg-dock"></div>
        </div>
      </section>`;
    $("#dt-quit").addEventListener("click", showMenu);
    openChart(); resume();
    g.timer = setInterval(tick, 250); tick();
  }
  const round = () => g.rounds[g.at];
  function openChart() {
    Object.assign(g, { busy: false, selP: -1, selS: "", hint: "", msg: "" });
    drawInfo([]); drawPaper(); drawDock();
    toTop(); $("#fg-info h3").focus({ preventScroll: true });
  }
  function drawInfo(cases) {
    const ch = round().chart;
    $("#fg-info").innerHTML = `
      <p class="fg-step">ผังที่ ${g.at + 1} จาก ${g.rounds.length}</p>
      <h3 tabindex="-1">${esc(ch.title)}</h3>
      <p>${esc(ch.story)}</p>
      <table class="fg-tests"><thead><tr><th scope="col">ข้อมูลทดสอบ</th><th scope="col">ควรได้</th><th scope="col">ผล</th></tr></thead><tbody>${ch.tests.map((t, n) => {
        const r = cases[n];
        return `<tr class="${r ? (r.ok ? "ok" : "bad") : ""}"><td>${esc(t[1])}</td><td>${esc(t[2])}</td><td>${r ? (r.ok ? "ผ่าน" : "ไม่ผ่าน") : "–"}</td></tr>`;
      }).join("")}</tbody></table>`;
  }
  function drawPaper() {
    const r = round();
    $("#fg-paper").innerHTML = chartSvg(r.chart, { item: itemsOf(r), slots: r.slots, live: !g.busy && !r.done, sel: g.selS, hint: g.hint });
    $$("[data-slot]").forEach((el) => {
      el.addEventListener("click", () => { if (!g.dragged) tapSlot(el.dataset.slot); });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapSlot(el.dataset.slot); } });
      const p = r.put[el.dataset.slot];
      if (p !== undefined) el.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") grab(e, p); });
    });
  }
  const left = (r) => r.slots.filter((s) => r.put[s] === undefined).length;
  function drawDock() {
    const r = round(), used = Object.values(r.put), n = left(r);
    const msg = g.msg || (g.selP >= 0 ? "กดช่องที่จะวาง" : g.selS ? "กดชิ้นส่วนที่จะใส่ในช่องนี้" : "");
    $("#fg-dock").innerHTML = `
      ${msg ? `<p class="dt-msg" role="alert">${msg}</p>` : ""}
      <div class="fg-tray">${r.pieces.map((p, i) => (used.includes(i) ? "" : `<button type="button" class="fg-piece ${g.selP === i ? "sel" : ""}" data-piece="${i}" aria-pressed="${g.selP === i}" aria-label="${KIND[p.k][1]} ${esc(p.op.t)}">${pieceSvg(p)}</button>`)).join("")}</div>
      <div class="fg-cmd">
        <button type="button" class="btn fg-run" id="fg-run" ${n ? "disabled" : ""}>${n ? `เหลืออีก ${n} ช่อง` : "รันผังงาน"}</button>
        <button type="button" class="fg-help" id="fg-help">${r.fails >= PT.length - 1 ? "ดูเฉลย (ไม่ได้คะแนน)" : `ขอคำใบ้ (คะแนนเหลือ ${PT[r.fails + 1]})`}</button>
      </div>`;
    $$("[data-piece]").forEach((b) => {
      b.addEventListener("click", () => { if (!g.dragged) tapPiece(+b.dataset.piece); });
      b.addEventListener("pointerdown", (e) => grab(e, +b.dataset.piece));
    });
    $("#fg-run").addEventListener("click", run);
    $("#fg-help").addEventListener("click", help);
  }
  function redraw(focusSel) {
    drawPaper(); drawDock();
    const f = focusSel && $(focusSel);
    if (f) f.focus({ preventScroll: true });
  }

  /* กดชิ้นส่วนก่อนหรือกดช่องก่อนก็ได้ */
  function tapPiece(i) {
    if (g.busy) return;
    if (g.selS) { place(i, g.selS); return; }
    g.selP = g.selP === i ? -1 : i; g.msg = "";
    redraw(`[data-piece="${i}"]`);
  }
  function tapSlot(id) {
    if (g.busy) return;
    if (g.selP >= 0) { place(g.selP, id); return; }
    if (round().put[id] !== undefined) { delete round().put[id]; g.selS = ""; } else g.selS = g.selS === id ? "" : id;
    g.msg = "";
    redraw(`[data-slot="${id}"]`);
  }
  function place(i, id) {
    const r = round();
    Object.keys(r.put).forEach((s) => { if (r.put[s] === i) delete r.put[s]; });
    if (id) r.put[id] = i;
    Object.assign(g, { selP: -1, selS: "", msg: "", hint: g.hint === id ? "" : g.hint });
    redraw(left(r) ? (id ? `[data-slot="${id}"]` : "") : "#fg-run");
  }

  /* ลาก: เริ่มนับเป็นการลากเมื่อขยับเกิน 6px ไม่อย่างนั้นถือเป็นการกด */
  let drag = null;
  function grab(e, i) {
    if (!g || g.busy || e.button) return;
    g.dragged = false;
    drag = { i, x: e.clientX, y: e.clientY, id: e.pointerId, el: null };
  }
  function slotAt(x, y) {
    let best = "", dist = Infinity;
    $$("[data-slot]").forEach((el) => {
      const b = el.getBoundingClientRect();
      if (x < b.left - 14 || x > b.right + 14 || y < b.top - 10 || y > b.bottom + 10) return;
      const d = Math.hypot(x - (b.left + b.right) / 2, y - (b.top + b.bottom) / 2);
      if (d < dist) { dist = d; best = el.dataset.slot; }
    });
    return best;
  }
  function endDrag() { if (drag && drag.el) drag.el.remove(); drag = null; }
  document.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.el) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.el = document.createElement("div");
      drag.el.className = "fg-ghost";
      drag.el.innerHTML = pieceSvg(round().pieces[drag.i]);
      document.body.appendChild(drag.el);
      g.dragged = true;
    }
    drag.el.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -60%)`;
    const over = slotAt(e.clientX, e.clientY);
    $$("[data-slot]").forEach((el) => el.classList.toggle("over", el.dataset.slot === over));
  });
  document.addEventListener("pointerup", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { i, el } = drag;
    endDrag();
    if (!el || !g || g.busy) return;
    place(i, slotAt(e.clientX, e.clientY));
    setTimeout(() => { if (g) g.dragged = false; }, 0); // กัน click ที่ตามหลังการปล่อย
  });
  document.addEventListener("pointercancel", () => {
    endDrag();
    $$(".over").forEach((el) => el.classList.remove("over"));
    if (g) g.dragged = false;
  });

  /* ---------- คำใบ้ / เฉลย ---------- */
  function help() {
    const r = round();
    if (g.busy) return;
    if (r.fails >= PT.length - 1) { r.shown = true; r.done = true; showDone(); return; }
    r.fails++;
    const byId = (id) => r.chart.nodes.find((n) => n.id === id);
    const id = r.slots.find((s) => !same(r.pieces[r.put[s]], byId(s))) || r.slots[0], n = byId(id);
    delete r.put[id];
    Object.assign(g, { hint: id, selS: id, selP: -1, msg: `<b>คำใบ้ ช่องที่ ${r.slots.indexOf(id) + 1}</b> ${KIND[n.k][2]} จึงใช้${KIND[n.k][1]}` });
    redraw(`[data-slot="${id}"]`); reveal(id);
  }
  function reveal(id) { // เลื่อนให้เห็นช่อง โดยไม่ถูกแผงชิ้นส่วนด้านล่างบัง
    const el = $(`[data-node="${id}"]`);
    if (!el) return;
    const b = el.getBoundingClientRect(), dock = $("#fg-dock").getBoundingClientRect();
    const low = dock.top > b.bottom || dock.left < b.right ? Math.min(dock.top, innerHeight) : innerHeight;
    if (b.top < 90 || b.bottom > low - 8) window.scrollBy({ top: b.top - Math.max(90, (90 + low) / 2 - b.height / 2), behavior: calm() ? "auto" : "smooth" });
  }

  /* ---------- รัน ---------- */
  function run() {
    const r = round(), me = g;
    if (g.busy || left(r)) return;
    const sim = simulate(r.chart, itemsOf(r));
    r.runs++;
    if (r.first === null) r.first = sim.ok ? r.slots.length : r.slots.filter((s) => same(r.pieces[r.put[s]], r.chart.nodes.find((n) => n.id === s))).length;
    pause();
    Object.assign(g, { busy: true, selP: -1, selS: "", hint: "", msg: "" });
    drawInfo([]); drawPaper();
    $("#fg-dock").innerHTML = `<p class="fg-now" id="fg-now" aria-hidden="true"></p><div class="fg-cmd"><button type="button" class="btn fg-run" id="fg-skip">ข้ามไปดูผล</button></div>`;
    let skip = calm();
    $("#fg-skip").addEventListener("click", () => { skip = true; });
    $("#fg-skip").focus({ preventScroll: true });
    animate(sim, r, () => skip || g !== me, () => { if (g === me) afterRun(sim, r); });
  }
  function animate(sim, r, skipped, done) {
    const svg = $(".fg-chart"), NS = "http://www.w3.org/2000/svg";
    const token = document.createElementNS(NS, "g");
    token.setAttribute("class", "fg-token");
    token.innerHTML = `<circle r="17"/><svg x="-15" y="-15" width="30" height="30" viewBox="0 0 64 64">${kamome("t").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "")}</svg>`;
    svg.appendChild(token);
    const edge = (a, b) => svg.querySelector(`[data-edge="${a}-${b}"]`);
    const steps = [];
    sim.cases.forEach((c, n) => {
      const prev = n ? sim.cases[n - 1] : null;
      c.path.slice(0, 26).forEach((id, k) => {
        const from = k ? c.path[k - 1] : prev && prev.loop ? prev.path[prev.path.length - 1] : "";
        steps.push({ n, id, from, first: !k, last: k === Math.min(c.path.length, 26) - 1 });
      });
    });
    const speed = Math.max(150, Math.min(420, 9000 / steps.length)); // รวมแล้วไม่เกินราว 9 วินาที
    let k = 0, t0 = 0, len = 0, line = null;
    function enter() {
      const s = steps[k];
      if (s.first) { svg.querySelectorAll(".at, .went").forEach((el) => el.classList.remove("at", "went")); $("#fg-now").textContent = "กำลังรัน " + sim.cases[s.n].label; }
      line = s.from ? edge(s.from, s.id) : null;
      if (line) { line.classList.add("went"); len = line.getTotalLength(); }
      t0 = performance.now();
    }
    function arrive() {
      const s = steps[k], el = svg.querySelector(`[data-node="${s.id}"]`);
      svg.querySelectorAll(".at").forEach((x) => x.classList.remove("at"));
      el.classList.add("at");
      if (s.last) drawInfo(sim.cases.slice(0, s.n + 1));
      reveal(s.id);
    }
    function frame(now) {
      if (skipped()) { done(); return; }
      const f = Math.min(1, Math.max(0, now - t0) / speed), move = Math.min(1, f / .6);
      if (line) { const p = line.getPointAtLength(len * move); token.setAttribute("transform", `translate(${p.x} ${p.y})`); }
      else { const n = r.chart.nodes.find((x) => x.id === steps[k].id); token.setAttribute("transform", `translate(${cx(n)} ${top(n) + 4})`); }
      if (move === 1 && !steps[k].there) { steps[k].there = true; arrive(); }
      if (f === 1) { if (++k >= steps.length) { done(); return; } enter(); }
      requestAnimationFrame(frame);
    }
    enter(); requestAnimationFrame(frame);
  }
  function afterRun(sim, r) {
    g.busy = false;
    if (sim.ok) {
      r.points = PT[Math.min(r.fails, PT.length - 1)];
      r.done = true;
      g.points += r.points; $("#dt-pts").textContent = g.points;
      drawInfo(sim.cases); showDone();
      return;
    }
    r.fails++;
    const bad = sim.cases[sim.cases.length - 1];
    g.msg = `<b>${bad.bad ? "ผังหยุดตรงนี้" : "ผลยังไม่ตรง"}</b> ${esc(bad.msg)}`;
    drawInfo(sim.cases); redraw(); resume();
    const svg = $(".fg-chart");
    bad.path.forEach((id, k) => {
      svg.querySelector(`[data-node="${id}"]`).classList.add("trail");
      const e = k && svg.querySelector(`[data-edge="${bad.path[k - 1]}-${id}"]`);
      if (e) e.classList.add("went");
    });
    if (bad.bad) { svg.querySelector(`[data-node="${bad.bad}"]`).classList.add("stop"); reveal(bad.bad); }
  }
  function showDone() {
    const r = round(), last = g.at === g.rounds.length - 1;
    pause();
    Object.assign(g, { selP: -1, selS: "", hint: "", msg: "" });
    $("#fg-paper").innerHTML = chartSvg(r.chart, { item: itemsOf(r, r.shown), slots: r.slots, live: false });
    $("#fg-dock").innerHTML = `
      <div class="fg-done">
        <h3 tabindex="-1">${r.shown ? "เฉลยผังงาน" : `ผังทำงานถูกต้อง ได้ ${r.points} คะแนน`}</h3>
        <p>${esc(r.chart.why)}</p>
        <button type="button" class="btn fg-run" id="fg-next">${last ? "ดูผลของด่านนี้" : "ไปผังที่ " + (g.at + 2)}</button>
      </div>`;
    $("#fg-next").addEventListener("click", () => {
      if (last) { finish(true); return; }
      g.at++; openChart(); resume();
    });
    $("#fg-next").focus({ preventScroll: true });
  }

  /* ---------- ผลและเฉลย ---------- */
  function reviewHtml(rounds, key) {
    return `<div class="dt-review fg-review">${rounds.map((r, n) => {
      const mark = key ? "" : r.shown ? "ดูเฉลย" : !r.done ? "ยังไม่ผ่าน" : r.fails ? "เคยรันไม่ผ่านหรือใช้คำใบ้" : "";
      return `<section><h4>ผังที่ ${n + 1} ${esc(r.chart.title)}</h4>
        <div class="fg-paper">${chartSvg(r.chart, { item: (x) => ({ k: x.k, op: x }), slots: key ? r.chart.nodes.filter((x) => x.blank).map((x) => x.id) : r.slots, live: false })}</div>
        <p>${mark ? `<em>${mark}</em>` : ""}${esc(r.chart.why)}</p></section>`;
    }).join("")}</div>`;
  }
  function finish(complete) {
    pause();
    const r = g, seconds = spent();
    stopGame();
    const passed = r.rounds.filter((x) => x.done && !x.shown).length, shown = r.rounds.filter((x) => x.shown).length;
    const bonus = complete && r.limit && !shown ? Math.floor((r.limit - seconds) / BONUS_EVERY) : 0;
    const acc = r.points / MAX, stars = !complete || !passed ? 0 : acc >= 0.85 ? 3 : acc >= 0.55 ? 2 : 1;
    const first = r.rounds.reduce((a, x) => a + (x.first || 0), 0), total = r.rounds.reduce((a, x) => a + x.slots.length, 0);
    const runs = r.rounds.reduce((a, x) => a + x.runs, 0);
    const plays = saveRecord(r.c.id, stars, r.points + bonus);
    const st = window.StudentStore && window.StudentStore.getActiveStudent();
    if (st && st.email && st.id !== window.StudentStore.GUEST_ID && window.SheetsSync && window.SheetsSync.logGame) {
      // ช่อง "เรียง" ใน Game_Logs = จำนวนช่องที่ถูกตั้งแต่รันครั้งแรก, "จำนวนครั้งที่ตรวจลำดับ" = จำนวนครั้งที่กดรัน
      window.SheetsSync.logGame({
        game: "ผังงานต่อให้ครบ", level: `ด่านที่ ${r.i + 1} ${r.c.title}`, mode: r.limit ? "จับเวลา" : "ฝึก",
        result: !complete ? `หมดเวลา ผ่าน ${passed} ผัง` : shown ? `ผ่าน ${passed} ผัง ดูเฉลย ${shown} ผัง` : "ผ่านครบ 2 ผัง",
        attempt: plays, score: r.points, max: MAX, bonus, seconds,
        first: { order: first }, total: { order: total }, orderTries: runs, orderSolved: passed === r.rounds.length
      });
    }
    const next = STAGES[r.i + 1];
    root.innerHTML = `
      <section class="dt-result">
        <p class="dt-tag">ด่านที่ ${r.i + 1} ${esc(r.c.title)}</p>
        <h2 tabindex="-1">${complete ? (passed === r.rounds.length ? "ต่อผังครบและทำงานถูกต้อง" : `ผ่าน ${passed} จาก ${r.rounds.length} ผัง`) : `หมดเวลา ผ่าน ${passed} จาก ${r.rounds.length} ผัง`}</h2>
        ${starsHtml(stars)}
        <dl class="dt-nums">
          <div><dt>คะแนนรวม</dt><dd>${r.points + bonus}</dd></div>
          <div><dt>ความถูกต้อง</dt><dd>${r.points}<small>/${MAX}</small></dd></div>
          <div><dt>โบนัสเวลา</dt><dd>${bonus}</dd></div>
          <div><dt>เวลาที่ใช้</dt><dd>${clock(seconds)}</dd></div>
        </dl>
        <p>เติมถูกตั้งแต่รันครั้งแรก ${first} จาก ${total} ช่อง กดรันทั้งหมด ${runs} ครั้ง</p>
        <p>${first === total ? "เลือกได้ถูกทั้งสัญลักษณ์และคำสั่งตั้งแต่ครั้งแรก" : `ก่อนกดรัน ลองไล่ผังด้วยค่าทดสอบทีละบรรทัดในใจก่อน <a href="unit2-3-flowchart.html">ทบทวนบทเรียน 2.3</a>`}</p>
        <div class="dt-actions">
          ${next ? `<button type="button" class="btn btn-primary" id="dt-next">ด่านถัดไป: ${esc(next.title)}</button>` : ""}
          <button type="button" class="btn btn-outline" id="dt-again">เล่นด่านนี้อีกครั้ง</button>
          <button type="button" class="dt-link" id="dt-all">เลือกด่านอื่น</button>
        </div>
      </section>
      <h2 class="dt-h">เฉลยผังงาน</h2>
      ${reviewHtml(r.rounds)}`;
    if (next) $("#dt-next").addEventListener("click", () => showBrief(r.i + 1));
    $("#dt-again").addEventListener("click", () => showBrief(r.i));
    $("#dt-all").addEventListener("click", () => { showMenu(); toTop(); });
    toTop(); $("h2").focus({ preventScroll: true });
    if (stars === 3 && window.CTBuddy) window.CTBuddy.confetti();
  }

  // เปลี่ยนผู้เรียนหรือเข้าสู่ระบบระหว่างอยู่หน้าเลือกด่าน → แสดงสถิติของคนนั้น
  window.addEventListener("ct:studentchange", () => { if (!g && $(".dt-cases")) showMenu(); });
  window.FlowchartGame = { STAGES, makeRound, simulate }; // ใช้ตรวจโจทย์
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", showMenu) : showMenu();
})();
