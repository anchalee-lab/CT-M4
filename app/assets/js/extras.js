/* ==========================================================================
   ส่วนเสริมทุกหน้า
   (4) Kamome นกนางนวลผู้นำบทเรียน: ทักทายด้วยชื่อ ให้คำใบ้ตามบทเรียน และฉลองเมื่อผ่าน
       พร้อมพลุกระดาษ (confetti)
   (8) เมนูด้านล่างจอสำหรับมือถือ
   ========================================================================== */
(function () {
  "use strict";

  const BUDDY_HIDE_KEY = "ct_m4_buddy_hide_v1"; // sessionStorage: ปิด Kamome ชั่วคราวในรอบนี้
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function fileName() {
    return (window.location.pathname || "").split("/").pop() || "index.html";
  }
  function student() {
    const S = window.StudentStore;
    if (!S) return null;
    const st = S.getActiveStudent();
    return st && st.id !== S.GUEST_ID && st.email ? st : null;
  }
  function teacher() {
    try {
      const t = JSON.parse(localStorage.getItem("ct_m4_teacher_session") || "null");
      return t && (t.role === "teacher" || t.role === "admin") ? t : null;
    } catch (_) { return null; }
  }
  function firstName(full) {
    const s = String(full || "").trim().replace(/^(เด็กชาย|เด็กหญิง|นางสาว|ด\.ช\.|ด\.ญ\.|นาย|นาง|น\.ส\.)\s*/, "");
    return s.split(/\s+/)[0] || s;
  }

  /* ---------------- พลุกระดาษ ---------------- */
  function confetti() {
    if (reduceMotion) return;
    const c = document.createElement("canvas");
    c.className = "ct-confetti";
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    document.body.appendChild(c);
    const ctx = c.getContext("2d");
    const colors = ["#2563eb", "#f59e0b", "#10b981", "#ef4444", "#a855f7", "#facc15"];
    const parts = Array.from({ length: 140 }, () => ({
      x: c.width / 2 + (Math.random() - 0.5) * c.width * 0.3,
      y: c.height * 0.35,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 13 - 4,
      r: Math.random() * 6 + 4,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 0.4,
      color: colors[(Math.random() * colors.length) | 0]
    }));
    const start = performance.now();
    function frame(now) {
      const t = now - start;
      ctx.clearRect(0, 0, c.width, c.height);
      parts.forEach((p) => {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, 1 - t / 2600);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * 0.66);
        ctx.restore();
      });
      if (t < 2600) requestAnimationFrame(frame);
      else c.remove();
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- Kamome (นกนางนวล) ---------------- */
  const BIT_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true"><defs>
<radialGradient id="kbbg" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#7dd3fc"/></radialGradient>
<radialGradient id="kbw" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#f1f5f9"/><stop offset="1" stop-color="#cbd5e1"/></radialGradient>
<radialGradient id="kbg" cx="35%" cy="25%" r="80%"><stop offset="0" stop-color="#e2e8f0"/><stop offset=".7" stop-color="#94a3b8"/><stop offset="1" stop-color="#64748b"/></radialGradient>
<linearGradient id="kbk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".55" stop-color="#fbbf24"/><stop offset="1" stop-color="#ea580c"/></linearGradient>
<radialGradient id="kbe" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#475569"/><stop offset="1" stop-color="#0f172a"/></radialGradient>
<linearGradient id="kbo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdba74"/><stop offset="1" stop-color="#ea580c"/></linearGradient>
<linearGradient id="kbn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient>
<linearGradient id="kbr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f87171"/><stop offset="1" stop-color="#b91c1c"/></linearGradient>
<filter id="kbs" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.2"/></filter>
</defs><circle cx="32" cy="32" r="32" fill="url(#kbbg)"/><ellipse cx="32" cy="57" rx="17" ry="3" fill="#0c4a6e" opacity=".28" filter="url(#kbs)"/><ellipse cx="26" cy="55" rx="4.5" ry="2" fill="url(#kbo)"/><ellipse cx="38" cy="55" rx="4.5" ry="2" fill="url(#kbo)"/><path d="M17 34 C10 37 8 45 11 51 C15 50 19 45 20 39Z" fill="url(#kbg)"/><path d="M11 51 C10 48 10.5 46 12 45 L14 49Z" fill="#334155"/><path d="M47 34 C54 37 56 45 53 51 C49 50 45 45 44 39Z" fill="url(#kbg)"/><path d="M53 51 C54 48 53.5 46 52 45 L50 49Z" fill="#334155"/><ellipse cx="32" cy="42" rx="14" ry="12.5" fill="url(#kbw)"/><circle cx="32" cy="24" r="12.5" fill="url(#kbw)"/><ellipse class="bit-eye" cx="27" cy="23" rx="2.3400000000000003" ry="2.6" fill="url(#kbe)"/><circle cx="26.22" cy="21.96" r="0.9880000000000001" fill="#fff"/><circle cx="27.91" cy="23.91" r="0.41600000000000004" fill="#fff" opacity=".85"/><ellipse class="bit-eye" cx="37" cy="23" rx="2.3400000000000003" ry="2.6" fill="url(#kbe)"/><circle cx="36.22" cy="21.96" r="0.9880000000000001" fill="#fff"/><circle cx="37.91" cy="23.91" r="0.41600000000000004" fill="#fff" opacity=".85"/><circle cx="27" cy="23" r="4.4" fill="#fff" fill-opacity=".15" stroke="#7c2d12" stroke-width="1.2"/><circle cx="37" cy="23" r="4.4" fill="#fff" fill-opacity=".15" stroke="#7c2d12" stroke-width="1.2"/><path d="M31.4 23 Q32 22 32.6 23" stroke="#7c2d12" stroke-width="1.1" fill="none"/><ellipse cx="23" cy="29" rx="3" ry="1.8" fill="#fb7185" opacity=".45"/><ellipse cx="41" cy="29" rx="3" ry="1.8" fill="#fb7185" opacity=".45"/><path d="M27.5 28 Q32 26.4 36.5 28 Q33.5 33.5 32 34 Q30.5 33.5 27.5 28Z" fill="url(#kbk)"/><circle cx="32" cy="32.4" r=".9" fill="#dc2626"/><ellipse cx="30.4" cy="28.6" rx="1.4" ry=".6" fill="#fff" opacity=".7"/><path d="M20 13 L32 8 L44 13 L32 18Z" fill="#1e293b"/><path d="M25 15 L25 18 Q32 21 39 18 L39 15 L32 18Z" fill="#334155"/><path d="M44 13 L44 19" stroke="#facc15" stroke-width="1.2"/><circle cx="44" cy="20" r="1.4" fill="#facc15"/></svg>`;

  const TIPS = {
    "index.html": [],
    "unit1-1-meaning.html": ["แนวคิดเชิงคำนวณไม่ใช่การเขียนโปรแกรมนะ มันคือวิธีคิดแก้ปัญหาอย่างเป็นขั้นตอน ใช้ได้กับทุกเรื่องเลย"],
    "unit1-2-four-pillars.html": ["จำ 4 องค์ประกอบง่าย ๆ: แยก → หารูปแบบ → ตัดสิ่งไม่จำเป็น → เรียงขั้นตอน"],
    "unit1-3-decomposition.html": ["ปัญหาใหญ่น่ากลัว? ลองถามว่า \"ต้องทำอะไรบ้าง\" แล้วแตกเป็นข้อย่อยที่ทำเสร็จได้ทีละข้อ"],
    "unit1-4-abstraction.html": ["นามธรรมคือการเลือกเก็บเฉพาะข้อมูลสำคัญ ลองถามว่า \"ถ้าตัดข้อมูลนี้ทิ้ง ยังแก้ปัญหาได้ไหม\""],
    "unit1-5-pattern-recognition.html": ["หารูปแบบ = มองหาสิ่งที่เกิดซ้ำ ถ้าเจอรูปแบบเดิม เราใช้วิธีแก้เดิมซ้ำได้เลย"],
    "unit1-6-algorithm.html": ["อัลกอริทึมที่ดีต้องชัดเจน มีลำดับ และมีจุดจบ ลองให้เพื่อนทำตามขั้นตอนของเราดูสิ"],
    "unit1-7-case-study.html": ["ลองเลือกกรณีที่ใกล้ตัวที่สุด แล้วคิดต่อว่าจะใช้เซนเซอร์อะไรช่วยแก้ได้บ้าง"],
    "unit1-8-unit-test.html": ["อ่านโจทย์ให้จบก่อนเลือกคำตอบนะ ผ่าน 8 ข้อขึ้นไปจะได้แบดจ์ 🏆 พิชิตหน่วยที่ 1"],
    "unit2-1-problem-solving-ipo.html": ["แยกให้ออก: Input คือสิ่งที่รับเข้ามา Process คือสิ่งที่ทำ Output คือผลที่ได้"],
    "unit2-2-pseudocode.html": ["รหัสลำลองเขียนเป็นภาษาคนได้เลย ขอแค่เรียงขั้นตอนชัดเจนและมีเงื่อนไขครบ"],
    "unit2-3-flowchart.html": ["สี่เหลี่ยมข้าวหลามตัดคือการตัดสินใจ ต้องมีทางออก 2 ทางเสมอ: ใช่ / ไม่ใช่"],
    "unit2-4-embedded-systems.html": ["ก่อนต่อวงจรจริง ลองเล่นห้องทดลองจำลองก่อน จะได้รู้ว่าเงื่อนไขของเราถูกไหม"],
    "detective-game.html": ["ถ้าลังเลว่าจะตัดการ์ดไหน ลองถามว่า \"ถ้าไม่รู้เรื่องนี้ ยังแก้คดีได้ไหม\""],
    "pattern-game.html": ["ได้กฎแล้วอย่าเพิ่งเชื่อคู่แรก ลองใช้กฎนั้นกับทุกตัวในลำดับก่อน"],
    "flowchart-game.html": ["ก่อนกดรัน ลองเอาค่าทดสอบไล่เดินตามผังในใจทีละช่องดูก่อน"],
    "debug-game.html": ["เริ่มจากอาการก่อน ดูว่าค่าที่เซนเซอร์อ่านได้ถูกไหม ถ้าค่าถูก บั๊กมักอยู่หลังจากนั้น"],
    "kamome-game.html": ["ซ้ายกับขวาให้นับจากด้านที่เราหันอยู่นะ ถ้าเห็นคำสั่งซ้ำกันหลายครั้ง ลองใช้บล็อกวนซ้ำดู"],
    "inventor-game.html": ["ก่อนหยิบอุปกรณ์ ลองถามว่าใครเป็นคนใช้ แล้วเขาจะเห็นหรือได้ยินมันไหม"],
    "arduino-lab.html": ["สังเกตค่าที่อยู่ตรงขอบพอดี เช่น 500 กับ < หรือ <= ให้ผลต่างกันนะ"],
    "unit2-4-1-automatic-lighting.html": ["ค่า LDR ยิ่งมืดยิ่งน้อย ดังนั้นไฟควรติดเมื่อค่าแสง \"น้อยกว่า\" ค่าที่ตั้งไว้"],
    "unit3-step1-identify-problem.html": ["ขอบเขตที่ดีทำให้โครงงานเสร็จทันเวลา อย่าตั้งเป้าใหญ่เกินกว่าที่ทำได้"],
    "unit3-step3-design-solution.html": ["ลองคิดอย่างน้อย 2 ทางเลือก แล้วให้คะแนนด้วยเกณฑ์เดียวกันก่อนตัดสินใจ"],
    "unit3-step5-test-improve.html": ["ทดสอบหลาย ๆ กรณี รวมถึงกรณีขอบ แล้วจดผลลงตาราง จะเขียนบทที่ 4 ได้ง่ายขึ้นมาก"],
    "unit3-1-problem-scope.html": ["ขอบเขตที่ดีทำให้โครงงานเสร็จทันเวลา อย่าตั้งเป้าใหญ่เกินกว่าที่ทำได้ใน 6 สัปดาห์"],
    "unit3-4-testing-report.html": ["ทดสอบหลาย ๆ กรณี รวมถึงกรณีขอบ แล้วจดผลลงตาราง จะเขียนบทที่ 4 ได้ง่ายขึ้นมาก"],
    "my-progress.html": ["ดูช่อง “สิ่งที่ควรทำต่อ” ก่อน แล้วเริ่มจากข้อแรกได้เลย"],
    "gallery.html": ["ดูผลงานรุ่นพี่และเพื่อน ๆ แล้วลองคิดว่าจะต่อยอดให้ดีขึ้นได้อย่างไร"],
    "certificate.html": ["เกียรติบัตรจะขึ้นเมื่อครูบันทึกว่าเรานำเสนอโครงงานแล้ว"]
  };
  const GENERIC = ["อ่านเนื้อหาให้ครบแล้วทำแบบประเมินท้ายบท ผ่านแล้วจะได้ +100 XP", "ติดตรงไหน กดปุ่ม AI มุมขวาล่างเพื่อถามได้เลย"];

  let bubbleTimer = null;
  function say(html, opts) {
    const o = opts || {};
    let box = document.getElementById("bit-buddy");
    if (!box) {
      box = document.createElement("div");
      box.id = "bit-buddy";
      box.className = "bit-buddy";
      box.innerHTML = `<button type="button" class="bit-avatar" aria-label="Kamome ผู้ช่วย">${BIT_SVG}</button>
        <div class="bit-bubble" role="status" aria-live="polite"><button type="button" class="bit-close" aria-label="ปิด">×</button><div class="bit-text"></div></div>`;
      document.body.appendChild(box);
      box.querySelector(".bit-close").addEventListener("click", () => {
        box.classList.remove("talking");
        try { sessionStorage.setItem(BUDDY_HIDE_KEY, "1"); } catch (_) {}
      });
      box.querySelector(".bit-avatar").addEventListener("click", () => {
        const tips = (TIPS[fileName()] || []).concat(GENERIC);
        say(esc(tips[(Math.random() * tips.length) | 0]), { force: true });
      });
    }
    let hidden = false;
    try { hidden = sessionStorage.getItem(BUDDY_HIDE_KEY) === "1"; } catch (_) {}
    if (hidden && !o.force) { box.classList.remove("talking"); return; }
    box.querySelector(".bit-text").innerHTML = html;
    box.classList.toggle("cheer", Boolean(o.cheer));
    box.classList.add("talking");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => box.classList.remove("talking", "cheer"), o.ms || 9000);
  }

  function greet() {
    const file = fileName();
    if (file === "login.html" || file === "privacy.html") return;
    const st = student();
    const t = teacher();
    const name = st ? firstName(st.name) : t ? "คุณครู" : "";
    if (file === "index.html") {
      if (st) {
        const next = window.CTQuest && window.CTQuest.next && window.CTQuest.next();
        say(`สวัสดี <b>${esc(name)}</b>! 👋 ${next ? `วันนี้ไปต่อที่ <b>${esc(next)}</b> กันนะ` : "ผ่านทุกด่านที่เปิดอยู่แล้ว เก่งมาก!"}`);
      } else if (t) {
        say(`สวัสดีค่ะ <b>คุณครู</b> 👋 นักเรียนจะเห็นแผนที่ภารกิจและแบดจ์ของตัวเองหลังเข้าสู่ระบบ`);
      } else {
        say("สวัสดี! เราชื่อ <b>Kamome</b> นกนางนวลผู้นำบทเรียน 🐦 เข้าสู่ระบบด้วยบัญชีโรงเรียนก่อน แล้วไปเก็บ XP ด้วยกันนะ");
      }
      return;
    }
    if (!st && !t) return;
    const tips = TIPS[file] || GENERIC;
    if (!tips.length) return;
    setTimeout(() => say(`${name ? esc(name) + " " : ""}💡 ${esc(tips[0])}`), 1200);
  }

  function celebrate(text) {
    confetti();
    say(`🎉 ${text}`, { cheer: true, force: true, ms: 6000 });
  }

  /* ห่อฟังก์ชันบันทึกคะแนน เพื่อฉลองเมื่อเพิ่งผ่านครั้งแรก */
  function hookStore() {
    const S = window.StudentStore;
    if (!S || S.__ctHooked) return;
    S.__ctHooked = true;
    const origCheck = S.recordChecklistQuiz;
    S.recordChecklistQuiz = function (itemId, score, total) {
      const before = S.getActiveStudent();
      const was = Boolean(before && before.checklist && before.checklist[itemId] && before.checklist[itemId].passed);
      const res = origCheck.apply(this, arguments);
      const after = S.getActiveStudent();
      if (!was && after && after.checklist && after.checklist[itemId] && after.checklist[itemId].passed) {
        celebrate(`ผ่านบทนี้แล้ว! ได้ +100 XP ${score >= total ? "แถมได้คะแนนเต็มด้วย" : ""}`);
      }
      return res;
    };
    const origUnit = S.recordUnitQuiz;
    S.recordUnitQuiz = function (unitId, score, total) {
      const before = S.getActiveStudent();
      const was = Boolean(before && before.unitQuiz && before.unitQuiz[unitId] && before.unitQuiz[unitId].passed);
      const res = origUnit.apply(this, arguments);
      const after = S.getActiveStudent();
      if (!was && after && after.unitQuiz && after.unitQuiz[unitId] && after.unitQuiz[unitId].passed) {
        celebrate(`ผ่านแบบทดสอบท้ายหน่วยแล้ว! ได้ +150 XP และแบดจ์พิชิตหน่วย 🏆`);
      }
      return res;
    };
  }

  /* ---------------- (8) เมนูด้านล่างจอสำหรับมือถือ ---------------- */
  function mobileNav() {
    if (document.getElementById("ct-bottom-nav")) return;
    const file = fileName();
    const st = student();
    const t = teacher();
    const nav = document.createElement("nav");
    nav.id = "ct-bottom-nav";
    nav.className = "bottom-nav";
    nav.setAttribute("aria-label", "เมนูด้านล่าง");
    const item = (href, icon, label, active, id) =>
      `<a href="${href}" class="bn-item ${active ? "active" : ""}" ${id ? `id="${id}"` : ""}><span class="bn-icon" aria-hidden="true">${icon}</span><span>${label}</span></a>`;
    nav.innerHTML =
      item("index.html", "🏠", "หน้าหลัก", file === "index.html" && location.hash !== "#quest") +
      `<button type="button" class="bn-item" id="bn-menu"><span class="bn-icon" aria-hidden="true">📚</span><span>บทเรียน</span></button>` +
      item("index.html#quest", "🗺️", "ภารกิจ", file === "index.html" && location.hash === "#quest") +
      item("arduino-lab.html", "🔬", "ทดลอง", file === "arduino-lab.html") +
      item(st ? "my-progress.html" : t ? "index.html#learning-records" : "login.html", st || t ? "👤" : "🔑", st || t ? "ของฉัน" : "เข้าระบบ", file === "login.html" || file === "my-progress.html");
    document.body.appendChild(nav);
    document.body.classList.add("has-bottom-nav");
    nav.querySelector("#bn-menu").addEventListener("click", () => {
      const b = document.getElementById("mobile-menu-btn");
      if (b) b.click();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    hookStore();
    mobileNav();
    setTimeout(greet, 600);
  });
  window.addEventListener("ct:celebrate", (e) => celebrate((e.detail && e.detail.text) || "เยี่ยมมาก!"));
  window.CTBuddy = { say, confetti, celebrate, svg: BIT_SVG };
})();
