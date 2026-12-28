/* ==========================================================================
   เกมถอดรหัสรูปแบบ (pattern-game.html) หน่วยที่ 1 แนวคิดเชิงคำนวณ: การหารูปแบบ
   แต่ละห้องมีประตู 5 บาน ประตู 1 บาน = 2 ล็อก
   1) หารหัส: คาดการณ์ค่าที่หายไปจากลำดับ  2) เลือกกฎ: กฎที่ใช้ได้กับทุกตัว ไม่ใช่แค่คู่แรก
   โจทย์สุ่มตัวเลข/ภาพใหม่ทุกครั้ง เพื่อนที่นั่งข้างกันจึงได้รหัสไม่เหมือนกัน
   เนื้อหาทั้งหมดอยู่ใน ROOMS ที่เดียว: doors = ฟังก์ชันที่คืนโจทย์ 1 ข้อ
     { ask, view(ช่องคำตอบ), answer, options?, fmt?, rule, wrong: [[กฎลวง, เหตุผลที่ใช้ไม่ได้] x2], hints: [เบา, ชัด], why }
     ถ้าสุ่มได้โจทย์ที่กฎลวงใช้ได้จริง ให้คืน null แล้วระบบจะสุ่มใหม่
   ผลทุกรอบ (เฉพาะนักเรียนที่เข้าสู่ระบบ) ส่งไปแท็บ Game_Logs ผ่าน SheetsSync.logGame
   โครงหน้าใช้คลาส dt-* ร่วมกับเกมนักสืบแยกปัญหา (detective.css)
   ========================================================================== */
(function () {
  "use strict";

  const TIME_LIMIT = 300, PT_CODE = [20, 10, 5], PT_RULE = [10, 5], BONUS_EVERY = 5;
  const STORE = "ct_m4_pattern_v1";

  const root = document.getElementById("pattern");
  if (!root) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = (q) => root.querySelector(q);
  const clock = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (list) => list[rnd(0, list.length - 1)];
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ---------- ชิ้นส่วนภาพของโจทย์ ---------- */
  const SHAPES = {
    circle: ["วงกลม", '<circle cx="20" cy="20" r="14"/>'],
    square: ["สี่เหลี่ยม", '<rect x="7" y="7" width="26" height="26" rx="2"/>'],
    tri: ["สามเหลี่ยม", '<path d="M20 5 36 33H4z"/>'],
    star: ["ดาว", '<path d="m20 3 5 11 12 1.5-9 8 2.6 12L20 29.5 9.4 35.5l2.6-12-9-8 12-1.5z"/>'],
    drop: ["ข้าวหลามตัด", '<path d="M20 3 34 20 20 37 6 20z"/>']
  };
  const COLORS = { blue: ["สีน้ำเงิน", "#1d4ed8"], yellow: ["สีเหลือง", "#fbbf24"], red: ["สีแดง", "#dc2626"], green: ["สีเขียว", "#15803d"] };
  const shape = (s, c) => `<svg class="pt-pic" viewBox="0 0 40 40" role="img" aria-label="${SHAPES[s][0]}${COLORS[c][0]}"><g fill="${COLORS[c][1]}" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round">${SHAPES[s][1]}</g></svg>`;
  const DIRS = ["ชี้ขึ้น", "ชี้เฉียงขวาบน", "ชี้ขวา", "ชี้เฉียงขวาล่าง", "ชี้ลง", "ชี้เฉียงซ้ายล่าง", "ชี้ซ้าย", "ชี้เฉียงซ้ายบน"];
  const arrow = (d) => `<svg class="pt-pic" viewBox="0 0 40 40" role="img" aria-label="ลูกศร${DIRS[d]}"><path transform="rotate(${d * 45} 20 20)" d="M20 3 32 18H24V36H16V18H8z" fill="#1d4ed8"/></svg>`;
  const dots = (n) => `<svg class="pt-pic" viewBox="0 0 40 40" role="img" aria-label="${n} จุด">${range(n, (i) => `<circle cx="${8 + (i % 3) * 12}" cy="${6 + Math.floor(i / 3) * 9}" r="3.6" fill="#0f172a"/>`).join("")}</svg>`;
  const leds = (on) => `<span class="pt-leds" role="img" aria-label="${on.map((x, i) => `ดวงที่ ${i + 1} ${x ? "ติด" : "ดับ"}`).join(" ")}">${on.map((x) => `<i class="${x ? "on" : ""}"></i>`).join("")}</span>`;
  const sticks = (n, sides) => { // แถวสี่เหลี่ยม (3n+1 ก้าน) หรือแถวสามเหลี่ยม (2n+1 ก้าน)
    const lines = [];
    if (sides === 4) {
      for (let i = 0; i <= n; i++) lines.push([4 + i * 20, 5, 4 + i * 20, 25]);
      for (let i = 0; i < n; i++) lines.push([4 + i * 20, 5, 24 + i * 20, 5], [4 + i * 20, 25, 24 + i * 20, 25]);
    } else {
      const pt = (i) => [4 + i * 12, i % 2 ? 5 : 25];
      for (let i = 0; i <= n; i++) lines.push([...pt(i), ...pt(i + 1)]);
      for (let i = 0; i < n; i++) lines.push([...pt(i), ...pt(i + 2)]);
    }
    const w = sides === 4 ? 8 + n * 20 : 8 + (n + 1) * 12;
    return `<svg class="pt-sticks" viewBox="0 0 ${w} 30" style="width:${w * 1.6}px" role="img" aria-label="รูปที่ ${n} ใช้ ${lines.length} ก้าน">${lines.map((l) => `<path d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}" stroke="#b45309" stroke-width="2.6" stroke-linecap="round"/>`).join("")}</svg>`;
  };

  const row = (items, last) => `<ol class="pt-seq">${items.map((x) => `<li>${x}</li>`).join("")}<li class="pt-miss">${last}</li></ol>`;
  const table = (head, rows) => `<table class="pt-table"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => (/^<td/.test(c) ? c : `<td>${c}</td>`)).join("")}</tr>`).join("")}</tbody></table>`;
  const missCell = (x) => `<td class="pt-miss">${x}</td>`;
  const options = (answer, others) => shuffle([answer].concat(others.filter((x, i, a) => x !== answer && a.indexOf(x) === i).slice(0, 3)));

  /* หาคู่แรกที่กฎลวงใช้ไม่ได้ next(ค่าก่อนหน้า, ลำดับของช่วง) ; คืน "" ถ้ากฎลวงใช้ได้ทุกคู่ */
  function breaks(seq, next) {
    for (let i = 1; i < seq.length; i++) {
      const want = next(seq[i - 1], i - 1);
      if (want !== seq[i]) return `จาก ${seq[i - 1]} ต้องได้ ${want} แต่ตัวถัดไปคือ ${seq[i]}`;
    }
    return "";
  }
  /* หาตำแหน่งแรกที่การวนซ้ำทุก n ชิ้นไม่เป็นจริง */
  function cycleBreaks(seq, n, unit) {
    for (let i = n; i < seq.length; i++) if (seq[i] !== seq[i - n]) return `${unit}ที่ ${i - n + 1} กับ${unit}ที่ ${i + 1} ต้องเหมือนกัน แต่ไม่เหมือน`;
    return "";
  }
  const pad = (n) => String(n).padStart(2, "0");
  const hm = (m) => pad(Math.floor(m / 60)) + ":" + pad(m % 60);
  const DAYS = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"];

  function numberDoor(seq, answer, rule, wrong, hints, why) {
    return { ask: "จำนวนถัดไปคืออะไร", view: (x) => row(seq, x), answer, rule, wrong, hints, why };
  }
  function cycleDoor(n, unitList, len) {
    const seq = range(len, (i) => unitList[i % n]), answer = unitList[len % n];
    const others = unitList.concat(shuffle(Object.keys(SHAPES)).map((s) => s + " " + pick(Object.keys(COLORS))));
    const pic = (k) => shape(...k.split(" "));
    return {
      ask: "ภาพถัดไปคือภาพไหน", view: (x) => row(seq.map(pic), x), answer, options: options(answer, others), show: pic,
      rule: `วนซ้ำทุก ${n} ภาพ`,
      wrong: [n - 1, n + 1].map((k) => [`วนซ้ำทุก ${k} ภาพ`, cycleBreaks(seq, k, "ภาพ")]),
      hints: ["หาว่าภาพแรกกลับมาอีกครั้งที่ภาพที่เท่าไร แล้วดูว่าภาพต่อ ๆ ไปซ้ำเหมือนเดิมหรือเปล่า", `แบ่งภาพเป็นชุด ชุดละ ${n} ภาพ แล้วเทียบแต่ละชุด`],
      why: `ภาพชุดเดิม ${n} ภาพกลับมาซ้ำเรื่อย ๆ ภาพที่ ${len + 1} จึงเหมือนภาพที่ ${len + 1 - n}`
    };
  }

  /* ---------- ห้องและประตู ---------- */
  const ROOMS = [
    { id: "pictures", title: "ห้องศิลปะ", level: "ง่าย", icon: "🎨", goal: "ลำดับภาพ สี และทิศทาง",
      story: "ไฟดับทั้งอาคาร Kamome ติดอยู่ในห้องศิลปะ ประตูแต่ละบานมีภาพเรียงเป็นลำดับ ภาพที่หายไปคือกุญแจ",
      doors: [
        ["ภาพวนซ้ำเป็นชุด 3 ภาพ", () => {
          const s = shuffle(Object.keys(SHAPES)), c = shuffle(Object.keys(COLORS));
          return cycleDoor(3, range(3, (i) => s[i] + " " + c[i]), pick([7, 8]));
        }],
        ["ภาพวนซ้ำเป็นชุด 4 ภาพ ที่มีภาพซ้ำอยู่ในชุด", () => {
          const s = shuffle(Object.keys(SHAPES)), c = shuffle(Object.keys(COLORS));
          const a = range(3, (i) => s[i] + " " + c[i]);
          return cycleDoor(4, pick([[a[0], a[1], a[1], a[2]], [a[0], a[0], a[1], a[2]]]), pick([9, 10]));
        }],
        ["ลูกศรหมุนไปทีละมุมเท่ากัน", () => {
          const step = pick([1, 2]), sign = pick([1, -1]), start = rnd(0, 7);
          const at = (i) => (((start + sign * step * i) % 8) + 8) % 8;
          const seq = range(5, at), answer = at(5), name = (g, st) => `หมุน${g > 0 ? "ตาม" : "ทวน"}เข็มนาฬิกาทีละ ${st * 45} องศา`;
          return {
            ask: "ลูกศรถัดไปชี้ทางไหน", view: (x) => row(seq.map(arrow), x), answer, show: arrow,
            options: options(answer, [at(5) + 1, at(5) + 7, at(5) + 2, at(5) + 4].map((x) => x % 8)),
            rule: name(sign, step),
            wrong: [[name(-sign, step), "หมุนผิดทางตั้งแต่ภาพที่ 1 ไปภาพที่ 2"], [name(sign, 3 - step), "มุมที่หมุนจากภาพที่ 1 ไปภาพที่ 2 ไม่เท่านี้"]],
            hints: ["ดูว่าจากภาพหนึ่งไปอีกภาพ ลูกศรหมุนไปทางเดียวกับเข็มนาฬิกาหรือสวนทาง", `ลูกศรหมุนครั้งละ ${step * 45} องศา หมุนต่อจากภาพสุดท้ายอีกหนึ่งครั้ง`],
            why: `ทุกภาพ${name(sign, step)} ภาพถัดไปจึง${DIRS[answer]}`
          };
        }],
        ["จำนวนจุดเพิ่มทีละเท่ากัน", () => {
          const a = rnd(1, 3), seq = range(4, (i) => a + 2 * i), answer = a + 8;
          return {
            ask: "ภาพถัดไปมีกี่จุด", view: (x) => row(seq.map(dots), x), answer, show: dots, options: options(answer, [answer - 1, answer + 1, answer + 2]),
            rule: "เพิ่มทีละ 2 จุด",
            wrong: [["เพิ่มเป็นสองเท่า", breaks(seq, (x) => x * 2)], ["เพิ่มทีละ 3 จุด", breaks(seq, (x) => x + 3)]],
            hints: ["นับจุดแต่ละภาพ แล้วเขียนเป็นตัวเลขเรียงกัน", `จำนวนจุดคือ ${seq.join(", ")}`],
            why: `จำนวนจุดคือ ${seq.join(", ")} เพิ่มทีละ 2 ภาพถัดไปจึงมี ${answer} จุด`
          };
        }],
        ["รูปทรงกับสีวนซ้ำคนละจังหวะ", () => {
          const s = shuffle(Object.keys(SHAPES)).slice(0, 3), c = shuffle(["blue", "yellow"]);
          const at = (i) => s[i % 3] + " " + c[i % 2], len = pick([7, 8]), seq = range(len, at), answer = at(len);
          const pic = (k) => shape(...k.split(" "));
          return {
            ask: "ภาพถัดไปคือภาพไหน", view: (x) => row(seq.map(pic), x), answer, show: pic,
            options: options(answer, [s[len % 3] + " " + c[(len + 1) % 2], s[(len + 1) % 3] + " " + c[len % 2], s[(len + 2) % 3] + " " + c[(len + 1) % 2]]),
            rule: "รูปทรงวนทุก 3 ภาพ ส่วนสีวนทุก 2 ภาพ",
            wrong: [["ทั้งรูปทรงและสีวนทุก 3 ภาพ", "ภาพที่ 1 กับภาพที่ 4 รูปทรงเหมือนกัน แต่สีต่างกัน"], ["ทั้งรูปทรงและสีวนทุก 2 ภาพ", "ภาพที่ 1 กับภาพที่ 3 สีเหมือนกัน แต่รูปทรงต่างกัน"]],
            hints: ["แยกดูทีละเรื่อง ดูเฉพาะรูปทรงก่อน แล้วค่อยดูเฉพาะสี", "รูปทรงกลับมาซ้ำทุก 3 ภาพ แต่สีสลับกันทุกภาพ"],
            why: `มีสองรูปแบบซ้อนกัน ภาพที่ ${len + 1} ได้รูปทรงจากภาพที่ ${len - 2} และได้สีจากภาพที่ ${len - 1}`
          };
        }]
      ] },

    { id: "numbers", title: "ห้องคณิตศาสตร์", level: "ง่าย", icon: "🔢", goal: "ลำดับตัวเลขที่เพิ่ม ลด และทวีคูณ",
      story: "ห้องถัดไปมีแป้นตัวเลขทุกบาน ครูคณิตศาสตร์ทิ้งลำดับตัวเลขไว้บนประตู หาตัวที่หายไปให้เจอ",
      doors: [
        ["เพิ่มทีละเท่ากัน", () => {
          const d = rnd(3, 9), a = rnd(2, 12), seq = range(5, (i) => a + d * i);
          return numberDoor(seq, a + d * 5, `เพิ่มทีละ ${d}`,
            [[`เพิ่มทีละ ${d + 1}`, breaks(seq, (x) => x + d + 1)], [`เพิ่มทีละ ${d - 1}`, breaks(seq, (x) => x + d - 1)]],
            ["ลองลบตัวเลขที่อยู่ติดกัน แล้วดูว่าได้เท่ากันทุกคู่ไหม", `ผลต่างของทุกคู่คือ ${d}`],
            `ทุกคู่ห่างกัน ${d} จึงได้ ${seq[4]} + ${d} = ${a + d * 5}`);
        }],
        ["ลดทีละเท่ากัน", () => {
          const d = rnd(4, 9), a = rnd(70, 99), seq = range(5, (i) => a - d * i);
          return numberDoor(seq, a - d * 5, `ลดทีละ ${d}`,
            [[`ลดทีละ ${d + 1}`, breaks(seq, (x) => x - d - 1)], [`ลดทีละ ${d - 1}`, breaks(seq, (x) => x - d + 1)]],
            ["ตัวเลขน้อยลงเรื่อย ๆ ลองดูว่าหายไปครั้งละเท่าไร", `แต่ละครั้งหายไป ${d}`],
            `ทุกคู่ลดลง ${d} จึงได้ ${seq[4]} − ${d} = ${a - d * 5}`);
        }],
        ["คูณด้วยจำนวนเดิม", () => {
          const r = pick([2, 3]), a = r === 2 ? rnd(3, 7) : rnd(1, 4), seq = range(4, (i) => a * r ** i), d = a * (r - 1);
          return numberDoor(seq, a * r ** 4, `คูณด้วย ${r} ทุกครั้ง`,
            [[`เพิ่มทีละ ${d}`, breaks(seq, (x) => x + d)], [`คูณด้วย ${5 - r} ทุกครั้ง`, breaks(seq, (x) => x * (5 - r))]],
            ["ผลต่างไม่เท่ากัน และห่างขึ้นเร็วมาก ลองเอาตัวหลังหารด้วยตัวหน้า", `ตัวหลังเป็น ${r} เท่าของตัวหน้าทุกคู่`],
            `ตัวหลังเป็น ${r} เท่าของตัวหน้าทุกคู่ จึงได้ ${seq[3]} × ${r} = ${a * r ** 4}`);
        }],
        ["ผลต่างเพิ่มขึ้นทีละ 1", () => {
          const k = rnd(2, 4), seq = [rnd(1, 9)];
          for (let i = 0; i < 4; i++) seq.push(seq[i] + k + i);
          const answer = seq[4] + k + 4;
          return numberDoor(seq, answer, `บวก ${k}, ${k + 1}, ${k + 2} ไปเรื่อย ๆ โดยตัวที่บวกเพิ่มทีละ 1`,
            [[`เพิ่มทีละ ${k}`, breaks(seq, (x) => x + k)], [`บวก ${k} สลับกับบวก ${k + 1}`, breaks(seq, (x, i) => x + k + (i % 2))]],
            ["เขียนผลต่างของแต่ละคู่ไว้ข้างล่าง แล้วหารูปแบบของผลต่างอีกที", `ผลต่างคือ ${range(4, (i) => k + i).join(", ")} ผลต่างถัดไปควรเป็นเท่าไร`],
            `ผลต่างคือ ${range(4, (i) => k + i).join(", ")} ครั้งถัดไปบวก ${k + 4} จึงได้ ${seq[4]} + ${k + 4} = ${answer}`);
        }],
        ["ตัวถัดไปมาจากสองตัวก่อนหน้าบวกกัน", () => {
          const seq = [rnd(1, 4), rnd(3, 6)];
          for (let i = 2; i < 6; i++) seq.push(seq[i - 1] + seq[i - 2]);
          const answer = seq[5] + seq[4], d = seq[1] - seq[0], w = [breaks(seq, (x) => x * 2), breaks(seq, (x) => x + seq[0])];
          if (d <= 0 || !w[0] || !w[1]) return null;
          return numberDoor(seq, answer, "สองตัวก่อนหน้าบวกกันได้ตัวถัดไป", [["คูณด้วย 2 ทุกครั้ง", w[0]], [`เพิ่มทีละ ${seq[0]}`, w[1]]],
            ["ดูย้อนหลังมากกว่าหนึ่งตัว ลองเอาตัวเลขที่อยู่ติดกันมาบวกกัน", `${seq[0]} + ${seq[1]} = ${seq[2]} แล้ว ${seq[1]} + ${seq[2]} ได้เท่าไร`],
            `สองตัวก่อนหน้าบวกกัน จึงได้ ${seq[4]} + ${seq[5]} = ${answer}`);
        }]
      ] },

    { id: "clock", title: "ห้องกิจการนักเรียน", level: "ปานกลาง", icon: "🕰️", goal: "เวลาและเหตุการณ์ที่เกิดซ้ำ",
      story: "บนผนังมีตารางเวลาและบันทึกประจำวันเต็มไปหมด ข้อมูลเหล่านี้มีจังหวะที่เกิดซ้ำ ใช้มันคาดการณ์ว่าอะไรจะเกิดต่อไป",
      doors: [
        ["เวลาห่างกันเท่าเดิม", () => {
          const m = pick([35, 40, 45, 50]), a = pick([480, 490, 500, 510]), t = range(4, (i) => a + m * i), seq = t.map(hm);
          return {
            ask: "ออดครั้งถัดไปดังกี่โมง", view: (x) => row(seq, x), answer: hm(a + m * 4), fmt: "time",
            rule: `ออดดังทุก ${m} นาที`,
            wrong: [["ออดดังทุก 1 ชั่วโมง", breaks(seq, (_, i) => hm(t[i] + 60))], [`ออดดังทุก ${m + 5} นาที`, breaks(seq, (_, i) => hm(t[i] + m + 5))]],
            hints: [`นับว่าจาก ${seq[0]} ถึง ${seq[1]} ผ่านไปกี่นาที แล้วลองกับคู่ถัดไป`, `ออดดังห่างกันครั้งละ ${m} นาที (60 นาทีเท่ากับ 1 ชั่วโมง)`],
            why: `ออดดังห่างกัน ${m} นาทีทุกครั้ง นับจาก ${seq[3]} ไปอีก ${m} นาที จึงเป็น ${hm(a + m * 4)}`
          };
        }],
        ["เวรประจำวันที่วนทุกกี่วัน", () => {
          const n = pick([2, 3, 4]), s = rnd(0, 6), at = (i) => DAYS[(s + n * i) % 7], seq = range(4, at), answer = at(4), other = [2, 3, 4].filter((x) => x !== n);
          return {
            ask: "Kamome รดน้ำต้นไม้ครั้งถัดไปวันอะไร", view: (x) => row(seq, x), answer, options: options(answer, shuffle(DAYS)),
            rule: `รดน้ำทุก ${n} วัน`,
            wrong: other.map((k) => [`รดน้ำทุก ${k} วัน`, breaks(seq, (d) => DAYS[(DAYS.indexOf(d) + k) % 7])]),
            hints: [`นับนิ้วจากวัน${seq[0]}ไปถึงวัน${seq[1]} ว่าต้องนับไปอีกกี่วัน`, `นับต่อจากวัน${seq[3]}ไปอีก ${n} วัน`],
            why: `ทุกครั้งห่างกัน ${n} วัน นับจากวัน${seq[3]}ไปอีก ${n} วัน จึงเป็นวัน${answer}`
          };
        }],
        ["ช่วงเวลาที่คนแน่นซ้ำกันทุกวัน", () => {
          const slots = ["11:30", "11:50", "12:10", "12:30"], peak = pick([1, 2]);
          const day = (add) => range(4, (i) => (i === peak ? rnd(118, 130) : Math.abs(i - peak) === 1 ? rnd(62, 85) : rnd(20, 45)) + add);
          const data = [day(6), day(16), day(0)]; // วันที่สามน้อยกว่าวันที่สอง กฎ "เพิ่มขึ้นทุกวัน" จึงผิดเสมอ
          return {
            ask: "พรุ่งนี้ควรเปิดร้านเพิ่มช่วงเวลาไหน",
            view: (x) => table(["จำนวนคนต่อคิว"].concat(slots), data.map((r, i) => ["วัน" + DAYS[i]].concat(r)).concat([["พรุ่งนี้", `<td class="pt-miss" colspan="4">${x === "?" ? "คนแน่นที่สุดกี่โมง" : "คนแน่นที่สุด " + x}</td>`]])),
            answer: slots[peak], options: slots.slice(),
            rule: `คนแน่นที่สุดเวลา ${slots[peak]} น. ทุกวัน`,
            wrong: [["ยิ่งสาย คนยิ่งเพิ่มขึ้นเรื่อย ๆ", `หลัง ${slots[peak]} น. จำนวนคนลดลงทุกวัน`], ["วันหลัง ๆ คนมากกว่าวันก่อนเสมอ", `เวลา ${slots[peak]} น. วันพุธมี ${data[2][peak]} คน น้อยกว่าวันอังคารที่มี ${data[1][peak]} คน`]],
            hints: ["หาตัวเลขที่มากที่สุดของแต่ละวัน แล้วดูว่าอยู่คอลัมน์เดียวกันไหม", `วันจันทร์คนมากที่สุด ${data[0][peak]} คน ดูว่าวันอื่นมากที่สุดตรงกับเวลาเดียวกันหรือเปล่า`],
            why: `ทั้งสามวันคนแน่นที่สุดเวลา ${slots[peak]} น. พรุ่งนี้จึงน่าจะเป็นเวลาเดิม เตรียมเปิดร้านเพิ่มไว้ก่อนได้`
          };
        }],
        ["สองจังหวะที่มาตรงกัน", () => {
          const [a, b, m] = pick([[4, 6, 12], [6, 8, 24], [6, 9, 18], [10, 15, 30], [8, 12, 24]]);
          const list = (n) => range(Math.ceil(m / n), (i) => i * n).join(", ") + ", …";
          return {
            ask: "รถสองสายจะมาถึงพร้อมกันอีกครั้งในนาทีที่เท่าไร",
            view: (x) => table(["รถรับส่ง", "มาถึงนาทีที่"], [["สาย ก", list(a)], ["สาย ข", list(b)], ["พร้อมกัน", missCell(x === "?" ? "0 และ ?" : "0 และ " + x)]]),
            answer: m, rule: `สาย ก มาทุก ${a} นาที สาย ข มาทุก ${b} นาที จึงพร้อมกันทุก ${m} นาที`,
            wrong: [[`นำ ${a} กับ ${b} มาบวกกัน จึงพร้อมกันทุก ${a + b} นาที`, `นาทีที่ ${a + b} ไม่มีอยู่ในรอบของรถสาย ก`], [`พร้อมกันทุกครั้งที่สาย ข มาถึง`, `นาทีที่ ${b} มีแค่สาย ข สาย ก ยังไม่มา`]],
            hints: ["เขียนเวลาของแต่ละสายต่อไปอีก แล้วหาตัวเลขแรกที่มีทั้งสองแถว", `สาย ก บวกทีละ ${a} สาย ข บวกทีละ ${b} หาตัวเลขแรกหลัง 0 ที่ตรงกัน`],
            why: `${m} เป็นตัวเลขแรกหลัง 0 ที่อยู่ในรอบของทั้งสองสาย`
          };
        }],
        ["เวรที่วนเฉพาะวันเรียน", () => {
          const names = ["กลุ่ม ก", "กลุ่ม ข", "กลุ่ม ค", "กลุ่ม ง"], n = pick([3, 4]), more = pick([1, 2]);
          const wk = range(5 + more, (i) => names[i % n]), answer = names[(5 + more) % n];
          const cells = DAYS.slice(0, 5).map((d, i) => [d, wk[i]]).concat([["เสาร์", "หยุด"], ["อาทิตย์", "หยุด"]], range(more, (i) => [DAYS[i], wk[5 + i]]));
          return {
            ask: `วัน${DAYS[more]}สัปดาห์ที่สองเป็นเวรของกลุ่มไหน`,
            view: (x) => `<ol class="pt-seq pt-days">${cells.map(([d, g]) => `<li><small>${d}</small>${g}</li>`).join("")}<li class="pt-miss"><small>${DAYS[more]}</small>${x}</li></ol>`,
            answer, options: names.slice(0, n), rule: `วน ${n} กลุ่มตามลำดับ และข้ามวันหยุด`,
            wrong: [[`วน ${n} กลุ่มตามลำดับ โดยนับวันหยุดด้วย`, `ถ้านับวันหยุดด้วย จันทร์ที่สองต้องเป็น${names[7 % n]} แต่ในตารางคือ${wk[5]}`], ["แต่ละวันของสัปดาห์มีกลุ่มประจำ", `จันทร์แรกเป็น${wk[0]} แต่จันทร์ที่สองเป็น${wk[5]}`]],
            hints: ["ลองตัดวันเสาร์กับอาทิตย์ออก แล้วอ่านเฉพาะวันที่มีเวร", `มี ${n} กลุ่มวนกัน กลุ่มที่ต่อจาก${wk[4 + more]} คือกลุ่มไหน`],
            why: `เมื่อตัดวันหยุดออก เวรวน ${names.slice(0, n).join(" ")} ต่อเนื่องกัน ถัดจาก${wk[4 + more]} จึงเป็น${answer}`
          };
        }]
      ] },

    { id: "embedded", title: "ห้องระบบสมองกล", level: "ปานกลาง", icon: "🤖", goal: "ไฟ LED ค่าเซนเซอร์ และคำสั่งวนซ้ำ",
      story: "ประตูห้องนี้คุมด้วยบอร์ด Arduino ไฟ LED กระพริบเป็นจังหวะ เซนเซอร์ส่งค่าออกมาเรื่อย ๆ อ่านรูปแบบให้ออกแล้วบอร์ดจะเปิดประตู",
      doors: [
        ["ไฟวิ่งที่เลื่อนทีละกี่ดวง", () => {
          const step = pick([2, 3]), s = rnd(0, 4), at = (i) => (s + step * i) % 5, seq = range(5, at);
          const name = (k) => `เลื่อนไปทางขวาทีละ ${k} ดวง สุดแถวแล้ววนกลับมาต้นแถว`;
          const no = (k) => `จังหวะที่ 1 ติดดวงที่ ${seq[0] + 1} จังหวะที่ 2 ต้องติดดวงที่ ${(seq[0] + k) % 5 + 1} แต่ติดดวงที่ ${seq[1] + 1}`;
          return {
            ask: "จังหวะที่ 6 ไฟติดดวงที่เท่าไร (นับจากซ้าย)",
            view: (x) => `<ol class="pt-frames">${seq.map((p, i) => `<li><small>จังหวะ ${i + 1}</small>${leds(range(5, (j) => j === p))}</li>`).join("")}<li class="pt-miss"><small>จังหวะ 6</small>${x === "?" ? "?" : leds(range(5, (j) => j === x - 1))}</li></ol>`,
            answer: at(5) + 1, rule: name(step), wrong: [[name(1), no(1)], [name(5 - step), no(5 - step)]],
            hints: ["เขียนเลขดวงที่ติดของแต่ละจังหวะเรียงกันก่อน", `ดวงที่ติดคือ ${seq.map((x) => x + 1).join(", ")} แต่ละครั้งเลื่อนขวา ${step} ดวง`],
            why: `ดวงที่ติดคือ ${seq.map((x) => x + 1).join(", ")} เลื่อนขวาทีละ ${step} ดวง จังหวะที่ 6 จึงเป็นดวงที่ ${at(5) + 1}`
          };
        }],
        ["ค่าที่อ่านได้กับค่าที่สั่งออก", () => {
          const ins = shuffle([80, 120, 200, 240, 320, 400, 480, 600, 720, 840]).slice(0, 4), first = ins[0] - ins[0] / 4;
          return {
            ask: "ช่องที่หายไปต้องสั่งค่าเท่าไร", view: (x) => table(["ค่าที่อ่านจากตัวหมุน", "ค่าที่สั่งความสว่างไฟ"], ins.map((v, i) => [String(v), i < 3 ? String(v / 4) : missCell(x)])),
            answer: ins[3] / 4, rule: "นำค่าที่อ่านได้มาหารด้วย 4",
            wrong: [[`นำค่าที่อ่านได้มาลบ ${first}`, `${ins[1]} ลบ ${first} ได้ ${ins[1] - first} แต่ในตารางคือ ${ins[1] / 4}`], ["นำค่าที่อ่านได้มาหารด้วย 2", `${ins[0]} หาร 2 ได้ ${ins[0] / 2} แต่ในตารางคือ ${ins[0] / 4}`]],
            hints: ["ดูทีละแถว ทำอย่างไรให้เลขซ้ายกลายเป็นเลขขวา โดยใช้วิธีเดียวกันทุกแถว", `ลองเอา ${ins[0]} หารด้วย ${ins[0] / 4}`],
            why: `ทุกแถวค่าขวาเท่ากับค่าซ้ายหาร 4 จึงได้ ${ins[3]} ÷ 4 = ${ins[3] / 4} (Arduino อ่านได้ 0–1023 แต่สั่งความสว่างได้ 0–255 จึงต้องหาร 4)`
          };
        }],
        ["ค่าเกณฑ์ที่แบ่งไฟติดกับไฟดับ", () => {
          const T = pick([400, 500, 600]);
          const on = [T - rnd(30, 60), T - rnd(110, 160), T - rnd(200, 260)], off = [T + rnd(30, 60), T + rnd(110, 160), T + rnd(200, 260)];
          const [a, b, c] = shuffle(on), [d, e, f] = shuffle(off);
          const list = pick([[d, e, a, b, f, c], [a, d, e, f, b, c], [d, a, b, c, e, f]]), isOn = (v) => v < T;
          return {
            ask: "โปรแกรมนี้ตั้งค่าเกณฑ์แสงไว้ที่เท่าไร", view: (x) => table(["ค่าแสงที่อ่านได้"].concat(list), [["หลอดไฟ"].concat(list.map((v) => (isOn(v) ? "<b>ติด</b>" : "ดับ"))), ["ค่าเกณฑ์", `<td class="pt-miss" colspan="6">${x}</td>`]]),
            answer: T, options: [T - 180, T - 80, T, T + 80],
            rule: "ค่าแสงต่ำกว่าเกณฑ์ ไฟติด ค่าแสงสูงกว่าเกณฑ์ ไฟดับ",
            wrong: [["ค่าแสงสูงกว่าเกณฑ์ ไฟติด ค่าแสงต่ำกว่าเกณฑ์ ไฟดับ", `ค่าแสงสูงสุด ${Math.max(...list)} ไฟกลับดับ`], ["ไฟติดกับดับสลับกันทุกครั้งที่อ่านค่า", "มีบางช่วงที่ผลเหมือนกันสองครั้งติดกัน"]],
            hints: ["แยกค่าแสงเป็นสองกลุ่ม กลุ่มที่ไฟติด กับกลุ่มที่ไฟดับ", `ไฟติดเมื่อค่าแสงไม่เกิน ${Math.max(...on)} และดับเมื่อค่าแสงตั้งแต่ ${Math.min(...off)} ขึ้นไป`],
            why: `ไฟติดเมื่อค่าแสงไม่เกิน ${Math.max(...on)} และดับตั้งแต่ ${Math.min(...off)} ค่าเกณฑ์จึงต้องอยู่ระหว่างสองค่านี้ คือ ${T}`
          };
        }],
        ["ไฟ LED ที่นับเลขฐานสอง", () => {
          const s = rnd(1, 4), seq = range(5, (i) => s + i), bits = (n) => leds([8, 4, 2, 1].map((b) => Boolean(n & b)));
          const count = (n) => [8, 4, 2, 1].filter((b) => n & b).length;
          const i1 = seq.findIndex((n, i) => i && count(n) !== count(seq[i - 1]) + 1), i2 = seq.findIndex((n, i) => i && n !== seq[i - 1] * 2);
          return {
            ask: "จังหวะถัดไปไฟติดแบบไหน", view: (x) => `<ol class="pt-frames">${seq.map((n, i) => `<li><small>จังหวะ ${i + 1}</small>${bits(n)}</li>`).join("")}<li class="pt-miss"><small>จังหวะ 6</small>${x}</li></ol>`,
            answer: s + 5, show: bits, options: options(s + 5, shuffle([s + 4, s + 6, s + 7, s + 3])),
            rule: "ให้แต่ละดวงมีค่า 8, 4, 2, 1 แล้วผลรวมเพิ่มทีละ 1",
            wrong: [["จำนวนดวงที่ติดเพิ่มขึ้นทีละ 1 ดวง", `จังหวะที่ ${i1} ติด ${count(seq[i1 - 1])} ดวง แต่จังหวะที่ ${i1 + 1} ติด ${count(seq[i1])} ดวง`], ["ไฟชุดเดิมเลื่อนไปทางซ้ายทีละ 1 ดวง", `ไฟจังหวะที่ ${i2 + 1} ไม่ใช่ไฟจังหวะที่ ${i2} ที่เลื่อนไปทางซ้าย`]],
            hints: ["ให้ค่าแต่ละดวงจากซ้ายไปขวาเป็น 8, 4, 2, 1 แล้วบวกค่าของดวงที่ติด", `ผลรวมของแต่ละจังหวะคือ ${seq.join(", ")} จังหวะถัดไปต้องได้ ${s + 5}`],
            why: `ผลรวมของดวงที่ติดคือ ${seq.join(", ")} จังหวะถัดไปจึงเป็น ${s + 5} นี่คือวิธีนับเลขฐานสองของคอมพิวเตอร์`
          };
        }],
        ["ชุดคำสั่งที่ทำซ้ำ", () => {
          const body = pick([["อ่านค่าแสง", "สั่งหลอดไฟ", "รอ 1 วินาที"], ["เปิดไฟแดง", "รอ 1 วินาที", "ปิดไฟแดง", "รอ 1 วินาที"],
            ["อ่านระยะทาง", "เทียบกับเกณฑ์", "สั่งเสียงเตือน", "รอ 1 วินาที"], ["อ่านอุณหภูมิ", "แสดงบนจอ", "สั่งพัดลม", "ส่งค่าไปบันทึก", "รอ 1 วินาที"],
            ["ไฟเขียวติด", "รอ 1 วินาที", "ไฟเหลืองติด", "รอ 1 วินาที", "ไฟแดงติด", "รอ 1 วินาที"]]);
          const n = body.length, seq = range(n * 2 + 2, (i) => body[i % n]), k = n > 4 ? n - 2 : 2;
          return {
            ask: "ถ้าจะเขียนให้สั้นด้วยการวนซ้ำ ต้องใส่กี่คำสั่งในหนึ่งรอบ",
            view: (x) => `<ol class="pt-code">${seq.map((c) => `<li>${c}</li>`).join("")}<li>…</li></ol><p class="pt-loop">หนึ่งรอบมี <b class="pt-miss">${x}</b> คำสั่ง</p>`,
            answer: n, rule: `คำสั่งวนซ้ำทุก ${n} คำสั่ง`,
            wrong: [k, n + 1].map((c) => [`คำสั่งวนซ้ำทุก ${c} คำสั่ง`, cycleBreaks(seq, c, "คำสั่ง")]),
            hints: ["หาว่าคำสั่งแรกกลับมาอีกครั้งที่บรรทัดไหน", `คำสั่ง “${body[0]}” อยู่บรรทัดที่ 1 และบรรทัดที่ ${n + 1}`],
            why: `“${body[0]}” กลับมาที่บรรทัด ${n + 1} หนึ่งรอบจึงมี ${n} คำสั่ง เขียนครั้งเดียวใน loop แล้วให้บอร์ดทำซ้ำเอง`
          };
        }]
      ] },

    { id: "vault", title: "ห้องนิรภัย", level: "ยาก", icon: "🔐", goal: "กฎสองชั้นและการหาสูตร",
      story: "ประตูชุดสุดท้ายก่อนถึงทางออก แต่ละบานซ่อนกฎไว้มากกว่าหนึ่งชั้น อย่าเพิ่งเชื่อคู่แรก ต้องลองกฎกับทุกตัว",
      doors: [
        ["สองลำดับสลับกัน", () => {
          const a = rnd(2, 6), d = rnd(2, 4), b = rnd(40, 60), e = rnd(5, 9);
          const at = (i) => (i % 2 ? b - e * ((i - 1) / 2) : a + d * (i / 2)), seq = range(7, at), up = seq[1] - seq[0], down = seq[1] - seq[2];
          return numberDoor(seq, at(7), `ตัวที่ 1, 3, 5 เพิ่มทีละ ${d} ส่วนตัวที่ 2, 4, 6 ลดทีละ ${e}`,
            [[`บวก ${up} สลับกับลบ ${down}`, breaks(seq, (x, i) => (i % 2 ? x - down : x + up))], [`บวก ${up} สลับกับลบ ${up}`, breaks(seq, (x, i) => (i % 2 ? x - up : x + up))]],
            ["ตัวเลขขึ้นลงสลับกัน ลองอ่านแบบเว้นหนึ่งตัว", `อ่านเฉพาะตัวที่ 2, 4, 6 จะได้ ${seq[1]}, ${seq[3]}, ${seq[5]}`],
            `มีสองลำดับสลับกัน ตัวที่ 8 อยู่ในชุด ${seq[1]}, ${seq[3]}, ${seq[5]} ที่ลดทีละ ${e} จึงได้ ${at(7)}`);
        }],
        ["สองคำสั่งสลับกัน", () => {
          const p = rnd(2, 5), seq = [rnd(2, 5)];
          for (let i = 0; i < 6; i++) seq.push(i % 2 ? seq[i] + p : seq[i] * 2);
          const answer = seq.pop(), w = [breaks(seq, (x) => x * 2), breaks(seq, (x) => x + p)];
          return numberDoor(seq, answer, `คูณ 2 สลับกับบวก ${p}`, [["คูณ 2 ทุกครั้ง", w[0]], [`บวก ${p} ทุกครั้ง`, w[1]]],
            ["ไม่มีวิธีเดียวที่ใช้ได้กับทุกคู่ ลองดูว่าครั้งที่ 1, 3, 5 กับครั้งที่ 2, 4 ใช้คนละวิธีหรือเปล่า", `คู่แรกคูณ 2 คู่ที่สองบวก ${p} แล้วคู่ที่สามล่ะ`],
            `ใช้คูณ 2 สลับกับบวก ${p} ครั้งนี้ถึงรอบบวก ${p} จึงได้ ${seq[5]} + ${p} = ${answer}`);
        }],
        ["รหัสลับเลื่อนตัวอักษร", () => {
          const k = rnd(1, 3), w = shuffle(["CAT", "DOG", "BAG", "HEN", "MAP", "SUN", "LED", "BUS", "PIN", "KEG"]).slice(0, 3);
          const enc = (s, n) => s.replace(/./g, (c) => String.fromCharCode((c.charCodeAt(0) - 65 + n + 26) % 26 + 65)), rev = (s) => s.split("").reverse().join("");
          return {
            ask: `คำว่า ${w[2]} เข้ารหัสแล้วเป็นอะไร`, view: (x) => table(["คำเดิม", "รหัส"], [[w[0], enc(w[0], k)], [w[1], enc(w[1], k)], [w[2], missCell(x)]]),
            answer: enc(w[2], k), options: options(enc(w[2], k), shuffle([enc(w[2], -k), enc(w[2], k + 1), rev(enc(w[2], k))])),
            rule: `เลื่อนทุกตัวอักษรไปข้างหน้า ${k} ตัว`,
            wrong: [[`เลื่อนทุกตัวอักษรถอยหลัง ${k} ตัว`, `${w[0][0]} ถอยหลัง ${k} ตัวได้ ${enc(w[0][0], -k)} แต่ในรหัสคือ ${enc(w[0][0], k)}`], [`เลื่อนไปข้างหน้า ${k} ตัว แล้วสลับหน้าเป็นหลัง`, `${w[0]} จะกลายเป็น ${rev(enc(w[0], k))} แต่ในตารางคือ ${enc(w[0], k)}`]],
            hints: ["เทียบตัวอักษรตำแหน่งเดียวกัน แล้วนับใน A B C ว่าห่างกันกี่ตัว", `${w[0][0]} กลายเป็น ${enc(w[0][0], k)} คือเลื่อนไปข้างหน้า ${k} ตัว ทำแบบเดียวกันกับทุกตัวใน ${w[2]}`],
            why: `ทุกตัวอักษรเลื่อนไปข้างหน้า ${k} ตัว ${w[2]} จึงกลายเป็น ${enc(w[2], k)}`
          };
        }],
        ["ตารางที่ทุกแถวใช้กฎเดียวกัน", () => {
          const F = [["ช่องแรกคูณช่องที่สอง", (a, b) => a * b], ["ช่องแรกบวกช่องที่สอง", (a, b) => a + b], ["ช่องแรกคูณ 2 แล้วบวกช่องที่สอง", (a, b) => 2 * a + b], ["ช่องแรกคูณช่องที่สอง แล้วลบ 1", (a, b) => a * b - 1]];
          const [R, W1, W2] = [pick([0, 2, 3])].flatMap((r) => [F[r]].concat(shuffle(F.filter((_, i) => i !== r)).slice(0, 2)));
          const rows = range(3, () => [rnd(2, 9), rnd(2, 9)]);
          const bad = (f) => rows.slice(0, 2).findIndex(([a, b]) => f(a, b) !== R[1](a, b));
          const others = F.filter((f) => f !== R);
          // กฎอื่นทุกข้อต้องผิดกับแถวที่แสดงอย่างน้อยหนึ่งแถว คำตอบจึงมีได้คำตอบเดียว
          if (others.some((f) => bad(f[1]) < 0) || new Set(rows.map((x) => x.slice().sort().join())).size < 3) return null;
          const no = (f) => { const i = bad(f[1]), [a, b] = rows[i]; return `แถวที่ ${i + 1} ต้องได้ ${f[1](a, b)} แต่ในตารางคือ ${R[1](a, b)}`; };
          const [x, y] = rows[2], answer = R[1](x, y);
          return {
            ask: "ช่องสุดท้ายคือเลขอะไร", view: (v) => table(["ช่องแรก", "ช่องที่สอง", "ช่องที่สาม"], rows.map(([a, b], i) => [String(a), String(b), i < 2 ? String(R[1](a, b)) : missCell(v)])),
            answer, rule: R[0] + " ได้ช่องที่สาม", wrong: [W1, W2].map((f) => [f[0] + " ได้ช่องที่สาม", no(f)]),
            hints: ["อ่านทีละแถว แล้วลองบวก ลบ คูณสองช่องแรกให้ได้ช่องที่สาม", `กฎคือ${R[0]} ลองกับ ${x} และ ${y}`],
            why: `ทุกแถวใช้กฎ${R[0]} แถวสุดท้ายจึงได้ ${answer}`
          };
        }],
        ["หาสูตรเพื่อกระโดดไปรูปที่ไกล ๆ", () => {
          const sides = pick([4, 3]), k = sides - 1, far = pick([10, 12, 15, 20]), shapeName = sides === 4 ? "สี่เหลี่ยม" : "สามเหลี่ยม";
          return {
            ask: `ถ้าต่อ${shapeName}ถึงรูปที่ ${far} ต้องใช้ไม้กี่ก้าน`,
            view: (x) => `<ol class="pt-frames pt-stick">${[1, 2, 3].map((n) => `<li><small>รูปที่ ${n}</small>${sticks(n, sides)}<b>${k * n + 1} ก้าน</b></li>`).join("")}<li class="pt-miss"><small>รูปที่ ${far}</small><b>${x} ก้าน</b></li></ol>`,
            answer: k * far + 1, rule: `จำนวนไม้ = ${k} × รูปที่ + 1`,
            wrong: [[`จำนวนไม้ = ${sides} × รูปที่`, `รูปที่ 2 ต้องใช้ ${sides * 2} ก้าน แต่ใช้จริง ${k * 2 + 1} ก้าน เพราะมีด้านที่ใช้ร่วมกัน`], [`จำนวนไม้ = ${k} × รูปที่`, `รูปที่ 1 ต้องใช้ ${k} ก้าน แต่ใช้จริง ${sides} ก้าน`]],
            hints: ["ต่อเพิ่มหนึ่งรูป ใช้ไม้เพิ่มกี่ก้าน", `เริ่มจากไม้ 1 ก้าน แล้วเพิ่มรูปละ ${k} ก้าน ถ้ามี ${far} รูปจะเป็นเท่าไร`],
            why: `เริ่มจาก 1 ก้าน แล้วเพิ่มรูปละ ${k} ก้าน จึงได้ ${k} × ${far} + 1 = ${k * far + 1} กฎที่เขียนเป็นสูตรช่วยให้ไม่ต้องวาดทีละรูป`
          };
        }]
      ] }
  ];
  const DOORS = 5, MAX = DOORS * (PT_CODE[0] + PT_RULE[0]);

  function makeDoor(room, n) {
    const make = room.doors[n][1];
    let q = null;
    while (!q || q.wrong.some((w) => !w[1])) q = make();
    q.rules = shuffle([q.rule].concat(q.wrong.map((w) => w[0])));
    return Object.assign(q, { n, tries: 0, miss: [], rTries: 0, rMiss: [], done: false });
  }
  const shown = (q, x) => (q.show ? q.show(x) : esc(x));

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

  /* ---------- สถานะรอบที่กำลังเล่น (นาฬิกาหยุดตอนอ่านคำอธิบายหลังเปิดประตู) ---------- */
  let g = null;
  function spent() { return Math.min(g.limit || Infinity, Math.floor((g.used + (g.since ? performance.now() - g.since : 0)) / 1000)); }
  function pause() { if (g.since) { g.used += performance.now() - g.since; g.since = 0; } }
  function resume() { if (!g.since) g.since = performance.now(); }
  function stopGame() {
    if (g) clearInterval(g.timer);
    g = null;
    document.body.classList.remove("dt-playing");
  }
  function tick() {
    if (!g) return;
    const el = $("#dt-time"), left = g.limit ? g.limit - spent() : spent();
    if (el) { el.textContent = clock(left); el.classList.toggle("low", Boolean(g.limit) && left <= 30); }
    if (g.limit && left <= 0) finish(false);
  }
  function toTop() { window.scrollTo(0, 0); }

  /* ---------- หน้าเลือกห้อง ---------- */
  function kamome() {
    // เปลี่ยน id ของ gradient ไม่ให้ชนกับ Kamome ที่มุมจอ
    const svg = window.CTBuddy && window.CTBuddy.svg;
    return svg ? svg.replace(/(id="|#)kb/g, "$1pkb") : "";
  }
  function showMenu() {
    stopGame();
    document.body.classList.remove("dt-inner");
    const rec = records();
    const staff = window.SheetsSync && window.SheetsSync.getTeacherSession();
    const teacher = Boolean(staff && (staff.role === "teacher" || staff.role === "admin"));
    root.innerHTML = `
      <section class="dt-intro">
        <div class="dt-kamome" aria-hidden="true">${kamome()}<svg class="dt-lens" viewBox="0 0 48 48"><g fill="none" stroke="#b45309" stroke-width="5" stroke-linecap="round"><circle cx="15" cy="15" r="9" fill="#fde68a"/><path d="M22 22 42 42M34 34l5-5M40 40l4-4"/></g></svg></div>
        <div>
          <h2>พา Kamome ออกจากอาคารให้ได้</h2>
          <p>แต่ละห้องมีประตู ${DOORS} บาน ทุกบานเปิดด้วยสองขั้นตอน</p>
          <ol class="pt-two"><li><b>หารหัส</b> ดูลำดับแล้วคาดการณ์ค่าที่หายไป</li><li><b>เลือกกฎ</b> บอกให้ได้ว่ากฎไหนใช้ได้กับทุกตัว</li></ol>
        </div>
      </section>
      <h2 class="dt-h">เลือกห้อง</h2>
      <div class="dt-cases">${ROOMS.map((c, i) => {
        const r = rec[c.id];
        return `<button type="button" class="dt-file" data-viewok data-room="${i}">
          <span class="dt-tab">ห้องที่ ${i + 1} · ${c.level}</span>
          <span class="dt-file-in"><span class="dt-file-ic" aria-hidden="true">${c.icon}</span>
          <span><b>${esc(c.title)}</b><span class="dt-goal">${esc(c.goal)}</span>
          <span class="dt-best">${r ? `${starsHtml(r.stars)} สูงสุด ${r.best} คะแนน` : "ยังไม่ได้เล่น"}</span></span></span>
        </button>`;
      }).join("")}</div>
      ${teacher ? `<details class="dt-key"><summary>รูปแบบของประตูทุกบานพร้อมตัวอย่างเฉลย (เห็นเฉพาะครู)</summary><p>ตัวเลขและภาพสุ่มใหม่ทุกครั้งที่เล่น แต่ชนิดของรูปแบบในแต่ละประตูเหมือนเดิม</p>${ROOMS.map((c, i) => `<h3>ห้องที่ ${i + 1} ${esc(c.title)}</h3>${reviewHtml(c, range(DOORS, (n) => makeDoor(c, n)), true)}`).join("")}</details>` : ""}`;
    root.querySelectorAll("[data-room]").forEach((b) => b.addEventListener("click", () => showBrief(+b.dataset.room)));
  }

  /* ---------- หน้าอ่านเรื่อง ---------- */
  function showBrief(i) {
    stopGame();
    const c = ROOMS[i];
    document.body.classList.add("dt-inner");
    root.innerHTML = `
      <section class="dt-brief">
        <p class="dt-tag">ห้องที่ ${i + 1} · ระดับ${c.level}</p>
        <h2 tabindex="-1">${esc(c.title)}</h2>
        <p class="dt-story">${esc(c.story)}</p>
        <ol class="dt-how">
          <li>หารหัสถูกครั้งแรกได้ ${PT_CODE[0]} คะแนน ถ้าผิดหรือขอคำใบ้ คะแนนลดเหลือ ${PT_CODE[1]} และ ${PT_CODE[2]}</li>
          <li>เลือกกฎถูกครั้งแรกได้ ${PT_RULE[0]} คะแนน ครั้งที่สองได้ ${PT_RULE[1]} คะแนน</li>
          <li>เปิดประตูแล้ว นาฬิกาจะหยุดให้อ่านคำอธิบายก่อน</li>
        </ol>
        <div class="dt-actions">
          <button type="button" class="btn btn-primary" id="dt-timed">เริ่ม จับเวลา ${TIME_LIMIT / 60} นาที</button>
          <button type="button" class="btn btn-outline" id="dt-free">ฝึกแบบไม่จับเวลา</button>
          <button type="button" class="dt-link" id="dt-back" data-viewok>เลือกห้องอื่น</button>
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
    const c = ROOMS[i];
    g = { i, c, doors: range(DOORS, (n) => makeDoor(c, n)), at: 0, limit: timed ? TIME_LIMIT : 0, used: 0, since: 0, points: 0, phase: "code", typed: "" };
    document.body.classList.add("dt-playing");
    root.innerHTML = `
      <section class="dt-play pt-play">
        <div class="dt-bar">
          <button type="button" class="dt-quit" id="dt-quit">ออก</button>
          <b class="dt-bar-title">${esc(c.title)}</b>
          <span class="dt-score"><span id="dt-pts">0</span> คะแนน</span>
          <span class="dt-time" id="dt-time" role="timer" aria-label="${timed ? "เวลาที่เหลือ" : "เวลาที่ใช้"}"></span>
        </div>
        <ol class="pt-hall" id="pt-hall"></ol>
        <div class="pt-door" id="pt-door"></div>
      </section>`;
    $("#dt-quit").addEventListener("click", showMenu);
    toTop(); draw(); resume();
    g.timer = setInterval(tick, 250); tick();
  }
  const door = () => g.doors[g.at];
  function hall() {
    $("#pt-hall").innerHTML = g.doors.map((d, n) => `<li class="${d.done ? "open" : n === g.at ? "now" : ""}" aria-label="ประตูที่ ${n + 1} ${d.done ? "เปิดแล้ว" : n === g.at ? "กำลังไข" : "ยังล็อก"}"><span>${n + 1}</span></li>`).join("");
  }
  const typedShow = (q) => {
    if (q.fmt !== "time") return g.typed || "?";
    const t = g.typed.padEnd(4, "–");
    return t.slice(0, 2) + ":" + t.slice(2);
  };

  function draw(msg, focusSel) {
    const q = door(), code = g.phase === "code";
    hall();
    const help = msg || (code && q.tries ? `<b>คำใบ้</b> ${esc(q.hints[q.tries - 1])}` : "");
    $("#pt-door").innerHTML = `
      <p class="pt-step">ประตูที่ ${g.at + 1} · ${code ? "ขั้นที่ 1 หารหัส" : "ขั้นที่ 2 เลือกกฎ"}</p>
      <h3 tabindex="-1">${code ? esc(q.ask) : "กฎข้อไหนใช้ได้กับทุกตัว"}</h3>
      <div class="pt-view">${q.view(code ? "?" : shown(q, q.answer))}</div>
      ${help ? `<p class="dt-msg" role="alert">${help}</p>` : ""}
      ${code ? lockHtml(q) : `<div class="pt-rules">${q.rules.map((r, n) => `<button type="button" class="pt-rule" data-rule="${n}" ${q.rMiss.includes(r) ? "disabled" : ""}><kbd>${n + 1}</kbd><span>${esc(r)}</span></button>`).join("")}</div>`}
      ${code ? `<button type="button" class="pt-help" id="pt-help">${["ขอคำใบ้", "ขอคำใบ้เพิ่ม", "ดูเฉลย"][q.tries]} (${q.tries < 2 ? `คะแนนลดเหลือ ${PT_CODE[q.tries + 1]}` : "ไม่ได้คะแนนขั้นนี้"})</button>` : ""}`;
    root.querySelectorAll("[data-opt]").forEach((b) => b.addEventListener("click", () => tryCode(q.options[+b.dataset.opt])));
    root.querySelectorAll("[data-key]").forEach((b) => b.addEventListener("click", () => press(b.dataset.key)));
    root.querySelectorAll("[data-rule]").forEach((b) => b.addEventListener("click", () => tryRule(q.rules[+b.dataset.rule])));
    if (code) $("#pt-help").addEventListener("click", () => missCode(null));
    const f = $(focusSel || "h3");
    if (f) f.focus({ preventScroll: true });
  }
  function lockHtml(q) {
    if (q.options) return `<div class="pt-opts">${q.options.map((x, n) => `<button type="button" class="pt-opt" data-opt="${n}" ${q.miss.includes(x) ? "disabled" : ""}><kbd>${n + 1}</kbd>${shown(q, x)}</button>`).join("")}</div>`;
    return `<div class="pt-lock"><output class="pt-lcd" id="pt-lcd" aria-live="polite" aria-label="รหัสที่กด">${typedShow(q)}</output>
      <div class="pt-keys">${["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"].map((k) => `<button type="button" data-key="${k}" ${k === "del" ? 'aria-label="ลบ"' : ""} class="${k === "ok" ? "ok" : ""}">${k === "del" ? "⌫" : k === "ok" ? "ไข" : k}</button>`).join("")}</div></div>`;
  }
  function press(k) {
    const q = door();
    if (k === "ok") {
      if (!g.typed || (q.fmt === "time" && g.typed.length < 4)) return;
      const v = q.fmt === "time" ? typedShow(q) : Number(g.typed);
      g.typed = "";
      tryCode(v);
      return;
    }
    if (k === "del") g.typed = g.typed.slice(0, -1);
    else if (g.typed.length < 4) g.typed += k;
    $("#pt-lcd").textContent = typedShow(q);
  }
  function addPoints(n) { g.points += n; $("#dt-pts").textContent = g.points; }
  function tryCode(v) {
    const q = door();
    if (v !== q.answer) { missCode(v); return; }
    addPoints(PT_CODE[q.tries]);
    q.codeOk = true;
    toRule(`<b>รหัสถูกต้อง</b> ได้ ${PT_CODE[q.tries]} คะแนน`);
  }
  function missCode(v) { // v = null คือกดขอคำใบ้
    const q = door();
    q.tries++;
    if (v !== null) q.miss.push(v);
    g.typed = "";
    if (q.tries >= PT_CODE.length) { toRule(`<b>เฉลยรหัสคือ ${esc(q.show ? "ภาพในช่องสุดท้าย" : q.answer)}</b> ลองหากฎที่ทำให้ได้คำตอบนี้`); return; }
    draw((v !== null ? `<b>${q.show ? "ภาพนี้ยังไม่ใช่" : esc(v) + " ยังไม่ใช่"}</b> ` : "<b>คำใบ้</b> ") + esc(q.hints[q.tries - 1]));
  }
  function toRule(msg) { g.phase = "rule"; draw(msg); }
  function tryRule(r) {
    const q = door();
    if (r !== q.rule) {
      q.rTries++; q.rMiss.push(r);
      draw(`<b>กฎนี้ใช้ไม่ได้กับทุกตัว</b> ${esc(q.wrong.find((w) => w[0] === r)[1])}`);
      return;
    }
    addPoints(PT_RULE[q.rTries] || 0);
    q.done = true;
    openDoor();
  }
  function openDoor() {
    const q = door(), last = g.at === DOORS - 1;
    pause();
    g.phase = "open";
    hall();
    $("#pt-door").innerHTML = `
      <div class="pt-behind">
        <p class="pt-step">ประตูที่ ${g.at + 1} เปิดแล้ว</p>
        <h3 tabindex="-1">${esc(q.rule)}</h3>
        <div class="pt-view">${q.view(shown(q, q.answer))}</div>
        <p>${esc(q.why)}</p>
        <button type="button" class="btn pt-next" id="pt-next">${last ? "ออกจากห้อง" : `ไปประตูที่ ${g.at + 2}`}</button>
      </div><i class="pt-leaf l" aria-hidden="true"></i><i class="pt-leaf r" aria-hidden="true"></i>`;
    $("#pt-next").addEventListener("click", () => {
      if (last) { finish(true); return; }
      g.at++; g.phase = "code"; g.typed = "";
      resume(); draw(); toTop();
    });
    $("#pt-next").focus({ preventScroll: true });
  }
  document.addEventListener("keydown", (e) => {
    if (!g || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const q = door(), digit = /^[0-9]$/.test(e.key), pad4 = g.phase === "code" && !q.options;
    if (pad4 && (digit || e.key === "Backspace")) { e.preventDefault(); press(digit ? e.key : "del"); }
    else if (pad4 && e.key === "Enter" && g.typed && e.target.tagName !== "BUTTON") { e.preventDefault(); press("ok"); }
    else if (digit) {
      const b = $(g.phase === "rule" ? `[data-rule="${e.key - 1}"]` : `[data-opt="${e.key - 1}"]`);
      if (b && !b.disabled) { e.preventDefault(); b.click(); }
    }
  });

  /* ---------- ผลและเฉลย ---------- */
  function reviewHtml(c, doors, key) {
    return `<div class="dt-review pt-review">${doors.map((q, n) => {
      const mark = key ? "" : !q.done ? "ยังไม่ได้เปิด" : q.tries ? "เคยผิดหรือใช้คำใบ้" : q.rTries ? "เคยเลือกกฎผิด" : "";
      return `<section><h4>ประตูที่ ${n + 1} <small>${esc(c.doors[n][0])}</small></h4>
        <div class="pt-view">${q.view(shown(q, q.answer))}</div>
        <p><b>${esc(q.rule)}</b>${mark ? `<em>${mark}</em>` : ""}<span>${esc(q.why)}</span></p></section>`;
    }).join("")}</div>`;
  }
  function finish(escaped) {
    pause();
    const r = g, seconds = spent();
    stopGame();
    const acc = r.points / MAX, bonus = escaped && r.limit ? Math.floor((r.limit - seconds) / BONUS_EVERY) : 0;
    const stars = !escaped ? 0 : acc >= 0.85 ? 3 : acc >= 0.65 ? 2 : 1;
    const codes = r.doors.filter((d) => d.codeOk && !d.tries).length, rules = r.doors.filter((d) => d.done && !d.rTries).length;
    const opened = r.doors.filter((d) => d.done).length;
    const plays = saveRecord(r.c.id, stars, r.points + bonus);
    const st = window.StudentStore && window.StudentStore.getActiveStudent();
    const logged = Boolean(st && st.email && st.id !== window.StudentStore.GUEST_ID);
    if (logged && window.SheetsSync && window.SheetsSync.logGame) {
      // ช่อง "หา" ใน Game_Logs = จำนวนประตูที่หารหัสถูกตั้งแต่ครั้งแรก
      window.SheetsSync.logGame({
        game: "ถอดรหัสรูปแบบ", level: `ห้องที่ ${r.i + 1} ${r.c.title}`, mode: r.limit ? "จับเวลา" : "ฝึก",
        result: escaped ? "ออกจากห้องได้" : `หมดเวลา เปิดได้ ${opened} บาน`,
        attempt: plays, score: r.points, max: MAX, bonus, seconds, first: { find: codes }, total: { find: DOORS }
      });
    }
    const next = ROOMS[r.i + 1];
    root.innerHTML = `
      <section class="dt-result">
        <p class="dt-tag">ห้องที่ ${r.i + 1} ${esc(r.c.title)}</p>
        <h2 tabindex="-1">${escaped ? "ออกจากห้องสำเร็จ" : `หมดเวลา เปิดได้ ${opened} จาก ${DOORS} บาน`}</h2>
        ${starsHtml(stars)}
        <dl class="dt-nums">
          <div><dt>คะแนนรวม</dt><dd>${r.points + bonus}</dd></div>
          <div><dt>ความถูกต้อง</dt><dd>${r.points}<small>/${MAX}</small></dd></div>
          <div><dt>โบนัสเวลา</dt><dd>${bonus}</dd></div>
          <div><dt>เวลาที่ใช้</dt><dd>${clock(seconds)}</dd></div>
        </dl>
        <h3>ถูกตั้งแต่ครั้งแรก</h3>
        <ul class="dt-meter pt-meter">${[["หารหัส", codes, "find"], ["เลือกกฎ", rules, "order"]].map(([t, n, z]) => `<li class="dt-z-${z}"><b>${t}</b><span class="dt-track"><i style="width:${n / DOORS * 100}%"></i></span><span>${n} จาก ${DOORS}</span></li>`).join("")}</ul>
        <p class="dt-advice">${codes + rules >= DOORS * 2 - 1 ? "มองรูปแบบได้แม่นยำทั้งการคาดการณ์และการสรุปเป็นกฎ" : `${rules < codes ? "คาดการณ์ได้ดีแล้ว ฝึกเพิ่มเรื่องตรวจกฎกับข้อมูลทุกตัว" : "ลองเขียนผลต่างหรือแบ่งข้อมูลเป็นชุดก่อนตอบ"} <a href="unit1-5-pattern-recognition.html">ทบทวนบทเรียน 1.5</a>`}</p>
        <div class="dt-actions">
          ${next ? `<button type="button" class="btn btn-primary" id="dt-next">ห้องถัดไป: ${esc(next.title)}</button>` : ""}
          <button type="button" class="btn btn-outline" id="dt-again">เล่นห้องนี้อีกครั้ง (โจทย์ใหม่)</button>
          <button type="button" class="dt-link" id="dt-all">เลือกห้องอื่น</button>
        </div>
      </section>
      <h2 class="dt-h">เฉลยทุกประตู</h2>
      ${reviewHtml(r.c, r.doors)}`;
    if (next) $("#dt-next").addEventListener("click", () => showBrief(r.i + 1));
    $("#dt-again").addEventListener("click", () => showBrief(r.i));
    $("#dt-all").addEventListener("click", () => { showMenu(); toTop(); });
    toTop(); $("h2").focus({ preventScroll: true });
    if (stars === 3 && window.CTBuddy) window.CTBuddy.confetti();
  }

  // เปลี่ยนผู้เรียนหรือเข้าสู่ระบบระหว่างอยู่หน้าเลือกห้อง → แสดงสถิติของคนนั้น
  window.addEventListener("ct:studentchange", () => { if (!g && $(".dt-cases")) showMenu(); });
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", showMenu) : showMenu();
})();
