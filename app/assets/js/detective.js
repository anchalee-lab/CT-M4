/* ==========================================================================
   เกมนักสืบแยกปัญหา (detective-game.html) หน่วยที่ 1 แนวคิดเชิงคำนวณ
   1) ลากการ์ดเบาะแสเข้า 4 ช่อง แยก / หา / ตัด / เรียง (คำเดียวกับแผนผังในบทเรียน 1.2)
   2) เรียงการ์ดในช่อง "เรียง" เป็นลำดับขั้นตอน แล้วปิดคดี
   เนื้อหาคดีทั้งหมดอยู่ใน CASES ที่เดียว: การ์ด 1 ใบ = [ข้อความ, เหตุผลที่แสดงตอนเฉลย]
   order ต้องเขียนตามลำดับที่ถูกต้อง
   ผลทุกรอบ (เฉพาะนักเรียนที่เข้าสู่ระบบ) ส่งไปแท็บ Game_Logs ผ่าน SheetsSync.logGame
   ========================================================================== */
(function () {
  "use strict";

  const ZONES = {
    split: { kw: "แยก", icon: "🧩", name: "แยกย่อยปัญหา", ask: "เป็นส่วนย่อยของปัญหาใช่ไหม",
      miss: "ช่องแยกใช้กับส่วนย่อยของปัญหาที่แบ่งไปแก้ทีละเรื่องได้ ลองดูว่าการ์ดนี้เป็นส่วนย่อยของปัญหาหรือเปล่า" },
    find: { kw: "หา", icon: "🔍", name: "หารูปแบบ", ask: "มีอะไรเกิดซ้ำใช่ไหม",
      miss: "ช่องหาใช้กับสิ่งที่เกิดซ้ำหรือมีแนวโน้มเดิม ลองดูว่าการ์ดนี้บอกว่าอะไรเกิดซ้ำหรือเปล่า" },
    cut: { kw: "ตัด", icon: "✂️", name: "คิดเชิงนามธรรม", ask: "ไม่รู้ก็ยังแก้ได้ใช่ไหม",
      miss: "ช่องตัดใช้กับเรื่องที่เอาออกแล้วยังแก้คดีได้เหมือนเดิม ลองคิดว่าถ้าไม่มีการ์ดนี้ เราจะขาดข้อมูลอะไรไป" },
    order: { kw: "เรียง", icon: "🪜", name: "ออกแบบอัลกอริทึม", ask: "เป็นสิ่งที่ต้องลงมือทำใช่ไหม",
      miss: "ช่องเรียงใช้กับสิ่งที่ต้องลงมือทำตามลำดับ ลองดูว่าการ์ดนี้สั่งให้ทำอะไรหรือเปล่า" }
  };
  const KEYS = Object.keys(ZONES);

  const CASES = [
    { id: "lost", title: "ของหายล้นโต๊ะ", level: "ง่าย", icon: "🎒",
      story: "โต๊ะรับของหายหน้าห้องกิจการนักเรียนมีของกองเต็มโต๊ะ เจ้าของหาไม่เจอ ครูเวรก็ตอบไม่ได้ว่าชิ้นไหนมาเมื่อไร",
      goal: "คืนของให้ถึงมือเจ้าของตัวจริง",
      split: [
        ["ทำอย่างไรให้คนที่เก็บของได้นำมาส่งที่เดียวกัน", "เป็นปัญหาย่อยเรื่องการรับของ แก้แยกจากเรื่องอื่นได้"],
        ["ทำอย่างไรให้เจ้าของรู้ว่าของอยู่ที่นี่", "เป็นปัญหาย่อยเรื่องการแจ้งข่าว"],
        ["จะรู้ได้อย่างไรว่าคนที่มารับเป็นเจ้าของจริง", "เป็นปัญหาย่อยเรื่องการตรวจสอบเจ้าของ"]],
      find: [
        ["ของที่หายมากที่สุดทุกสัปดาห์คือกระบอกน้ำ", "เกิดซ้ำทุกสัปดาห์ จึงเตรียมวิธีรับมือกับกระบอกน้ำไว้ก่อนได้"],
        ["หลังคาบพลศึกษา มีคนเก็บของได้แทบทุกครั้ง", "เกิดซ้ำที่เวลาเดิม จึงรู้ว่าควรเตือนให้ตรวจของตอนไหน"]],
      cut: [
        ["โต๊ะรับของหายเป็นสีเขียว", "สีโต๊ะไม่ช่วยให้คืนของถูกคน"],
        ["ห้องกิจการนักเรียนเพิ่งเปลี่ยนผ้าม่าน", "ผ้าม่านไม่เกี่ยวกับการตามหาเจ้าของ"],
        ["ครูเวรวันนี้ชอบดื่มกาแฟ", "ใครเป็นเวรหรือชอบอะไร ก็ใช้วิธีคืนของเดียวกัน"]],
      order: [
        ["รับของ แล้วจดวันที่และจุดที่พบ", "ต้องมีข้อมูลของก่อน จึงประกาศได้"],
        ["ประกาศชนิดของและวันที่พบ โดยยังไม่บอกลักษณะ", "เก็บลักษณะของไว้เป็นคำถามตรวจเจ้าของ"],
        ["เมื่อมีคนมาขอรับ ให้บอกลักษณะของก่อน", "ถามหลังประกาศ เพราะต้องรอให้มีคนมาขอรับ"],
        ["ถ้าลักษณะตรง ให้คืนของและลงชื่อรับ ถ้าไม่ตรง ให้เก็บไว้ต่อ", "ตัดสินใจจากคำตอบที่ได้ในขั้นก่อนหน้า"]] },

    { id: "library", title: "คิวห้องสมุดไม่ขยับ", level: "ง่าย", icon: "📚",
      story: "พักเที่ยง นักเรียนต่อคิวที่ห้องสมุดยาวจนหลายคนเดินออกไปก่อน ทั้งยืม คืน และถามหาหนังสือ ต้องทำที่โต๊ะเดียวกับบรรณารักษ์คนเดียว",
      goal: "ทำให้คิวสั้นลงโดยไม่เพิ่มบรรณารักษ์",
      split: [
        ["จะแยกคนที่มาคืนออกจากคนที่มายืมได้อย่างไร", "เป็นปัญหาย่อยเรื่องการแบ่งคิว"],
        ["จะลดเวลาที่ใช้ยืมต่อหนึ่งคนได้อย่างไร", "เป็นปัญหาย่อยเรื่องความเร็วในการยืม"],
        ["จะช่วยให้นักเรียนหาหนังสือเองได้อย่างไร", "เป็นปัญหาย่อยเรื่องการค้นหา ซึ่งช่วยลดคนที่มาถามที่โต๊ะ"]],
      find: [
        ["คิวยาวที่สุดช่วง 12:10–12:30 น. ทุกวัน", "เกิดซ้ำที่เวลาเดิม จึงเตรียมตัวก่อนเวลานั้นได้"],
        ["ตลอดทั้งสัปดาห์ คนในคิวส่วนใหญ่มาคืนหนังสืออย่างเดียว", "เห็นแนวโน้มเดิมทุกวัน จึงควรแก้เรื่องการคืนก่อน"]],
      cut: [
        ["หนังสือที่มีคนยืมมากที่สุดมีปกสีฟ้า", "สีปกไม่ทำให้คิวสั้นหรือยาว"],
        ["ห้องสมุดเปิดเพลงบรรเลงเบา ๆ", "เสียงเพลงไม่มีผลต่อเวลาที่ใช้ยืมคืน"],
        ["เก้าอี้อ่านหนังสือทำจากไม้", "วัสดุของเก้าอี้ไม่เกี่ยวกับคิวที่โต๊ะ"]],
      order: [
        ["ตั้งกล่องรับคืนไว้หน้าห้องก่อนพักเที่ยง", "ต้องเตรียมกล่องให้พร้อมก่อนนักเรียนมา"],
        ["เมื่อนักเรียนมาถึง ให้ถามว่ามาคืนหรือมายืม", "ต้องรู้คำตอบก่อน จึงบอกทางต่อได้"],
        ["ถ้ามาคืน ให้หย่อนหนังสือลงกล่อง ถ้ามายืม ให้ต่อคิวที่โต๊ะ", "ตัดสินใจจากคำตอบในขั้นก่อนหน้า"],
        ["หมดพักเที่ยงแล้ว นำหนังสือในกล่องมาบันทึกคืน", "ทำทีหลังได้ จึงไม่กินเวลาช่วงที่คิวยาว"]] },

    { id: "power", title: "ค่าไฟพุ่งไม่ทราบสาเหตุ", level: "ปานกลาง", icon: "💡",
      story: "ค่าไฟอาคาร 4 เดือนนี้สูงกว่าเดือนก่อนมาก ทั้งที่จำนวนห้องเรียนเท่าเดิม ผู้อำนวยการขอให้ช่วยหาวิธีลดการใช้ไฟ",
      goal: "ลดการใช้ไฟของอาคาร 4 และตรวจได้ว่าลดลงจริง",
      split: [
        ["ไฟที่ใช้กับเครื่องปรับอากาศ", "แบ่งการใช้ไฟตามชนิดอุปกรณ์ จะได้ดูทีละส่วน"],
        ["ไฟที่ใช้กับหลอดไฟและพัดลม", "แบ่งการใช้ไฟตามชนิดอุปกรณ์ จะได้ดูทีละส่วน"],
        ["ไฟที่ใช้กับคอมพิวเตอร์และจอภาพ", "แบ่งการใช้ไฟตามชนิดอุปกรณ์ จะได้ดูทีละส่วน"]],
      find: [
        ["ห้องที่ไม่มีเรียนคาบบ่ายยังเปิดแอร์ค้างเกือบทุกวัน", "เกิดซ้ำเกือบทุกวัน จึงเป็นจุดที่ควรแก้ก่อน"],
        ["มิเตอร์ขึ้นเร็วที่สุดช่วง 13:00–15:00 น. ของทุกวันเรียน", "เกิดซ้ำที่ช่วงเวลาเดิม จึงรู้ว่าควรตรวจตอนไหน"]],
      cut: [
        ["อาคาร 4 อยู่ใกล้สนามฟุตบอล", "ที่ตั้งใกล้สนามไม่ได้บอกว่าไฟถูกใช้ไปกับอะไร"],
        ["ใบแจ้งค่าไฟเดือนนี้มาถึงวันศุกร์", "วันที่ใบแจ้งมาถึงไม่เปลี่ยนจำนวนไฟที่ใช้"],
        ["ป้ายชื่อห้องเรียนเป็นตัวอักษรสีน้ำเงิน", "สีป้ายไม่เกี่ยวกับการใช้ไฟ"]],
      order: [
        ["ดูตารางสอนว่าคาบถัดไปห้องไหนว่าง", "ต้องรู้ก่อนว่าห้องไหนว่าง จึงสั่งปิดได้ถูกห้อง"],
        ["ถ้าห้องว่าง ให้เวรประจำห้องปิดแอร์และไฟ", "ตัดสินใจจากตารางสอนที่ดูมา"],
        ["ทำครบหนึ่งสัปดาห์แล้ว จดเลขมิเตอร์", "วัดผลหลังลงมือปิดไฟไปแล้ว"],
        ["เทียบกับสัปดาห์ก่อน ถ้ายังไม่ลด ให้ค้นหาห้องที่เปิดค้างเพิ่ม", "ต้องมีเลขมิเตอร์ใหม่ก่อน จึงเทียบได้"]] },

    { id: "wet", title: "พื้นลื่นปริศนา", level: "ปานกลาง", icon: "💧",
      story: "พื้นห้องน้ำอาคาร 2 เปียกจนมีคนลื่นล้มสองครั้งในเดือนนี้ เช็ดแห้งแล้วไม่นานก็เปียกอีก",
      goal: "ทำให้พื้นแห้งและไม่มีใครลื่นล้มอีก",
      split: [
        ["น้ำที่กระเด็นจากอ่างล้างมือ", "เป็นต้นทางของน้ำจุดหนึ่ง แก้แยกจากจุดอื่นได้"],
        ["น้ำที่เอ่อขึ้นมาจากท่อระบาย", "เป็นต้นทางของน้ำอีกจุดหนึ่ง ใช้วิธีแก้คนละแบบกับอ่างล้างมือ"],
        ["การเตือนคนที่กำลังเดินเข้าห้องน้ำ", "เป็นปัญหาย่อยเรื่องความปลอดภัย ทำได้โดยไม่ต้องรอซ่อมท่อ"]],
      find: [
        ["พื้นเปียกมากที่สุดหลังพักเที่ยงของทุกวัน", "เกิดซ้ำที่เวลาเดิม จึงตั้งรอบตรวจได้ตรงเวลา"],
        ["ท่อจุดเดิมตันซ้ำเกือบทุกเดือน", "เกิดซ้ำที่จุดเดิม จึงควรล้างท่อก่อนที่จะตัน"]],
      cut: [
        ["กระจกในห้องน้ำเป็นทรงสี่เหลี่ยม", "รูปทรงกระจกไม่ทำให้พื้นเปียก"],
        ["คนที่ลื่นล้มทั้งสองคนเรียนอยู่คนละห้อง", "ไม่ว่าเรียนห้องไหน พื้นเปียกก็ลื่นเหมือนกัน"],
        ["ประตูห้องน้ำติดสติกเกอร์รูปดอกไม้", "สติกเกอร์ไม่เกี่ยวกับน้ำบนพื้น"]],
      order: [
        ["เดินตรวจพื้นหลังพักเที่ยง", "ต้องตรวจก่อน จึงรู้ว่าพื้นเปียกหรือไม่"],
        ["ถ้าพื้นเปียก ให้วางป้ายเตือนทันที", "กันคนลื่นล้มก่อนเริ่มแก้"],
        ["หาว่าน้ำมาจากไหน แล้วหยุดน้ำที่จุดนั้น", "หยุดน้ำก่อนเช็ด ไม่อย่างนั้นพื้นจะเปียกอีก"],
        ["เช็ดพื้นให้แห้ง แล้วเก็บป้ายเตือน", "เก็บป้ายได้เมื่อพื้นปลอดภัยแล้ว"]] },

    { id: "arduino", title: "ชิ้นส่วนที่หายไปจากกล่อง", level: "ยาก", icon: "🔌",
      story: "ท้ายคาบวิทยาการคำนวณ กล่องอุปกรณ์ Arduino ที่คืนมาขาดของหลายกล่อง คาบถัดไปจึงมีกลุ่มที่ต่อวงจรไม่ได้",
      goal: "ให้ทุกกล่องมีของครบก่อนคาบถัดไป",
      split: [
        ["การตรวจของตอนรับกล่องไป", "เป็นส่วนย่อยช่วงต้นคาบ"],
        ["การเก็บของลงกล่องตอนท้ายคาบ", "เป็นส่วนย่อยช่วงท้ายคาบ แก้แยกจากช่วงต้นคาบได้"],
        ["การหาของมาแทนชิ้นที่ขาดไปแล้ว", "เป็นส่วนย่อยเรื่องการเติมของ ต่างจากการป้องกันไม่ให้หาย"]],
      find: [
        ["ชิ้นที่ขาดแทบทุกครั้งคือสายจัมเปอร์กับตัวต้านทาน", "ของชนิดเดิมหายซ้ำ จึงเตรียมสำรองได้ตรงชิ้น"],
        ["กล่องที่ไม่มีรายการของติดไว้ มักคืนมาไม่ครบ", "เห็นความสัมพันธ์ที่เกิดซ้ำ จึงได้แนวคิดเรื่องติดรายการของ"]],
      cut: [
        ["บอร์ดทุกแผ่นซื้อมาจากร้านเดียวกัน", "ซื้อจากร้านไหนไม่ได้ทำให้ของในกล่องหาย"],
        ["กลุ่มที่ได้กล่องครบเลือกใช้ LED สีแดง", "สีของ LED ที่เลือกไม่เกี่ยวกับของที่ขาด"],
        ["กล่องหมายเลข 7 วางอยู่บนชั้นบนสุด", "เป็นตำแหน่งของกล่องใบเดียว แต่ของขาดหลายกล่อง"]],
      order: [
        ["ติดรายการของและจำนวนไว้บนฝากล่องทุกใบ", "ต้องมีรายการก่อน จึงมีสิ่งให้นับเทียบ"],
        ["ตอนรับกล่อง ให้กลุ่มนับของเทียบกับรายการ", "ยืนยันว่าของครบก่อนเริ่มใช้"],
        ["ก่อนหมดคาบ 5 นาที ให้นับของอีกครั้ง", "นับหลังใช้งาน ขณะที่ทุกคนยังอยู่ในห้อง"],
        ["ถ้าของขาด ให้หาที่โต๊ะก่อน ถ้าไม่พบจึงแจ้งครู", "ตัดสินใจจากผลการนับครั้งหลัง"]] },

    { id: "sports", title: "ตารางกีฬาสีชนกัน", level: "ยาก", icon: "🏅",
      story: "ตารางแข่งกีฬาสีฉบับร่างมีปัญหา นักกีฬาบางคนต้องลงแข่งสองสนามในเวลาเดียวกัน ขณะที่บางสนามว่างทั้งบ่าย",
      goal: "จัดตารางใหม่ให้ไม่มีนักกีฬาคนไหนแข่งชนกัน",
      split: [
        ["ใครลงแข่งมากกว่าหนึ่งประเภทบ้าง", "แบ่งปัญหาออกมาดูเฉพาะเรื่องคน"],
        ["แต่ละสนามใช้แข่งได้ช่วงเวลาใดบ้าง", "แบ่งปัญหาออกมาดูเฉพาะเรื่องสนาม"],
        ["กีฬาแต่ละประเภทใช้เวลาแข่งนานเท่าไร", "แบ่งปัญหาออกมาดูเฉพาะเรื่องเวลา"]],
      find: [
        ["นักวิ่งผลัดของทุกสีมักลงแข่งฟุตบอลด้วย", "เกิดซ้ำในทุกสี จึงรู้ว่าสองประเภทนี้ไม่ควรแข่งพร้อมกัน"],
        ["ทุกปีคู่ชิงชนะเลิศใช้เวลานานกว่าคู่รอบแรก", "เกิดซ้ำทุกปี จึงเผื่อเวลาให้คู่ชิงได้ล่วงหน้า"]],
      cut: [
        ["ชุดพาเหรดของแต่ละสีไม่เหมือนกัน", "ชุดพาเหรดไม่มีผลต่อเวลาแข่ง"],
        ["ถ้วยรางวัลปีนี้สูงกว่าปีก่อน", "ขนาดถ้วยไม่เกี่ยวกับตารางแข่ง"],
        ["กองเชียร์แต่ละสีแต่งเพลงเชียร์ใหม่", "เพลงเชียร์ไม่ทำให้เวลาแข่งชนกัน"]],
      order: [
        ["รวมรายชื่อนักกีฬา สนาม และเวลาไว้ในตารางเดียว", "ต้องมีข้อมูลครบก่อน จึงเริ่มจัดได้"],
        ["วางคู่แข่งที่มีนักกีฬาซ้ำกันไว้คนละช่วงเวลา", "จัดส่วนที่มีข้อจำกัดมากที่สุดก่อน"],
        ["นำคู่แข่งที่เหลือไปลงในสนามที่ยังว่าง", "ส่วนที่ยืดหยุ่นกว่า จัดทีหลังได้"],
        ["ตรวจทีละคน ถ้ายังชนกัน ให้ย้ายคู่นั้นแล้วตรวจใหม่", "ตรวจได้เมื่อจัดครบทุกคู่ และวนซ้ำจนไม่ชน"]] }
  ];

  const TIME_LIMIT = 120, PT_FIRST = 10, PT_SECOND = 5, PT_ORDER = [30, 15, 5];
  const STORE = "ct_m4_detective_v1";

  const root = document.getElementById("detective");
  if (!root) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = (q) => root.querySelector(q);
  const clock = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  const maxPoints = (c) => KEYS.reduce((n, k) => n + c[k].length, 0) * PT_FIRST + PT_ORDER[0];

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function shuffledSteps(steps) { // ไม่ให้สุ่มแล้วได้ลำดับที่ถูกอยู่แล้ว
    let a;
    do { a = shuffle(steps); } while (a.every((x, i) => x === steps[i]));
    return a;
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
    if (el) { el.textContent = clock(left); el.classList.toggle("low", Boolean(g.limit) && left <= 20); }
    if (g.limit && left <= 0) finish(false);
  }

  /* ---------- หน้าเลือกคดี ---------- */
  function kamome() {
    // เปลี่ยน id ของ gradient ไม่ให้ชนกับ Kamome ที่มุมจอ
    const svg = window.CTBuddy && window.CTBuddy.svg;
    return svg ? svg.replace(/(id="|#)kb/g, "$1dkb") : "";
  }
  function zoneChips() {
    return `<ul class="dt-legend">${KEYS.map((k) => `<li class="dt-z-${k}"><b><span aria-hidden="true">${ZONES[k].icon}</span> ${ZONES[k].kw}</b><span>${ZONES[k].name}</span></li>`).join("")}</ul>`;
  }
  function showMenu() {
    stopGame();
    document.body.classList.remove("dt-inner");
    const rec = records();
    // ดูจากบัญชีที่เข้าสู่ระบบ ไม่ใช้ getViewMode เพราะหน้าบทเรียนถูกสลับเป็นโหมดนักเรียนเสมอ
    const staff = window.SheetsSync && window.SheetsSync.getTeacherSession();
    const teacher = Boolean(staff && (staff.role === "teacher" || staff.role === "admin"));
    root.innerHTML = `
      <section class="dt-intro">
        <div class="dt-kamome" aria-hidden="true">${kamome()}<svg class="dt-lens" viewBox="0 0 48 48"><path d="M30 30l13 13" stroke="#7c2d12" stroke-width="6" stroke-linecap="round"/><circle cx="19" cy="19" r="14" fill="#e0f2fe" fill-opacity=".55" stroke="#0b1f4d" stroke-width="4"/><path d="M11 17a9 9 0 0 1 7-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg></div>
        <div>
          <h2>Kamome ต้องการผู้ช่วยไขคดี</h2>
          <p>แต่ละคดีมีการ์ดเบาะแส 12 ใบ ส่งแต่ละใบเข้าช่องที่ตรงกับวิธีคิด แล้วเรียงขั้นตอนให้ถูกเพื่อปิดคดี</p>
          ${zoneChips()}
        </div>
      </section>
      <h2 class="dt-h">เลือกคดี</h2>
      <div class="dt-cases">${CASES.map((c, i) => {
        const r = rec[c.id];
        return `<button type="button" class="dt-file" data-viewok data-case="${i}">
          <span class="dt-tab">คดีที่ ${i + 1} · ${c.level}</span>
          <span class="dt-file-in"><span class="dt-file-ic" aria-hidden="true">${c.icon}</span>
          <span><b>${esc(c.title)}</b><span class="dt-goal">${esc(c.goal)}</span>
          <span class="dt-best">${r ? `${starsHtml(r.stars)} สูงสุด ${r.best} คะแนน` : "ยังไม่ได้เล่น"}</span></span></span>
        </button>`;
      }).join("")}</div>
      ${teacher ? `<details class="dt-key"><summary>เฉลยทุกคดี (เห็นเฉพาะครู)</summary>${CASES.map((c, i) => `<h3>คดีที่ ${i + 1} ${esc(c.title)}</h3><p>${esc(c.story)}</p>${reviewHtml(c, null)}`).join("")}</details>` : ""}`;
    root.querySelectorAll("[data-case]").forEach((b) => b.addEventListener("click", () => showBrief(+b.dataset.case)));
  }

  /* ---------- หน้าอ่านคดี ---------- */
  function showBrief(i) {
    stopGame();
    const c = CASES[i];
    document.body.classList.add("dt-inner");
    root.innerHTML = `
      <section class="dt-brief">
        <p class="dt-tag">คดีที่ ${i + 1} · ระดับ${c.level}</p>
        <h2 tabindex="-1">${esc(c.title)}</h2>
        <p class="dt-story">${esc(c.story)}</p>
        <p class="dt-mission"><b>เป้าหมาย</b> ${esc(c.goal)}</p>
        <ol class="dt-how">
          <li>ลากการ์ดไปวางในช่อง หรือแตะที่ช่องก็ได้ (คอมพิวเตอร์กดปุ่ม 1–4 ได้)</li>
          <li>ถูกครั้งแรกได้ ${PT_FIRST} คะแนน ครั้งที่สองได้ ${PT_SECOND} คะแนน</li>
          <li>ถ้าวางผิด นาฬิกาจะหยุดให้อ่านคำใบ้ก่อน</li>
        </ol>
        <div class="dt-actions">
          <button type="button" class="btn btn-primary" id="dt-timed">เริ่ม จับเวลา ${TIME_LIMIT / 60} นาที</button>
          <button type="button" class="btn btn-outline" id="dt-free">ฝึกแบบไม่จับเวลา</button>
          <button type="button" class="dt-link" id="dt-back" data-viewok>เลือกคดีอื่น</button>
        </div>
      </section>`;
    $("#dt-timed").addEventListener("click", () => start(i, true));
    $("#dt-free").addEventListener("click", () => start(i, false));
    $("#dt-back").addEventListener("click", showMenu);
    toTop(); $("h2").focus({ preventScroll: true });
  }
  function toTop() { window.scrollTo(0, 0); }

  /* ---------- ช่วงที่ 1: แยกการ์ดเข้าช่อง ---------- */
  function start(i, timed) {
    stopGame();
    const c = CASES[i];
    const cards = [];
    KEYS.forEach((k) => c[k].forEach((x) => cards.push({ text: x[0], why: x[1], zone: k, wrong: 0 })));
    g = { i, c, cards, deck: shuffle(cards), total: cards.length, limit: timed ? TIME_LIMIT : 0, used: 0, since: 0, points: 0, phase: "sort", orderTries: 0, orderSolved: false };
    document.body.classList.add("dt-playing");
    root.innerHTML = `
      <section class="dt-play">
        <div class="dt-bar">
          <button type="button" class="dt-quit" id="dt-quit">ออก</button>
          <b class="dt-bar-title">${esc(c.title)}</b>
          <span class="dt-score"><span id="dt-pts">0</span> คะแนน</span>
          <span class="dt-time" id="dt-time" role="timer" aria-label="${timed ? "เวลาที่เหลือ" : "เวลาที่ใช้"}"></span>
        </div>
        <p class="dt-remind">${esc(c.story)}</p>
        <div class="dt-desk" id="dt-desk"></div>
        <div class="dt-trays" id="dt-trays">${KEYS.map((k, n) => `
          <button type="button" class="dt-tray dt-z-${k}" data-zone="${k}">
            <span class="dt-tray-h"><span aria-hidden="true">${ZONES[k].icon}</span> ${ZONES[k].kw}<kbd>${n + 1}</kbd></span>
            <span class="dt-tray-ask">${ZONES[k].ask}</span>
            <span class="dt-count" aria-label="จำนวนการ์ดในช่อง"></span>
          </button>`).join("")}</div>
        <p class="sr-only dt-sr" id="dt-live" aria-live="polite"></p>
      </section>`;
    $("#dt-quit").addEventListener("click", () => showMenu());
    root.querySelectorAll(".dt-tray").forEach((t) => t.addEventListener("click", () => drop(t.dataset.zone)));
    toTop(); fit(); deal(); resume();
    g.timer = setInterval(tick, 250); tick();
  }

  /* ให้ช่วงลากการ์ดพอดีจอ ไม่ต้องเลื่อน */
  function fit() {
    const el = $(".dt-play");
    if (!el || !g || g.phase !== "sort") return;
    const nav = document.querySelector(".bottom-nav");
    const h = window.innerHeight - (el.getBoundingClientRect().top + window.scrollY) - (nav ? nav.offsetHeight : 0) - 12;
    el.style.height = Math.max(430, Math.min(700, h)) + "px";
  }
  window.addEventListener("resize", fit);

  function deal() {
    const card = g.deck[0];
    const desk = $("#dt-desk");
    if (!card) { startOrder(); return; }
    g.busy = false;
    desk.innerHTML = `
      <p class="dt-left">เหลือ ${g.deck.length} ใบ</p>
      <div class="dt-stack ${g.deck.length > 1 ? "more" : ""}"><div class="dt-card" id="dt-card"><p>${esc(card.text)}</p></div></div>
      <p class="dt-hintline">ลากไปวาง หรือแตะช่องด้านล่าง</p>`;
    $("#dt-live").textContent = "การ์ดใหม่ " + card.text;
    dragify($("#dt-card"));
  }

  function trayAt(x, y) {
    return Array.from(root.querySelectorAll(".dt-tray")).find((t) => {
      const r = t.getBoundingClientRect();
      return x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6;
    });
  }
  function dragify(el) {
    let x0, y0, id = null;
    const mark = (t) => root.querySelectorAll(".dt-tray").forEach((z) => z.classList.toggle("over", z === t));
    const reset = () => { id = null; el.classList.remove("drag"); el.style.transform = ""; mark(null); };
    el.addEventListener("pointerdown", (e) => {
      if (g.busy || id !== null || e.button) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY;
      el.setPointerCapture(id); el.classList.add("drag");
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0;
      el.style.transform = `translate(${dx}px,${e.clientY - y0}px) scale(.72)`;
      mark(trayAt(e.clientX, e.clientY));
    });
    el.addEventListener("pointerup", (e) => {
      if (e.pointerId !== id) return;
      const t = trayAt(e.clientX, e.clientY);
      reset();
      if (t) drop(t.dataset.zone);
    });
    el.addEventListener("pointercancel", reset);
  }

  function addPoints(n) { g.points += n; $("#dt-pts").textContent = g.points; }
  function file(card) { // เก็บการ์ดเข้าช่องที่ถูก
    card.done = true;
    g.deck.shift();
    const tray = $(`.dt-tray[data-zone="${card.zone}"]`);
    tray.querySelector(".dt-count").innerHTML = g.cards.filter((x) => x.done && x.zone === card.zone).map(() => "<i></i>").join("");
    tray.classList.remove("hit"); void tray.offsetWidth; tray.classList.add("hit");
  }
  function drop(zone) {
    if (!g || g.busy || g.phase !== "sort") return;
    const card = g.deck[0];
    g.busy = true;
    if (zone === card.zone) {
      addPoints(card.wrong === 0 ? PT_FIRST : PT_SECOND);
      file(card);
      deal();
      return;
    }
    card.wrong++;
    pause();
    const z = ZONES[card.zone], reveal = card.wrong >= 2;
    $("#dt-desk").innerHTML = `
      <div class="dt-note" role="alert">
        <p class="dt-note-card">${esc(card.text)}</p>
        ${reveal
          ? `<p><b>เฉลย: ช่อง${z.kw}</b> ${esc(card.why)}</p>`
          : `<p><b>ยังไม่ใช่ช่อง${ZONES[zone].kw}</b> ${ZONES[zone].miss}</p>`}
        <button type="button" class="btn btn-primary" id="dt-ok">${reveal ? "เก็บเข้าช่อง" + z.kw + " แล้วไปต่อ" : "ไว้ค่อยลองใหม่"}</button>
      </div>`;
    const ok = $("#dt-ok");
    ok.addEventListener("click", () => {
      if (reveal) file(card); else g.deck.push(g.deck.shift());
      resume(); deal();
    });
    ok.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", (e) => {
    if (!g || g.phase !== "sort" || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = KEYS[+e.key - 1];
    if (k) { e.preventDefault(); drop(k); }
  });

  /* ---------- ช่วงที่ 2: เรียงขั้นตอน ---------- */
  function startOrder() {
    g.phase = "order";
    g.steps = g.c.order.map((x) => x[0]);
    g.pool = shuffledSteps(g.steps);
    g.picked = []; g.locked = 0;
    const el = $(".dt-play");
    el.style.height = ""; el.classList.add("ordering");
    $("#dt-trays").remove();
    drawOrder("");
    toTop();
  }
  function drawOrder(msg, focusSel) {
    const full = g.picked.length === g.steps.length;
    $("#dt-desk").innerHTML = `
      <h3>เรียงขั้นตอนเพื่อปิดคดี</h3>
      <p class="dt-sub">แตะการ์ดตามลำดับที่ต้องทำก่อนหลัง แตะซ้ำเพื่อเอาหมายเลขออก</p>
      ${msg ? `<p class="dt-msg" role="alert">${msg}</p>` : ""}
      <ol class="dt-steps">${g.picked.map((t, n) => `<li><button type="button" class="dt-step in ${n < g.locked ? "ok" : ""}" data-out="${n}" ${n < g.locked ? "disabled" : ""}><span>${n + 1}</span>${esc(t)}</button></li>`).join("")}${
        g.pool.filter((t) => !g.picked.includes(t)).map((t) => `<li><button type="button" class="dt-step" data-in="${g.pool.indexOf(t)}"><span></span>${esc(t)}</button></li>`).join("")}</ol>
      <button type="button" class="btn btn-primary" id="dt-close" ${full ? "" : "disabled"}>ตรวจลำดับและปิดคดี</button>`;
    root.querySelectorAll("[data-in]").forEach((b) => b.addEventListener("click", () => {
      g.picked.push(g.pool[+b.dataset.in]);
      drawOrder("", g.picked.length === g.steps.length ? "#dt-close" : "[data-in]");
    }));
    root.querySelectorAll("[data-out]").forEach((b) => b.addEventListener("click", () => { g.picked.splice(+b.dataset.out, 1); drawOrder("", "[data-in]"); }));
    $("#dt-close").addEventListener("click", checkOrder);
    const f = focusSel && $(focusSel);
    if (f) f.focus({ preventScroll: true });
  }
  function checkOrder() {
    g.orderTries++;
    let ok = 0;
    while (ok < g.steps.length && g.picked[ok] === g.steps[ok]) ok++;
    if (ok === g.steps.length) {
      g.orderSolved = true;
      addPoints(PT_ORDER[g.orderTries - 1] || 0);
      finish(true);
      return;
    }
    g.locked = ok; g.picked = g.picked.slice(0, ok);
    drawOrder(ok ? `ถูกถึงขั้นที่ ${ok} แล้ว ลองคิดว่าต่อจากนั้นต้องรู้หรือทำอะไรก่อน` : "ขั้นแรกยังไม่ใช่ ลองหาว่าขั้นไหนต้องเสร็จก่อน ขั้นอื่นจึงจะทำได้", "[data-in]");
  }

  /* ---------- ผลและเฉลย ---------- */
  function reviewHtml(c, cards) {
    return `<div class="dt-review">${KEYS.map((k) => `
      <section class="dt-z-${k}"><h4><span aria-hidden="true">${ZONES[k].icon}</span> ${ZONES[k].kw} <small>${ZONES[k].name}</small></h4>
      <${k === "order" ? "ol" : "ul"}>${c[k].map((x) => {
        const card = cards && cards.find((y) => y.text === x[0]);
        const mark = !card ? "" : !card.done ? `<em>ยังไม่ได้ทำ</em>` : card.wrong ? `<em>เคยวางผิด</em>` : "";
        return `<li><b>${esc(x[0])}</b>${mark}<span>${esc(x[1])}</span></li>`;
      }).join("")}</${k === "order" ? "ol" : "ul"}></section>`).join("")}</div>`;
  }
  function finish(solved) {
    pause();
    const r = g, seconds = spent();
    stopGame();
    const max = maxPoints(r.c), acc = r.points / max;
    const bonus = solved && r.limit ? Math.floor((r.limit - seconds) / 2) : 0;
    const stars = !solved ? 0 : acc >= 0.85 ? 3 : acc >= 0.65 ? 2 : 1;
    const first = {}, total = {};
    KEYS.forEach((k) => {
      const mine = r.cards.filter((x) => x.zone === k);
      total[k] = mine.length;
      first[k] = mine.filter((x) => x.done && !x.wrong).length;
    });
    const plays = saveRecord(r.c.id, stars, r.points + bonus);
    const st = window.StudentStore && window.StudentStore.getActiveStudent();
    const logged = Boolean(st && st.email && st.id !== window.StudentStore.GUEST_ID);
    if (logged && window.SheetsSync && window.SheetsSync.logGame) {
      window.SheetsSync.logGame({
        game: "นักสืบแยกปัญหา", level: `คดีที่ ${r.i + 1} ${r.c.title}`, mode: r.limit ? "จับเวลา" : "ฝึก", result: solved ? "ปิดคดีได้" : "หมดเวลา",
        attempt: plays, score: r.points, max, bonus, seconds, first, total, orderTries: r.orderTries, orderSolved: r.orderSolved
      });
    }
    const weak = KEYS.filter((k) => first[k] < total[k]).sort((a, b) => first[a] / total[a] - first[b] / total[b])[0];
    const next = CASES[r.i + 1];
    root.innerHTML = `
      <section class="dt-result">
        <p class="dt-tag">คดีที่ ${r.i + 1} ${esc(r.c.title)}</p>
        <h2 tabindex="-1">${solved ? "ปิดคดีสำเร็จ" : "หมดเวลา คดียังไม่ปิด"}</h2>
        ${starsHtml(stars)}
        <dl class="dt-nums">
          <div><dt>คะแนนรวม</dt><dd>${r.points + bonus}</dd></div>
          <div><dt>ความถูกต้อง</dt><dd>${r.points}<small>/${max}</small></dd></div>
          <div><dt>โบนัสเวลา</dt><dd>${bonus}</dd></div>
          <div><dt>เวลาที่ใช้</dt><dd>${clock(seconds)}</dd></div>
        </dl>
        <h3>วางถูกตั้งแต่ครั้งแรก</h3>
        <ul class="dt-meter">${KEYS.map((k) => `<li class="dt-z-${k}"><b>${ZONES[k].kw}</b><span class="dt-track"><i style="width:${Math.round(first[k] / total[k] * 100)}%"></i></span><span>${first[k]} จาก ${total[k]}</span></li>`).join("")}</ul>
        <p class="dt-advice">${weak ? `ช่องที่ควรทบทวนคือ <b>${ZONES[weak].kw}</b> (${ZONES[weak].name}) <a href="${{ split: "unit1-3-decomposition.html", find: "unit1-5-pattern-recognition.html", cut: "unit1-4-abstraction.html", order: "unit1-6-algorithm.html" }[weak]}">เปิดบทเรียน</a>` : "ใช้ครบทั้งสี่วิธีคิดได้แม่นยำ"}</p>
        <div class="dt-actions">
          ${next ? `<button type="button" class="btn btn-primary" id="dt-next">คดีถัดไป: ${esc(next.title)}</button>` : ""}
          <button type="button" class="btn btn-outline" id="dt-again">เล่นคดีนี้อีกครั้ง</button>
          <button type="button" class="dt-link" id="dt-all">เลือกคดีอื่น</button>
        </div>
      </section>
      <h2 class="dt-h">เฉลยแฟ้มคดี</h2>
      ${reviewHtml(r.c, r.cards)}`;
    if (next) $("#dt-next").addEventListener("click", () => showBrief(r.i + 1));
    $("#dt-again").addEventListener("click", () => showBrief(r.i));
    $("#dt-all").addEventListener("click", () => { showMenu(); toTop(); });
    toTop(); $("h2").focus({ preventScroll: true });
    if (stars === 3 && window.CTBuddy) window.CTBuddy.confetti();
  }

  // เปลี่ยนผู้เรียนหรือเข้าสู่ระบบระหว่างอยู่หน้าเลือกคดี → แสดงสถิติของคนนั้น
  window.addEventListener("ct:studentchange", () => { if (!g && $(".dt-cases")) showMenu(); });
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", showMenu) : showMenu();
})();
