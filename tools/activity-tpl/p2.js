const LINKS = SC.links;
const FORM = { url:"", fields:{} };
const CODE1 = SC.code, CODE2 = SC.code;
const STEPS = ["เข้าสู่ระบบ","เกมทบทวน","ขั้นที่ 4 เตรียมอุปกรณ์","ขั้นที่ 4 ต่อวงจรจริง","ขั้นที่ 4 ทดสอบระบบ","ท้าทาย (เสริม)","ขั้นที่ 5 ทดสอบ ประเมินและสะท้อนคิด","ขั้นที่ 6 นำเสนอผลงาน","ส่งผลงาน"];
const app = document.getElementById("app"), nav = document.getElementById("steps");
const esc = s => String(s??"").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const KEY = "@@KEY@@";
let D = Object.assign({ step:0, maxStep:0, room:"", no:"", name:"", partner:"", role:"",
  thr:(SC.test.thr?String(SC.test.thr.def):""), mat:{}, build:{}, buildOk:null, bfix:{}, bq:null, tv:{}, to:{}, tfix:{},
  ch1:"", ch2:"", ex1:"", ex2:"", ideas:["","",""], self:{}, team:{}, r1:"", r2:"", r4:"", rq:{}, ideaPlan:"", video:"", vchk:{}, posttest:false },
  JSON.parse(JSON.stringify(SC.prefill||{})));
const D0 = JSON.parse(JSON.stringify(D));
try{ Object.assign(D, JSON.parse(localStorage.getItem(KEY)||"{}")); }catch(e){}
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(D)); }catch(e){} };
const filled = (s,n=2) => String(s||"").trim().length>=n;
const GAME = SC.game;
const PRE = !!SC.prefill;
const preNote = () => PRE ? `<div class="tip"><b>กิจกรรมนี้ให้ศึกษาด้วยตนเองนอกเวลาเรียน</b> ครูเติมคำตอบตัวอย่างไว้ในทุกช่องแล้ว อ่านทำความเข้าใจทีละข้อ ปรับเป็นคำพูดของตนเองได้ ถ้ามีอุปกรณ์ ลองต่อวงจรจริงตามขั้นตอน แล้วกดไปขั้นต่อไปจนถึงส่งผลงาน</div>` : "";
/*@@HELPERS@@*/
function area(id,label,ph){ return `<label class="field">${label}<textarea id="${id}" placeholder="${esc(ph||"")}">${esc(D[id])}</textarea></label>`; }
function bindAreas(ids){ ids.forEach(k=>{ const el=document.getElementById(k); if(el) el.oninput=e=>{ D[k]=e.target.value; save(); refreshNext(); }; }); }

/* ---------- เงื่อนไขผ่านแต่ละขั้น ---------- */
const MAT = SC.mat, BUILD = SC.build, BFIX = SC.buildFix, TEST = SC.test, TFIX = SC.testFix;
const numOk = v => v!=="" && v!=null && !isNaN(Number(v));
const thrVal = () => TEST.thr ? Number(D.thr) : NaN;
function testValid(){
  const msgs=[];
  if(!TEST.cases.every((_,i)=>numOk(D.tv[i])&&D.to[i])) return {ok:false,msgs:["บันทึกค่าที่อ่านได้และผลที่เห็นให้ครบทุกกรณี"]};
  const t=thrVal();
  if(TEST.thr && !(numOk(D.thr)&&t>=TEST.thr.min&&t<=TEST.thr.max)) return {ok:false,msgs:[TEST.thr.msg]};
  TEST.cases.forEach((c,i)=>{ const v=Number(D.tv[i]);
    const inCase = c.rel==="le" ? v<=t : c.rel==="gt" ? v>t : (v>=c.min&&v<=c.max);
    if(!(v>=TEST.range[0]&&v<=TEST.range[1])) msgs.push(`กรณีที่ ${i+1}: ${TEST.rangeMsg}`);
    else if(!inCase) msgs.push(`กรณีที่ ${i+1} ต้องทำให้ ${String(c.need).replace("{t}",t)}`);
    else if(D.to[i]!==c.want) msgs.push(`กรณีที่ ${i+1} (${v} ${TEST.unit}) ตามโปรแกรมควรเป็น “${c.want}” ถ้าของจริงไม่เป็นแบบนี้ ให้ตรวจตามรายการด้านล่าง`); });
  return {ok:msgs.length===0,msgs};
}
const SELF = SC.self;
const LEVELS = [["3","ดีมาก"],["2","ดี"],["1","ควรปรับปรุง"]];
const LEVEL_HINT = "3 ดีมาก = ทำได้ครบและถูกต้องด้วยตนเอง · 2 ดี = ทำได้ แต่ต้องแก้หลายครั้งหรือมีคนช่วย · 1 ควรปรับปรุง = ยังทำไม่สำเร็จ";
const TEAM = ["แบ่งหน้าที่กันชัดเจน และทำหน้าที่ของตนครบ","ช่วยกันหาสาเหตุและแก้ปัญหาเมื่อวงจรหรือโปรแกรมไม่ทำงาน","สื่อสาร รับฟังความคิดเห็นของกันและกัน"];
const didChal = () => !!(D.ch1.trim()||D.ch2.trim());
const CHAL_I = SELF.findIndex(x=>x[0]==="การตอบโจทย์ท้าทาย");
const selfIdx = () => SELF.map((_,i)=>i).filter(i=>i!==CHAL_I||didChal());
const selfMax = () => selfIdx().length*3;
const selfAll = () => selfIdx().every(i=>D.self[i]);
const selfScore = () => selfIdx().reduce((a,i)=>a+(+D.self[i]||0),0);
const selfLevel = sc => { const r=sc/selfMax(); return r>=0.85?"ดีมาก":r>=0.6?"ดี":"ควรปรับปรุง"; };
const evalDone = () => filled(D.ex1,5) && filled(D.ex2,5) && selfAll() && TEAM.every((_,i)=>D.team[i]) && filled(D.r1) && filled(D.r2) && filled(D.r4)
    && SC.refl.every((_,i)=>filled(D.rq[i],5)) && D.ideas.filter(x=>x.trim()).length>=2 && filled(D.ideaPlan);
function selfText(){ return selfIdx().map(i=>`${SELF[i][0]}: ${D.self[i]||"-"}`).join("; ")+` · รวม ${selfScore()}/${selfMax()} (${selfLevel(selfScore())})`; }
function reflectText(){ return `ทำได้ดี: ${D.r1.trim()}\nปัญหาและวิธีแก้: ${D.r2.trim()}\n${SC.refl.map((q,i)=>`${q[0]}: ${(D.rq[i]||"").trim()}`).join("\n")}\nการทำงานร่วมกัน: ${TEAM.map((t,i)=>`${i+1}) ${D.team[i]||"-"}`).join(" ")}\nข้อเสนอแนะครั้งต่อไป: ${D.r4.trim()}`; }
const VSHARE = [
  "เปิด Google Drive ของนักเรียน (drive.google.com) กด ใหม่ → อัปโหลดไฟล์ แล้วเลือกคลิป",
  "คลิกขวาที่คลิป → แชร์ → แชร์",
  "ที่ “การเข้าถึงทั่วไป” เปลี่ยนจาก “จำกัด” เป็น “ทุกคนที่มีลิงก์” (Anyone with the link) และบทบาทเป็น “ผู้มีสิทธิ์อ่าน” (Viewer)",
  "กด คัดลอกลิงก์ แล้ววางในช่องด้านล่าง"];
function videoCheck(u){
  u=(u||"").trim(); if(!u) return {ok:false,msg:""};
  if(!/^https:\/\/(drive|docs)\.google\.com\//.test(u)) return {ok:false,msg:"ลิงก์ต้องเป็นลิงก์จาก Google Drive ขึ้นต้นด้วย https://drive.google.com/"};
  if(!/\/file\/d\/[\w-]{10,}|[?&]id=[\w-]{10,}/.test(u)) return {ok:false,msg:"ลิงก์นี้ยังไม่ใช่ลิงก์ของไฟล์คลิป ให้คลิกขวาที่ไฟล์คลิป → แชร์ → คัดลอกลิงก์"};
  return {ok:true,msg:""};
}
const presentDone = () => (PRE && !(D.video||"").trim()) || (SC.vclip.every((_,i)=>D.vchk[i]) && videoCheck(D.video).ok && D.vchk.shared);
function ideasText(){ return D.ideas.filter(x=>x.trim()).map((x,i)=>`${i+1}. ${x.trim()}`).join("\n")+`\nแนวคิดต่อยอด: ${D.ideaPlan.trim()}`; }
function canGo(i){
  if(i<=0) return true;
  if(i>=1 && !(D.room&&D.no&&D.name)) return false;
  if(i>=2 && !G().done) return false;
  if(i>=3 && MAT.some((_,k)=>!D.mat[k])) return false;
  if(i>=4 && !(BUILD.every((_,k)=>D.build[k]) && D.buildOk==="ใช่")) return false;
  if(i>=5 && !testValid().ok) return false;
  if(i>=7 && !evalDone()) return false;
  if(i>=8 && !presentDone()) return false;
  return true;
}
function renderNav(){
  nav.innerHTML = STEPS.map((t,i)=>`<button class="step ${i===D.step?"on":i<D.step||i<=D.maxStep&&canGo(i+1)?"done":""}" data-s="${i}" ${i<=D.maxStep?"":"disabled"}>${i+1}. ${t}</button>`).join("");
  nav.querySelectorAll(".step").forEach(b=>b.onclick=()=>go(+b.dataset.s));
}
function go(i){ D.step=i; D.maxStep=Math.max(D.maxStep,i); save(); render(); window.scrollTo({top:0}); }
function footer(nextLabel,why){
  const ok=canGo(D.step+1);
  return `<div class="actions">${D.step>0?`<button class="ghost" id="back">ย้อนกลับ</button>`:"<span></span>"}
    ${nextLabel?`<button id="next" ${ok?"":"disabled"}>${nextLabel}</button>`:""}</div>
    ${why?`<p class="note" id="why" style="text-align:right" ${ok?"hidden":""}>${why}</p>`:""}`;
}
function bindFooter(){
  const b=document.getElementById("back"); if(b) b.onclick=()=>go(D.step-1);
  const n=document.getElementById("next"); if(n) n.onclick=()=>{ if(canGo(D.step+1)) go(D.step+1); };
}
function refreshNext(){ const ok=canGo(D.step+1); const n=document.getElementById("next"); if(n) n.disabled=!ok; const w=document.getElementById("why"); if(w) w.hidden=ok; renderNav(); }
/* ---------- 0 เข้าสู่ระบบ ---------- */
function s0(){
  app.innerHTML=`<section class="panel">
    <h2>ข้อมูลผู้เรียน</h2>
    <p class="muted">จับคู่กับเพื่อนคนเดิม คนหนึ่งต่อวงจร อีกคนเขียนโปรแกรม แต่ละคนส่งผลงานของตัวเอง</p>
    <div class="row">
      <label class="field">ห้อง<input type="text" id="room" value="${esc(D.room)}" placeholder="เช่น 4/12"></label>
      <label class="field" style="flex:0 1 120px">เลขที่<input type="number" id="no" inputmode="numeric" value="${esc(D.no)}"></label>
    </div>
    <label class="field">ชื่อ-สกุล<input type="text" id="name" value="${esc(D.name)}"></label>
    <div class="row">
      <label class="field">เลขที่ของเพื่อนคู่<input type="text" id="partner" value="${esc(D.partner)}" placeholder="เช่น 15"></label>
      <div class="field" style="font-weight:600">หน้าที่ของฉัน<span>${seg("role",["ต่อวงจร","เขียนโปรแกรม"],D.role)}</span></div>
    </div>
  </section>${footer("เริ่มเกมทบทวน")}`;
  ["room","no","name","partner"].forEach(k=>document.getElementById(k).oninput=e=>{ D[k]=e.target.value.trim(); save(); refreshNext(); });
  bindSeg(); bindFooter();
}
/* ---------- 2 เตรียมอุปกรณ์ ---------- */
function s1(){
  app.innerHTML=`<section class="panel">
    <span class="eyebrow">ขั้นที่ 4 วางแผนและดำเนินการแก้ปัญหา · 4.2 สร้างชิ้นงานจริง</span>
    <h2>ผลลัพธ์ที่ต้องทำให้ได้</h2>
    ${preNote()}
    <p class="scn">${esc(SC.goal)}</p>
    ${LINKS.clip?`<div class="links">${link(LINKS.clip,"ดูคลิปผลลัพธ์/สาธิตการต่อวงจร",true)}</div>`:""}
  </section>
  <section class="panel">
    <h2>ตรวจวัสดุอุปกรณ์ (ต่อ 1 คู่)</h2>
    <p class="muted">ติ๊กเมื่อได้รับครบ ต้องครบทุกข้อจึงไปขั้นต่อไปได้</p>
    ${checks("mat",MAT)}
  </section>${footer("ไปต่อวงจรจริง","ติ๊กอุปกรณ์ให้ครบทุกข้อ")}`;
  bindChecks(refreshNext); bindFooter();
}
/* ---------- 3 ต่อวงจรจริง ---------- */
function s2(){
  app.innerHTML=`<section class="panel">
    <span class="eyebrow">ขั้นที่ 4 · 4.2 ต่อวงจรจริงและอัปโหลดโปรแกรม</span>
    <h2>ทำตามขั้นตอน</h2>
    ${preNote()}
    ${SC.circuitImg?`<h3>ภาพวงจร</h3><figure style="margin:0"><a href="img/${SC.circuitImg[0]}" target="_blank" rel="noopener"><img src="img/${SC.circuitImg[0]}" alt="${esc(SC.circuitImg[1])}" style="display:block;max-width:100%;height:auto;border:1px solid var(--line);border-radius:10px;background:#fff"></a><figcaption class="note">${esc(SC.circuitImg[1])} · แตะภาพเพื่อดูขนาดเต็ม</figcaption></figure>`:""}
    <details><summary class="note">รายการต่อขา (ข้อความ)</summary><ul class="pins">${SC.pins.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></details>
    ${checks("build",BUILD)}
    ${codeBlock("1","โค้ดสำหรับวงจรจริง",CODE1)}
    <p class="note">${esc(SC.codeNote)}</p>
  </section>
  <section class="panel">
    <h2>สังเกตผล</h2>
    <p>${esc(SC.buildCheck)}</p>
    <div>${seg("buildOk",["ใช่","ยังไม่ใช่"],D.buildOk)}</div>
    <div id="fix1" ${D.buildOk==="ยังไม่ใช่"?"":"hidden"} class="tip"><b>ตรวจทีละจุด Input → Process → Output แล้วกด Upload ใหม่</b>${checks("bfix",BFIX)}</div>
    <div id="q1" ${D.buildOk==="ใช่"?"":"hidden"} style="display:flex;flex-direction:column;gap:8px">
      <h3>ลองคิด: ${esc(SC.buildQ.q)}</h3>
      <div>${seg("bq",SC.buildQ.opts,D.bq)}</div>
      <div id="q1fb"></div>
    </div>
  </section>${footer("ไปทดสอบระบบ","ติ๊กขั้นตอนให้ครบ และระบบต้องทำงานได้ (ตอบ “ใช่”)")}`;
  const fb=()=>{ const el=document.getElementById("q1fb"); if(!D.bq){el.innerHTML="";return;}
    el.innerHTML = D.bq===SC.buildQ.opts[SC.buildQ.ans] ? `<div class="fb ok">ถูกต้อง ${esc(SC.buildQ.why)}</div>` : `<div class="fb no">ยังไม่ใช่ ${esc(SC.buildQ.why)}</div>`; };
  bindChecks(refreshNext); bindCopy(); fb();
  bindSeg(k=>{ if(k==="buildOk"){ document.getElementById("fix1").hidden=D.buildOk!=="ยังไม่ใช่"; document.getElementById("q1").hidden=D.buildOk!=="ใช่"; } if(k==="bq") fb(); refreshNext(); });
  bindFooter();
}
/* ---------- 4 ทดสอบระบบ ---------- */
function s3(){
  app.innerHTML=`<section class="panel">
    <span class="eyebrow">ขั้นที่ 4 · ทดสอบระบบจริงให้ครบทุกกรณี</span>
    <h2>ทดสอบและบันทึกผล</h2>
    ${preNote()}
    <p class="muted">${esc(TEST.intro)}</p>
    ${TEST.thr?`<label class="field" style="flex:none;max-width:320px">${esc(TEST.thr.label)}<input type="number" id="thr" inputmode="decimal" value="${esc(D.thr??"")}"></label>`:""}
    <div class="rec">${TEST.cases.map((c,i)=>`<div class="card"><b>กรณีที่ ${i+1} ${esc(c.label)}</b>
        <label class="field">${esc(TEST.valLabel)}<input type="number" data-tv="${i}" inputmode="decimal" value="${esc(D.tv[i]??"")}"></label>
        <div>${esc(TEST.outLabel)} ${seg("to:"+i,TEST.outs,D.to[i])}</div></div>`).join("")}</div>
    <p class="note">${esc(TEST.howto)}</p>
    <div id="tfb"></div>
    <details ${Object.values(D.tfix||{}).some(Boolean)?"open":""} id="fixbox"><summary><b>ระบบไม่ทำงานตามโปรแกรม ตรวจตรงนี้</b></summary><div class="tip" style="margin-top:8px">${checks("tfix",TFIX)}</div></details>
  </section>${footer("ไปโจทย์ท้าทาย","บันทึกผลทุกกรณีให้ถูกต้องตามโปรแกรม")}`;
  const fb=()=>{ const v=testValid(), el=document.getElementById("tfb"); const any=TEST.cases.some((_,i)=>numOk(D.tv[i]));
    el.innerHTML = !any ? "" : v.ok ? `<div class="fb ok">บันทึกผลถูกต้องตามโปรแกรม: ${TEST.cases.map((c,i)=>`${esc(D.tv[i])} ${esc(TEST.unit)} → ${esc(c.want)}`).join(" · ")}</div>`
      : `<div class="fb no">${v.msgs.map(esc).join("<br>")}</div>`; refreshNext(); };
  app.querySelectorAll("[data-tv]").forEach(x=>x.oninput=()=>{ D.tv[x.dataset.tv]=x.value; save(); fb(); });
  const th=document.getElementById("thr"); if(th) th.oninput=e=>{ D.thr=e.target.value; save(); fb(); };
  app.querySelectorAll('[data-seg^="to:"]').forEach(b=>b.onclick=()=>{ const i=b.dataset.seg.split(":")[1]; D.to[i]=b.dataset.v; save();
    app.querySelectorAll(`[data-seg="${b.dataset.seg}"]`).forEach(x=>x.classList.toggle("sel",x===b)); fb(); });
  bindChecks(); fb(); bindFooter();
}
/* ---------- 5 ท้าทาย ---------- */
function s4(){
  app.innerHTML=`<section class="panel">
    <span class="eyebrow">ส่วนเสริม · ไม่บังคับ</span>
    <h2>โจทย์ท้าทาย: ต่อยอดระบบให้ฉลาดขึ้น</h2>
    <p class="tip">สำหรับคนที่ทำงานหลักเสร็จแล้วและยังมีเวลาเหลือ ถ้าไม่ทำ กดปุ่ม “ข้าม” ได้เลย ถ้าทำ ข้อนี้จะถูกนำไปประเมินตนเองในขั้นที่ 5 ด้วย</p>
    ${area("ch1","1) "+SC.chal[0][0],SC.chal[0][1])}
    ${area("ch2","2) "+SC.chal[1][0],SC.chal[1][1])}
  </section>${footer("ข้าม ไปประเมินและสะท้อนคิด")}`;
  const lab=()=>{ const n=document.getElementById("next"); if(n) n.textContent=didChal()?"ไปประเมินและสะท้อนคิด":"ข้าม ไปประเมินและสะท้อนคิด"; };
  ["ch1","ch2"].forEach(k=>document.getElementById(k).oninput=e=>{ D[k]=e.target.value; save(); refreshNext(); lab(); });
  lab(); bindFooter();
}
/* ---------- 6 ขั้นที่ 5 ทดสอบ ประเมินและสะท้อนคิด ---------- */
function s5(){
  const lv=(name,val)=>`<span class="seg" role="group">${LEVELS.map(([v,l])=>`<button type="button" data-lv="${name}" data-v="${v}" class="${String(val)===v?"sel":""}">${v} ${l}</button>`).join("")}</span>`;
  app.innerHTML=`<section class="panel">
    <span class="eyebrow">ขั้นที่ 5 · ทดสอบ ประเมินผล และปรับปรุงแก้ไข</span>
    <h2>ก. ระบบของเราแม่นยำแค่ไหน</h2>
    ${preNote()}
    ${area("ex1",SC.extra[0][0],SC.extra[0][1])}
    ${area("ex2",SC.extra[1][0],SC.extra[1][1])}
  </section>
  <section class="panel">
    <h2>ข. ประเมินผลงานตนเอง</h2>
    <p class="note">${LEVEL_HINT}</p>
    <div class="rubric">${selfIdx().map((i,n)=>{ const [t,d]=SELF[i]; return `<div class="rb"><div><b>${n+1}. ${t}</b><div class="note">${d}</div></div>${lv("self:"+i,D.self[i])}</div>`; }).join("")}</div>
    <p id="selfsum" class="fb ok" ${selfAll()?"":"hidden"}></p>
  </section>
  <section class="panel">
    <h2>ค. สะท้อนคิด</h2>
    ${area("r1","1) สิ่งที่กลุ่มของเราทำได้ดีในกิจกรรมนี้","เช่น ต่อวงจรตามแบบได้ถูกตั้งแต่ครั้งแรก เพราะ...")}
    ${area("r2","2) ปัญหาหรืออุปสรรคที่พบ และกลุ่มแก้ไขอย่างไร","เช่น ระบบไม่ทำงาน ตรวจแล้วพบว่า... จึงแก้โดย...")}
    ${SC.refl.map((q,i)=>`<label class="field">${i+3}) ${esc(q[0])}<textarea data-rq="${i}" placeholder="${esc(q[1])}">${esc(D.rq[i]||"")}</textarea></label>`).join("")}
    <div class="field" style="font-weight:600">${SC.refl.length+3}) การทำงานร่วมกันของกลุ่ม</div>
    <div class="rubric">${TEAM.map((t,i)=>`<div class="rb"><div>${t}</div>${lv("team:"+i,D.team[i])}</div>`).join("")}</div>
    ${area("r4",(SC.refl.length+4)+") ข้อเสนอแนะเพื่อปรับปรุงการทำงานครั้งต่อไป","เช่น ครั้งหน้าจะตรวจขาและ Port ก่อนกด Upload ทุกครั้ง")}
  </section>
  <section class="panel">
    <h2>ง. บันทึกแนวคิดเพื่อต่อยอดสู่โครงงานเทคโนโลยี</h2>
    <p class="muted">${esc(SC.ideasIntro)}</p>
    ${D.ideas.map((v,i)=>`<div class="idea"><span>${i+1}.</span><input type="text" data-idea="${i}" value="${esc(v)}" placeholder="${esc(SC.ideasPh[i]||"")}"></div>`).join("")}
    ${area("ideaPlan","เลือก 1 ปัญหาที่อยากพัฒนาเป็นโครงงาน แล้วบอกแนวคิด: ระบบจะทำงานอย่างไร ใช้ความรู้อะไรจากกิจกรรมนี้ และต้องเพิ่มอุปกรณ์หรือความรู้อะไร",SC.ideaPlanPh)}
  </section>${footer("ไปนำเสนอผลงาน","ตอบให้ครบทุกข้อ (ก–ง) และเขียนปัญหาอย่างน้อย 2 ข้อ")}`;
  const sum=()=>{ const el=document.getElementById("selfsum"); const all=selfAll(); el.hidden=!all;
    if(all) el.textContent=`คะแนนประเมินตนเอง ${selfScore()} จาก ${selfMax()} · ระดับ ${selfLevel(selfScore())}`; };
  app.querySelectorAll("[data-lv]").forEach(b=>b.onclick=()=>{ const [g,i]=b.dataset.lv.split(":"); D[g][i]=b.dataset.v; save();
    app.querySelectorAll(`[data-lv="${b.dataset.lv}"]`).forEach(x=>x.classList.toggle("sel",x===b)); sum(); refreshNext(); });
  bindAreas(["ex1","ex2","r1","r2","r4","ideaPlan"]);
  app.querySelectorAll("[data-rq]").forEach(x=>x.oninput=()=>{ D.rq[x.dataset.rq]=x.value; save(); refreshNext(); });
  app.querySelectorAll("[data-idea]").forEach(x=>x.oninput=()=>{ D.ideas[+x.dataset.idea]=x.value; save(); refreshNext(); });
  sum(); bindFooter();
}
/* ---------- 7 ขั้นที่ 6 นำเสนอผลงาน ---------- */
function s6(){
  app.innerHTML=`<section class="panel">
    <span class="eyebrow">ขั้นที่ 6 · นำเสนอวิธีการและผลการแก้ปัญหา</span>
    <h2>อัดคลิปนำเสนอ 1–3 นาที${PRE?" (ไม่บังคับ)":""}</h2>
    ${PRE?`<div class="tip">กิจกรรมนี้ศึกษานอกเวลาเรียน การส่งคลิปไม่บังคับ ถ้าได้ต่อวงจรจริงหรือใน Wokwi แล้ว อัดคลิปส่งได้ ครูจะดูเป็นผลงานเพิ่มเติม ถ้าไม่ส่ง กด “ไปส่งผลงาน” ได้เลย</div>`:`<p class="muted">อัดคลิปแสดงการทำงานของระบบที่กลุ่มสร้างขึ้น พร้อมเสียงบรรยายหลักการทำงาน ครูจะดูคลิปและประเมินภายหลัง และสุ่ม 2–3 คู่นำเสนอหน้าชั้น</p>`}
    <h3>ในคลิปต้องมี (ติ๊กเมื่อมีครบ)</h3>
    ${checks("vchk",SC.vclip)}
  </section>
  <section class="panel">
    <h2>อัปโหลดและแชร์ลิงก์จาก Google Drive</h2>
    <ol class="do">${VSHARE.map(t=>`<li>${t}</li>`).join("")}</ol>
    <label class="field" style="flex:none">ลิงก์คลิปจาก Google Drive<input type="text" id="video" inputmode="url" value="${esc(D.video)}" placeholder="https://drive.google.com/file/d/..."></label>
    <div id="vfb"></div>
    <ul class="checks"><li><label><input type="checkbox" id="vshared" ${D.vchk.shared?"checked":""}><span>ตั้งค่าแชร์เป็น <b>ทุกคนที่มีลิงก์ (Anyone with the link) · ผู้มีสิทธิ์อ่าน</b> แล้ว</span></label></li></ul>
    <p class="tip">ตรวจก่อนส่ง: กดปุ่มเปิดลิงก์ด้านล่าง ถ้าขึ้นว่า “ต้องได้รับสิทธิ์เข้าถึง” แสดงว่ายังไม่ได้เปลี่ยนการแชร์ ครูจะเปิดดูคลิปไม่ได้</p>
    <div id="vopen"></div>
  </section>${footer("ไปส่งผลงาน",PRE?"ถ้าวางลิงก์คลิป ต้องติ๊กรายการในคลิปและการแชร์ให้ครบ":"ติ๊กรายการในคลิปให้ครบ วางลิงก์คลิป และยืนยันการแชร์")}`;
  const fb=()=>{ const v=videoCheck(D.video);
    document.getElementById("vfb").innerHTML = v.msg?`<div class="fb no">${esc(v.msg)}</div>`:v.ok?`<div class="fb ok">รูปแบบลิงก์ถูกต้อง</div>`:"";
    document.getElementById("vopen").innerHTML = v.ok?link(D.video.trim(),"เปิดลิงก์คลิปเพื่อตรวจ",true):""; refreshNext(); };
  document.getElementById("video").oninput=e=>{ D.video=e.target.value.trim(); save(); fb(); };
  document.getElementById("vshared").onchange=e=>{ D.vchk.shared=e.target.checked; save(); refreshNext(); };
  bindChecks(refreshNext); fb(); bindFooter();
}
/* ---------- 8 ส่งผลงาน ---------- */
function s7(){
  const who=`เลขที่ ${D.no} ${D.name} (คู่กับเลขที่ ${D.partner||"-"}, หน้าที่${D.role||"-"})`;
  const mode=PRE?"ศึกษานอกเวลา (ครูเติมคำตอบตัวอย่าง)":"ทำในคาบ";
  const part1=`ต่อวงจรและอัปโหลดสำเร็จ: ${D.buildOk}; คำถามลองคิด: ${D.bq||"-"}`;
  const part2=(TEST.thr?`ค่าเกณฑ์ในโค้ด ${D.thr} ${TEST.unit}; `:"")+TEST.cases.map((c,i)=>`กรณีที่ ${i+1} ${c.label}: ${D.tv[i]} ${TEST.unit} → ${D.to[i]}`).join("; ");
  const chal=didChal()?`1) ${D.ch1.trim()||"-"}\n2) ${D.ch2.trim()||"-"}`:"ไม่ได้ทำ (ส่วนเสริม)";
  const extra=`ทดสอบเพิ่มเติม: ${D.ex1.trim()}\nปรับปรุง: ${D.ex2.trim()}`;
  const ideas=ideasText(), selfT=selfText(), reflT=reflectText();
  const vid=(D.video||"").trim()||"-";
  let href="";
  if(FORM.url){ const f=FORM.fields, p=new URLSearchParams({usp:"pp_url"}); const put=(k,v)=>{ if(f[k]) p.set(f[k],v); };
    put("name",who); put("room",D.room); put("mode",mode); put("part1",(FORM.fields.gameTotal?"":gameText()+"; ")+part1); put("part2",part2); put("extraTest",extra); put("challenge",chal); put("ideas",ideas); put("selfEval",selfT); put("reflect",reflT); put("video",vid); putGame(put);
    href=FORM.url.split("?")[0]+"?"+p.toString(); }
  const all=[`ห้อง ${D.room}`,who,"รูปแบบ: "+mode,gameText(),"ต่อวงจรจริง: "+part1,"ทดสอบ: "+part2,"ขั้นที่ 5 ก.\n"+extra,"โจทย์ท้าทาย:\n"+chal,"ประเมินตนเอง: "+selfT,"สะท้อนคิด:\n"+reflT,"คลิปนำเสนอ: "+vid,"แนวคิดต่อยอดสู่โครงงาน:\n"+ideas].join("\n");
  app.innerHTML=`<section class="panel sum">
    <h2>ตรวจผลงานก่อนส่ง</h2>
    <dl><dt>ผู้เรียน</dt><dd>ห้อง ${esc(D.room)} · ${esc(who)}</dd>
      <dt>เกมทบทวน</dt><dd>${esc(gameText())}</dd>
      <dt>ต่อวงจรจริง</dt><dd>${esc(part1)}</dd><dt>ทดสอบ</dt><dd>${esc(part2)}</dd><dt>ขั้นที่ 5 ก.</dt><dd>${esc(extra)}</dd>
      <dt>โจทย์ท้าทาย</dt><dd>${esc(chal)}</dd><dt>ประเมินตนเอง</dt><dd>${esc(selfT)}</dd><dt>สะท้อนคิด</dt><dd>${esc(reflT)}</dd><dt>คลิปนำเสนอ</dt><dd>${vid!=="-"?`<a href="${esc(vid)}" target="_blank" rel="noopener">${esc(vid)}</a>`:"-"}</dd><dt>แนวคิดต่อยอด</dt><dd>${esc(ideas)}</dd></dl>
  </section>
  <section class="panel">
    <h2>ส่งผลงาน</h2>
    <ol class="do">${SC.photo?`<li>ถ่ายรูปวงจรจริงที่ระบบทำงานได้ 1 รูป อัปโหลดไว้ใน Google Drive แล้วแชร์ “ทุกคนที่มีลิงก์ดูได้”</li>
      <li>วางลิงก์รูปในช่องด้านล่าง แล้วกดปุ่ม “ส่งผลงาน”</li>`:`<li>ตรวจคำตอบด้านบน แล้วกดปุ่ม “ส่งผลงาน”</li>`}<li>รอข้อความ “ส่งสำเร็จ” ถ้าส่งไม่สำเร็จ ให้กดอีกครั้ง หรือคัดลอกผลงานส่งครู</li></ol>
    ${href?`<div>${link(href,"ส่งผลงาน")}</div>`:`<p class="tip">ครูยังไม่ได้เชื่อมระบบส่งงาน ให้คัดลอกผลงานด้านล่างไปส่งตามช่องทางที่ครูกำหนด</p>`}
    <details><summary class="note">คัดลอกผลงานทั้งหมดเป็นข้อความ</summary>
      <pre class="code" id="allt" style="white-space:pre-wrap;margin-top:8px">${esc(all)}</pre>
      <button class="ghost" id="cpall">คัดลอก</button> <span class="note" id="cpm"></span></details>
  </section>
  ${LINKS.posttest?`<section class="panel"><h2>แบบทดสอบหลังเรียน 20 ข้อ (20 นาที)</h2>
    <p>กดส่งผลงานด้านบนให้เรียบร้อยก่อน แล้วทำแบบทดสอบด้วยตนเอง ไม่ใช้ AI ใช้บัญชี @hatyaiwit.ac.th บัญชีเดิม ส่งได้ 1 ครั้ง</p>
    <div>${link(LINKS.posttest,"เปิดแบบทดสอบหลังเรียน",true)}</div>
    <label style="display:flex;gap:8px;font-weight:600"><input type="checkbox" id="postchk" ${D.posttest?"checked":""}> ทำแบบทดสอบหลังเรียนแล้ว</label></section>`:""}
  ${footer("")}`;
  document.getElementById("cpall").onclick=async()=>{ const m=document.getElementById("cpm");
    try{ await navigator.clipboard.writeText(all); m.textContent="คัดลอกแล้ว"; }catch(e){ const r=document.createRange(); r.selectNodeContents(document.getElementById("allt")); const s=getSelection(); s.removeAllRanges(); s.addRange(r); m.textContent="เลือกข้อความไว้แล้ว กด Ctrl+C"; } };
  const pc=document.getElementById("postchk"); if(pc) pc.onchange=e=>{ D.posttest=e.target.checked; save(); };
  bindFooter();
}
function render(){ renderNav(); [s0,sGame,s1,s2,s3,s4,s5,s6,s7][D.step](); }
if(D.step>0 && !canGo(D.step)) D.step=0;
