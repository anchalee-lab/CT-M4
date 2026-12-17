/* ==========================================================================
   Computing Science M.4 — Individual Student Learning Record Store
   Supports multiple student profiles per browser, per-checklist behavioral
   quiz scores, unit quiz scores, UTF-8 BOM CSV export (Excel-ready), & JSON backup
   ========================================================================== */

(function () {
  "use strict";

  const KEYS = {
    students: "ct_m4_students_v1",
    activeId: "ct_m4_active_student_v1"
  };

  const GUEST_ID = "guest";

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function formatDateTH(iso) {
    if (!iso) return "-";
    try {
      const d = new Date(iso);
      return d.toLocaleString("th-TH", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (_) {
      return iso;
    }
  }

  function createEmptyStudent(id, name, room, email) {
    const ts = nowISO();
    return {
      id: id,
      name: name || (id === GUEST_ID ? "ผู้เรียนทั่วไป (Guest)" : id),
      room: room || "-",
      email: email || "",
      createdAt: ts,
      updatedAt: ts,
      checklist: {},
      unitQuiz: {}
    };
  }

  function getAllMap() {
    const map = readJSON(KEYS.students, {});
    if (!map[GUEST_ID]) {
      map[GUEST_ID] = createEmptyStudent(GUEST_ID, "ผู้เรียนทั่วไป (Guest)", "-");
      writeJSON(KEYS.students, map);
    }
    return map;
  }

  function saveAllMap(map) {
    writeJSON(KEYS.students, map);
  }

  function getActiveId() {
    const id = localStorage.getItem(KEYS.activeId);
    const map = getAllMap();
    if (id && map[id]) return id;
    return GUEST_ID;
  }

  function getActiveStudent() {
    const map = getAllMap();
    return map[getActiveId()] || map[GUEST_ID];
  }

  function setActiveStudent(id) {
    const map = getAllMap();
    if (!map[id]) return null;
    localStorage.setItem(KEYS.activeId, id);
    window.dispatchEvent(new CustomEvent("ct:studentchange", { detail: { student: map[id] } }));
    return map[id];
  }

  function registerOrLogin(rawId, rawName, rawRoom, rawEmail, rawNo) {
    const no = String(rawNo == null ? "" : rawNo).trim();
    const id = (rawId || "").trim();
    const name = (rawName || "").trim();
    const room = (rawRoom || "").trim() || "-";
    const email = (rawEmail || "").trim().toLowerCase();
    if (!id || !name) return null;

    const map = getAllMap();
    if (map[id]) {
      map[id].name = name;
      map[id].room = room;
      if (email) map[id].email = email;
      if (no) map[id].no = no;
      map[id].updatedAt = nowISO();
    } else {
      map[id] = createEmptyStudent(id, name, room, email);
      if (no) map[id].no = no;
    }
    saveAllMap(map);
    return setActiveStudent(id);
  }

  function listStudents(includeGuest) {
    const map = getAllMap();
    return Object.values(map)
      .filter((s) => includeGuest || s.id !== GUEST_ID)
      .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  }

  function recordChecklistQuiz(itemId, score, total) {
    const map = getAllMap();
    const id = getActiveId();
    const st = map[id] || map[GUEST_ID];
    const prev = st.checklist[itemId] || { attempts: 0, score: 0, total: total, passed: false };
    const passed = score >= Math.ceil(total * 0.8); // 4/5 = 80%
    st.checklist[itemId] = {
      score: Math.max(prev.score, score),
      lastScore: score,
      total: total,
      passed: prev.passed || passed,
      attempts: (prev.attempts || 0) + 1,
      updatedAt: nowISO()
    };
    st.updatedAt = nowISO();
    map[st.id] = st;
    saveAllMap(map);
    window.dispatchEvent(new CustomEvent("ct:studentchange", { detail: { student: st } }));
    if (window.SheetsSync && st.id !== GUEST_ID) {
      window.SheetsSync.syncActiveStudent({
        type: "Checklist",
        targetId: itemId,
        score: score,
        total: total,
        passed: passed
      });
    }
    return st.checklist[itemId];
  }

  function resetUnitChecklist(unitId) {
    if (!window.UNIT_CHECKLISTS || !window.UNIT_CHECKLISTS[unitId]) return;
    const map = getAllMap();
    const st = map[getActiveId()] || map[GUEST_ID];
    window.UNIT_CHECKLISTS[unitId].forEach((item) => {
      delete st.checklist[item.id];
    });
    st.updatedAt = nowISO();
    map[st.id] = st;
    saveAllMap(map);
    window.dispatchEvent(new CustomEvent("ct:studentchange", { detail: { student: st } }));
  }

  function recordUnitQuiz(unitId, score, total) {
    const map = getAllMap();
    const st = map[getActiveId()] || map[GUEST_ID];
    const prev = st.unitQuiz[unitId] || { attempts: 0, score: 0, total: total, passed: false };
    const passed = score >= Math.ceil(total * 0.8);
    st.unitQuiz[unitId] = {
      score: Math.max(prev.score, score),
      lastScore: score,
      total: total,
      passed: prev.passed || passed,
      attempts: (prev.attempts || 0) + 1,
      updatedAt: nowISO()
    };
    st.updatedAt = nowISO();
    map[st.id] = st;
    saveAllMap(map);
    window.dispatchEvent(new CustomEvent("ct:studentchange", { detail: { student: st } }));
    if (window.SheetsSync && st.id !== GUEST_ID) {
      window.SheetsSync.syncActiveStudent({
        type: "UnitQuiz",
        targetId: unitId,
        score: score,
        total: total,
        passed: passed
      });
    }
    return st.unitQuiz[unitId];
  }

  function computeSummary(student) {
    const st = student || getActiveStudent();
    const unitIds = ["unit1", "unit2", "unit3"];
    let totalChecks = 0;
    let passedChecks = 0;
    let checkScoreSum = 0;
    let checkMaxSum = 0;
    let passedQuizzes = 0;
    let unitScoreSum = 0;
    let unitMaxSum = 0;

    unitIds.forEach((uid) => {
      const items = (window.UNIT_CHECKLISTS && window.UNIT_CHECKLISTS[uid]) || [];
      totalChecks += items.length;
      items.forEach((item) => {
        checkMaxSum += 5;
        const rec = st.checklist && st.checklist[item.id];
        if (rec) {
          checkScoreSum += rec.score || 0;
          if (rec.passed) passedChecks++;
        }
      });

      unitMaxSum += ((window.UNIT_QUIZZES && window.UNIT_QUIZZES[uid]) || []).length || 5;
      const uq = st.unitQuiz && st.unitQuiz[uid];
      if (uq) {
        unitScoreSum += uq.score || 0;
        if (uq.passed) passedQuizzes++;
      }
    });

    const totalMilestones = totalChecks + unitIds.length;
    const doneMilestones = passedChecks + passedQuizzes;
    const pct = totalMilestones > 0 ? Math.round((doneMilestones / totalMilestones) * 100) : 0;

    return {
      totalChecks,
      passedChecks,
      checkScoreSum,
      checkMaxSum,
      passedQuizzes,
      totalQuizzes: unitIds.length,
      unitScoreSum,
      unitMaxSum,
      totalScore: checkScoreSum + unitScoreSum,
      maxScore: checkMaxSum + unitMaxSum,
      pct
    };
  }

  function csvEscape(val) {
    const str = String(val === undefined || val === null ? "" : val);
    return `"${str.replace(/"/g, '""')}"`;
  }

  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildStudentCSVRow(st) {
    const sum = computeSummary(st);
    const itemIds = [
      "u1-c1", "u1-c2", "u1-c5", "u1-c3", "u1-c6", "u1-c7", "u1-c4",
      "u2-c1", "u2-c2", "u2-c3",
      "u3-c1", "u3-c2", "u3-c3", "u3-c4"
    ];
    const checkCells = itemIds.map((id) => {
      const r = st.checklist && st.checklist[id];
      return r ? `${r.score}/${r.total}${r.passed ? " (ผ่าน)" : ""}` : "0/5";
    });
    const unitCells = ["unit1", "unit2", "unit3"].map((uid) => {
      const r = st.unitQuiz && st.unitQuiz[uid];
      return r ? `${r.score}/${r.total}${r.passed ? " (ผ่าน)" : ""}` : "0/5";
    });

    return [
      st.id,
      st.name,
      st.room,
      `${sum.passedChecks}/${sum.totalChecks}`,
      `${sum.passedQuizzes}/${sum.totalQuizzes}`,
      `${sum.totalScore}/${sum.maxScore}`,
      `${sum.pct}%`,
      ...checkCells,
      ...unitCells,
      formatDateTH(st.updatedAt)
    ]
      .map(csvEscape)
      .join(",");
  }

  const CSV_HEADERS = [
    "รหัสนักเรียน", "ชื่อ-สกุล", "ห้องเรียน",
    "Checklist ผ่าน", "Quiz ท้ายหน่วยผ่าน", "คะแนนรวม (90)", "ความคืบหน้า",
    "1.1 (U1-C1)", "1.2 (U1-C2)", "1.3 แยกส่วน (U1-C5)", "1.4 นามธรรม (U1-C3)", "1.5 รูปแบบ (U1-C6)", "1.6 อัลกอริทึม (U1-C7)", "1.7 กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ (U1-C4)",
    "U2-C1", "U2-C2", "U2-C3",
    "U3-C1", "U3-C2", "U3-C3", "U3-C4",
    "Quiz หน่วย 1 (บท 1.8 • 10 ข้อ)", "Quiz หน่วย 2", "Quiz หน่วย 3",
    "อัปเดตล่าสุด"
  ];

  function exportCSV(allStudents) {
    const targets = allStudents ? listStudents(true) : [getActiveStudent()];
    const lines = [CSV_HEADERS.map(csvEscape).join(",")];
    targets.forEach((st) => lines.push(buildStudentCSVRow(st)));
    const bom = "\uFEFF"; // UTF-8 BOM for clean Thai rendering in Excel
    const name = allStudents
      ? "CT-M4-All-Students-Report.csv"
      : `CT-M4-Report-${getActiveStudent().id}.csv`;
    downloadBlob(name, bom + lines.join("\r\n"), "text/csv;charset=utf-8;");
  }

  function exportJSONBackup() {
    const payload = {
      exportedAt: nowISO(),
      version: 1,
      students: getAllMap()
    };
    downloadBlob("CT-M4-Learning-Records-Backup.json", JSON.stringify(payload, null, 2), "application/json");
  }

  function importJSONBackup(jsonText) {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || !parsed.students || typeof parsed.students !== "object") {
        return false;
      }
      const map = getAllMap();
      Object.keys(parsed.students).forEach((id) => {
        if (parsed.students[id] && parsed.students[id].id) {
          map[id] = parsed.students[id];
        }
      });
      saveAllMap(map);
      window.dispatchEvent(new CustomEvent("ct:studentchange", { detail: { student: getActiveStudent() } }));
      return true;
    } catch (_) {
      return false;
    }
  }

  window.StudentStore = {
    GUEST_ID,
    getActiveStudent,
    setActiveStudent,
    registerOrLogin,
    listStudents,
    recordChecklistQuiz,
    resetUnitChecklist,
    recordUnitQuiz,
    computeSummary,
    formatDateTH,
    exportCSV,
    exportJSONBackup,
    importJSONBackup
  };
})();
