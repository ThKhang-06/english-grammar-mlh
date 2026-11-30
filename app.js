/* ==========================================================================
   GIẢI THÍCH NGỮ PHÁP TIẾNG ANH - MAI LAN HƯƠNG (APPLICATION ENGINE)
   Tác giả biên soạn & thiết kế: ĐẶNG THÁI KHANG
   ========================================================================== */

const STORAGE_KEYS = {
  AUTH: 'mlh_grammar_auth_v1',
  THEME: 'mlh_grammar_theme_v1',
  HISTORY: 'mlh_grammar_history_v1',
  PROFILE: 'mlh_grammar_profile_v1'
};

const REQUIRED_AUTH = {
  USER: 'OanhNguyen271',
  PASS: '27012006'
};

const STATE = {
  theme: 'dark',
  viewMode: 'overview', // 'overview' | 'all' | 1..9
  activeVideos: {},     // chapterId -> 0 | 1
  answers: {},          // `${chapterId}_${qId}` -> 'A'|'B'|'C'|'D'
  gradedChapters: {},   // chapterId -> { correct, total }
  historyFilter: 'all',
  flashlightOn: false
};

// --- 1. LOGIN GATE & FLASHLIGHT CONE BEAM EFFECT ---
function initAuthGate() {
  const gate = document.getElementById('loginGate');
  try {
    const saved = sessionStorage.getItem(STORAGE_KEYS.AUTH) || localStorage.getItem(STORAGE_KEYS.AUTH);
    if (saved === REQUIRED_AUTH.USER) {
      gate.classList.add('unlocked');
      return;
    }
  } catch {
    // ignore storage errors
  }
  gate.classList.remove('unlocked');
}

function togglePasswordFlashlight() {
  const stage = document.getElementById('passwordStage');
  const input = document.getElementById('loginPassword');
  const statusText = document.getElementById('lampStatusText');
  const hintText = document.getElementById('flashlightHintText');

  STATE.flashlightOn = !STATE.flashlightOn;
  stage.classList.toggle('beam-on', STATE.flashlightOn);
  input.type = STATE.flashlightOn ? 'text' : 'password';

  if (statusText) {
    statusText.textContent = STATE.flashlightOn ? 'Tắt đèn' : 'Soi đèn';
  }
  if (hintText) {
    hintText.textContent = STATE.flashlightOn
      ? '✨ Đèn đang chiếu sáng mật khẩu!'
      : 'Bấm đèn pin 🔦 để chiếu sáng mật khẩu';
  }
  input.focus();
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const userInp = document.getElementById('loginUsername');
  const passInp = document.getElementById('loginPassword');
  const errBox = document.getElementById('loginErrorBox');
  const card = document.getElementById('loginCard');
  const mascot = document.getElementById('loginMascotImg');
  const remember = document.getElementById('loginRemember')?.checked;

  const u = (userInp.value || '').trim();
  const p = (passInp.value || '').trim();

  if (u === REQUIRED_AUTH.USER && p === REQUIRED_AUTH.PASS) {
    errBox.classList.remove('show');
    if (mascot) mascot.src = window.MLH_STICKERS.partyFace;
    try {
      sessionStorage.setItem(STORAGE_KEYS.AUTH, REQUIRED_AUTH.USER);
      if (remember) localStorage.setItem(STORAGE_KEYS.AUTH, REQUIRED_AUTH.USER);
      else localStorage.removeItem(STORAGE_KEYS.AUTH);
    } catch {
      // ignore
    }
    const nameField = document.getElementById('studentName');
    if (nameField && (!nameField.value || nameField.value === 'Oanh Nguyễn')) {
      nameField.value = 'OanhNguyen271';
    }
    document.getElementById('loginGate').classList.add('unlocked');
    launchConfetti(65);
    showToast('🎉 Đăng nhập thành công! Chào mừng OanhNguyen271 đến với Web Ngữ Pháp của Đặng Thái Khang!');
  } else {
    errBox.classList.add('show');
    if (mascot) mascot.src = window.MLH_STICKERS.mindBlown;
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
  }
}

function lockAndLogout() {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.AUTH);
    localStorage.removeItem(STORAGE_KEYS.AUTH);
  } catch {
    // ignore
  }
  const passInp = document.getElementById('loginPassword');
  if (passInp) passInp.value = '';
  if (STATE.flashlightOn) togglePasswordFlashlight();
  document.getElementById('loginErrorBox')?.classList.remove('show');
  const mascot = document.getElementById('loginMascotImg');
  if (mascot) mascot.src = window.MLH_STICKERS.fox;
  document.getElementById('loginGate').classList.remove('unlocked');
  showToast('🔒 Đã khóa phiên học tập. Nhập tài khoản & mật khẩu để vào lại!');
}

// --- 2. DUAL THEME ENGINE (LIGHT / DARK) ---
function initTheme() {
  let saved = 'dark';
  try {
    saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'dark';
  } catch {
    saved = 'dark';
  }
  applyTheme(saved);
}

function applyTheme(theme) {
  STATE.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', STATE.theme);
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, STATE.theme);
  } catch {
    // ignore
  }
  const isLight = STATE.theme === 'light';
  document.querySelectorAll('.btn-theme-toggle').forEach(btn => {
    const icon = btn.querySelector('.theme-icon');
    const label = btn.querySelector('.theme-label');
    if (icon) icon.textContent = isLight ? '🌙' : '☀️';
    if (label) label.textContent = isLight ? 'Chế độ Tối' : 'Chế độ Sáng';
  });
}

function toggleTheme() {
  const next = STATE.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  showToast(next === 'light' ? '☀️ Đã chuyển sang Giao diện Sáng năng động!' : '🌙 Đã chuyển sang Giao diện Tối dịu mắt!');
}

// --- 3. SPEECH SYNTHESIS (TTS) FOR VOCABULARY & EXAMPLES ---
let activeAudioBtn = null;

function speakText(text, lang = 'en-GB', btnEl = null) {
  if (!('speechSynthesis' in window)) {
    showToast('Trình duyệt không hỗ trợ phát âm thanh.');
    return;
  }
  window.speechSynthesis.cancel();
  if (activeAudioBtn) {
    activeAudioBtn.classList.remove('is-speaking');
    activeAudioBtn = null;
  }

  const clean = String(text).replace(/<[^>]*>/g, '').replace(/→/g, ', ').trim();
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = lang;
  utter.rate = 0.9;
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find(v => v.lang.includes(lang)) || voices.find(v => v.lang.startsWith('en'));
  if (match) utter.voice = match;

  if (btnEl) {
    activeAudioBtn = btnEl;
    btnEl.classList.add('is-speaking');
  }
  utter.onend = () => {
    if (btnEl) btnEl.classList.remove('is-speaking');
    if (activeAudioBtn === btnEl) activeAudioBtn = null;
  };
  utter.onerror = () => {
    if (btnEl) btnEl.classList.remove('is-speaking');
    if (activeAudioBtn === btnEl) activeAudioBtn = null;
  };
  window.speechSynthesis.speak(utter);
}

function speakMotivation(quote) {
  speakText(quote, 'en-US');
  showToast(`💬 "${quote}"`);
}

function escapeJsStr(str) {
  return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// --- 4. RENDER NAVIGATION, OVERVIEW DIRECTORY & ALL 9 CHAPTERS ---
function getChapters() {
  return window.ALL_MLH_CHAPTERS || [];
}

function renderChapterTabs() {
  const nav = document.getElementById('chapterTabs');
  const chapters = getChapters();

  const overviewTab = `
    <button type="button" class="nav-tab ${STATE.viewMode === 'overview' ? 'active' : ''}" onclick="switchView('overview')">
      <span>🏠 Tổng quan &amp; Giới thiệu</span>
    </button>
  `;

  const chTabs = chapters.map(ch => {
    const graded = STATE.gradedChapters[ch.id];
    const isDone = graded && graded.correct === graded.total;
    const isActive = STATE.viewMode === ch.id;
    return `
      <button type="button" class="nav-tab ${isActive ? 'active' : ''} ${isDone ? 'completed' : ''}" id="tabBtn_ch${ch.id}" onclick="switchView(${ch.id})">
        <span class="done-dot"></span>
        <span>Chương ${ch.id}: ${escapeHtml(ch.shortTitle)}</span>
      </button>
    `;
  }).join('');

  const allTab = `
    <button type="button" class="nav-tab ${STATE.viewMode === 'all' ? 'active' : ''}" onclick="switchView('all')">
      <span>📋 Xem tất cả 9 chương</span>
    </button>
  `;

  nav.innerHTML = overviewTab + chTabs + allTab;
}

function renderOverviewDirectory() {
  const grid = document.getElementById('chapterDirectoryGrid');
  if (!grid) return;
  const chapters = getChapters();

  grid.innerHTML = chapters.map(ch => {
    const answeredCount = ch.exercises.filter(ex => STATE.answers[`${ch.id}_${ex.id}`]).length;
    return `
      <article class="dir-card" onclick="switchView(${ch.id})">
        <div>
          <div class="dir-card-top">
            <div>
              <div class="dir-meta-badges">
                <span class="ex-badge">${escapeHtml(ch.code)}</span>
                <span class="dir-pages-tag">📖 ${escapeHtml(ch.pages)}</span>
              </div>
              <h3>${escapeHtml(ch.shortTitle)}</h3>
            </div>
            <img src="${ch.sticker}" alt="" width="48" height="48" loading="lazy" />
          </div>
          <p>${escapeHtml(ch.summary)}</p>
        </div>
        <div class="dir-card-stats">
          <span>🎬 ${ch.videos.length} Video · 📚 ${ch.sections.length} Chuyên đề · 🗣️ ${ch.vocabulary.length} Từ vựng</span>
          <span>✍️ ${answeredCount}/${ch.exercises.length} câu →</span>
        </div>
      </article>
    `;
  }).join('');
}

function renderVideoZone(ch) {
  const activeIdx = STATE.activeVideos[ch.id] || 0;
  const currentVid = ch.videos[activeIdx] || ch.videos[0];

  const tabsHtml = ch.videos.map((v, idx) => `
    <button type="button"
            class="video-tab-btn ${idx === activeIdx ? 'active' : ''}"
            onclick="selectChapterVideo(${ch.id}, ${idx})">
      🎬 Bài giảng ${idx + 1}: ${escapeHtml(v.channel)} (${escapeHtml(v.duration)})
    </button>
  `).join('');

  return `
    <div class="video-lecture-card" id="videoZone_ch${ch.id}">
      <div class="video-tabs-row">
        <div class="video-switch-group">${tabsHtml}</div>
        <a class="btn btn-secondary" href="https://www.youtube.com/watch?v=${currentVid.id}" target="_blank" rel="noopener noreferrer">
          ▶️ Mở trên YouTube ↗
        </a>
      </div>
      <div class="video-layout">
        <div class="video-iframe-wrap">
          <iframe src="https://www.youtube-nocookie.com/embed/${currentVid.id}?rel=0"
                  title="${escapeHtml(currentVid.title)}"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowfullscreen></iframe>
        </div>
        <div class="video-info-box">
          <span class="ex-badge">XEM GIẢNG TRƯỚC KHI HỌC</span>
          <h4>${escapeHtml(currentVid.title)}</h4>
          <div class="video-channel-meta">👩‍🏫 Kênh giảng dạy: ${escapeHtml(currentVid.channel)} &nbsp;•&nbsp; ⏱️ Thời lượng: ${escapeHtml(currentVid.duration)}</div>
          <p>${escapeHtml(currentVid.desc)}</p>
          <div class="hand-mini-tip" style="margin-bottom:0;">
            💡 Mẹo học: Hãy xem video bài giảng này để nắm khung tư duy trước, sau đó đọc kỹ bảng công thức và làm 15 câu bài tập bên dưới!
          </div>
        </div>
      </div>
    </div>
  `;
}

function selectChapterVideo(chId, vidIdx) {
  STATE.activeVideos[chId] = vidIdx;
  const ch = getChapters().find(c => c.id === chId);
  const container = document.getElementById(`videoWrap_ch${chId}`);
  if (ch && container) {
    container.innerHTML = renderVideoZone(ch);
  }
}

function renderTheoryZone(ch) {
  return `<div class="theory-sections-list">` + ch.sections.map(sec => `
    <div class="theory-card">
      <div class="theory-card-head">
        <div class="theory-card-title">
          <span class="sec-code-pill">Mục ${escapeHtml(sec.secNo)}</span>
          <span>${escapeHtml(sec.title)}</span>
        </div>
        <span class="dir-pages-tag">📖 Sách MLH: ${escapeHtml(sec.bookPages)}</span>
      </div>

      <div class="formula-banner">📐 Công thức: ${escapeHtml(sec.formula)}</div>

      <ul class="theory-points">
        ${sec.points.map(pt => `<li>${escapeHtml(pt)}</li>`).join('')}
      </ul>

      ${sec.handTip ? `<div class="hand-mini-tip">${escapeHtml(sec.handTip)}</div>` : ''}

      <div class="examples-box">
        ${sec.examples.map(ex => `
          <div class="example-item">
            <div>
              <div class="ex-en">Ex: ${escapeHtml(ex.en)}</div>
              <div class="ex-vi">→ ${escapeHtml(ex.vi)}</div>
            </div>
            <button type="button" class="btn-audio" onclick="speakText('${escapeJsStr(ex.en)}', 'en-GB', this)">🔊 Nghe câu</button>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('') + `</div>`;
}

function renderVocabZone(ch) {
  return `<div class="vocab-grid">` + ch.vocabulary.map(v => `
    <div class="vocab-card">
      <div class="vocab-top">
        <div class="vocab-word-line">
          <span class="vocab-word">${escapeHtml(v.word)}</span>
          <span class="vocab-ipa">${escapeHtml(v.ipa)}</span>
          <span class="vocab-pos">${escapeHtml(v.pos)}</span>
        </div>
        <div class="vocab-audio-btns">
          <button type="button" class="btn-audio" onclick="speakText('${escapeJsStr(v.word)}', 'en-GB', this)" title="Nghe giọng Anh-Anh">🔊 UK</button>
          <button type="button" class="btn-audio" onclick="speakText('${escapeJsStr(v.word)}', 'en-US', this)" title="Nghe giọng Anh-Mỹ">🔊 US</button>
        </div>
      </div>

      <div class="vocab-vi">🇻🇳 Nghĩa: ${escapeHtml(v.vi)}</div>
      <div class="vocab-explain">💡 Giải thích: ${escapeHtml(v.explanation)}</div>

      ${v.synonyms && v.synonyms.length > 0 ? `
        <div class="vocab-syn-row">
          <span class="syn-label">🔄 Đồng nghĩa (bấm để nghe):</span>
          ${v.synonyms.map(syn => `<span class="syn-chip" onclick="speakText('${escapeJsStr(syn)}', 'en-GB')">${escapeHtml(syn)} 🔊</span>`).join('')}
        </div>
      ` : ''}

      ${v.antonyms && v.antonyms.length > 0 ? `
        <div class="vocab-syn-row">
          <span class="syn-label">⚡ Trái nghĩa / Đối lập:</span>
          ${v.antonyms.map(ant => `<span class="ant-chip">${escapeHtml(ant)}</span>`).join('')}
        </div>
      ` : ''}

      <div class="vocab-example">
        <span><em>"${escapeHtml(v.example)}"</em></span>
        <button type="button" class="btn-audio" onclick="speakText('${escapeJsStr(v.example)}', 'en-GB', this)">🔊</button>
      </div>
    </div>
  `).join('') + `</div>`;
}

function renderExercisesZone(ch) {
  return `<div class="exercises-grid">` + ch.exercises.map(ex => {
    const key = `${ch.id}_${ex.id}`;
    const picked = STATE.answers[key] || '';
    return `
      <div class="q-card" id="qCard_${key}">
        <div class="q-top-bar">
          <span class="q-num-badge">Câu ${ex.id} / ${ch.exercises.length}</span>
          <span class="q-source-tag">📚 ${escapeHtml(ex.source)}</span>
        </div>
        <div class="q-prompt">${escapeHtml(ex.q)}</div>
        <div class="q-options-grid">
          ${ex.options.map(opt => {
            const letter = opt.trim().charAt(0);
            const isSel = picked === letter;
            return `
              <button type="button"
                      class="q-opt-btn ${isSel ? 'selected' : ''}"
                      id="qOpt_${key}_${letter}"
                      onclick="selectAnswer(${ch.id}, ${ex.id}, '${letter}')">
                ${escapeHtml(opt)}
              </button>
            `;
          }).join('')}
        </div>
        <div class="q-explain-box" id="qExplain_${key}">
          <strong>📖 Giải thích theo sách Mai Lan Hương (Đáp án ${ex.ans}):</strong> ${escapeHtml(ex.explain)}
        </div>
      </div>
    `;
  }).join('') + `</div>`;
}

function renderAllChapters() {
  const wrapper = document.getElementById('chaptersWrapper');
  const chapters = getChapters();

  wrapper.innerHTML = chapters.map(ch => {
    const isHidden = STATE.viewMode === 'overview' || (STATE.viewMode !== 'all' && STATE.viewMode !== ch.id);
    const graded = STATE.gradedChapters[ch.id];
    const scoreText = graded ? `Điểm: ${graded.correct} / ${graded.total}` : 'Chưa chấm';

    return `
      <section class="chapter-section ${isHidden ? 'hidden-chapter' : ''}" id="section_ch${ch.id}" data-chid="${ch.id}">
        <div class="ch-header">
          <div class="ch-header-left">
            <div class="ch-sticker-box">
              <img src="${ch.sticker}" alt="" width="46" height="46" loading="lazy" />
            </div>
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="ex-badge">${escapeHtml(ch.code)} · ${escapeHtml(ch.pages)}</span>
                <span class="dir-pages-tag">✍️ Biên soạn: Đặng Thái Khang</span>
              </div>
              <h2 class="ch-title">${escapeHtml(ch.title)}</h2>
              <p class="ch-summary">${escapeHtml(ch.summary)}</p>
            </div>
          </div>
          <div class="ch-score-pill" id="scorePill_ch${ch.id}">${scoreText}</div>
        </div>

        <div class="handwritten-callout">
          <img src="${ch.badgeSticker}" alt="" width="34" height="34" />
          <div>${escapeHtml(ch.handwrittenNote)}</div>
        </div>

        <!-- ZONE 1: VIDEO LECTURE -->
        <div class="zone-block">
          <div class="zone-header">
            <h3 class="zone-title">
              <span class="zone-step-tag">BƯỚC 1</span>
              <span>🎬 Xem Video Bài Giảng Tiếng Việt Trước Khi Học</span>
            </h3>
          </div>
          <div id="videoWrap_ch${ch.id}">
            ${renderVideoZone(ch)}
          </div>
        </div>

        <!-- ZONE 2: GRAMMAR THEORY & FORMULAS -->
        <div class="zone-block">
          <div class="zone-header">
            <h3 class="zone-title">
              <span class="zone-step-tag">BƯỚC 2</span>
              <span>📖 Lý Thuyết Chi Tiết, Công Thức &amp; Câu Mẫu Phát Âm (${ch.sections.length} Chuyên đề)</span>
            </h3>
          </div>
          ${renderTheoryZone(ch)}
        </div>

        <!-- ZONE 3: VOCABULARY, DEFINITIONS, EN-VI & SYNONYMS -->
        <div class="zone-block">
          <div class="zone-header">
            <h3 class="zone-title">
              <span class="zone-step-tag">BƯỚC 3</span>
              <span>🗣️ Từ Vựng Trọng Tâm, Giải Thích, Dịch Nghĩa Anh–Việt &amp; Từ Đồng Nghĩa (${ch.vocabulary.length} mục)</span>
            </h3>
          </div>
          ${renderVocabZone(ch)}
        </div>

        <!-- ZONE 4: INTERACTIVE EXERCISES FROM BOOK -->
        <div class="zone-block" style="margin-bottom:0;">
          <div class="zone-header">
            <h3 class="zone-title">
              <span class="zone-step-tag">BƯỚC 4</span>
              <span>✍️ Bài Tập Luyện Tập Trích Từ Sách Mai Lan Hương (${ch.exercises.length} câu có giải thích)</span>
            </h3>
          </div>
          ${renderExercisesZone(ch)}
        </div>

        <div class="ch-footer">
          <span id="feedback_ch${ch.id}" style="font-weight:700; color:var(--text-secondary);">
            Hoàn thành ${ch.exercises.length} câu trắc nghiệm trên rồi bấm Kiểm tra Chương ${ch.id} để xem giải thích &amp; lưu lịch sử!
          </span>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" onclick="resetSingleChapter(${ch.id})">🔄 Làm lại Chương ${ch.id}</button>
            <button type="button" class="btn btn-primary" onclick="gradeChapter(${ch.id}, false)">✓ Kiểm tra Chương ${ch.id}</button>
          </div>
        </div>
      </section>
    `;
  }).join('');
}

function switchView(mode) {
  STATE.viewMode = mode;
  const overview = document.getElementById('overviewSection');
  if (overview) {
    overview.classList.toggle('hidden-view', mode !== 'overview');
  }
  document.querySelectorAll('.chapter-section').forEach(sec => {
    const chId = Number(sec.dataset.chid);
    const hide = mode === 'overview' || (mode !== 'all' && mode !== chId);
    sec.classList.toggle('hidden-chapter', hide);
  });
  renderChapterTabs();
  renderOverviewDirectory();
  if (mode !== 'overview') {
    window.scrollTo({ top: 260, behavior: 'smooth' });
  }
}

// --- 5. INTERACTIVE EXERCISE SELECTION & GRADING ENGINE ---
function selectAnswer(chId, qId, letter) {
  const key = `${chId}_${qId}`;
  STATE.answers[key] = letter;

  ['A', 'B', 'C', 'D'].forEach(k => {
    const btn = document.getElementById(`qOpt_${key}_${k}`);
    if (btn) {
      btn.classList.remove('is-correct', 'is-wrong');
      btn.classList.toggle('selected', k === letter);
    }
  });
  const exp = document.getElementById(`qExplain_${key}`);
  if (exp) exp.classList.remove('show');

  updateGlobalProgress();
  renderOverviewDirectory();
}

function gradeChapter(chId, silent = false) {
  const ch = getChapters().find(c => c.id === chId);
  if (!ch) return { correct: 0, total: 0 };

  let correct = 0;
  const total = ch.exercises.length;

  ch.exercises.forEach(ex => {
    const key = `${ch.id}_${ex.id}`;
    const userAns = STATE.answers[key];
    const ok = userAns === ex.ans;
    if (ok) correct++;

    ['A', 'B', 'C', 'D'].forEach(k => {
      const btn = document.getElementById(`qOpt_${key}_${k}`);
      if (!btn) return;
      btn.classList.remove('is-correct', 'is-wrong');
      if (k === ex.ans) btn.classList.add('is-correct');
      else if (userAns === k && userAns !== ex.ans) btn.classList.add('is-wrong');
    });

    const exp = document.getElementById(`qExplain_${key}`);
    if (exp) exp.classList.add('show');
  });

  STATE.gradedChapters[chId] = { correct, total };

  const pill = document.getElementById(`scorePill_ch${chId}`);
  const fb = document.getElementById(`feedback_ch${chId}`);
  const tab = document.getElementById(`tabBtn_ch${chId}`);
  if (pill) pill.textContent = `Điểm: ${correct} / ${total}`;
  if (fb) fb.textContent = `Kết quả Chương ${chId}: Đúng ${correct}/${total} câu (Đã lưu vào 📜 Lịch sử).`;
  if (tab) tab.classList.toggle('completed', correct === total);

  if (!silent) {
    recordHistoryEntry({
      type: 'single',
      chId,
      title: `Chương ${chId}: ${ch.shortTitle}`,
      correct,
      total
    });
    if (correct === total) {
      launchConfetti(55);
      showToast(`🏆 Tuyệt đỉnh! Chương ${chId} đúng tuyệt đối ${correct}/${total} câu! (Đã lưu lịch sử)`);
    } else {
      showToast(`📝 Chương ${chId}: Đúng ${correct}/${total} câu — Xem giải thích dưới từng câu nhé!`);
    }
  }
  return { correct, total };
}

function gradeAllChapters() {
  const chapters = getChapters();
  let grandCorrect = 0;
  let grandTotal = 0;
  const breakdown = [];

  if (STATE.viewMode === 'overview') {
    switchView('all');
  }

  chapters.forEach(ch => {
    const res = gradeChapter(ch.id, true);
    grandCorrect += res.correct;
    grandTotal += res.total;
    breakdown.push({
      chId: ch.id,
      short: `C${ch.id}`,
      correct: res.correct,
      total: res.total
    });
  });

  const numScore = grandTotal > 0 ? (grandCorrect / grandTotal) * 10 : 0;
  const tenScale = numScore.toFixed(1);
  const name = (document.getElementById('studentName')?.value || '').trim();
  const cls = (document.getElementById('studentClass')?.value || '').trim();

  recordHistoryEntry({
    type: 'full',
    chId: null,
    title: 'Nộp toàn bộ 9 Chương Ngữ pháp Mai Lan Hương',
    correct: grandCorrect,
    total: grandTotal,
    breakdown
  });

  document.getElementById('modalStudentInfo').textContent =
    name ? `Kết quả của ${name}${cls ? ' – ' + cls : ''}` : 'Chúc mừng bạn đã hoàn thành bài kiểm tra tổng hợp!';
  document.getElementById('modalScorePoint').textContent = tenScale;
  document.getElementById('modalScoreRaw').textContent = `${grandCorrect} / ${grandTotal} câu đúng`;

  const stickerImg = document.getElementById('modalStickerGif');
  let msg = 'Bạn hãy xem phần giải thích chi tiết dưới từng câu để nắm chắc ngữ pháp Mai Lan Hương nhé! 💪';
  if (numScore >= 9) {
    msg = 'Xuất sắc! Bạn đã làm chủ toàn diện 9 Chương Ngữ pháp Mai Lan Hương! 🏆';
    if (stickerImg) stickerImg.src = window.MLH_STICKERS.trophy;
    launchConfetti(95);
  } else if (numScore >= 7.5) {
    msg = 'Làm rất tốt! Nền tảng ngữ pháp của bạn cực kỳ vững vàng! 🌟';
    if (stickerImg) stickerImg.src = window.MLH_STICKERS.starStruck;
    launchConfetti(60);
  } else {
    if (stickerImg) stickerImg.src = window.MLH_STICKERS.biceps;
  }
  document.getElementById('modalFeedbackMsg').textContent = msg;
  document.getElementById('resultModal').classList.add('open');
}

function closeModal() {
  document.getElementById('resultModal').classList.remove('open');
}

function resetSingleChapter(chId) {
  const ch = getChapters().find(c => c.id === chId);
  if (!ch) return;
  ch.exercises.forEach(ex => {
    delete STATE.answers[`${chId}_${ex.id}`];
  });
  delete STATE.gradedChapters[chId];
  renderAllChapters();
  renderChapterTabs();
  renderOverviewDirectory();
  updateGlobalProgress();
  showToast(`🔄 Đã làm mới bài tập Chương ${chId}!`);
}

function updateGlobalProgress() {
  const chapters = getChapters();
  const totalItems = chapters.reduce((acc, ch) => acc + ch.exercises.length, 0);
  const answered = Object.keys(STATE.answers).length;
  const pct = totalItems > 0 ? Math.min(100, Math.round((answered / totalItems) * 100)) : 0;

  const fill = document.getElementById('globalProgressFill');
  const txt = document.getElementById('globalProgressText');
  if (fill) fill.style.width = `${pct}%`;
  if (txt) txt.textContent = `${pct}% (${answered}/${totalItems})`;
}

// --- 6. GLOBAL SEARCH ACROSS ALL 9 CHAPTERS ---
function handleGlobalSearch(query) {
  const q = (query || '').trim().toLowerCase();
  const clearBtn = document.getElementById('btnClearSearch');
  const panel = document.getElementById('searchResultsSection');
  if (clearBtn) clearBtn.style.display = q ? 'inline-block' : 'none';

  if (!q) {
    if (panel) panel.style.display = 'none';
    return;
  }

  const hits = [];
  getChapters().forEach(ch => {
    ch.sections.forEach(sec => {
      const hay = `${sec.title} ${sec.formula} ${sec.points.join(' ')} ${sec.handTip || ''}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          chId: ch.id,
          badge: `Chương ${ch.id} · Mục ${sec.secNo}`,
          title: sec.title,
          snippet: sec.formula
        });
      }
    });
    ch.vocabulary.forEach(v => {
      const hay = `${v.word} ${v.vi} ${v.explanation} ${(v.synonyms || []).join(' ')}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          chId: ch.id,
          badge: `Từ vựng Chương ${ch.id}`,
          title: `${v.word} ${v.ipa} — ${v.vi}`,
          snippet: v.explanation
        });
      }
    });
  });

  if (panel) {
    panel.style.display = 'block';
    if (hits.length === 0) {
      panel.innerHTML = `<p style="color:var(--text-secondary);">Không tìm thấy mục nào khớp với từ khóa <strong>"${escapeHtml(query)}"</strong>.</p>`;
    } else {
      panel.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
          <strong style="font-family:var(--font-display); font-size:1.1rem;">🔍 Tìm thấy ${hits.length} kết quả cho "${escapeHtml(query)}":</strong>
          <button type="button" class="btn btn-outline" onclick="clearGlobalSearch()">Đóng tìm kiếm</button>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(300px, 1fr)); gap:10px;">
          ${hits.slice(0, 12).map(h => `
            <div class="vocab-card" style="cursor:pointer;" onclick="switchView(${h.chId}); clearGlobalSearch();">
              <span class="ex-badge">${escapeHtml(h.badge)}</span>
              <strong style="color:var(--text-main);">${escapeHtml(h.title)}</strong>
              <span style="font-size:0.85rem; color:var(--text-secondary);">${escapeHtml(h.snippet)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }
  }
}

function clearGlobalSearch() {
  const inp = document.getElementById('globalSearchInput');
  if (inp) inp.value = '';
  handleGlobalSearch('');
}

// --- 7. SUBMISSION & CHECK HISTORY ENGINE (LOCALSTORAGE) ---
function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistoryList(list) {
  try {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(list.slice(0, 80)));
  } catch {
    // ignore
  }
  updateHistoryBadge(true);
}

function recordHistoryEntry({ type, chId = null, title, correct, total, breakdown = null }) {
  const name = (document.getElementById('studentName')?.value || '').trim();
  const cls = (document.getElementById('studentClass')?.value || '').trim();
  const score10 = total > 0 ? ((correct / total) * 10).toFixed(1) : '0.0';

  const snapshot = {};
  Object.keys(STATE.answers).forEach(k => {
    if (chId === null || k.startsWith(`${chId}_`)) {
      snapshot[k] = STATE.answers[k];
    }
  });

  const entry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    chId,
    title,
    studentName: name || 'OanhNguyen271',
    studentClass: cls || '',
    correct,
    total,
    score10,
    createdAt: new Date().toISOString(),
    breakdown,
    snapshot
  };

  const list = loadHistory();
  list.unshift(entry);
  saveHistoryList(list);
}

function formatViTimestamp(iso) {
  try {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  } catch {
    return iso;
  }
}

function updateHistoryBadge(animate = false) {
  const badge = document.getElementById('historyCountBadge');
  if (!badge) return;
  badge.textContent = String(loadHistory().length);
  if (animate) {
    badge.classList.remove('bump');
    void badge.offsetWidth;
    badge.classList.add('bump');
  }
}

function openHistoryModal() {
  renderHistoryList();
  document.getElementById('historyModal').classList.add('open');
}

function closeHistoryModal() {
  document.getElementById('historyModal').classList.remove('open');
}

function setHistoryFilter(filter) {
  STATE.historyFilter = filter;
  document.querySelectorAll('#historyFilters .filter-chip').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
  renderHistoryList();
}

function renderHistoryList() {
  const all = loadHistory();
  const totalEl = document.getElementById('hStatTotal');
  const bestEl = document.getElementById('hStatBest');
  const latestEl = document.getElementById('hStatLatest');

  if (totalEl) totalEl.textContent = `${all.length} lần`;
  if (bestEl) {
    if (all.length > 0) {
      const best = Math.max(...all.map(x => parseFloat(x.score10) || 0));
      bestEl.textContent = `${best.toFixed(1)} / 10`;
    } else {
      bestEl.textContent = '—';
    }
  }
  if (latestEl) {
    latestEl.textContent = all.length > 0 ? formatViTimestamp(all[0].createdAt).split(' · ')[0] : '—';
  }

  const filtered = STATE.historyFilter === 'all'
    ? all
    : all.filter(x => x.type === STATE.historyFilter);

  const container = document.getElementById('historyListContainer');
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="history-empty">
        <img src="${window.MLH_STICKERS.books}" alt="" width="60" height="60" />
        <p style="margin-top:10px;"><strong>Chưa có lịch sử nào trong mục này!</strong><br/>Mỗi khi bạn bấm <strong>✓ Kiểm tra Chương</strong> hoặc <strong>✅ Nộp toàn bộ</strong>, kết quả sẽ được lưu tự động tại đây.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(item => {
    const isFull = item.type === 'full';
    const studentTag = `${escapeHtml(item.studentName)}${item.studentClass ? ' · ' + escapeHtml(item.studentClass) : ''}`;
    const breakdownHtml = isFull && Array.isArray(item.breakdown)
      ? `<div class="h-breakdown-grid">
          ${item.breakdown.map(b => `<span class="h-mini-pill">${b.short}: ${b.correct}/${b.total}</span>`).join('')}
        </div>`
      : '';

    return `
      <div class="history-item-card ${isFull ? 'type-full' : 'type-single'}">
        <div class="h-item-top">
          <div>
            <span class="h-type-badge ${isFull ? 'badge-full' : 'badge-single'}">
              ${isFull ? '🏆 Nộp toàn sách' : `📝 Kiểm tra Chương ${item.chId}`}
            </span>
            <div class="h-item-title">${escapeHtml(item.title)}</div>
            <div class="h-item-meta">🕒 ${formatViTimestamp(item.createdAt)} &nbsp;•&nbsp; 👨‍🎓 ${studentTag}</div>
          </div>
          <div style="text-align:right;">
            <div class="h-score-ten">${item.score10}/10</div>
            <div class="h-score-raw">${item.correct}/${item.total} câu đúng</div>
          </div>
        </div>
        ${breakdownHtml}
        <div class="h-item-actions">
          <button type="button" class="btn-mini-action" onclick="restoreHistoryAttempt('${item.id}')">
            🔄 Xem &amp; Khôi phục bài làm
          </button>
          <button type="button" class="btn-mini-action" onclick="deleteHistoryItem('${item.id}')">
            🗑️ Xóa
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function restoreHistoryAttempt(entryId) {
  const item = loadHistory().find(x => x.id === entryId);
  if (!item || !item.snapshot) return;

  Object.assign(STATE.answers, item.snapshot);
  renderAllChapters();
  updateGlobalProgress();

  if (item.type === 'full') {
    switchView('all');
    getChapters().forEach(ch => gradeChapter(ch.id, true));
    closeHistoryModal();
    showToast(`✅ Đã khôi phục bài nộp toàn sách lúc ${formatViTimestamp(item.createdAt)}!`);
  } else if (item.chId) {
    switchView(item.chId);
    gradeChapter(item.chId, true);
    closeHistoryModal();
    showToast(`✅ Đã khôi phục và mở Chương ${item.chId}!`);
  }
}

function deleteHistoryItem(entryId) {
  const list = loadHistory().filter(x => x.id !== entryId);
  saveHistoryList(list);
  renderHistoryList();
  showToast('🗑️ Đã xóa một mục khỏi lịch sử.');
}

function clearAllHistory() {
  if (loadHistory().length === 0) {
    showToast('Lịch sử hiện đang trống.');
    return;
  }
  if (!confirm('Bạn có chắc muốn xóa toàn bộ lịch sử làm bài không?')) return;
  localStorage.removeItem(STORAGE_KEYS.HISTORY);
  updateHistoryBadge(false);
  renderHistoryList();
  showToast('🧹 Đã xóa toàn bộ lịch sử!');
}

// --- 8. CONFETTI & TOAST UTILITIES ---
function launchConfetti(count = 60) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#38bdf8', '#fbbf24', '#34d399', '#fb7185', '#2dd4bf', '#f97316'];
  const pieces = Array.from({ length: count }, () => ({
    x: window.innerWidth * (0.2 + Math.random() * 0.6),
    y: window.innerHeight * 0.28,
    vx: (Math.random() - 0.5) * 13,
    vy: -Math.random() * 12 - 4,
    size: 6 + Math.random() * 6,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.24,
    color: colors[Math.floor(Math.random() * colors.length)],
    alpha: 1
  }));

  let frame = 0;
  function tick() {
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    pieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.34;
      p.rot += p.vrot;
      if (frame > 55) p.alpha -= 0.025;
      if (p.alpha > 0 && p.y < canvas.height + 30) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
    });
    if (alive && frame < 120) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(tick);
}

function showToast(msg) {
  const t = document.getElementById('toastMsg');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove('show'), 3000);
}

// --- 9. INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initAuthGate();
  renderChapterTabs();
  renderOverviewDirectory();
  renderAllChapters();
  updateGlobalProgress();
  updateHistoryBadge(false);

  document.getElementById('historyModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'historyModal') closeHistoryModal();
  });
  document.getElementById('resultModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'resultModal') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeHistoryModal();
      closeModal();
    }
  });
});
