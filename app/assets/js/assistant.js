/* ==========================================================================
   Computing Science M.4 — Offline Q&A Chatbot & Accessibility Read-Aloud (TTS)
   100% Client-Side / Offline | Strictly Grounded in Website Content | TH & EN
   ========================================================================== */

(function () {
  "use strict";

  // Pages that must not show the AI chatbot (e.g. the HOT tests) load this file with data-no-chat:
  // read-aloud stays available, the chatbot is not rendered.
  const NO_CHAT = !!(document.currentScript && document.currentScript.hasAttribute("data-no-chat"));

  const STORAGE = {
    ttsEnabled: "ct_m4_tts_enabled",
    ttsRate: "ct_m4_tts_rate"
  };

  function getLang() {
    return document.documentElement.getAttribute("lang") === "en" ? "en" : "th";
  }

  /* ========================================================================
     PART 1: ACCESSIBILITY READ-ALOUD (Web Speech API)
     Designed for visually impaired learners — click/focus to read + full page
     ======================================================================== */
  const TTS_LABELS = {
    th: {
      badge: "อ่านออกเสียง",
      readPage: "อ่านเนื้อหาหน้านี้",
      pause: "พัก",
      resume: "อ่านต่อ",
      stop: "หยุด",
      close: "ปิด",
      speedLabel: "ความเร็ว",
      enabledMsg: "เปิดระบบอ่านออกเสียงแล้ว สามารถกดปุ่มอ่านเนื้อหาหน้านี้ กดปุ่มอ่านข้อนี้ที่แต่ละข้อ หรือคลิกที่ข้อความบนหน้าเว็บเพื่อฟังได้ทันที",
      readItem: "อ่านข้อนี้",
      readItemAria: "อ่านข้อนี้ ออกเสียงโจทย์และตัวเลือก",
      field: "ช่องพิมพ์คำตอบ",
      typed: "คำตอบที่พิมพ์ไว้",
      noVoice: "เครื่องนี้ยังไม่มีเสียงภาษาไทย ให้ติดตั้งเสียงภาษาไทยในการตั้งค่า การแปลงข้อความเป็นเสียง (Text-to-speech) ของเครื่อง",
      unsupported: "เบราว์เซอร์นี้ไม่รองรับระบบอ่านออกเสียง (Web Speech API)"
    },
    en: {
      badge: "Read Aloud",
      readPage: "Read Page",
      pause: "Pause",
      resume: "Resume",
      stop: "Stop",
      close: "Off",
      speedLabel: "Speed",
      enabledMsg: "Read-aloud mode enabled. Press Read Page, press Read this on any question, or click any text on the page to hear it.",
      readItem: "Read this",
      readItemAria: "Read this: question aloud, including the choices",
      field: "Answer box",
      typed: "Your answer so far",
      noVoice: "This device has no Thai voice. Install one in the device's Text-to-speech settings.",
      unsupported: "This browser does not support Web Speech API read-aloud."
    }
  };

  const ttsState = {
    enabled: localStorage.getItem(STORAGE.ttsEnabled) === "true",
    rate: parseFloat(localStorage.getItem(STORAGE.ttsRate) || "1") || 1,
    highlightedEl: null,
    toolbarEl: null
  };

  function clearHighlight() {
    if (ttsState.highlightedEl) {
      ttsState.highlightedEl.classList.remove("tts-reading-highlight");
      ttsState.highlightedEl = null;
    }
  }

  // A device can have several voices for one language: prefer the natural-sounding ones (e.g. Edge's
  // "Online (Natural)" Thai voices) over the older built-in ones.
  function voiceScore(v) {
    if (/natural|neural|premium|enhanced/i.test(v.name)) return 2;
    if (/google/i.test(v.name)) return 1;
    return 0;
  }

  function pickVoice(lang) {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const targetPrefix = lang === "en" ? "en" : "th";
    const matches = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(targetPrefix));
    if (matches.length) return matches.reduce((best, v) => (voiceScore(v) > voiceScore(best) ? v : best));
    return voices.find((v) => v.default) || null;
  }

  // Utterances of the current reading. Kept referenced so the browser cannot drop one before it ends,
  // and compared in the handlers so that a cancelled reading does not clear the highlight of the next one.
  let currentUtters = [];

  function stopSpeech() {
    currentUtters = [];
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    const pageAudio = document.getElementById("page-audio");
    if (pageAudio && !pageAudio.paused) {
      pageAudio.pause();
      pageAudio.currentTime = 0;
    }
    clearHighlight();
    updatePauseBtnLabel();
  }

  function speakText(text, targetEl) {
    if (!("speechSynthesis" in window)) {
      alert(TTS_LABELS[getLang()].unsupported);
      return;
    }
    const lang = getLang();
    const blocks = (text || "").split(/\n+/).map((b) => cleanForSpeech(b, lang)).filter((b) => /[\p{L}\p{N}]/u.test(b));
    if (!blocks.length) return;

    stopSpeech();

    const voice = pickVoice(lang);

    if (targetEl) {
      ttsState.highlightedEl = targetEl;
      targetEl.classList.add("tts-reading-highlight");
    }

    // There is a short silence between two utterances, so use as few as possible. Chrome's online voices
    // stop a long utterance after about 14 seconds and need short ones; voices on the device do not.
    const chunks = splitForSpeech(blocks, voice && voice.localService ? 1200 : 220);
    const utters = chunks.map((chunk) => {
      const utter = new SpeechSynthesisUtterance(chunk);
      utter.lang = lang === "en" ? "en-US" : "th-TH";
      utter.rate = ttsState.rate;
      if (voice) utter.voice = voice;
      return utter;
    });
    const finish = () => {
      if (currentUtters !== utters) return;
      clearHighlight();
      updatePauseBtnLabel();
    };
    utters[utters.length - 1].onend = finish;
    utters.forEach((u) => { u.onerror = finish; });
    currentUtters = utters;
    utters.forEach((u) => window.speechSynthesis.speak(u));
    updatePauseBtnLabel();
  }

  // Quotes, brackets, bullets and arrows make some voices stop in the middle of a sentence.
  function cleanForSpeech(text, lang) {
    return text
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/(\d)\s*[–—]\s*(?=\d)/g, lang === "en" ? "$1 to " : "$1 ถึง ")
      .replace(/\s*[→⇒➜➝]\s*/g, ", ")
      .replace(/[“”"„()[\]{}•·|←↑↓]/g, " ")
      .replace(/\s[–—]\s/g, " ")
      .replace(/\s+([,.!?])/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Joins blocks (heading, paragraph, list item...) into utterances of at most about `max` characters.
  // Short blocks such as headings and list items get a comma, so they do not each end like a full sentence.
  function splitForSpeech(blocks, max) {
    const out = [];
    let cur = "";
    blocks.forEach((block, n) => {
      const beforeNumbered = /^(ข้อ )?\d+[.)]?( |$)/.test(blocks[n + 1] || ""); // next question or step
      const end = /[.!?,:;]$/.test(block) || !/\p{L}/u.test(block) ? " " : block.length < 60 && !beforeNumbered ? ", " : ". ";
      cutLongBlock(block, max).forEach((piece, i, all) => {
        if (cur && cur.length + piece.length > max) {
          out.push(cur.trim());
          cur = "";
        }
        cur += piece + (i === all.length - 1 ? end : " ");
      });
    });
    if (cur.trim()) out.push(cur.trim());
    return out.map((c) => c.replace(/,$/, ""));
  }

  // Thai has no full stops, so a block that is too long is cut at a space (a phrase break in Thai), and only
  // when there is none, between two words.
  function cutLongBlock(block, max) {
    const pieces = [];
    let rest = block;
    while (rest.length > max) {
      const head = rest.slice(0, max + 1);
      const stop = Math.max(head.lastIndexOf(". "), head.lastIndexOf("? "), head.lastIndexOf("! "));
      let cut = stop > max / 2 ? stop + 1 : head.lastIndexOf(" ");
      if (cut < max / 4) cut = wordBreakBefore(rest, max);
      pieces.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) pieces.push(rest);
    return pieces;
  }

  function wordBreakBefore(text, max) {
    if (!("Segmenter" in Intl)) return max;
    let cut = 0;
    for (const w of new Intl.Segmenter(getLang(), { granularity: "word" }).segment(text)) {
      if (w.index > max) break;
      cut = w.index;
    }
    return cut || max;
  }

  /* ---------- Collecting readable text (lessons, quizzes, activities) ---------- */
  const SKIP_SEL = ".tts-toolbar, .chatbot-root, .tts-item-btn, .site-header, .toc-sidebar, .breadcrumb, .try-strip, [aria-hidden='true'], script, style, template";

  function fieldLabel(f) {
    const L = TTS_LABELS[getLang()];
    const doc = f.ownerDocument;
    let name = f.getAttribute("aria-label") || "";
    if (!name && f.id) {
      const lab = doc.querySelector(`label[for="${f.id}"]`);
      if (lab) name = lab.innerText;
    }
    if (!name && f.closest("label")) name = f.closest("label").innerText;
    if (!name) {
      const q = f.closest(".quiz-question");
      const t = q && q.querySelector(".quiz-q-title");
      if (t) name = t.innerText;
    }
    if (!name) name = f.getAttribute("placeholder") || "";
    let txt = L.field + (name ? ": " + name.trim() : "");
    if (f.value && f.value.trim()) txt += ". " + L.typed + ": " + f.value.trim();
    return txt;
  }

  const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B50}\u{2B55}\u{2705}\u{274C}]/gu;
  const FIELD_SEL = "textarea, input[type='text'], input:not([type]), select";

  // Walks the visible content in reading order. Each block (paragraph, option, button, cell...) becomes one
  // line; images give their alt text and answer boxes say what they are for.
  function collectText(root) {
    if (!root) return "";
    const win = root.ownerDocument.defaultView;
    const parts = [];
    let cur = "";
    const flush = () => {
      const t = cur.replace(EMOJI_RE, " ").replace(/\s+/g, " ").trim();
      if (t && /[\p{L}\p{N}]/u.test(t)) parts.push(t);
      cur = "";
    };
    const walk = (node) => {
      if (node.nodeType === 3) {
        cur += node.nodeValue;
        return;
      }
      if (node.nodeType !== 1) return;
      const el = node;
      if (el !== root && el.matches(SKIP_SEL)) return;
      if (el.matches("script, style, template, noscript, iframe") || el.hidden) return;
      if (el.matches("svg, [role='img']")) {
        const name = el.getAttribute("aria-label") || (el.querySelector("title") ? el.querySelector("title").textContent : "");
        if (name && name.trim()) {
          flush();
          cur = name;
          flush();
        }
        return;
      }
      const cs = win.getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      if (el.matches("img")) {
        const alt = el.getAttribute("alt");
        if (alt) cur += " " + alt + " ";
        return;
      }
      if (el.matches(FIELD_SEL)) {
        flush();
        cur = fieldLabel(el);
        flush();
        return;
      }
      if (el.matches("input")) return;
      const block = !/^inline/.test(cs.display) || el.matches("button, label, br, td, th");
      if (block) flush();
      if (el.matches("details:not([open])")) {
        const sum = el.querySelector(":scope > summary");
        if (sum) walk(sum);
      } else {
        el.childNodes.forEach(walk);
      }
      if (block) flush();
    };
    walk(root);
    flush();
    return parts.join("\n");
  }

  // Same-origin activity frames (activities/*) inside a page
  function frameDocs(root) {
    const out = [];
    (root || document).querySelectorAll("iframe").forEach((f) => {
      try {
        if (f.contentDocument && f.contentDocument.body) out.push(f.contentDocument);
      } catch (e) { /* cross-origin frame: skip */ }
    });
    return out;
  }

  function readMainPage() {
    const pageAudio = document.getElementById("page-audio");
    // Prefer the pre-recorded natural Thai MP3 narration when in Thai mode (or when OS lacks a Thai TTS voice)
    if (pageAudio && (getLang() === "th" || !pickVoice("th"))) {
      stopSpeech();
      pageAudio.playbackRate = ttsState.rate;
      pageAudio.currentTime = 0;
      pageAudio.play().catch(() => {});
      updatePauseBtnLabel();
      return;
    }

    const main = document.getElementById("main-content");
    if (!main) return;
    const parts = [collectText(main)];
    frameDocs(main).forEach((d) => parts.push(collectText(d.body)));
    const text = parts.filter(Boolean).join("\n");
    if (text) speakText(text, main);
  }

  function updatePauseBtnLabel() {
    if (!ttsState.toolbarEl) return;
    const pauseBtn = ttsState.toolbarEl.querySelector("[data-tts-action='pause']");
    if (!pauseBtn) return;
    const L = TTS_LABELS[getLang()];
    const pageAudio = document.getElementById("page-audio");
    const audioPaused = pageAudio && pageAudio.currentTime > 0 && pageAudio.paused && !pageAudio.ended;
    const synthPaused = "speechSynthesis" in window && window.speechSynthesis.paused;
    pauseBtn.textContent = audioPaused || synthPaused ? L.resume : L.pause;
  }

  function updateNavbarTTSButton() {
    const btn = document.getElementById("tts-toggle");
    if (!btn) return;
    btn.classList.toggle("is-active", ttsState.enabled);
    btn.setAttribute("aria-pressed", ttsState.enabled ? "true" : "false");
    btn.innerHTML = ttsState.enabled
      ? '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>'
      : '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>';
  }

  function renderTTSToolbar() {
    if (!ttsState.toolbarEl) {
      const bar = document.createElement("div");
      bar.className = "tts-toolbar";
      bar.setAttribute("role", "region");
      bar.setAttribute("aria-label", "Read Aloud Controls");
      document.body.appendChild(bar);
      ttsState.toolbarEl = bar;
    }

    const L = TTS_LABELS[getLang()];
    ttsState.toolbarEl.classList.toggle("open", ttsState.enabled);
    ttsState.toolbarEl.innerHTML = `
      <span class="tts-badge">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
        <span>${L.badge}</span>
      </span>
      <button type="button" class="tts-btn primary" data-tts-action="read">${L.readPage}</button>
      <button type="button" class="tts-btn" data-tts-action="pause">${L.pause}</button>
      <button type="button" class="tts-btn" data-tts-action="stop">${L.stop}</button>
      <button type="button" class="tts-btn" data-tts-action="rate" aria-label="${L.speedLabel} ${ttsState.rate}x">${ttsState.rate}x</button>
      <button type="button" class="tts-btn" data-tts-action="off">${L.close}</button>
      <span class="tts-novoice" role="status" hidden>${L.noVoice}</span>
    `;
    updateVoiceNotice();

    ttsState.toolbarEl.querySelector("[data-tts-action='read']").addEventListener("click", readMainPage);
    ttsState.toolbarEl.querySelector("[data-tts-action='pause']").addEventListener("click", () => {
      const pageAudio = document.getElementById("page-audio");
      if (pageAudio && pageAudio.currentTime > 0 && !pageAudio.ended) {
        if (pageAudio.paused) {
          pageAudio.play().catch(() => {});
        } else {
          pageAudio.pause();
        }
        updatePauseBtnLabel();
        return;
      }
      if (!("speechSynthesis" in window)) return;
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      } else if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
      }
      updatePauseBtnLabel();
    });
    ttsState.toolbarEl.querySelector("[data-tts-action='stop']").addEventListener("click", stopSpeech);
    ttsState.toolbarEl.querySelector("[data-tts-action='rate']").addEventListener("click", () => {
      const speeds = [0.8, 1, 1.25];
      const next = speeds[(speeds.indexOf(ttsState.rate) + 1) % speeds.length];
      ttsState.rate = next;
      localStorage.setItem(STORAGE.ttsRate, String(next));
      const pageAudio = document.getElementById("page-audio");
      if (pageAudio) pageAudio.playbackRate = next;
      renderTTSToolbar();
    });
    ttsState.toolbarEl.querySelector("[data-tts-action='off']").addEventListener("click", () => {
      setTTSEnabled(false);
    });
  }

  function updateVoiceNotice() {
    if (!ttsState.toolbarEl || !("speechSynthesis" in window)) return;
    const note = ttsState.toolbarEl.querySelector(".tts-novoice");
    if (!note) return;
    const voices = window.speechSynthesis.getVoices() || [];
    // Voices load late in some browsers: only warn once the list is known.
    const missing = getLang() === "th" && voices.length > 0 && !voices.some((v) => v.lang && v.lang.toLowerCase().startsWith("th"));
    note.hidden = !(ttsState.enabled && missing);
  }

  /* ---------- "Read this" buttons on each question / game item / HOT scenario ---------- */
  const ITEM_SEL = ".quiz-question, .hot-scn, .gq";
  const ITEM_CSS = ".tts-item-btn{display:inline-flex;align-items:center;gap:.3rem;margin:0 0 .45rem;padding:.25rem .7rem;border:1.5px solid #1d4ed8;border-radius:999px;background:#eff6ff;color:#1d4ed8;font:inherit;font-size:.85rem;font-weight:600;cursor:pointer}.tts-item-btn:hover,.tts-item-btn:focus-visible{background:#1d4ed8;color:#fff;outline:3px solid #1d4ed8;outline-offset:2px}.tts-reading-highlight{outline:3px solid #0369a1!important;outline-offset:4px;border-radius:6px}";

  function readItem(item) {
    const text = collectText(item);
    if (text) speakText(text, item);
  }

  function syncItemButtons(doc) {
    const L = TTS_LABELS[getLang()];
    doc.querySelectorAll(ITEM_SEL).forEach((item) => {
      if (item.closest(SKIP_SEL)) return;
      const has = item.querySelector(":scope > .tts-item-btn");
      if (ttsState.enabled && !has) {
        const b = doc.createElement("button");
        b.type = "button";
        b.className = "tts-item-btn";
        b.setAttribute("data-viewok", ""); // listening is allowed in visitor mode
        b.setAttribute("aria-label", L.readItemAria);
        b.innerHTML = '<span aria-hidden="true">🔊</span> ' + L.readItem;
        b.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          readItem(item);
        });
        item.insertBefore(b, item.firstChild);
      } else if (!ttsState.enabled && has) {
        has.remove();
      }
    });
  }

  const watchedDocs = new WeakSet();
  function watchDoc(doc) {
    if (!doc || !doc.body) return;
    syncItemButtons(doc);
    if (watchedDocs.has(doc)) return;
    watchedDocs.add(doc);
    if (doc !== document) {
      const st = doc.createElement("style");
      st.textContent = ITEM_CSS;
      doc.head.appendChild(st);
      attachReadHandlers(doc);
    }
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      setTimeout(() => {
        queued = false;
        syncItemButtons(doc);
      }, 60);
    }).observe(doc.body, { childList: true, subtree: true });
  }

  function watchFrames() {
    document.querySelectorAll("iframe").forEach((f) => {
      const hook = () => {
        try {
          watchDoc(f.contentDocument);
        } catch (e) { /* cross-origin */ }
      };
      hook();
      f.addEventListener("load", hook);
    });
  }

  function syncAll() {
    syncItemButtons(document);
    frameDocs().forEach(syncItemButtons);
  }

  function setTTSEnabled(enabled, announce) {
    ttsState.enabled = enabled;
    localStorage.setItem(STORAGE.ttsEnabled, enabled ? "true" : "false");
    updateNavbarTTSButton();
    renderTTSToolbar();
    syncAll();
    if (!enabled) {
      stopSpeech();
    } else if (announce) {
      speakText(TTS_LABELS[getLang()].enabledMsg);
    }
  }

  function initTTS() {
    updateNavbarTTSButton();
    renderTTSToolbar();

    const btn = document.getElementById("tts-toggle");
    if (btn) {
      btn.addEventListener("click", () => {
        setTTSEnabled(!ttsState.enabled, true);
      });
    }

    attachReadHandlers(document);
    watchDoc(document);
    watchFrames();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.addEventListener("voiceschanged", updateVoiceNotice);
    }

    // Ensure speech stops cleanly when leaving page
    window.addEventListener("beforeunload", stopSpeech);
  }

  function attachReadHandlers(doc) {
    // Click-to-read on readable lesson content when TTS mode is ON
    doc.addEventListener("click", (e) => {
      if (!ttsState.enabled) return;
      const target = e.target;
      if (!target || target.closest(".tts-toolbar") || target.closest(".chatbot-root") || target.closest(".site-header")) {
        return;
      }
      if (target.closest("a, button, input, label")) return;

      const readable = target.closest("h1, h2, h3, h4, p, li, td, th, figcaption, .callout, .standard-box, .quiz-q-title, .quiz-explanation, .quiz-result-banner, .fb, .note, .scn");
      if (readable) {
        const text = (readable.innerText || readable.textContent || "").trim();
        if (text) speakText(text, readable);
      }
    });

    // Pressing "Read this" with a mouse or finger also focuses it: do not start reading its label just before the question.
    let pointerAt = 0;
    doc.addEventListener("pointerdown", () => { pointerAt = Date.now(); }, true);

    // Keyboard focus-to-read for interactive controls when TTS mode is ON
    doc.addEventListener("focusin", (e) => {
      if (!ttsState.enabled) return;
      const el = e.target;
      if (!el || el.closest(".tts-toolbar")) return;
      if (el.matches(".tts-item-btn") && Date.now() - pointerAt < 1000) return;
      if (el.matches("textarea, input[type='text'], input:not([type]), select")) {
        speakText(fieldLabel(el));
        return;
      }
      if (el.matches("a, button, input[type='checkbox'], input[type='radio']")) {
        const label =
          el.getAttribute("aria-label") ||
          (el.closest("label") ? el.closest("label").innerText : "") ||
          el.innerText ||
          "";
        if (label.trim()) speakText(label.trim());
      }
    });
  }

  window.CT_TTS = {
    isEnabled: () => ttsState.enabled,
    speak: (text) => {
      if (ttsState.enabled) speakText(text);
    },
    stop: stopSpeech
  };

  /* ========================================================================
     PART 2: OFFLINE Q&A CHATBOT (Strictly Website Content Only)
     ======================================================================== */
  const CHAT_UI = {
    th: {
      title: "ผู้ช่วยถาม-ตอบ วิทยาการคำนวณ ม.4",
      sub: "โหมดออฟไลน์ • ตอบเฉพาะเนื้อหาในเว็บไซต์นี้",
      openAria: "เปิดหน้าต่างแชตบอตถาม-ตอบ",
      closeAria: "ปิดหน้าต่างแชตบอต",
      placeholder: "พิมพ์คำถามเกี่ยวกับบทเรียน ม.4...",
      send: "ส่ง",
      greeting:
        "สวัสดีครับ! ผมคือแชตบอตออฟไลน์สำหรับรายวิชาวิทยาการคำนวณ ม.4 ถามได้เฉพาะเนื้อหาทั้ง 3 หน่วยบนเว็บไซต์นี้ครับ (แนวคิดเชิงคำนวณ, อัลกอริทึม, พัฒนาโครงงาน)",
      chips: [
        "แนวคิดเชิงคำนวณคืออะไร",
        "สัญลักษณ์ผังงานมีอะไรบ้าง",
        "ระบบสมองกลฝังตัวคืออะไร",
        "รายงานโครงงาน 5 บท"
      ],
      fallback:
        "ขออภัยครับ แชตบอตนี้ตอบได้เฉพาะเนื้อหารายวิชาวิทยาการคำนวณ ม.4 ที่อยู่บนเว็บไซต์นี้เท่านั้น ลองถามเรื่อง: 4 องค์ประกอบแนวคิดเชิงคำนวณ, โมเดล IPO, ผังงาน/รหัสลำลอง, ระบบสมองกลฝังตัว หรือขั้นตอนพัฒนาโครงงาน 5 บทนะครับ"
    },
    en: {
      title: "Computing Science M.4 Q&A Bot",
      sub: "Offline Mode • Website Content Only",
      openAria: "Open Offline Q&A Chatbot",
      closeAria: "Close Chatbot",
      placeholder: "Ask about M.4 lesson content...",
      send: "Send",
      greeting:
        "Hello! I am the offline Q&A assistant for Computing Science M.4. I only answer questions based on the 3 learning units on this website (Computational Thinking, Algorithms, and Project Development).",
      chips: [
        "What is Computational Thinking?",
        "Flowchart symbols",
        "What is an embedded system?",
        "5-chapter project report"
      ],
      fallback:
        "Sorry, I can only answer questions about the Computing Science M.4 content on this website. Try asking about: the 4 pillars of Computational Thinking, IPO model, Pseudocode & Flowcharts, Embedded Systems, or Project Development."
    }
  };

  // Strictly curated offline knowledge base matching this website's exact content
  const KNOWLEDGE_BASE = [
    {
      keywords: ["ว 4.2", "ตัวชี้วัด", "มาตรฐาน", "หลักสูตร", "สสวท", "เรียนอะไรบ้าง", "กี่หน่วย", "หน่วยการเรียนรู้", "standard", "sc 4.2", "curriculum", "units", "overview"],
      th: "รายวิชาวิทยาการคำนวณ ม.4 อ้างอิงมาตรฐาน ว 4.2 ม.4/1 (ประยุกต์ใช้แนวคิดเชิงคำนวณในการพัฒนาโครงงานที่บูรณาการกับวิชาอื่นอย่างสร้างสรรค์และเชื่อมโยงกับชีวิตจริง) แบ่งเป็น 3 หน่วย: (1) แนวคิดเชิงคำนวณ (2) อัลกอริทึมและการแก้ปัญหา (3) การพัฒนาโครงงาน",
      en: "Computing Science M.4 aligns with Standard SC 4.2 M.4/1 (applying computational thinking to develop creative cross-disciplinary projects linked to real life). It covers 3 units: (1) Computational Thinking, (2) Algorithms & Problem Solving, and (3) Project Development.",
      link: { href: "index.html#units", th: "ดูโครงสร้าง 3 หน่วยการเรียนรู้ →", en: "View all 3 learning units →" }
    },
    {
      keywords: ["แนวคิดเชิงคำนวณ", "computational thinking", "4 องค์ประกอบ", "องค์ประกอบ", "pillars", "ct คือ"],
      th: "แนวคิดเชิงคำนวณ (Computational Thinking) คือกระบวนการวิเคราะห์ปัญหาเพื่อให้ได้วิธีแก้ปัญหาอย่างเป็นขั้นตอน (ไม่ใช่การคิดให้เหมือนคอมพิวเตอร์ และใช้ได้กับทุกวิชา) มี 4 องค์ประกอบหลักคือ: 1. Decomposition (แบ่งปัญหาย่อย) 2. Pattern Recognition (พิจารณารูปแบบ) 3. Abstraction (คิดเชิงนามธรรม) 4. Algorithm Design (ออกแบบอัลกอริทึม)",
      en: "Computational Thinking is a structured process of analyzing problems to form step-by-step solutions applicable to all subjects. Its 4 core pillars are: (1) Decomposition, (2) Pattern Recognition, (3) Abstraction, and (4) Algorithm Design.",
      link: { href: "unit1-2-four-pillars.html", th: "อ่านบทที่ 1.2: 4 องค์ประกอบ →", en: "Read Lesson 1.2: 4 Pillars →" }
    },
    {
      keywords: ["decomposition", "แบ่งปัญหา", "ปัญหาย่อย", "แตกปัญหา"],
      th: "การแบ่งปัญหาใหญ่เป็นปัญหาย่อย (Decomposition) คือการแตกปัญหาซับซ้อนออกเป็นส่วนย่อยๆ ที่จัดการได้ง่ายขึ้น เช่น การจัดงานกีฬาสีโดยแบ่งเป็นฝ่ายสถานที่ ฝ่ายลงทะเบียน ฝ่ายแข่งขัน และฝ่ายปฐมพยาบาล",
      en: "Decomposition breaks a large, complex problem into smaller, manageable sub-problems—for example, splitting a school sports day into venue, registration, competition, and first-aid teams.",
      link: { href: "unit1-3-decomposition.html", th: "อ่านบทที่ 1.3: การแยกส่วนและการย่อยปัญหา →", en: "Read Lesson 1.3: Decomposition →" }
    },
    {
      keywords: ["pattern", "รูปแบบ", "พิจารณารูปแบบ", "ความเหมือน", "ซ้ำ"],
      th: "การพิจารณารูปแบบ (Pattern Recognition) คือการสังเกตหาความเหมือนหรือแนวโน้มที่เกิดซ้ำๆ เพื่อนำวิธีแก้ปัญหาเดิมมาปรับใช้ได้ เช่น สังเกตว่าโรงอาหารคนแน่นช่วง 11:50–12:20 น. ทุกวัน หรือวันจันทร์และวันฝนตกรถติดเพิ่ม 15–20 นาที",
      en: "Pattern Recognition identifies recurring similarities or trends so solutions can be reused—for example, noticing cafeteria peaks at 11:50–12:20 daily or extra traffic delays on Mondays and rainy days.",
      link: { href: "unit1-5-pattern-recognition.html", th: "อ่านบทที่ 1.5: การหารูปแบบ →", en: "Read Lesson 1.5: Pattern Recognition →" }
    },
    {
      keywords: ["abstraction", "นามธรรม", "คิดเชิงนามธรรม", "คัดกรอง", "สาระสำคัญ"],
      th: "การคิดเชิงนามธรรม (Abstraction) คือการคัดเลือกเฉพาะรายละเอียดที่จำเป็นต่อการแก้ปัญหา และตัดรายละเอียดที่ไม่เกี่ยวข้องออก เช่น แผนที่รถไฟฟ้าแสดงเฉพาะชื่อสถานีและจุดเชื่อมต่อโดยไม่แสดงตึกรอบข้าง",
      en: "Abstraction focuses only on essential details needed to solve a problem while removing irrelevant information—like a transit map showing only stations and transfer lines.",
      link: { href: "unit1-4-abstraction.html", th: "อ่านบทที่ 1.4: การคิดเชิงนามธรรม →", en: "Read Lesson 1.4: Abstraction →" }
    },
    {
      keywords: ["กรณีศึกษา", "เดินทาง", "ไปโรงเรียน", "case study", "commute"],
      th: "ในกรณีศึกษาการวางแผนเดินทางไปโรงเรียน: แบ่งเวลาเป็นช่วงย่อย (Decomposition) → สังเกตว่าวันจันทร์/ฝนตกรถติดเพิ่ม 15–20 นาที (Pattern Recognition) → สนใจเฉพาะเส้นทางและเวลา (Abstraction) → ตั้งเงื่อนไขเวลาออกจากบ้าน 06:30 น. หรือ 06:50 น. (Algorithm Design)",
      en: "In the school commute case study: split travel segments (Decomposition), note Monday/rainy delays (Pattern Recognition), focus only on route & time (Abstraction), and set departure time rules 06:30 vs 06:50 (Algorithm Design).",
      link: { href: "unit1-7-case-study.html", th: "อ่านบทที่ 1.7: กรณีศึกษา →", en: "Read Lesson 1.7: Case Studies →" }
    },
    {
      keywords: ["ipo", "input", "process", "output", "ข้อมูลเข้า", "ประมวลผล", "ข้อมูลออก", "4 ขั้นตอน", "กระบวนการแก้ปัญหา"],
      th: "กระบวนการแก้ปัญหา 4 ขั้นตอน ได้แก่ (1) วิเคราะห์และกำหนดรายละเอียด (2) วางแผน (3) ดำเนินการ (4) ตรวจสอบและประเมินผล ส่วนโมเดล IPO ประกอบด้วย Input (ข้อมูลเข้า) → Process (การประมวลผล/คำนวณ) → Output (ผลลัพธ์ที่แสดง)",
      en: "The 4-step problem-solving process is: (1) Problem Analysis, (2) Planning, (3) Implementation, and (4) Testing & Evaluation. The IPO model maps Input (raw data) → Process (computation/logic) → Output (final result).",
      link: { href: "unit2-1-problem-solving-ipo.html", th: "อ่านบทที่ 2.1: IPO →", en: "Read Lesson 2.1: IPO Model →" }
    },
    {
      keywords: ["pseudocode", "รหัสลำลอง", "อัลกอริทึม", "อัลกอริธึม", "algorithm"],
      th: "อัลกอริทึม (สะกดมาตรฐาน สสวท. ใช้ ท ทหาร) คือลำดับขั้นตอนการแก้ปัญหาที่ชัดเจนไม่กำกวม สามารถถ่ายทอดเป็นรหัสลำลอง (Pseudocode) เช่น START, INPUT, IF-ELSE, OUTPUT, END หรือถ่ายทอดเป็นผังงาน (Flowchart)",
      en: "An Algorithm is a clear, unambiguous sequence of steps. It can be expressed using Pseudocode (structured plain text like START, INPUT, IF-ELSE, OUTPUT, END) or visual Flowcharts.",
      link: { href: "unit2-2-pseudocode.html", th: "อ่านบทที่ 2.2: รหัสลำลอง →", en: "Read Lesson 2.2: Pseudocode →" }
    },
    {
      keywords: ["flowchart", "ผังงาน", "สัญลักษณ์", "diamond", "ข้าวหลามตัด", "terminator", "decision"],
      th: "สัญลักษณ์ผังงาน (Flowchart) มาตรฐานที่เรียนในหน่วยที่ 2 มี 4 แบบหลัก: 1. แคปซูล/วงรี (Terminator) = เริ่มต้น/สิ้นสุด 2. สี่เหลี่ยมด้านขนาน (Input/Output) = รับเข้า/แสดงผล 3. สี่เหลี่ยมผืนผ้า (Process) = คำนวณ/ประมวลผล 4. สี่เหลี่ยมข้าวหลามตัด (Decision) = ตรวจสอบเงื่อนไข จริง/เท็จ",
      en: "The 4 core ANSI Flowchart symbols in Unit 2 are: (1) Terminator (oval) = Start/End, (2) Parallelogram = Input/Output, (3) Rectangle = Process/Calculation, and (4) Diamond = Decision (True/False branch).",
      link: { href: "unit2-3-flowchart.html", th: "อ่านบทที่ 2.3: ผังงาน →", en: "Read Lesson 2.3: Flowcharts →" }
    },
    {
      keywords: ["สมองกลฝังตัว", "embedded", "arduino", "เซนเซอร์", "sensor", "ไมโครคอนโทรลเลอร์", "microcontroller", "tinkercad", "wokwi"],
      th: "ระบบสมองกลฝังตัว (บทที่ 2.4) คือระบบควบคุมอัตโนมัติที่ใช้บอร์ด Arduino รับข้อมูลจากเซนเซอร์ (Input) ประมวลผลตามเงื่อนไขที่นักเรียนเขียน (Process) แล้วสั่งอุปกรณ์แสดงผล เช่น LED หรือ Buzzer (Output) มี 4 กิจกรรม: ระบบส่องสว่างอัตโนมัติ ระบบแจ้งเตือนอุณหภูมิห้องเรียน ระบบแจ้งเตือนการเข้าใกล้พื้นที่อันตราย และระบบช่วยจอดรถในพื้นที่จำกัด แต่ละกิจกรรมทำตามขั้นของกระบวนการออกแบบเชิงวิศวกรรม จำลองวงจรใน Tinkercad ก่อน แล้วจึงต่อวงจรจริง",
      en: "Embedded systems (Lesson 2.4) are automatic control systems: an Arduino board reads sensors (Input), processes the conditions students write (Process), and drives outputs such as an LED or buzzer (Output). There are 4 activities: automatic lighting, classroom temperature alert, danger-zone proximity alert, and parking assist. Each follows the engineering design process, simulating the circuit in Tinkercad before building it for real.",
      link: { href: "unit2-4-embedded-systems.html", th: "อ่านบทที่ 2.4: ระบบสมองกลฝังตัว →", en: "Read Lesson 2.4: Embedded Systems →" }
    },
    {
      keywords: ["โครงงาน", "5 ขั้นตอน", "6 ขั้น", "ออกแบบเชิงวิศวกรรม", "engineering design", "stem", "พัฒนาโครงงาน", "วงจร", "project", "lifecycle", "ความเป็นไปได้", "ขอบเขต", "วัตถุประสงค์"],
      th: "หน่วยที่ 3 พัฒนาโครงงานตามกระบวนการออกแบบเชิงวิศวกรรม: 1. ระบุปัญหา 2. รวบรวมข้อมูลและแนวคิดที่เกี่ยวข้องกับปัญหา 3. ออกแบบวิธีการแก้ปัญหา 4. วางแผนและดำเนินการแก้ปัญหา 5. ทดสอบ ประเมินผล และปรับปรุงแก้ไข 6. นำเสนอวิธีการแก้ปัญหา ผลการแก้ปัญหาหรือชิ้นงาน",
      en: "Unit 3 follows the engineering design process: (1) Identify the problem, (2) Gather information & ideas, (3) Design the solution, (4) Plan & build, (5) Test, evaluate & improve, (6) Present the solution and results.",
      link: { href: "unit3-step1-identify-problem.html", th: "เริ่มขั้นที่ 1 ระบุปัญหา →", en: "Start Step 1: Identify the Problem →" }
    },
    {
      keywords: ["บูรณาการ", "วิชาอื่น", "ตัวอย่างโครงงาน", "รดน้ำ", "ไมโครคอนโทรลเลอร์", "ออมเงิน", "ขยะ", "integration", "cross-subject", "iot"],
      th: "ตัวอย่างโครงงานบูรณาการบนเว็บไซต์นี้: (1) วิทยาศาสตร์/เกษตร: ระบบรดน้ำแปลงผักอัตโนมัติด้วยไมโครคอนโทรลเลอร์ (2) คณิตศาสตร์/เศรษฐศาสตร์: เว็บแอปวางแผนออมเงินและดอกเบี้ยทบต้น (3) สุขศึกษา/สังคม: ระบบคัดแยกขยะและเก็บสถิติลดขยะพลาสติก",
      en: "Sample cross-subject projects on this site: (1) Science/Agriculture: Automated microcontroller plant watering system, (2) Math/Economics: Savings & compound interest web app, (3) Health/Social Studies: School waste sorting & plastic tracker.",
      link: { href: "unit3-step2-2.html", th: "อ่านขั้นที่ 2.2 บูรณาการความรู้ข้ามวิชา →", en: "Read Step 2.2: Integration →" }
    },
    {
      keywords: ["รายงาน", "5 บท", "บทที่", "report", "chapter"],
      th: "โครงสร้างรายงานโครงงาน 5 บท: บทที่ 1 บทนำ (ที่มา วัตถุประสงค์ ขอบเขต) • บทที่ 2 เอกสารและงานวิจัยที่เกี่ยวข้อง • บทที่ 3 วิธีดำเนินงาน (อุปกรณ์ อัลกอริทึม/ผังงาน การทดสอบ) • บทที่ 4 ผลการดำเนินงาน • บทที่ 5 สรุปผล อภิปรายผล และข้อเสนอแนะ",
      en: "Standard 5-Chapter Report: Ch.1 Introduction (rationale, objectives, scope) • Ch.2 Related Theory & Literature • Ch.3 Methodology (tools, flowcharts, testing) • Ch.4 Results • Ch.5 Conclusion & Recommendations.",
      link: { href: "unit3-step6-1.html", th: "อ่านขั้นที่ 6.1 รายงาน 5 บท →", en: "Read Step 6.1: 5-Chapter Report →" }
    },
    {
      keywords: ["quiz", "แบบทดสอบ", "checklist", "คะแนน", "อ่านออกเสียง", "dark mode", "โหมดมืด", "เปลี่ยนภาษา"],
      th: "เว็บไซต์นี้มีฟีเจอร์เสริมครบทุกหน้า: (1) Checklist ติดตามการเรียนรู้และ Quiz 5 ข้อท้ายหน่วย (บันทึกอัตโนมัติในเบราว์เซอร์) (2) ปุ่มสลับภาษา TH/EN (3) โหมดมืด Dark Mode และ (4) ปุ่มเปิด/ปิดระบบอ่านออกเสียงที่แถบเมนูด้านบนสำหรับผู้บกพร่องทางการเห็นครับ",
      en: "This website includes: (1) Per-unit Checklists & 5-question Quizzes saved automatically in your browser, (2) TH/EN language switcher, (3) Dark Mode toggle, and (4) Read-Aloud accessibility toggle in the top navigation bar.",
      link: { href: "index.html", th: "กลับหน้าหลัก →", en: "Go to Home →" }
    }
  ];

  function findOfflineAnswer(query) {
    const q = (query || "").toLowerCase().trim();
    if (!q) return null;

    let bestEntry = null;
    let bestScore = 0;

    KNOWLEDGE_BASE.forEach((entry) => {
      let score = 0;
      entry.keywords.forEach((kw) => {
        const k = kw.toLowerCase();
        if (q.includes(k)) {
          score += k.length >= 6 ? 3 : 2;
        }
      });
      if (score > bestScore) {
        bestScore = score;
        bestEntry = entry;
      }
    });

    return bestScore >= 2 ? bestEntry : null;
  }

  let chatRoot = null;
  let chatOpen = false;
  let chatHistory = []; // { role: 'bot'|'user', text, link? }

  function renderChatMessages() {
    if (!chatRoot) return;
    const msgWrap = chatRoot.querySelector(".chatbot-messages");
    if (!msgWrap) return;
    msgWrap.innerHTML = "";

    const lang = getLang();
    chatHistory.forEach((m) => {
      const bubble = document.createElement("div");
      bubble.className = "chat-msg " + m.role;
      bubble.textContent = m.text;

      if (m.link && m.link.href) {
        const br = document.createElement("br");
        const a = document.createElement("a");
        a.className = "chat-msg-link";
        a.href = m.link.href;
        a.textContent = m.link[lang] || m.link.th;
        bubble.appendChild(br);
        bubble.appendChild(a);
      }

      msgWrap.appendChild(bubble);
    });

    msgWrap.scrollTop = msgWrap.scrollHeight;
  }

  function handleUserQuestion(text) {
    const clean = (text || "").trim();
    if (!clean) return;
    const lang = getLang();

    chatHistory.push({ role: "user", text: clean });

    const match = findOfflineAnswer(clean);
    let replyText;
    let replyLink = null;
    if (match) {
      replyText = match[lang] || match.th;
      replyLink = match.link || null;
    } else {
      replyText = CHAT_UI[lang].fallback;
    }

    chatHistory.push({ role: "bot", text: replyText, link: replyLink });
    renderChatMessages();

    if (window.CT_TTS && window.CT_TTS.isEnabled()) {
      window.CT_TTS.speak(replyText);
    }
  }

  function renderChatbotUI() {
    const lang = getLang();
    const ui = CHAT_UI[lang];

    if (!chatRoot) {
      chatRoot = document.createElement("div");
      chatRoot.className = "chatbot-root";
      chatRoot.id = "ct-chatbot";
      document.body.appendChild(chatRoot);
    }

    if (chatHistory.length === 0) {
      chatHistory.push({ role: "bot", text: ui.greeting });
    } else if (chatHistory.length === 1 && chatHistory[0].role === "bot") {
      // Update initial greeting language if user hasn't chatted yet
      chatHistory[0].text = ui.greeting;
    }

    const botMascotSvg = `
      <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <line x1="18" y1="4" x2="18" y2="9" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="18" cy="3.5" r="2.2" fill="#38bdf8"/>
        <rect x="6" y="9" width="24" height="19" rx="6" fill="rgba(255,255,255,0.16)" stroke="#ffffff" stroke-width="2"/>
        <rect x="10" y="13.5" width="16" height="8" rx="3.5" fill="#0f172a"/>
        <circle cx="14.5" cy="17.5" r="1.8" fill="#38bdf8"/>
        <circle cx="21.5" cy="17.5" r="1.8" fill="#38bdf8"/>
        <path d="M14.5 24.5C15.6 25.6 20.4 25.6 21.5 24.5" stroke="#7dd3fc" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="3" y="15" width="3" height="6" rx="1.5" fill="#7dd3fc"/>
        <rect x="30" y="15" width="3" height="6" rx="1.5" fill="#7dd3fc"/>
      </svg>`;

    chatRoot.innerHTML = `
      <div class="chatbot-panel ${chatOpen ? "open" : ""}" role="dialog" aria-label="${ui.title}">
        <div class="chatbot-header">
          <div class="chatbot-header-brand">
            <span class="chatbot-header-avatar">${botMascotSvg}</span>
            <div>
              <div class="chatbot-header-title">${ui.title}</div>
              <div class="chatbot-header-sub">${ui.sub}</div>
            </div>
          </div>
          <button type="button" class="chatbot-close" aria-label="${ui.closeAria}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <div class="chatbot-messages" aria-live="polite"></div>
        <div class="chatbot-chips">
          ${ui.chips.map((c) => `<button type="button" class="chat-chip">${c}</button>`).join("")}
        </div>
        <form class="chatbot-form" autocomplete="off">
          <input type="text" class="chatbot-input" placeholder="${ui.placeholder}" aria-label="${ui.placeholder}">
          <button type="submit" class="chatbot-send">${ui.send}</button>
        </form>
      </div>
      <button type="button" class="chatbot-fab" aria-label="${ui.openAria}" title="${ui.title}" aria-expanded="${chatOpen ? "true" : "false"}">
        ${botMascotSvg}
      </button>
    `;

    renderChatMessages();

    const fab = chatRoot.querySelector(".chatbot-fab");
    const closeBtn = chatRoot.querySelector(".chatbot-close");
    const form = chatRoot.querySelector(".chatbot-form");
    const input = chatRoot.querySelector(".chatbot-input");

    fab.addEventListener("click", () => {
      chatOpen = !chatOpen;
      renderChatbotUI();
      if (chatOpen) {
        const inp = chatRoot.querySelector(".chatbot-input");
        if (inp) inp.focus();
      }
    });

    closeBtn.addEventListener("click", () => {
      chatOpen = false;
      renderChatbotUI();
    });

    chatRoot.querySelectorAll(".chat-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        handleUserQuestion(chip.textContent);
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!input.value.trim()) return;
      const q = input.value;
      input.value = "";
      handleUserQuestion(q);
    });
  }

  /* ========================================================================
     Boot & Language Sync
     ======================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    initTTS();
    if (!NO_CHAT) renderChatbotUI();
  });

  window.addEventListener("ct:langchange", () => {
    renderTTSToolbar();
    document.querySelectorAll(".tts-item-btn").forEach((b) => b.remove());
    syncAll();
    if (!NO_CHAT) renderChatbotUI();
  });
})();
