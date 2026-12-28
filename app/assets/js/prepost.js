/* แบบทดสอบก่อนเรียน + เปรียบเทียบก่อน–หลังเรียน
 * - หน้าแบบทดสอบก่อนเรียน: <div id="pretest" data-unit="unit1"></div>
 * - หน้าแบบทดสอบหลังเรียน: <div data-prepost-compare="unit1"></div> (การ์ดเทียบคะแนน)
 * ก่อนเรียนทำได้ครั้งเดียว ไม่เฉลยรายข้อ (เพื่อไม่ให้กระทบผลหลังเรียน) ผลเก็บ localStorage ct_m4_prepost_v1
 * และส่งลงชีตแท็บ PrePost_Tests (Code.gs action prePostLog) ทั้งก่อนเรียนและหลังเรียนทุกครั้ง
 * ข้อสอบก่อนเรียนเป็น "ฉบับคู่ขนาน" กับแบบทดสอบหลังเรียน: จุดประสงค์และระดับ Bloom ตรงกันทีละข้อ
 */
(function () {
  "use strict";

  const L = ["ก", "ข", "ค", "ง"];
  const PRETESTS = {
    unit1: {
      title: "แบบทดสอบก่อนเรียน หน่วยที่ 1 แนวคิดเชิงคำนวณ",
      items: [
        { bloom: "เข้าใจ", obj: "จำแนกการแบ่งปัญหาใหญ่เป็นปัญหาย่อยจากสถานการณ์", pair: 1,
          q: "การทำรายงานกลุ่มเรื่องหนึ่ง แบ่งงานเป็น หาข้อมูล เขียนเนื้อหา ทำสไลด์ และซ้อมนำเสนอ สอดคล้องกับองค์ประกอบใดของแนวคิดเชิงคำนวณมากที่สุด",
          o: ["การแบ่งปัญหาใหญ่เป็นปัญหาย่อย (Decomposition)", "การพิจารณารูปแบบ (Pattern Recognition)", "การคิดเชิงนามธรรม (Abstraction)", "การออกแบบอัลกอริทึม (Algorithm Design)"], a: 0 },
        { bloom: "นำไปใช้", obj: "ระบุการคิดเชิงนามธรรมจากตัวอย่างในชีวิตจริง", pair: 2,
          q: "แผนผังทางหนีไฟของอาคารเรียน แสดงเฉพาะห้อง ทางเดิน บันได และทางออก โดยไม่แสดงโต๊ะ เก้าอี้ หรือของตกแต่ง เป็นการใช้แนวคิดใด",
          o: ["การแบ่งปัญหาใหญ่เป็นปัญหาย่อย (Decomposition)", "การออกแบบอัลกอริทึม (Algorithm Design)", "การคิดเชิงนามธรรม (Abstraction)", "การพิจารณารูปแบบ (Pattern Recognition)"], a: 2 },
        { bloom: "นำไปใช้", obj: "ระบุการพิจารณารูปแบบจากพฤติกรรมที่เกิดซ้ำ", pair: 3,
          q: "ร้านสหกรณ์ของโรงเรียนสังเกตว่า วันที่มีเรียนพลศึกษาช่วงบ่าย น้ำดื่มจะขายหมดเร็วทุกครั้ง จึงเตรียมน้ำดื่มเพิ่มไว้ก่อนในวันนั้น การสังเกตนี้คือองค์ประกอบใด",
          o: ["การคิดเชิงนามธรรม (Abstraction)", "การแบ่งปัญหาใหญ่เป็นปัญหาย่อย (Decomposition)", "การออกแบบอัลกอริทึม (Algorithm Design)", "การพิจารณารูปแบบ (Pattern Recognition)"], a: 3 },
        { bloom: "จำ", obj: "บอกลักษณะของอัลกอริทึมที่ดี", pair: 4,
          q: "ข้อใดเป็นลักษณะสำคัญของอัลกอริทึมที่ดี",
          o: ["ยิ่งมีขั้นตอนมากยิ่งดี", "แต่ละขั้นตอนชัดเจน ทำตามได้ทีละขั้น และสิ้นสุดพร้อมผลลัพธ์ที่ถูกต้อง", "ต้องทำงานบนคอมพิวเตอร์เท่านั้น", "แต่ละคนอ่านแล้วตีความได้หลายแบบ"], a: 1 },
        { bloom: "เข้าใจ", obj: "อธิบายความหมายของแนวคิดเชิงคำนวณผ่านตัวอย่าง", pair: 5,
          q: "ข้อใดเป็นตัวอย่างการใช้แนวคิดเชิงคำนวณในชีวิตประจำวันได้ชัดเจนที่สุด",
          o: ["วางแผนจัดกระเป๋าไปค่าย โดยแยกรายการของ เลือกเฉพาะของจำเป็น และเรียงลำดับการจัด", "ท่องสูตรคูณแม่ 2–12 ให้ได้เร็วที่สุด", "ใช้เครื่องคิดเลขคำนวณเงินทอน", "เล่นเกมบนคอมพิวเตอร์ให้ได้นานขึ้น"], a: 0 },
        { bloom: "วิเคราะห์", obj: "จำแนก Input / Process / Output ของระบบ", pair: 6,
          q: "ระบบเปิดพัดลมอัตโนมัติใช้เซนเซอร์วัดอุณหภูมิห้อง ถ้าอุณหภูมิมากกว่า 30 °C ให้พัดลมทำงาน ข้อใดคือ Output ของระบบนี้",
          o: ["อุณหภูมิที่วัดได้จากเซนเซอร์", "การเปรียบเทียบอุณหภูมิกับ 30 °C", "พัดลมทำงาน", "ตัวเซนเซอร์วัดอุณหภูมิ"], a: 2 },
        { bloom: "วิเคราะห์", obj: "วิเคราะห์รูปแบบจากข้อมูลและสรุปอย่างสมเหตุสมผล", pair: 7,
          q: "จำนวนนักเรียนที่ยืมหนังสือห้องสมุด วันจันทร์–ศุกร์ เป็น 12, 15, 14, 13 และ 41 คน และเป็นแบบนี้เกือบทุกสัปดาห์ ข้อสรุปใดสมเหตุสมผลที่สุด",
          o: ["จำนวนผู้ยืมลดลงทุกวัน", "วันศุกร์มีผู้ยืมมากกว่าวันอื่นมาก ควรเพิ่มเจ้าหน้าที่ให้บริการในวันศุกร์", "จำนวนผู้ยืมไม่มีรูปแบบใดเลย", "ควรปิดห้องสมุดวันจันทร์เพราะมีผู้ยืมน้อยที่สุด"], a: 1 },
        { bloom: "วิเคราะห์", obj: "แยกข้อมูลจำเป็นกับข้อมูลที่ตัดออกได้ (นามธรรม)", pair: 8,
          q: "ระบบนับจำนวนคนเข้า–ออกห้องสมุดด้วยเซนเซอร์ ข้อมูลใด \"ควรตัดออก\" ตามหลักการคิดเชิงนามธรรม",
          o: ["จำนวนครั้งที่เซนเซอร์ตรวจพบคนผ่าน", "เวลาที่ตรวจพบ", "ทิศทางการเดิน (เข้าหรือออก)", "สีเสื้อของคนที่เดินผ่าน"], a: 3 },
        { bloom: "นำไปใช้", obj: "เรียงลำดับขั้นตอนการทำงานของระบบอัตโนมัติ", pair: 9,
          q: "ข้อใดเรียงขั้นตอนการทำงานของ \"ระบบเตือนเมื่อถังเก็บน้ำใกล้เต็ม\" ได้ถูกต้อง",
          o: ["ส่งเสียงเตือน → วัดระดับน้ำ → จบการทำงาน", "เทียบกับระดับที่กำหนด → วัดระดับน้ำ → ส่งเสียงเตือน", "ปิดเสียง → เปิดเสียง → ปิดเสียง", "วัดระดับน้ำ → เทียบกับระดับที่กำหนด → ถ้าเกินให้ส่งเสียงเตือน → วนกลับไปวัดใหม่"], a: 3 },
        { bloom: "ประเมินค่า", obj: "ตัดสินเลือกแนวทางที่ใช้ 4 องค์ประกอบได้ครบถ้วน", pair: 10,
          q: "นักเรียนต้องการแก้ปัญหา \"ส่งการบ้านไม่ทันกำหนด\" ข้อใดใช้ 4 องค์ประกอบของแนวคิดเชิงคำนวณได้ครบและเหมาะสมที่สุด",
          o: ["ขอให้ครูเลื่อนกำหนดส่งทุกครั้ง", "ทำการบ้านทั้งหมดในคืนก่อนวันส่ง", "แยกงานตามวิชาและขั้นตอน → สังเกตว่ามักส่งช้าในงานที่กำหนดส่งวันจันทร์ → ใช้เฉพาะชื่องาน กำหนดส่ง และเวลาที่ต้องใช้ → ทำตาราง เริ่มงานที่ใกล้กำหนดก่อน ถ้าเหลือ 2 วันให้เตือน", "ดาวน์โหลดแอปจดบันทึกหลาย ๆ แอป"], a: 2 },
      ],
    },
    unit2: {
      title: "แบบทดสอบก่อนเรียน หน่วยที่ 2 อัลกอริทึม",
      next: "เรียนบทที่ 2.1–2.4", postHref: "unit2-5-unit-test.html", postLabel: "แบบทดสอบหลังเรียน (2.5)",
      items: [
        { bloom: "จำ", obj: "บอกลำดับขั้นตอนของกระบวนการแก้ปัญหา 4 ขั้นตอน", pair: 1,
          q: "ในกระบวนการแก้ปัญหา 4 ขั้นตอน ขั้นตอนที่ต่อจาก \"การวิเคราะห์และกำหนดรายละเอียดของปัญหา\" คือข้อใด",
          o: ["การตรวจสอบและประเมินผล", "การวางแผนการแก้ปัญหา", "การดำเนินการแก้ปัญหา", "การปรับปรุงและพัฒนา"], a: 1 },
        { bloom: "เข้าใจ", obj: "จำแนกข้อมูลเข้า การประมวลผล และข้อมูลออกตามโมเดล IPO", pair: 2,
          q: "แอปคำนวณค่าน้ำประปา รับเลขมิเตอร์เดือนก่อนและเดือนนี้ แล้วแสดงยอดเงินที่ต้องจ่าย \"ยอดเงินที่ต้องจ่าย\" จัดอยู่ในส่วนใดของโมเดล IPO",
          o: ["Output (ข้อมูลออก)", "Input (ข้อมูลเข้า)", "Process (การประมวลผล)", "Storage (หน่วยเก็บข้อมูล)"], a: 0 },
        { bloom: "จำ", obj: "บอกความหมายของสัญลักษณ์ผังงาน", pair: 3,
          q: "สัญลักษณ์ผังงานรูปสี่เหลี่ยมด้านขนาน ใช้แทนการทำงานใด",
          o: ["จุดเริ่มต้นและจุดสิ้นสุด", "การตัดสินใจหรือตรวจสอบเงื่อนไข", "การรับข้อมูลเข้าและแสดงผล", "การคำนวณหรือกำหนดค่า"], a: 2 },
        { bloom: "นำไปใช้", obj: "หาผลลัพธ์ของเงื่อนไข if–else จากค่าที่เซนเซอร์อ่านได้", pair: 4,
          q: "ระบบแจ้งเตือนอุณหภูมิใช้เงื่อนไข if (temp > 30) ให้ LED แดงติด ถ้าไม่ใช่ให้ LED เขียวติด หากเซนเซอร์อ่านค่าได้ 28 °C ผลลัพธ์คือข้อใด",
          o: ["LED แดงติด เพราะ 28 ใกล้เคียง 30", "LED ทั้งสองดวงติดพร้อมกัน", "ไม่มี LED ดวงใดติด", "LED เขียวติด เพราะเงื่อนไข 28 > 30 เป็นเท็จ"], a: 3 },
        { bloom: "เข้าใจ", obj: "อธิบายขั้นตอนของกระบวนการออกแบบเชิงวิศวกรรมจากสถานการณ์", pair: 5,
          q: "นักเรียนร่างภาพวงจร เลือกอุปกรณ์ และเขียนผังงานของระบบก่อนลงมือต่อวงจร เป็นขั้นใดของกระบวนการออกแบบเชิงวิศวกรรม",
          o: ["ระบุปัญหา", "ออกแบบวิธีการแก้ปัญหา", "ทดสอบ ประเมินผล และปรับปรุงแก้ไข", "นำเสนอวิธีการแก้ปัญหาและผลการแก้ปัญหา"], a: 1 },
        { bloom: "นำไปใช้", obj: "ไล่รหัสลำลองที่มีเงื่อนไขกรณีค่าขอบ (เท่ากับค่าเกณฑ์)", pair: 6,
          q: "READ score\nIF score >= 50 THEN\n   DISPLAY \"ผ่าน\"\nELSE\n   DISPLAY \"ไม่ผ่าน\"\nENDIF\nถ้าป้อนค่า score = 50 ผลลัพธ์คือข้อใด",
          o: ["แสดง \"ไม่ผ่าน\" เพราะ 50 ไม่มากกว่า 50", "แสดงทั้ง \"ผ่าน\" และ \"ไม่ผ่าน\"", "แสดง \"ผ่าน\" เพราะ 50 >= 50 เป็นจริง", "ไม่แสดงผลใด ๆ"], a: 2 },
        { bloom: "วิเคราะห์", obj: "วิเคราะห์หาข้อผิดพลาดของเงื่อนไขจากผลการทดสอบ และเลือกวิธีแก้", pair: 7,
          q: "ระบบไฟส่องสว่างอัตโนมัติต้องการให้ LED ติดเมื่อมืด (ค่าแสงจาก LDR ยิ่งมากยิ่งสว่าง) นักเรียนเขียน if (light > 500) { LED ติด } ผลทดสอบคือ LED ติดตอนกลางวันแต่ดับตอนมืด ควรแก้อย่างไร",
          o: ["เปลี่ยนเงื่อนไขเป็น light < 500", "เพิ่ม delay ให้นานขึ้น", "เปลี่ยน LED เป็น buzzer", "เพิ่มค่าเกณฑ์เป็น light > 900"], a: 0 },
        { bloom: "วิเคราะห์", obj: "วิเคราะห์ลำดับการตรวจเงื่อนไขหลายทาง (IF…ELSE IF)", pair: 8,
          q: "โปรแกรมตัดเกรดเขียนว่า\nIF score >= 50 THEN grade = \"D\"\nELSE IF score >= 80 THEN grade = \"A\"\nเมื่อป้อน 90 คะแนน ได้เกรด D เพราะเหตุใด",
          o: ["คะแนน 90 เกินคะแนนเต็ม", "ต้องใช้ OR แทน ELSE IF เท่านั้น", "ตัวแปร grade เก็บได้ค่าเดียว", "90 ทำให้เงื่อนไขแรก (>= 50) เป็นจริงก่อน จึงไม่ตรวจเงื่อนไขถัดไป ต้องตรวจ >= 80 ก่อน"], a: 3 },
        { bloom: "ประเมินค่า", obj: "ประเมินและเลือกชุดข้อมูลทดสอบที่ครอบคลุมค่าขอบของเงื่อนไข", pair: 9,
          q: "ระบบไฟส่องสว่างให้ LED ติดเมื่อค่าแสงน้อยกว่า 500 ชุดค่าทดสอบใดเหมาะสมที่สุดในการตรวจว่าเงื่อนไขทำงานถูกต้อง",
          o: ["100, 200, 300", "499, 500, 501", "900, 950, 1000", "500, 500, 500"], a: 1 },
        { bloom: "สร้างสรรค์", obj: "ออกแบบระบบสมองกลฝังตัว (IPO และเงื่อนไข) ให้ตรงกับปัญหา", pair: 10,
          q: "ต้องการออกแบบพัดลมในห้องเรียนที่เปิดเองเมื่ออากาศร้อนและปิดเองเมื่อเย็นลง การออกแบบ IPO และเงื่อนไขในข้อใดเหมาะสมที่สุด",
          o: ["Input: LDR วัดแสง · Process: ถ้าสว่างให้เปิดพัดลม · Output: พัดลม", "Input: ปุ่มกด · Process: กดแล้วไฟติด · Output: LED", "Input: เซนเซอร์อุณหภูมิ DHT22 · Process: ถ้าอุณหภูมิมากกว่าเกณฑ์ให้เปิดพัดลม ไม่เช่นนั้นปิด · Output: พัดลมผ่านรีเลย์", "Input: เซนเซอร์อัลตราโซนิก · Process: ถ้ามีคนใกล้ให้เสียงดัง · Output: buzzer"], a: 2 }
      ]
    }
  };
  // ระดับ Bloom ของแบบทดสอบหลังเรียน (UNIT_QUIZZES) ข้อ 1–10 เพื่อแสดงความคู่ขนานในตารางวิเคราะห์
  const POST_BLOOM = {
    unit1: ["เข้าใจ", "นำไปใช้", "นำไปใช้", "จำ", "เข้าใจ", "วิเคราะห์", "วิเคราะห์", "วิเคราะห์", "นำไปใช้", "ประเมินค่า"],
    unit2: ["จำ", "เข้าใจ", "จำ", "นำไปใช้", "เข้าใจ", "นำไปใช้", "วิเคราะห์", "วิเคราะห์", "ประเมินค่า", "สร้างสรรค์"]
  };

  const KEY = "ct_m4_prepost_v1";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const student = () => { try { return window.StudentStore && window.StudentStore.getActiveStudent(); } catch (_) { return null; } };
  const isGuest = (st) => !st || !window.StudentStore || st.id === window.StudentStore.GUEST_ID;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) { return {}; } };
  const mine = (unit) => { const st = student(); return ((load()[(st && st.id) || "guest"] || {})[unit]) || {}; };
  function saveRec(unit, kind, rec) {
    try {
      const all = load(); const st = student(); const u = (st && st.id) || "guest";
      all[u] = all[u] || {}; all[u][unit] = all[u][unit] || {};
      const cur = all[u][unit];
      if (kind === "pre") { if (!cur.pre) cur.pre = rec; }
      else { const p = cur.post || { n: 0, best: 0 }; cur.post = { first: p.first != null ? p.first : rec.s, best: Math.max(p.best || 0, rec.s), last: rec.s, t: rec.t, n: (p.n || 0) + 1, at: rec.at, firstAt: p.firstAt || rec.at }; }
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch (_) {}
  }
  let server = {};
  async function syncServer(unit, cb) {
    try {
      const st = student();
      if (isGuest(st) || !st.email || !window.SheetsSync || !window.SheetsSync.apiGet) return;
      const r = await window.SheetsSync.apiGet("prePostStatus", { email: st.email });
      if (r && r.ok && r.units) { server = r.units; cb && cb(); }
    } catch (_) {}
  }
  function preOf(unit) {
    const loc = mine(unit).pre, srv = server[unit] && server[unit].pre;
    return loc || (srv ? { s: srv.s, t: srv.t, at: srv.at } : null);
  }
  function postOf(unit) {
    const loc = mine(unit).post, srv = server[unit] && server[unit].post;
    if (!loc && !srv) return null;
    if (!srv) return loc;
    if (!loc) return { first: srv.s, best: srv.best, last: srv.last, t: srv.t, n: srv.n, at: srv.at };
    return { first: srv.s, best: Math.max(srv.best, loc.best), last: loc.last, t: loc.t || srv.t, n: Math.max(srv.n, loc.n), at: loc.at };
  }
  const fmt = (iso) => { try { return new Date(iso).toLocaleString("th-TH", { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" }); } catch (_) { return ""; } };
  // ครู/admin ที่ลงชื่อเข้าใช้ (ทุกโหมด) เห็นตารางวิเคราะห์ข้อสอบ และทดลองทำได้โดยไม่บันทึก
  const teacherMode = () => { try { const t = window.SheetsSync && window.SheetsSync.getTeacherSession && window.SheetsSync.getTeacherSession(); return !!(t && (t.role === "teacher" || t.role === "admin")); } catch (_) { return false; } };

  function blueprint(unit) {
    const T = PRETESTS[unit];
    const cnt = {};
    T.items.forEach((it) => { cnt[it.bloom] = (cnt[it.bloom] || 0) + 1; });
    const order = ["จำ", "เข้าใจ", "นำไปใช้", "วิเคราะห์", "ประเมินค่า", "สร้างสรรค์"];
    return `<details class="pp-blue"><summary>สำหรับครู: ตารางวิเคราะห์ข้อสอบตามระดับ Bloom (ฉบับคู่ขนานกับแบบทดสอบหลังเรียน)</summary>
      <div class="table-wrap"><table><thead><tr><th>ข้อ</th><th>จุดประสงค์ / พฤติกรรมที่วัด</th><th>ระดับ Bloom</th><th>คู่กับข้อหลังเรียน</th><th>เฉลย</th></tr></thead><tbody>
      ${T.items.map((it, i) => `<tr><td>${i + 1}</td><td>${esc(it.obj)}</td><td><span class="pp-bl pp-bl-${order.indexOf(it.bloom)}">${esc(it.bloom)}</span></td><td>ข้อ ${it.pair} (${esc((POST_BLOOM[unit] || [])[it.pair - 1] || "-")})</td><td>${L[it.a]}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="pp-note">สัดส่วน: ${order.filter((b) => cnt[b]).map((b) => `${b} ${cnt[b]} ข้อ`).join(" · ")} · ความรู้ความจำ–ความเข้าใจ ${Math.round(((cnt["จำ"] || 0) + (cnt["เข้าใจ"] || 0)) / T.items.length * 100)}% · การนำไปใช้ขึ้นไป ${100 - Math.round(((cnt["จำ"] || 0) + (cnt["เข้าใจ"] || 0)) / T.items.length * 100)}% · ตัวเลือกถูกกระจาย ก ${T.items.filter((x) => x.a === 0).length} / ข ${T.items.filter((x) => x.a === 1).length} / ค ${T.items.filter((x) => x.a === 2).length} / ง ${T.items.filter((x) => x.a === 3).length}</p>
      <p class="pp-note">นักเรียนทำได้ครั้งเดียวและไม่เห็นเฉลยรายข้อ ผลรายข้อ (1/0) บันทึกในแท็บ PrePost_Tests ใช้หาค่าความยาก (p) อำนาจจำแนก (r) และเปรียบเทียบคะแนนก่อน–หลังเรียน (t-test dependent) ได้</p></details>`;
  }

  /* ---------- หน้าแบบทดสอบก่อนเรียน ---------- */
  function renderPretest(el) {
    const unit = el.getAttribute("data-unit") || "unit1";
    const T = PRETESTS[unit];
    if (!T) return;
    const chosen = {};
    const draw = () => {
      const st = student();
      const pre = preOf(unit);
      const bp = teacherMode() ? blueprint(unit) : "";
      if (pre) {
        const post = postOf(unit);
        el.innerHTML = `${bp}<div class="pp-done">
          <div class="pp-big">${pre.s}<span>/${pre.t}</span></div>
          <div><b>ทำแบบทดสอบก่อนเรียนแล้ว</b> เมื่อ ${esc(fmt(pre.at))}<br>
          คะแนนนี้ใช้เทียบกับแบบทดสอบหลังเรียน (ทำได้ครั้งเดียว จึงไม่แสดงเฉลย เพื่อให้เห็นพัฒนาการจริงหลังเรียน)</div></div>
          ${post ? compareHtml(unit, pre, post) : `<p class="pp-next">${esc(T.next || "เรียนบทที่ 1.1–1.7")} แล้วไปทำ <a href="${T.postHref || "unit1-8-unit-test.html"}">${esc(T.postLabel || "แบบทดสอบหลังเรียน (1.8)")}</a> เพื่อดูพัฒนาการของตนเอง</p>`}`;
        return;
      }
      if (isGuest(st) && !teacherMode()) {
        el.innerHTML = `${bp}<div class="callout">กรุณาเข้าสู่ระบบด้วยบัญชีนักเรียนก่อนทำแบบทดสอบก่อนเรียน เพื่อให้ระบบบันทึกคะแนนไว้เทียบกับหลังเรียน</div>`;
        return;
      }
      el.innerHTML = `${bp}<div class="quiz-list pp-list">${T.items.map((it, i) => `
        <div class="quiz-question"><div class="quiz-q-title">${i + 1}. ${esc(it.q)}</div>
        <div class="quiz-options">${it.o.map((o, k) => `<label class="quiz-option"><input type="radio" name="pp${i}" value="${k}"${chosen[i] === k ? " checked" : ""}><span><b>${L[k]}.</b> ${esc(o)}</span></label>`).join("")}</div></div>`).join("")}</div>
        <div class="quiz-result-banner pp-msg" role="status" aria-live="polite"></div>
        <div class="quiz-actions"><button type="button" class="btn btn-primary pp-submit">ส่งคำตอบ (ส่งได้ครั้งเดียว)</button></div>`;
      el.querySelectorAll('input[type="radio"]').forEach((r) => r.addEventListener("change", () => { chosen[+r.name.slice(2)] = +r.value; }));
      el.querySelector(".pp-submit").addEventListener("click", () => {
        const msg = el.querySelector(".pp-msg");
        const left = T.items.filter((_, i) => chosen[i] === undefined).length;
        if (left) { msg.className = "quiz-result-banner show review pp-msg"; msg.textContent = `กรุณาตอบให้ครบทุกข้อก่อนส่ง (เหลืออีก ${left} ข้อ)`; return; }
        if (teacherMode() && isGuest(st)) { const s0 = T.items.filter((it, i) => chosen[i] === it.a).length; msg.className = "quiz-result-banner show pass pp-msg"; msg.textContent = `โหมดครู (ทดลองทำ ไม่บันทึก): ได้ ${s0}/${T.items.length} คะแนน`; return; }
        if (!confirm("ยืนยันส่งคำตอบ? แบบทดสอบก่อนเรียนส่งได้ครั้งเดียว")) return;
        const correct = T.items.map((it, i) => (chosen[i] === it.a ? 1 : 0));
        const s = correct.reduce((a, b) => a + b, 0);
        const at = new Date().toISOString();
        saveRec(unit, "pre", { s, t: T.items.length, at, correct });
        window.dispatchEvent(new CustomEvent("ct:prepostchange")); // เปิดบทเรียนแรกของหน่วย (learning-path.js)
        if (window.SheetsSync && window.SheetsSync.logPrePost) {
          window.SheetsSync.logPrePost({ unit, kind: "pre", score: s, total: T.items.length, correct, answers: T.items.map((_, i) => `${i + 1}:${L[chosen[i]]}`).join(",") });
        }
        draw();
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    };
    draw();
    syncServer(unit, draw);
  }

  /* ---------- การ์ดเปรียบเทียบก่อน–หลัง ---------- */
  function compareHtml(unit, pre, post) {
    const t = post.t || pre.t || 10;
    const row = (label, v, cls) => `<div class="pp-row"><span>${label}</span><div class="pp-track"><i class="${cls}" style="width:${Math.round((v / t) * 100)}%"></i></div><b>${v}/${t}</b></div>`;
    const gain = post.best - pre.s;
    return `<div class="pp-compare"><div class="pp-ctitle">📈 พัฒนาการของฉัน</div>
      ${row("ก่อนเรียน", pre.s, "pp-pre")}
      ${row("หลังเรียน (ครั้งแรก)", post.first, "pp-post1")}
      ${post.n > 1 ? row("หลังเรียน (สูงสุด)", post.best, "pp-post") : ""}
      <div class="pp-gain ${gain > 0 ? "up" : gain < 0 ? "down" : ""}">${gain > 0 ? `เพิ่มขึ้น ${gain} คะแนน 🎉` : gain < 0 ? `ลดลง ${-gain} คะแนน ลองทบทวนแล้วทำใหม่ได้` : "คะแนนเท่าเดิม"}</div></div>`;
  }
  function renderCompare(el) {
    const unit = el.getAttribute("data-prepost-compare");
    const draw = () => {
      const pre = preOf(unit), post = postOf(unit);
      if (!pre) { el.innerHTML = PRETESTS[unit] ? `<div class="pp-compare pp-mut">ยังไม่มีคะแนนก่อนเรียน · <a href="${unit}-0-pretest.html">ทำแบบทดสอบก่อนเรียน</a> ก่อน เพื่อดูพัฒนาการของตนเอง</div>` : ""; return; }
      el.innerHTML = post ? compareHtml(unit, pre, post) : `<div class="pp-compare pp-mut">คะแนนก่อนเรียน ${pre.s}/${pre.t} · ทำแบบทดสอบด้านล่างแล้วระบบจะเทียบให้</div>`;
    };
    draw();
    syncServer(unit, draw);
    window.addEventListener("ct:prepostchange", draw);
  }

  // บันทึกผลหลังเรียนรายข้อทุกครั้งที่ตรวจคำตอบในหน้าแบบทดสอบท้ายหน่วย
  window.addEventListener("ct:unitquizgraded", (e) => {
    const d = e.detail || {};
    if (!d.unitId) return;
    const at = new Date().toISOString();
    saveRec(d.unitId, "post", { s: d.score, t: d.total, at });
    if (window.SheetsSync && window.SheetsSync.logPrePost) {
      window.SheetsSync.logPrePost({ unit: d.unitId, kind: "post", score: d.score, total: d.total, correct: d.correct, answers: (d.answers || []).map((a, i) => `${i + 1}:${a == null ? "-" : L[a] || a}`).join(",") });
    }
    window.dispatchEvent(new CustomEvent("ct:prepostchange"));
  });

  function init() {
    document.querySelectorAll("#pretest[data-unit]").forEach(renderPretest);
    document.querySelectorAll("[data-prepost-compare]").forEach(renderCompare);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.PrePost = { PRETESTS };
})();
