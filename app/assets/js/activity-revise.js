/* ==========================================================================
   CT-M4 (แอปรวม) — หน้าแก้ไขงานตามคำแนะนำของครู (activity-revise.html?act=2.2#1)
   ครูสั่ง 2026-12-18: นักเรียนแก้เฉพาะขั้นที่ครูระบุ แก้ได้ไม่เกิน 2 ครั้ง ใช้คะแนนล่าสุด
   ระบบเก็บคำตอบเดิม/คำตอบใหม่ไว้ในแท็บ Activity_Revisions และนับรอบใน Activity_Revise
   ========================================================================== */
(function () {
  "use strict";
  const PARTS = {
    step1: { name: "ขั้นที่ 1 ระบุปัญหาและวิเคราะห์ (IPO + เงื่อนไข)", max: 2000 },
    step2: { name: "ขั้นที่ 2 สืบค้นข้อมูลและอุปกรณ์", max: 2500 },
    step3: { name: "ขั้นที่ 3 ออกแบบและวางแผน (อัลกอริทึม)", max: 1200 },
    step4: { name: "ขั้นที่ 4 สร้างและทดสอบในโปรแกรมจำลอง", max: 800 },
    conclusion: { name: "บทสรุป", max: 1000 }
  };
  const PARTS2 = {
    part2: { name: "ขั้นที่ 4 ผลการทดสอบวงจรจริง", max: 800 },
    extraTest: { name: "ขั้นที่ 5 ทดสอบเพิ่มเติมและการปรับปรุง", max: 1100 },
    reflect: { name: "ขั้นที่ 5 สะท้อนคิด", max: 2000 },
    ideas: { name: "แนวคิดต่อยอดสู่โครงงาน", max: 1100 },
    challenge: { name: "โจทย์ท้าทาย", max: 1100 }
  };
  const ACTS = {
    "2.1#2": { title: "กิจกรรม 2.1#2 ระบบไฟส่องสว่างอัตโนมัติ (วงจรจริง)", back: "unit2-4-1-automatic-lighting.html", crumb: "2.4.1 ระบบไฟส่องสว่างอัตโนมัติ" },
    "2.2#2": { title: "กิจกรรม 2.2#2 ระบบแจ้งเตือนอุณหภูมิห้องเรียน (วงจรจริง)", back: "unit2-4-2-temperature-alert.html", crumb: "2.4.2 ระบบแจ้งเตือนอุณหภูมิห้องเรียน" },
    "2.3#2": { title: "กิจกรรม 2.3#2 ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย (วงจรจริง)", back: "unit2-4-3-danger-zone-alert.html", crumb: "2.4.3 ระบบแจ้งเตือนพื้นที่อันตราย" },
    "2.4#2": { title: "กิจกรรม 2.4#2 ระบบช่วยจอดรถในพื้นที่จำกัด (วงจรจริง)", back: "unit2-4-4-parking-assist.html", crumb: "2.4.4 ระบบช่วยจอดรถ" },
    "2.1#1": { title: "กิจกรรม 2.1#1 ระบบไฟส่องสว่างอัตโนมัติ", back: "unit2-4-1-automatic-lighting.html", crumb: "2.4.1 ระบบไฟส่องสว่างอัตโนมัติ" },
    "2.2#1": { title: "กิจกรรม 2.2#1 ระบบแจ้งเตือนอุณหภูมิห้องเรียน", back: "unit2-4-2-temperature-alert.html", crumb: "2.4.2 ระบบแจ้งเตือนอุณหภูมิห้องเรียน" },
    "2.3#1": { title: "กิจกรรม 2.3#1 ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย", back: "unit2-4-3-danger-zone-alert.html", crumb: "2.4.3 ระบบแจ้งเตือนพื้นที่อันตราย" },
    "2.4#1": { title: "กิจกรรม 2.4#1 ระบบช่วยจอดรถในพื้นที่จำกัด", back: "unit2-4-4-parking-assist.html", crumb: "2.4.4 ระบบช่วยจอดรถ" }
  };
  const ERR = {
    no_revise_request: "ตอนนี้ครูยังไม่ได้ส่งงานนี้กลับให้แก้ไข หรือคุณส่งงานที่แก้แล้ว",
    max_revisions: "งานนี้แก้ครบ 2 ครั้งแล้ว ไม่สามารถแก้เพิ่มได้",
    nothing_changed: "ยังไม่มีขั้นใดที่แก้ไขจากคำตอบเดิม",
    email_mismatch: "บัญชีที่ลงชื่อเข้าใช้ไม่ตรงกับเจ้าของงาน",
    not_logged_in: "กรุณาลงชื่อเข้าใช้ก่อน",
    network_error: "เชื่อมต่อระบบไม่ได้ ลองใหม่อีกครั้ง"
  };

  const root = document.getElementById("rv-root");
  const act = new URLSearchParams(location.search).get("act") || "";
  const info = ACTS[act];
  if (/#2$/.test(act)) Object.keys(PARTS).forEach((k) => delete PARTS[k]), Object.assign(PARTS, PARTS2);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();
  let pasted = { n: 0, fields: [] };

  function msg(text, kind) {
    root.textContent = "";
    const p = el("div", "rv-note " + (kind || ""), text);
    root.appendChild(p);
    if (info) { const a = el("a", "btn btn-secondary", "← กลับหน้ากิจกรรม"); a.href = info.back; a.style.marginTop = ".8rem"; root.appendChild(a); }
  }

  function gibberish(t) {
    if (window.AnswerGuard && AnswerGuard.gibberish) return AnswerGuard.gibberish(t);
    t = String(t || "").replace(/\s/g, "");
    return /(.)\1{4,}/.test(t) || /(.{2,6})\1{3,}/.test(t);
  }
  function problem(k, v, old) {
    const t = v.trim(), lim = PARTS[k].max;
    if (!t) return "ยังไม่ได้ตอบ";
    if (v.length > lim) return "ยาวเกิน " + lim + " ตัวอักษร ให้สรุปด้วยคำพูดของตนเอง";
    if (norm(t) === norm(old)) return "ยังไม่ได้แก้ไขจากคำตอบเดิม";
    if (t.length < 15) return "คำตอบสั้นเกินไป ให้อธิบายเพิ่ม";
    if (gibberish(t)) return "ดูเหมือนพิมพ์ตัวอักษรมั่ว ให้ตอบเป็นประโยคที่มีความหมาย";
    if (/\$\\|\\(ge|le|times)\b|```|\*\*|^#{1,3} /m.test(t)) return "มีสัญลักษณ์ที่ติดมาจาก AI/เว็บ (เช่น ** ## $) ให้ลบออก";
    return "";
  }

  function render(d) {
    const rv = d.revise || {}, pend = rv.pending;
    root.textContent = "";
    if (!pend) {
      msg(rv.used >= (rv.max || 2) ? ERR.max_revisions : (rv.used ? "ส่งงานที่แก้ไขแล้ว (" + rv.used + " ครั้ง) รอครูตรวจอีกครั้ง" : ERR.no_revise_request), rv.used ? "ok" : "");
      return;
    }
    const head = el("div", "rv-card rv-head");
    head.appendChild(el("h2", "", info.title));
    head.appendChild(el("p", "", "การแก้ไขครั้งที่ " + pend.round + " จาก " + (rv.max || 2) + " · ส่งงานล่าสุดเมื่อ " + (d.at ? new Date(d.at).toLocaleString("th-TH") : "-")));
    if (pend.note) { const n = el("div", "rv-teacher"); n.appendChild(el("b", "", "💬 คำแนะนำจากครู")); n.appendChild(el("div", "", pend.note)); head.appendChild(n); }
    if (pend.round >= (rv.max || 2)) head.appendChild(el("p", "rv-warn", "⚠️ ครั้งนี้เป็นการแก้ไขครั้งสุดท้าย ตรวจให้เรียบร้อยก่อนส่ง"));
    root.appendChild(head);

    const boxes = {};
    pend.parts.filter((k) => PARTS[k]).forEach(function (k) {
      const old = (d.fields && d.fields[k]) || "";
      const card = el("div", "rv-card");
      card.appendChild(el("h3", "", PARTS[k].name));
      const det = el("details", "rv-old");
      det.open = true;
      det.appendChild(el("summary", "", "คำตอบเดิม (อ่านอย่างเดียว)"));
      det.appendChild(el("pre", "", old || "(ว่าง)"));
      card.appendChild(det);
      const lab = el("label", "rv-label", "คำตอบที่แก้ไขแล้ว");
      lab.htmlFor = "rv-" + k;
      card.appendChild(lab);
      const ta = el("textarea", "rv-input");
      ta.id = "rv-" + k;
      ta.rows = Math.min(14, Math.max(5, old.split("\n").length + 1));
      ta.value = old;
      const line = el("div", "rv-line");
      const upd = () => {
        const p = problem(k, ta.value, old);
        line.textContent = ta.value.length + "/" + PARTS[k].max + " ตัวอักษร" + (p ? " · " + p : " · พร้อมส่ง ✓");
        line.classList.toggle("bad", !!p);
      };
      ta.addEventListener("input", function () { upd(); out.textContent = ""; });
      ta.addEventListener("paste", function (e) {
        const t = (e.clipboardData && e.clipboardData.getData("text")) || "";
        if (t.length >= 120) { pasted.n++; if (!pasted.fields.includes(k)) pasted.fields.push(k); line.textContent = "วางข้อความยาว ระบบบันทึกไว้ให้ครูทราบ ให้สรุปด้วยคำพูดของตนเอง"; }
      });
      card.appendChild(ta);
      card.appendChild(line);
      upd();
      root.appendChild(card);
      boxes[k] = { ta, old };
    });

    const bar = el("div", "rv-card rv-send");
    const btn = el("button", "btn btn-primary", "ส่งงานที่แก้ไขให้ครูตรวจ");
    btn.type = "button";
    const out = el("div", "rv-out");
    bar.appendChild(btn);
    bar.appendChild(out);
    root.appendChild(bar);

    btn.addEventListener("click", async function () {
      const bad = Object.keys(boxes).map((k) => [k, problem(k, boxes[k].ta.value, boxes[k].old)]).filter((x) => x[1]);
      if (bad.length) {
        out.className = "rv-out bad";
        out.textContent = "ยังส่งไม่ได้: " + bad.map((x) => PARTS[x[0]].name.split(" ").slice(0, 2).join(" ") + " (" + x[1] + ")").join(", ");
        boxes[bad[0][0]].ta.focus();
        return;
      }
      if (!confirm("ยืนยันส่งงานที่แก้ไข (ครั้งที่ " + pend.round + " จาก " + (rv.max || 2) + ")?")) return;
      btn.disabled = true;
      out.className = "rv-out";
      out.textContent = "กำลังส่ง…";
      const parts = {};
      Object.keys(boxes).forEach((k) => { parts[k] = boxes[k].ta.value.trim(); });
      const r = await ActivitySync.submitRevision(act, parts, JSON.stringify({ v: 1, revise: true, paste: pasted }));
      if (r && r.ok) {
        msg("✅ ส่งงานที่แก้ไขแล้ว (ครั้งที่ " + (r.round || pend.round) + ") ระบบบันทึกการปรับปรุงไว้ และจะตรวจใหม่อัตโนมัติ จากนั้นครูยืนยันคะแนน (ใช้คะแนนครั้งล่าสุด)", "ok");
      } else {
        btn.disabled = false;
        out.className = "rv-out bad";
        out.textContent = ERR[(r && r.error) || ""] || ("ส่งไม่สำเร็จ: " + ((r && r.error) || "ไม่ทราบสาเหตุ"));
      }
    });
  }

  async function start() {
    if (!info) { msg("ไม่พบกิจกรรมที่ต้องแก้ไข"); return; }
    document.getElementById("rv-title").textContent = "✏️ แก้ไขงาน · " + info.title;
    const c = document.getElementById("rv-back-crumb");
    if (c) { c.href = info.back; c.textContent = info.crumb; }
    if (!window.ActivitySync || !ActivitySync.getUser()) { msg("กรุณาลงชื่อเข้าใช้ (มุมขวาบน) ก่อนแก้ไขงาน"); return; }
    const d = await ActivitySync.fetchMine(act);
    if (!d || !d.ok) { msg(ERR[(d && d.error) || ""] || "โหลดงานไม่สำเร็จ"); return; }
    if (!d.found) { msg("ยังไม่พบงานที่ส่งในกิจกรรมนี้"); return; }
    render(d);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
