/* ==========================================================================
   แบบประเมินความพึงพอใจต่อการใช้สื่อประสมแบบมีปฏิสัมพันธ์ (แอป CT-Embedded Lab) — ครูสั่ง 2026-12-28
   ข้อคำถามทั้งสองฉบับอยู่ที่นี่ที่เดียว (หน้านักเรียน satisfaction.html, หน้าครู teacher-satisfaction.html ใช้ร่วมกัน)
   ฉบับละ 20 ข้อ (5 ด้าน ด้านละ 4 ข้อ ใช้ชื่อด้านเดียวกันทั้งสองฉบับ) มาตรประมาณค่า 5 ระดับ + ปลายเปิด 2 ข้อ
   ถ้าผู้เชี่ยวชาญให้แก้ถ้อยคำ แก้ใน FORMS ก่อนเปิดให้ตอบ ห้ามสลับลำดับข้อหลังมีผู้ตอบแล้ว (ชีตเก็บตามเลขข้อ)
   ========================================================================== */
(function () {
  "use strict";
  const LEVELS = [[5, "มากที่สุด"], [4, "มาก"], [3, "ปานกลาง"], [2, "น้อย"], [1, "น้อยที่สุด"]];
  const DEVICES = ["คอมพิวเตอร์", "โทรศัพท์มือถือ", "แท็บเล็ต"]; // ต้องตรงกับ SATIS_DEVICES ใน Code.gs
  const NAME = "แบบประเมินความพึงพอใจต่อการใช้สื่อประสมแบบมีปฏิสัมพันธ์ รายวิชาวิทยาการคำนวณ ระดับชั้นมัธยมศึกษาปีที่ 4";
  const FORMS = {
    student: {
      title: "ฉบับนักเรียน",
      groups: [
        ["ด้านเนื้อหา", [
          "เนื้อหาในแอปเข้าใจง่าย",
          "เนื้อหาเรียงลำดับจากง่ายไปยาก",
          "สถานการณ์ตัวอย่างใกล้เคียงกับชีวิตประจำวัน",
          "ปริมาณเนื้อหาในแต่ละบทเหมาะสมกับเวลาเรียน"]],
        ["ด้านสื่อประสม", [
          "ตัวอักษรบนหน้าจออ่านได้ชัดเจน",
          "ภาพประกอบช่วยให้เข้าใจเนื้อหาได้ดีขึ้น",
          "เสียงบรรยายช่วยให้เข้าใจเนื้อหาได้ดีขึ้น",
          "หน้าจอมีความสวยงาม"]],
        ["ด้านการมีปฏิสัมพันธ์และการใช้งาน", [
          "เมนูช่วยให้หาบทเรียนที่ต้องการได้ง่าย",
          "แอปตอบสนองต่อการกดเลือกได้รวดเร็ว",
          "เกมทบทวนช่วยให้มีส่วนร่วมในการเรียนมากขึ้น",
          "ห้องทดลอง Arduino จำลองเปิดโอกาสให้ทดลองได้ด้วยตนเอง"]],
        ["ด้านการวัดและประเมินผล", [
          "แบบทดสอบครอบคลุมเนื้อหาที่เรียน",
          "แบบประเมินท้ายบทช่วยให้ทบทวนสิ่งที่เรียนได้",
          "แอปแสดงความก้าวหน้าในการเรียนได้ชัดเจน",
          "ข้อเสนอแนะจากแอปช่วยให้รู้ว่าควรแก้ไขงานตรงไหน"]],
        ["ด้านประโยชน์ที่ได้รับ", [
          "แอปช่วยให้เรียนรู้ได้ตามจังหวะของตนเอง",
          "แอปช่วยให้เข้าใจแนวคิดเชิงคำนวณมากขึ้น",
          "แอปช่วยให้ออกแบบขั้นตอนการแก้ปัญหาได้ดีขึ้น",
          "แอปช่วยให้มั่นใจในการพัฒนาโครงงานระบบสมองกลฝังตัว"]]
      ],
      open: ["สิ่งที่ชอบมากที่สุดในแอปนี้", "สิ่งที่อยากให้ปรับปรุงหรือเพิ่มเติม"]
    },
    teacher: {
      title: "ฉบับครู",
      groups: [
        ["ด้านเนื้อหา", [
          "เนื้อหาสอดคล้องกับตัวชี้วัด ว 4.2 ม.4/1",
          "เนื้อหามีความถูกต้องตามหลักวิชา",
          "ความยากง่ายของเนื้อหาเหมาะสมกับนักเรียนชั้น ม.4",
          "สถานการณ์ตัวอย่างเชื่อมโยงกับชีวิตจริง"]],
        ["ด้านสื่อประสม", [
          "ตัวอักษรบนหน้าจออ่านได้ชัดเจน",
          "ภาพประกอบสอดคล้องกับเนื้อหา",
          "เสียงบรรยายสอดคล้องกับเนื้อหา",
          "รูปแบบหน้าจอเหมาะสมกับวัยของนักเรียน"]],
        ["ด้านการมีปฏิสัมพันธ์และการใช้งาน", [
          "เมนูสำหรับครูช่วยให้หาเครื่องมือที่ต้องการได้ง่าย",
          "แอปทำงานได้ราบรื่นระหว่างการสอน",
          "แอปช่วยให้นักเรียนมีส่วนร่วมในชั้นเรียนมากขึ้น",
          "ห้องทดลอง Arduino จำลองเปิดโอกาสให้นักเรียนทดลองได้ด้วยตนเอง"]],
        ["ด้านการวัดและประเมินผล", [
          "รายงานในแอปช่วยให้ติดตามความก้าวหน้ารายบุคคลได้",
          "แอปช่วยลดเวลาในการตรวจงาน",
          "ผลตรวจเบื้องต้นโดย AI ช่วยประกอบการตัดสินใจให้คะแนน",
          "ข้อมูลที่ระบบบันทึกใช้เป็นหลักฐานการประเมินได้"]],
        ["ด้านประโยชน์ที่ได้รับ", [
          "แอปช่วยพัฒนาแนวคิดเชิงคำนวณของนักเรียน",
          "แอปช่วยเตรียมนักเรียนสู่การทำโครงงานระบบสมองกลฝังตัว",
          "กิจกรรมตามกระบวนการ STEM 6 ขั้นนำไปใช้สอนได้จริง",
          "ครูต้องการใช้แอปนี้ต่อในภาคเรียนถัดไป"]]
      ],
      open: ["จุดเด่นของแอปนี้", "สิ่งที่ควรปรับปรุงหรือเพิ่มเติม"]
    }
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /** เรียก Code.gs แบบ POST แล้วคืน JSON */
  async function post(body) {
    try {
      const r = await fetch(window.SheetsSync.getWebAppUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
      return await r.json();
    } catch (_) { return { ok: false, error: "network" }; }
  }

  /** วาดแบบประเมินใน el; opts.preview = ดูอย่างเดียว, opts.submit(data) → { ok, message } */
  function mount(el, kind, opts) {
    const F = FORMS[kind];
    let no = 0;
    const total = F.groups.reduce((a, g) => a + g[1].length, 0);
    el.innerHTML = `<form class="sat-form" novalidate>
      ${opts.preview ? "" : `<div class="sat-progress"><span data-sat-count role="status">ตอบแล้ว 0/${total} ข้อ</span><span class="sat-track" aria-hidden="true"><span data-sat-fill></span></span></div>`}
      <section class="td-card"><h2>คำชี้แจง</h2>
        <p><b>${NAME}</b> (${F.title})</p>
        <p>"สื่อประสมแบบมีปฏิสัมพันธ์" ในแบบประเมินนี้ คือ แอปวิทยาการคำนวณ ม.4 (CT-Embedded Lab) ซึ่งใช้คำว่า "แอป" ในข้อคำถาม</p>
        <p>เลือกระดับความพึงพอใจที่ตรงกับความรู้สึกมากที่สุด 5 = มากที่สุด, 4 = มาก, 3 = ปานกลาง, 2 = น้อย, 1 = น้อยที่สุด ไม่มีคำตอบถูกหรือผิด</p>
        <p>ระบบไม่บันทึกชื่อคู่กับคำตอบ และส่งได้คนละ 1 ครั้ง${kind === "student" ? " คำตอบไม่มีผลต่อคะแนน" : " (ครูมีจำนวนน้อย จึงควรเลี่ยงการระบุตัวตนในช่องความคิดเห็น)"}</p></section>
      ${kind === "student" ? `<section class="td-card"><h2>ตอนที่ 1 ข้อมูลทั่วไป</h2>
        <fieldset class="sat-q" data-q="device"><legend>อุปกรณ์ที่ใช้เปิดแอปนี้บ่อยที่สุด</legend><div class="sat-opts sat-3">
          ${DEVICES.map((d) => `<label><input type="radio" name="device" value="${d}"><span>${d}</span></label>`).join("")}</div></fieldset></section>` : ""}
      ${F.groups.map(([g, items], gi) => `<section class="td-card"><h2>${gi === 0 ? `ตอนที่ ${kind === "student" ? 2 : 1} ความพึงพอใจ · ` : ""}${g}</h2>
        ${items.map((t) => { no++; return `<fieldset class="sat-q" data-q="q${no}"><legend>${no}. ${esc(t)}</legend><div class="sat-opts">
          ${LEVELS.map(([v, l]) => `<label><input type="radio" name="q${no}" value="${v}"><span><b>${v}</b> ${l}</span></label>`).join("")}</div></fieldset>`; }).join("")}</section>`).join("")}
      <section class="td-card"><h2>ตอนที่ ${kind === "student" ? 3 : 2} ความคิดเห็นเพิ่มเติม <small class="td-mut">(ไม่บังคับ)</small></h2>
        ${F.open.map((t, i) => `<label class="sat-open">${t}<textarea name="open${i}" rows="3" maxlength="1000"></textarea></label>`).join("")}
        ${opts.preview ? "" : `<div class="aa-actions"><button type="submit" class="btn btn-primary">ส่งแบบประเมิน</button></div><p class="aa-bad" data-sat-msg role="alert"></p><div data-sat-auth></div>`}</section></form>`;
    const form = el.querySelector("form");
    if (opts.preview) { form.addEventListener("submit", (e) => e.preventDefault()); return; }
    const msg = el.querySelector("[data-sat-msg]"), btn = el.querySelector("[type=submit]");
    const val = (n) => { const x = form.querySelector(`input[name="${n}"]:checked`); return x ? x.value : ""; };
    form.addEventListener("change", (e) => {
      const q = e.target.closest(".sat-q");
      if (q) q.classList.remove("sat-miss");
      msg.textContent = "";
      let n = 0;
      for (let i = 1; i <= total; i++) if (val("q" + i)) n++;
      el.querySelector("[data-sat-count]").textContent = `ตอบแล้ว ${n}/${total} ข้อ`;
      el.querySelector("[data-sat-fill]").style.width = (n / total) * 100 + "%";
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const miss = Array.from(form.querySelectorAll(".sat-q")).filter((q) => !val(q.dataset.q));
      form.querySelectorAll(".sat-q").forEach((q) => q.classList.toggle("sat-miss", miss.includes(q)));
      if (miss.length) {
        msg.textContent = `ยังไม่ได้ตอบ ${miss.length} ข้อ (กรอบสีแดง)`;
        miss[0].scrollIntoView({ block: "center" });
        miss[0].querySelector("input").focus({ preventScroll: true });
        return;
      }
      const answers = [];
      for (let i = 1; i <= total; i++) answers.push(Number(val("q" + i)));
      btn.disabled = true; btn.textContent = "⏳ กำลังส่ง..."; msg.textContent = "";
      const r = await opts.submit({ form: kind, answers, device: val("device"), like: form.elements.open0.value.trim(), improve: form.elements.open1.value.trim() }, el.querySelector("[data-sat-auth]"));
      if (r.ok) return;
      btn.disabled = false; btn.textContent = "ส่งแบบประเมิน"; msg.textContent = r.message;
    });
  }

  const ERR = {
    login_required: "การลงชื่อเข้าใช้หมดอายุ กดปุ่ม Google ด้านล่าง แล้วกดส่งอีกครั้ง คำตอบที่เลือกไว้ยังอยู่ครบ",
    closed: "แบบประเมินปิดรับคำตอบแล้ว", already_sent: "บัญชีนี้ส่งแบบประเมินไปแล้ว", not_registered: "ไม่พบบัญชีนี้ในรายชื่อ",
    wrong_form: "บัญชีนี้ใช้แบบประเมินอีกฉบับหนึ่ง", network: "ส่งไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่ คำตอบที่เลือกไว้ยังอยู่ครบ"
  };
  const errText = (d) => ERR[d && d.error] || "ส่งไม่สำเร็จ กรุณาแจ้งครูผู้ดูแลระบบ";
  const THANKS = `<section class="td-card sat-thanks"><h2>✅ ได้รับแบบประเมินแล้ว</h2><p>ขอบคุณสำหรับความคิดเห็น ข้อมูลนี้จะนำไปใช้ปรับปรุงแอป</p></section>`;

  window.SatisForm = { NAME, FORMS, LEVELS, DEVICES, mount, post, errText, THANKS, esc };
})();
