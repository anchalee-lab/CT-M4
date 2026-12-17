/* ===== ตั้งค่าของครู (สร้างจาก tools/activity_scenarios.py) ===== */
/*@@SC@@*/
const LINKS = SC.links;
const FORM = { url:"", fields:{} };
const CODE = SC.code;

const STEPS = ["เข้าสู่ระบบ","เกมทบทวน","ขั้นที่ 1 ระบุปัญหา","ขั้นที่ 2 รวบรวมข้อมูล (AI)","ขั้นที่ 3 ออกแบบ","ขั้นที่ 4 จำลองใน Wokwi","บทสรุป","ส่งงาน"];
const app = document.getElementById("app"), nav = document.getElementById("steps");
const esc = s => String(s??"").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const KEY = "@@KEY@@";
let D = Object.assign({ step:0, maxStep:0, room:"", no:"", name:"", partner:"", pretest:false,
  first:"", problem:"", goal:"", benefit:"", inp:"", proc:"", out:"", cond:"", need:"",
  ai:null, aiOther:"", dev:{}, q23:"", q24:"", aiSolve:null, aiSrc:"",
  plan:["","","","",""], t4:{}, tv:{}, to:{}, link:"",
  helpCircuit:false, helpCode:false, c1:"", c2:"" }, JSON.parse(JSON.stringify(SC.prefill||{})));
const D0 = JSON.parse(JSON.stringify(D));
try{ Object.assign(D, JSON.parse(localStorage.getItem(KEY)||"{}")); }catch(e){}
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(D)); }catch(e){} };
const filled = (s,n=3) => String(s||"").trim().length>=n;
const GAME = SC.game;
/* ครูเติมคำตอบตัวอย่างไว้ให้ (กิจกรรมศึกษานอกเวลาเรียน) */
const PRE = !!SC.prefill;
const preNote = () => PRE ? `<div class="tip"><b>กิจกรรมนี้ให้ศึกษาด้วยตนเองนอกเวลาเรียน</b> ครูเติมคำตอบตัวอย่างไว้ในทุกช่องแล้ว อ่านทำความเข้าใจทีละข้อ ปรับเป็นคำพูดของตนเองได้ แล้วกดไปขั้นต่อไปจนถึงส่งงาน</div>` : "";
/*@@STEP4@@*/
/* ---------- ข้อมูลขั้นที่ 4 ---------- */
const T4 = SC.t4;
const T4FIX = SC.t4fix;
const TEST = SC.test;
const numOk = v => v!=="" && v!=null && !isNaN(Number(v));
function testValid(){
  const msgs=[];
  if(!TEST.cases.every((_,i)=>numOk(D.tv[i])&&D.to[i])) return {ok:false,msgs:["บันทึกค่าที่อ่านได้และผลที่เห็นให้ครบทุกกรณี"]};
  TEST.cases.forEach((c,i)=>{ const v=Number(D.tv[i]);
    if(!(v>=TEST.range[0]&&v<=TEST.range[1])) msgs.push(`กรณีที่ ${i+1}: ${TEST.rangeMsg}`);
    else if(!(v>=c.min&&v<=c.max)) msgs.push(`กรณีที่ ${i+1} ต้องปรับให้ ${c.need}`);
    else if(D.to[i]!==c.want) msgs.push(`กรณีที่ ${i+1} (${v} ${TEST.unit}) ระบบควรเป็น “${c.want}” ถ้าในการจำลองไม่เป็นแบบนี้ ให้ตรวจตามรายการด้านล่าง`); });
  return {ok:msgs.length===0,msgs};
}
const linkOk = () => /^https?:\/\/(www\.)?wokwi\.com\/projects\/\d{6,}/i.test((D.link||"").trim());
const linkPass = () => linkOk() || (PRE && !(D.link||"").trim());
const aiName = () => D.ai==="อื่น ๆ" ? (D.aiOther.trim()||"อื่น ๆ") : (D.ai||"");

function canGo(i){
  if(i<=0) return true;
  if(i>=1 && !(D.room&&D.no&&D.name)) return false;
  if(i>=2 && !G().done) return false;
  if(i>=3 && !["first","problem","goal","benefit","inp","proc","out","cond","need"].every(k=>filled(D[k]))) return false;
  if(i>=4 && !(D.ai && (D.ai!=="อื่น ๆ"||filled(D.aiOther,2)) && SC.devices.slice(0,3).every((_,k)=>filled(D.dev[k],2)) && filled(D.q23,5)&&filled(D.q24,5) && D.aiSolve && filled(D.aiSrc,2))) return false;
  if(i>=5 && !D.plan.every(x=>filled(x))) return false;
  if(i>=6 && !(T4.every((_,k)=>D.t4[k]) && testValid().ok && linkPass())) return false;
  if(i>=7 && !(filled(D.c1,5)&&filled(D.c2,5))) return false;
  return true;
}
function missing4(){ const m=[]; const n=T4.filter((_,k)=>!D.t4[k]).length;
  if(n) m.push(`ติ๊กช่องข้อ 4.1.1–4.1.${T4.length} อีก ${n} ข้อ`); const tv=testValid(); if(!tv.ok) m.push("ข้อ 4.1.4: "+tv.msgs.join(" / ")); if(!linkPass()) m.push("วางลิงก์ Wokwi ที่บันทึกแล้ว"); return m; }

/*@@STEPS@@*/
/* ---------- 1 ขั้นที่ 1 ---------- */
function s1(){
  const H=SC.hints;
  app.innerHTML=`<section class="panel">
    <span class="eyebrow">ขั้นที่ 1 ระบุปัญหา · สถานการณ์ปัญหา</span>
    ${preNote()}
    <p class="scn">${esc(SC.scn)}</p>
    <p class="muted"><b>คำถามชวนคิด:</b> ${esc(SC.think)}</p>
    ${field("first","ความคิดแรกของฉัน (คุยกับเพื่อนคู่ก่อน แล้วเขียนด้วยคำพูดของตนเอง)",H.first,{area:1})}
  </section>
  <section class="panel">
    <span class="eyebrow">ขั้นที่ 1</span>
    <h2>ระบุและวิเคราะห์ปัญหา</h2>
    ${field("problem","1.1 ปัญหาที่พบ คือ อะไร",H.problem,{area:1})}
    ${field("goal","1.2 เป้าหมายของระบบ คือ อะไร",H.goal,{area:1})}
    ${field("benefit","1.3 ประโยชน์ที่จะได้รับ คือ อะไร",H.benefit,{area:1})}
    <div class="sub">
      <h3>1.4 วิเคราะห์ปัญหา</h3>
      <div class="ipo">
        ${field("inp","ข้อมูลอินพุต คือ",H.inp,{tag:"Input",area:PRE})}
        ${field("proc","สิ่งที่ต้องประมวลผล คือ",H.proc,{tag:"Process",area:PRE})}
        ${field("out","ผลลัพธ์ คือ",H.out,{tag:"Output",area:PRE})}
        ${field("cond","เงื่อนไขการตัดสินใจ",H.cond,{tag:"Condition",area:PRE})}
      </div>
      <p class="note">คำตอบข้อ 1.4 จะถูกนำไปเติมในพรอมท์ของขั้นที่ 2 ให้อัตโนมัติ</p>
    </div>
    ${field("need","1.5 สิ่งที่ต้องรู้เพิ่มเติมก่อนสร้างระบบนี้ คือ อะไร",H.need,{area:1})}
    ${SC.predict?`<div class="tip"><b>คาดการณ์ก่อนลงมือ:</b> ${esc(SC.predict)} <span class="note">(ตรวจคำตอบในขั้นที่ 2 และขั้นที่ 4)</span></div>`:""}
  </section>${footer("ไปขั้นที่ 2","ตอบให้ครบทุกข้อก่อน")}`;
  bindFields(["first","problem","goal","benefit","inp","proc","out","cond","need"]); bindFooter();
}
/* ---------- 2 ขั้นที่ 2 ---------- */
function promptParts(){
  const m=(v,ph)=>v.trim()?{t:v.trim(),e:false}:{t:ph,e:true};
  const PH={inp:"(ระบุข้อมูลอินพุต)",proc:"(สิ่งที่ต้องประมวลผล)",out:"(ผลลัพธ์)",cond:"(เงื่อนไขการตัดสินใจ)"};
  return SC.prompt.map(x=>typeof x==="string"?x:m(D[x.k],PH[x.k]));
}
const promptText = () => promptParts().map(p=>typeof p==="string"?p:p.t).join("");
function s2(){
  const html=promptParts().map(p=>typeof p==="string"?esc(p):`<mark class="${p.e?"empty":""}">${esc(p.t)}</mark>`).join("");
  app.innerHTML=`<section class="panel">
    <span class="eyebrow">ขั้นที่ 2</span>
    <h2>รวบรวมข้อมูลและแนวคิดที่เกี่ยวข้อง โดยใช้ AI เป็นผู้ช่วยการเรียนรู้</h2>
    ${preNote()}
    <h3>พรอมท์ของนักเรียน</h3>
    <p class="muted">ส่วนที่ไฮไลต์มาจากคำตอบข้อ 1.4 ถ้าอยากแก้ ให้กลับไปแก้ที่ขั้นที่ 1</p>
    <div class="prompt" id="ptext">${html}</div>
    <div><button class="ghost" id="cpp">คัดลอกพรอมท์</button> <span class="note" id="cppm"></span></div>
    <p class="note">นำพรอมท์ไปวางใน AI ที่ใช้ (ครูแนะนำ claude.ai เลือกใช้ AI อื่นได้) แล้วถามต่อ:</p>
    <ul class="pins">${SC.askMore.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
    <div class="tip"><b>กติกาการใช้ AI</b> ตรวจสอบคำตอบกับหนังสือเรียนหรือเว็บผู้ผลิต · สรุปด้วยคำพูดของตนเอง ไม่คัดลอกทั้งหมด · ไม่ใช้โค้ดที่ยังไม่เข้าใจ และระบุชื่อ AI ที่ใช้</div>
  </section>
  <section class="panel">
    <div class="field" style="font-weight:600">2.1 นักเรียนใช้ AI ชื่ออะไร<span>${seg("ai",["Claude","ChatGPT","Gemini","อื่น ๆ"],D.ai)}</span></div>
    <input type="text" id="aiOther" class="other" value="${esc(D.aiOther)}" placeholder="ระบุชื่อ AI" ${D.ai==="อื่น ๆ"?"":"hidden"}>
    <div class="sub">
      <h3>2.2 ข้อมูลที่ได้จาก AI: วงจรนี้ใช้อุปกรณ์อะไรบ้าง</h3>
      <div class="ipo">${SC.devices.map((l,k)=>`<label class="field">${esc(l)}<input type="text" data-dev="${k}" value="${esc(D.dev[k]||"")}" ${k===3?'placeholder="(ไม่บังคับ)"':""}></label>`).join("")}</div>
      ${hint("ดูชื่ออุปกรณ์จากคำอธิบายหรือรายการอุปกรณ์ที่ AI ตอบมา ถ้า AI ไม่ได้บอก ให้ถาม AI ต่อว่า “วงจรนี้ใช้อุปกรณ์อะไรบ้าง”")}
    </div>
    <div class="sub">
      ${field("q23","2.3 "+SC.q23.label,SC.q23.hint,{area:1})}
      ${field("q24","2.4 "+SC.q24.label,SC.q24.hint,{area:1})}
    </div>
    <div class="sub">
      <div class="field" style="font-weight:600">2.5 ข้อมูลที่ได้จาก AI สามารถแก้ปัญหาได้หรือไม่<span>${seg("aiSolve",["ได้","ได้บางส่วน","ไม่ได้"],D.aiSolve)}</span></div>
      ${field("aiSrc","ตรวจสอบคำตอบของ AI กับแหล่งใด","เช่น หนังสือเรียน เว็บผู้ผลิตเซนเซอร์ หรือเอกสารคำสั่งของ Arduino")}
    </div>
    <details class="hint"><summary>${esc(SC.know.title)} (เปิดดูหลังตอบเองแล้ว)</summary><div style="margin-top:8px">${SC.know.html}</div></details>
  </section>${footer("ไปขั้นที่ 3","ตอบข้อ 2.1–2.5 ให้ครบ")}`;
  document.getElementById("cpp").onclick=()=>copyText(promptText(),document.getElementById("cppm"),document.getElementById("ptext"),"คัดลอกแล้ว นำไปวางใน AI");
  bindFields(["q23","q24","aiSrc","aiOther"]);
  app.querySelectorAll("[data-dev]").forEach(x=>x.oninput=()=>{ D.dev[x.dataset.dev]=x.value; save(); refreshNext(); });
  bindSeg(k=>{ if(k==="ai") document.getElementById("aiOther").hidden=D.ai!=="อื่น ๆ"; });
  bindFooter();
}
/* ---------- 3 ขั้นที่ 3 ---------- */
function s3(){
  const done=D.plan.every(x=>filled(x));
  app.innerHTML=`<section class="panel">
    <span class="eyebrow">ขั้นที่ 3</span>
    <h2>ออกแบบวิธีการแก้ปัญหา</h2>
    ${preNote()}
    <p>เขียนขั้นตอนการทำงานของระบบ (อัลกอริทึม) 5 ขั้น</p>
    <ol class="plan">${D.plan.map((v,i)=>`<li><span>${i+1}.</span><input type="text" data-plan="${i}" value="${esc(v)}" aria-label="ขั้นตอนที่ ${i+1}"></li>`).join("")}</ol>
    ${hint(SC.planHint)}
    <details class="hint" id="planex" ${done?"":"hidden"}><summary>เทียบกับตัวอย่างของครู (เปิดได้เมื่อเขียนครบ 5 ขั้นแล้ว)</summary>
      <ol class="do" style="margin-top:6px">${SC.planEx.map(x=>`<li>${esc(x)}</li>`).join("")}</ol></details>
  </section>${footer("ไปขั้นที่ 4","เขียนให้ครบ 5 ขั้นตอน")}`;
  app.querySelectorAll("[data-plan]").forEach(x=>x.oninput=()=>{ D.plan[+x.dataset.plan]=x.value; save(); document.getElementById("planex").hidden=!D.plan.every(y=>filled(y)); refreshNext(); });
  bindFooter();
}
/* ---------- 4 ขั้นที่ 4 ---------- */
function s4(){
  app.innerHTML=`<section class="panel">
    <span class="eyebrow">ขั้นที่ 4 วางแผนและดำเนินการแก้ปัญหา · 4.1 จำลอง</span>
    <h2>ดำเนินการแก้ปัญหาด้วย Online Simulation (Wokwi)</h2>
    ${preNote()}
    ${SC.circuitImg?`<h3>ภาพวงจรใน Wokwi</h3>${ex(SC.circuitImg[0],SC.circuitImg[1])}`:""}
    ${checks("t4",T4)}
    <div class="links">${link(LINKS.wokwiNew,"เปิด Wokwi (Arduino Uno)",true)}</div>
    <p class="note">ถ้าวงจรหรือโค้ดจาก AI ใช้ไม่ได้ เปิดตัวช่วยด้านล่างได้ การเปิดตัวช่วยจะถูกบันทึกในผลงาน</p>
    ${helper("helpCircuit","ตัวช่วย: ศึกษาการต่อวงจรด้วยตนเอง",`
      <ul class="pins">${SC.pins.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
      <div class="links">${link(LINKS.clip,"ดูคลิปสาธิตการต่อวงจรทีละขั้น",true)}${link(LINKS.wokwi,"เปิดวงจรต้นแบบใน Wokwi",true)}</div>`)}
    ${helper("helpCode","ตัวช่วย: โค้ดของครู",`<div class="codehead"><span class="note">${esc(SC.codeNote)}</span><span><button class="ghost" id="cpc">คัดลอกโค้ด</button> <span class="note" id="cpcm"></span></span></div><pre class="code" id="code">${highlight(CODE)}</pre>`)}
  </section>
  <section class="panel">
    <h2>4.1.4 ทดสอบให้ครบทุกกรณี และบันทึกผล</h2>
    <p class="note">${esc(TEST.intro)}</p>
    <div class="rec">${TEST.cases.map((c,i)=>`<div class="card"><b>กรณีที่ ${i+1} ${esc(c.label)}</b>
        <label class="field">${esc(TEST.valLabel)}<input type="number" data-tv="${i}" inputmode="decimal" value="${esc(D.tv[i]??"")}"></label>
        <div>${esc(TEST.outLabel)} ${seg("to:"+i,TEST.outs,D.to[i])}</div></div>`).join("")}</div>
    <p class="note">${esc(TEST.howto)}</p>
    <div id="tfb"></div>
    <details id="fixbox"><summary><b>ผลไม่เป็นไปตามที่คาด ตรวจตรงนี้</b></summary><div class="tip" style="margin-top:8px"><ul class="checks">${T4FIX.map(x=>`<li>• ${esc(x)}</li>`).join("")}</ul></div></details>
  </section>
  <section class="panel">
    <h2>ภาระงาน: ลิงก์งาน Wokwi ของนักเรียน${PRE?" (ไม่บังคับ)":""}</h2>
    <label class="field">วางลิงก์งานใน Wokwi<input type="text" id="link" value="${esc(D.link)}" placeholder="https://wokwi.com/projects/..."></label>
    <p class="note">กดปุ่ม Save (ต้องเข้าสู่ระบบ Wokwi ก่อน) แล้วคัดลอกลิงก์จากแถบที่อยู่ ลิงก์ที่บันทึกแล้วจะมีตัวเลขต่อท้าย เช่น wokwi.com/projects/123456789…${PRE?" ถ้าได้ลองต่อวงจรใน Wokwi ด้วยตนเอง ให้วางลิงก์ไว้ ครูจะดูเป็นผลงานเพิ่มเติม":""}</p>
    <div id="lfb"></div>
  </section>${footer("ไปบทสรุป","ติ๊กข้อ 4.1.1–4.1."+T4.length+" ให้ครบ บันทึกผล 4.1.4 ให้ถูกต้อง"+(PRE?"":" และวางลิงก์ Wokwi"))}`;
  const fb=()=>{ const v=testValid(), el=document.getElementById("tfb");
    const any=TEST.cases.some((_,i)=>numOk(D.tv[i]));
    el.innerHTML = !any ? "" : v.ok ? `<div class="fb ok">บันทึกผลถูกต้อง: ${TEST.cases.map((c,i)=>`${esc(D.tv[i])} ${esc(TEST.unit)} → ${esc(c.want)}`).join(" · ")} ระบบทำงานตามเงื่อนไขทุกกรณี</div>`
      : `<div class="fb no">${v.msgs.map(esc).join("<br>")}</div>`;
    if(!v.ok && TEST.cases.every((_,i)=>numOk(D.tv[i])&&D.to[i])) document.getElementById("fixbox").open=true; };
  const lfb=()=>{ document.getElementById("lfb").innerHTML = !D.link ? "" : linkOk() ? `<div class="fb ok">เป็นลิงก์งาน Wokwi แล้ว ก่อนไปต่อ ให้กด <a href="${esc(D.link)}" target="_blank" rel="noopener">เปิดลิงก์นี้</a> ดูว่าเห็นวงจรของตัวเองจริง</div>` : `<div class="fb no">ลิงก์ต้องเป็นงานที่บันทึกแล้วใน wokwi.com/projects/ ตามด้วยตัวเลข (ลิงก์ projects/new ยังไม่ได้บันทึก)</div>`; };
  app.querySelectorAll("[data-tv]").forEach(x=>x.oninput=()=>{ D.tv[x.dataset.tv]=x.value; save(); fb(); refreshNext(); });
  app.querySelectorAll('[data-seg^="to:"]').forEach(b=>b.onclick=()=>{ const i=b.dataset.seg.split(":")[1]; D.to[i]=b.dataset.v; save();
    app.querySelectorAll(`[data-seg="${b.dataset.seg}"]`).forEach(x=>x.classList.toggle("sel",x===b)); fb(); refreshNext(); });
  document.getElementById("link").oninput=e=>{ D.link=e.target.value.trim(); save(); lfb(); refreshNext(); };
  bindChecks(); bindHelpers();
  document.getElementById("cpc").onclick=()=>copyText(CODE,document.getElementById("cpcm"),document.getElementById("code"),"คัดลอกแล้ว นำไปวางใน Wokwi");
  fb(); lfb(); bindFooter(); refreshNext();
}
/* ---------- 5 บทสรุป ---------- */
function s5(){
  app.innerHTML=`<section class="panel">
    <h2>บทสรุปก่อนส่งงาน</h2>
    ${preNote()}
    ${field("c1","1. ข้อมูลที่ได้จาก AI ทำงานได้ถูกต้องหรือไม่ ต้องแก้ไขอะไรบ้าง","ตอบว่าถูกหรือไม่ แล้วยกหลักฐานจากผลการทดสอบข้อ 4.1.4 ถ้าต้องแก้ บอกว่าแก้อะไร (เช่น ขา เงื่อนไข หรือค่าเกณฑ์)",{area:1})}
    ${field("c2","2. การวิเคราะห์ปัญหาในขั้นที่ 1 มีผลต่อพรอมท์และคำตอบของ AI อย่างไร","ย้อนดูคำตอบข้อ 1.4 และพรอมท์ในขั้นที่ 2 ถ้า Input, Output หรือค่าเกณฑ์ไม่ชัด คำตอบของ AI จะเป็นอย่างไร",{area:1})}
  </section>${footer("ไปส่งงาน","ตอบบทสรุปทั้ง 2 ข้อ")}`;
  bindFields(["c1","c2"]); bindFooter();
}
/* ---------- 6 ส่งงาน ---------- */
function s6(){
  const who=`เลขที่ ${D.no} ${D.name} (คู่กับเลขที่ ${D.partner||"-"})`;
  const step1=`ความคิดแรก: ${D.first.trim()}\n1.1 ปัญหา: ${D.problem.trim()}\n1.2 เป้าหมาย: ${D.goal.trim()}\n1.3 ประโยชน์: ${D.benefit.trim()}\n1.4 Input: ${D.inp.trim()} | Process: ${D.proc.trim()} | Output: ${D.out.trim()} | เงื่อนไข: ${D.cond.trim()}\n1.5 สิ่งที่ต้องรู้เพิ่ม: ${D.need.trim()}`;
  const step2=`2.1 AI ที่ใช้: ${aiName()}\n2.2 ${SC.devices.map((l,k)=>`${l.replace(/ คือ$| ได้แก่$/,"")}: ${(D.dev[k]||"-").trim()}`).join(" | ")}\n2.3 ${D.q23.trim()}\n2.4 ${D.q24.trim()}\n2.5 ข้อมูลจาก AI แก้ปัญหา: ${D.aiSolve} · ตรวจสอบกับ: ${D.aiSrc.trim()}`;
  const step3=D.plan.map((x,i)=>`${i+1}. ${x.trim()}`).join("\n");
  const step4=TEST.cases.map((c,i)=>`กรณีที่ ${i+1} ${c.label}: ${D.tv[i]} ${TEST.unit} → ${D.to[i]}`).join("; ");
  const pre=!LINKS.pretest?"-":D.pretest?"ทำแล้ว":"ยังไม่ได้ยืนยัน";
  const mode=PRE?"ศึกษานอกเวลา (ครูเติมคำตอบตัวอย่าง)":"ทำในคาบ";
  const helperTxt=[D.helpCircuit?"การต่อวงจรของครู":"",D.helpCode?"โค้ดของครู":""].filter(Boolean).join(", ")||"ไม่ใช้";
  const concl=`1) ${D.c1.trim()}\n2) ${D.c2.trim()}`;
  let href="";
  if(FORM.url){ const f=FORM.fields, p=new URLSearchParams({usp:"pp_url"}); const put=(k,v)=>{ if(f[k]) p.set(f[k],v); };
    put("name",who); put("room",D.room); put("mode",mode); put("step1",(FORM.fields.gameTotal?"":gameText()+"\n")+step1); put("step2",step2); put("step3",step3); put("step4",step4); put("wokwi",D.link||"-"); put("pretest",pre); put("conclusion",concl); put("helper",helperTxt); putGame(put);
    href=FORM.url.split("?")[0]+"?"+p.toString(); }
  const all=[`ห้อง ${D.room}`,who,"รูปแบบ: "+mode,"แบบทดสอบก่อนเรียน: "+pre,gameText(),"ขั้นที่ 1\n"+step1,"ขั้นที่ 2\n"+step2,"ขั้นที่ 3\n"+step3,"ขั้นที่ 4: "+step4,"ลิงก์ Wokwi: "+(D.link||"-"),"ตัวช่วยที่ใช้: "+helperTxt,"บทสรุป\n"+concl].join("\n\n");
  app.innerHTML=`<section class="panel sum">
    <h2>ตรวจผลงานก่อนส่ง</h2>
    <dl><dt>ผู้เรียน</dt><dd>ห้อง ${esc(D.room)} · ${esc(who)}</dd>
      <dt>แบบทดสอบก่อนเรียน</dt><dd>${esc(pre)}</dd>
      <dt>เกมทบทวน</dt><dd>${esc(gameText())}</dd>
      <dt>ขั้นที่ 1</dt><dd>${esc(step1)}</dd><dt>ขั้นที่ 2</dt><dd>${esc(step2)}</dd>
      <dt>ขั้นที่ 3</dt><dd>${esc(step3)}</dd><dt>ขั้นที่ 4</dt><dd>${esc(step4)}</dd>
      <dt>ลิงก์ Wokwi</dt><dd>${D.link?`<a href="${esc(D.link)}" target="_blank" rel="noopener">${esc(D.link)}</a>`:"-"}</dd>
      <dt>ตัวช่วยที่ใช้</dt><dd>${esc(helperTxt)}</dd><dt>บทสรุป</dt><dd>${esc(concl)}</dd></dl>
  </section>
  <section class="panel">
    <h2>ส่งงาน</h2>
    <ol class="do"><li>ตรวจคำตอบด้านบน ถ้าต้องแก้ กดชื่อขั้นที่แถบด้านบนเพื่อกลับไปแก้</li>
      <li>กดปุ่มส่งงาน แบบฟอร์มจะกรอกคำตอบไว้ให้แล้ว</li><li>ตรวจอีกครั้งในแบบฟอร์ม แล้วกด “ส่ง”</li></ol>
    ${href?`<div>${link(href,"ส่งงาน")}</div>`:`<p class="tip">ครูยังไม่ได้เชื่อมแบบฟอร์มส่งงาน ให้คัดลอกผลงานด้านล่างไปส่งตามช่องทางที่ครูกำหนด</p>`}
    <details ${href?"":"open"}><summary class="note">คัดลอกผลงานทั้งหมดเป็นข้อความ</summary>
      <pre class="code" id="allt" style="white-space:pre-wrap;margin-top:8px">${esc(all)}</pre>
      <button class="ghost" id="cpall">คัดลอก</button> <span class="note" id="cpm"></span></details>
  </section>${footer("")}
  <p class="note">คำตอบบันทึกไว้ในเบราว์เซอร์นี้ระหว่างทำ ถ้าปิดหน้าแล้วเปิดใหม่บนเครื่องเดิมจะทำต่อได้ แต่เครื่องในห้องปฏิบัติการอาจล้างข้อมูลเมื่อปิดเครื่อง ถ้าทำไม่เสร็จในคาบแรก ให้คัดลอกผลงานเก็บไว้ก่อน</p>
  <div class="actions"><span></span><button class="ghost" id="reset">เริ่มใหม่สำหรับคนถัดไป</button></div>
  <div id="resetbox" hidden class="tip">ล้างคำตอบทั้งหมดในเครื่องนี้? <button id="resetyes">ล้างข้อมูล</button> <button class="ghost" id="resetno">ยกเลิก</button></div>`;
  document.getElementById("cpall").onclick=()=>copyText(all,document.getElementById("cpm"),document.getElementById("allt"));
  document.getElementById("reset").onclick=()=>document.getElementById("resetbox").hidden=false;
  document.getElementById("resetno").onclick=()=>document.getElementById("resetbox").hidden=true;
  document.getElementById("resetyes").onclick=()=>{ try{localStorage.removeItem(KEY);}catch(e){} D=JSON.parse(JSON.stringify(D0)); render(); window.scrollTo({top:0}); };
  bindFooter();
}
