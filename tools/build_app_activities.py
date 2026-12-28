# สร้างหน้ากิจกรรมย่อย "ระบบสมองกลฝังตัว" ของแอปรวม (app/activities/...)
# จากหน้ากิจกรรมเดิมใน tools/activity-src/ (สำเนาของแอปหน่วยที่ 2 เดิม ไม่แก้ต้นฉบับ)
# ใช้:  python3 tools/build_app_activities.py
import os, re, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "activity-src")
OUT = os.path.join(ROOT, "app", "activities")

STEM = ["ระบุปัญหา", "รวบรวมข้อมูลและแนวคิด", "ออกแบบวิธีการแก้ปัญหา",
        "วางแผนและดำเนินการแก้ปัญหา", "ทดสอบ ประเมินผล และปรับปรุง", "นำเสนอวิธีการและผลการแก้ปัญหา"]

PAGES = [
    dict(act="2.1#1", folder="a21-1", wrap="activity-2-1-1.html", req=None, key="act21p1-draft", title="กิจกรรม 2.1 ครั้งที่ 1 · ระบบไฟส่องสว่างอัตโนมัติ",
         unit="unit2-4-1-automatic-lighting.html", sub="2.4.1 ระบบส่องสว่างอัตโนมัติ", name="ระบบไฟส่องสว่างอัตโนมัติ",
         eyebrow_old="วิทยาการคำนวณ ม.4 · หน่วยที่ 2 · กิจกรรมที่ 2.1 ส่วนที่ 1",
         stem=[1, 2, 3, 4], photo=False,
         steps='["เข้าสู่ระบบ","เกมทบทวน","ขั้นที่ 1 ระบุปัญหา","ขั้นที่ 2 รวบรวมข้อมูล (AI)","ขั้นที่ 3 ออกแบบวิธีแก้ปัญหา","ขั้นที่ 4 จำลองใน Tinkercad","บทสรุป","ส่งงาน"]'),
    dict(act="2.1#2", folder="a21-2", wrap="activity-2-1-2.html", req="2.1#1", key=None, title="กิจกรรม 2.1 ครั้งที่ 2 · ระบบไฟส่องสว่างอัตโนมัติ",
         unit="unit2-4-1-automatic-lighting.html", sub="2.4.1 ระบบส่องสว่างอัตโนมัติ", name="ระบบไฟส่องสว่างอัตโนมัติ",
         eyebrow_old="วิทยาการคำนวณ ม.4 · หน่วยที่ 2 · กิจกรรมที่ 2.1",
         stem=[4, 5, 6], photo=True,
         steps='["เข้าสู่ระบบ","เกมทบทวน","ขั้นที่ 4 ศึกษาอุปกรณ์","ขั้นที่ 4 ต่อวงจร ตอนที่ 1","ขั้นที่ 4 ต่อวงจร ตอนที่ 2","ท้าทาย (เสริม)","ขั้นที่ 5 ทดสอบ ประเมินและสะท้อนคิด","ขั้นที่ 6 นำเสนอผลงาน","ส่งผลงาน"]'),
    dict(act="2.2#1", folder="a22-1", wrap="activity-2-2-1.html", req=None, key="act22p1-draft", title="กิจกรรม 2.2 ครั้งที่ 1 · ระบบแจ้งเตือนอุณหภูมิห้องเรียน",
         unit="unit2-4-2-temperature-alert.html", sub="2.4.2 ระบบแจ้งเตือนอุณหภูมิห้องเรียน", name="ระบบแจ้งเตือนอุณหภูมิห้องเรียน",
         eyebrow_old="วิทยาการคำนวณ ม.4 · หน่วยที่ 2 · กิจกรรมที่ 2.2 ส่วนที่ 1",
         stem=[1, 2, 3, 4], photo=False,
         steps='["เข้าสู่ระบบ","เกมทบทวน","ขั้นที่ 1 ระบุปัญหา","ขั้นที่ 2 รวบรวมข้อมูล (AI)","ขั้นที่ 3 ออกแบบวิธีแก้ปัญหา","ขั้นที่ 4 จำลองใน Wokwi","บทสรุป","ส่งงาน"]'),
    dict(act="2.2#2", folder="a22-2", wrap="activity-2-2-2.html", req="2.2#1", key=None, title="กิจกรรม 2.2 ครั้งที่ 2 · ระบบแจ้งเตือนอุณหภูมิห้องเรียน",
         unit="unit2-4-2-temperature-alert.html", sub="2.4.2 ระบบแจ้งเตือนอุณหภูมิห้องเรียน", name="ระบบแจ้งเตือนอุณหภูมิห้องเรียน",
         eyebrow_old="วิทยาการคำนวณ ม.4 · หน่วยที่ 2 · กิจกรรมที่ 2.2 ส่วนที่ 2",
         stem=[4, 5, 6], photo=True,
         steps='["เข้าสู่ระบบ","เกมทบทวน","ขั้นที่ 4 เตรียมอุปกรณ์","ขั้นที่ 4 ต่อวงจรจริง","ขั้นที่ 4 ทดสอบระบบ","ท้าทาย (เสริม)","ขั้นที่ 5 ทดสอบ ประเมินและสะท้อนคิด","ขั้นที่ 6 นำเสนอผลงาน","ส่งผลงาน"]'),
    dict(act="2.3#1", folder="a23-1", wrap="activity-2-3-1.html", req=None, key=None, title="กิจกรรม 2.3 ครั้งที่ 1 · ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย",
         unit="unit2-4-3-danger-zone-alert.html", sub="2.4.3 ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย", name="ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย",
         eyebrow_old="วิทยาการคำนวณ ม.4 · หน่วยที่ 2 · กิจกรรมที่ 2.3 ส่วนที่ 1",
         stem=[1, 2, 3, 4], photo=False,
         steps='["เข้าสู่ระบบ","เกมทบทวน","ขั้นที่ 1 ระบุปัญหา","ขั้นที่ 2 รวบรวมข้อมูล (AI)","ขั้นที่ 3 ออกแบบวิธีแก้ปัญหา","ขั้นที่ 4 จำลองใน Wokwi","บทสรุป","ส่งงาน"]'),
    dict(act="2.3#2", folder="a23-2", wrap="activity-2-3-2.html", req="2.3#1", key=None, title="กิจกรรม 2.3 ครั้งที่ 2 · ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย",
         unit="unit2-4-3-danger-zone-alert.html", sub="2.4.3 ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย", name="ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย",
         eyebrow_old="วิทยาการคำนวณ ม.4 · หน่วยที่ 2 · กิจกรรมที่ 2.3 ส่วนที่ 2",
         stem=[4, 5, 6], photo=False,
         steps='["เข้าสู่ระบบ","เกมทบทวน","ขั้นที่ 4 เตรียมอุปกรณ์","ขั้นที่ 4 ต่อวงจรจริง","ขั้นที่ 4 ทดสอบระบบ","ท้าทาย (เสริม)","ขั้นที่ 5 ทดสอบ ประเมินและสะท้อนคิด","ขั้นที่ 6 นำเสนอผลงาน","ส่งผลงาน"]'),
    dict(act="2.4#1", folder="a24-1", wrap="activity-2-4-1.html", req=None, key=None, title="กิจกรรม 2.4 ครั้งที่ 1 · ระบบช่วยจอดรถในพื้นที่จำกัด",
         unit="unit2-4-4-parking-assist.html", sub="2.4.4 ระบบช่วยจอดรถในพื้นที่จำกัด", name="ระบบช่วยจอดรถในพื้นที่จำกัด",
         eyebrow_old="วิทยาการคำนวณ ม.4 · หน่วยที่ 2 · กิจกรรมที่ 2.4 ส่วนที่ 1",
         stem=[1, 2, 3, 4], photo=False,
         steps='["เข้าสู่ระบบ","เกมทบทวน","ขั้นที่ 1 ระบุปัญหา","ขั้นที่ 2 รวบรวมข้อมูล (AI)","ขั้นที่ 3 ออกแบบวิธีแก้ปัญหา","ขั้นที่ 4 จำลองใน Wokwi","บทสรุป","ส่งงาน"]'),
    dict(act="2.4#2", folder="a24-2", wrap="activity-2-4-2.html", req="2.4#1", key=None, title="กิจกรรม 2.4 ครั้งที่ 2 · ระบบช่วยจอดรถในพื้นที่จำกัด",
         unit="unit2-4-4-parking-assist.html", sub="2.4.4 ระบบช่วยจอดรถในพื้นที่จำกัด", name="ระบบช่วยจอดรถในพื้นที่จำกัด",
         eyebrow_old="วิทยาการคำนวณ ม.4 · หน่วยที่ 2 · กิจกรรมที่ 2.4 ส่วนที่ 2",
         stem=[4, 5, 6], photo=False,
         steps='["เข้าสู่ระบบ","เกมทบทวน","ขั้นที่ 4 เตรียมอุปกรณ์","ขั้นที่ 4 ต่อวงจรจริง","ขั้นที่ 4 ทดสอบระบบ","ท้าทาย (เสริม)","ขั้นที่ 5 ทดสอบ ประเมินและสะท้อนคิด","ขั้นที่ 6 นำเสนอผลงาน","ส่งผลงาน"]'),
]


def rep(s, old, new, count=1):
    n = s.count(old)
    assert n == count, (old[:80], n)
    return s.replace(old, new)


def head(title):
    return ('<!doctype html><html lang="th"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<title>' + title + '</title>'
            '<style>[hidden]{display:none!important}img{max-width:100%}body{margin:0}</style></head><body>\n')


EXTRA_CSS = """
.u2back{font-family:var(--f-display);font-size:.9rem;color:var(--wire);text-decoration:none;width:fit-content}
.u2back:hover{text-decoration:underline}
.stem{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 4px}
.stem span{font-size:.8rem;padding:3px 9px;border-radius:999px;border:1px solid var(--line,#ccd);opacity:.55}
.stem span.on{opacity:1;font-weight:600;border-color:var(--wire);color:var(--wire)}
.actmsg{margin-top:10px}
.btn.disabled{opacity:.5}
#steps .step[data-s="0"]{display:none}
.whobar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;background:var(--wire-soft);border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin-bottom:12px;font-size:.95rem}
.whobar b{font-family:var(--f-display)}
.whobar label{display:flex;align-items:center;gap:6px;font-weight:600;margin:0}
.whobar input,.whobar select{width:auto;max-width:9em;padding:4px 8px;font:inherit;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink)}
html.embed .u2back{display:none}
html.embed body{padding-top:0}
</style>"""


def bridge(p):
    photo = "true" if p["photo"] else "false"
    return """
/* ===== เชื่อมกับแอปรวม CT-M4 (สร้างโดย tools/build_app_activities.py) ===== */
const ACT_ID = "%(act)s", ACT_PHOTO = %(photo)s, ACT = { pay:{} };
(function(){ const u = window.ActivitySync && ActivitySync.getUser(); if(!u) return;
  const norm=r=>String(r||"").replace(/[^0-9/]/g,"");
  if((D.name&&D.name!==u.name)||(D.room&&u.room&&norm(D.room)!==norm(u.room))) { D=JSON.parse(JSON.stringify(D0)); }
  if(u.room) D.room=u.room; if(u.no) D.no=u.no; if(u.name) D.name=u.name; save();
})();
function actRecord(more){ if(!window.ActivitySync) return;
  ActivitySync.record(ACT_ID, D.room, D.no, Object.assign({ step:D.step, maxStep:D.maxStep, steps:STEPS.length,
    gameDone:!!(G()&&G().done), gameFirst:G()?G().first:null }, more||{})); }
/* ===== ฝังในหน้าแอปหลัก (iframe) ===== */
const ACT_WRAP = "%(wrap)s";
const EMBED = (function(){ try{ return window.top!==window && window.parent.location.host===location.host; }catch(e){ return false; } })();
if(!EMBED && window.top===window && !/[?&]standalone=1/.test(location.search)) { location.replace("../../"+ACT_WRAP); }
if(EMBED){
  document.documentElement.classList.add("embed");
  const b=document.createElement("base"); b.target="_top"; document.head.appendChild(b);
  const P=window.parent, fr=()=>{ const f=window.frameElement; const nav=parseInt(P.getComputedStyle(P.document.documentElement).getPropertyValue("--nav-height"))||72;
    return f ? f.getBoundingClientRect().top + P.scrollY - nav - 12 : 0; };
  try{ Object.defineProperty(window,"scrollY",{configurable:true,get(){ return Math.max(0,P.scrollY-fr()); }}); }catch(e){}
  window.scrollTo=function(o){ const t=(o&&typeof o==="object")?(o.top||0):(arguments[1]||0); const y=fr()+t; if(t===0 && P.scrollY<=y) return; P.scrollTo({top:Math.max(0,y)}); };
}
/* นักเรียนที่เข้าสู่ระบบแล้ว ไม่ต้องผ่านหน้ากรอกข้อมูล: ข้ามขั้น 0 และแสดงแถบชื่อ + เลขที่ของคู่ ด้านบน */
(function(){ const u=window.ActivitySync&&ActivitySync.getUser(); if(u&&D.step===0&&D.room&&D.no&&D.name){ D.step=1; D.maxStep=Math.max(D.maxStep,1); save(); } })();
function actWho(){ if(D.step===0) return; const u=window.ActivitySync&&ActivitySync.getUser(); if(!u) return;
  const bar=document.createElement("div"); bar.className="whobar";
  const role = (typeof seg==="function" && "role" in D) ? `<label>หน้าที่ของฉัน<select id="whorole"><option value="">เลือก</option>${["ต่อวงจร","เขียนโปรแกรม"].map(r=>`<option ${D.role===r?"selected":""}>${r}</option>`).join("")}</select></label>` : "";
  bar.innerHTML=`<span>👤 <b>${esc(D.name)}</b> ห้อง ${esc(D.room)} เลขที่ ${esc(D.no)}</span>
    <label>เลขที่ของคู่ (กรณีทำกิจกรรมเป็นคู่)<input type="text" id="whopartner" inputmode="numeric" placeholder="เช่น 15" value="${esc(D.partner||"")}"></label>${role}`;
  app.prepend(bar);
  bar.querySelector("#whopartner").oninput=e=>{ D.partner=e.target.value.trim(); save(); };
  const r=bar.querySelector("#whorole"); if(r) r.onchange=e=>{ D.role=e.target.value; save(); };
}
function actLogin(){ if(D.step!==0||document.getElementById("actlogin")) return;
  const u = window.ActivitySync && ActivitySync.getUser(); const box=document.createElement("div"); box.id="actlogin";
  if(u){ box.className="tip"; box.innerHTML=`เข้าสู่ระบบแล้ว: <b>${esc(u.name)}</b> ห้อง ${esc(u.room||"-")} เลขที่ ${esc(u.no||"-")} · กรอกเฉพาะข้อมูลที่ยังว่าง`;
    ["room","no","name"].forEach(k=>{ const el=document.getElementById(k); if(el&&D[k]) el.readOnly=true; }); }
  else { box.className="tip"; box.innerHTML=`ยังไม่ได้เข้าสู่ระบบ ควร <a href="../../login.html?next=${encodeURIComponent(location.pathname.split("/").filter(Boolean).slice(-2).join("/")+"/")}" target="_self">เข้าสู่ระบบด้วย Gmail โรงเรียน</a> ก่อน แล้วกลับมาที่หน้านี้ ครูจะได้รับงานพร้อมรหัสนักเรียน`; }
  const panel=app.querySelector(".panel"); if(panel) panel.prepend(box); }
function actSendUI(){
  const a=app.querySelector('a[href="#act-send"]'); if(!a) return;
  a.removeAttribute("target"); a.id="actsend";
  const wrap=a.parentElement; const msg=document.createElement("div"); msg.className="actmsg note"; msg.id="actmsg"; wrap.after(msg);
  if(ACT_PHOTO){ const f=document.createElement("label"); f.className="field";
    f.innerHTML=`ลิงก์รูปถ่ายวงจรจริง (อัปโหลดรูปไว้ใน Google Drive แล้วแชร์ “ทุกคนที่มีลิงก์ดูได้”)<input type="text" inputmode="url" id="actphoto" placeholder="https://drive.google.com/..." value="${esc(D.photo||"")}">`;
    wrap.before(f); const inp=f.querySelector("input");
    const chk=()=>{ const ok=/^https:\\/\\/(drive|docs)\\.google\\.com\\//.test((D.photo||"").trim()); a.classList.toggle("disabled",!ok); a.setAttribute("aria-disabled",ok?"false":"true"); return ok; };
    inp.oninput=e=>{ D.photo=e.target.value.trim(); save(); chk(); }; chk(); }
  const rec=ActivitySync.getProgress(ActivitySync.whoKey(D.room,D.no))[ACT_ID];
  if(rec&&rec.submitted) msg.innerHTML=`<span class="fb ok">ส่งแล้วเมื่อ ${new Date(rec.submittedAt).toLocaleString("th-TH")} · ส่งซ้ำได้ ครูจะใช้ครั้งล่าสุด</span>`;
}
async function actSend(a){
  const msg=document.getElementById("actmsg");
  if(ACT_PHOTO && !/^https:\\/\\/(drive|docs)\\.google\\.com\\//.test((D.photo||"").trim())){ msg.textContent="วางลิงก์รูปถ่ายวงจรจริงจาก Google Drive ก่อนส่ง"; return; }
  const fields=Object.assign({}, ACT.pay); if(ACT_PHOTO) fields.photo=D.photo.trim(); if(fields.name!=null){ fields.who=fields.name; delete fields.name; } delete fields.room;
  a.classList.add("disabled"); msg.textContent="กำลังส่ง...";
  const r=await ActivitySync.submit(ACT_ID, {room:D.room,no:D.no,name:D.name,partner:D.partner||""}, fields);
  a.classList.remove("disabled");
  if(r.ok){ actRecord({submitted:true, submittedAt:Date.now(), confirmed:!!r.confirmed});
    msg.innerHTML = r.confirmed ? `<span class="fb ok"><b>ส่งสำเร็จ</b> ครูได้รับคำตอบแล้ว (${new Date().toLocaleString("th-TH")})</span>`
      : `<span class="fb ok"><b>ส่งแล้ว</b> แต่เครือข่ายนี้ยืนยันผลไม่ได้ ถ้าไม่แน่ใจ ให้คัดลอกผลงานด้านล่างเก็บไว้</span>`; }
  else msg.innerHTML = r.reason==="not_configured" ? "ครูยังไม่ได้เชื่อมระบบส่งงาน ให้คัดลอกผลงานด้านล่างส่งครู"
      : `<span class="fb no">ส่งไม่สำเร็จ (${esc(r.reason||"")}) ลองกดส่งอีกครั้ง ถ้ายังไม่ได้ ให้คัดลอกผลงานด้านล่างส่งครู</span>`;
}
document.addEventListener("click",e=>{ const a=e.target.closest&&e.target.closest('a[href="#act-send"]'); if(!a) return; e.preventDefault(); if(a.classList.contains("disabled")&&!ACT_PHOTO) return; actSend(a); },true);
function actStem(){ const el=document.getElementById("stembar"); if(!el) return; const lab=STEPS[D.step]||""; const m=lab.match(/ขั้นที่ (\\d)/);
  el.querySelectorAll("span").forEach(s=>s.classList.toggle("on", !!m && s.dataset.n===m[1])); }
/* กิจกรรมย่อยครั้งที่ 2 ต้องส่งครั้งที่ 1 ก่อน */
const ACT_REQ = %(req)s;
const ACT_CAN = !!(window.ActivitySync && (ActivitySync.getUser() || (ActivitySync.isTeacher && ActivitySync.isTeacher())));
/* ครูสั่ง 2026-12-19: ผู้ที่ยังไม่เข้าสู่ระบบเปิดดูกิจกรรมได้ทุกขั้น แต่ตอบ/เล่นเกม/ส่งงานไม่ได้ (โหมดเยี่ยมชม) */
let ACT_LOCK = !ACT_CAN ? "preview" : ACT_REQ ? "check" : "open";
if(ACT_LOCK==="preview" && window.CTViewOnly) CTViewOnly.enable({scope:"body", loginHref:"../../login.html"});
function actPreviewNote(){ if(document.getElementById("actpreview")) return; const box=document.createElement("div"); box.id="actpreview"; box.className="tip";
  box.innerHTML='👀 <b>โหมดเยี่ยมชม</b> กดแถบขั้นตอนด้านบนเพื่อดูแต่ละขั้นของกิจกรรม ตอบคำถาม เล่นเกม และส่งงานไม่ได้ · <a href="../../login.html" target="_top">นักเรียนเข้าสู่ระบบ</a>';
  app.prepend(box); }
async function actCheckLock(){
  if(!ACT_REQ || ACT_LOCK==="nologin" || ACT_LOCK==="preview") return;
  /* ครูอนุญาตเป็นกรณี (learning-path.js ในหน้าแอปหลัก) */
  if(actGranted()){ ACT_LOCK="open"; render(); return; }
  const S=window.ActivitySync, u=S&&S.getUser();
  const loc=S?S.getProgress(S.whoKey(D.room,D.no))[ACT_REQ]:null;
  if(loc&&loc.submitted){ ACT_LOCK="open"; render(); return; }
  if(!u){ ACT_LOCK="login"; render(); return; }
  const sv=await S.fetchStatus(u.id);
  ACT_LOCK = (sv===null || sv[ACT_REQ] || actGranted()) ? "open" : "locked"; render();
}
function actGranted(){ try{ return EMBED && !!window.parent.CTPath && window.parent.CTPath.granted(ACT_ID); }catch(e){ return false; } }
if(EMBED && ACT_REQ) window.parent.addEventListener("ct:pathchange", ()=>{ if(ACT_LOCK==="locked" && actGranted()) actCheckLock(); });
function actLockPanel(){
  nav.innerHTML="";
  const here = location.pathname.replace(/\\/index\\.html$/,"/").split("/").filter(Boolean).slice(-2).join("/") + "/";
  const t = ACT_LOCK==="nologin" ? `<b>กรุณาเข้าสู่ระบบก่อนทำกิจกรรม</b><br>กิจกรรมนี้บันทึกคำตอบและคะแนนของนักเรียนแต่ละคน จึงต้องเข้าสู่ระบบด้วย Gmail และรหัสนักเรียนก่อน<br><a class="btn" href="../../login.html?next=${encodeURIComponent(here)}">เข้าสู่ระบบ</a>`
    : ACT_LOCK==="check" ? "กำลังตรวจสอบว่าส่งงานครั้งที่ 1 แล้วหรือยัง..."
    : ACT_LOCK==="login" ? `กิจกรรมนี้ต้องส่งงาน <b>${ACT_REQ.replace("#"," ครั้งที่ ")}</b> ก่อน กรุณา <a href="../../login.html?next=${encodeURIComponent(here)}">เข้าสู่ระบบ</a> เพื่อให้ระบบตรวจสอบ แล้วกลับมาที่หน้านี้`
    : `ยังทำครั้งนี้ไม่ได้ ต้องส่งงาน <b>${ACT_REQ.replace("#"," ครั้งที่ ")}</b> ให้เรียบร้อยก่อน<br><a class="btn" href="../../activity-${ACT_REQ.replace(".","-").replace("#","-")}.html" target="_top">ไปทำ ${ACT_REQ.replace("#"," ครั้งที่ ")}</a><p class="note">ถ้าส่งแล้วแต่ยังเข้าไม่ได้ ให้แจ้งครู</p>`;
  app.innerHTML=`<section class="panel"><div class="tip">${t}</div></section>`;
}
const actBase=render; render=function(){
  if(ACT_LOCK==="preview"){ D.maxStep=STEPS.length-1; actBase(); actStem(); actPreviewNote(); return; }
  if(ACT_LOCK!=="open"){ actLockPanel(); return; } actBase(); actRecord(); actLogin(); actWho(); actSendUI(); actStem(); };
actCheckLock();
""" % dict(act=p["act"], wrap=p["wrap"], photo=photo, req=('"%s"' % p["req"]) if p["req"] else "null")


def build(p):
    src = os.path.join(SRC, p["folder"])
    s = open(os.path.join(src, "index.html"), encoding="utf8").read()
    s = re.sub(r"^<title>.*?</title>\n", "", s)
    # 1) ป้ายขั้นตอนตาม กระบวนการออกแบบเชิงวิศวกรรม
    s, n = re.subn(r"^const STEPS = \[.*\];$", "const STEPS = " + p["steps"] + ";", s, flags=re.M)
    assert n == 1
    # 2) แยกที่เก็บคำตอบระหว่างทำจากแอปเดิม
    m = re.search(r'const KEY = "([^"]+)"', s); assert m
    s = s.replace(m.group(0), 'const KEY = "ctm4app-' + m.group(1) + '"')
    # 3) ส่งงานผ่าน ActivitySync (ชีตแยก) แทนลิงก์ Google Form แบบเติมคำตอบ
    s = rep(s, 'if(FORM.url){ const f=FORM.fields, p=new URLSearchParams({usp:"pp_url"}); const put=(k,v)=>{ if(f[k]) p.set(f[k],v); };',
            'ACT.pay={}; if(true){ const put=(k,v)=>{ ACT.pay[k]=v; };')
    s = rep(s, 'href=FORM.url.split("?")[0]+"?"+p.toString(); }',
            'href=(window.ActivitySync&&ActivitySync.isConfigured())?"#act-send":""; }')
    s = s.replace("ครูยังไม่ได้เชื่อมแบบฟอร์มส่งงาน", "ครูยังไม่ได้เชื่อมระบบส่งงาน")
    s = s.replace("ครูยังไม่ได้เชื่อมแบบฟอร์มส่งผลงาน", "ครูยังไม่ได้เชื่อมระบบส่งงาน")
    if p["folder"].endswith("-1"):
        s = rep(s, "<li>กดปุ่มส่งงาน แบบฟอร์มจะกรอกคำตอบไว้ให้แล้ว</li><li>ตรวจอีกครั้งในแบบฟอร์ม แล้วกด “ส่ง”</li>",
                "<li>กดปุ่ม “ส่งงาน” ระบบจะส่งคำตอบเข้าชีตของครูทันที</li><li>รอข้อความ “ส่งสำเร็จ” ถ้าส่งไม่สำเร็จ ให้กดอีกครั้ง หรือคัดลอกผลงานด้านล่างส่งครู</li>")
    elif p["folder"] == "a21-2":
        s = rep(s, "<li>ถ่ายรูปวงจรจริงที่ LED ทำงานตามตอนที่ 2 จำนวน 1 รูป (คลิปนำเสนอส่งเป็นลิงก์ไว้แล้ว ไม่ต้องแนบซ้ำ)</li>\n      <li>กดปุ่มส่งผลงาน แบบฟอร์มจะกรอกคำตอบไว้ให้แล้ว</li><li>แนบรูปในแบบฟอร์ม แล้วกด “ส่ง”</li>",
                "<li>ถ่ายรูปวงจรจริงที่ LED ทำงานตามตอนที่ 2 จำนวน 1 รูป อัปโหลดไว้ใน Google Drive แล้วแชร์ “ทุกคนที่มีลิงก์ดูได้”</li>\n      <li>วางลิงก์รูปในช่องด้านล่าง แล้วกดปุ่ม “ส่งผลงาน”</li><li>รอข้อความ “ส่งสำเร็จ” ถ้าส่งไม่สำเร็จ ให้กดอีกครั้ง หรือคัดลอกผลงานส่งครู</li>")
        s = rep(s, 'link(href,"ส่งผลงานและแนบรูป")', 'link(href,"ส่งผลงาน")')
        # 4) เรียงขั้นตาม STEM: ขั้น 5 ประเมินและสะท้อนคิด ก่อน ขั้น 6 นำเสนอ
        s = rep(s, "function render(){ renderNav(); [s0,sGame,s1,s2,s3,s4,s7,s6,s5][D.step](); }",
                "function render(){ renderNav(); [s0,sGame,s1,s2,s3,s4,s6,s7,s5][D.step](); }")
        s = rep(s, "  if(i>=7 && !presentDone()) return false;\n  if(i>=8 && !step6Done()) return false;",
                "  if(i>=7 && !step6Done()) return false;\n  if(i>=8 && !presentDone()) return false;")
        s = rep(s, 'footer("ข้าม ไปนำเสนอผลงาน")', 'footer("ข้าม ไปประเมินและสะท้อนคิด")')
        s = rep(s, 'footer("ไปส่งผลงาน")', 'footer("ไปนำเสนอผลงาน")')
        s = rep(s, 'footer("ไปประเมินและสะท้อนคิด")', 'footer("ไปส่งผลงาน")')
        s = rep(s, '<span class="eyebrow">ขั้นที่ 7 · ประเมินและสะท้อนคิด</span>', '<span class="eyebrow">ขั้นที่ 5 · ทดสอบ ประเมินผล และสะท้อนคิด</span>')
        s = rep(s, '<span class="eyebrow">ขั้นที่ 6 · นำเสนอผลงาน</span>', '<span class="eyebrow">ขั้นที่ 6 · นำเสนอวิธีการและผลการแก้ปัญหา</span>')
        s = rep(s, '<span class="eyebrow">ตอนที่ 1 · ควบคุม LED</span>', '<span class="eyebrow">ขั้นที่ 4 · ต่อวงจรจริง ตอนที่ 1 · ควบคุม LED</span>')
        s = rep(s, '<span class="eyebrow">ตอนที่ 2 · LDR ควบคุม LED</span>', '<span class="eyebrow">ขั้นที่ 4 · ต่อวงจรจริง ตอนที่ 2 · LDR ควบคุม LED</span>')
    # 5) หัวหน้า: ลิงก์กลับ + แถบ กระบวนการออกแบบเชิงวิศวกรรม
    part = p["act"].split("#")[1]
    stem = "".join('<span data-n="%d" title="%s">%d %s</span>' % (i + 1, STEM[i], i + 1, STEM[i]) if (i + 1) in p["stem"] else
                   '<span data-n="%d" style="opacity:.25">%d %s</span>' % (i + 1, i + 1, STEM[i]) for i in range(6))
    s = rep(s, '<span class="eyebrow">' + p["eyebrow_old"] + '</span>',
            '<a class="u2back" href="../../' + p["unit"] + '">← ' + p["sub"] + '</a>\n'
            '    <span class="eyebrow">หน่วยที่ 2 · 2.4 ระบบสมองกลฝังตัว · ' + p["sub"] + ' · ครั้งที่ ' + part + ' (กิจกรรม ' + p["act"] + ')</span>')
    # (ครูสั่ง 2026-12-17) ไม่แสดงแถบ กระบวนการออกแบบเชิงวิศวกรรมซ้ำ ใช้แถบขั้นตอนของกิจกรรมอย่างเดียว
    # 8) ใช้ 1 คนต่อ 1 เครื่อง: ไม่ต้องมีข้อความเตือนและปุ่ม "เริ่มใหม่สำหรับคนถัดไป"
    s, n = re.subn(r'\n  <p class="note">คำตอบบันทึกไว้ในเบราว์เซอร์[^\n]*\n  <div class="actions"><span></span><button class="ghost" id="reset">[^\n]*\n  <div id="resetbox"[^\n]*</div>`;', '`;', s)
    assert n == 1 or p["folder"] not in ("a21-2",) and not p["folder"].endswith("-1"), "reset ui"
    s, n = re.subn(r'\n  document\.getElementById\("reset"\)\.onclick=[^\n]*\n  document\.getElementById\("resetno"\)[^\n]*\n  document\.getElementById\("resetyes"\)[^\n]*', '', s)
    assert n == 1 or p["folder"] not in ("a21-2",) and not p["folder"].endswith("-1"), "reset js"
    # 7) ไม่มีแท็บ "เข้าสู่ระบบ" (เข้าสู่ระบบที่เว็บหลักแล้ว) และใช้คำว่า "เลขที่ของคู่"
    s = s.replace(">เลขที่ของเพื่อนคู่<", ">เลขที่ของคู่ (กรณีทำกิจกรรมเป็นคู่)<")
    s = s.replace("</style>", EXTRA_CSS, 1)
    # 6) สคริปต์เชื่อมระบบ
    s = rep(s, "\nrender();\n</script>", bridge(p) + "render();\n</script>")
    out = os.path.join(OUT, p["folder"])
    os.makedirs(os.path.join(out, "img"), exist_ok=True)
    guard = '<script src="../../assets/js/answer-guard.js"></script>\n<script src="../../assets/js/view-only.js"></script>\n'
    page = head(p["title"]) + '<script src="../../assets/js/activity-sync.js"></script>\n' + guard + s + "\n</body></html>\n"
    open(os.path.join(out, "index.html"), "w", encoding="utf8").write(page)
    for f in os.listdir(os.path.join(src, "img")):
        shutil.copyfile(os.path.join(src, "img", f), os.path.join(out, "img", f))
    print(p["act"], "->", os.path.relpath(out, ROOT))


WRAP_BODY = """  <section class="unit-hero act-hero">
    <div class="container">
      <div class="breadcrumb">
        <a href="index.html">หน้าหลัก</a><span>/</span><a href="unit2-algorithms.html">หน่วยที่ 2 อัลกอริทึม</a><span>/</span><a href="unit2-4-embedded-systems.html">2.4 ระบบสมองกลฝังตัว</a><span>/</span><a href="%(unit)s">%(sub)s</a><span>/</span><span>ครั้งที่ %(part)s</span>
      </div>
      <h1>กิจกรรม %(act)s · %(name)s</h1>
    </div>
  </section>

  <main id="main-content" class="container act-embed-main">
    <div data-u2-tests="%(group)s"></div>
    <iframe id="act-frame" class="act-frame" src="activities/%(folder)s/" title="กิจกรรม %(act)s" scrolling="no" style="display:block;width:100%%;min-height:600px;border:0;border-radius:16px;overflow:hidden"></iframe>
  </main>
  <script>
  (function(){
    var f=document.getElementById("act-frame");
    function fit(){ try{ var d=f.contentDocument; if(!d||!d.documentElement) return; f.style.height=Math.max(600, d.documentElement.scrollHeight)+"px"; }catch(e){} }
    f.addEventListener("load",function(){ fit(); try{ var d=f.contentDocument; if(window.ResizeObserver) new ResizeObserver(fit).observe(d.body); d.addEventListener("click",function(){ setTimeout(fit,60); }); }catch(e){} });
    setInterval(fit,1500);
  })();
  </script>

"""


def wrapper(p):
    # หน้าในแอปหลัก (มีเมนูบน/ซ้ายของแอป) ที่ฝังหน้ากิจกรรมไว้ เปิดในหน้าเดียวกัน ไม่แยกหน้าต่าง
    base = open(os.path.join(ROOT, "app", p["unit"]), encoding="utf8").read()
    a = base.index('  <section class="unit-hero">'); b = base.index('  <footer class="site-footer">')
    body = WRAP_BODY % dict(part=p["act"].split("#")[1], act=p["act"], group=p["act"].split("#")[0], folder=p["folder"], unit=p["unit"], sub=p["sub"], name=p["name"])
    html = base[:a] + body + base[b:]
    html = re.sub(r"<title>.*?</title>", "<title>กิจกรรม " + p["act"] + " " + p["sub"].split(" ",1)[1] + " | วิทยาการคำนวณ ม.4</title>", html, count=1)
    open(os.path.join(ROOT, "app", p["wrap"]), "w", encoding="utf8").write(html)
    print("  wrapper -> app/" + p["wrap"])


for p in PAGES:
    build(p)
    wrapper(p)
