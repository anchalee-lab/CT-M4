const {chromium}=require('/opt/node-tools/node_modules/playwright');
const fs=require('fs');
// parts: [id, tag, attrs, left, top]; wires: [color, [[part,pin] or [x,y] ...]]
const SC={
 a23:{W:820,H:600,parts:[
   ['uno','wokwi-arduino-uno','',300,300],
   ['hc','wokwi-hc-sr04','',40,60],
   ['led','wokwi-led','color="red"',480,140],
   ['r1','wokwi-resistor','value="220"',515,176],
   ['bz','wokwi-buzzer','',650,100]],
  wires:[
   ['#d62828',[['hc','VCC'],'v250',[20,'@'],'v590',['uno','5V','x'],['uno','5V']]],
   ['#222',[['hc','GND'],'v270',[230,'@'],'v575',['uno','GND.2','x'],['uno','GND.2']]],
   ['#2a9d8f',[['hc','TRIG'],'v240',['uno','9','x'],['uno','9']]],
   ['#e9c46a',[['hc','ECHO'],'v230',['uno','10','x'],['uno','10']]],
   ['#f77f00',[['led','A'],['r1','1']]],
   ['#f77f00',[['uno','12'],'v205',['r1','2','x'],['r1','2']]],
   ['#222',[['led','C'],'v260',['uno','GND.1','x'],['uno','GND.1']]],
   ['#8338ec',[['uno','8'],'v215',['bz','2','x'],['bz','2']]],
   ['#222',[['bz','1'],'v260',['led','C','x']]]],
  labels:[[40,40,'HC-SR04 (Trig 9, Echo 10)'],[470,120,'LED แดง → ขา 12'],[640,80,'Buzzer → ขา 8'],[300,520,'Arduino Uno']]},
 a24:{W:860,H:600,parts:[
   ['uno','wokwi-arduino-uno','',300,300],
   ['hc','wokwi-hc-sr04','',30,60],
   ['lg','wokwi-led','color="green"',420,140],['rg','wokwi-resistor','value="220"',455,176],
   ['ly','wokwi-led','color="yellow"',560,140],['ry','wokwi-resistor','value="220"',595,176],
   ['lr','wokwi-led','color="red"',700,140],['rr','wokwi-resistor','value="220"',735,176],
   ['bz','wokwi-buzzer','',230,90]],
  wires:[
   ['#d62828',[['hc','VCC'],'v250',[15,'@'],'v590',['uno','5V','x'],['uno','5V']]],
   ['#222',[['hc','GND'],'v270',[225,'@'],'v575',['uno','GND.2','x'],['uno','GND.2']]],
   ['#2a9d8f',[['hc','TRIG'],'v240',['uno','9','x'],['uno','9']]],
   ['#e9c46a',[['hc','ECHO'],'v230',['uno','10','x'],['uno','10']]],
   ['#2b9348',[['lg','A'],['rg','1']]],['#2b9348',[['uno','5'],'v215',['rg','2','x'],['rg','2']]],
   ['#d4a017',[['ly','A'],['ry','1']]],['#d4a017',[['uno','6'],'v205',['ry','2','x'],['ry','2']]],
   ['#c1121f',[['lr','A'],['rr','1']]],['#c1121f',[['uno','7'],'v195',['rr','2','x'],['rr','2']]],
   ['#222',[['lg','C'],'v262',['uno','GND.1','x'],['uno','GND.1']]],['#222',[['ly','C'],'v262']],['#222',[['lr','C'],'v262',['lg','C','x']]],
   ['#8338ec',[['uno','8'],'v222',['bz','2','x'],['bz','2']]],
   ['#222',[['bz','1'],'v262',['uno','GND.1','x']]]],
  labels:[[30,40,'HC-SR04 (Trig 9, Echo 10)'],[220,70,'Buzzer → ขา 8'],[410,120,'เขียว → ขา 5'],[550,120,'เหลือง → ขา 6'],[690,120,'แดง → ขา 7'],[300,520,'Arduino Uno']]}};
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const p=await b.newPage({deviceScaleFactor:2});
for(const [name,c] of Object.entries(SC)){
 const html=`<html><body style="margin:0;background:#fff;font-family:sans-serif"><div id="cv" style="position:relative;width:${c.W}px;height:${c.H}px;background:#fff">
 ${c.parts.map(([id,t,a,l,tp])=>`<${t} id="${id}" ${a} style="position:absolute;left:${l}px;top:${tp}px;display:block"></${t}>`).join('')}
 <svg id="sv" width="${c.W}" height="${c.H}" style="position:absolute;left:0;top:0;pointer-events:none"></svg>
 ${c.labels.map(([x,y,t])=>`<div style="position:absolute;left:${x}px;top:${y-16}px;font-size:13px;font-weight:600;color:#0b1f4d;background:#ffffffcc;padding:0 3px">${t}</div>`).join('')}
 </div><script src="wokwi-elements.bundle.js"></script></body></html>`;
 fs.writeFileSync('/tmp/wk/'+name+'.html',html);
 await p.goto('file:///tmp/wk/'+name+'.html');await p.waitForTimeout(800);
 await p.evaluate((c)=>{const pin=(id,n)=>{const e=document.getElementById(id);const i=e.pinInfo.find(x=>x.name===n);return [e.offsetLeft+i.x,e.offsetTop+i.y];};
  let s='';for(const [col,pts] of c.wires){let cur=null,out=[];
   for(const q of pts){ if(typeof q==='string'){cur=[cur[0],+q.slice(1)];}
     else if(typeof q[0]==='string'){const pp=pin(q[0],q[1]); cur = q[2]==='x'?[pp[0],cur[1]]:pp;}
     else {cur=[q[0],cur[1]];} out.push(cur);}
   const d=out.map((pt,i)=>(i?'L':'M')+pt[0]+' '+pt[1]).join(' ');
   s+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>`;}
  document.getElementById('sv').innerHTML=s;},c);
 await p.locator('#cv').screenshot({path:'/tmp/wk/'+name+'.png'});}
await b.close();})();
