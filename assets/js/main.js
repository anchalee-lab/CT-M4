/* ==========================================================================
   Computing Science M.4 — Core Interactive Controller
   Features: Theme Toggle, TH/EN i18n, Mobile Nav, Checklists, Quizzes, Progress
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    theme: "ct_m4_theme",
    lang: "ct_m4_lang",
    checklist: "ct_m4_checklist",
    quiz: "ct_m4_quiz"
  };

  let currentLang = localStorage.getItem(STORAGE_KEYS.lang) || "th";
  if (!window.SITE_I18N || !window.SITE_I18N[currentLang]) {
    currentLang = "th";
  }

  /* ------------------------------------------------------------------------
     Storage Helpers
     ------------------------------------------------------------------------ */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  /* ------------------------------------------------------------------------
     Theme (Light / Dark Mode)
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);

    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
      btn.innerHTML =
        theme === "dark"
          ? '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>'
          : '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(saved || (prefersDark ? "dark" : "light"));

    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        applyTheme(current === "dark" ? "light" : "dark");
      });
    }
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    const toggle = document.getElementById("mobile-menu-btn");
    const links = document.getElementById("nav-links");
    if (!toggle || !links) return;

    toggle.addEventListener("click", () => {
      const isOpen = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    links.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ------------------------------------------------------------------------
     Language Switcher (TH / EN)
     ------------------------------------------------------------------------ */
  function t(key) {
    const dict = (window.SITE_I18N && window.SITE_I18N[currentLang]) || {};
    return dict[key] !== undefined ? dict[key] : key;
  }

  function applyLanguage(lang) {
    if (!window.SITE_I18N || !window.SITE_I18N[lang]) return;
    currentLang = lang;
    localStorage.setItem(STORAGE_KEYS.lang, lang);
    document.documentElement.setAttribute("lang", lang);

    // Update page title
    const pageTitleKey = document.body.getAttribute("data-title-i18n");
    if (pageTitleKey) {
      document.title = t(pageTitleKey);
    }

    // Plain text replacements
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = t(key);
      if (val !== key) el.textContent = val;
    });

    // HTML replacements (for <strong> / <em>)
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      const val = t(key);
      if (val !== key) el.innerHTML = val;
    });

    // aria-label / title replacements
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      const val = t(key);
      if (val !== key) {
        el.setAttribute("aria-label", val);
        el.setAttribute("title", val);
      }
    });

    // Update switcher button state
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const isActive = btn.getAttribute("data-lang") === lang;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });

    // Re-render dynamic interactive widgets in the chosen language
    renderChecklist();
    renderQuiz();
    renderHomeProgress();

    // Notify companion modules (Chatbot & Read-Aloud TTS)
    window.dispatchEvent(new CustomEvent("ct:langchange", { detail: { lang } }));
  }

  function initLanguageSwitcher() {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.getAttribute("data-lang");
        if (lang && lang !== currentLang) {
          applyLanguage(lang);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Interactive Checklist (Per Unit)
     ------------------------------------------------------------------------ */
  function renderChecklist() {
    const container = document.getElementById("unit-checklist");
    if (!container || !window.UNIT_CHECKLISTS) return;

    const unitId = container.getAttribute("data-unit");
    const items = window.UNIT_CHECKLISTS[unitId];
    if (!items) return;

    const saved = readJSON(STORAGE_KEYS.checklist, {});

    const listEl = container.querySelector(".checklist-items");
    const progressText = container.querySelector(".checklist-progress-text");
    const progressFill = container.querySelector(".checklist-progress-fill");
    const resetBtn = container.querySelector(".checklist-reset-btn");

    function updateProgressBar() {
      const done = items.filter((item) => Boolean(saved[item.id])).length;
      const pct = Math.round((done / items.length) * 100);
      if (progressText) {
        progressText.textContent =
          currentLang === "th"
            ? `เสร็จแล้ว ${done} / ${items.length} ข้อ (${pct}%)`
            : `Completed ${done} / ${items.length} (${pct}%)`;
      }
      if (progressFill) {
        progressFill.style.width = `${pct}%`;
      }
    }

    if (listEl) {
      listEl.innerHTML = "";
      items.forEach((item) => {
        const isChecked = Boolean(saved[item.id]);
        const li = document.createElement("li");
        li.className = "checklist-item" + (isChecked ? " checked" : "");

        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = isChecked;
        checkbox.id = item.id;

        const span = document.createElement("span");
        span.textContent = item[currentLang] || item.th;

        checkbox.addEventListener("change", () => {
          saved[item.id] = checkbox.checked;
          writeJSON(STORAGE_KEYS.checklist, saved);
          li.classList.toggle("checked", checkbox.checked);
          updateProgressBar();
        });

        label.appendChild(checkbox);
        label.appendChild(span);
        li.appendChild(label);
        listEl.appendChild(li);
      });
    }

    if (resetBtn && !resetBtn.dataset.bound) {
      resetBtn.dataset.bound = "true";
      resetBtn.addEventListener("click", () => {
        const currentSaved = readJSON(STORAGE_KEYS.checklist, {});
        items.forEach((item) => {
          delete currentSaved[item.id];
        });
        writeJSON(STORAGE_KEYS.checklist, currentSaved);
        renderChecklist();
      });
    }

    updateProgressBar();
  }

  /* ------------------------------------------------------------------------
     Interactive Quiz (Per Unit)
     ------------------------------------------------------------------------ */
  let quizSelectedAnswers = {};
  let quizGraded = false;

  function renderQuiz() {
    const container = document.getElementById("unit-quiz");
    if (!container || !window.UNIT_QUIZZES) return;

    const unitId = container.getAttribute("data-unit");
    const questions = window.UNIT_QUIZZES[unitId];
    if (!questions) return;

    const listEl = container.querySelector(".quiz-list");
    const submitBtn = container.querySelector(".quiz-submit-btn");
    const retryBtn = container.querySelector(".quiz-retry-btn");
    const resultBanner = container.querySelector(".quiz-result-banner");

    if (!listEl) return;
    listEl.innerHTML = "";

    questions.forEach((item, qIndex) => {
      const card = document.createElement("div");
      card.className = "quiz-question";

      const title = document.createElement("div");
      title.className = "quiz-q-title";
      title.textContent = item.q[currentLang] || item.q.th;
      card.appendChild(title);

      const optionsWrap = document.createElement("div");
      optionsWrap.className = "quiz-options";

      const opts = item.options[currentLang] || item.options.th;
      const chosen = quizSelectedAnswers[item.id];

      opts.forEach((optText, oIndex) => {
        const label = document.createElement("label");
        label.className = "quiz-option";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = item.id;
        radio.value = String(oIndex);
        radio.checked = chosen === oIndex;
        radio.disabled = quizGraded;

        if (quizGraded) {
          if (oIndex === item.answer) {
            label.classList.add("is-correct");
          } else if (chosen === oIndex && chosen !== item.answer) {
            label.classList.add("is-wrong");
          }
        }

        radio.addEventListener("change", () => {
          quizSelectedAnswers[item.id] = oIndex;
        });

        const span = document.createElement("span");
        span.textContent = optText;

        label.appendChild(radio);
        label.appendChild(span);
        optionsWrap.appendChild(label);
      });

      card.appendChild(optionsWrap);

      const explain = document.createElement("div");
      explain.className = "quiz-explanation";
      if (quizGraded) {
        const isCorrect = chosen === item.answer;
        explain.classList.add("show", isCorrect ? "correct" : "wrong");
        const prefix = isCorrect
          ? currentLang === "th"
            ? "ถูกต้อง! "
            : "Correct! "
          : currentLang === "th"
          ? "ยังไม่ถูกต้อง — "
          : "Not quite — ";
        explain.textContent = prefix + (item.explain[currentLang] || item.explain.th);
      }
      card.appendChild(explain);
      listEl.appendChild(card);
    });

    if (resultBanner) {
      if (quizGraded) {
        let score = 0;
        questions.forEach((q) => {
          if (quizSelectedAnswers[q.id] === q.answer) score++;
        });
        const pass = score >= 4;
        resultBanner.className = "quiz-result-banner show " + (pass ? "pass" : "review");
        resultBanner.textContent =
          currentLang === "th"
            ? pass
              ? `ยอดเยี่ยม! คุณได้คะแนน ${score} / ${questions.length} (ผ่านเกณฑ์ 80%)`
              : `คุณได้คะแนน ${score} / ${questions.length} — แนะนำให้ทบทวนคำอธิบายด้านบนแล้วลองทำใหม่อีกครั้ง`
            : pass
            ? `Great job! You scored ${score} / ${questions.length} (Passed ≥ 80%)`
            : `You scored ${score} / ${questions.length} — Review the explanations above and try again.`;
      } else {
        resultBanner.className = "quiz-result-banner";
        resultBanner.textContent = "";
      }
    }

    if (submitBtn) {
      submitBtn.style.display = quizGraded ? "none" : "inline-flex";
      if (!submitBtn.dataset.bound) {
        submitBtn.dataset.bound = "true";
        submitBtn.addEventListener("click", () => {
          const unanswered = questions.filter((q) => quizSelectedAnswers[q.id] === undefined);
          if (unanswered.length > 0 && resultBanner) {
            resultBanner.className = "quiz-result-banner show review";
            resultBanner.textContent =
              currentLang === "th"
                ? `กรุณาเลือกคำตอบให้ครบทุกข้อก่อนตรวจคำตอบ (เหลืออีก ${unanswered.length} ข้อ)`
                : `Please answer all questions before checking (${unanswered.length} remaining).`;
            return;
          }

          quizGraded = true;
          let score = 0;
          questions.forEach((q) => {
            if (quizSelectedAnswers[q.id] === q.answer) score++;
          });

          const savedScores = readJSON(STORAGE_KEYS.quiz, {});
          savedScores[unitId] = {
            score: score,
            total: questions.length,
            passed: score >= 4
          };
          writeJSON(STORAGE_KEYS.quiz, savedScores);
          renderQuiz();
        });
      }
    }

    if (retryBtn) {
      retryBtn.style.display = quizGraded ? "inline-flex" : "none";
      if (!retryBtn.dataset.bound) {
        retryBtn.dataset.bound = "true";
        retryBtn.addEventListener("click", () => {
          quizSelectedAnswers = {};
          quizGraded = false;
          renderQuiz();
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     Homepage Overall Progress Dashboard
     ------------------------------------------------------------------------ */
  function renderHomeProgress() {
    const overallFill = document.getElementById("overall-progress-fill");
    const overallPctEl = document.getElementById("overall-progress-pct");
    if (!overallFill || !window.UNIT_CHECKLISTS) return;

    const savedChecklist = readJSON(STORAGE_KEYS.checklist, {});
    const savedQuiz = readJSON(STORAGE_KEYS.quiz, {});

    const unitIds = ["unit1", "unit2", "unit3"];
    let totalChecks = 0;
    let doneChecks = 0;
    let quizzesPassed = 0;

    unitIds.forEach((uid) => {
      const items = window.UNIT_CHECKLISTS[uid] || [];
      totalChecks += items.length;
      const unitDone = items.filter((item) => Boolean(savedChecklist[item.id])).length;
      doneChecks += unitDone;

      const qData = savedQuiz[uid];
      if (qData && qData.passed) quizzesPassed++;

      const miniCheck = document.getElementById(`${uid}-mini-check`);
      const miniQuiz = document.getElementById(`${uid}-mini-quiz`);
      if (miniCheck) {
        miniCheck.textContent = `${t("unit.miniChecklist")}: ${unitDone}/${items.length}`;
      }
      if (miniQuiz) {
        miniQuiz.textContent = qData
          ? `${t("unit.miniQuiz")}: ${qData.score}/${qData.total}`
          : `${t("unit.miniQuiz")}: ${t("unit.notTaken")}`;
      }
    });

    const totalMilestones = totalChecks + unitIds.length;
    const completedMilestones = doneChecks + quizzesPassed;
    const pct = totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

    overallFill.style.width = `${pct}%`;
    if (overallPctEl) overallPctEl.textContent = `${pct}%`;

    const statCheck = document.getElementById("stat-checklist");
    const statQuiz = document.getElementById("stat-quiz");
    if (statCheck) statCheck.textContent = `${doneChecks}/${totalChecks}`;
    if (statQuiz) statQuiz.textContent = `${quizzesPassed}/${unitIds.length}`;
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initMobileNav();
    initLanguageSwitcher();
    applyLanguage(currentLang);
  });
})();
