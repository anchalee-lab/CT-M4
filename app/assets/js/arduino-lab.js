/* ==========================================================================
   ห้องทดลอง Arduino จำลอง (arduino-lab.html)
   นักเรียนเลื่อนค่าเซนเซอร์ ตั้งเงื่อนไข if เอง แล้วดูผลที่ LED/Buzzer,
   Serial Monitor และโค้ด Arduino ที่สร้างจากเงื่อนไขของตนเอง
   ภารกิจที่ผ่านเก็บใน localStorage "ct_m4_sim_v1" (ใช้ในแผนที่ภารกิจหน้าหลัก)
   ========================================================================== */
(function () {
  "use strict";

  const SIM_KEY = "ct_m4_sim_v1";
  const OPS = ["<", "<=", ">", ">="];
  const OP_TH = { "<": "น้อยกว่า", "<=": "น้อยกว่าหรือเท่ากับ", ">": "มากกว่า", ">=": "มากกว่าหรือเท่ากับ" };

  const SCENARIOS = {
    light: {
      tab: "💡 ไฟส่องสว่างอัตโนมัติ", ref: "2.4.1",
      story: "ทางเดินหน้าอาคารมืดตอนเย็น ระบบต้องเปิดไฟ LED เองเมื่อแสงน้อย และปิดเองเมื่อสว่าง",
      sensor: { label: "ค่าแสงจาก LDR (analogRead 0–1023)", short: "ค่าแสง", min: 0, max: 1023, step: 1, init: 700, unit: "", var: "light" },
      kind: "single", rule: { op: "<", th: 500 },
      out: "LED ไฟทางเดิน",
      missions: [
        { id: "p1", type: "predict", text: "ทำนายก่อนลอง: ถ้าเงื่อนไขคือ light < 500 และค่าแสงตอนนี้ = 650 ไฟ LED จะเป็นอย่างไร", options: ["ติด", "ดับ"], answer: 1, explain: "650 ไม่น้อยกว่า 500 เงื่อนไขจึงเป็นเท็จ ไฟดับ" },
        { id: "m1", type: "rule", text: "ตั้งเงื่อนไขให้ไฟ LED ติดเมื่อห้องมืด คือค่าแสงน้อยกว่า 500", tests: [[100, 1], [499, 1], [500, 0], [900, 0]] },
        { id: "m2", type: "rule", text: "ครูอยากให้ไฟติดเร็วขึ้นตอนเริ่มเย็น ปรับให้ไฟติดเมื่อค่าแสงน้อยกว่า 700", tests: [[300, 1], [699, 1], [700, 0], [1000, 0]] }
      ]
    },
    temp: {
      tab: "🌡️ แจ้งเตือนอุณหภูมิ", ref: "2.4.2",
      story: "ห้องเรียนร้อนเกินไปทำให้เรียนไม่มีสมาธิ ระบบต้องเปิดไฟแดงและเสียงเตือนเมื่ออุณหภูมิสูงเกินกำหนด",
      sensor: { label: "อุณหภูมิจาก TMP36 (°C)", short: "อุณหภูมิ", min: 15, max: 50, step: 0.5, init: 28, unit: " °C", var: "tempC" },
      kind: "single", rule: { op: ">", th: 35 },
      out: "ไฟแดง + Buzzer",
      missions: [
        { id: "p1", type: "predict", text: "ทำนายก่อนลอง: ถ้าเงื่อนไขคือ tempC > 35 และอุณหภูมิ = 35 °C พอดี ระบบจะเตือนไหม", options: ["เตือน", "ไม่เตือน"], answer: 1, explain: "35 ไม่มากกว่า 35 จึงยังไม่เตือน ถ้าต้องการให้เตือนที่ 35 พอดีต้องใช้ >=" },
        { id: "m1", type: "rule", text: "ตั้งให้ระบบเตือนเมื่ออุณหภูมิสูงกว่า 35 °C", tests: [[30, 0], [35, 0], [35.5, 1], [42, 1]] },
        { id: "m2", type: "rule", text: "ห้องคอมพิวเตอร์ต้องเย็นกว่าห้องปกติ ปรับให้เตือนตั้งแต่ 30 °C ขึ้นไป (30 พอดีก็ต้องเตือน)", tests: [[25, 0], [29.5, 0], [30, 1], [33, 1]] }
      ]
    },
    danger: {
      tab: "🚨 พื้นที่อันตราย", ref: "2.4.3",
      story: "หน้าห้องเครื่องมีพื้นที่อันตราย ระบบต้องส่งเสียงและเปิดไฟเตือนเมื่อมีคนเดินเข้าใกล้เกินระยะปลอดภัย",
      sensor: { label: "ระยะจาก Ultrasonic HC-SR04 (cm)", short: "ระยะ", min: 2, max: 300, step: 1, init: 180, unit: " cm", var: "distance" },
      kind: "single", rule: { op: "<", th: 100 },
      out: "ไฟแดง + Buzzer",
      missions: [
        { id: "p1", type: "predict", text: "ทำนายก่อนลอง: ถ้าเงื่อนไขคือ distance < 100 เมื่อคนเดินเข้ามาใกล้ขึ้นเรื่อย ๆ ค่าระยะจะเป็นอย่างไร", options: ["ค่าระยะเพิ่มขึ้น", "ค่าระยะลดลง"], answer: 1, explain: "ยิ่งใกล้เซนเซอร์ ค่าระยะยิ่งน้อย พอต่ำกว่า 100 cm ระบบจะเริ่มเตือน" },
        { id: "m1", type: "rule", text: "ตั้งให้ระบบเตือนเมื่อมีคนเข้าใกล้ไม่ถึง 100 cm", tests: [[50, 1], [99, 1], [100, 0], [250, 0]] },
        { id: "m2", type: "rule", text: "พื้นที่นี้อันตรายมาก ปรับให้เตือนเมื่อระยะไม่เกิน 150 cm (150 พอดีก็ต้องเตือน)", tests: [[80, 1], [150, 1], [151, 0], [290, 0]] }
      ]
    },
    parking: {
      tab: "🚗 ช่วยจอดรถ", ref: "2.4.4",
      story: "ลานจอดรถแคบ ระบบบอกระยะห่างจากผนังด้วยไฟ 3 สี ไฟเขียวคือยังไกล ไฟเหลืองคือเริ่มใกล้ ไฟแดงพร้อมเสียงคือหยุด",
      sensor: { label: "ระยะท้ายรถถึงผนัง (cm)", short: "ระยะ", min: 2, max: 200, step: 1, init: 140, unit: " cm", var: "distance" },
      kind: "multi", rule: { red: 20, yellow: 50 },
      out: "ไฟเขียว/เหลือง/แดง + Buzzer",
      missions: [
        { id: "p1", type: "predict", text: "ทำนายก่อนลอง: ถ้าแดงเมื่อ distance < 20 และเหลืองเมื่อ distance < 50 ที่ระยะ 35 cm จะเห็นไฟสีอะไร", options: ["เขียว", "เหลือง", "แดง"], answer: 1, explain: "35 ไม่น้อยกว่า 20 (ไม่แดง) แต่น้อยกว่า 50 จึงเป็นไฟเหลือง" },
        { id: "m1", type: "multi", text: "ตั้งให้ระยะน้อยกว่า 30 cm เป็นไฟแดงพร้อมเสียง, 30–79 cm เป็นไฟเหลือง และ 80 cm ขึ้นไปเป็นไฟเขียว", tests: [[10, "R"], [29, "R"], [30, "Y"], [79, "Y"], [80, "G"], [150, "G"]] },
        { id: "m2", type: "multi", text: "รถตู้คันใหญ่ต้องเผื่อระยะมากขึ้น ปรับเป็นแดงเมื่อน้อยกว่า 50 cm และเหลืองเมื่อน้อยกว่า 120 cm", tests: [[49, "R"], [50, "Y"], [119, "Y"], [120, "G"]] }
      ]
    }
  };

  const state = { sc: "light", values: {}, rules: {}, log: [], lastLog: 0 };
  Object.keys(SCENARIOS).forEach((k) => {
    state.values[k] = SCENARIOS[k].sensor.init;
    state.rules[k] = Object.assign({}, SCENARIOS[k].rule);
  });

  const $ = (sel) => document.querySelector(sel);
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function readDone() { try { return JSON.parse(localStorage.getItem(SIM_KEY) || "{}") || {}; } catch (_) { return {}; } }
  function markDone(sc, id) {
    const all = readDone();
    all[sc] = all[sc] || {};
    const fresh = !all[sc][id];
    all[sc][id] = true;
    try { localStorage.setItem(SIM_KEY, JSON.stringify(all)); } catch (_) {}
    return fresh;
  }
  function fmt(v, s) { return (s.step < 1 ? Number(v).toFixed(1) : String(Math.round(v))) + s.unit; }

  function cmp(v, op, th) {
    if (op === "<") return v < th;
    if (op === "<=") return v <= th;
    if (op === ">") return v > th;
    return v >= th;
  }
  function evaluate(sc, v, rule) {
    const S = SCENARIOS[sc];
    const r = rule || state.rules[sc];
    if (S.kind === "multi") return v < r.red ? "R" : v < r.yellow ? "Y" : "G";
    return cmp(v, r.op, Number(r.th)) ? 1 : 0;
  }
  function outText(sc, o) {
    if (SCENARIOS[sc].kind === "multi") return { R: "ไฟแดง + เสียง", Y: "ไฟเหลือง", G: "ไฟเขียว" }[o];
    if (sc === "light") return o ? "LED ติด" : "LED ดับ";
    return o ? "เตือน (ไฟแดง + เสียง)" : "ปกติ";
  }

  /* ---------------- โค้ด Arduino ---------------- */
  function codeFor(sc) {
    const r = state.rules[sc];
    if (sc === "light") return `// ระบบส่องสว่างอัตโนมัติ (สร้างจากเงื่อนไขของฉัน)
const int LDR_PIN = A0;
const int LED_PIN = 13;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int light = analogRead(LDR_PIN);   // 0–1023
  Serial.println(light);
  if (light ${r.op} ${r.th}) {
    digitalWrite(LED_PIN, HIGH);     // ไฟติด
  } else {
    digitalWrite(LED_PIN, LOW);      // ไฟดับ
  }
  delay(500);
}`;
    if (sc === "temp") return `// ระบบแจ้งเตือนอุณหภูมิห้องเรียน (TMP36)
const int TMP_PIN = A0;
const int LED_PIN = 12;
const int BUZZER_PIN = 8;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(TMP_PIN);
  float tempC = (raw * 5.0 / 1024.0 - 0.5) * 100.0;
  Serial.println(tempC);
  if (tempC ${r.op} ${r.th}) {
    digitalWrite(LED_PIN, HIGH);
    tone(BUZZER_PIN, 1000);          // เสียงเตือน
  } else {
    digitalWrite(LED_PIN, LOW);
    noTone(BUZZER_PIN);
  }
  delay(500);
}`;
    const ultra = `const int TRIG_PIN = 9;
const int ECHO_PIN = 10;`;
    const readFn = `long readDistanceCM() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH);
  return duration * 0.034 / 2;       // แปลงเวลาเป็นเซนติเมตร
}`;
    if (sc === "danger") return `// ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย (HC-SR04)
${ultra}
const int LED_PIN = 12;
const int BUZZER_PIN = 8;

${readFn}

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  long distance = readDistanceCM();
  Serial.println(distance);
  if (distance ${r.op} ${r.th}) {
    digitalWrite(LED_PIN, HIGH);
    tone(BUZZER_PIN, 1500);
  } else {
    digitalWrite(LED_PIN, LOW);
    noTone(BUZZER_PIN);
  }
  delay(200);
}`;
    return `// ระบบช่วยจอดรถในพื้นที่จำกัด (HC-SR04 + ไฟ 3 สี)
${ultra}
const int GREEN_PIN = 5;
const int YELLOW_PIN = 6;
const int RED_PIN = 7;
const int BUZZER_PIN = 8;

${readFn}

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(RED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  long distance = readDistanceCM();
  Serial.println(distance);
  digitalWrite(GREEN_PIN, LOW);
  digitalWrite(YELLOW_PIN, LOW);
  digitalWrite(RED_PIN, LOW);
  noTone(BUZZER_PIN);
  if (distance < ${r.red}) {
    digitalWrite(RED_PIN, HIGH);     // ใกล้มาก หยุด!
    tone(BUZZER_PIN, 2000);
  } else if (distance < ${r.yellow}) {
    digitalWrite(YELLOW_PIN, HIGH);  // เริ่มใกล้
  } else {
    digitalWrite(GREEN_PIN, HIGH);   // ยังไกล
  }
  delay(200);
}`;
  }

  /* ---------------- ฉากจำลอง ---------------- */
  function sceneHTML(sc, v, o) {
    const S = SCENARIOS[sc];
    const ratio = (v - S.sensor.min) / (S.sensor.max - S.sensor.min);
    if (sc === "light") {
      const sky = `hsl(215, ${40 + ratio * 30}%, ${10 + ratio * 62}%)`;
      return `<div class="lab-scene" style="background:${sky}">
        <div class="ls-sky" style="left:${10 + ratio * 70}%;top:${46 - ratio * 30}%">${ratio > 0.45 ? "☀️" : "🌙"}</div>
        <div class="ls-lamp ${o ? "on" : ""}"><div class="ls-bulb"></div><div class="ls-pole"></div><div class="ls-beam"></div></div>
        <div class="ls-ground"></div>
        <div class="ls-sensor" title="LDR">LDR</div></div>`;
    }
    if (sc === "temp") {
      const hot = ratio;
      return `<div class="lab-scene" style="background:linear-gradient(180deg, hsl(${200 - hot * 190}, 70%, ${88 - hot * 10}%), hsl(${200 - hot * 190}, 60%, 80%))">
        <div class="ls-thermo"><div class="ls-thermo-fill" style="height:${8 + ratio * 82}%"></div><div class="ls-thermo-bulb"></div></div>
        <div class="ls-room">🏫<div class="ls-kids">${ratio > 0.55 ? "🥵😓🥵" : "🙂😊🙂"}</div></div>
        <div class="ls-alarm ${o ? "on" : ""}"><span class="ls-led red"></span><span class="ls-buzz">🔊</span></div></div>`;
    }
    if (sc === "danger") {
      return `<div class="lab-scene ls-floor">
        <div class="ls-hazard">⚠️ พื้นที่อันตราย</div>
        <div class="ls-us">📡</div>
        <div class="ls-person" style="left:${12 + ratio * 78}%">🚶</div>
        <div class="ls-alarm ${o ? "on" : ""}" style="right:12px;left:auto"><span class="ls-led red"></span><span class="ls-buzz">🔊</span></div></div>`;
    }
    return `<div class="lab-scene ls-park">
      <div class="ls-wall"></div><div class="ls-us" style="left:18px">📡</div>
      <div class="ls-car" style="left:${8 + ratio * 72}%">🚙</div>
      <div class="ls-traffic"><span class="ls-led green ${o === "G" ? "lit" : ""}"></span><span class="ls-led yellow ${o === "Y" ? "lit" : ""}"></span><span class="ls-led red ${o === "R" ? "lit" : ""}"></span><span class="ls-buzz ${o === "R" ? "on" : ""}">🔊</span></div></div>`;
  }

  function pinsHTML(sc, o) {
    const hi = (on) => `<b class="${on ? "hi" : "lo"}">${on ? "HIGH" : "LOW"}</b>`;
    if (sc === "light") return `<span>D13 (LED) ${hi(o)}</span>`;
    if (sc === "temp" || sc === "danger") return `<span>D12 (LED) ${hi(o)}</span><span>D8 (Buzzer) ${hi(o)}</span>`;
    return `<span>D5 เขียว ${hi(o === "G")}</span><span>D6 เหลือง ${hi(o === "Y")}</span><span>D7 แดง ${hi(o === "R")}</span><span>D8 Buzzer ${hi(o === "R")}</span>`;
  }

  /* ---------------- ตัวแก้เงื่อนไข ---------------- */
  function ruleEditorHTML(sc) {
    const S = SCENARIOS[sc];
    const r = state.rules[sc];
    const step = S.sensor.step;
    if (S.kind === "multi") {
      return `<div class="lab-rule mono">
        <div><span class="kw">if</span> (${S.sensor.var} &lt; <input type="number" id="r-red" value="${r.red}" min="${S.sensor.min}" max="${S.sensor.max}" step="${step}" aria-label="ระยะไฟแดง">) → <span class="tag red">แดง + เสียง</span></div>
        <div><span class="kw">else if</span> (${S.sensor.var} &lt; <input type="number" id="r-yellow" value="${r.yellow}" min="${S.sensor.min}" max="${S.sensor.max}" step="${step}" aria-label="ระยะไฟเหลือง">) → <span class="tag yellow">เหลือง</span></div>
        <div><span class="kw">else</span> → <span class="tag green">เขียว</span></div>
        <div id="r-warn" class="lab-warn" hidden>ระยะไฟแดงต้องน้อยกว่าระยะไฟเหลือง ไม่อย่างนั้นจะไม่มีวันเห็นไฟเหลือง</div></div>`;
    }
    return `<div class="lab-rule mono">
      <div><span class="kw">if</span> (${S.sensor.var}
        <select id="r-op" aria-label="ตัวดำเนินการเปรียบเทียบ">${OPS.map((op) => `<option value="${esc(op)}" ${op === r.op ? "selected" : ""}>${esc(op)}</option>`).join("")}</select>
        <input type="number" id="r-th" value="${r.th}" min="${S.sensor.min}" max="${S.sensor.max}" step="${step}" aria-label="ค่าที่ใช้เปรียบเทียบ">)
        → <span class="tag red">${esc(S.out.split(" ")[0] === "LED" ? "ไฟติด" : "เตือน")}</span></div>
      <div><span class="kw">else</span> → <span class="tag gray">${sc === "light" ? "ไฟดับ" : "ปกติ"}</span></div>
      <div class="lab-rule-read" id="r-read"></div></div>`;
  }

  function ruleReadText(sc) {
    const S = SCENARIOS[sc];
    const r = state.rules[sc];
    if (S.kind === "multi") return "";
    return `อ่านว่า: ถ้า${S.sensor.short}${OP_TH[r.op]} ${r.th}${S.sensor.unit} → ${sc === "light" ? "ไฟติด" : "เตือน"}`;
  }

  /* ---------------- ภารกิจ ---------------- */
  function missionsHTML(sc) {
    const done = readDone()[sc] || {};
    return SCENARIOS[sc].missions.map((m, i) => {
      const ok = done[m.id];
      const head = `<div class="lm-head"><span class="lm-no">${ok ? "✓" : i + 1}</span><span class="lm-text">${esc(m.text)}</span></div>`;
      if (m.type === "predict") {
        return `<div class="lab-mission ${ok ? "done" : ""}" data-m="${m.id}">${head}
          <div class="lm-options">${m.options.map((op, k) => `<button type="button" class="btn btn-outline btn-sm lm-opt" data-k="${k}">${esc(op)}</button>`).join("")}</div>
          <div class="lm-result" ${ok ? "" : "hidden"}>${ok ? "✅ " + esc(m.explain) : ""}</div></div>`;
      }
      return `<div class="lab-mission ${ok ? "done" : ""}" data-m="${m.id}">${head}
        <div class="lm-actions"><button type="button" class="btn btn-primary btn-sm lm-check">ทดสอบเงื่อนไขของฉัน</button><span class="lm-note">(ปรับเงื่อนไขในข้อ 2)</span></div>
        <div class="lm-result" hidden></div></div>`;
    }).join("");
  }

  function runMission(sc, m, box) {
    const S = SCENARIOS[sc];
    const rows = m.tests.map(([v, exp]) => {
      const got = evaluate(sc, v);
      return { v, exp, got, ok: got === exp };
    });
    const pass = rows.every((r) => r.ok);
    logAttempt(sc, m, ruleText(sc), rows.map((r) => `${fmt(r.v, S.sensor).trim()}: ${outText(sc, r.got)} ${r.ok ? "✓" : "✗"}`).join(" | "), pass);
    const res = box.querySelector(".lm-result");
    res.hidden = false;
    res.innerHTML = `<table class="lab-test"><thead><tr><th>${esc(S.sensor.short)}</th><th>ผลที่ต้องการ</th><th>ผลจากเงื่อนไขของฉัน</th><th></th></tr></thead><tbody>${rows.map((r) =>
      `<tr class="${r.ok ? "ok" : "bad"}"><td>${fmt(r.v, S.sensor)}</td><td>${outText(sc, r.exp)}</td><td>${outText(sc, r.got)}</td><td>${r.ok ? "✓" : "✗"}</td></tr>`).join("")}</tbody></table>
      <div class="lm-msg">${pass ? "🎉 ผ่านภารกิจ! เงื่อนไขทำงานถูกต้องทุกกรณีทดสอบ" : "ยังไม่ผ่าน ลองดูแถวที่มี ✗ แล้วปรับตัวดำเนินการหรือตัวเลขใหม่ (สังเกตค่าที่อยู่ตรงขอบพอดี)"}</div>`;
    if (pass) {
      const fresh = markDone(sc, m.id);
      box.classList.add("done");
      box.querySelector(".lm-no").textContent = "✓";
      if (fresh) { toast("ภารกิจสำเร็จ! " + countDone() + "/12 ภารกิจ"); if (window.CTBuddy) window.CTBuddy.celebrate("เงื่อนไขถูกต้องทุกกรณีทดสอบ เก่งมาก!"); }
      updateProgress();
    }
  }

  const attempts = {};
  function ruleText(sc) {
    const S = SCENARIOS[sc];
    const r = state.rules[sc];
    if (S.kind === "multi") return `if (${S.sensor.var} < ${r.red}) แดง+เสียง; else if (${S.sensor.var} < ${r.yellow}) เหลือง; else เขียว`;
    return `if (${S.sensor.var} ${r.op} ${r.th}) ${sc === "light" ? "ไฟติด" : "เตือน"}; else ${sc === "light" ? "ไฟดับ" : "ปกติ"}`;
  }
  function logAttempt(sc, m, answer, result, passed) {
    const key = sc + "|" + m.id;
    attempts[key] = (attempts[key] || 0) + 1;
    const S = SCENARIOS[sc];
    if (window.SheetsSync && window.SheetsSync.logSimAttempt) {
      window.SheetsSync.logSimAttempt({
        scenario: S.ref + " " + S.tab.replace(/^\S+\s/, ""),
        mission: m.text, type: m.type === "predict" ? "ทำนาย" : "ตั้งเงื่อนไข",
        answer, result, passed, attempt: attempts[key]
      });
    }
  }

  function countDone() {
    const all = readDone();
    let n = 0;
    Object.keys(all).forEach((s) => Object.keys(all[s] || {}).forEach((k) => { if (all[s][k]) n++; }));
    return n;
  }

  function toast(text) {
    document.querySelectorAll(".quest-toast").forEach((x) => x.remove());
    const t = document.createElement("div");
    t.className = "quest-toast";
    t.setAttribute("role", "status");
    t.innerHTML = `<div class="qt-icon">🔬</div><div><strong>${esc(text)}</strong></div>`;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("show"), 30);
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 400); }, 3200);
  }

  function updateProgress() {
    const el = $("#lab-progress");
    if (!el) return;
    const n = countDone();
    el.innerHTML = `ภารกิจที่ผ่านแล้ว <strong>${n}/12</strong> · ผ่าน 2 ภารกิจ ด่านห้องทดลองในแผนที่ภารกิจจะเป็นสีเขียว · ผ่าน 4 ภารกิจ ได้แบดจ์ 🔬 นักทดลองวงจร<br>📤 ทุกครั้งที่ทดสอบหรือทำนาย ระบบส่งผลให้ครูอัตโนมัติเป็นหลักฐานการเรียนรู้`;
    document.querySelectorAll(".lab-tab").forEach((b) => {
      const d = readDone()[b.dataset.sc] || {};
      const k = Object.keys(d).filter((x) => d[x]).length;
      b.querySelector(".lt-count").textContent = `${k}/3`;
    });
  }

  /* ---------------- วาดหน้า ---------------- */
  function renderScenario() {
    const sc = state.sc;
    const S = SCENARIOS[sc];
    const v = state.values[sc];
    $("#lab-body").innerHTML = `
      <p class="lab-story"><strong>สถานการณ์ (${S.ref}):</strong> ${esc(S.story)}</p>
      <div class="lab-grid">
        <div class="lab-col">
          <div class="lab-card">
            <div class="lab-card-title">1) บอร์ดจำลอง — เลื่อนค่าเซนเซอร์ (Input)</div>
            <div id="lab-scene"></div>
            <label class="lab-slider"><span>${esc(S.sensor.label)}: <strong id="lab-val"></strong></span>
              <input type="range" id="lab-range" min="${S.sensor.min}" max="${S.sensor.max}" step="${S.sensor.step}" value="${v}"></label>
            <div class="lab-pins" id="lab-pins"></div>
          </div>
          <div class="lab-card">
            <div class="lab-card-title">3) Serial Monitor</div>
            <pre class="lab-serial" id="lab-serial" aria-live="polite"></pre>
          </div>
        </div>
        <div class="lab-col">
          <div class="lab-card">
            <div class="lab-card-title">2) เงื่อนไขของฉัน (Process)</div>
            ${ruleEditorHTML(sc)}
            <div class="lab-now" id="lab-now"></div>
          </div>
          <div class="lab-card">
            <div class="lab-card-title lab-code-head">4) โค้ด Arduino จากเงื่อนไขของฉัน <button type="button" class="btn btn-outline btn-sm" id="lab-copy">คัดลอกโค้ด</button></div>
            <pre class="lab-code" id="lab-code" tabindex="0" role="region" aria-label="โค้ด Arduino จากเงื่อนไขของฉัน"></pre>
            <p class="lab-hint">นำโค้ดนี้ไปวางใน Tinkercad Circuits แล้วต่อวงจรให้ตรงขาที่กำหนด เพื่อตรวจว่าผลตรงกับที่จำลองไว้</p>
          </div>
        </div>
      </div>
      <h3 class="lab-mh">ภารกิจ ${esc(S.tab)}</h3>
      <div class="lab-missions">${missionsHTML(sc)}</div>`;

    state.log = [];
    bindScenario();
    update(true);
  }

  function update(force) {
    const sc = state.sc;
    const S = SCENARIOS[sc];
    const v = Number(state.values[sc]);
    const o = evaluate(sc, v);
    $("#lab-scene").innerHTML = sceneHTML(sc, v, o);
    $("#lab-val").textContent = fmt(v, S.sensor);
    $("#lab-pins").innerHTML = pinsHTML(sc, o);
    $("#lab-now").innerHTML = `ตอนนี้ ${esc(S.sensor.var)} = <b>${fmt(v, S.sensor)}</b> → <b class="out-${typeof o === "string" ? o : o ? "on" : "off"}">${esc(outText(sc, o))}</b>`;
    $("#lab-code").textContent = codeFor(sc);
    const read = $("#r-read");
    if (read) read.textContent = ruleReadText(sc);
    const warn = $("#r-warn");
    if (warn) warn.hidden = !(Number(state.rules[sc].red) >= Number(state.rules[sc].yellow));
    const now = Date.now();
    if (force || now - state.lastLog > 180) {
      state.lastLog = now;
      state.log.push(`${S.sensor.var} = ${fmt(v, S.sensor).trim()}   → ${outText(sc, o)}`);
      if (state.log.length > 9) state.log.shift();
      const ser = $("#lab-serial");
      ser.textContent = state.log.join("\n");
      ser.scrollTop = ser.scrollHeight;
    }
  }

  function bindScenario() {
    const sc = state.sc;
    $("#lab-range").addEventListener("input", (e) => { state.values[sc] = Number(e.target.value); update(); });
    const op = $("#r-op"), th = $("#r-th"), red = $("#r-red"), yellow = $("#r-yellow");
    if (op) op.addEventListener("change", () => { state.rules[sc].op = op.value; update(true); });
    if (th) th.addEventListener("input", () => { if (th.value !== "") { state.rules[sc].th = Number(th.value); update(true); } });
    if (red) red.addEventListener("input", () => { if (red.value !== "") { state.rules[sc].red = Number(red.value); update(true); } });
    if (yellow) yellow.addEventListener("input", () => { if (yellow.value !== "") { state.rules[sc].yellow = Number(yellow.value); update(true); } });
    $("#lab-copy").addEventListener("click", async (e) => {
      try { await navigator.clipboard.writeText(codeFor(sc)); e.target.textContent = "คัดลอกแล้ว ✓"; }
      catch (_) { e.target.textContent = "คัดลอกไม่ได้ ให้เลือกโค้ดเอง"; }
      setTimeout(() => { e.target.textContent = "คัดลอกโค้ด"; }, 1800);
    });
    document.querySelectorAll(".lab-mission").forEach((box) => {
      const m = SCENARIOS[sc].missions.find((x) => x.id === box.dataset.m);
      const chk = box.querySelector(".lm-check");
      if (chk) chk.addEventListener("click", () => runMission(sc, m, box));
      box.querySelectorAll(".lm-opt").forEach((b) => b.addEventListener("click", () => {
        const k = Number(b.dataset.k);
        const res = box.querySelector(".lm-result");
        res.hidden = false;
        logAttempt(sc, m, "ตอบ: " + m.options[k], k === m.answer ? "ถูก" : "ผิด (คำตอบที่ถูกคือ " + m.options[m.answer] + ")", k === m.answer);
        if (k === m.answer) {
          res.innerHTML = "✅ ถูกต้อง! " + esc(m.explain) + " ลองเลื่อนค่าเซนเซอร์ดูผลจริงได้เลย";
          box.querySelectorAll(".lm-opt").forEach((x) => { x.disabled = true; });
          const fresh = markDone(sc, m.id);
          box.classList.add("done");
          box.querySelector(".lm-no").textContent = "✓";
          if (fresh) toast("ทำนายถูก! " + countDone() + "/12 ภารกิจ");
          updateProgress();
        } else {
          res.innerHTML = "❌ ยังไม่ใช่ ลองคิดอีกครั้ง: เทียบค่าเซนเซอร์กับเงื่อนไขทีละขั้น";
        }
      }));
    });
  }

  function init() {
    const host = $("#arduino-lab");
    if (!host) return;
    host.innerHTML = `
      <div class="lab-tabs" role="tablist">${Object.keys(SCENARIOS).map((k) =>
        `<button type="button" class="lab-tab ${k === state.sc ? "active" : ""}" role="tab" aria-selected="${k === state.sc}" data-sc="${k}">${esc(SCENARIOS[k].tab)} <span class="lt-count">0/3</span></button>`).join("")}</div>
      <div class="lab-progress" id="lab-progress"></div>
      <div id="lab-body"></div>`;
    host.querySelectorAll(".lab-tab").forEach((b) => b.addEventListener("click", () => {
      state.sc = b.dataset.sc;
      host.querySelectorAll(".lab-tab").forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-selected", String(x === b)); });
      renderScenario();
    }));
    renderScenario();
    updateProgress();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
