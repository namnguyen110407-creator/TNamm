(function () {
  const STORAGE_KEY = "viettutor_ai_state_v1";
  const Data = window.VietTutorData;

  const CATEGORY_LABELS = {
    tone_diacritics: "Tone / Diacritics",
    grammar: "Grammar",
    word_order: "Word Order",
    classifier: "Classifier",
    vocabulary: "Vocabulary",
    politeness: "Politeness"
  };

  const DEFAULT_STATE = {
    level: "A1",
    personaId: "linh",
    scenarioId: "small_talk",
    telexEnabled: false,
    settings: {
      provider: "offline",
      apiKey: "",
      model: "gemini-2.5-flash",
      baseUrl: "https://api.openai.com/v1",
      speechRate: 0.95,
      voiceURI: "",
      autoSpeak: true,
      autoSpeakMigratedV2: true,
      showTranslations: true,
      darkMode: false
    },
    chats: {},
    mistakes: [],
    stats: {
      messages: 0,
      perfectMessages: 0
    }
  };

  let state = loadState();
  let currentFilter = "all";
  let drillState = null;
  let recognition = null;
  let isRecording = false;
  let isBusy = false;

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      const mergedSettings = { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) };
      if (!parsed.settings || !parsed.settings.autoSpeakMigratedV2) {
        mergedSettings.autoSpeak = true;
        mergedSettings.autoSpeakMigratedV2 = true;
      }
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        settings: mergedSettings,
        stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) }
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getScenario(id) {
    return Data.SCENARIOS.find(s => s.id === id) || Data.SCENARIOS[0];
  }

  function ensureScenarioChat(scenarioId) {
    if (!state.chats[scenarioId] || state.chats[scenarioId].length === 0) {
      const sc = getScenario(scenarioId);
      state.chats[scenarioId] = [
        {
          id: "open_" + Date.now(),
          role: "tutor",
          replyVi: sc.opening.vi,
          replyEn: sc.opening.en,
          note: sc.opening.note,
          suggestions: sc.suggestions
        }
      ];
    }
    return state.chats[scenarioId];
  }

  // Speech Synthesis (Vietnamese TTS)
  let activeUtterances = [];
  let activeAudio = null;
  let voiceBannerDismissed = false;

  function isVietnameseVoice(v) {
    if (!v) return false;
    const lang = (v.lang || "").toLowerCase();
    const name = (v.name || "").toLowerCase();
    return /^vi([-_]|$)/.test(lang) || /vietnam|tiếng việt|hoaimy|namminh|microsoft an\b/.test(name);
  }

  function rankVietnameseVoice(v, personaId) {
    const name = (v.name || "").toLowerCase();
    const lang = (v.lang || "").toLowerCase();
    let score = 0;
    if (/natural|online/.test(name)) score += 100;
    if (/google/.test(name)) score += 80;
    if (personaId === "linh" && /hoaimy|female|nữ|linh/.test(name)) score += 50;
    if (personaId === "minh" && /namminh|male|nam\b/.test(name)) score += 50;
    if (lang === "vi-vn" || lang === "vi_vn") score += 20;
    return score;
  }

  function getVietnameseVoices() {
    if (!("speechSynthesis" in window)) return [];
    const all = window.speechSynthesis.getVoices() || [];
    return all
      .filter(isVietnameseVoice)
      .sort((a, b) => rankVietnameseVoice(b, state.personaId) - rankVietnameseVoice(a, state.personaId));
  }

  function updateVoiceBanner() {
    const banner = $("voiceAlertBanner");
    const statusText = $("voiceStatusText");
    const viVoices = getVietnameseVoices();
    const hasOpenAiTts = state.settings.provider === "openai" && Boolean(state.settings.apiKey);

    if (viVoices.length > 0) {
      if (banner) banner.classList.add("hidden");
      const chosen = viVoices.find(v => v.voiceURI === state.settings.voiceURI) || viVoices[0];
      if (statusText) {
        statusText.style.color = "var(--success)";
        statusText.textContent = `✅ Active Vietnamese voice: ${chosen.name} (${chosen.lang})`;
      }
    } else {
      if (banner && !voiceBannerDismissed && !hasOpenAiTts) {
        banner.classList.remove("hidden");
      } else if (banner && hasOpenAiTts) {
        banner.classList.add("hidden");
      }
      if (statusText) {
        statusText.style.color = hasOpenAiTts ? "var(--success)" : "var(--accent)";
        statusText.textContent = hasOpenAiTts
          ? "✅ No local browser voice, using OpenAI Natural TTS (tts-1)."
          : "⚠️ No Vietnamese (vi-VN) voice detected in this browser. Open via Launch-VietTutor.bat (Microsoft Edge) for natural HoaiMy/NamMinh voices.";
      }
    }
  }

  function isMaleVoice(v) {
    return /namminh|\bmale\b|\bnam\b/i.test((v && v.name) || "");
  }

  function isFemaleVoice(v) {
    return /hoaimy|female|nữ|linh/i.test((v && v.name) || "");
  }

  function syncPersonaOptions() {
    const sel = $("personaSelect");
    const note = $("personaVoiceNote");
    if (!sel) return;

    const viVoices = getVietnameseVoices();
    const hasOpenAiTts = state.settings.provider === "openai" && Boolean(state.settings.apiKey);
    const hasMale = hasOpenAiTts || viVoices.some(isMaleVoice);
    const hasFemale = hasOpenAiTts || viVoices.some(isFemaleVoice) || (viVoices.length > 0 && !viVoices.every(isMaleVoice));
    const hasBothGenders = (hasMale && hasFemale) || viVoices.length >= 2;

    sel.innerHTML = "";
    if (hasBothGenders) {
      sel.innerHTML = `
        <option value="linh">Cô Linh (Female Voice)</option>
        <option value="minh">Thầy Minh (Male Voice)</option>
      `;
      if (note) note.textContent = "2 Vietnamese voices ready — switching tutor changes voice.";
    } else if (hasMale && !hasFemale) {
      state.personaId = "minh";
      sel.innerHTML = `<option value="minh">Thầy Minh (Vietnamese Voice)</option>`;
      if (note) note.textContent = "1 male Vietnamese voice available in this browser.";
    } else {
      state.personaId = "linh";
      sel.innerHTML = `<option value="linh">Cô Linh (Vietnamese Voice)</option>`;
      if (note) note.textContent = viVoices.length === 1
        ? "Only 1 Vietnamese voice found in browser, so 1 tutor voice is shown."
        : "";
    }
    sel.value = state.personaId;
  }

  function populateVoices() {
    syncPersonaOptions();
    const select = $("voiceSelect");
    if (!select) return;
    const voices = getVietnameseVoices();
    select.innerHTML = "";
    if (voices.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "No Vietnamese (vi-VN) voice detected in this browser";
      select.appendChild(opt);
      updateVoiceBanner();
      return;
    }

    const autoOpt = document.createElement("option");
    autoOpt.value = "";
    autoOpt.textContent = `Auto-match tutor (${voices[0].name})`;
    select.appendChild(autoOpt);

    for (const v of voices) {
      const opt = document.createElement("option");
      opt.value = v.voiceURI;
      opt.textContent = `${v.name} (${v.lang})`;
      if (v.voiceURI === state.settings.voiceURI) opt.selected = true;
      select.appendChild(opt);
    }
    updateVoiceBanner();
  }

  function prepareVietnameseForSpeech(text) {
    return String(text || "")
      .normalize("NFC")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
      .replace(/[*_`#>~]/g, " ")
      .replace(/(\d[\d.,]*)\s*(?:VNĐ|VND|đ)\b/gi, "$1 đồng")
      .replace(/\bTP\.?\s*HCM\b/gi, "Thành phố Hồ Chí Minh")
      .replace(/(\d+)\s*km\b/gi, "$1 ki lô mét")
      .replace(/(\d+)\s*m\b/gi, "$1 mét")
      .replace(/\s*\/\s*/g, ", ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitIntoSpeechChunks(text, maxLen) {
    const limit = maxLen || 150;
    const sentences = text.split(/(?<=[.!?;:\n])\s+/).filter(Boolean);
    const chunks = [];
    for (const s of sentences) {
      if (s.length <= limit) {
        chunks.push(s);
      } else {
        const parts = s.split(/,\s*/);
        let cur = "";
        for (const p of parts) {
          if ((cur + ", " + p).length > limit && cur) {
            chunks.push(cur);
            cur = p;
          } else {
            cur = cur ? `${cur}, ${p}` : p;
          }
        }
        if (cur) chunks.push(cur);
      }
    }
    return chunks.length > 0 ? chunks : [text];
  }

  async function speakWithOpenAITts(cleanText, rate) {
    const baseUrl = (state.settings.baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
    const res = await fetch(`${baseUrl}/audio/speech`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${state.settings.apiKey}`
      },
      body: JSON.stringify({
        model: "tts-1",
        voice: state.personaId === "minh" ? "onyx" : "nova",
        input: cleanText,
        speed: Math.min(1.5, Math.max(0.5, rate || 0.95))
      })
    });
    if (!res.ok) throw new Error(`OpenAI TTS ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    activeAudio = new Audio(url);
    activeAudio.onended = () => URL.revokeObjectURL(url);
    await activeAudio.play();
  }

  function stopAllSpeech() {
    let wasActive = false;
    if ("speechSynthesis" in window) {
      wasActive = window.speechSynthesis.speaking || window.speechSynthesis.pending;
      window.speechSynthesis.cancel();
    }
    activeUtterances = [];
    if (activeAudio) {
      activeAudio.pause();
      activeAudio = null;
    }
    return wasActive;
  }

  function queueBrowserSpeech(chunks, chosen, rate) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.resume();
    for (const chunk of chunks) {
      const utter = new SpeechSynthesisUtterance(chunk);
      utter.voice = chosen;
      utter.lang = chosen.lang || "vi-VN";
      utter.rate = rate;
      utter.pitch = 1.0;
      activeUtterances.push(utter);
      utter.onend = () => {
        activeUtterances = activeUtterances.filter(u => u !== utter);
      };
      utter.onerror = (ev) => {
        activeUtterances = activeUtterances.filter(u => u !== utter);
        if (ev && ev.error && ev.error !== "interrupted" && ev.error !== "canceled") {
          $("speechStatus").textContent = `Voice playback error (${ev.error}). Check internet connection for Online Natural voices.`;
        }
      };
      window.speechSynthesis.speak(utter);
    }
  }

  async function speakWithGoogleTtsFallback(clean, rate) {
    const tl = state.settings.learningLang === "en" ? "en" : "vi";
    const chunks = splitIntoSpeechChunks(clean, 180);
    $("speechStatus").textContent = "🔊 Speaking (Online AI Voice)...";
    for (const chunk of chunks) {
      const urls = [
        `https://translate.googleapis.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${tl}&client=gtx`,
        `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${tl}&client=tw-ob`,
        `https://code.responsivevoice.org/getvoice.php?t=${encodeURIComponent(chunk)}&tl=${tl}&sv=g1&vn=&pitch=0.5&rate=0.5&vol=1`
      ];
      let played = false;
      for (const url of urls) {
        try {
          await new Promise((resolve, reject) => {
            const audio = document.createElement("audio");
            audio.referrerPolicy = "no-referrer";
            audio.src = url;
            audio.playbackRate = Math.min(Math.max(rate || 0.95, 0.7), 1.4);
            currentAudio = audio;
            audio.onended = () => {
              if (currentAudio === audio) currentAudio = null;
              resolve();
            };
            audio.onerror = () => {
              if (currentAudio === audio) currentAudio = null;
              reject(new Error("Audio load failed"));
            };
            const playPromise = audio.play();
            if (playPromise && typeof playPromise.catch === "function") {
              playPromise.catch(reject);
            }
          });
          played = true;
          break;
        } catch (err) {
          // Try next TTS endpoint
        }
      }
      if (!played) {
        $("speechStatus").textContent = "Voice blocked by browser or offline. Click 🔊 Listen on a message.";
        return;
      }
    }
    $("speechStatus").textContent = "Ready";
  }

  async function speakVietnamese(text, speedOverride) {
    const clean = prepareVietnameseForSpeech(text);
    if (!clean) return;
    const wasSpeaking = stopAllSpeech();

    const rate = speedOverride || state.settings.speechRate || 0.95;
    const isEn = state.settings.learningLang === "en";
    let viVoices = isEn
      ? (("speechSynthesis" in window ? (window.speechSynthesis.getVoices() || []).filter(v => (v.lang || "").toLowerCase().startsWith("en")) : []))
      : getVietnameseVoices();

    if (viVoices.length === 0) {
      if (state.settings.provider === "openai" && state.settings.apiKey) {
        try {
          await speakWithOpenAITts(clean, rate);
          return;
        } catch (err) {
          $("speechStatus").textContent = `TTS error: ${err.message}`;
          return;
        }
      }
      await speakWithGoogleTtsFallback(clean, rate);
      return;
    }

    const chosen = viVoices.find(v => v.voiceURI === state.settings.voiceURI) || viVoices[0];
    const chunks = splitIntoSpeechChunks(clean, 150);

    if (wasSpeaking) {
      setTimeout(() => queueBrowserSpeech(chunks, chosen, rate), 45);
    } else {
      queueBrowserSpeech(chunks, chosen, rate);
    }
  }

  // Telex Helper (lightweight vowel + tone converter for English keyboards)
  const TELEX_TONE_MAP = {
    s: { a:"á",ă:"ắ",â:"ấ",e:"é",ê:"ế",i:"í",o:"ó",ô:"ố",ơ:"ớ",u:"ú",ư:"ứ",y:"ý" },
    f: { a:"à",ă:"ằ",â:"ầ",e:"è",ê:"ề",i:"ì",o:"ò",ô:"ồ",ơ:"ờ",u:"ù",ư:"ừ",y:"ỳ" },
    r: { a:"ả",ă:"ẳ",â:"ẩ",e:"ẻ",ê:"ể",i:"ỉ",o:"ỏ",ô:"ổ",ơ:"ở",u:"ủ",ư:"ử",y:"ỷ" },
    x: { a:"ã",ă:"ẵ",â:"ẫ",e:"ẽ",ê:"ễ",i:"ĩ",o:"õ",ô:"ỗ",ơ:"ỡ",u:"ũ",ư:"ữ",y:"ỹ" },
    j: { a:"ạ",ă:"ặ",â:"ậ",e:"ẹ",ê:"ệ",i:"ị",o:"ọ",ô:"ộ",ơ:"ợ",u:"ụ",ư:"ự",y:"ỵ" }
  };

  function convertWordTelex(word) {
    let w = word;
    w = w.replace(/dd/g, "đ").replace(/DD/g, "Đ").replace(/Dd/g, "Đ");
    w = w.replace(/aa/g, "â").replace(/aw/g, "ă").replace(/ee/g, "ê")
         .replace(/oo/g, "ô").replace(/ow/g, "ơ").replace(/uw/g, "ư");

    const toneMatch = w.match(/^(.*)([aăâeêioôơuưy])([^aăâeêioôơuưy]*?)([sfrxj])$/i);
    if (toneMatch) {
      const key = toneMatch[4].toLowerCase();
      const base = toneMatch[2].toLowerCase();
      const mapped = TELEX_TONE_MAP[key] && TELEX_TONE_MAP[key][base];
      if (mapped) {
        const finalVowel = toneMatch[2] === toneMatch[2].toUpperCase() ? mapped.toUpperCase() : mapped;
        w = toneMatch[1] + finalVowel + toneMatch[3];
      }
    }
    return w;
  }

  function applyTelexOnInput(textarea) {
    if (!state.telexEnabled) return;
    const pos = textarea.selectionStart;
    const before = textarea.value.slice(0, pos);
    const after = textarea.value.slice(pos);
    const m = before.match(/([A-Za-zÀ-ỹ]+)$/);
    if (!m) return;
    const word = m[1];
    const converted = convertWordTelex(word);
    if (converted !== word) {
      const nextBefore = before.slice(0, before.length - word.length) + converted;
      textarea.value = nextBefore + after;
      textarea.selectionStart = textarea.selectionEnd = nextBefore.length;
    }
  }

  // Rendering
  function renderEngineStatus() {
    const isLive = (state.settings.provider === "gemini" || state.settings.provider === "openai") && Boolean(state.settings.apiKey);
    const label = isLive
      ? `Live AI (${state.settings.provider === "gemini" ? "Gemini" : "OpenAI"})`
      : "Smart Offline Tutor";
    $("engineLabel").textContent = label;
    $("mobileModePill").textContent = isLive ? "Live AI" : "Offline AI";
    $("engineDot").classList.toggle("live", isLive);
  }

  function renderStats() {
    $("statMessages").textContent = state.stats.messages;
    const acc = state.stats.messages === 0
      ? 100
      : Math.round((state.stats.perfectMessages / state.stats.messages) * 100);
    $("statAccuracy").textContent = `${acc}%`;
    $("mistakeCountBadge").textContent = state.mistakes.length;
  }

  function renderScenarios() {
    const list = $("scenarioList");
    list.innerHTML = "";
    for (const sc of Data.SCENARIOS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `scenario-item ${sc.id === state.scenarioId ? "active" : ""}`;
      btn.innerHTML = `
        <span class="scenario-icon">${sc.icon}</span>
        <span>
          <span class="scenario-name">${escapeHtml(sc.title)}</span>
          <span class="scenario-vi">${escapeHtml(sc.viTitle)}</span>
        </span>
      `;
      btn.addEventListener("click", () => {
        state.scenarioId = sc.id;
        saveState();
        renderScenarios();
        renderChat();
        $("sidebar").classList.remove("open");
      });
      list.appendChild(btn);
    }
  }

  function renderChat() {
    const sc = getScenario(state.scenarioId);
    $("activeScenarioTitle").textContent = `${sc.icon} ${sc.title}`;
    $("activeScenarioDesc").textContent = sc.description;
    $("activeLevelChip").textContent = state.level;

    const messages = ensureScenarioChat(state.scenarioId);
    const container = $("chatMessages");
    container.innerHTML = "";

    const persona = Data.PERSONAS[state.personaId] || Data.PERSONAS.linh;

    for (const msg of messages) {
      const row = document.createElement("div");
      row.className = `msg-row ${msg.role}`;

      if (msg.role === "user") {
        const bubble = document.createElement("div");
        bubble.className = "msg-bubble";
        bubble.textContent = msg.text;
        row.appendChild(bubble);

        if (msg.feedback) {
          row.appendChild(buildFeedbackCard(msg.feedback));
        }
      } else {
        const bubble = document.createElement("div");
        bubble.className = "msg-bubble";

        const showEn = state.settings.showTranslations && msg.replyEn;
        bubble.innerHTML = `
          <div class="tutor-meta">
            <span>👩‍🏫 ${escapeHtml(persona.name)}</span>
            ${msg.mode === "live" ? '<span class="level-chip">Live AI</span>' : ""}
          </div>
          <p class="tutor-vi">${escapeHtml(msg.replyVi)}</p>
          ${showEn ? `<p class="tutor-en">${escapeHtml(msg.replyEn)}</p>` : ""}
          ${msg.note ? `<div class="tutor-note">💡 <strong>Coach Tip:</strong> ${escapeHtml(msg.note)}</div>` : ""}
          <div class="audio-controls">
            <button class="audio-btn speak-normal" type="button">🔊 Listen</button>
            <button class="audio-btn speak-slow" type="button">🐢 Slow (0.7x)</button>
          </div>
        `;
        bubble.querySelector(".speak-normal").addEventListener("click", () => speakVietnamese(msg.replyVi));
        bubble.querySelector(".speak-slow").addEventListener("click", () => speakVietnamese(msg.replyVi, 0.7));
        row.appendChild(bubble);
      }

      container.appendChild(row);
    }

    // Suggestions from the last tutor message
    const lastTutor = [...messages].reverse().find(m => m.role === "tutor");
    renderSuggestions(lastTutor ? lastTutor.suggestions : sc.suggestions);

    container.scrollTop = container.scrollHeight;
  }

  function buildFeedbackCard(fb) {
    const card = document.createElement("div");
    const hasMistakes = fb.mistakes && fb.mistakes.length > 0;
    card.className = `feedback-card ${hasMistakes ? "" : "perfect"}`;

    if (!hasMistakes) {
      card.innerHTML = `
        <div class="feedback-header">
          <span class="feedback-title">✅ Natural Vietnamese! No errors detected.</span>
        </div>
      `;
      return card;
    }

    const mistakeHtml = fb.mistakes.map(m => `
      <div class="mistake-item">
        <div class="mistake-top">
          <span class="cat-badge">${escapeHtml(CATEGORY_LABELS[m.category] || m.category)}</span>
          <span class="diff-wrong">${escapeHtml(m.original)}</span>
          <span>→</span>
          <span class="diff-right">${escapeHtml(m.corrected)}</span>
        </div>
        <p class="mistake-exp">${escapeHtml(m.explanation)}</p>
      </div>
    `).join("");

    card.innerHTML = `
      <div class="feedback-header">
        <span class="feedback-title">📝 AI Error Check (${fb.mistakes.length} ${fb.mistakes.length === 1 ? "fix" : "fixes"})</span>
      </div>
      <div class="corrected-box">
        <div>Better: <strong>${escapeHtml(fb.correctedSentence)}</strong></div>
        <button class="audio-btn listen-corrected" type="button">🔊 Hear Fix</button>
      </div>
      <div class="mistake-list">${mistakeHtml}</div>
    `;

    card.querySelector(".listen-corrected").addEventListener("click", () => {
      speakVietnamese(fb.correctedSentence);
    });

    return card;
  }

  function renderSuggestions(suggestions) {
    const bar = $("suggestionsBar");
    bar.innerHTML = "";
    if (!Array.isArray(suggestions) || suggestions.length === 0) return;

    for (const s of suggestions.slice(0, 3)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "suggestion-chip";
      btn.innerHTML = `<span>${escapeHtml(s.vi)}</span><span class="suggestion-en">(${escapeHtml(s.en)})</span>`;
      btn.addEventListener("click", () => {
        $("chatInput").value = s.vi;
        $("chatInput").focus();
      });
      bar.appendChild(btn);
    }
  }

  function renderSampleMistakeMenu() {
    const menu = $("sampleMistakeMenu");
    menu.innerHTML = "";
    for (const item of Data.SAMPLE_MISTAKES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sample-menu-item";
      btn.innerHTML = `
        <strong>"${escapeHtml(item.label)}"</strong>
        <span>${escapeHtml(item.hint)}</span>
      `;
      btn.addEventListener("click", () => {
        menu.classList.add("hidden");
        handleSendMessage(item.label);
      });
      menu.appendChild(btn);
    }
  }

  function renderVietnameseKeys() {
    const bar = $("vietCharBar");
    bar.innerHTML = "";
    for (const ch of Data.VIETNAMESE_KEYS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "char-key";
      btn.textContent = ch;
      btn.addEventListener("click", () => {
        const input = $("chatInput");
        const start = input.selectionStart;
        const end = input.selectionEnd;
        input.value = input.value.slice(0, start) + ch + input.value.slice(end);
        input.focus();
        input.selectionStart = input.selectionEnd = start + ch.length;
      });
      bar.appendChild(btn);
    }
  }

  function renderTonesLab() {
    const tonesGrid = $("tonesGrid");
    tonesGrid.innerHTML = "";
    for (const t of Data.TONES) {
      const card = document.createElement("div");
      card.className = "tone-card";
      card.innerHTML = `
        <div class="tone-head">
          <span class="tone-name">${escapeHtml(t.name)}</span>
          <span class="tone-sample">${escapeHtml(t.sample)}</span>
        </div>
        <div class="tone-pitch">${escapeHtml(t.pitch)} • "${escapeHtml(t.meaning)}"</div>
        <svg class="tone-svg" viewBox="0 0 180 46" aria-hidden="true">
          <line x1="8" y1="22" x2="172" y2="22" stroke="currentColor" stroke-opacity="0.15" stroke-dasharray="4 4" />
          <path d="${t.svgPath}" fill="none" stroke="var(--primary)" stroke-width="3.5" stroke-linecap="round" />
        </svg>
        <p class="mistake-exp">${escapeHtml(t.tip)}</p>
        <div class="audio-controls">
          <button class="audio-btn play-tone" type="button">🔊 Hear "${escapeHtml(t.sample)}"</button>
        </div>
      `;
      card.addEventListener("click", () => speakVietnamese(t.speak || t.sample, 0.8));
      tonesGrid.appendChild(card);
    }

    const alphaGrid = $("alphabetGrid");
    alphaGrid.innerHTML = "";
    for (const a of Data.ALPHABET) {
      const card = document.createElement("div");
      card.className = "alpha-card";
      card.innerHTML = `
        <div class="alpha-letter">${escapeHtml(a.letter)}</div>
        <div class="alpha-sound">${escapeHtml(a.sound)}</div>
        <div class="alpha-ex">🔊 ${escapeHtml(a.example)}</div>
      `;
      card.addEventListener("click", () => speakVietnamese(a.speak, 0.85));
      alphaGrid.appendChild(card);
    }
  }

  function renderNotebook() {
    const list = $("notebookList");
    const filtered = currentFilter === "all"
      ? state.mistakes
      : state.mistakes.filter(m => m.category === currentFilter);

    if (filtered.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <h3>No mistakes recorded${currentFilter === "all" ? " yet" : " in this category"}</h3>
          <p>Chat with the AI Tutor (or click <strong>✨ Try Sample Mistake</strong>) to see real-time error tracking here.</p>
        </div>
      `;
      return;
    }

    list.innerHTML = "";
    for (const item of filtered) {
      const card = document.createElement("div");
      card.className = "notebook-card";
      card.innerHTML = `
        <div class="notebook-card-top">
          <span class="cat-badge">${escapeHtml(CATEGORY_LABELS[item.category] || item.category)}</span>
          <button class="link-btn remove-note" type="button">Remove</button>
        </div>
        <div>
          <span class="diff-wrong">${escapeHtml(item.original)}</span>
          <span> → </span>
          <span class="diff-right">${escapeHtml(item.corrected)}</span>
        </div>
        <p class="mistake-exp">${escapeHtml(item.explanation)}</p>
        <div class="audio-controls">
          <button class="audio-btn speak-fix" type="button">🔊 Hear Correct</button>
        </div>
      `;
      card.querySelector(".speak-fix").addEventListener("click", () => speakVietnamese(item.corrected));
      card.querySelector(".remove-note").addEventListener("click", () => {
        state.mistakes = state.mistakes.filter(m => m.id !== item.id);
        saveState();
        renderStats();
        renderNotebook();
      });
      list.appendChild(card);
    }
  }

  function renderDrill() {
    const panel = $("drillPanel");
    if (!drillState || state.mistakes.length === 0) {
      panel.classList.add("hidden");
      return;
    }

    const item = state.mistakes[drillState.index % state.mistakes.length];
    panel.classList.remove("hidden");
    panel.innerHTML = `
      <div class="feedback-header">
        <strong>🎯 Mistake Fix Drill (${(drillState.index % state.mistakes.length) + 1} / ${state.mistakes.length})</strong>
        <button class="link-btn" id="closeDrillBtn" type="button">Close</button>
      </div>
      <p>Fix this phrase: <span class="diff-wrong">${escapeHtml(item.original)}</span></p>
      <p class="mistake-exp">Hint: ${escapeHtml(item.explanation)}</p>
      <div class="drill-input-row">
        <input type="text" id="drillAnswerInput" placeholder="Type the corrected Vietnamese..." />
        <button class="btn btn-primary" id="checkDrillBtn" type="button">Check</button>
        <button class="btn btn-secondary" id="nextDrillBtn" type="button">Next →</button>
      </div>
      <p class="settings-feedback" id="drillResult"></p>
    `;

    $("closeDrillBtn").addEventListener("click", () => {
      drillState = null;
      renderDrill();
    });

    $("checkDrillBtn").addEventListener("click", () => {
      const val = ($("drillAnswerInput").value || "").trim().toLowerCase();
      const target = item.corrected.trim().toLowerCase();
      const resEl = $("drillResult");
      if (val === target) {
        resEl.style.color = "var(--success)";
        resEl.textContent = `✅ Exact match! "${item.corrected}"`;
        speakVietnamese(item.corrected);
      } else {
        resEl.style.color = "var(--danger)";
        resEl.textContent = `Not quite — expected "${item.corrected}".`;
      }
    });

    $("nextDrillBtn").addEventListener("click", () => {
      drillState.index += 1;
      renderDrill();
    });
  }

  // Send message flow
  async function handleSendMessage(overrideText) {
    if (isBusy) return;
    const input = $("chatInput");
    const text = (overrideText !== undefined ? overrideText : input.value).trim();
    if (!text) return;

    isBusy = true;
    $("sendBtn").disabled = true;
    if (overrideText === undefined) input.value = "";

    const history = ensureScenarioChat(state.scenarioId);
    const userMsg = {
      id: "u_" + Date.now(),
      role: "user",
      text,
      feedback: null
    };
    history.push(userMsg);
    renderChat();

    // Show temporary typing indicator
    const container = $("chatMessages");
    const typingRow = document.createElement("div");
    typingRow.className = "msg-row tutor";
    typingRow.innerHTML = `<div class="msg-bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
    container.appendChild(typingRow);
    container.scrollTop = container.scrollHeight;

    try {
      const context = {
        level: state.level,
        personaId: state.personaId,
        learningLang: state.settings.learningLang || "vi",
        scenarioId: state.scenarioId
      };

      const result = await window.VietTutorEngine.generateTutorTurn(
        text,
        history.slice(0, -1),
        context,
        state.settings
      );

      userMsg.feedback = {
        correctedSentence: result.correctedSentence,
        mistakes: result.mistakes
      };

      // Update stats & notebook
      state.stats.messages += 1;
      if (result.mistakes.length === 0) {
        state.stats.perfectMessages += 1;
      } else {
        for (const mk of result.mistakes) {
          const exists = state.mistakes.some(
            old => old.original.toLowerCase() === mk.original.toLowerCase() &&
                   old.corrected.toLowerCase() === mk.corrected.toLowerCase()
          );
          if (!exists) {
            state.mistakes.unshift({
              id: "mk_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
              category: mk.category || "grammar",
              original: mk.original,
              corrected: mk.corrected,
              explanation: mk.explanation
            });
          }
        }
      }

      history.push({
        id: "t_" + Date.now(),
        role: "tutor",
        mode: result.mode,
        replyVi: result.replyVi,
        replyEn: result.replyEn,
        note: result.note,
        suggestions: result.suggestions
      });

      saveState();
      renderStats();
      renderChat();

      if (state.settings.autoSpeak) {
        speakVietnamese(result.replyVi);
      }
    } catch (err) {
      // Fallback gracefully with local analyzer if live API call fails
      const fallbackAnalysis = window.VietTutorAnalyzer.analyzeVietnameseInput(text, {
        scenarioId: state.scenarioId
      });
      userMsg.feedback = {
        correctedSentence: fallbackAnalysis.corrected,
        mistakes: fallbackAnalysis.mistakes
      };
      history.push({
        id: "t_" + Date.now(),
        role: "tutor",
        mode: "offline",
        replyVi: "Xin lỗi, kết nối đến dịch vụ trí tuệ nhân tạo đang gặp sự cố. Mình đã kiểm tra lỗi giúp bạn ở chế độ ngoại tuyến!",
        replyEn: "Sorry, the Live AI API connection failed. I checked your mistakes using Offline Tutor mode instead!",
        note: `Error details: ${err.message}`,
        suggestions: getScenario(state.scenarioId).suggestions
      });
      saveState();
      renderChat();
    } finally {
      isBusy = false;
      $("sendBtn").disabled = false;
    }
  }

  // Speech Recognition (STT)
  function initSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const micBtn = $("micBtn");
    if (!SpeechRec) {
      micBtn.title = "Speech recognition requires Chrome or Edge over http://localhost";
      return;
    }

    recognition = new SpeechRec();
    recognition.lang = "vi-VN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        $("chatInput").value = transcript;
        $("speechStatus").textContent = `Heard: "${transcript}"`;
      }
    };

    recognition.onerror = (event) => {
      $("speechStatus").textContent = `Mic error: ${event.error} (works best via Launch-VietTutor.bat)`;
      isRecording = false;
      micBtn.classList.remove("recording");
    };

    recognition.onend = () => {
      isRecording = false;
      micBtn.classList.remove("recording");
    };
  }

  // Settings sync
  function syncSettingsUI() {
    const s = state.settings;
    $("providerSelect").value = s.provider;
    $("apiKeyInput").value = s.apiKey;
    $("modelInput").value = s.model;
    $("baseUrlInput").value = s.baseUrl;
    $("speechRateRange").value = s.speechRate;
    $("speechRateVal").textContent = `${s.speechRate}x`;
    $("autoSpeakCheck").checked = s.autoSpeak;
    if ($("autoSpeakToggleBtn")) {
      $("autoSpeakToggleBtn").classList.toggle("active", s.autoSpeak);
      $("autoSpeakStateText").textContent = s.autoSpeak ? "ON" : "OFF";
    }
    $("showTranslationsCheck").checked = s.showTranslations;
    $("darkModeCheck").checked = s.darkMode;
    document.body.classList.toggle("dark", s.darkMode);

    const showApi = s.provider !== "offline";
    $("apiFields").classList.toggle("hidden", !showApi);
    $("baseUrlGroup").classList.toggle("hidden", s.provider !== "openai");
  }

  // Picture Guess (Nhìn hình đoán chữ)
  let picState = {
    topicId: "alphabet",
    mode: "quiz_choice",
    index: 0,
    order: [],
    options: [],
    score: 0,
    total: 0,
    streak: 0,
    answered: false,
    selectedIdx: -1,
    lastCorrect: false,
    lastFeedback: ""
  };

  function getPictureTopic(id) {
    const topics = Data.PICTURE_TOPICS || [];
    return topics.find(t => t.id === id) || topics[0];
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function stripDiacriticsBasic(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .trim();
  }

  function preparePictureRound(resetOrder) {
    const topic = getPictureTopic(picState.topicId);
    if (!topic) return;
    if (resetOrder || picState.order.length !== topic.items.length) {
      picState.order = shuffleArray(topic.items.map((_, i) => i));
      picState.index = 0;
    }
    const targetIdx = picState.order[picState.index % picState.order.length];
    const target = topic.items[targetIdx];
    const others = shuffleArray(topic.items.filter((_, i) => i !== targetIdx)).slice(0, 3);
    picState.options = shuffleArray([target, ...others]);
    picState.answered = false;
    picState.selectedIdx = -1;
    picState.lastFeedback = "";
  }

  function renderPictureSection() {
    const topics = Data.PICTURE_TOPICS || [];
    if (topics.length === 0) return;

    const topic = getPictureTopic(picState.topicId);
    $("picTopicDesc").textContent = topic.description;
    $("picScorePill").textContent = `Score: ${picState.score} / ${picState.total} • Streak: ${picState.streak}`;

    const row = $("picTopicRow");
    row.innerHTML = "";
    for (const t of topics) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-chip ${t.id === picState.topicId ? "active" : ""}`;
      btn.textContent = `${t.icon} ${t.title} (${t.viTitle})`;
      btn.addEventListener("click", () => {
        picState.topicId = t.id;
        preparePictureRound(true);
        renderPictureSection();
      });
      row.appendChild(btn);
    }

    document.querySelectorAll("[data-pic-mode]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.picMode === picState.mode);
    });

    const stage = $("picQuizStage");
    const grid = $("picExploreGrid");

    if (picState.mode === "explore") {
      stage.classList.add("hidden");
      grid.classList.remove("hidden");
      grid.innerHTML = "";
      for (const item of topic.items) {
        const card = document.createElement("div");
        card.className = "pic-card";
        card.innerHTML = `
          <span class="pic-letter-badge">${escapeHtml(item.letter)}</span>
          <div class="pic-card-emoji">${item.emoji}</div>
          <div class="pic-card-vi">${escapeHtml(item.vi)}</div>
          <div class="pic-card-en">${escapeHtml(item.en)}</div>
          <p class="mistake-exp">${escapeHtml(item.tip)}</p>
          <div class="audio-controls">
            <button class="audio-btn" type="button">🔊 Hear</button>
          </div>
        `;
        card.addEventListener("click", () => speakVietnamese(item.speak || item.vi, 0.85));
        grid.appendChild(card);
      }
      return;
    }

    grid.classList.add("hidden");
    stage.classList.remove("hidden");
    if (picState.options.length === 0) preparePictureRound(true);

    const targetIdx = picState.order[picState.index % picState.order.length];
    const target = topic.items[targetIdx];
    const isEn = state.settings.learningLang === "en";
    const isAlphabet = topic.id === "alphabet";
    const promptTitle = isEn
      ? "Từ tiếng Anh nào ứng với hình này?"
      : (isAlphabet
        ? "Which Vietnamese letter & word matches this picture?"
        : "What is this in Vietnamese?");

    stage.innerHTML = "";
    const card = document.createElement("div");
    card.className = "pic-quiz-card";

    card.innerHTML = `
      <div class="pic-illustration" aria-label="${escapeHtml(target.en)}">${target.emoji}</div>
      <h3>${promptTitle}</h3>
      <div class="pic-hint-row">
        <span class="level-chip">${isEn ? "Nghĩa: " + escapeHtml(target.vi) : "Meaning: " + escapeHtml(target.en)}</span>
        <button class="audio-btn pic-listen-hint" type="button">🔊 ${isEn ? "Nghe gợi ý" : "Audio Hint"}</button>
        <button class="audio-btn pic-slow-hint" type="button">🐢 ${isEn ? "Chậm" : "Slow"}</button>
      </div>
      <div id="picAnswerArea" style="width:100%"></div>
      <div class="pic-feedback ${picState.answered ? "" : "hidden"}" id="picFeedbackBox"></div>
      <div class="pic-hint-row">
        <button class="btn btn-primary ${picState.answered ? "" : "hidden"}" id="picNextBtn" type="button">${isEn ? "Hình tiếp theo →" : "Next Picture →"}</button>
      </div>
    `;

    const speakTarget = isEn ? target.en : (target.speak || target.vi);
    card.querySelector(".pic-listen-hint").addEventListener("click", () => speakVietnamese(speakTarget));
    card.querySelector(".pic-slow-hint").addEventListener("click", () => speakVietnamese(speakTarget, 0.7));

    const ansArea = card.querySelector("#picAnswerArea");
    const fbBox = card.querySelector("#picFeedbackBox");

    if (picState.mode === "quiz_choice") {
      const optGrid = document.createElement("div");
      optGrid.className = "pic-options-grid";
      picState.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pic-option-btn";
        btn.textContent = isEn ? opt.en : (isAlphabet ? `${opt.letter} — ${opt.vi}` : opt.vi);
        btn.disabled = picState.answered;

        if (picState.answered) {
          if (opt.vi === target.vi) btn.classList.add("correct");
          else if (idx === picState.selectedIdx) btn.classList.add("wrong");
        }

        btn.addEventListener("click", () => {
          if (picState.answered) return;
          picState.answered = true;
          picState.selectedIdx = idx;
          picState.total += 1;
          const isRight = opt.vi === target.vi;
          picState.lastCorrect = isRight;
          if (isRight) {
            picState.score += 1;
            picState.streak += 1;
            picState.lastFeedback = isEn
              ? `✅ Chính xác! <strong>${escapeHtml(target.en)}</strong> (${escapeHtml(target.vi)}).`
              : `✅ Exact! <strong>${escapeHtml(target.vi)}</strong> (${escapeHtml(target.en)}). ${escapeHtml(target.tip)}`;
          } else {
            picState.streak = 0;
            picState.lastFeedback = isEn
              ? `❌ Đáp án đúng là <strong>${escapeHtml(target.en)}</strong> (${escapeHtml(target.vi)}).`
              : `❌ That picture is <strong>${escapeHtml(target.vi)}</strong> (${escapeHtml(target.en)}). ${escapeHtml(target.tip)}`;
          }
          speakVietnamese(speakTarget);
          renderPictureSection();
        });
        optGrid.appendChild(btn);
      });
      ansArea.appendChild(optGrid);
    } else {
      const form = document.createElement("form");
      form.className = "pic-type-form";
      form.innerHTML = `
        <input type="text" id="picTypeInput" placeholder="${isAlphabet ? 'Type the letter or word (e.g. ' + escapeHtml(target.letter) + ' or ' + escapeHtml(target.vi) + ')' : 'Type the Vietnamese word...'}" ${picState.answered ? "disabled" : ""} />
        <button class="btn btn-primary" type="submit" ${picState.answered ? "disabled" : ""}>Check</button>
      `;

      const keyBar = document.createElement("div");
      keyBar.className = "viet-char-bar";
      keyBar.style.marginTop = "8px";
      for (const ch of Data.VIETNAMESE_KEYS) {
        const k = document.createElement("button");
        k.type = "button";
        k.className = "char-key";
        k.textContent = ch;
        k.addEventListener("click", () => {
          const inp = form.querySelector("#picTypeInput");
          if (!inp || inp.disabled) return;
          const s = inp.selectionStart;
          const e = inp.selectionEnd;
          inp.value = inp.value.slice(0, s) + ch + inp.value.slice(e);
          inp.focus();
          inp.selectionStart = inp.selectionEnd = s + ch.length;
        });
        keyBar.appendChild(k);
      }

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (picState.answered) return;
        const raw = (form.querySelector("#picTypeInput").value || "").trim();
        if (!raw) return;

        const norm = raw.toLowerCase();
        const exactWord = norm === target.vi.toLowerCase();
        const exactLetter = isAlphabet && norm === target.letter.toLowerCase();
        const asciiMatch = stripDiacriticsBasic(raw) === stripDiacriticsBasic(target.vi);

        picState.answered = true;
        picState.total += 1;
        if (exactWord || exactLetter) {
          picState.score += 1;
          picState.streak += 1;
          picState.lastCorrect = true;
          picState.lastFeedback = `✅ Great! <strong>${escapeHtml(target.vi)}</strong> (${escapeHtml(target.en)}). ${escapeHtml(target.tip)}`;
        } else if (asciiMatch) {
          picState.streak = 0;
          picState.lastCorrect = false;
          picState.lastFeedback = `🟡 Almost! Remember the Vietnamese diacritics: <strong>${escapeHtml(target.vi)}</strong> (not "${escapeHtml(raw)}"). ${escapeHtml(target.tip)}`;
        } else {
          picState.streak = 0;
          picState.lastCorrect = false;
          picState.lastFeedback = `❌ Correct answer: <strong>${escapeHtml(target.vi)}</strong> (${escapeHtml(target.en)}). ${escapeHtml(target.tip)}`;
        }
        speakVietnamese(target.speak || target.vi);
        renderPictureSection();
      });

      ansArea.appendChild(form);
      if (!picState.answered) ansArea.appendChild(keyBar);
    }

    if (picState.answered) {
      fbBox.innerHTML = picState.lastFeedback;
      card.querySelector("#picNextBtn").addEventListener("click", () => {
        picState.index = (picState.index + 1) % topic.items.length;
        preparePictureRound(false);
        renderPictureSection();
      });
    }

    stage.appendChild(card);
  }

  function switchView(viewName) {
    document.querySelectorAll(".nav-tab").forEach(tab => {
      tab.classList.toggle("active", tab.dataset.view === viewName);
    });
    document.querySelectorAll(".view").forEach(v => {
      v.classList.toggle("active", v.id === `view-${viewName}`);
    });
    if (viewName === "notebook") renderNotebook();
    if (viewName === "pictures") renderPictureSection();
    $("sidebar").classList.remove("open");
  }

  // Wire events
  function init() {
    $("levelSelect").value = state.level;
    $("personaSelect").value = state.personaId;
    $("telexStateText").textContent = state.telexEnabled ? "ON" : "OFF";
    $("telexToggleBtn").classList.toggle("active", state.telexEnabled);

    syncSettingsUI();
    renderEngineStatus();
    renderStats();
    renderScenarios();
    renderSampleMistakeMenu();
    renderVietnameseKeys();
    renderTonesLab();
    renderChat();
    populateVoices();
    initSpeechRecognition();

    if ("speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = populateVoices;
      setTimeout(populateVoices, 250);
      setTimeout(populateVoices, 800);
      setTimeout(populateVoices, 1800);
    }

    // Navigation
    document.querySelectorAll(".nav-tab").forEach(tab => {
      tab.addEventListener("click", () => switchView(tab.dataset.view));
    });
    $("openSettingsFromCard").addEventListener("click", () => switchView("settings"));
    $("toggleSidebarBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));

    // Learning Language, Level & Persona
    if ($("learningLangSelect")) {
      $("learningLangSelect").value = state.settings.learningLang || "vi";
      $("learningLangSelect").addEventListener("change", (e) => {
        state.settings.learningLang = e.target.value;
        saveState();
        if (typeof renderPictureView === "function") renderPictureView();
        renderChat();
      });
    }
    $("levelSelect").addEventListener("change", (e) => {
      state.level = e.target.value;
      saveState();
      renderChat();
    });
    $("personaSelect").addEventListener("change", (e) => {
      state.personaId = e.target.value;
      state.settings.voiceURI = "";
      saveState();
      populateVoices();
      renderChat();
    });

    document.querySelectorAll("[data-pic-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        picState.mode = btn.dataset.picMode;
        preparePictureRound(false);
        renderPictureSection();
      });
    });

    if ($("dismissVoiceBannerBtn")) {
      $("dismissVoiceBannerBtn").addEventListener("click", () => {
        voiceBannerDismissed = true;
        $("voiceAlertBanner").classList.add("hidden");
      });
    }

    if ($("testVoiceBtn")) {
      $("testVoiceBtn").addEventListener("click", () => {
        state.settings.voiceURI = $("voiceSelect").value;
        state.settings.speechRate = parseFloat($("speechRateRange").value) || 0.95;
        updateVoiceBanner();
        speakVietnamese("Xin chào! Tôi là gia sư tiếng Việt của bạn. Hôm nay bạn muốn ăn phở bò hay uống cà phê sữa đá?");
      });
    }

    // Chat actions
    $("chatForm").addEventListener("submit", (e) => {
      e.preventDefault();
      handleSendMessage();
    });
    $("chatInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
    });
    $("chatInput").addEventListener("input", (e) => applyTelexOnInput(e.target));

    $("resetChatBtn").addEventListener("click", () => {
      delete state.chats[state.scenarioId];
      saveState();
      renderChat();
    });

    $("tryMistakeBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      $("sampleMistakeMenu").classList.toggle("hidden");
    });
    document.addEventListener("click", () => $("sampleMistakeMenu").classList.add("hidden"));

    if ($("autoSpeakToggleBtn")) {
      $("autoSpeakToggleBtn").addEventListener("click", () => {
        state.settings.autoSpeak = !state.settings.autoSpeak;
        if (!state.settings.autoSpeak) stopAllSpeech();
        saveState();
        syncSettingsUI();
      });
    }

    $("telexToggleBtn").addEventListener("click", () => {
      state.telexEnabled = !state.telexEnabled;
      $("telexStateText").textContent = state.telexEnabled ? "ON" : "OFF";
      $("telexToggleBtn").classList.toggle("active", state.telexEnabled);
      saveState();
    });

    $("charBarToggleBtn").addEventListener("click", () => {
      $("vietCharBar").classList.toggle("hidden");
      $("charBarToggleBtn").classList.toggle("active");
    });

    $("micBtn").addEventListener("click", () => {
      if (!recognition) {
        $("speechStatus").textContent = "Use Edge/Chrome via Launch-VietTutor.bat for voice input.";
        return;
      }
      if (isRecording) {
        recognition.stop();
      } else {
        isRecording = true;
        $("micBtn").classList.add("recording");
        $("speechStatus").textContent = "Listening in Vietnamese...";
        recognition.start();
      }
    });

    // Notebook filters & drill
    document.querySelectorAll("#notebookFilters .filter-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#notebookFilters .filter-chip").forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        currentFilter = chip.dataset.cat;
        renderNotebook();
      });
    });

    $("startDrillBtn").addEventListener("click", () => {
      if (state.mistakes.length === 0) return;
      drillState = { index: 0 };
      renderDrill();
    });

    $("clearNotebookBtn").addEventListener("click", () => {
      state.mistakes = [];
      drillState = null;
      saveState();
      renderStats();
      renderDrill();
      renderNotebook();
    });

    // Settings
    $("providerSelect").addEventListener("change", (e) => {
      const p = e.target.value;
      $("apiFields").classList.toggle("hidden", p === "offline");
      $("baseUrlGroup").classList.toggle("hidden", p !== "openai");
      if (p === "gemini" && (!$("modelInput").value || $("modelInput").value.includes("gpt"))) {
        $("modelInput").value = "gemini-2.5-flash";
      } else if (p === "openai" && (!$("modelInput").value || $("modelInput").value.includes("gemini"))) {
        $("modelInput").value = "gpt-4o-mini";
      }
    });

    $("speechRateRange").addEventListener("input", (e) => {
      $("speechRateVal").textContent = `${e.target.value}x`;
    });

    $("saveSettingsBtn").addEventListener("click", () => {
      state.settings.provider = $("providerSelect").value;
      state.settings.apiKey = $("apiKeyInput").value.trim();
      state.settings.model = $("modelInput").value.trim() || "gemini-2.5-flash";
      state.settings.baseUrl = $("baseUrlInput").value.trim() || "https://api.openai.com/v1";
      state.settings.voiceURI = $("voiceSelect").value;
      state.settings.speechRate = parseFloat($("speechRateRange").value) || 0.95;
      state.settings.autoSpeak = $("autoSpeakCheck").checked;
      state.settings.showTranslations = $("showTranslationsCheck").checked;
      state.settings.darkMode = $("darkModeCheck").checked;
      saveState();
      syncSettingsUI();
      renderEngineStatus();
      renderChat();
      $("settingsFeedback").style.color = "var(--success)";
      $("settingsFeedback").textContent = "✅ Settings saved!";
    });

    $("testConnectionBtn").addEventListener("click", async () => {
      const fb = $("settingsFeedback");
      fb.style.color = "var(--text-muted)";
      fb.textContent = "Testing AI tutor...";
      try {
        const tempSettings = {
          ...state.settings,
          provider: $("providerSelect").value,
          apiKey: $("apiKeyInput").value.trim(),
          model: $("modelInput").value.trim(),
          baseUrl: $("baseUrlInput").value.trim()
        };
        const res = await window.VietTutorEngine.generateTutorTurn(
          "toi la khoe",
          [],
          { level: state.level, personaId: state.personaId, scenarioId: "small_talk" },
          tempSettings
        );
        fb.style.color = "var(--success)";
        fb.textContent = `✅ Connected (${res.mode})! Detected ${res.mistakes.length} mistake(s) on "toi la khoe" → "${res.correctedSentence}".`;
      } catch (err) {
        fb.style.color = "var(--danger)";
        fb.textContent = `❌ Connection failed: ${err.message}`;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
