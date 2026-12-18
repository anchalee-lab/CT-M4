/* ==========================================================================
   CT-M4 (แอปรวม) — โครงงานกลุ่ม หน่วยที่ 3 (STEM 6 ขั้น)
   นักเรียน: สร้าง/เข้าร่วมกลุ่มด้วยรหัส, ส่งงานกลุ่ม 5 ชิ้น, Logbook, ประเมินตนเองและเพื่อน
   ครู: ดูความคืบหน้าทุกกลุ่ม อนุมัติ/ให้แก้ไขงานส่ง
   ฝั่งชีต: google-apps-script/Activities.gs (ส่วน "โครงงานกลุ่ม") บนชีตคำตอบกิจกรรม
   ========================================================================== */
(function () {
  "use strict";

  const root = document.getElementById("pt-app");
  if (!root) return;

  const ITEMS = [
    {
      id: "proposal", no: "①", title: "ข้อเสนอโครงร่างโครงงาน", steps: "ขั้นที่ 1–3",
      href: "unit3-step1-identify-problem.html",
      desc: "สรุปผลจากขั้นที่ 1 ระบุปัญหา ขั้นที่ 2 รวบรวมข้อมูลและแนวคิด และขั้นที่ 3 ออกแบบวิธีการแก้ปัญหา ครูต้องอนุมัติก่อน จึงลงมือสร้างชิ้นงานได้",
      groups: [
        ["ขั้นที่ 1 ระบุปัญหา", [
          ["title", "ชื่อโครงงาน", "input", true],
          ["problem", "ปัญหาและที่มา (สรุปจาก 5W1H: ปัญหาอะไร เกิดกับใคร ที่ไหน เมื่อไร เพราะอะไร)", "area", true],
          ["objective", "วัตถุประสงค์ที่วัดผลได้", "area", true],
          ["scope", "ขอบเขต (กลุ่มเป้าหมาย สถานที่ ระยะเวลา อุปกรณ์)", "area", true]
        ]],
        ["ขั้นที่ 2 รวบรวมข้อมูลและแนวคิด", [
          ["knowledge", "ความรู้ที่เกี่ยวข้อง (วิทยาศาสตร์ เทคโนโลยี วิศวกรรม คณิตศาสตร์)", "area", true],
          ["references", "แหล่งอ้างอิงอย่างน้อย 3 แหล่ง (ชื่อเรื่อง ผู้เขียน ปี ลิงก์)", "area", true],
          ["related", "โครงงานที่มีผู้ทำแล้วอย่างน้อย 2 เรื่อง และสิ่งที่กลุ่มเราจะพัฒนาต่อ", "area", false]
        ]],
        ["ขั้นที่ 3 ออกแบบวิธีการแก้ปัญหา", [
          ["options", "ทางเลือกที่พิจารณา และเหตุผลที่เลือกแนวทางนี้", "area", true],
          ["ipo", "แผนภาพ IPO (Input → Process → Output)", "area", true],
          ["algorithm", "รหัสลำลอง หรือลิงก์ภาพผังงาน", "area", true],
          ["circuit_link", "ลิงก์วงจรจำลอง (Wokwi / Tinkercad)", "url", false],
          ["materials", "รายการวัสดุอุปกรณ์ (ชื่อ จำนวน ราคาโดยประมาณ)", "area", true]
        ]]
      ]
    },
    {
      id: "build", no: "②", title: "ชิ้นงาน", steps: "ขั้นที่ 4",
      href: "unit3-step4-plan-build.html",
      desc: "ส่งพร้อมแผนงานและการแบ่งหน้าที่ ส่วน Logbook ให้สมาชิกบันทึกในแท็บ Logbook ทุกครั้งที่ทำงาน (เป็นหลักฐานว่าทุกคนช่วยกันทำ)",
      groups: [
        ["แผนงานและการทำงานของทีม", [
          ["plan", "แผนงานและการแบ่งหน้าที่ (งาน, ผู้รับผิดชอบ, สัปดาห์ที่ทำ)", "area", true]
        ]],
        ["ชิ้นงาน", [
          ["photo_link", "ลิงก์ภาพชิ้นงานที่ทำเสร็จ (Google Drive แชร์ Anyone with the link)", "url", true],
          ["code_link", "ลิงก์โค้ดโปรแกรม หรือโปรเจกต์ Wokwi/Tinkercad", "url", true],
          ["changes", "สิ่งที่เปลี่ยนไปจากแบบในข้อเสนอโครงร่าง และเหตุผล", "area", false]
        ]]
      ]
    },
    {
      id: "clip", no: "③", title: "คลิปสาธิตการทำงานของชิ้นงาน", steps: "ขั้นที่ 5–6",
      href: "unit3-step5-test-improve.html",
      desc: "คลิปต้องมีเสียงบรรยายหลักการทำงาน และแสดงการทดสอบอย่างน้อย 3 กรณี (ปกติ, ค่าบนเกณฑ์พอดี, ผิดปกติ) พร้อมเล่าว่าปรับปรุงอะไรไปบ้าง",
      groups: [
        ["คลิป", [
          ["clip_link", "ลิงก์คลิป (Google Drive แชร์ Anyone with the link can view)", "url", true]
        ]],
        ["กรณีทดสอบที่แสดงในคลิป", [
          ["t1", "กรณีที่ 1 กรณีปกติ: ข้อมูลที่ใช้ / ผลที่คาดหวัง / ผลที่เกิดจริง", "area", true],
          ["t2", "กรณีที่ 2 ค่าบนเกณฑ์พอดี (กรณีขอบเขต): ข้อมูลที่ใช้ / ผลที่คาดหวัง / ผลที่เกิดจริง", "area", true],
          ["t3", "กรณีที่ 3 ค่าผิดปกติหรือสถานการณ์ผิดพลาด: ข้อมูลที่ใช้ / ผลที่คาดหวัง / ผลที่เกิดจริง", "area", true],
          ["improve", "สิ่งที่ปรับปรุงหลังทดสอบ (ก่อนแก้ → หลังแก้ → ผล)", "area", true]
        ]],
        ["ตรวจก่อนส่ง", [
          ["chk_voice", "คลิปมีเสียงบรรยายหลักการทำงาน", "check", true],
          ["chk_cases", "คลิปแสดงการทดสอบครบ 3 กรณีข้างต้น", "check", true],
          ["chk_share", "ตั้งค่าแชร์ลิงก์เป็น Anyone with the link can view แล้ว", "check", true]
        ]]
      ]
    },
    {
      id: "report", no: "④", title: "รายงานโครงงาน 5 บท", steps: "ขั้นที่ 6",
      href: "unit3-step6-present.html#s6-1",
      desc: "เรียบเรียงจากผลงานทุกขั้น บทที่ 4 ต้องมีตารางผลการทดสอบ และเปรียบเทียบผลก่อนกับหลังปรับปรุง",
      groups: [
        ["ไฟล์รายงาน", [
          ["report_link", "ลิงก์ไฟล์รายงาน (Google Docs / Drive)", "url", true]
        ]],
        ["ตรวจความครบถ้วน", [
          ["chk_ch1", "บทที่ 1 บทนำ: ที่มา วัตถุประสงค์ ขอบเขต ประโยชน์", "check", true],
          ["chk_ch2", "บทที่ 2 เอกสารที่เกี่ยวข้อง พร้อมแหล่งอ้างอิง", "check", true],
          ["chk_ch3", "บทที่ 3 วิธีดำเนินงาน: อุปกรณ์ แผนภาพวงจร อัลกอริทึม/ผังงาน วิธีทดสอบ", "check", true],
          ["chk_ch4", "บทที่ 4 ผลการดำเนินงาน: ตารางทดสอบ และผลก่อน/หลังปรับปรุง", "check", true],
          ["chk_ch5", "บทที่ 5 สรุป อภิปรายผล ปัญหาที่พบ และข้อเสนอแนะ", "check", true]
        ]]
      ]
    },
    {
      id: "expo", no: "⑤", title: "นำเสนอในนิทรรศการโครงงานเทคโนโลยี", steps: "ขั้นที่ 6",
      href: "unit3-step6-present.html#s6-2",
      desc: "ส่งสื่อที่ใช้นำเสนอ เมื่อครูยืนยันว่ากลุ่มนำเสนอแล้ว สมาชิกจะได้รับเกียรติบัตรผู้นำเสนอโครงงาน",
      groups: [
        ["การนำเสนอ", [
          ["expo_date", "วันที่นำเสนอ", "date", true],
          ["media_link", "ลิงก์โปสเตอร์หรือสไลด์ที่ใช้นำเสนอ", "url", true],
          ["photo_link", "ลิงก์ภาพบรรยากาศการนำเสนอ (ถ้ามี)", "url", false],
          ["feedback", "ข้อเสนอแนะที่ได้รับจากผู้ชม และสิ่งที่กลุ่มจะพัฒนาต่อ", "area", false]
        ]]
      ]
    }
  ];
  const ROLES = ["ผู้ประสานงาน (หัวหน้ากลุ่ม)", "ผู้ออกแบบวงจร", "ผู้เขียนโปรแกรม", "ผู้ทดสอบและบันทึกผล", "ผู้จัดทำรายงาน", "ผู้นำเสนอ"];
  const CRITERIA = [
    ["responsibility", "ความรับผิดชอบต่อหน้าที่"],
    ["participation", "การมีส่วนร่วมและช่วยเหลือทีม"],
    ["communication", "การสื่อสารและรับฟังความคิดเห็น"],
    ["quality", "คุณภาพงานในส่วนที่รับผิดชอบ"]
  ];
  const STATUS = {
    "": ["ยังไม่ส่ง", "st-none"],
    draft: ["บันทึกร่างแล้ว", "st-draft"],
    submitted: ["ส่งแล้ว รอครูตรวจ", "st-wait"],
    approved: ["ผ่าน / อนุมัติแล้ว", "st-ok"],
    revise: ["ครูให้แก้ไข", "st-fix"]
  };
  const ERR = {
    not_verified: "ระบบยืนยันตัวตนไม่ได้ กรุณาออกจากระบบแล้วลงชื่อเข้าใช้ใหม่",
    already_in_group: "คุณอยู่ในกลุ่มแล้ว",
    no_group: "ไม่พบกลุ่มรหัสนี้ ตรวจรหัสอีกครั้ง",
    other_room: "กลุ่มนี้เป็นของห้องอื่น เข้าร่วมได้เฉพาะกลุ่มในห้องเดียวกัน",
    group_full: "กลุ่มนี้มีสมาชิกครบ 4 คนแล้ว",
    group_full_3: "กลุ่มนี้มีสมาชิกครบ 3 คนแล้ว (รับคนที่ 4 ได้เฉพาะเมื่อในห้องเหลือคนที่ยังไม่มีกลุ่มเพียง 1–2 คน)",
    join_existing: "ในห้องเหลือคนที่ยังไม่มีกลุ่มไม่ถึง 3 คน ตั้งกลุ่มใหม่ไม่ได้ ให้ขอรหัสจากกลุ่มที่มี 3 คนแล้วเข้าร่วมเป็นคนที่ 4",
    locked_after_approval: "ครูอนุมัติข้อเสนอโครงร่างแล้ว ออกจากกลุ่มเองไม่ได้ แจ้งครูหากต้องย้ายกลุ่ม",
    proposal_not_approved: "ต้องรอครูอนุมัติข้อเสนอโครงร่างก่อน",
    already_approved: "งานชิ้นนี้ครูอนุมัติแล้ว แก้ไขไม่ได้",
    too_few_members: "กลุ่มต้องมีสมาชิกครบ 3 คนก่อนส่งงาน",
    empty_log: "กรอก \"สิ่งที่ทำวันนี้\" ก่อนบันทึก",
    teacher_only: "สิทธิ์ครูหมดอายุ (ทุก 1 ชั่วโมง) กรุณาออกจากระบบแล้วลงชื่อเข้าใช้ด้วย Google ใหม่",
    unknown_action: "สคริปต์ในชีตยังเป็นรุ่นเก่า ครูต้องวาง Activities.gs รุ่นใหม่แล้ว Deploy เป็น New version",
    network_error: "เชื่อมต่อชีตไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่",
    not_configured: "ยังไม่ได้ตั้งค่า URL สคริปต์รับคำตอบ"
  };

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const fmt = (iso) => { try { return iso ? new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : ""; } catch (e) { return iso; } };
  const AS = () => window.ActivitySync;

  let state = { group: null, tab: "team", loading: true, error: "", teacher: null, all: null, room: "", openCode: "" };

  /* ---------- เรียกสคริปต์ ---------- */
  async function api(method, params) {
    const sync = AS();
    if (!sync || !sync.isConfigured()) return { ok: false, error: "not_configured" };
    try {
      let r;
      if (method === "GET") {
        r = await fetch(sync.url() + "?" + new URLSearchParams(params).toString());
      } else {
        r = await fetch(sync.url(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(params) });
      }
      const d = await r.json();
      return d || { ok: false, error: "server_error" };
    } catch (e) {
      return { ok: false, error: "network_error" };
    }
  }
  function me() {
    const u = AS() && AS().getUser();
    return u ? { id: u.id, email: u.email, room: u.room, no: u.no, name: u.name } : null;
  }
  function errMsg(d) { return ERR[d && d.error] || ("เกิดข้อผิดพลาด: " + ((d && d.error) || "ไม่ทราบสาเหตุ")); }
  async function post(action, extra) {
    const d = await api("POST", Object.assign({ action: action, student: me() }, extra || {}));
    if (d.ok) { state.group = d.group; toast("บันทึกลงชีตแล้ว ✔"); }
    else toast(errMsg(d), true);
    render();
    return d;
  }

  function toast(msg, bad) {
    let t = document.getElementById("pt-toast");
    if (!t) { t = document.createElement("div"); t.id = "pt-toast"; document.body.appendChild(t); }
    t.className = "pt-toast" + (bad ? " bad" : "");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(t._h);
    t._h = setTimeout(() => { t.hidden = true; }, 4200);
  }

  /* ---------- นักเรียน ---------- */
  function badge(st) {
    const s = STATUS[st || ""] || STATUS[""];
    return `<span class="pt-badge ${s[1]}">${s[0]}</span>`;
  }

  function viewNoGroup() {
    const u = me();
    return `
      <section class="lesson-block">
        <h2><span class="num-pill">👥</span><span>เริ่มต้น: ตั้งกลุ่มหรือเข้าร่วมกลุ่ม</span></h2>
        <p>โครงงานหน่วยที่ 3 ทำและส่งเป็น <b>กลุ่มละ 3 คน</b> (ห้องเดียวกัน) ให้ <b>หัวหน้ากลุ่ม 1 คน</b> สร้างกลุ่ม แล้วบอก <b>รหัสกลุ่ม</b> ให้เพื่อนอีก 2 คนกรอกเข้าร่วม</p>
        <p class="pt-muted">กลุ่มมี 4 คนได้เฉพาะกรณีที่ในห้องเหลือคนที่ยังไม่มีกลุ่มเพียง 1–2 คน ให้คนที่เหลือเข้าร่วมกลุ่มที่มี 3 คนแล้วเป็นคนที่ 4 (ระบบตรวจให้อัตโนมัติ)</p>
        <p class="pt-muted">คุณคือ ${esc(u.name)} ห้อง ${esc(u.room)} เลขที่ ${esc(u.no)}</p>
        <div class="card-grid-2">
          <form class="pillar-card pt-form" data-form="create">
            <h3>🆕 ฉันเป็นหัวหน้ากลุ่ม</h3>
            <label>ชื่อกลุ่ม<input name="groupName" required maxlength="60" placeholder="เช่น ทีมรักษ์โลก"></label>
            <button class="btn btn-primary" type="submit">สร้างกลุ่ม</button>
          </form>
          <form class="pillar-card pt-form" data-form="join">
            <h3>🔑 เข้าร่วมกลุ่มของเพื่อน</h3>
            <label>รหัสกลุ่ม 5 ตัว<input name="code" required maxlength="5" placeholder="เช่น K7Q2M" style="text-transform:uppercase;letter-spacing:.2em"></label>
            <button class="btn btn-primary" type="submit">เข้าร่วมกลุ่ม</button>
          </form>
        </div>
      </section>`;
  }

  function viewHeader(g) {
    const done = ITEMS.filter((it) => g.items[it.id].status === "approved").length;
    return `
      <section class="lesson-block pt-head">
        <div class="pt-head-row">
          <div>
            <div class="pt-muted">กลุ่มของฉัน • ห้อง ${esc(g.room)}</div>
            <h2 style="border:none;margin:0.1rem 0 0.2rem;padding:0;">${esc(g.groupName || "(ยังไม่ตั้งชื่อกลุ่ม)")}</h2>
            <div>${g.projectTitle ? "โครงงาน: <b>" + esc(g.projectTitle) + "</b>" : '<span class="pt-muted">ยังไม่มีชื่อโครงงาน (กรอกในข้อเสนอโครงร่าง)</span>'}</div>
          </div>
          <div class="pt-code" title="ให้เพื่อนใช้รหัสนี้เข้าร่วมกลุ่ม">รหัสกลุ่ม<b>${esc(g.code)}</b></div>
        </div>
        <ol class="pt-track">
          ${ITEMS.map((it) => `<li class="${(STATUS[g.items[it.id].status] || STATUS[""])[1]}"><button type="button" data-tab="${it.id}"><span class="pt-no">${it.no}</span><span>${it.title}</span>${badge(g.items[it.id].status)}</button></li>`).join("")}
        </ol>
        <div class="pt-muted" style="margin-top:.4rem;">ผ่านแล้ว ${done} / 5 ชิ้น</div>
      </section>`;
  }

  function viewTabs() {
    const tabs = [["team", "👥 สมาชิกและบทบาท"]].concat(ITEMS.map((it) => [it.id, it.no + " " + it.title.split(" ")[0]]), [["log", "📓 Logbook"], ["peer", "⭐ ประเมินตนเองและเพื่อน"]]);
    return `<nav class="pt-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${state.tab === k}" class="${state.tab === k ? "on" : ""}">${l}</button>`).join("")}</nav>`;
  }

  function viewTeam(g) {
    const u = me();
    const roleOpts = (cur) => ['<option value="">— เลือกบทบาท —</option>'].concat(ROLES.map((r) => `<option ${r === cur ? "selected" : ""}>${esc(r)}</option>`)).join("");
    return `
      <form class="lesson-block pt-form" data-form="team">
        <h2><span class="num-pill">👥</span><span>สมาชิกและบทบาทในทีม (${g.members.length} คน)</span></h2>
        <p>สมาชิกแต่ละคนควรมีบทบาทหลักอย่างน้อย 1 บทบาท (ขั้นที่ 4.1) ใครในกลุ่มก็แก้ไขได้ ระบบเก็บค่าล่าสุด</p>
        <label>ชื่อกลุ่ม<input name="groupName" value="${esc(g.groupName)}" maxlength="60"></label>
        <div class="table-wrap"><table>
          <thead><tr><th>เลขที่</th><th>ชื่อ</th><th>บทบาท</th></tr></thead>
          <tbody>${g.members.map((m) => `<tr><td>${esc(m.no)}</td><td>${esc(m.name)}${m.leader ? " 👑" : ""}${m.id === u.id ? " (ฉัน)" : ""}</td><td><select name="role_${esc(m.id)}">${roleOpts(m.role)}</select></td></tr>`).join("")}</tbody>
        </table></div>
        ${g.members.length < g.minMembers ? `<div class="callout">ตอนนี้มีสมาชิก ${g.members.length} คน ส่งรหัสกลุ่ม <b>${esc(g.code)}</b> ให้เพื่อนเข้าร่วมก่อน (ต้องครบ ${g.minMembers} คน จึงส่งงานได้)</div>` : ""}
        <div class="pt-actions">
          <button class="btn btn-primary" type="submit">บันทึกชื่อกลุ่มและบทบาท</button>
          ${g.items.proposal.status !== "approved" ? '<button class="btn btn-outline" type="button" data-act="leave">ออกจากกลุ่ม</button>' : ""}
        </div>
      </form>`;
  }

  function fieldHtml(f, val, disabled) {
    const [k, label, type, req] = f;
    const dis = disabled ? " disabled" : "";
    const star = req ? ' <span class="pt-req">*</span>' : "";
    if (type === "check") return `<label class="pt-checkrow"><input type="checkbox" name="${k}" value="✔" ${val ? "checked" : ""}${dis}> ${esc(label)}${star}</label>`;
    if (type === "area") return `<label>${esc(label)}${star}<textarea name="${k}" rows="3"${dis}>${esc(val)}</textarea></label>`;
    const t = type === "url" ? "url" : type === "date" ? "date" : "text";
    return `<label>${esc(label)}${star}<input type="${t}" name="${k}" value="${esc(val)}"${t === "url" ? ' placeholder="https://"' : ""}${dis}></label>`;
  }

  function viewItem(g, it) {
    const cur = g.items[it.id];
    const locked = it.id !== "proposal" && g.items.proposal.status !== "approved";
    const approved = cur.status === "approved";
    const dis = locked || approved;
    const extra = it.id === "build"
      ? `<div class="callout">Logbook ของกลุ่มตอนนี้มี <b>${g.logbook.length}</b> บันทึก (ควรมีอย่างน้อย 3 บันทึก และมีชื่อสมาชิกทุกคน) <button type="button" class="btn btn-outline" data-tab="log" style="margin-left:.4rem;padding:.2rem .7rem;">ไปที่ Logbook</button></div>` : "";
    return `
      <form class="lesson-block pt-form" data-form="item" data-item="${it.id}">
        <h2><span class="num-pill">${it.no}</span><span>${it.title}</span></h2>
        <p>${it.desc} <a href="${it.href}">อ่านเนื้อหา${it.steps} →</a></p>
        <div class="pt-status">สถานะ: ${badge(cur.status)} ${cur.at ? `<span class="pt-muted">บันทึกล่าสุด ${fmt(cur.at)} โดย ${esc(cur.by)}</span>` : ""}</div>
        ${cur.note ? `<div class="callout pt-note"><b>ความเห็นจากครู:</b> ${linkify(cur.note)}</div>` : ""}
        ${locked ? '<div class="callout">🔒 ส่งงานชิ้นนี้ได้หลังครูอนุมัติข้อเสนอโครงร่าง (①)</div>' : ""}
        ${extra}
        ${it.groups.map(([gt, fs]) => `<fieldset class="pt-fs"><legend>${esc(gt)}</legend>${fs.map((f) => fieldHtml(f, cur.fields[f[0]] || "", dis)).join("")}</fieldset>`).join("")}
        ${dis ? "" : `<div class="pt-actions">
          <button class="btn btn-outline" type="submit" data-state="draft">💾 บันทึกร่าง (เพื่อนในกลุ่มแก้ต่อได้)</button>
          <button class="btn btn-primary" type="submit" data-state="submitted">📤 ส่งให้ครูตรวจ</button>
        </div>
        <p class="pt-muted">ช่องที่มี * ต้องกรอกเมื่อกด "ส่งให้ครูตรวจ" • ลิงก์ Google Drive ต้องแชร์แบบ Anyone with the link can view</p>`}
      </form>`;
  }

  function viewLog(g) {
    const today = new Date().toISOString().slice(0, 10);
    return `
      <form class="lesson-block pt-form" data-form="log">
        <h2><span class="num-pill">📓</span><span>Logbook บันทึกการทำงานของกลุ่ม</span></h2>
        <p>สมาชิกทุกคนช่วยกันบันทึกหลังทำงานแต่ละครั้ง ระบบลงชื่อผู้บันทึกให้อัตโนมัติ (ใช้เขียนรายงานบทที่ 3 และ 5)</p>
        <div class="card-grid-2">
          <label>วันที่ทำงาน<input type="date" name="date" value="${today}"></label>
          <label>ภาพ/ลิงก์หลักฐาน (ถ้ามี)<input type="url" name="evidence" placeholder="https://"></label>
        </div>
        <label>สิ่งที่ทำวันนี้ <span class="pt-req">*</span><textarea name="did" rows="2" required></textarea></label>
        <div class="card-grid-2">
          <label>ปัญหาที่พบ<textarea name="problem" rows="2"></textarea></label>
          <label>วิธีแก้ไข / ผลที่ได้<textarea name="fix" rows="2"></textarea></label>
        </div>
        <label>งานครั้งถัดไป<input name="next"></label>
        <div class="pt-actions"><button class="btn btn-primary" type="submit">เพิ่มบันทึก</button></div>
      </form>
      <section class="lesson-block">
        <h2><span class="num-pill">${g.logbook.length}</span><span>บันทึกทั้งหมดของกลุ่ม</span></h2>
        ${g.logbook.length ? `<div class="table-wrap"><table>
          <thead><tr><th>วันที่</th><th>ผู้บันทึก</th><th>สิ่งที่ทำ</th><th>ปัญหา → วิธีแก้</th><th>ครั้งถัดไป</th></tr></thead>
          <tbody>${g.logbook.slice().reverse().map((l) => `<tr><td>${esc(l.date)}</td><td>${esc(l.name)}</td><td>${linkify(l.did)}${l.evidence ? `<br>${linkify(l.evidence)}` : ""}</td><td>${esc(l.problem)}${l.fix ? " → " + esc(l.fix) : ""}</td><td>${esc(l.next)}</td></tr>`).join("")}</tbody>
        </table></div>` : '<p class="pt-muted">ยังไม่มีบันทึก</p>'}
      </section>`;
  }

  function viewPeer(g) {
    const u = me();
    const ordered = g.members.slice().sort((a, b) => (a.id === u.id ? -1 : b.id === u.id ? 1 : 0));
    return `
      <form class="lesson-block pt-form" data-form="peer">
        <h2><span class="num-pill">⭐</span><span>ประเมินตนเองและเพื่อนในกลุ่ม (รายบุคคล)</span></h2>
        <p>ทำตอนจบขั้นที่ 5 ก่อนนำเสนอ ให้คะแนนตามจริง 4 = ดีมาก 3 = ดี 2 = พอใช้ 1 = ควรปรับปรุง <b>เพื่อนในกลุ่มไม่เห็นคะแนนที่คุณให้</b> ครูเห็นเพียงผู้เดียว และใช้ประกอบการให้คะแนนรายบุคคล</p>
        ${ordered.map((m) => `
          <fieldset class="pt-fs pt-peer">
            <legend>${m.id === u.id ? "🙋 ตัวฉันเอง" : "👤 " + esc(m.name)} ${m.role ? `<span class="pt-muted">(${esc(m.role)})</span>` : ""} ${g.peerDone[m.id] ? '<span class="pt-badge st-ok">ประเมินแล้ว</span>' : ""}</legend>
            ${CRITERIA.map(([k, l]) => `<div class="pt-rate"><span>${l}</span><span>${[4, 3, 2, 1].map((n) => `<label><input type="radio" name="${esc(m.id)}__${k}" value="${n}"> ${n}</label>`).join("")}</span></div>`).join("")}
            <label>ความเห็นเพิ่มเติม<input name="${esc(m.id)}__comment" maxlength="300"></label>
          </fieldset>`).join("")}
        <div class="pt-actions"><button class="btn btn-primary" type="submit">ส่งผลการประเมิน</button></div>
        <p class="pt-muted">ประเมินใหม่ได้ ระบบใช้ผลครั้งล่าสุด ต้องให้คะแนนครบทั้ง 4 ข้อของคนนั้นจึงจะบันทึก</p>
      </form>`;
  }

  function viewStudent() {
    const g = state.group;
    if (!g) return viewNoGroup();
    let body = "";
    if (state.tab === "team") body = viewTeam(g);
    else if (state.tab === "log") body = viewLog(g);
    else if (state.tab === "peer") body = viewPeer(g);
    else body = viewItem(g, ITEMS.find((it) => it.id === state.tab) || ITEMS[0]);
    return viewHeader(g) + viewTabs() + body;
  }

  /* ---------- ครู ---------- */
  function viewTeacher() {
    const all = state.all || [];
    const rooms = Array.from(new Set(all.map((g) => g.room))).sort((a, b) => a.localeCompare(b, "th", { numeric: true }));
    const list = all.filter((g) => !state.room || g.room === state.room)
      .sort((a, b) => a.room.localeCompare(b.room, "th", { numeric: true }) || a.code.localeCompare(b.code));
    const waiting = all.reduce((n, g) => n + ITEMS.filter((it) => g.items[it.id].status === "submitted").length, 0);
    const open = all.find((g) => g.code === state.openCode);
    return `
      <section class="lesson-block">
        <h2><span class="num-pill">🧑‍🏫</span><span>ความคืบหน้าโครงงานกลุ่ม (ครู)</span></h2>
        <p>ทั้งหมด ${all.length} กลุ่ม • รอตรวจ <b>${waiting}</b> ชิ้น • คลิกที่แถวเพื่อดูงานและอนุมัติ ข้อมูลทั้งหมดอยู่ในชีตคำตอบกิจกรรม แท็บ Project_*</p>
        <div class="pt-actions" style="margin:.4rem 0 .8rem;">
          <label style="display:inline-flex;gap:.4rem;align-items:center;">ห้อง
            <select data-act="room"><option value="">ทุกห้อง</option>${rooms.map((r) => `<option ${r === state.room ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></label>
          <button class="btn btn-outline" type="button" data-act="reload">🔄 โหลดใหม่</button>
        </div>
        <div class="table-wrap"><table class="pt-dash">
          <thead><tr><th>ห้อง</th><th>กลุ่ม / โครงงาน</th><th>สมาชิก</th>${ITEMS.map((it) => `<th title="${esc(it.title)}">${it.no}</th>`).join("")}<th>Logbook</th></tr></thead>
          <tbody>${list.map((g) => `<tr data-open="${esc(g.code)}" class="${g.code === state.openCode ? "on" : ""}">
            <td>${esc(g.room)}</td><td><b>${esc(g.groupName || g.code)}</b><br><span class="pt-muted">${esc(g.projectTitle || "-")}</span></td>
            <td>${g.members.length}</td>${ITEMS.map((it) => `<td>${badge(g.items[it.id].status)}</td>`).join("")}<td>${g.logbook.length}</td></tr>`).join("") || '<tr><td colspan="9">ยังไม่มีกลุ่ม</td></tr>'}</tbody>
        </table></div>
      </section>
      ${open ? viewTeacherDetail(open) : ""}`;
  }

  function viewTeacherDetail(g) {
    return `
      <section class="lesson-block" id="pt-detail">
        <h2><span class="num-pill">👥</span><span>${esc(g.groupName)} • ห้อง ${esc(g.room)} • รหัส ${esc(g.code)}</span></h2>
        <div class="table-wrap"><table>
          <thead><tr><th>เลขที่</th><th>ชื่อ</th><th>บทบาท</th><th>คะแนนจากเพื่อน (เฉลี่ย/16)</th><th>ประเมินตนเอง (/16)</th></tr></thead>
          <tbody>${g.members.map((m) => `<tr><td>${esc(m.no)}</td><td>${esc(m.name)}${m.leader ? " 👑" : ""}</td><td>${esc(m.role || "-")}</td><td>${m.peerAvg !== "" ? esc(m.peerAvg) + ` <span class="pt-muted">(${m.peerCount} คน)</span>` : "-"}</td><td>${esc(m.self || "-")}</td></tr>`).join("")}</tbody>
        </table></div>
        ${ITEMS.map((it) => {
          const cur = g.items[it.id];
          const rows = it.groups.flatMap(([, fs]) => fs).filter((f) => cur.fields[f[0]]).map((f) => `<tr><th>${esc(f[1])}</th><td>${linkify(cur.fields[f[0]])}</td></tr>`).join("");
          return `<details class="pt-review" ${cur.status === "submitted" ? "open" : ""}>
            <summary>${it.no} ${it.title} ${badge(cur.status)} ${cur.at ? `<span class="pt-muted">${fmt(cur.at)} • ${esc(cur.by)}</span>` : ""}</summary>
            ${rows ? `<div class="table-wrap"><table>${rows}</table></div>` : '<p class="pt-muted">ยังไม่มีข้อมูล</p>'}
            ${cur.at ? `<form class="pt-form" data-form="review" data-code="${esc(g.code)}" data-item="${it.id}">
              <label>ความเห็นถึงกลุ่ม<textarea name="note" rows="2">${esc(cur.note)}</textarea></label>
              <div class="pt-actions">
                <button class="btn btn-primary" type="submit" data-status="approved">✅ ${it.id === "proposal" ? "อนุมัติ" : it.id === "expo" ? "ยืนยันว่านำเสนอแล้ว" : "ผ่าน"}</button>
                <button class="btn btn-outline" type="submit" data-status="revise">✏️ ให้แก้ไข</button>
                ${cur.status === "approved" || cur.status === "revise" ? '<button class="btn btn-outline" type="submit" data-status="submitted">↩️ ยกเลิกผลตรวจ</button>' : ""}
              </div>
            </form>` : ""}
          </details>`;
        }).join("")}
        <details class="pt-review"><summary>📓 Logbook (${g.logbook.length} บันทึก)</summary>
          ${g.logbook.map((l) => `<p><b>${esc(l.date)} • ${esc(l.name)}:</b> ${linkify(l.did)}${l.problem ? ` <span class="pt-muted">ปัญหา: ${esc(l.problem)}${l.fix ? " → " + esc(l.fix) : ""}</span>` : ""}</p>`).join("") || '<p class="pt-muted">ยังไม่มีบันทึก</p>'}
        </details>
      </section>`;
  }

  /* ---------- แสดงผล ---------- */
  function render() {
    if (state.loading) { root.innerHTML = '<section class="lesson-block"><p>⏳ กำลังโหลดข้อมูลจากชีต...</p></section>'; return; }
    if (state.error) { root.innerHTML = `<section class="lesson-block"><div class="callout">${esc(state.error)}</div><button class="btn btn-outline" data-act="reload" type="button">ลองใหม่</button></section>`; return; }
    root.innerHTML = state.teacher ? viewTeacher() : viewStudent();
  }

  async function load() {
    state.loading = true; state.error = ""; render();
    const t = window.SheetsSync && window.SheetsSync.getTeacherSession && window.SheetsSync.getTeacherSession();
    const u = me();
    if (t && (t.role === "teacher" || t.role === "admin")) {
      state.teacher = t;
      const d = await api("GET", { action: "project_all", idToken: t.idToken || "" });
      if (d.ok) state.all = d.groups; else state.error = errMsg(d);
    } else if (u) {
      const d = await api("GET", { action: "project_my", studentId: u.id, email: u.email });
      if (d.ok) state.group = d.group; else state.error = errMsg(d);
      const h = (location.hash || "").slice(1);
      if (h && (h === "team" || h === "log" || h === "peer" || ITEMS.some((it) => it.id === h))) state.tab = h;
    } else {
      state.error = "กรุณาเข้าสู่ระบบก่อน";
    }
    state.loading = false; render();
  }

  function formData(form) {
    const o = {};
    form.querySelectorAll("input,textarea,select").forEach((el) => {
      if (!el.name) return;
      if (el.type === "checkbox") o[el.name] = el.checked ? "✔" : "";
      else if (el.type === "radio") { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value.trim();
    });
    return o;
  }

  root.addEventListener("click", async (e) => {
    const tab = e.target.closest("[data-tab]");
    if (tab) { state.tab = tab.dataset.tab; history.replaceState(null, "", "#" + state.tab); render(); root.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const op = e.target.closest("[data-open]");
    if (op) { state.openCode = op.dataset.open === state.openCode ? "" : op.dataset.open; render(); const d = document.getElementById("pt-detail"); if (d) d.scrollIntoView({ behavior: "smooth" }); return; }
    const act = e.target.closest("[data-act]");
    if (!act || act.tagName === "SELECT") return;
    if (act.dataset.act === "reload") load();
    if (act.dataset.act === "leave" && confirm("ออกจากกลุ่มนี้ใช่ไหม?")) post("project_leave");
  });
  root.addEventListener("change", (e) => {
    if (e.target.matches('[data-act="room"]')) { state.room = e.target.value; render(); }
  });

  root.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = e.submitter || form.querySelector('[type="submit"]');
    const kind = form.dataset.form;
    const data = formData(form);
    form.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    if (kind === "create") await post("project_create", { groupName: data.groupName });
    else if (kind === "join") await post("project_join", { code: (data.code || "").toUpperCase() });
    else if (kind === "team") {
      const roles = {};
      Object.keys(data).forEach((k) => { if (k.indexOf("role_") === 0) roles[k.slice(5)] = data[k]; });
      await post("project_team", { groupName: data.groupName, roles: roles });
    } else if (kind === "item") {
      const it = ITEMS.find((x) => x.id === form.dataset.item);
      const st = btn && btn.dataset.state === "submitted" ? "submitted" : "draft";
      if (st === "submitted") {
        const miss = it.groups.flatMap(([, fs]) => fs).filter((f) => f[3] && !data[f[0]]);
        if (miss.length) {
          toast("ยังไม่ครบ: " + miss.map((f) => f[1].split(" (")[0]).slice(0, 3).join(", ") + (miss.length > 3 ? " ..." : ""), true);
          form.querySelectorAll("button").forEach((b) => { b.disabled = false; });
          return;
        }
        if (!confirm("ส่ง \"" + it.title + "\" ให้ครูตรวจในนามกลุ่มใช่ไหม? (แก้ไขต่อได้จนกว่าครูจะอนุมัติ)")) {
          form.querySelectorAll("button").forEach((b) => { b.disabled = false; });
          return;
        }
      }
      await post("project_submit", { item: it.id, state: st, fields: data });
    } else if (kind === "log") {
      const d = await post("project_log", { log: data });
      if (d.ok) state.tab = "log";
    } else if (kind === "peer") {
      const evals = state.group.members.map((m) => {
        const o = { targetId: m.id, comment: data[m.id + "__comment"] || "" };
        CRITERIA.forEach(([k]) => { o[k] = Number(data[m.id + "__" + k] || 0); });
        return o;
      }).filter((o) => CRITERIA.every(([k]) => o[k] > 0));
      if (!evals.length) { toast("ให้คะแนนอย่างน้อย 1 คนให้ครบ 4 ข้อ", true); render(); return; }
      await post("project_peer", { evals: evals });
    } else if (kind === "review") {
      const d = await api("POST", { action: "project_review", idToken: (state.teacher && state.teacher.idToken) || "", code: form.dataset.code, item: form.dataset.item, status: btn.dataset.status, note: data.note || "" });
      if (d.ok) {
        const i = state.all.findIndex((g) => g.code === form.dataset.code);
        if (i >= 0 && d.group) {
          // คงค่าคะแนนประเมินที่โหลดไว้
          d.group.members.forEach((m) => { const o = state.all[i].members.find((x) => x.id === m.id); if (o) Object.assign(m, { peerAvg: o.peerAvg, peerCount: o.peerCount, self: o.self }); });
          state.all[i] = d.group;
        }
        toast("บันทึกผลตรวจแล้ว ✔");
      } else toast(errMsg(d), true);
      render();
    }
  });

  window.addEventListener("hashchange", () => {
    const h = (location.hash || "").slice(1);
    if (state.group && h && h !== state.tab && (h === "team" || h === "log" || h === "peer" || ITEMS.some((it) => it.id === h))) { state.tab = h; render(); }
  });

  load();
})();
