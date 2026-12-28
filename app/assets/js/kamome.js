/* ==========================================================================
   เกมพา Kamome กลับรัง (kamome-game.html) หน่วยที่ 2 อัลกอริทึม: ลำดับ วนซ้ำ และเงื่อนไข
   นักเรียนเรียงบล็อกคำสั่ง (แตะเพื่อเพิ่ม หรือลากไปวาง) แล้วกดรันดู Kamome ทำตามทีละคำสั่ง
   เนื้อหาทั้งหมดอยู่ใน STAGES ที่เดียว: 5 ด่าน ด่านละ 3 ภารกิจ
     maps  = [[แถวของแผนที่ 5 แถว x 7 ช่อง, ทิศเริ่มต้น 0 ขึ้น 1 ขวา 2 ลง 3 ซ้าย]]  # สิ่งกีดขวาง  . ทางว่าง  S จุดเริ่ม  N รัง
             ถ้ามี 2 แผนที่ โปรแกรมชุดเดียวต้องพาถึงรังทั้งสองแผนที่
     target = จำนวนคำสั่งที่ได้ 3 ดาว (นับทุกบล็อก รวมบล็อกวนซ้ำและเงื่อนไข)
     answer = เฉลยแบบย่อ: f เดินหน้า  l เลี้ยวซ้าย  r เลี้ยวขวา  4{..} วน 4 ครั้ง  U{..} วนจนถึงรัง
              F{..}{..} ถ้าข้างหน้าว่าง ไม่เช่นนั้น  (L ทางซ้ายว่าง, R ทางขวาว่าง)
     {l} {r} ในคำใบ้ = ซ้าย/ขวา  เพราะแต่ละรอบแผนที่อาจกลับด้านซ้ายขวา เพื่อนข้างกันจึงได้คำตอบไม่เหมือนกัน
   ผลทุกรอบ (เฉพาะนักเรียนที่เข้าสู่ระบบ) ส่งไปแท็บ Game_Logs ผ่าน SheetsSync.logGame
   โครงหน้าใช้คลาส dt-* ร่วมกับเกมนักสืบแยกปัญหา (detective.css)
   ========================================================================== */
(function () {
  "use strict";

  const PT_REACH = [20, 15, 10], PT_SHORT = [0, 0, 5, 10]; // ถึงรังในการรันครั้งที่ 1/2/3+ และคะแนนตามดาว
  const NEAR = 2;          // เกินเป้าหมายไม่เกินเท่านี้ได้ 2 ดาว
  const MAX_BLOCKS = 24, MAX_STEPS = 500, ANSWER_AFTER = 3;
  const W = 7, H = 5, CELL = 60;
  const STORE = "ct_m4_kamome_v1", GAME = "พา Kamome กลับรัง";

  const root = document.getElementById("kamome");
  if (!root) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = (q) => root.querySelector(q);
  const $$ = (q) => Array.from(root.querySelectorAll(q));
  const clock = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- ด่านและภารกิจ ---------- */
  const STAGES = [
    { id: "beach", title: "ชายหาด", level: "ง่าย", icon: "🏖️", goal: "เรียงลำดับคำสั่ง", tools: "flr",
      story: "Kamome ออกมาหาปลาแล้วหลงทาง บอกทางกลับรังทีละคำสั่ง คำสั่งไหนมาก่อน Kamome ทำก่อน",
      lesson: "ลำดับ: คำสั่งชุดเดียวกัน ถ้าสลับลำดับ ผลจะเปลี่ยน",
      missions: [
        { title: "เลี้ยวครั้งเดียว", target: 5, answer: "ffrff", maps: [[["#######", "#S..###", "###.###", "###N###", "#######"], 1]],
          hints: ["นับช่องจาก Kamome ถึงมุมก่อน แล้วค่อยเลี้ยว", "เลี้ยวแล้ว Kamome ยังอยู่ช่องเดิม ต้องสั่งเดินหน้าต่อด้วย"] },
        { title: "ซ้ายหรือขวา", target: 8, answer: "fflffrff", maps: [[["#######", "###..N#", "###.###", "#S..###", "#######"], 1]],
          hints: ["ซ้ายและขวานับจากด้านที่ Kamome หันอยู่ ไม่ใช่ซ้ายขวาของจอ", "มุมแรกเลี้ยว{l} มุมที่สองเลี้ยว{r}"] },
        { title: "สองเส้นทาง", target: 11, answer: "lffrffffrff", maps: [[["#.....#", "#.###.#", "#S#..N#", "#.#.###", "#...###"], 1]],
          hints: ["ทั้งสองเส้นทางเดินไกลเท่ากัน แต่เลี้ยวไม่เท่ากัน", "เส้นทางด้านบนเลี้ยวน้อยกว่า เริ่มจากเลี้ยว{l}ก่อนเดิน"] }
      ] },

    { id: "pier", title: "ท่าเรือ", level: "ง่าย", icon: "⚓", goal: "วนซ้ำตามจำนวนครั้ง", tools: "flrC",
      story: "ทางที่ท่าเรือยาวขึ้น แต่มีช่วงที่ทำเหมือนเดิมหลายครั้ง ใส่คำสั่งที่ซ้ำไว้ในบล็อกวนซ้ำ จะได้ไม่ต้องสั่งทีละครั้ง",
      lesson: "วนซ้ำ: หาส่วนที่ซ้ำให้เจอ แล้วสั่งครั้งเดียวให้ทำหลายรอบ",
      missions: [
        { title: "สะพานยาว", target: 2, answer: "6{f}", maps: [[["#######", "#######", "S.....N", "#######", "#######"], 1]],
          hints: ["ทั้งเส้นทางใช้คำสั่งเดียวซ้ำ ๆ", "วางเดินหน้าไว้ในบล็อกวนซ้ำ แล้วตั้งเป็น 6 ครั้ง"] },
        { title: "บันไดท่าเรือ", target: 5, answer: "4{frfl}", maps: [[["####.N#", "###..##", "##..###", "#..####", "#S#####"], 0]],
          hints: ["ลองเขียนคำสั่งของบันไดขั้นแรก แล้วดูว่าขั้นที่สองเหมือนกันไหม", "หนึ่งขั้นคือ เดินหน้า เลี้ยว{r} เดินหน้า เลี้ยว{l} แล้วทำซ้ำทุกขั้น"] },
        { title: "อ้อมเรือใหญ่", target: 4, answer: "3{4{f}r}", maps: [[["#.....#", "#.###.#", "#.###.#", "#.###.#", "#S###N#"], 0]],
          hints: ["ทั้งสามด้านยาวเท่ากัน และจบด้วยการเลี้ยวไปทางเดียวกัน", "วางวนซ้ำซ้อนในวนซ้ำ วงในเดิน 4 ช่อง วงนอกทำ 3 ด้าน"] }
      ] },

    { id: "fog", title: "หมอกทะเล", level: "ปานกลาง", icon: "🌫️", goal: "วนซ้ำจนกว่าจะถึงรัง", tools: "flrU",
      story: "หมอกลงจนไม่รู้ว่ารังอยู่ไกลแค่ไหน เขียนโปรแกรมชุดเดียวให้ใช้ได้ทั้งทางสั้นและทางยาว",
      lesson: "วนซ้ำแบบมีเงื่อนไขหยุด: ไม่ต้องรู้จำนวนรอบล่วงหน้า",
      missions: [
        { title: "ใกล้หรือไกล", target: 2, answer: "U{f}", maps: [[["#######", "#######", "#S..N##", "#######", "#######"], 1], [["#######", "#######", "S.....N", "#######", "#######"], 1]],
          hints: ["แผนที่ ก กับ ข ยาวไม่เท่ากัน การนับช่องจึงใช้ไม่ได้", "วางเดินหน้าไว้ในบล็อกวนจนกว่าจะถึงรัง"] },
        { title: "บันไดในหมอก", target: 5, answer: "U{frfl}", maps: [[["#######", "#######", "##.N###", "#..####", "#S#####"], 0], [["####.N#", "###..##", "##..###", "#..####", "#S#####"], 0]],
          hints: ["ทั้งสองแผนที่เป็นบันไดแบบเดียวกัน ต่างกันที่จำนวนขั้น", "เขียนคำสั่งของบันไดหนึ่งขั้น แล้วใส่ทั้งชุดไว้ในบล็อกวนจนกว่าจะถึงรัง"] },
        { title: "ขั้นบันไดกว้าง", target: 6, answer: "U{fflfr}", maps: [[["#######", "#######", "##..N##", "S..####", "#######"], 1], [["#######", "####..N", "##...##", "S..####", "#######"], 1]],
          hints: ["หนึ่งขั้นของแผนที่นี้เดินแนวนอน 2 ช่อง แล้วเดินขึ้น 1 ช่อง", "จบหนึ่งขั้นแล้ว Kamome ต้องหันทางเดิม เหมือนตอนเริ่ม"] }
      ] },

    { id: "city", title: "เมืองใหญ่", level: "ปานกลาง", icon: "🏙️", goal: "เงื่อนไขจากเซนเซอร์", tools: "flrUI",
      story: "Kamome ติดเซนเซอร์แล้ว ตรวจได้ว่าข้างหน้า ทางซ้าย หรือทางขวาว่างหรือไม่ ใช้บล็อกถ้าให้ Kamome ตัดสินใจเองที่ทางแยก",
      lesson: "เงื่อนไข: ตรวจค่าก่อนแล้วค่อยเลือกทำ แบบเดียวกับบอร์ด Arduino อ่านเซนเซอร์แล้วสั่งมอเตอร์",
      missions: [
        { title: "เจอมุมแล้วเลี้ยว", target: 4, answer: "U{F{f}{r}}", maps: [[["S.....#", "#####.#", "#N###.#", "#.###.#", "#.....#"], 1], [["##S...#", "#####.#", "#####.#", "####N.#", "#######"], 1]],
          hints: ["ทุกมุมเลี้ยวไปทางเดียวกัน ต่างกันแค่ความยาวของแต่ละด้าน", "ถ้าข้างหน้าว่างให้เดินหน้า ไม่เช่นนั้นให้เลี้ยว{r}"] },
        { title: "เลี้ยวได้สองทาง", target: 6, answer: "U{F{f}{L{l}{r}}}", maps: [[["######N", "######.", "######.", "##.....", "S..####"], 1], [["S..####", "##.####", "##.....", "######.", "####N.."], 1]],
          hints: ["เมื่อข้างหน้าตัน ต้องตรวจอีกครั้งว่าทางไหนว่าง", "วางบล็อกถ้าอีกอันไว้ในช่องไม่เช่นนั้น เพื่อเลือกเลี้ยวซ้ายหรือขวา"] },
        { title: "ตรอกหลอกตา", target: 7, answer: "U{R{rf}{F{f}{l}}}", maps: [[["S..#..N", "##.#.##", "#.....#", "#.#.#.#", "###.###"], 1], [["#.#.###", "S.....#", "##.##.#", "##.#..#", "#####N#"], 1]],
          hints: ["มีทางตันหลายจุด ลองนึกว่าเดินโดยเอามือ{r}แตะกำแพงไว้ตลอด", "ตรวจทาง{r}ก่อนเสมอ ถ้าว่างให้เลี้ยว{r}แล้วเดินหน้า ถ้าไม่ว่างค่อยดูข้างหน้า"] }
      ] },

    { id: "storm", title: "ฝ่าพายุ", level: "ยาก", icon: "⛈️", goal: "เลือกใช้ทุกอย่างร่วมกัน", tools: "flrCUI",
      story: "พายุเข้าแล้ว ทางเปิดหลายทางแต่พาหลงได้ ครั้งนี้มีบล็อกครบทุกแบบ เลือกเองว่าแผนที่ไหนควรใช้อะไร",
      lesson: "ออกแบบอัลกอริทึม: เลือกเครื่องมือให้เหมาะกับปัญหา แล้วทดสอบกับหลายกรณี",
      missions: [
        { title: "หลายจังหวะ", target: 10, answer: "3{flfr}3{f}r2{f}", maps: [[[".#####.", "#.#....", "#...#..", "#..#..N", "S.#.#.#"], 1]],
          hints: ["แบ่งเส้นทางเป็นช่วง ช่วงแรกเป็นบันได ช่วงหลังเป็นทางตรง", "ใช้วนซ้ำแยกกันช่วงละบล็อก บันไดมี 3 ขั้น"] },
        { title: "เดินทีละสองช่อง", target: 6, answer: "U{ffL{l}{r}}", maps: [[["#S...#.", ".....##", "#......", ".#.N#..", ".#....#"], 1], [["......#", "..N..##", "....S..", "..##.#.", ".#....."], 1]],
          hints: ["Kamome ต้องเลี้ยวทุก 2 ช่อง แม้ข้างหน้าจะยังว่าง", "เดินหน้า 2 ครั้ง แล้วตรวจทาง{l} ถ้าว่างให้เลี้ยว{l} ไม่เช่นนั้นเลี้ยว{r}"] },
        { title: "เลือกมือให้ถูก", target: 7, answer: "U{L{lf}{F{f}{r}}}", maps: [[["..###N#", "....#..", "##.....", ".S.####", "...#..."], 1], [["..#..N.", ".#..##.", "#...S#.", ".......", ".#.#..."], 1]],
          hints: ["วิธีแตะกำแพงจากด่านเมืองใหญ่ใช้ได้ แต่มือข้างหนึ่งจะพาวนไม่จบ", "ตรวจทาง{l}ก่อนเสมอ ถ้าว่างให้เลี้ยว{l}แล้วเดินหน้า ถ้าไม่ว่างค่อยดูข้างหน้า"] }
      ] }
  ];
  const PER = 3, MAX = PER * (PT_REACH[0] + PT_SHORT[3]);

  /* ---------- บล็อกคำสั่ง ---------- */
  const ICON = {
    f: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 12H15V21H9V12H4z" fill="currentColor"/></svg>',
    l: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3 2 9.5 9 16V12h6a2 2 0 0 1 2 2v7h4v-7a6 6 0 0 0-6-6.5H9z" fill="currentColor"/></svg>',
    C: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 0 8 8h-3.2A4.8 4.8 0 1 1 12 7.2V11l6-5.5L12 0z" fill="currentColor"/></svg>',
    I: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 22 12 12 22 2 12z" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>'
  };
  ICON.r = ICON.l.replace("<path", '<path transform="matrix(-1 0 0 1 24 0)"');
  ICON.U = ICON.C;
  const TOOL = { // ชื่อเต็ม, กลุ่มสี, ชื่อสั้นบนจอมือถือ
    f: ["เดินหน้า", "move", "เดินหน้า"], l: ["เลี้ยวซ้าย", "move", "ซ้าย"], r: ["เลี้ยวขวา", "move", "ขวา"],
    C: ["วนซ้ำ", "loop", "วนซ้ำ"], U: ["วนจนกว่าจะถึงรัง", "loop", "จนถึงรัง"], I: ["ถ้า…", "cond", "ถ้า"]
  };
  const SENSE = { F: "ข้างหน้าว่าง", L: "ทางซ้ายว่าง", R: "ทางขวาว่าง" };
  const isBox = (b) => b.t === "C" || b.t === "U" || b.t === "I";

  let uid = 0;
  function make(t) {
    const b = { id: ++uid, t };
    if (isBox(b)) b.body = [];
    if (t === "C") b.n = 3;
    if (t === "I") { b.s = "F"; b.alt = []; }
    return b;
  }
  /* แปลงเฉลยแบบย่อเป็นบล็อก */
  function parse(text) {
    let i = 0;
    const list = () => {
      const out = [];
      while (i < text.length && text[i] !== "}") {
        const c = text[i++];
        if ("flr".includes(c)) { out.push(make(c)); continue; }
        const b = make(/\d/.test(c) ? "C" : c === "U" ? "U" : "I");
        if (b.t === "C") b.n = +c;
        if (b.t === "I") b.s = c;
        i++; b.body = list(); i++;
        if (b.t === "I") { i++; b.alt = list(); i++; }
        out.push(b);
      }
      return out;
    };
    return list();
  }
  const count = (list) => list.reduce((n, b) => n + 1 + (b.body ? count(b.body) : 0) + (b.alt ? count(b.alt) : 0), 0);

  /* โปรแกรมเดียวกันเขียนแบบ Arduino ให้เห็นว่าบล็อกคือโค้ดแบบไหน */
  function toCode(list, depth, loops) {
    const pad = "  ".repeat(depth || 0), d = depth || 0, k = "ijkmnpqrst"[loops || 0] || "z";
    const C = { F: "frontClear()", L: "leftClear()", R: "rightClear()" };
    return list.map((b) => {
      if (b.t === "f") return pad + "forward();\n";
      if (b.t === "l") return pad + "turnLeft();\n";
      if (b.t === "r") return pad + "turnRight();\n";
      if (b.t === "C") return `${pad}for (int ${k} = 0; ${k} < ${b.n}; ${k}++) {\n${toCode(b.body, d + 1, (loops || 0) + 1)}${pad}}\n`;
      if (b.t === "U") return `${pad}while (!atNest()) {\n${toCode(b.body, d + 1, loops)}${pad}}\n`;
      return `${pad}if (${C[b.s]}) {\n${toCode(b.body, d + 1, loops)}${pad}}${b.alt.length ? ` else {\n${toCode(b.alt, d + 1, loops)}${pad}}` : ""}\n`;
    }).join("");
  }

  /* ---------- เดินตามโปรแกรม ---------- */
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const cellAt = (m, x, y) => (y >= 0 && y < H && x >= 0 && x < W ? m.rows[y][x] : "#");
  function startOf(m) {
    const y = m.rows.findIndex((r) => r.includes("S"));
    return { x: m.rows[y].indexOf("S"), y, d: m.d };
  }
  /* คืน { steps: [{id, x, y, d, sense?}], end: "nest" | "crash" | "short" | "loop", ... } ; d ไม่ตัดรอบ 4 เพื่อให้ภาพหมุนทางสั้น */
  function simulate(m, prog) {
    const p = startOf(m), steps = [];
    let work = 0, seq = 0;
    const face = (t) => (((p.d + t) % 4) + 4) % 4;
    const open = (t) => { const v = DIR[face(t)]; return cellAt(m, p.x + v[0], p.y + v[1]) !== "#"; };
    const push = (b, more) => steps.push(Object.assign({ id: b.id, x: p.x, y: p.y, d: p.d }, more));
    const spend = () => { if (++work > MAX_STEPS) throw { end: "loop" }; };
    function run(list) {
      for (const b of list) {
        spend();
        if (b.t === "f") {
          seq++;
          const v = DIR[face(0)], x = p.x + v[0], y = p.y + v[1];
          if (!open(0)) { push(b, { hit: [v[0], v[1]] }); throw { end: "crash", id: b.id, seq, out: x < 0 || y < 0 || x >= W || y >= H }; }
          p.x = x; p.y = y; push(b);
          if (cellAt(m, x, y) === "N") throw { end: "nest" };
        } else if (b.t === "l" || b.t === "r") { seq++; p.d += b.t === "l" ? -1 : 1; push(b); }
        else if (b.t === "C") for (let i = 1; i <= b.n; i++) { push(b, { round: i }); run(b.body); }
        else if (b.t === "U") for (;;) { spend(); push(b, { round: 0 }); run(b.body); }
        else { const yes = open({ F: 0, L: -1, R: 1 }[b.s]); push(b, { sense: yes, side: { F: 0, L: -1, R: 1 }[b.s] }); run(yes ? b.body : b.alt); }
      }
    }
    let res = { end: "short" };
    try { run(prog); } catch (e) { if (!e.end) throw e; res = e; }
    return Object.assign(res, { steps });
  }

  /* กลับด้านซ้ายขวาของภารกิจ */
  function mirror(q) {
    const swap = { l: "r", r: "l", L: "R", R: "L" };
    return Object.assign({}, q, {
      flip: true,
      answer: q.answer.replace(/[lrLR]/g, (c) => swap[c]),
      maps: q.maps.map(([rows, d]) => [rows.map((r) => r.split("").reverse().join("")), d % 2 ? 4 - d : d])
    });
  }
  const say = (q, text) => text.replace(/\{([lr])\}/g, (_, c) => ((c === "l") !== Boolean(q.flip) ? "ซ้าย" : "ขวา"));
  function makeMission(q, flip) {
    const m = flip ? mirror(q) : Object.assign({}, q);
    m.maps = m.maps.map(([rows, d]) => ({ rows, d }));
    return Object.assign(m, { runs: 0, fails: 0, reach: 0, stars: 0, used: 0, best: null, shown: false, prog: [] });
  }

  /* ---------- วาดแผนที่ ---------- */
  const SCENERY = [
    '<ellipse cx="30" cy="48" rx="14" ry="4" fill="#0b1f4d" opacity=".25"/><rect x="27" y="34" width="6" height="14" rx="2" fill="#7c4a1e"/><circle cx="30" cy="25" r="15" fill="#15803d"/><circle cx="25" cy="20" r="6" fill="#4ade80" opacity=".5"/>',
    '<ellipse cx="30" cy="46" rx="19" ry="5" fill="#0b1f4d" opacity=".25"/><path d="M11 45 18 24 30 17 43 25 49 45Z" fill="#64748b"/><path d="M18 24 30 17 33 30 22 34Z" fill="#a8b5c7"/>',
    '<ellipse cx="30" cy="49" rx="17" ry="4" fill="#0b1f4d" opacity=".25"/><rect x="16" y="26" width="28" height="22" rx="2" fill="#fef3c7"/><path d="M11 28 30 11 49 28Z" fill="#c2410c"/><rect x="26" y="35" width="8" height="13" fill="#7c4a1e"/>',
    '<ellipse cx="30" cy="48" rx="15" ry="4" fill="#0b1f4d" opacity=".25"/><path d="M30 8 42 28H36L46 46H14L24 28H18Z" fill="#166534"/><path d="M30 8 24 28 30 24Z" fill="#4ade80" opacity=".5"/>'
  ];
  const STORM = '<ellipse cx="30" cy="50" rx="15" ry="3" fill="#0b1f4d" opacity=".25"/><path d="M15 36a9 9 0 0 1 2-17.5A13 13 0 0 1 42 17a10 10 0 0 1 3 19Z" fill="#475569"/><path d="m31 32-8 11h6l-3 9 10-13h-6l4-7Z" fill="#fbbf24"/>';
  const NEST = '<ellipse cx="30" cy="44" rx="23" ry="7" fill="#0b1f4d" opacity=".25"/><path d="M7 31c0 12 10 18 23 18s23-6 23-18c-6 5-40 5-46 0Z" fill="#92400e"/><ellipse cx="30" cy="30" rx="23" ry="8" fill="#b45309"/><ellipse cx="30" cy="30" rx="17" ry="5" fill="#5b2a0b"/><ellipse cx="24" cy="27" rx="5" ry="6.5" fill="#e0f2fe"/><ellipse cx="35" cy="27" rx="5" ry="6.5" fill="#fff"/><path d="M8 34q22 9 44 0M10 40q20 8 40 0" fill="none" stroke="#d97706" stroke-width="2"/>';
  function birdSvg(small) { // ใช้ Kamome ตัวเดิมของแอป เปลี่ยน id ของ gradient ไม่ให้ชนกับตัวที่มุมจอ
    const svg = window.CTBuddy && window.CTBuddy.svg;
    if (!svg) return "";
    const s = svg.replace(/(id="|#)kb/g, "$1kgb");
    return small ? s.replace("<svg ", '<svg x="-21" y="-21" width="42" height="42" ') : s;
  }
  const DIR_TH = ["ขึ้นด้านบน", "ไปทางขวาของจอ", "ลงด้านล่าง", "ไปทางซ้ายของจอ"];
  function mapSvg(m, opts) {
    const o = opts || {}, s = startOf(m);
    let cells = "";
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = cellAt(m, x, y), at = `transform="translate(${x * CELL} ${y * CELL})"`;
      if (c === "#") cells += `<g ${at}><rect width="60" height="60" fill="${(x + y) % 2 ? "#8fd3a8" : "#9adbb2"}"/>${o.storm && (x * 3 + y * 5) % 3 === 0 ? STORM : SCENERY[(x * 7 + y * 11 + x * y) % SCENERY.length]}</g>`;
      else cells += `<g ${at}><rect width="60" height="60" fill="#fdf3d3" stroke="#e2cf97"/>${c === "N" ? NEST : ""}</g>`;
    }
    const label = `แผนที่ ${W} คูณ ${H} ช่อง Kamome อยู่คอลัมน์ ${s.x + 1} แถว ${s.y + 1} หัน${DIR_TH[s.d]} รังอยู่${m.rows.map((r, y) => (r.includes("N") ? `คอลัมน์ ${r.indexOf("N") + 1} แถว ${y + 1}` : "")).join("")}`;
    const heading = '<path class="kg-point" d="M0 -36 L11 -21 A24 24 0 0 0 -11 -21Z"/>';
    return `<svg class="kg-map" viewBox="0 0 ${W * CELL} ${H * CELL}" role="img" aria-label="${label}">${cells}<g class="kg-trail"></g>
      <g class="kg-bird" style="transform:translate(${s.x * CELL + 30}px,${s.y * CELL + 30}px)"><g class="kg-turn" style="transform:rotate(${s.d * 90}deg)"><circle r="24" fill="#0b1f4d"/>${heading}</g>${birdSvg(true)}</g></svg>`;
  }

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

  /* ---------- สถานะรอบที่กำลังเล่น ---------- */
  let g = null;
  const spent = () => Math.floor((performance.now() - g.t0) / 1000);
  function stopGame() {
    if (g) { clearInterval(g.timer); g.play = 0; }
    g = null;
    dropDrag();
    document.body.classList.remove("dt-playing");
  }
  function toTop() { window.scrollTo(0, 0); }
  const mission = () => g.missions[g.at];

  /* ---------- หน้าเลือกด่าน ---------- */
  function showMenu() {
    stopGame();
    document.body.classList.remove("dt-inner");
    const rec = records();
    const staff = window.SheetsSync && window.SheetsSync.getTeacherSession();
    const teacher = Boolean(staff && (staff.role === "teacher" || staff.role === "admin"));
    root.innerHTML = `
      <section class="dt-intro">
        <div class="dt-kamome" aria-hidden="true">${birdSvg()}<svg class="dt-lens" viewBox="0 0 60 60">${NEST}</svg></div>
        <div>
          <h2>เขียนโปรแกรมพา Kamome กลับรัง</h2>
          <p>แต่ละด่านมี ${PER} ภารกิจ ทุกภารกิจได้ดาวตามจำนวนคำสั่งที่ใช้</p>
          <ul class="kg-legend"><li><i class="kg-move">${ICON.f}</i>เคลื่อนที่</li><li><i class="kg-loop">${ICON.C}</i>วนซ้ำ</li><li><i class="kg-cond">${ICON.I}</i>เงื่อนไข</li></ul>
        </div>
      </section>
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
      ${teacher ? `<details class="dt-key"><summary>เฉลยทุกภารกิจ (เห็นเฉพาะครู)</summary><p>แผนที่อาจกลับด้านซ้ายขวาในแต่ละรอบ คำสั่งเลี้ยวจะสลับข้างตามไปด้วย นักเรียนใช้วิธีอื่นที่ถึงรังได้เช่นกัน</p>${STAGES.map((c, i) => `<h3>ด่านที่ ${i + 1} ${esc(c.title)}</h3>${reviewHtml(c, c.missions.map((q) => makeMission(q, false)), true)}`).join("")}</details>` : ""}`;
    $$("[data-stage]").forEach((b) => b.addEventListener("click", () => showBrief(+b.dataset.stage)));
  }

  /* ---------- หน้าอ่านเรื่อง ---------- */
  function showBrief(i) {
    stopGame();
    const c = STAGES[i];
    document.body.classList.add("dt-inner");
    root.innerHTML = `
      <section class="dt-brief">
        <p class="dt-tag">ด่านที่ ${i + 1} · ระดับ${c.level}</p>
        <h2 tabindex="-1">${esc(c.title)}</h2>
        <p class="dt-story">${esc(c.story)}</p>
        <ol class="dt-how">
          <li>แตะบล็อกเพื่อเพิ่มคำสั่ง หรือลากไปวางตรงที่ต้องการ แล้วกดรัน</li>
          <li>รันครั้งแรกถึงรังได้ ${PT_REACH[0]} คะแนน ครั้งที่สองได้ ${PT_REACH[1]} ครั้งต่อไปได้ ${PT_REACH[2]}</li>
          <li>ใช้คำสั่งไม่เกินเป้าหมายได้ 3 ดาว และได้เพิ่มอีก ${PT_SHORT[3]} คะแนน</li>
        </ol>
        <div class="dt-actions">
          <button type="button" class="btn btn-primary" id="dt-go">เริ่มเล่น</button>
          <button type="button" class="dt-link" id="dt-back" data-viewok>เลือกด่านอื่น</button>
        </div>
      </section>`;
    $("#dt-go").addEventListener("click", () => start(i));
    $("#dt-back").addEventListener("click", showMenu);
    toTop(); $("h2").focus({ preventScroll: true });
  }

  /* ---------- เล่น ---------- */
  function start(i) {
    stopGame();
    const c = STAGES[i];
    g = { i, c, missions: c.missions.map((q) => makeMission(q, Math.random() < 0.5)), at: 0, t0: performance.now(), points: 0, cur: { list: "root", at: 0 }, view: 0, play: 0, fast: false };
    document.body.classList.add("dt-playing");
    root.innerHTML = `
      <section class="dt-play kg-play">
        <div class="dt-bar">
          <button type="button" class="dt-quit" id="dt-quit">ออก</button>
          <b class="dt-bar-title">${esc(c.title)}</b>
          <span class="dt-score"><span id="dt-pts">0</span> คะแนน</span>
          <span class="dt-time" id="dt-time" role="timer" aria-label="เวลาที่ใช้"></span>
        </div>
        <div class="kg-left">
          <p class="kg-goal" id="kg-goal"></p>
          <div class="kg-stage" id="kg-stage"></div>
          <div class="kg-msg" id="kg-msg" role="status"></div>
        </div>
        <div class="kg-right" id="kg-right">
          <div class="kg-prog" id="kg-prog" tabindex="-1" aria-label="โปรแกรมของฉัน"></div>
          <div class="kg-tools" id="kg-tools" role="group" aria-label="บล็อกคำสั่ง แตะเพื่อเพิ่ม"></div>
          <div class="kg-runbar" id="kg-runbar"></div>
        </div>
      </section>`;
    $("#dt-quit").addEventListener("click", showMenu);
    const tick = () => { const el = $("#dt-time"); if (g && el) el.textContent = clock(spent()); };
    g.timer = setInterval(tick, 500); tick();
    openMission(); toTop();
  }

  function openMission() {
    const q = mission();
    g.cur = { list: "root", at: 0 }; g.view = 0; g.phase = "edit";
    $("#kg-goal").innerHTML = `<b>ภารกิจ ${g.at + 1}/${PER} ${esc(q.title)}</b><span><i class="kg-long">เป้าหมาย </i>3 ดาว ไม่เกิน ${q.target} คำสั่ง</span>`;
    $("#kg-tools").innerHTML = g.c.tools.split("").map((t, n) => `<button type="button" class="kg-tool kg-${TOOL[t][1]}" data-tool="${t}" aria-label="${TOOL[t][0]}">${ICON[t]}<span class="kg-long">${TOOL[t][0]}</span><span class="kg-short">${TOOL[t][2]}</span><kbd>${n + 1}</kbd></button>`).join("");
    $("#kg-right").classList.remove("won");
    drawMap(); drawProg(); drawRun();
    message(q.maps.length > 1 ? "โปรแกรมชุดเดียวต้องพาถึงรังทั้งแผนที่ ก และ ข" : g.at === 0 && g.i === 0 ? "สามเหลี่ยมสีเหลืองบอกว่า Kamome หันไปทางไหน" : "");
  }
  function message(html, kind) {
    const el = $("#kg-msg");
    el.className = "kg-msg" + (kind ? " " + kind : "");
    el.innerHTML = html;
  }
  function drawMap() {
    const q = mission(), two = q.maps.length > 1;
    $("#kg-stage").innerHTML = `${two ? `<div class="kg-tabs" role="group" aria-label="เลือกดูแผนที่">${q.maps.map((_, n) => `<button type="button" data-map="${n}" aria-pressed="${n === g.view}">แผนที่ ${"กข"[n]}</button>`).join("")}</div>` : ""}${mapSvg(q.maps[g.view], { storm: g.c.id === "storm" })}`;
    $$("[data-map]").forEach((b) => b.addEventListener("click", () => { if (g.phase === "run") return; g.view = +b.dataset.map; drawMap(); }));
  }

  /* ---------- แก้ไขโปรแกรม: ตำแหน่งแทรก g.cur = { list: "root" | "<id>b" | "<id>a", at } ---------- */
  function listOf(key, list) {
    if (key === "root") return mission().prog;
    const id = parseInt(key, 10), f = findBlock(id, list);
    return f ? (key.endsWith("a") ? f.b.alt : f.b.body) : null;
  }
  function findBlock(id, list, key) {
    const L = list || mission().prog;
    for (let i = 0; i < L.length; i++) {
      const b = L[i];
      if (b.id === id) return { b, list: L, at: i, key: key || "root" };
      const f = (b.body && findBlock(id, b.body, b.id + "b")) || (b.alt && findBlock(id, b.alt, b.id + "a"));
      if (f) return f;
    }
    return null;
  }
  const inside = (b, key) => key !== "root" && Boolean(b.body) && Boolean(b.id === parseInt(key, 10) || findBlock(parseInt(key, 10), b.body) || (b.alt && findBlock(parseInt(key, 10), b.alt)));

  function insert(t, spot) {
    if (g.phase !== "edit") return;
    if (count(mission().prog) >= MAX_BLOCKS) { message(`ใส่ได้ไม่เกิน ${MAX_BLOCKS} คำสั่ง ลองใช้บล็อกวนซ้ำหรือลบคำสั่งที่ไม่ใช้`, "bad"); return; }
    const s = spot || g.cur, b = make(t);
    listOf(s.list).splice(s.at, 0, b);
    g.cur = isBox(b) ? { list: b.id + "b", at: 0 } : { list: s.list, at: s.at + 1 };
    edited();
  }
  function removeBlock(id) {
    const f = findBlock(id);
    f.list.splice(f.at, 1);
    g.cur = { list: f.key, at: f.at };
    edited();
    $("#kg-prog").focus({ preventScroll: true });
  }
  function moveBlock(id, spot) {
    const f = findBlock(id);
    if (inside(f.b, spot.list)) return;
    const to = listOf(spot.list);
    let at = spot.at;
    if (to === f.list && at > f.at) at--;
    f.list.splice(f.at, 1);
    to.splice(at, 0, f.b);
    g.cur = { list: spot.list, at: at + 1 };
    edited();
  }
  function edited() { // แก้โปรแกรมแล้ว Kamome กลับไปจุดเริ่ม
    if (g.dirty) { drawMap(); g.dirty = false; }
    drawProg(); drawRun();
  }

  /* ---------- วาดโปรแกรม ---------- */
  function slot(key, at, edit) {
    const on = edit && g.cur.list === key && g.cur.at === at;
    return edit ? `<li class="kg-slot ${on ? "on" : ""}" data-list="${key}" data-at="${at}" aria-hidden="true"></li>` : "";
  }
  function listHtml(list, key, edit) {
    const empty = !list.length && key !== "root";
    return `<ol class="kg-list ${empty ? "empty" : ""}">${slot(key, 0, edit)}${list.map((b, i) => blockHtml(b, edit) + slot(key, i + 1, edit)).join("")}</ol>`;
  }
  function blockHtml(b, edit) {
    const kind = TOOL[b.t][1], name = b.t === "I" ? "ถ้า " + SENSE[b.s] : TOOL[b.t][0];
    const del = edit ? `<button type="button" class="kg-del" data-del="${b.id}" aria-label="ลบ${esc(name)}">✕</button>` : "";
    const lab = (text) => (edit ? `<button type="button" class="kg-lab" data-pick="${b.id}">${ICON[b.t]}<span>${text}</span></button>` : `<span class="kg-lab">${ICON[b.t]}<span>${text}</span></span>`);
    if (!isBox(b)) return `<li class="kg-b kg-${kind}" data-id="${b.id}">${lab(name)}${del}</li>`;
    let extra = "";
    if (b.t === "C") extra = edit
      ? `<span class="kg-n"><button type="button" data-n="${b.id}" data-by="-1" aria-label="ลดจำนวนครั้ง" ${b.n <= 2 ? "disabled" : ""}>−</button><b aria-live="polite">${b.n}</b><button type="button" data-n="${b.id}" data-by="1" aria-label="เพิ่มจำนวนครั้ง" ${b.n >= 9 ? "disabled" : ""}>+</button></span><span>ครั้ง</span>`
      : `<b>${b.n}</b><span>ครั้ง</span>`;
    if (b.t === "I") extra = edit
      ? `<select data-sense="${b.id}" aria-label="เซนเซอร์ตรวจอะไร">${Object.keys(SENSE).map((s) => `<option value="${s}" ${s === b.s ? "selected" : ""}>${SENSE[s]}</option>`).join("")}</select>`
      : `<b>${SENSE[b.s]}</b>`;
    const foot = b.t === "I" ? "จบเงื่อนไข" : "จบการวน";
    return `<li class="kg-b kg-box kg-${kind}" data-id="${b.id}"><div class="kg-head">${lab(b.t === "I" ? "ถ้า" : TOOL[b.t][0])}${extra}${del}</div>
      ${listHtml(b.body, b.id + "b", edit)}
      ${b.t === "I" ? `<div class="kg-else">${edit ? `<button type="button" class="kg-lab" data-else="${b.id}">ไม่เช่นนั้น</button>` : "<span>ไม่เช่นนั้น</span>"}</div>${listHtml(b.alt, b.id + "a", edit)}` : ""}
      ${edit ? `<button type="button" class="kg-foot" data-after="${b.id}">${foot}</button>` : `<span class="kg-foot">${foot}</span>`}</li>`;
  }
  function drawProg() {
    const q = mission(), el = $("#kg-prog"), top = el.scrollTop;
    el.innerHTML = `<button type="button" class="kg-hat" data-first>เริ่ม</button>${q.prog.length ? "" : '<p class="kg-hint0">แตะบล็อกคำสั่งเพื่อเพิ่มที่นี่</p>'}${listHtml(q.prog, "root", true)}`;
    el.scrollTop = top;
    const on = el.querySelector(".kg-slot.on");
    if (on && g.phase === "edit") {
      const a = on.getBoundingClientRect(), b = el.getBoundingClientRect();
      if (a.bottom > b.bottom - 8) el.scrollTop += a.bottom - b.bottom + 24; else if (a.top < b.top) el.scrollTop -= b.top - a.top + 24;
    }
  }
  function drawRun() {
    const q = mission(), n = count(q.prog), running = g.phase === "run";
    $$(".kg-tool").forEach((b) => { b.disabled = running; });
    $("#kg-runbar").innerHTML = `
      <span class="kg-count ${n > q.target ? "over" : ""}"><b>${n}</b>/${q.target} คำสั่ง</span>
      ${q.reach && !running ? '<button type="button" class="kg-small" id="kg-skip">ไปต่อ</button>' : ""}
      ${running ? "" : q.fails >= ANSWER_AFTER && !q.reach ? '<button type="button" class="kg-small" id="kg-answer">ดูเฉลย</button>' : n ? '<button type="button" class="kg-small" id="kg-clear">ล้าง</button>' : ""}
      <button type="button" class="kg-small" id="kg-fast" aria-pressed="${g.fast}">เร็ว ×3</button>
      <button type="button" class="btn kg-go" id="kg-go" ${n || running ? "" : "disabled"}>${running ? "หยุด" : "▶ รัน"}</button>`;
    $("#kg-go").addEventListener("click", () => (g.phase === "run" ? halt() : runProgram()));
    $("#kg-fast").addEventListener("click", (e) => { g.fast = !g.fast; e.currentTarget.setAttribute("aria-pressed", g.fast); });
    if ($("#kg-clear")) $("#kg-clear").addEventListener("click", () => { q.prog = []; g.cur = { list: "root", at: 0 }; edited(); $("#kg-prog").focus({ preventScroll: true }); });
    if ($("#kg-skip")) $("#kg-skip").addEventListener("click", nextMission); // กำลังลองให้สั้นลง แต่เปลี่ยนใจ
    if ($("#kg-answer")) $("#kg-answer").addEventListener("click", showAnswer);
  }

  root.addEventListener("click", (e) => {
    if (!g || g.phase !== "edit") return;
    const b = e.target.closest("button, .kg-slot");
    if (!b || !root.contains(b)) return;
    const d = b.dataset;
    if (d.tool) { if (!skipClick) insert(d.tool); return; }
    if (skipClick) return;
    if (d.del) removeBlock(+d.del);
    else if (d.n) { const f = findBlock(+d.n), by = +d.by; f.b.n = Math.min(9, Math.max(2, f.b.n + by)); edited(); const again = $(`[data-n="${d.n}"][data-by="${by}"]`); if (again) again.focus({ preventScroll: true }); }
    else if (d.list) setCur(d.list, +d.at);
    else if ("first" in d) setCur("root", 0);
    else if (d.pick) { const f = findBlock(+d.pick); isBox(f.b) ? setCur(f.b.id + "b", 0, b) : setCur(f.key, f.at + 1, b); }
    else if (d.else) setCur(d.else + "a", 0);
    else if (d.after) { const f = findBlock(+d.after); setCur(f.key, f.at + 1); }
  });
  root.addEventListener("change", (e) => {
    if (!g || g.phase !== "edit" || !e.target.dataset.sense) return;
    const id = e.target.dataset.sense;
    findBlock(+id).b.s = e.target.value;
    edited();
    $(`[data-sense="${id}"]`).focus({ preventScroll: true });
  });
  function setCur(list, at) {
    const was = document.activeElement && document.activeElement.dataset ? Object.assign({}, document.activeElement.dataset) : {};
    g.cur = { list, at };
    drawProg();
    const k = ["pick", "else", "after"].find((x) => was[x]);
    const f = k ? $(`[data-${k}="${was[k]}"]`) : "first" in was ? $("[data-first]") : null;
    if (f) f.focus({ preventScroll: true });
  }

  /* ---------- ลากบล็อก (เมาส์และนิ้ว) ---------- */
  let drag = null, skipClick = false;
  root.addEventListener("pointerdown", (e) => {
    skipClick = false;
    if (!g || g.phase !== "edit" || e.button || drag) return;
    const tool = e.target.closest("[data-tool]"), lab = e.target.closest(".kg-lab[data-pick]");
    if (!tool && !lab) return;
    drag = { pid: e.pointerId, x: e.clientX, y: e.clientY, tool: tool && tool.dataset.tool, id: lab && +lab.dataset.pick, src: tool || lab.closest(".kg-b"), ghost: null, spot: null };
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      const r = drag.src.getBoundingClientRect();
      drag.ghost = drag.src.cloneNode(true);
      drag.ghost.classList.add("kg-ghost");
      drag.ghost.style.width = r.width + "px";
      drag.dx = drag.x - r.left; drag.dy = drag.y - r.top;
      $(".kg-play").appendChild(drag.ghost);
      $("#kg-prog").classList.add("dragging");
      if (drag.id) drag.src.classList.add("lifted");
      skipClick = true;
    }
    e.preventDefault();
    drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px)`;
    const box = $("#kg-prog"), r = box.getBoundingClientRect();
    if (e.clientY < r.top + 28) box.scrollTop -= 8; else if (e.clientY > r.bottom - 28 && e.clientY < r.bottom + 10) box.scrollTop += 8;
    const over = e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 20;
    let best = null, near = Infinity;
    if (over) $$(".kg-slot").forEach((s) => {
      if (drag.id && drag.src.contains(s)) return;
      const q = s.getBoundingClientRect(), dy = Math.abs(e.clientY - (q.top + q.height / 2)), dx = Math.max(0, q.left - e.clientX);
      if (dy + dx * 1.5 < near) { near = dy + dx * 1.5; best = s; }
    });
    $$(".kg-slot.over").forEach((s) => s.classList.remove("over"));
    if (best) best.classList.add("over");
    drag.spot = best && { list: best.dataset.list, at: +best.dataset.at };
  }, { passive: false });
  function dropDrag() {
    if (!drag) return null;
    const d = drag;
    drag = null;
    if (d.ghost) d.ghost.remove();
    if (d.id) d.src.classList.remove("lifted");
    $$(".kg-slot.over").forEach((s) => s.classList.remove("over"));
    if ($("#kg-prog")) $("#kg-prog").classList.remove("dragging");
    return d;
  }
  window.addEventListener("pointerup", (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = dropDrag();
    if (!d.ghost) return;
    setTimeout(() => { skipClick = false; }, 0);
    if (d.spot) d.tool ? insert(d.tool, d.spot) : moveBlock(d.id, d.spot);
  });
  window.addEventListener("pointercancel", (e) => { if (drag && e.pointerId === drag.pid) dropDrag(); });

  document.addEventListener("keydown", (e) => {
    if (!g || g.phase !== "edit" || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const t = /^[1-9]$/.test(e.key) && g.c.tools[e.key - 1];
    if (t) { e.preventDefault(); insert(t); }
    else if (e.key === "Backspace" && g.cur.at > 0) { e.preventDefault(); removeBlock(listOf(g.cur.list)[g.cur.at - 1].id); }
  });

  /* ---------- รัน ---------- */
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  function place(p) {
    const bird = $(".kg-bird"), turn = $(".kg-turn");
    if (!bird) return;
    bird.style.transform = `translate(${p.x * CELL + 30}px,${p.y * CELL + 30}px)`;
    turn.style.transform = `rotate(${p.d * 90}deg)`;
  }
  /* เล่นภาพทีละคำสั่ง ; คืน false ถ้าถูกหยุดกลางทาง */
  async function animate(m, sim, token) {
    const alive = () => g && g.play === token;
    let last = startOf(m);
    await wait(250);
    for (const s of sim.steps) {
      if (!alive()) return false;
      const ms = (calm() ? 260 : 430) / (g.fast ? 3 : 1);
      root.style.setProperty("--kg-ms", Math.round(ms * 0.8) + "ms");
      $$(".kg-b.now").forEach((b) => b.classList.remove("now"));
      const el = $(`#kg-prog [data-id="${s.id}"]`);
      if (el) { el.classList.add("now"); keepInView(el); }
      if (s.x !== last.x || s.y !== last.y) {
        const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
        line.setAttribute("d", `M${last.x * CELL + 30} ${last.y * CELL + 30}L${s.x * CELL + 30} ${s.y * CELL + 30}`);
        $(".kg-trail").appendChild(line);
      }
      if (s.hit) {
        const b = $(".kg-bird");
        b.style.transform = `translate(${(s.x + s.hit[0] * 0.32) * CELL + 30}px,${(s.y + s.hit[1] * 0.32) * CELL + 30}px)`;
        await wait(ms);
        if (!alive()) return false;
      }
      place(s);
      if ("sense" in s) flashSense(s, ms);
      last = s;
      await wait("round" in s ? ms * 0.35 : ms);
    }
    return Boolean(alive());
  }
  function flashSense(s, ms) { // แสงเซนเซอร์: เขียว = ว่าง แดง = มีสิ่งกีดขวาง
    const v = DIR[(((s.d + s.side) % 4) + 4) % 4], r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    r.setAttribute("x", (s.x + v[0]) * CELL + 5); r.setAttribute("y", (s.y + v[1]) * CELL + 5);
    r.setAttribute("width", 50); r.setAttribute("height", 50); r.setAttribute("rx", 8);
    r.setAttribute("class", "kg-sense " + (s.sense ? "yes" : "no"));
    $(".kg-trail").appendChild(r);
    setTimeout(() => r.remove(), ms * 1.1);
  }
  function keepInView(el) {
    const box = $("#kg-prog"), a = (el.querySelector(".kg-head") || el).getBoundingClientRect(), b = box.getBoundingClientRect();
    if (a.top < b.top) box.scrollTop -= b.top - a.top + 20; else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom + 20;
  }
  let playId = 0;
  function beginRun() {
    g.phase = "run"; g.play = ++playId; g.dirty = true;
    $("#kg-prog").classList.add("running");
    drawRun();
    return g.play;
  }
  function endRun() {
    g.phase = "edit"; g.play = 0;
    $("#kg-prog").classList.remove("running");
    $$(".kg-b.now").forEach((b) => b.classList.remove("now"));
  }
  function halt() { endRun(); g.dirty = false; g.view = 0; drawMap(); drawRun(); message("หยุดแล้ว รอบนี้ไม่นับเป็นการรัน"); }

  async function runProgram() {
    const q = mission(), token = beginRun(), sims = q.maps.map((m) => simulate(m, q.prog));
    for (let n = 0; n < q.maps.length; n++) {
      g.view = n; drawMap();
      message(q.maps.length > 1 ? `กำลังลองแผนที่ ${"กข"[n]}` : "กำลังทำตามคำสั่ง");
      const sim = sims[n];
      // วนไม่จบ: ดูแค่พอเห็นว่าวนที่เดิม
      if (sim.end === "loop") sim.steps = sim.steps.slice(0, 26);
      if (!(await animate(q.maps[n], sim, token))) return;
      if (sim.end !== "nest") { q.runs++; fail(q, sim, n); return; }
      await wait(350);
      if (!g || g.play !== token) return;
    }
    q.runs++;
    win(q);
  }
  function fail(q, sim, n) {
    endRun();
    q.fails++;
    const where = q.maps.length > 1 ? ` (แผนที่ ${"กข"[n]})` : "";
    const why = sim.end === "crash" ? (sim.out ? `ออกนอกแผนที่ตอนเคลื่อนที่ครั้งที่ ${sim.seq}` : `ชนสิ่งกีดขวางตอนเคลื่อนที่ครั้งที่ ${sim.seq}`)
      : sim.end === "loop" ? "วนอยู่ที่เดิมไม่จบ" : "คำสั่งหมดแล้ว แต่ยังไม่ถึงรัง";
    drawRun();
    const el = sim.id && $(`#kg-prog [data-id="${sim.id}"]`);
    if (el) { el.classList.add("bad"); keepInView(el); }
    message(`<b>${why}${where}</b> ${q.reach ? "" : `คำใบ้: ${esc(say(q, q.hints[Math.min(q.fails, q.hints.length) - 1]))}`}`, "bad");
  }

  const starFor = (q, n) => (n <= q.target ? 3 : n <= q.target + NEAR ? 2 : 1);
  function win(q) {
    endRun();
    const n = count(q.prog), stars = starFor(q, n), first = !q.reach;
    if (first) q.reach = PT_REACH[Math.min(q.runs, PT_REACH.length) - 1];
    if (first) q.firstRun = q.runs === 1;
    if (!q.used || n < q.used) { q.used = n; q.best = JSON.parse(JSON.stringify(q.prog)); q.stars = stars; }
    showPoints();
    g.phase = "won";
    const head = n < q.target ? "สั้นกว่าเป้าหมายอีก เก่งมาก" : stars === 3 ? "ถึงรังแล้ว ได้ 3 ดาว" : "ถึงรังแล้ว";
    message(`<b>${head}</b> ใช้ ${n} คำสั่ง เป้าหมาย ${q.target} คำสั่ง`, "good");
    wonPanel(q, starsHtml(stars), stars < 3 ? "ลองให้สั้นลง" : "");
  }
  function showPoints() {
    g.points = g.missions.reduce((s, q) => s + q.reach + (q.reach ? PT_SHORT[q.stars] : 0), 0);
    $("#dt-pts").textContent = g.points;
  }
  function nextMission() {
    if (g.at === PER - 1) { finish(); return; }
    g.at++; openMission(); toTop();
  }
  function wonPanel(q, top, retry) {
    const last = g.at === PER - 1;
    $("#kg-right").classList.add("won");
    $("#kg-tools").innerHTML = "";
    $("#kg-runbar").innerHTML = `<div class="kg-won">
      <details><summary>ดูเป็นโค้ดแบบ Arduino</summary><pre>${esc(toCode(q.best || q.prog))}</pre></details>
      <div class="dt-actions">${top}<button type="button" class="btn kg-go" id="kg-next">${last ? "ดูผลด่านนี้" : "ภารกิจถัดไป"}</button>${retry ? `<button type="button" class="kg-small" id="kg-retry">${retry}</button>` : ""}</div></div>`;
    $("#kg-next").addEventListener("click", nextMission);
    if (retry) $("#kg-retry").addEventListener("click", () => {
      const keep = q.prog;
      openMission(); q.prog = keep; g.cur = { list: "root", at: keep.length };
      drawProg(); drawRun();
      message(`คะแนนที่ได้ไม่ลดลง ลองให้เหลือไม่เกิน ${q.target} คำสั่ง`);
    });
    $("#kg-next").focus({ preventScroll: true });
  }
  async function showAnswer() { // ดูเฉลยแล้วภารกิจนี้ไม่ได้คะแนน แต่ไปต่อได้
    const q = mission();
    q.shown = true;
    q.prog = parse(q.answer);
    g.cur = { list: "root", at: q.prog.length };
    drawProg();
    const token = beginRun();
    for (let n = 0; n < q.maps.length; n++) {
      g.view = n; drawMap(); message("ดู Kamome ทำตามเฉลย ภารกิจนี้ไม่ได้คะแนน");
      if (!(await animate(q.maps[n], simulate(q.maps[n], q.prog), token))) {
        if (g && mission() === q && g.phase === "edit") answerDone(q);
        return;
      }
    }
    endRun(); answerDone(q);
  }
  function answerDone(q) {
    g.phase = "won";
    message("<b>นี่คือเฉลย</b> อ่านโปรแกรมทีละบล็อก แล้วลองเล่นด่านนี้ใหม่ภายหลัง");
    wonPanel(q, "", "");
  }

  /* ---------- ผลและเฉลย ---------- */
  function reviewHtml(c, missions, key) {
    return `<div class="dt-review kg-review">${missions.map((q, n) => {
      const ans = parse(q.answer);
      const mark = key ? "" : q.shown ? "ดูเฉลย" : `${q.used} คำสั่ง`;
      return `<section><h4>ภารกิจ ${n + 1} <small>${esc(q.title)} · เป้าหมาย ${q.target} คำสั่ง</small></h4>
        <div class="kg-minis">${q.maps.map((m) => mapSvg(m, { storm: c.id === "storm" })).join("")}</div>
        ${mark ? `<p class="kg-mine">${q.shown ? "" : starsHtml(q.stars)}<em>${mark}</em></p>` : ""}
        <div class="kg-ans">${listHtml(ans, "root", false)}</div>
        <details><summary>โค้ดแบบ Arduino</summary><pre>${esc(toCode(ans))}</pre></details></section>`;
    }).join("")}</div>`;
  }
  function finish() {
    const r = g, seconds = Math.min(9999, spent());
    stopGame();
    const done = r.missions.filter((q) => q.reach), used = done.reduce((s, q) => s + q.used, 0);
    const stars = done.length === PER ? Math.floor(r.missions.reduce((s, q) => s + q.stars, 0) / PER) : 0;
    const once = r.missions.filter((q) => q.firstRun).length, runs = r.missions.reduce((s, q) => s + q.runs, 0);
    const three = r.missions.filter((q) => q.stars === 3).length;
    const plays = saveRecord(r.c.id, stars, r.points);
    const st = window.StudentStore && window.StudentStore.getActiveStudent();
    const logged = Boolean(st && st.email && st.id !== window.StudentStore.GUEST_ID);
    if (logged && window.SheetsSync && window.SheetsSync.logGame) {
      // ช่อง "เรียง" ใน Game_Logs = ภารกิจที่ถึงรังตั้งแต่รันครั้งแรก, "จำนวนครั้งที่ตรวจลำดับ" = จำนวนครั้งที่รันทั้งหมด
      window.SheetsSync.logGame({
        game: GAME, level: `ด่านที่ ${r.i + 1} ${r.c.title}`, mode: "เรียงบล็อก",
        result: `ถึงรัง ${done.length}/${PER} ใช้ ${used} คำสั่ง`,
        attempt: plays, score: r.points, max: MAX, bonus: 0, seconds,
        first: { order: once }, total: { order: PER }, orderTries: runs, orderSolved: done.length === PER
      });
    }
    const next = STAGES[r.i + 1];
    root.innerHTML = `
      <section class="dt-result">
        <p class="dt-tag">ด่านที่ ${r.i + 1} ${esc(r.c.title)}</p>
        <h2 tabindex="-1">${done.length === PER ? "Kamome ถึงรังครบทุกภารกิจ" : `ถึงรัง ${done.length} จาก ${PER} ภารกิจ`}</h2>
        ${starsHtml(stars)}
        <dl class="dt-nums">
          <div><dt>คะแนน</dt><dd>${r.points}<small>/${MAX}</small></dd></div>
          <div><dt>คำสั่งที่ใช้</dt><dd>${used}</dd></div>
          <div><dt>รันทั้งหมด</dt><dd>${runs}<small> ครั้ง</small></dd></div>
          <div><dt>เวลาที่ใช้</dt><dd>${clock(seconds)}</dd></div>
        </dl>
        <ul class="dt-meter kg-meter">${[["ถูกตั้งแต่รันครั้งแรก", once, "find"], ["ไม่เกินเป้าหมาย", three, "order"]].map(([t, n, z]) => `<li class="dt-z-${z}"><b>${t}</b><span class="dt-track"><i style="width:${n / PER * 100}%"></i></span><span>${n} จาก ${PER}</span></li>`).join("")}</ul>
        <p class="dt-advice"><b>${esc(r.c.lesson)}</b> <a href="${r.i < 1 ? "unit2-2-pseudocode.html\">ทบทวนบทเรียน 2.2" : "unit2-3-flowchart.html\">ทบทวนบทเรียน 2.3"}</a></p>
        <div class="dt-actions">
          ${next ? `<button type="button" class="btn btn-primary" id="dt-next">ด่านถัดไป: ${esc(next.title)}</button>` : ""}
          <button type="button" class="btn btn-outline" id="dt-again">เล่นด่านนี้อีกครั้ง</button>
          <button type="button" class="dt-link" id="dt-all">เลือกด่านอื่น</button>
        </div>
      </section>
      <h2 class="dt-h">เฉลยแต่ละภารกิจ</h2>
      ${reviewHtml(r.c, r.missions)}`;
    if (next) $("#dt-next").addEventListener("click", () => showBrief(r.i + 1));
    $("#dt-again").addEventListener("click", () => showBrief(r.i));
    $("#dt-all").addEventListener("click", () => { showMenu(); toTop(); });
    toTop(); $("h2").focus({ preventScroll: true });
    if (stars === 3 && window.CTBuddy) window.CTBuddy.confetti();
  }

  // เปลี่ยนผู้เรียนหรือเข้าสู่ระบบระหว่างอยู่หน้าเลือกด่าน → แสดงสถิติของคนนั้น
  window.addEventListener("ct:studentchange", () => { if (!g && $(".dt-cases")) showMenu(); });
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", showMenu) : showMenu();
})();
