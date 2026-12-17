/* ==========================================================================
   (6) เกียรติบัตรออนไลน์ ผู้ร่วมนำเสนอผลงานโครงงาน หน่วยที่ 3
   - ครูใส่อีเมลนักเรียน + ชื่อโครงงาน + วันที่นำเสนอ ในแท็บ Certificates
   - นักเรียนที่เข้าสู่ระบบเห็นเกียรติบัตรของตนเอง พิมพ์/บันทึกเป็น PDF ได้
   - ?no=CTM4-P-0001 ตรวจสอบความถูกต้องของเกียรติบัตร
   ========================================================================== */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function thaiDate(iso) {
    const d = iso ? new Date(iso) : null;
    if (!d || isNaN(d.getTime())) return String(iso || "");
    return d.toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" });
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
  function verifyUrl(no) {
    return location.origin + location.pathname + "?no=" + encodeURIComponent(no);
  }

  function signBlock(name, title) {
    return `<div class="cert-sign">
          <div class="cert-sign-line"></div>
          <div class="cert-sign-name">${name ? "(" + esc(name) + ")" : "(.................................................)"}</div>
          <div class="cert-sign-title">${esc(title || "")}</div>
        </div>`;
  }

  function certHTML(c) {
    const s = c.settings || {};
    const termLine = [s.term ? "ภาคเรียนที่ " + s.term : "", s.year ? "ปีการศึกษา " + s.year : ""].filter(Boolean).join(" ");
    return `<article class="cert-paper" aria-label="เกียรติบัตร ${esc(c.name)}">
      <div class="cert-border">
        <img class="cert-logo" src="assets/images/school-logo.png" alt="ตราโรงเรียน" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'cert-seal',textContent:'🏅'}))">
        <div class="cert-school">${esc(s.school || "")}</div>
        <h2 class="cert-title">เกียรติบัตร</h2>
        <div class="cert-line">ฉบับนี้ให้ไว้เพื่อแสดงว่า</div>
        <div class="cert-name">${esc(c.name)}</div>
        <div class="cert-meta">นักเรียนชั้นมัธยมศึกษาปีที่ ${esc(String(c.room || "").replace(/^ม\.?/, ""))}${c.no ? " เลขที่ " + esc(c.no) : ""}</div>
        <div class="cert-line">ได้ร่วมนำเสนอผลงานโครงงาน เรื่อง</div>
        <div class="cert-project">“${esc(c.project || "-")}”</div>
        ${c.members ? `<div class="cert-meta">ร่วมกับ ${esc(c.members)}</div>` : ""}
        ${s.event ? `<div class="cert-line">ในกิจกรรม “${esc(s.event)}”${termLine ? " " + esc(termLine) : ""}</div>` : termLine ? `<div class="cert-line">${esc(termLine)}</div>` : ""}
        <div class="cert-line">ขอให้มีความมุ่งมั่นในการสร้างสรรค์นวัตกรรมเพื่อแก้ปัญหาต่อไป</div>
        <div class="cert-date">ให้ไว้ ณ วันที่ ${esc(thaiDate(c.date))}</div>
        <div class="cert-signs">
          ${signBlock(s.signer, s.signerTitle || "ครูผู้สอน")}
          ${s.signer2 || s.signerTitle2 ? signBlock(s.signer2, s.signerTitle2) : ""}
        </div>
        <div class="cert-foot">เลขที่ ${esc(c.certNo)} · ตรวจสอบได้ที่ ${esc(verifyUrl(c.certNo))}</div>
      </div>
    </article>`;
  }

  async function init() {
    const host = document.getElementById("cert-app");
    if (!host) return;
    const S = window.SheetsSync;
    const params = new URLSearchParams(location.search);
    const no = params.get("no");

    if (no) {
      host.innerHTML = `<p class="cert-status">กำลังตรวจสอบเกียรติบัตรเลขที่ ${esc(no)}…</p>`;
      const r = S && (await S.apiGet("verifyCert", { no }));
      if (r && r.found) {
        host.innerHTML = `<div class="cert-verified">✅ เกียรติบัตรเลขที่ <b>${esc(no)}</b> ออกโดยระบบจริง เป็นของ <b>${esc(r.certificate.name)}</b></div>
          <div class="cert-actions no-print"><button type="button" class="btn btn-primary" onclick="window.print()">🖨️ พิมพ์ / บันทึกเป็น PDF</button></div>
          ${certHTML(r.certificate)}`;
      } else {
        host.innerHTML = `<div class="cert-empty">❌ ไม่พบเกียรติบัตรเลขที่ ${esc(no)} ในระบบ</div>`;
      }
      return;
    }

    const st = student();
    const t = teacher();
    if (!st) {
      host.innerHTML = t
        ? `<div class="cert-teacher">
            <h3>👩‍🏫 วิธีออกเกียรติบัตร (สำหรับครู)</h3>
            <ol>
              <li>เปิดชีต data-CT-M4 แล้วไปที่แท็บ <b>Certificates</b> (ระบบสร้างให้แล้ว)</li>
              <li>หนึ่งแถวต่อนักเรียนหนึ่งคน ให้ใส่ <b>อีเมลนักเรียน</b> · <b>ชื่อโครงงาน</b> · <b>วันที่นำเสนอ</b> ส่วนสมาชิกกลุ่มจะใส่หรือไม่ก็ได้</li>
              <li>แก้ชื่อกิจกรรม ภาคเรียน ปีการศึกษา และผู้ลงนาม (ใส่ได้ 2 คน เช่น ครูผู้สอนกับผู้อำนวยการ) ได้ที่แท็บ <b>Certificate_Settings</b> เปลี่ยนเมื่อไรก็ได้ เกียรติบัตรทุกใบจะเปลี่ยนตาม</li>
              <li>นักเรียนเข้าสู่ระบบแล้วเปิดหน้านี้ จะเห็นเกียรติบัตรของตัวเองทันที และพิมพ์หรือบันทึกเป็น PDF ได้</li>
            </ol>
            <p class="cert-hint">เลขที่เกียรติบัตร (CTM4-P-xxxx) ตั้งตามแถวในชีต จึงไม่ควรลบหรือสลับแถวหลังจากออกเกียรติบัตรไปแล้ว ถ้าจะยกเลิก ให้ลบเฉพาะอีเมลออก</p>
          </div>
          <h3 class="cert-sample-h">ตัวอย่างเกียรติบัตร</h3>
          ${certHTML({ certNo: "CTM4-P-0000", name: "ด.ญ.ตัวอย่าง ตั้งใจเรียน", room: "4/12", no: "1", project: "ระบบรดน้ำผักอัตโนมัติด้วยเซนเซอร์ความชื้นในดิน", date: new Date().toISOString(), members: "", settings: (await loadSettings(S)) })}`
        : `<div class="cert-empty">กรุณาเข้าสู่ระบบด้วยบัญชีโรงเรียนก่อน <a class="btn btn-primary btn-sm" href="login.html?next=certificate.html">เข้าสู่ระบบ</a></div>`;
      return;
    }

    host.innerHTML = `<p class="cert-status">กำลังค้นหาเกียรติบัตรของ ${esc(st.name)}…</p>`;
    const r = S && (await S.apiGet("certificate", { email: st.email }));
    if (!r || !r.ok) {
      host.innerHTML = `<div class="cert-empty">ยังเชื่อมต่อระบบเกียรติบัตรไม่ได้ ลองใหม่อีกครั้งภายหลัง หรือแจ้งครูผู้สอน</div>`;
      return;
    }
    if (!r.certificates.length) {
      host.innerHTML = `<div class="cert-empty">
        <div class="cert-empty-icon">🎓</div>
        <b>ยังไม่มีเกียรติบัตร</b><br>เกียรติบัตรจะขึ้นที่นี่หลังจากเรานำเสนอผลงานโครงงานในหน่วยที่ 3 และครูบันทึกรายชื่อแล้ว</div>`;
      return;
    }
    host.innerHTML = `<div class="cert-actions no-print">
        <span>🎉 ยินดีด้วย! มีเกียรติบัตร ${r.certificates.length} ใบ</span>
        <button type="button" class="btn btn-primary" onclick="window.print()">🖨️ พิมพ์ / บันทึกเป็น PDF</button></div>
      ${r.certificates.map((c) => certHTML(Object.assign({ settings: r.settings }, c, { settings: c.settings || r.settings }))).join("")}`;
    if (window.CTBuddy) window.CTBuddy.celebrate("ยินดีด้วยกับเกียรติบัตรผู้นำเสนอโครงงาน!");
  }

  async function loadSettings(S) {
    const r = S && (await S.apiGet("certificate", { email: "" }));
    return (r && r.settings) || { school: "โรงเรียนหาดใหญ่วิทยาลัย", event: "เปิดโลกเทคโนโลยี", term: "2", year: "2569", signer: "", signerTitle: "ครูผู้สอน", signer2: "", signerTitle2: "" };
  }

  document.addEventListener("DOMContentLoaded", init);
})();
