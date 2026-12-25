/* ตัวอย่างระบบ 3 ตัวอย่าง ใช้ต่อเนื่องในหน่วยที่ 2
 * 2.1 วิเคราะห์ IPO + เงื่อนไข   → <div data-u2-examples="ipo"></div>
 * 2.2 รหัสลำลอง                 → <div data-u2-examples="pseudo"></div>
 * 2.3 ผังงาน                    → <div data-u2-examples="flow"></div>
 * แก้เนื้อหาที่ EXAMPLES ที่เดียว ทั้ง 3 หน้าเปลี่ยนตามกัน
 */
(function () {
  "use strict";

  // ผังงาน: ชนิดโหนด term / io / proc / dec(yes,no) / loop(body)
  const T = (t) => ({ k: "term", t });
  const IO = (t) => ({ k: "io", t });
  const P = (t) => ({ k: "proc", t });
  const D = (t, yes, no) => ({ k: "dec", t, yes, no });
  const LOOP = (body) => ({ k: "loop", body });

  const EXAMPLES = [
    {
      id: "plant",
      icon: "🌱",
      level: "ระดับ 1 · เงื่อนไขเดียว (IF…ELSE)",
      title: "ระบบรดน้ำแปลงผักอัตโนมัติ",
      story:
        "ชุมนุมเกษตรของโรงเรียนปลูกผักไว้หลังอาคาร ช่วงปิดเทอมหรือวันหยุดไม่มีใครมารดน้ำ ผักจึงเหี่ยว นักเรียนอยากให้ระบบตรวจความชื้นในดินเอง ถ้าดินแห้งให้เปิดปั๊มรดน้ำ ถ้าดินชื้นพอแล้วให้ปิดปั๊ม",
      input: [
        { v: "moisture", d: "ความชื้นในดิน (0–100 %)", dev: "เซนเซอร์วัดความชื้นในดิน" },
      ],
      process: [
        "อ่านค่าความชื้นในดิน",
        "เปรียบเทียบค่าความชื้นกับ 40 %",
        "ตัดสินใจเปิดหรือปิดปั๊ม แล้วรอ 1 วินาทีก่อนอ่านค่าใหม่",
      ],
      output: [
        { v: "pump", d: "ปั๊มน้ำ เปิด/ปิด", dev: "ปั๊มน้ำขนาดเล็ก (ผ่านรีเลย์)" },
        { v: "จอ", d: "ข้อความสถานะ", dev: "จอ LCD หรือ Serial Monitor" },
      ],
      rules: [
        { if: "moisture < 40", then: "เปิดปั๊ม และแสดง \"ดินแห้ง กำลังรดน้ำ\"" },
        { else: true, then: "ปิดปั๊ม และแสดง \"ดินชื้นพอแล้ว\"" },
      ],
      tests: [
        ["25", "ดินแห้ง → ปั๊มเปิด"],
        ["39", "ดินแห้ง → ปั๊มเปิด"],
        ["40", "ดินชื้นพอ → ปั๊มปิด (ค่าขอบ: 40 ไม่น้อยกว่า 40)"],
        ["70", "ดินชื้นพอ → ปั๊มปิด"],
      ],
      think: "ถ้าเปลี่ยนเงื่อนไขเป็น moisture <= 40 ผลของค่า 40 จะเปลี่ยนไปอย่างไร",
      pseudo: [
        ["kw", "START"],
        ["kw", "  LOOP FOREVER", "ทำซ้ำตลอดเวลา เหมือน loop() ของ Arduino"],
        ["", "    INPUT moisture", "อ่านค่าความชื้นจากเซนเซอร์"],
        ["kw", "    IF moisture < 40 THEN", "ตรวจเงื่อนไข: ดินแห้งหรือไม่"],
        ["", "      pump ← ON"],
        ["", "      OUTPUT \"ดินแห้ง กำลังรดน้ำ\""],
        ["kw", "    ELSE", "ถ้าเงื่อนไขเป็นเท็จ (moisture ≥ 40)"],
        ["", "      pump ← OFF"],
        ["", "      OUTPUT \"ดินชื้นพอแล้ว\""],
        ["kw", "    END IF"],
        ["", "    WAIT 1 second", "รอก่อนอ่านค่าครั้งถัดไป"],
        ["kw", "  END LOOP"],
        ["kw", "END"],
      ],
      flow: [
        T("START"),
        LOOP([
          IO("INPUT moisture"),
          D("moisture < 40 ?",
            [P("pump ← ON"), IO("แสดง \"ดินแห้ง\"")],
            [P("pump ← OFF"), IO("แสดง \"ดินชื้นพอ\"")]),
          P("รอ 1 วินาที"),
        ]),
      ],
    },
    {
      id: "bin",
      icon: "🗑️",
      level: "ระดับ 2 · สองเงื่อนไขต่อกัน",
      title: "ถังขยะอัจฉริยะหน้าโรงอาหาร",
      story:
        "ถังขยะหน้าโรงอาหารมีฝาปิด นักเรียนไม่อยากจับฝาที่สกปรก และแม่บ้านมักมาเก็บขยะไม่ทันจนขยะล้น นักเรียนจึงออกแบบถังที่เปิดฝาเองเมื่อมีมือเข้าใกล้ และมีไฟแดงบอกเมื่อขยะใกล้เต็ม",
      input: [
        { v: "hand", d: "ระยะห่างของมือจากฝาถัง (cm)", dev: "เซนเซอร์อัลตราโซนิกตัวที่ 1 (หน้าถัง)" },
        { v: "level", d: "ปริมาณขยะในถัง (0–100 %)", dev: "เซนเซอร์อัลตราโซนิกตัวที่ 2 (ใต้ฝา)" },
      ],
      process: [
        "อ่านค่าระยะมือ และปริมาณขยะ",
        "เงื่อนไขที่ 1: เทียบระยะมือกับ 20 cm เพื่อเปิด/ปิดฝา",
        "เงื่อนไขที่ 2: เทียบปริมาณขยะกับ 80 % เพื่อเลือกสีไฟ",
      ],
      output: [
        { v: "lid", d: "ฝาถัง เปิด/ปิด", dev: "เซอร์โวมอเตอร์" },
        { v: "LED", d: "ไฟสถานะ เขียว/แดง", dev: "LED เขียว และ LED แดง" },
      ],
      rules: [
        { if: "hand < 20", then: "เปิดฝา 3 วินาที แล้วปิด" },
        { else: true, then: "ฝาปิดไว้" },
        { if: "level >= 80", then: "ไฟแดงติด \"ขยะใกล้เต็ม แจ้งแม่บ้าน\"", sep: true },
        { else: true, then: "ไฟเขียวติด \"ทิ้งขยะได้\"" },
      ],
      tests: [
        ["hand = 10, level = 30", "เปิดฝา · ไฟเขียว"],
        ["hand = 50, level = 30", "ฝาปิด · ไฟเขียว"],
        ["hand = 50, level = 80", "ฝาปิด · ไฟแดง (ค่าขอบ: 80 ≥ 80)"],
        ["hand = 10, level = 95", "เปิดฝา · ไฟแดง"],
      ],
      think: "ถ้าขยะเต็ม 100 % แล้ว ควรให้ฝายังเปิดเมื่อมีมือมาใกล้หรือไม่ จะเพิ่มเงื่อนไขอย่างไร",
      pseudo: [
        ["kw", "START"],
        ["kw", "  LOOP FOREVER"],
        ["", "    INPUT hand, level", "รับค่า 2 ตัวจากเซนเซอร์ 2 ตัว"],
        ["kw", "    IF hand < 20 THEN", "เงื่อนไขที่ 1: มีมือมาใกล้หรือไม่"],
        ["", "      lid ← OPEN"],
        ["", "      WAIT 3 seconds"],
        ["", "      lid ← CLOSE"],
        ["kw", "    END IF", "ไม่มี ELSE เพราะถ้าไม่มีมือ ฝาก็ปิดอยู่แล้ว"],
        ["kw", "    IF level >= 80 THEN", "เงื่อนไขที่ 2: ตรวจแยกจากข้อแรก"],
        ["", "      LED ← RED"],
        ["", "      OUTPUT \"ขยะใกล้เต็ม แจ้งแม่บ้าน\""],
        ["kw", "    ELSE"],
        ["", "      LED ← GREEN"],
        ["", "      OUTPUT \"ทิ้งขยะได้\""],
        ["kw", "    END IF"],
        ["kw", "  END LOOP"],
        ["kw", "END"],
      ],
      flow: [
        T("START"),
        LOOP([
          IO("INPUT hand, level"),
          D("hand < 20 ?", [P("เปิดฝา 3 วินาที\nแล้วปิดฝา")], []),
          D("level >= 80 ?",
            [P("LED ← แดง"), IO("แสดง \"ขยะใกล้เต็ม\"")],
            [P("LED ← เขียว"), IO("แสดง \"ทิ้งขยะได้\"")]),
        ]),
      ],
    },
    {
      id: "pm25",
      icon: "😷",
      level: "ระดับ 3 · หลายทางเลือก (IF…ELSE IF…ELSE)",
      title: "ระบบเตือนฝุ่น PM2.5 ในห้องเรียน",
      story:
        "ช่วงที่มีหมอกควัน ครูต้องตัดสินใจว่าจะให้นักเรียนทำกิจกรรมกลางแจ้งหรือไม่ นักเรียนออกแบบระบบวัดฝุ่น PM2.5 แล้วแสดงผลเป็น 3 ระดับด้วยสีไฟ พร้อมคำแนะนำ และเปิดเครื่องฟอกอากาศเมื่อฝุ่นสูง (เกณฑ์ปรับให้ง่ายจากเกณฑ์คุณภาพอากาศของไทย)",
      input: [
        { v: "pm", d: "ค่าฝุ่น PM2.5 (µg/m³)", dev: "เซนเซอร์วัดฝุ่น PM2.5" },
      ],
      process: [
        "อ่านค่าฝุ่น PM2.5",
        "เทียบทีละช่วง: ไม่เกิน 37.5 → ไม่เกิน 75 → มากกว่า 75",
        "เลือกสีไฟ ข้อความ และการทำงานของเครื่องฟอกอากาศ",
      ],
      output: [
        { v: "LED", d: "ไฟ 3 สี เขียว/ส้ม/แดง", dev: "LED 3 ดวง" },
        { v: "fan", d: "เครื่องฟอกอากาศ เปิด/ปิด", dev: "พัดลมหรือเครื่องฟอก (ผ่านรีเลย์)" },
        { v: "จอ", d: "คำแนะนำ", dev: "จอ LCD" },
      ],
      rules: [
        { if: "pm <= 37.5", then: "ไฟเขียว \"อากาศดี ทำกิจกรรมได้ตามปกติ\" · ปิดเครื่องฟอก" },
        { elif: "pm <= 75", then: "ไฟส้ม \"ลดกิจกรรมกลางแจ้ง\" · เปิดเครื่องฟอก" },
        { else: true, then: "ไฟแดง \"งดกิจกรรมกลางแจ้ง สวมหน้ากาก\" · เปิดเครื่องฟอก" },
      ],
      tests: [
        ["20", "ไฟเขียว · เครื่องฟอกปิด"],
        ["37.5", "ไฟเขียว (ค่าขอบ: 37.5 ≤ 37.5)"],
        ["60", "ไฟส้ม · เครื่องฟอกเปิด"],
        ["75", "ไฟส้ม (ค่าขอบ)"],
        ["120", "ไฟแดง · เครื่องฟอกเปิด"],
      ],
      think: "ทำไมต้องตรวจ pm <= 37.5 ก่อน pm <= 75 ถ้าสลับลำดับ ค่า 20 จะได้ผลอะไร",
      pseudo: [
        ["kw", "START"],
        ["kw", "  LOOP FOREVER"],
        ["", "    INPUT pm"],
        ["kw", "    IF pm <= 37.5 THEN", "ช่วงที่ 1: อากาศดี"],
        ["", "      LED ← GREEN ; fan ← OFF"],
        ["", "      OUTPUT \"อากาศดี ทำกิจกรรมได้ตามปกติ\""],
        ["kw", "    ELSE IF pm <= 75 THEN", "ถึงบรรทัดนี้แปลว่า pm > 37.5 แล้ว"],
        ["", "      LED ← ORANGE ; fan ← ON"],
        ["", "      OUTPUT \"ลดกิจกรรมกลางแจ้ง\""],
        ["kw", "    ELSE", "เหลือกรณีเดียว: pm > 75"],
        ["", "      LED ← RED ; fan ← ON"],
        ["", "      OUTPUT \"งดกิจกรรมกลางแจ้ง สวมหน้ากาก\""],
        ["kw", "    END IF"],
        ["", "    WAIT 5 seconds"],
        ["kw", "  END LOOP"],
        ["kw", "END"],
      ],
      flow: [
        T("START"),
        LOOP([
          IO("INPUT pm"),
          D("pm <= 37.5 ?",
            [P("LED ← เขียว\nfan ← OFF"), IO("แสดง \"อากาศดี\"")],
            [D("pm <= 75 ?",
              [P("LED ← ส้ม\nfan ← ON"), IO("แสดง \"ลดกิจกรรม\"")],
              [P("LED ← แดง\nfan ← ON"), IO("แสดง \"งดกิจกรรม\"")])]),
          P("รอ 5 วินาที"),
        ]),
      ],
    },
  ];

  /* ---------- helpers ---------- */
  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function ruleHtml(r) {
    const kw = r.if ? `ถ้า <code>${esc(r.if)}</code>` : r.elif ? `มิฉะนั้น ถ้า <code>${esc(r.elif)}</code>` : "มิฉะนั้น";
    return `<li class="u2x-rule${r.sep ? " u2x-rule-sep" : ""}"><span class="u2x-rule-if">${kw}</span><span class="u2x-rule-then">→ ${esc(r.then)}</span></li>`;
  }

  function ipoHtml(ex, compact) {
    const io = (arr) =>
      arr
        .map((x) => `<li><code>${esc(x.v)}</code> ${esc(x.d)}${compact ? "" : `<div class="u2x-dev">อุปกรณ์: ${esc(x.dev)}</div>`}</li>`)
        .join("");
    return `<div class="u2x-ipo">
      <div class="u2x-ipo-col u2x-in"><div class="u2x-ipo-h">Input ข้อมูลเข้า</div><ul>${io(ex.input)}</ul></div>
      <div class="u2x-ipo-col u2x-pr"><div class="u2x-ipo-h">Process การประมวลผล</div><ol>${ex.process.map((p) => `<li>${esc(p)}</li>`).join("")}</ol></div>
      <div class="u2x-ipo-col u2x-out"><div class="u2x-ipo-h">Output ข้อมูลออก</div><ul>${io(ex.output)}</ul></div>
    </div>`;
  }

  function pseudoHtml(ex, withNotes) {
    const lines = ex.pseudo
      .map(([cls, code, note]) => {
        let c = esc(code);
        if (cls === "kw") c = c.replace(/^(\s*)(.+)$/, (m, sp, rest) => sp + rest.replace(/^(START|END LOOP|END IF|END|LOOP FOREVER|ELSE IF|ELSE|IF)/, '<span class="kw">$1</span>').replace(/\b(THEN)\b/, '<span class="kw">$1</span>'));
        else c = c.replace(/^(\s*)(INPUT|OUTPUT|WAIT)\b/, '$1<span class="kw">$2</span>');
        return withNotes && note
          ? `<span class="u2x-pl">${c}<span class="u2x-note">// ${esc(note)}</span></span>`
          : `<span class="u2x-pl">${c}</span>`;
      })
      .join("");
    return `<pre class="code-block u2x-code"><code>${lines}</code></pre>`;
  }

  /* ---------- flowchart layout (SVG) ---------- */
  const FS = 13, LH = 17, GAP = 26, DW = 150, DH = 62;
  function textW(t) {
    // ตัดสระบน/ล่างและวรรณยุกต์ไทยออกก่อนนับความกว้าง
    const lines = String(t).split("\n");
    return Math.max(...lines.map((l) => l.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, "").length)) * FS * 0.58;
  }
  function measure(n) {
    if (Array.isArray(n)) {
      if (!n.length) return { w: 0, wl: 0, wr: 0, h: 0 };
      let wl = 0, wr = 0, h = 0;
      n.forEach((c, i) => { const m = (c._m = measure(c)); wl = Math.max(wl, m.wl); wr = Math.max(wr, m.wr); h += m.h + (i ? GAP : 0); });
      return { wl, wr, h };
    }
    if (n.k === "loop") { const m = (n._b = measure(n.body)); return { wl: m.wl + 34, wr: m.wr, h: m.h + 30 }; }
    if (n.k === "dec") {
      const L = (n._L = measure(n.yes)), R = (n._R = measure(n.no));
      const dxL = Math.max(L.wr + 18, DW / 2 + 22), dxR = Math.max(R.wl + 18, DW / 2 + 22);
      n._dx = [dxL, dxR];
      const bh = Math.max(L.h, R.h);
      return { wl: dxL + Math.max(L.wl, 30), wr: dxR + Math.max(R.wl ? R.wr : 30, 30), h: DH + 22 + bh + 26 };
    }
    const lines = String(n.t).split("\n").length;
    const w = Math.max(n.k === "term" ? 90 : 110, textW(n.t) + (n.k === "io" ? 44 : 28));
    n._w = w; n._h = lines * LH + 16;
    return { wl: w / 2, wr: w / 2, h: n._h };
  }
  function draw(n, x, y, out) {
    if (Array.isArray(n)) {
      let cy = y;
      n.forEach((c, i) => {
        if (i) { out.push(arrow(x, cy, x, cy + GAP)); cy += GAP; }
        draw(c, x, cy, out); cy += c._m.h;
      });
      return;
    }
    if (n.k === "loop") {
      draw(n.body, x, y, out);
      const by = y + n._b.h, lx = x - n._b.wl - 22;
      out.push(`<path d="M${x},${by} V${by + 16} H${lx} V${y - 12} H${x - 4}" class="u2f-line" marker-end="url(#u2f-arr)"/>`);
      out.push(`<text x="${lx + 6}" y="${by + 12}" class="u2f-lbl">วนกลับไปอ่านค่าใหม่</text>`);
      return;
    }
    if (n.k === "dec") {
      const [dxL, dxR] = n._dx, cy = y + DH / 2;
      out.push(`<polygon points="${x},${y} ${x + DW / 2},${cy} ${x},${y + DH} ${x - DW / 2},${cy}" class="u2f-dec"/>`);
      out.push(text(n.t, x, cy));
      const by = y + DH + 22, bh = Math.max(n._L.h, n._R.h), my = by + bh + 14;
      const xl = x - dxL, xr = x + dxR;
      out.push(`<path d="M${x - DW / 2},${cy} H${xl} V${by - 2}" class="u2f-line" ${n.yes.length ? 'marker-end="url(#u2f-arr)"' : ""}/>`);
      out.push(`<text x="${x - DW / 2 - 6}" y="${cy - 6}" text-anchor="end" class="u2f-yes">ใช่</text>`);
      out.push(`<path d="M${x + DW / 2},${cy} H${xr} V${by - 2}" class="u2f-line" ${n.no.length ? 'marker-end="url(#u2f-arr)"' : ""}/>`);
      out.push(`<text x="${x + DW / 2 + 6}" y="${cy - 6}" class="u2f-no">ไม่ใช่</text>`);
      if (n.yes.length) draw(n.yes, xl, by, out);
      if (n.no.length) draw(n.no, xr, by, out);
      const ly = n.yes.length ? by + n._L.h : by - 2, ry = n.no.length ? by + n._R.h : by - 2;
      out.push(`<path d="M${xl},${ly} V${my} H${xr} M${xr},${ry} V${my}" class="u2f-line"/>`);
      out.push(`<circle cx="${x}" cy="${my}" r="3" class="u2f-dot"/>`);
      out.push(`<line x1="${x}" y1="${my}" x2="${x}" y2="${y + n._m.h}" class="u2f-line"/>`);
      return;
    }
    const w = n._w, h = n._h, l = x - w / 2;
    if (n.k === "term") out.push(`<rect x="${l}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" class="u2f-term"/>`);
    else if (n.k === "io") out.push(`<polygon points="${l + 12},${y} ${l + w},${y} ${l + w - 12},${y + h} ${l},${y + h}" class="u2f-io"/>`);
    else out.push(`<rect x="${l}" y="${y}" width="${w}" height="${h}" class="u2f-proc"/>`);
    out.push(text(n.t, x, y + h / 2));
  }
  function text(t, x, cy) {
    const lines = String(t).split("\n");
    const y0 = cy - ((lines.length - 1) * LH) / 2 + 4.5;
    return `<text text-anchor="middle" class="u2f-txt">${lines.map((l, i) => `<tspan x="${x}" y="${y0 + i * LH}">${esc(l)}</tspan>`).join("")}</text>`;
  }
  const arrow = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2 - 2}" class="u2f-line" marker-end="url(#u2f-arr)"/>`;

  function flowSvg(ex) {
    const m = measure(ex.flow);
    // ให้ loop เส้นย้อนมีพื้นที่ด้านบน
    const pad = 14, top = 6;
    const W = Math.ceil(m.wl + m.wr + pad * 2), H = Math.ceil(m.h + 30 + top);
    const out = [];
    draw(ex.flow, m.wl + pad, top, out);
    return `<svg class="u2f" viewBox="0 0 ${W} ${H}" width="${W}" style="max-width:100%;height:auto" role="img" aria-label="ผังงาน ${esc(ex.title)}">
      <defs><marker id="u2f-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" fill="currentColor"/></marker></defs>
      ${out.join("")}</svg>`;
  }

  /* ---------- views ---------- */
  function panel(ex, mode) {
    const head = `<div class="u2x-head"><span class="u2x-icon">${ex.icon}</span><div><div class="u2x-level">${esc(ex.level)}</div><h3>${esc(ex.title)}</h3></div></div>`;
    if (mode === "ipo") {
      return `${head}
        <p class="u2x-story"><strong>สถานการณ์ปัญหา:</strong> ${esc(ex.story)}</p>
        <h4>① วิเคราะห์ Input – Process – Output</h4>${ipoHtml(ex)}
        <h4>② เงื่อนไขของระบบ</h4><ul class="u2x-rules">${ex.rules.map(ruleHtml).join("")}</ul>
        <h4>③ ตารางทดสอบ (คาดการณ์ผลก่อนสร้างจริง)</h4>
        <div class="table-wrap"><table class="u2x-test"><thead><tr><th>ค่าที่ใช้ทดสอบ</th><th>ผลที่ควรได้</th></tr></thead>
        <tbody>${ex.tests.map((t) => `<tr><td><code>${esc(t[0])}</code></td><td>${esc(t[1])}</td></tr>`).join("")}</tbody></table></div>
        <div class="callout u2x-think"><strong>🤔 ชวนคิด:</strong> ${esc(ex.think)}</div>
        <p class="u2x-next">ตัวอย่างนี้จะนำไปเขียนต่อเป็น <a href="unit2-2-pseudocode.html#u2-examples">รหัสลำลอง (2.2)</a> และ <a href="unit2-3-flowchart.html#u2-examples">ผังงาน (2.3)</a></p>`;
    }
    const recap = `<details class="u2x-recap"><summary>ทบทวน IPO และเงื่อนไขจากบทที่ 2.1</summary>${ipoHtml(ex, true)}<ul class="u2x-rules">${ex.rules.map(ruleHtml).join("")}</ul></details>`;
    if (mode === "pseudo") {
      return `${head}${recap}
        <h4>รหัสลำลอง</h4>${pseudoHtml(ex, true)}
        <div class="callout u2x-think"><strong>🤔 ชวนคิด:</strong> ${esc(ex.think)}</div>
        <p class="u2x-next">ดูตัวอย่างเดียวกันในรูป <a href="unit2-3-flowchart.html#u2-examples">ผังงาน (2.3)</a></p>`;
    }
    return `${head}${recap}
      <div class="u2x-flow-grid">
        <div><h4>ผังงาน</h4><div class="diagram-box u2x-flow">${flowSvg(ex)}</div></div>
        <div><h4>เทียบกับรหัสลำลอง (2.2)</h4>${pseudoHtml(ex, false)}
          <ul class="u2x-map">
            <li><span class="u2x-sym u2x-sym-io"></span><code>INPUT</code> / <code>OUTPUT</code> = รับเข้า/แสดงผล</li>
            <li><span class="u2x-sym u2x-sym-dec"></span><code>IF … THEN</code> = การตัดสินใจ</li>
            <li><span class="u2x-sym u2x-sym-proc"></span>สั่งอุปกรณ์ / รอ = การประมวลผล</li>
            <li>↺ <code>LOOP FOREVER</code> = เส้นวนกลับไปอ่านค่าใหม่</li>
          </ul></div>
      </div>`;
  }

  function render(el) {
    const mode = el.getAttribute("data-u2-examples") || "ipo";
    const titles = {
      ipo: ["ตัวอย่างการวิเคราะห์ระบบ 3 ตัวอย่าง", "ฝึกแยก Input · Process · Output และเขียนเงื่อนไขให้ชัดเจน เรียงจากง่ายไปยาก"],
      pseudo: ["เขียนรหัสลำลองจาก 3 ตัวอย่างเดิม", "ตัวอย่างเดียวกับบทที่ 2.1 นำ IPO และเงื่อนไขมาเรียงเป็นขั้นตอน (อ่านคำอธิบายหลัง // ได้)"],
      flow: ["วาดผังงานจาก 3 ตัวอย่างเดิม", "ตัวอย่างเดียวกับบทที่ 2.1–2.2 เทียบผังงานกับรหัสลำลองทีละส่วน"],
    }[mode];
    const tabs = EXAMPLES.map((ex, i) => `<button type="button" class="u2x-tab${i ? "" : " active"}" role="tab" aria-selected="${i ? "false" : "true"}" data-i="${i}"><span>${ex.icon}</span> ${esc(ex.title)}</button>`).join("");
    el.innerHTML = `<div class="u2x" id="u2-examples">
      <h2><span aria-hidden="true">🧩</span> <span>${titles[0]}</span></h2>
      <p class="u2x-sub">${titles[1]}</p>
      <div class="u2x-tabs" role="tablist">${tabs}</div>
      <div class="u2x-panel" role="tabpanel">${panel(EXAMPLES[0], mode)}</div></div>`;
    const pnl = el.querySelector(".u2x-panel");
    el.querySelectorAll(".u2x-tab").forEach((b) =>
      b.addEventListener("click", () => {
        el.querySelectorAll(".u2x-tab").forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); });
        pnl.innerHTML = panel(EXAMPLES[+b.dataset.i], mode);
      })
    );
  }

  function init() { document.querySelectorAll("[data-u2-examples]").forEach(render); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.U2Examples = { EXAMPLES };
})();
