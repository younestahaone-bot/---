(function () {
  'use strict';

  const STORE_KEY = 'zad_kids_state_v1';
  const D = window.KIDS_DATA;
  let toastTimer = null;
  let audioEl = null;
  let currentSurahIdx = 0;
  let hifzSurahIdx = 4; // الإخلاص افتراضياً
  let hifzAyahIdx = 0;
  let activeAdhkarCat = 'all';
  let tasbeehIdx = 0;
  const tasbeehPhrases = ['سُبْحَانَ اللَّهِ', 'الْحَمْدُ لِلَّهِ', 'اللَّهُ أَكْبَرُ', 'أَسْتَغْفِرُ اللَّهَ'];
  let parentUnlocked = false;
  let currentLetterIdx = 0;
  let currentEnLetterIdx = 0;
  let activeLearnTopic = 'en_letters';
  let quizState = null;
  let puzzleCur = null;
  let puzzleLocked = false; // { cat, title, items, idx, score, streak, bestStreak, answered }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function defaultState() {
    return {
      stars: 0,
      night: false,
      prayersByDay: {},
      tasksByDay: {},
      storiesDone: {},
      tasbeehCount: 0,
      hifzCompleted: {},
      lettersDone: {},
      enLettersDone: {},
      letterLinks: {},
      quizzesCompleted: 0,
      quizBestScore: 0
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  const state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {}
    updateStarsUI();
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toAr(n) {
    const m = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(n).replace(/\d/g, d => m[d]);
  }

  function showToast(msg, ms = 2400) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }

  function addStars(n, reason) {
    state.stars += n;
    saveState();
    showToast(`⭐ أحسنت! كسبت ${toAr(n)} ${n === 1 ? 'نجمة' : 'نجوم'} ${reason ? '— ' + reason : ''}`);
  }

  function updateStarsUI() {
    const el = document.getElementById('stars-count');
    if (el) el.textContent = toAr(state.stars);
  }

  function showScreen(id) {
    stopAudio();
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const target = document.getElementById(id);
    if (target) target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.ParentLib) window.ParentLib.onShowScreen(id);

    if (id === 'quran-screen') renderQuranScreen();
    if (id === 'kids-mushaf-screen' && window.QuranTeacher) window.QuranTeacher.renderMushaf();
    if (id === 'tasmee-screen' && window.QuranTeacher) window.QuranTeacher.initTasmeeScreen();
    if (id === 'tajweed-screen') renderTajweedScreen();
    if (id === 'hifz-screen') renderHifzScreen();
    if (id === 'prayer-screen') renderPrayerScreen();
    if (id === 'adhkar-screen') renderAdhkarScreen();
    if (id === 'subhati-screen') renderSubhatiScreen();
    if (id === 'tasks-screen') renderTasksScreen();
    if (id === 'stories-screen') renderStoriesScreen();
    if (id === 'asma-screen') renderAsmaScreen();
    if (id === 'nasheed-screen') renderNasheedScreen();
    if (id === 'info-screen') renderInfoScreen();
    if (id === 'letters-screen') renderLettersScreen();
    if (id === 'quiz-screen') renderQuizHome();
    if (id === 'contest-screen') { ctIdx = 0; ctScore = 0; renderContestScreen(); }
    if (id === 'games-hub-screen' && window.KidsGames) window.KidsGames.backToGamesHub();
    if (id === 'games-hub-screen') renderPuzzleGame();
    if (id === 'badges-screen') renderBadgesScreen();
    if (id === 'parent-screen') renderParentScreen();
  }

  function toggleNight() {
    state.night = !state.night;
    document.body.classList.toggle('night-mode', state.night);
    saveState();
  }

  function stopAudio() {
    if (audioEl) {
      try { audioEl.pause(); audioEl.currentTime = 0; } catch (e) {}
    }
    if (window.QuranTeacher) { window.QuranTeacher.stopPlayback(); window.QuranTeacher.stopTasmee(); }
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  function playAyahAudio(surahNum, ayahNum) {
    stopAudio();
    const s = String(surahNum).padStart(3, '0');
    const a = String(ayahNum).padStart(3, '0');
    const url = `https://everyayah.com/data/Alafasy_128kbps/${s}${a}.mp3`;
    if (!audioEl) audioEl = new Audio();
    audioEl.src = url;
    audioEl.play().catch(() => {
      showToast('الصوت يحتاج اتصال إنترنت — يمكنك القراءة أوفلاين');
    });
  }

  // 1) المصحف الصغير
  function renderQuranScreen() {
    const pills = document.getElementById('quran-surah-pills');
    pills.innerHTML = D.surahs.map((s, i) =>
      `<button type="button" class="kid-pill ${i === currentSurahIdx ? 'active' : ''}" onclick="KidsApp.selectSurah(${i})">${esc(s.shortName)}</button>`
    ).join('');

    const surah = D.surahs[currentSurahIdx];
    const body = document.getElementById('quran-body');
    body.innerHTML = `
      <h3 style="text-align:center; margin:4px 0 6px; font-family:'Amiri',serif; font-size:26px; color:var(--emerald);">${esc(surah.name)}</h3>
      ${surah.num !== 1 ? '<div class="quran-text" style="font-size:20px; margin-bottom:6px; opacity:0.85;">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>' : ''}
      <div class="quran-text">
        ${surah.ayahs.map((a, idx) =>
          `<span onclick="KidsApp.playAyahAudio(${surah.num}, ${idx + 1})" style="cursor:pointer;" title="اضغط للاستماع">${esc(a)}<span class="ayah-chip">﴿${toAr(idx + 1)}﴾</span></span> `
        ).join('')}
      </div>
      <div class="btn-row">
        <button type="button" class="big-btn" onclick="KidsApp.playAyahAudio(${surah.num}, 1)">🎧 استمع للآية الأولى</button>
        <button type="button" class="big-btn gold" onclick="KidsApp.finishSurahReading(${surah.num})">قرأت السورة ⭐</button>
      </div>
    `;
  }

  function selectSurah(i) {
    currentSurahIdx = i;
    renderQuranScreen();
  }

  function finishSurahReading(surahNum) {
    addStars(2, 'قراءة جميلة');
    if (!state.hifzCompleted[surahNum]) {
      state.hifzCompleted[surahNum] = 'read';
      saveState();
    }
  }

  // 2) التجويد البسيط
  function renderTajweedScreen() {
    document.getElementById('tajweed-list').innerHTML = D.tajweedSimple.map(t => `
      <div class="kid-card" style="border-right:6px solid ${t.color};">
        <div style="font-weight:800; font-size:15px; color:${t.color};">${esc(t.name)}</div>
        <div style="font-family:'Amiri',serif; font-size:22px; margin:4px 0;">مثال: ${esc(t.example)}</div>
        <div style="font-size:13px; color:var(--muted);">${esc(t.desc)}</div>
      </div>
    `).join('');
  }

  // 3) لعبة الحفظ اللطيفة (كشف الكلمات بنجوم وتشجيع)
  function renderHifzScreen() {
    const pills = document.getElementById('hifz-surah-pills');
    pills.innerHTML = D.surahs.map((s, i) =>
      `<button type="button" class="kid-pill ${i === hifzSurahIdx ? 'active' : ''}" onclick="KidsApp.selectHifzSurah(${i})">${esc(s.shortName)}</button>`
    ).join('');

    const surah = D.surahs[hifzSurahIdx];
    if (hifzAyahIdx >= surah.ayahs.length) hifzAyahIdx = 0;
    const words = surah.ayahs[hifzAyahIdx].split(/\s+/).filter(Boolean);

    document.getElementById('hifz-meta').textContent = `${surah.shortName} — آية ${toAr(hifzAyahIdx + 1)} من ${toAr(surah.ayahs.length)}`;
    document.getElementById('hifz-tiles').innerHTML = words.map((w, idx) =>
      `<button type="button" class="hifz-tile hidden-word" data-word="${esc(w)}" onclick="KidsApp.revealTile(this)">؟</button>`
    ).join('');
  }

  function selectHifzSurah(i) {
    hifzSurahIdx = i;
    hifzAyahIdx = 0;
    renderHifzScreen();
  }

  function revealTile(btn) {
    if (!btn.classList.contains('hidden-word')) return;
    btn.classList.remove('hidden-word');
    btn.classList.add('revealed');
    btn.textContent = btn.getAttribute('data-word');
  }

  function revealAllHifz() {
    document.querySelectorAll('#hifz-tiles .hifz-tile').forEach(revealTile);
  }

  function listenHifzAyah() {
    const surah = D.surahs[hifzSurahIdx];
    playAyahAudio(surah.num, hifzAyahIdx + 1);
  }

  function nextHifzAyah() {
    const surah = D.surahs[hifzSurahIdx];
    addStars(1, 'حفظ رائع');
    if (hifzAyahIdx + 1 < surah.ayahs.length) {
      hifzAyahIdx++;
    } else {
      state.hifzCompleted[surah.num] = 'memorized';
      hifzAyahIdx = 0;
      addStars(3, `أتممت سورة ${surah.shortName}!`);
    }
    renderHifzScreen();
  }

  // 4) لوحة الصلوات الخمس
  function renderPrayerScreen() {
    const day = todayKey();
    const map = state.prayersByDay[day] || {};
    document.getElementById('prayer-tracker-grid').innerHTML = D.prayers.map(p => `
      <button type="button" class="prayer-tile ${map[p.key] ? 'done' : ''}" onclick="KidsApp.togglePrayer('${p.key}')">
        <span class="p-ico">${map[p.key] ? '⭐' : p.icon}</span>
        <span class="p-name">${esc(p.name)}</span>
      </button>
    `).join('');

    const doneCount = D.prayers.filter(p => map[p.key]).length;
    document.getElementById('prayer-progress').textContent = `اليوم: ${toAr(doneCount)} من ٥ صلوات`;
  }

  function togglePrayer(key) {
    const day = todayKey();
    if (!state.prayersByDay[day]) state.prayersByDay[day] = {};
    const next = !state.prayersByDay[day][key];
    state.prayersByDay[day][key] = next;
    if (next) addStars(1, 'تقبل الله صلاتك');
    else saveState();
    renderPrayerScreen();
  }

  // 5) الأذكار (6 أقسام منفصلة) + سبحتي (سلتان و١٠٠ تفاحة)
  const ADHKAR_CAT_META = {
    morning: { title: '🌅 أذكار الصباح', empty: 'لم يُضِف ولي الأمر أذكاراً للصباح بعد.' },
    evening: { title: '🌇 أذكار المساء', empty: 'لم يُضِف ولي الأمر أذكاراً للمساء بعد.' },
    sleep:   { title: '🌙 أذكار النوم',  empty: 'لم يُضِف ولي الأمر أذكاراً للنوم بعد.' },
    misc:    { title: '🌸 أذكار متنوعة', empty: 'لم يُضِف ولي الأمر أذكاراً متنوعة بعد.' },
    daily:   { title: '☀️ الذكر اليومي', empty: 'لم يُضِف ولي الأمر ذكراً يومياً بعد.' }
  };

  const SUBHATI_PHRASES = [
    'سُبْحَانَ اللَّهِ',
    'الْحَمْدُ لِلَّهِ',
    'لَا إِلَٰهَ إِلَّا اللَّهُ',
    'اللَّهُ أَكْبَرُ',
    'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ'
  ];

  const BASKET_CAPACITY = 100;
  let activeSubhatiIdx = 0;
  let subhatiMoved = 0;
  let dragBound = false;

  function getAllAdhkarForCat(cat) {
    const baseList = (D.adhkar || []).filter(x => x.cat === cat).map((x, idx) => ({
      ...x, id: `base_${cat}_${idx}`, isCustom: false
    }));
    const customList = (state.customAdhkar || []).filter(x => x.cat === cat).map(x => ({
      ...x, isCustom: true
    }));
    return [...customList, ...baseList];
  }

  function renderAdhkarScreen() {
    // مركز الست أيقونات معروض مباشرة في HTML
    bindSubhatiDrag();
  }

  function openAdhkarCat(cat) {
    activeAdhkarCat = cat;
    const meta = ADHKAR_CAT_META[cat] || ADHKAR_CAT_META.daily;
    const titleEl = document.getElementById('adhkar-cat-title');
    const listEl = document.getElementById('adhkar-cat-list');
    if (titleEl) titleEl.textContent = meta.title;
    if (listEl) {
      const list = getAllAdhkarForCat(cat);
      if (!list.length) {
        listEl.innerHTML = `
          <div class="kid-card" style="text-align:center;">
            <div style="font-size:40px;">📿</div>
            <p style="font-size:14px; color:var(--muted); margin:8px 0 0;">${esc(meta.empty)}</p>
            <p style="font-size:12px; color:var(--muted); margin:4px 0 0;">يمكن لولي الأمر إضافة الأذكار من ركن ولي الأمر 🔒</p>
          </div>`;
      } else {
        listEl.innerHTML = list.map(a => `
          <div class="kid-card">
            <div style="font-weight:800; color:var(--emerald); font-size:14px;">${esc(a.title)} (${toAr(a.count || 1)}×)</div>
            <div style="font-family:'Amiri',serif; font-size:22px; line-height:1.9; margin:6px 0;">${esc(a.text)}</div>
            <div class="btn-row" style="margin-top:6px;">
              <button type="button" class="big-btn soft" onclick="KidsApp.playDhikrAudio('${esc(a.id)}', '${esc(a.text)}')">🔊 اسمع الذكر</button>
              <button type="button" class="big-btn" onclick="KidsApp.addStars(1, 'أذكار جميلة')">قلتها ✓</button>
            </div>
          </div>
        `).join('');
      }
    }
    showScreen('adhkar-cat-screen');
  }

  function setAdhkarCat(cat) {
    openAdhkarCat(cat);
  }

  function renderParentDhikrList() {
    const listEl = document.getElementById('p-dhikr-list');
    if (!listEl) return;
    const items = state.customAdhkar || [];
    if (!items.length) {
      listEl.innerHTML = `<div style="font-size:12px; color:var(--muted); text-align:center; margin-top:6px;">لا توجد أذكار مضافة يدوياً بعد.</div>`;
      return;
    }
    listEl.innerHTML = items.map(a => {
      const m = ADHKAR_CAT_META[a.cat] || { title: a.cat };
      return `
        <div class="lib-item-row">
          <div class="lib-item-info">
            <div class="lib-item-title">${esc(a.title)} (${toAr(a.count || 1)}×)</div>
            <div class="lib-item-meta">${esc(m.title)}${a.hasAudio ? ' • 🔊 صوت مخصص' : ''} • ${esc((a.text || '').slice(0, 35))}</div>
          </div>
          <div class="lib-item-actions">
            <button type="button" class="lib-mini-btn danger" onclick="KidsApp.deleteParentDhikr('${a.id}')">حذف</button>
          </div>
        </div>`;
    }).join('');
  }

  async function playDhikrAudio(dhikrId, fallbackText) {
    if (window.ParentLib && await window.ParentLib.playAudioByKey('dhikr_' + dhikrId)) return;
    speakArabic(fallbackText);
  }

  async function playSubhatiAudio(idx) {
    if (window.ParentLib && await window.ParentLib.playAudioByKey('subhati_' + idx)) return;
    speakArabic(SUBHATI_PHRASES[idx]);
  }

  async function renderParentSubhatiAudio() {
    const box = document.getElementById('p-subhati-audio-list');
    if (!box) return;
    const keys = window.ParentLib ? await window.ParentLib.listSystemAudioKeys() : new Set();
    box.innerHTML = SUBHATI_PHRASES.map((phrase, idx) => {
      const hasCustom = keys.has('subhati_' + idx);
      return `
        <div class="lib-item-row" style="flex-direction:column; align-items:stretch; gap:6px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span style="font-family:'Amiri',serif; font-size:18px; font-weight:700; color:var(--text);">${esc(phrase)}</span>
            <span class="lib-offline-pill" style="${hasCustom ? '' : 'background:#E2E8F0; color:#475569;'}">${hasCustom ? 'صوت مخصص ✓' : 'الصوت الافتراضي'}</span>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <label class="lib-mini-btn" style="cursor:pointer;">
              📁 اختر صوت
              <input type="file" accept="audio/*,.mp3,.m4a,.wav" style="display:none;" onchange="KidsApp.saveSubhatiAudio(${idx}, this)">
            </label>
            <button type="button" class="lib-mini-btn" style="background:#0EA5E9;" onclick="KidsApp.playSubhatiAudio(${idx})">🔊 تجربة</button>
            ${hasCustom ? `<button type="button" class="lib-mini-btn danger" onclick="KidsApp.removeSubhatiAudio(${idx})">حذف</button>` : ''}
          </div>
        </div>`;
    }).join('');
  }

  async function saveSubhatiAudio(idx, inputEl) {
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!file || !window.ParentLib) return;
    await window.ParentLib.saveAudioByKey('subhati_' + idx, file);
    inputEl.value = '';
    showToast('تم حفظ صوت الذكر بنجاح! 🔊');
    renderParentSubhatiAudio();
  }

  async function removeSubhatiAudio(idx) {
    if (!window.ParentLib) return;
    await window.ParentLib.deleteAudioByKey('subhati_' + idx);
    showToast('تم الرجوع للصوت الافتراضي');
    renderParentSubhatiAudio();
  }

  async function addParentDhikr() {
    const cat = (document.getElementById('p-dhikr-cat') || {}).value || 'morning';
    const titleEl = document.getElementById('p-dhikr-title');
    const textEl = document.getElementById('p-dhikr-text');
    const countEl = document.getElementById('p-dhikr-count');
    const title = (titleEl ? titleEl.value : '').trim();
    const text = (textEl ? textEl.value : '').trim();
    const count = Math.max(1, Math.min(100, parseInt((countEl ? countEl.value : '1'), 10) || 1));
    if (!title || !text) {
      showToast('من فضلك اكتب عنوان الذكر ونصّه');
      return;
    }
    if (!Array.isArray(state.customAdhkar)) state.customAdhkar = [];
    const newId = 'dhk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const audioEl = document.getElementById('p-dhikr-audio');
    const audioFile = audioEl && audioEl.files && audioEl.files[0];
    let hasAudio = false;
    if (audioFile && window.ParentLib) {
      await window.ParentLib.saveAudioByKey('dhikr_' + newId, audioFile);
      hasAudio = true;
    }
    state.customAdhkar.unshift({
      id: newId, cat, title, text, count, hasAudio
    });
    saveState();
    if (titleEl) titleEl.value = '';
    if (textEl) textEl.value = '';
    if (countEl) countEl.value = '1';
    if (audioEl) audioEl.value = '';
    renderParentDhikrList();
    showToast(hasAudio ? 'تم حفظ الذكر وصوته بدون إنترنت! ✅' : 'تم إضافة الذكر بنجاح! ✅');
  }

  function deleteParentDhikr(id) {
    if (!confirm('هل تريد حذف هذا الذكر؟')) return;
    state.customAdhkar = (state.customAdhkar || []).filter(x => x.id !== id);
    if (window.ParentLib) window.ParentLib.deleteAudioByKey('dhikr_' + id);
    saveState();
    renderParentDhikrList();
    showToast('تم حذف الذكر');
  }

  function playSoftPop() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(780, ctx.currentTime + 0.09);
      g.gain.setValueAtTime(0.11, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.15);
    } catch (e) {}
  }

  function renderSubhatiScreen() {
    const phrase = SUBHATI_PHRASES[activeSubhatiIdx];
    const banner = document.getElementById('subhati-active-phrase');
    if (banner) banner.textContent = phrase;

    const chips = document.getElementById('subhati-phrases');
    if (chips) {
      chips.innerHTML = SUBHATI_PHRASES.map((p, i) => `
        <button type="button" class="subhati-chip ${i === activeSubhatiIdx ? 'active' : ''}" onclick="KidsApp.selectSubhatiPhrase(${i})">${esc(p)}</button>
      `).join('');
    }

    const remaining = Math.max(0, BASKET_CAPACITY - subhatiMoved);
    const srcCount = document.getElementById('basket-src-count');
    const dstCount = document.getElementById('basket-dst-count');
    const srcBox = document.getElementById('basket-src-apples');
    const dstBox = document.getElementById('basket-dst-apples');
    const totalEl = document.getElementById('subhati-total-num');

    if (srcCount) srcCount.textContent = toAr(remaining);
    if (dstCount) dstCount.textContent = toAr(subhatiMoved);
    if (totalEl) totalEl.textContent = toAr(state.tasbeehCount || 0);

    if (srcBox) srcBox.innerHTML = '<span class="apple-ico">🍎</span>'.repeat(remaining);
    if (dstBox) {
      dstBox.innerHTML = subhatiMoved > 0
        ? '<span class="apple-ico">🍎</span>'.repeat(subhatiMoved - 1) + '<span class="apple-ico pop">🍎</span>'
        : '<div style="font-size:12px; color:var(--muted); margin-top:40px; font-weight:700;">اسحب أو اضغط لنقل التفاح هنا</div>';
    }
    bindSubhatiDrag();
  }

  function selectSubhatiPhrase(i) {
    activeSubhatiIdx = i;
    renderSubhatiScreen();
    playSubhatiAudio(i);
  }

  function animateFlyingApple() {
    const src = document.getElementById('basket-source');
    const dst = document.getElementById('basket-target');
    if (!src || !dst) return;
    const r1 = src.getBoundingClientRect();
    const r2 = dst.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'flying-apple';
    el.textContent = '🍎';
    el.style.left = (r1.left + r1.width / 2 - 14) + 'px';
    el.style.top = (r1.top + r1.height / 2 - 14) + 'px';
    document.body.appendChild(el);
    requestAnimationFrame(() => {
      const dx = (r2.left + r2.width / 2) - (r1.left + r1.width / 2);
      const dy = (r2.top + r2.height / 2) - (r1.top + r1.height / 2);
      el.style.transform = `translate(${dx}px, ${dy}px) scale(1.15)`;
      el.style.opacity = '0.2';
    });
    setTimeout(() => el.remove(), 320);
  }

  function moveOneApple() {
    if (subhatiMoved >= BASKET_CAPACITY) {
      showToast('ما شاء الله! نقلت كل الـ ١٠٠ تفاحة 🌟 اضغط إعادة التعبئة');
      return;
    }
    subhatiMoved++;
    state.tasbeehCount = (state.tasbeehCount || 0) + 1;
    animateFlyingApple();
    playSoftPop();
    playSubhatiAudio(activeSubhatiIdx);
    if (subhatiMoved === BASKET_CAPACITY) {
      addStars(5, 'أتممت ١٠٠ تسبيحة يا بطل! 🏆');
    } else if (state.tasbeehCount % 10 === 0) {
      addStars(1, 'ما شاء الله! ذكر الله');
    } else {
      saveState();
    }
    renderSubhatiScreen();
  }

  function resetAppleBaskets() {
    subhatiMoved = 0;
    renderSubhatiScreen();
    showToast('تمت إعادة تعبئة السلة بـ ١٠٠ تفاحة 🍎');
  }

  function bindSubhatiDrag() {
    if (dragBound) return;
    const src = document.getElementById('basket-source');
    const dst = document.getElementById('basket-target');
    if (!src || !dst) return;
    dragBound = true;

    let startX = 0, startY = 0, dragging = false;
    src.addEventListener('pointerdown', (e) => {
      startX = e.clientX;
      startY = e.clientY;
      dragging = true;
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const r = dst.getBoundingClientRect();
      const over = e.clientX >= r.left - 15 && e.clientX <= r.right + 15 && e.clientY >= r.top - 15 && e.clientY <= r.bottom + 15;
      dst.classList.toggle('drop-hot', over);
    });
    window.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      dst.classList.remove('drop-hot');
      const r = dst.getBoundingClientRect();
      const over = e.clientX >= r.left - 15 && e.clientX <= r.right + 15 && e.clientY >= r.top - 15 && e.clientY <= r.bottom + 15;
      const movedDist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (over && movedDist > 20) {
        moveOneApple();
      }
    });
  }

  function tapTasbeeh() { moveOneApple(); }
  function nextTasbeehPhrase() {
    activeSubhatiIdx = (activeSubhatiIdx + 1) % SUBHATI_PHRASES.length;
    renderSubhatiScreen();
  }

  // 6) مهامي اليومية (افتراضية + مهام يضيفها ولي الأمر)
  function getAllTasks() {
    const custom = (state.customTasks || []).map(t => ({ ...t, isCustom: true }));
    return [...custom, ...(D.tasks || [])];
  }

  function renderTasksScreen() {
    const day = todayKey();
    const map = state.tasksByDay[day] || {};
    const allTasks = getAllTasks();
    const doneCount = allTasks.filter(t => map[t.id]).length;
    const pct = allTasks.length ? Math.round((doneCount / allTasks.length) * 100) : 0;
    const progEl = document.getElementById('tasks-progress-wrap');
    if (progEl) {
      progEl.innerHTML = `
        <div class="letters-progress">
          <span>أنجزت ${toAr(doneCount)} من ${toAr(allTasks.length)} مهام اليوم ⭐</span>
          <span>${toAr(pct)}%</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      `;
    }
    document.getElementById('tasks-list').innerHTML = allTasks.map(t => `
      <div class="task-row ${map[t.id] ? 'done' : ''}" onclick="KidsApp.toggleTask('${t.id}')">
        <div class="t-left"><span>${t.icon}</span><span>${esc(t.text)}</span></div>
        <span>${map[t.id] ? '⭐' : '○'}</span>
      </div>
    `).join('');
  }

  function renderParentTaskList() {
    const listEl = document.getElementById('p-task-list');
    if (!listEl) return;
    const items = state.customTasks || [];
    if (!items.length) {
      listEl.innerHTML = `<div style="font-size:12px; color:var(--muted); text-align:center; margin-top:6px;">لا توجد مهام مضافة يدوياً بعد — المهام الأساسية ظاهرة بالفعل لطفلك.</div>`;
      return;
    }
    listEl.innerHTML = items.map(t => `
      <div class="lib-item-row">
        <div class="lib-item-info">
          <div class="lib-item-title">${t.icon} ${esc(t.text)}</div>
        </div>
        <div class="lib-item-actions">
          <button type="button" class="lib-mini-btn danger" onclick="KidsApp.deleteParentTask('${t.id}')">حذف</button>
        </div>
      </div>
    `).join('');
  }

  function addParentTask() {
    const icon = (document.getElementById('p-task-icon') || {}).value || '⭐';
    const textEl = document.getElementById('p-task-text');
    const text = (textEl ? textEl.value : '').trim();
    if (!text) {
      showToast('من فضلك اكتب اسم المهمة');
      return;
    }
    if (!Array.isArray(state.customTasks)) state.customTasks = [];
    state.customTasks.unshift({
      id: 'ct_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      icon,
      text
    });
    saveState();
    if (textEl) textEl.value = '';
    renderParentTaskList();
    showToast('تمت إضافة المهمة اليومية بنجاح! ✅');
  }

  function deleteParentTask(id) {
    if (!confirm('هل تريد حذف هذه المهمة؟')) return;
    state.customTasks = (state.customTasks || []).filter(x => x.id !== id);
    saveState();
    renderParentTaskList();
    showToast('تم حذف المهمة');
  }

  function toggleTask(id) {
    const day = todayKey();
    if (!state.tasksByDay[day]) state.tasksByDay[day] = {};
    const next = !state.tasksByDay[day][id];
    state.tasksByDay[day][id] = next;
    if (next) addStars(1, 'مهمة مكتملة');
    else saveState();
    renderTasksScreen();
  }

  // 7) قصص القرآن (4 تصنيفات + كتاب ملوّن تفاعلي + رابط كرتون + سؤال سريع)
  let activeStoryCat = null;
  let activeBookStory = null;
  let activeBookPage = 0;

  function renderStoriesScreen() {
    // مركز التصنيفات الأربع معروض بالصور مباشرة في HTML
  }

  function findStoryById(storyId) {
    for (const cat of (D.storyCategories || [])) {
      for (const st of cat.stories) {
        if (st.id === storyId) return st;
      }
    }
    return null;
  }

  function openStoryCategory(catId) {
    const cat = (D.storyCategories || []).find(c => c.id === catId);
    if (!cat) return;
    activeStoryCat = catId;
    const titleEl = document.getElementById('stories-topic-title');
    const listEl = document.getElementById('stories-topic-list');
    if (titleEl) titleEl.textContent = cat.title;
    if (listEl) {
      listEl.innerHTML = cat.stories.map(st => {
        const cartoonUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(st.cartoonQuery || st.title + ' كرتون للأطفال')}`;
        return `
        <div class="kid-card">
          <div class="story-card-banner" style="background:${st.bg || cat.tint || '#E0F2FE'};">
            <span class="story-banner-ico">${st.icon}</span>
            <div>
              <div style="font-size:16.5px; font-weight:800; color:#0F3D66;">${esc(st.title)} ${state.storiesDone[st.id] ? '⭐' : ''}</div>
              <div style="font-size:12.5px; color:#334155; font-weight:700; margin-top:2px;">كتاب ملوّن من ${toAr((st.pages || []).length)} صفحات</div>
            </div>
          </div>
          <p style="font-size:14px; line-height:1.75; margin:6px 0;">${esc(st.summary)}</p>
          <div class="story-lesson-box">💡 ماذا نتعلّم؟ ${esc(st.lesson || '')}</div>
          <div class="media-btn-row">
            <button type="button" class="big-btn" style="flex:1; margin:0; font-size:13.5px;" onclick="KidsApp.openStoryBook('${st.id}')">📖 افتح الكتاب الملوّن</button>
            <a class="media-link cartoon" style="flex:1;" href="${esc(cartoonUrl)}" target="_blank" rel="noopener noreferrer">🎬 شاهد كرتون</a>
          </div>
          <div style="font-weight:800; font-size:13px; margin-top:10px;">❓ ${esc(st.q)}</div>
          ${st.opts.map((opt, idx) =>
            `<button type="button" class="quiz-opt" onclick="KidsApp.answerStoryQuiz('${st.id}', ${idx}, ${st.ans}, this)">${esc(opt)}</button>`
          ).join('')}
        </div>`;
      }).join('');
    }
    showScreen('stories-topic-screen');
    if (window.ParentLib) window.ParentLib.onOpenStoryCategory(catId);
  }

  function openStoryBook(storyId) {
    const st = findStoryById(storyId);
    if (!st || !st.pages || !st.pages.length) return;
    activeBookStory = st;
    activeBookPage = 0;
    const modal = document.getElementById('story-book-modal');
    if (modal) modal.style.display = 'flex';
    renderStoryBookPage();
  }

  function closeStoryBook() {
    const modal = document.getElementById('story-book-modal');
    if (modal) modal.style.display = 'none';
    activeBookStory = null;
  }

  function renderStoryBookPage() {
    if (!activeBookStory) return;
    const pages = activeBookStory.pages;
    const pg = pages[activeBookPage];
    const titleEl = document.getElementById('sb-book-title');
    const pageEl = document.getElementById('sb-page-box');
    const numEl = document.getElementById('sb-page-num');
    const dotsEl = document.getElementById('sb-dots');
    const prevBtn = document.getElementById('sb-prev-btn');
    const nextBtn = document.getElementById('sb-next-btn');

    if (titleEl) titleEl.textContent = `${activeBookStory.icon} ${activeBookStory.title}`;
    if (pageEl) {
      pageEl.style.background = pg.bg || '#E0F2FE';
      pageEl.innerHTML = `
        <div class="sb-art-emoji">${pg.emoji}</div>
        <div class="sb-page-heading">${esc(pg.heading)}</div>
        <p class="sb-page-text">${esc(pg.text)}</p>
      `;
    }
    if (numEl) numEl.textContent = `${toAr(activeBookPage + 1)} / ${toAr(pages.length)}`;
    if (dotsEl) {
      dotsEl.innerHTML = pages.map((_, i) => `<span class="sb-dot ${i === activeBookPage ? 'active' : ''}"></span>`).join('');
    }
    if (prevBtn) prevBtn.disabled = activeBookPage === 0;
    if (nextBtn) nextBtn.textContent = activeBookPage === pages.length - 1 ? 'انتهيت! ⭐' : 'التالي ➔';
  }

  function stepStoryPage(delta) {
    if (!activeBookStory) return;
    const total = activeBookStory.pages.length;
    if (delta > 0 && activeBookPage === total - 1) {
      addStars(1, 'قرأت القصة كاملة يا بطل!');
      closeStoryBook();
      return;
    }
    const next = activeBookPage + delta;
    if (next >= 0 && next < total) {
      activeBookPage = next;
      renderStoryBookPage();
    }
  }

  function answerStoryQuiz(storyId, picked, ans, btn) {
    if (picked === ans) {
      btn.classList.add('right');
      if (!state.storiesDone[storyId]) {
        state.storiesDone[storyId] = true;
        addStars(2, 'إجابة صحيحة');
      } else {
        showToast('أحسنت! إجابة صحيحة 🌟');
      }
    } else {
      btn.classList.add('wrong');
      showToast('حاول مرة أخرى يا بطل 😊');
    }
  }

  // 8) أسماء الله الحسنى + مربع «حفظته» وملاحظة الطفل
  function knowDoneMap() {
    if (!state.knowledgeDone) state.knowledgeDone = {};
    return state.knowledgeDone;
  }

  function knowNotesMap() {
    if (!state.knowledgeNotes) state.knowledgeNotes = {};
    return state.knowledgeNotes;
  }

  function toggleKnowledgeDone(id, label) {
    const map = knowDoneMap();
    const next = !map[id];
    map[id] = next;
    if (next) addStars(1, label || 'أحسنت يا بطل!');
    else saveState();
    if (activeKnowledgeTopic && document.getElementById('knowledge-topic-screen').classList.contains('active')) {
      renderKnowledgeTopic(activeKnowledgeTopic);
    }
    if (document.getElementById('asma-screen').classList.contains('active')) {
      renderAsmaScreen();
    }
  }

  function saveKnowledgeNote(id, val) {
    const notes = knowNotesMap();
    notes[id] = String(val || '').trim();
    saveState();
  }

  let activeKnowledgeTopic = null;

  function renderAsmaScreen() {
    const done = knowDoneMap();
    const notes = knowNotesMap();
    document.getElementById('asma-grid').innerHTML = D.asma.map((a, idx) => {
      const id = 'asma_' + idx;
      const isDone = !!done[id];
      return `
      <div class="asma-card ${isDone ? 'done' : ''}">
        <div class="asma-word">${esc(a.name)}</div>
        <div class="asma-meaning">${esc(a.desc)}</div>
        <button type="button" class="know-check-btn ${isDone ? 'done' : ''}" style="margin-top:8px; width:100%; justify-content:center;" onclick="KidsApp.toggleKnowledgeDone('${id}', 'حفظت اسم الله ${esc(a.name)}!')">
          ${isDone ? '☑ حفظته ⭐' : '☐ حفظته'}
        </button>
        <input type="text" class="know-note-input" style="margin-top:6px; width:100%;" placeholder="اكتب ما حفظته..." value="${esc(notes[id] || '')}" onchange="KidsApp.saveKnowledgeNote('${id}', this.value)">
      </div>`;
    }).join('');
  }

  function openKnowledgeTopic(topic) {
    activeKnowledgeTopic = topic;
    renderKnowledgeTopic(topic);
    showScreen('knowledge-topic-screen');
  }

  function renderKnowledgeTopic(topic) {
    const titleEl = document.getElementById('knowledge-topic-title');
    const listEl = document.getElementById('knowledge-topic-list');
    if (!titleEl || !listEl) return;
    const done = knowDoneMap();
    const notes = knowNotesMap();
    const customItems = (state.customKnowledge || []).filter(x => x.cat === topic);

    if (topic === 'hadith') {
      titleEl.textContent = '📜 أحاديث الرسول ﷺ';
      const all = [...customItems, ...(D.hadiths || [])];
      listEl.innerHTML = all.map(h => {
        const isDone = !!done[h.id];
        return `
        <div class="kid-card" style="border-right:6px solid #F59E0B;">
          <div style="font-weight:800; color:var(--emerald); font-size:15px;">📜 ${esc(h.title)}</div>
          <div style="font-family:'Amiri',serif; font-size:21px; line-height:1.85; margin:6px 0;">${esc(h.text)}</div>
          ${h.explain ? `<div style="font-size:13px; color:var(--muted); line-height:1.6;">💡 ${esc(h.explain)}</div>` : ''}
          ${h.src ? `<div style="font-size:11.5px; color:#B45309; font-weight:700; margin-top:2px;">${esc(h.src)}</div>` : ''}
          <div class="know-check-row">
            <button type="button" class="know-check-btn ${isDone ? 'done' : ''}" onclick="KidsApp.toggleKnowledgeDone('${esc(h.id)}', 'حفظت الحديث الشريف!')">
              ${isDone ? '☑ حفظته ⭐' : '☐ حفظته'}
            </button>
            <input type="text" class="know-note-input" placeholder="اكتب ما حفظته من الحديث..." value="${esc(notes[h.id] || '')}" onchange="KidsApp.saveKnowledgeNote('${esc(h.id)}', this.value)">
          </div>
        </div>`;
      }).join('');
      return;
    }

    if (topic === 'lesson') {
      titleEl.textContent = '📖 قصة وعبرة';
      const all = [...customItems.map(c => ({ id: c.id, icon: '📖', title: c.title, story: c.text, lesson: c.explain })), ...(D.moralStories || [])];
      listEl.innerHTML = all.map(s => {
        const isDone = !!done[s.id];
        return `
        <div class="kid-card" style="border-right:6px solid #10B981;">
          <div style="font-weight:800; color:var(--emerald); font-size:15.5px;">${s.icon || '📖'} ${esc(s.title)}</div>
          <p style="font-size:14px; line-height:1.8; margin:6px 0;">${esc(s.story)}</p>
          ${s.lesson ? `<div class="story-lesson-box">💡 العبرة: ${esc(s.lesson)}</div>` : ''}
          <div class="know-check-row">
            <button type="button" class="know-check-btn ${isDone ? 'done' : ''}" onclick="KidsApp.toggleKnowledgeDone('${esc(s.id)}', 'استفدت من القصة!')">
              ${isDone ? '☑ استفدت منه ⭐' : '☐ استفدت منه'}
            </button>
            <input type="text" class="know-note-input" placeholder="اكتب ما استفدته من القصة..." value="${esc(notes[s.id] || '')}" onchange="KidsApp.saveKnowledgeNote('${esc(s.id)}', this.value)">
          </div>
        </div>`;
      }).join('');
      return;
    }

    if (topic === 'fact') {
      titleEl.textContent = '💡 معلومة جديدة';
      const all = [...customItems.map(c => ({ id: c.id, icon: '💡', title: c.title, text: c.text + (c.explain ? ' — ' + c.explain : '') })), ...(D.newFacts || [])];
      listEl.innerHTML = all.map(f => {
        const isDone = !!done[f.id];
        return `
        <div class="kid-card" style="border-right:6px solid #0284C7;">
          <div style="font-weight:800; color:var(--emerald); font-size:15.5px;">${f.icon || '💡'} ${esc(f.title)}</div>
          <p style="font-size:14px; line-height:1.75; margin:6px 0;">${esc(f.text)}</p>
          <div class="know-check-row">
            <button type="button" class="know-check-btn ${isDone ? 'done' : ''}" onclick="KidsApp.toggleKnowledgeDone('${esc(f.id)}', 'تعلّمت معلومة جديدة!')">
              ${isDone ? '☑ استفدت منه ⭐' : '☐ استفدت منه'}
            </button>
            <input type="text" class="know-note-input" placeholder="اكتب ما استفدته..." value="${esc(notes[f.id] || '')}" onchange="KidsApp.saveKnowledgeNote('${esc(f.id)}', this.value)">
          </div>
        </div>`;
      }).join('');
    }
  }

  function renderParentKnowledgeList() {
    const listEl = document.getElementById('p-know-list');
    if (!listEl) return;
    const items = state.customKnowledge || [];
    if (!items.length) {
      listEl.innerHTML = `<div style="font-size:12px; color:var(--muted); text-align:center; margin-top:6px;">لا توجد إضافات يدوية بعد.</div>`;
      return;
    }
    const labels = { hadith: '📜 حديث', lesson: '📖 قصة وعبرة', fact: '💡 معلومة' };
    listEl.innerHTML = items.map(it => `
      <div class="lib-item-row">
        <div class="lib-item-info">
          <div class="lib-item-title">${esc(it.title)}</div>
          <div class="lib-item-meta">${labels[it.cat] || it.cat} • ${esc((it.text || '').slice(0, 38))}</div>
        </div>
        <div class="lib-item-actions">
          <button type="button" class="lib-mini-btn danger" onclick="KidsApp.deleteParentKnowledge('${it.id}')">حذف</button>
        </div>
      </div>
    `).join('');
  }

  function addParentKnowledge() {
    const cat = (document.getElementById('p-know-cat') || {}).value || 'hadith';
    const titleEl = document.getElementById('p-know-title');
    const textEl = document.getElementById('p-know-text');
    const extraEl = document.getElementById('p-know-extra');
    const title = (titleEl ? titleEl.value : '').trim();
    const text = (textEl ? textEl.value : '').trim();
    const explain = (extraEl ? extraEl.value : '').trim();
    if (!title || !text) {
      showToast('من فضلك اكتب العنوان والنص');
      return;
    }
    if (!Array.isArray(state.customKnowledge)) state.customKnowledge = [];
    state.customKnowledge.unshift({
      id: 'ck_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      cat, title, text, explain, src: cat === 'hadith' ? explain : ''
    });
    saveState();
    if (titleEl) titleEl.value = '';
    if (textEl) textEl.value = '';
    if (extraEl) extraEl.value = '';
    renderParentKnowledgeList();
    showToast('تمت الإضافة إلى كنوز المعرفة! ✅');
  }

  function deleteParentKnowledge(id) {
    if (!confirm('هل تريد حذف هذا العنصر؟')) return;
    state.customKnowledge = (state.customKnowledge || []).filter(x => x.id !== id);
    saveState();
    renderParentKnowledgeList();
    showToast('تم الحذف');
  }

  function renderNasheedScreen() {
    const box = document.getElementById('nasheed-list');
    if (!box) return;
    box.innerHTML = (D.nasheeds || []).map((n, i) => {
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(n.query || n.title)}`;
      return `
      <div class="nasheed-row">
        <div style="display:flex; align-items:center; gap:10px; min-width:0;">
          <span style="font-size:28px; flex-shrink:0;">${n.icon}</span>
          <div style="min-width:0;">
            <div style="font-weight:800; font-size:14.5px; color:var(--text);">${toAr(i + 1)}. ${esc(n.title)}</div>
            <div style="font-size:12px; color:var(--muted);">${esc(n.desc)}</div>
          </div>
        </div>
        <a class="nasheed-play-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">▶ استمع</a>
      </div>`;
    }).join('');
  }

  // 9) الوضوء والأخلاق والمناسبات
  function renderInfoScreen() {
    document.getElementById('wudu-list').innerHTML = D.wuduSteps.map((s, i) =>
      `<div class="kid-card" style="padding:10px 12px; display:flex; gap:10px; align-items:center;">
        <span style="min-width:28px; height:28px; border-radius:50%; background:var(--emerald); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:13px;">${toAr(i + 1)}</span>
        <span style="font-size:14px; font-weight:700;">${esc(s)}</span>
      </div>`
    ).join('');

    document.getElementById('manners-list').innerHTML = D.manners.map(m =>
      `<div class="kid-card">
        <div style="font-weight:800; font-size:15px;">${m.icon} ${esc(m.title)}</div>
        <div style="font-size:13px; color:var(--muted); margin-top:3px;">${esc(m.desc)}</div>
      </div>`
    ).join('');

    document.getElementById('events-list').innerHTML = D.events.map(ev =>
      `<div class="kid-card">
        <div style="font-weight:800; font-size:15px;">${ev.icon} ${esc(ev.name)}</div>
        <div style="font-size:13px; color:var(--muted); margin-top:3px;">${esc(ev.desc)}</div>
      </div>`
    ).join('');
  }

  // 9ب) الحروف العربية والكلمات
  function safeHttpUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    try {
      const u = new URL(raw);
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
    } catch (e) {
      return '';
    }
  }

  function speakLang(text, lang = 'ar-SA') {
    if (!('speechSynthesis' in window)) {
      showToast('جهازك لا يدعم النطق الصوتي التلقائي');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text || ''));
      utter.lang = lang;
      utter.rate = 0.85;
      window.speechSynthesis.speak(utter);
    } catch (e) {
      showToast('تعذّر تشغيل النطق الآن');
    }
  }

  function speakArabic(text) {
    speakLang(text, 'ar-SA');
  }

  // فروع هيّا بنا نتعلّم (الإنجليزية، الأرقام، الألوان، الأشكال، الفواكه، الحيوانات)
  function openLearnTopic(topic) {
    activeLearnTopic = topic;
    showScreen('learn-topic-screen');
    renderLearnTopic(topic);
  }

  function renderLearnTopic(topic) {
    const titleEl = document.getElementById('learn-topic-title');
    const body = document.getElementById('learn-topic-body');
    if (!body || !titleEl) return;

    const titles = {
      en_letters: 'الحروف الإنجليزية (A–Z)',
      ar_numbers: 'الأرقام العربية (١–١٠)',
      en_numbers: 'الأرقام الإنجليزية (1–10)',
      colors: 'الألوان',
      shapes: 'الأشكال',
      fruits: 'الفواكه',
      animals: 'الحيوانات'
    };
    titleEl.textContent = titles[topic] || 'هيّا بنا نتعلّم';

    if (topic === 'en_letters') {
      const doneCount = Object.keys(state.enLettersDone || {}).filter(k => state.enLettersDone[k]).length;
      const pct = Math.round((doneCount / D.enLetters.length) * 100);
      const cur = D.enLetters[currentEnLetterIdx];
      const songUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent('letter ' + cur.ch + ' song for kids')}`;
      const cartoonUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent('learn letter ' + cur.ch + ' phonics for kids')}`;
      const isDone = !!(state.enLettersDone && state.enLettersDone[cur.ch]);
      body.innerHTML = `
        <div class="letters-progress">
          <span>تعلّمت ${toAr(doneCount)} من ${toAr(D.enLetters.length)} حرفاً</span>
          <span>${toAr(pct)}%</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="en-letters-grid">
          ${D.enLetters.map((l, i) => `
            <button type="button"
              class="letter-tile ${i === currentEnLetterIdx ? 'active' : ''} ${state.enLettersDone && state.enLettersDone[l.ch] ? 'done' : ''}"
              style="--letter-color:${l.color}; font-family:'Cairo',sans-serif;"
              onclick="KidsApp.selectEnLetter(${i})">${esc(l.ch)}</button>
          `).join('')}
        </div>
        <div class="kid-card letter-stage" style="--letter-color:${cur.color};">
          <div class="letter-name-tag">Letter ${esc(cur.ch)} (${esc(cur.lower)}) — اضغط لسماع النطق 🔊</div>
          <div class="letter-hero-row">
            <button type="button" class="letter-giant" style="font-family:'Cairo',sans-serif;" onclick="KidsApp.speakLang('${esc(cur.ch)}', 'en-US')">${esc(cur.ch)}${esc(cur.lower)}</button>
            <div class="letter-word-box" onclick="KidsApp.speakLang('${esc(cur.word)}', 'en-US')">
              <span class="letter-emoji">${cur.emoji}</span>
              <span class="letter-main-word" style="font-family:'Cairo',sans-serif; direction:ltr;">${esc(cur.word)}</span>
              <span style="font-size:13px; color:var(--muted); font-weight:700;">${esc(cur.ar)}</span>
            </div>
          </div>
          <div class="media-btn-row">
            <a class="media-link nasheed" href="${esc(songUrl)}" target="_blank" rel="noopener noreferrer">🎵 أنشودة الحرف</a>
            <a class="media-link cartoon" href="${esc(cartoonUrl)}" target="_blank" rel="noopener noreferrer">🎬 كرتون الحرف</a>
          </div>
          <button type="button" class="big-btn gold" onclick="KidsApp.markEnLetterDone()">
            ${isDone ? 'أحسنت! تعلّمت هذا الحرف ⭐' : 'تعلّمت الحرف! ⭐'}
          </button>
          <div class="btn-row">
            <button type="button" class="big-btn soft" onclick="KidsApp.stepEnLetter(-1)">السابق</button>
            <button type="button" class="big-btn soft" onclick="KidsApp.stepEnLetter(1)">الحرف التالي</button>
          </div>
        </div>
      `;
      return;
    }

    if (topic === 'ar_numbers' || topic === 'en_numbers') {
      const list = topic === 'ar_numbers' ? D.arNumbers : D.enNumbers;
      const lang = topic === 'ar_numbers' ? 'ar-SA' : 'en-US';
      body.innerHTML = `<div class="learn-cards-grid">` + list.map(item => `
        <button type="button" class="learn-item-card" style="border-top:5px solid ${item.color};" onclick="KidsApp.speakLang('${esc(item.name)}', '${lang}')">
          <div class="num-big" style="color:${item.color};">${esc(item.sym)}</div>
          <div class="${topic === 'ar_numbers' ? 'learn-ar' : 'learn-en'}" style="font-size:19px;">${esc(item.name)}</div>
          <div class="count-dots">${item.icon.repeat(item.n)}</div>
        </button>
      `).join('') + `</div>`;
      return;
    }

    if (topic === 'colors') {
      body.innerHTML = `<div class="learn-cards-grid">` + D.colors.map(c => `
        <div class="learn-item-card" onclick="KidsApp.speakLang('${esc(c.ar)}', 'ar-SA')">
          <div class="color-swatch" style="background:${c.hex}; border:3px solid ${c.border || 'rgba(0,0,0,0.08)'};"></div>
          <div class="learn-ar">${esc(c.ar)}</div>
          <div class="learn-en">${c.emoji} ${esc(c.en)}</div>
          <div class="lang-btn-row">
            <button type="button" class="mini-say-btn" onclick="event.stopPropagation(); KidsApp.speakLang('${esc(c.ar)}', 'ar-SA')">🔊 عربي</button>
            <button type="button" class="mini-say-btn" onclick="event.stopPropagation(); KidsApp.speakLang('${esc(c.en)}', 'en-US')">🔊 EN</button>
          </div>
        </div>
      `).join('') + `</div>`;
      return;
    }

    if (topic === 'shapes') {
      body.innerHTML = `<div class="learn-cards-grid">` + D.shapes.map(s => `
        <div class="learn-item-card" onclick="KidsApp.speakLang('${esc(s.ar)}', 'ar-SA')">
          <div class="shape-svg-wrap"><svg viewBox="0 0 80 80" width="70" height="70" fill="${s.color}">${s.svg}</svg></div>
          <div class="learn-ar">${esc(s.ar)}</div>
          <div class="learn-en">${esc(s.en)}</div>
          <div class="lang-btn-row">
            <button type="button" class="mini-say-btn" onclick="event.stopPropagation(); KidsApp.speakLang('${esc(s.ar)}', 'ar-SA')">🔊 عربي</button>
            <button type="button" class="mini-say-btn" onclick="event.stopPropagation(); KidsApp.speakLang('${esc(s.en)}', 'en-US')">🔊 EN</button>
          </div>
        </div>
      `).join('') + `</div>`;
      return;
    }

    if (topic === 'fruits') {
      body.innerHTML = `<div class="learn-cards-grid">` + D.fruits.map(it => `
        <div class="learn-item-card" onclick="KidsApp.speakLang('${esc(it.ar)}', 'ar-SA')">
          <div class="learn-emoji">${it.emoji}</div>
          <div class="learn-ar">${esc(it.ar)}</div>
          <div class="learn-en">${esc(it.en)}</div>
          <div class="lang-btn-row">
            <button type="button" class="mini-say-btn" onclick="event.stopPropagation(); KidsApp.speakLang('${esc(it.ar)}', 'ar-SA')">🔊 عربي</button>
            <button type="button" class="mini-say-btn" onclick="event.stopPropagation(); KidsApp.speakLang('${esc(it.en)}', 'en-US')">🔊 EN</button>
          </div>
        </div>
      `).join('') + `</div>`;
      return;
    }

    if (topic === 'animals') {
      body.innerHTML = `
        <div style="font-size:12.5px; color:var(--muted); text-align:center; margin-bottom:10px; font-weight:700;">
          اضغط على صورة أي حيوان أو طائر ليصدر صوته فوراً 🔊 (${toAr(D.animals.length)} حيوان وطائر)
        </div>
        <div class="learn-cards-grid">` + D.animals.map(it => `
          <div class="learn-item-card" onclick="KidsApp.playAnimalSound('${esc(it.sound)}', '${esc(it.ar)}', '${esc(it.soundName)}')">
            <div class="animal-card-visual" style="background:${it.bg || '#E0F2FE'};">
              <div style="font-size:56px; line-height:1.1;">${it.emoji}</div>
              <span class="animal-habitat-tag">${esc(it.habitat)} • ${esc(it.soundName)}</span>
            </div>
            <div class="learn-ar" style="margin-top:4px;">${esc(it.ar)}</div>
            <div class="learn-en">${esc(it.en)}</div>
            <button type="button" class="sound-play-btn" onclick="event.stopPropagation(); KidsApp.playAnimalSound('${esc(it.sound)}', '${esc(it.ar)}', '${esc(it.soundName)}')">▶ صوت ${esc(it.ar)}</button>
            <div class="lang-btn-row">
              <button type="button" class="mini-say-btn" onclick="event.stopPropagation(); KidsApp.speakLang('${esc(it.ar)}', 'ar-SA')">🔊 عربي</button>
              <button type="button" class="mini-say-btn" onclick="event.stopPropagation(); KidsApp.speakLang('${esc(it.en)}', 'en-US')">🔊 EN</button>
            </div>
          </div>
        `).join('') + `</div>`;
    }
  }

  function selectEnLetter(i) {
    currentEnLetterIdx = i;
    renderLearnTopic('en_letters');
    const cur = D.enLetters[i];
    if (cur) speakLang(cur.ch, 'en-US');
  }

  function stepEnLetter(delta) {
    currentEnLetterIdx = (currentEnLetterIdx + delta + D.enLetters.length) % D.enLetters.length;
    renderLearnTopic('en_letters');
  }

  function markEnLetterDone() {
    const cur = D.enLetters[currentEnLetterIdx];
    if (!cur) return;
    if (!state.enLettersDone) state.enLettersDone = {};
    if (!state.enLettersDone[cur.ch]) {
      state.enLettersDone[cur.ch] = true;
      addStars(1, `تعلّمت حرف ${cur.ch}`);
    } else {
      showToast(`ممتاز يا بطل! تعرف حرف ${cur.ch} جيداً 🌟`);
    }
    renderLearnTopic('en_letters');
  }

  function renderLettersScreen() {
    const doneCount = Object.keys(state.lettersDone || {}).filter(k => state.lettersDone[k]).length;
    const pct = Math.round((doneCount / D.letters.length) * 100);
    document.getElementById('letters-progress-wrap').innerHTML = `
      <div class="letters-progress">
        <span>تعلّمت ${toAr(doneCount)} من ${toAr(D.letters.length)} حرفاً</span>
        <span>${toAr(pct)}%</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    `;

    document.getElementById('letters-grid').innerHTML = D.letters.map((l, i) => `
      <button type="button"
        class="letter-tile ${i === currentLetterIdx ? 'active' : ''} ${state.lettersDone[l.ch] ? 'done' : ''}"
        style="--letter-color:${l.color};"
        onclick="KidsApp.selectLetter(${i})">${esc(l.ch)}</button>
    `).join('');

    const cur = D.letters[currentLetterIdx];
    const custom = (state.letterLinks && state.letterLinks[cur.ch]) || {};
    const nasheedUrl = safeHttpUrl(custom.nasheed) || `https://www.youtube.com/results?search_query=${encodeURIComponent(cur.nasheedQuery)}`;
    const cartoonUrl = safeHttpUrl(custom.cartoon) || `https://www.youtube.com/results?search_query=${encodeURIComponent(cur.cartoonQuery)}`;
    const isDone = !!state.lettersDone[cur.ch];

    document.getElementById('letter-stage').style.setProperty('--letter-color', cur.color);
    document.getElementById('letter-stage').innerHTML = `
      <div class="letter-name-tag">حرف ${esc(cur.name)} — اضغط على الحرف أو الكلمة لسماع النطق 🔊</div>
      <div class="letter-hero-row">
        <button type="button" class="letter-giant" onclick="KidsApp.speakArabic('${esc(cur.name)}')">${esc(cur.ch)}</button>
        <div class="letter-word-box" onclick="KidsApp.speakArabic('${esc(cur.word)}')">
          <span class="letter-emoji">${cur.emoji}</span>
          <span class="letter-main-word">${esc(cur.word)}</span>
        </div>
      </div>
      <div class="harakat-row">
        ${cur.harakat.map(h =>
          `<button type="button" class="haraka-btn" onclick="KidsApp.speakArabic('${esc(h)}')">${esc(h)}</button>`
        ).join('')}
      </div>
      <div class="extra-words-row">
        ${cur.extras.map(ex =>
          `<button type="button" class="word-chip" onclick="KidsApp.speakArabic('${esc(ex.w)}')"><span>${ex.e}</span><span>${esc(ex.w)}</span></button>`
        ).join('')}
      </div>
      <div class="media-btn-row">
        <a class="media-link nasheed" href="${esc(nasheedUrl)}" target="_blank" rel="noopener noreferrer">🎵 أنشودة الحرف</a>
        <a class="media-link cartoon" href="${esc(cartoonUrl)}" target="_blank" rel="noopener noreferrer">🎬 كرتون الحرف</a>
      </div>
      <div style="font-size:11.5px; color:var(--muted); margin-bottom:8px;">
        ${(custom.nasheed || custom.cartoon) ? 'يفتح الرابط المخصص الذي أضافه ولي الأمر.' : 'يفتح يوتيوب في تبويب جديد (يحتاج إنترنت وإشراف ولي الأمر).'}
      </div>
      <button type="button" class="big-btn gold" onclick="KidsApp.markLetterDone()">
        ${isDone ? 'أحسنت! تعلّمت هذا الحرف ⭐' : 'تعلّمت الحرف! ⭐'}
      </button>
      <div class="btn-row">
        <button type="button" class="big-btn soft" onclick="KidsApp.stepLetter(-1)">السابق</button>
        <button type="button" class="big-btn soft" onclick="KidsApp.stepLetter(1)">الحرف التالي</button>
      </div>
    `;
  }

  function selectLetter(i) {
    currentLetterIdx = i;
    renderLettersScreen();
    const cur = D.letters[i];
    if (cur) speakArabic(cur.name);
  }

  function stepLetter(delta) {
    currentLetterIdx = (currentLetterIdx + delta + D.letters.length) % D.letters.length;
    renderLettersScreen();
  }

  function markLetterDone() {
    const cur = D.letters[currentLetterIdx];
    if (!cur) return;
    if (!state.lettersDone) state.lettersDone = {};
    if (!state.lettersDone[cur.ch]) {
      state.lettersDone[cur.ch] = true;
      addStars(1, `تعلّمت حرف ${cur.name}`);
    } else {
      showToast(`ممتاز يا بطل! تعرف حرف ${cur.name} جيداً 🌟`);
    }
    renderLettersScreen();
  }

  // 9ج) المسابقات التحفيزية
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderQuizHome() {
    quizState = null;
    const body = document.getElementById('quiz-body');
    const best = state.quizBestScore || 0;
    const done = state.quizzesCompleted || 0;
    body.innerHTML = `
      <div class="welcome-card">
        <div>
          <h2>جاهز للتحدي يا بطل؟</h2>
          <p>أكملت ${toAr(done)} ${done === 1 ? 'مسابقة' : 'مسابقات'} • أفضل نتيجة: ${toAr(best)}/٦</p>
        </div>
        <div class="welcome-emoji">🏆</div>
      </div>
      <div class="hub-grid">
        <button type="button" class="hub-card" style="--tint:#FFE4E6;" onclick="KidsApp.startQuiz('letters')">
          <span class="hub-ico">🔤</span>
          <span class="hub-name">الحروف والكلمات</span>
          <span class="hub-desc">٦ أسئلة سريعة</span>
        </button>
        <button type="button" class="hub-card" style="--tint:#EAF5EF;" onclick="KidsApp.startQuiz('quran')">
          <span class="hub-ico">📖</span>
          <span class="hub-name">القرآن والقصص</span>
          <span class="hub-desc">٦ أسئلة ممتعة</span>
        </button>
        <button type="button" class="hub-card" style="--tint:#E0F2FE;" onclick="KidsApp.startQuiz('ibadat')">
          <span class="hub-ico">🕌</span>
          <span class="hub-name">الصلاة والأخلاق</span>
          <span class="hub-desc">٦ أسئلة مفيدة</span>
        </button>
        <button type="button" class="hub-card" style="--tint:#FEF3C7;" onclick="KidsApp.startQuiz('mixed')">
          <span class="hub-ico">🌟</span>
          <span class="hub-name">التحدي الشامل</span>
          <span class="hub-desc">من كل الأقسام</span>
        </button>
      </div>
    `;
  }

  function startQuiz(cat) {
    const titles = {
      letters: 'مسابقة الحروف والكلمات',
      quran: 'مسابقة القرآن والقصص',
      ibadat: 'مسابقة الصلاة والوضوء والأخلاق',
      mixed: 'التحدي الشامل للأبطال'
    };
    const pool = cat === 'mixed' ? D.quizzes : D.quizzes.filter(x => x.cat === cat);
    const items = shuffle(pool).slice(0, Math.min(6, pool.length)).map(item => {
      const indexed = item.opts.map((text, idx) => ({ text, ok: idx === item.ans }));
      const mixedOpts = shuffle(indexed);
      return { q: item.q, opts: mixedOpts.map(o => o.text), ans: mixedOpts.findIndex(o => o.ok) };
    });
    quizState = { cat, title: titles[cat] || 'مسابقة', items, idx: 0, score: 0, streak: 0, bestStreak: 0, locked: false, triedWrong: false };
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const body = document.getElementById('quiz-body');
    if (!quizState) return renderQuizHome();
    if (quizState.idx >= quizState.items.length) return renderQuizResult();

    const cur = quizState.items[quizState.idx];
    const total = quizState.items.length;
    const pct = Math.round(((quizState.idx) / total) * 100);
    body.innerHTML = `
      <div class="kid-card">
        <div class="quiz-hud">
          <span>${esc(quizState.title)} (${toAr(quizState.idx + 1)}/${toAr(total)})</span>
          <span class="streak-pill">🔥 ${toAr(quizState.streak)} متتالية</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="quiz-question-text">${esc(cur.q)}</div>
        <div id="quiz-options">
          ${cur.opts.map((opt, i) =>
            `<button type="button" class="quiz-opt" onclick="KidsApp.answerQuiz(${i}, this)">${esc(opt)}</button>`
          ).join('')}
        </div>
        <div id="quiz-next-wrap" class="btn-row" style="display:none; margin-top:12px;">
          <button type="button" class="big-btn gold" onclick="KidsApp.nextQuizQuestion()">${quizState.idx + 1 < total ? 'السؤال التالي ➔' : 'شوف النتيجة! 🏆'}</button>
        </div>
      </div>
      <button type="button" class="big-btn soft" onclick="KidsApp.renderQuizHome()">اختيار مسابقة أخرى</button>
    `;
  }

  function answerQuiz(picked, btn) {
    if (!quizState || quizState.locked) return;
    const cur = quizState.items[quizState.idx];
    const cheers = ['رائع جداً يا بطل! 🌟', 'ممتاز! إجابة ذكية 🎉', 'أحسنت يا نجم براعم الإيمان ⭐', 'برافو عليك! 👏'];
    if (picked === cur.ans) {
      btn.classList.add('right');
      quizState.locked = true;
      if (!quizState.triedWrong) {
        quizState.score++;
        quizState.streak++;
        if (quizState.streak > quizState.bestStreak) quizState.bestStreak = quizState.streak;
      } else {
        quizState.streak = 0;
      }
      showToast(cheers[Math.floor(Math.random() * cheers.length)]);
      const nextWrap = document.getElementById('quiz-next-wrap');
      if (nextWrap) nextWrap.style.display = 'flex';
    } else {
      btn.classList.add('wrong');
      btn.disabled = true;
      quizState.triedWrong = true;
      quizState.streak = 0;
      showToast('اقتربت يا بطل! جرّب إجابة أخرى 😊');
    }
  }

  function nextQuizQuestion() {
    if (!quizState) return;
    quizState.idx++;
    quizState.locked = false;
    quizState.triedWrong = false;
    renderQuizQuestion();
  }

  function renderQuizResult() {
    const body = document.getElementById('quiz-body');
    const score = quizState.score;
    const total = quizState.items.length;
    const bonus = score >= 5 ? 5 : (score >= 3 ? 3 : 2);
    state.quizzesCompleted = (state.quizzesCompleted || 0) + 1;
    if (score > (state.quizBestScore || 0)) state.quizBestScore = score;
    addStars(bonus, 'أتممت المسابقة!');
    const cat = quizState.cat;
    body.innerHTML = `
      <div class="kid-card quiz-celebration">
        <div style="font-size:48px;">${score === total ? '👑' : (score >= 4 ? '🏆' : '🌟')}</div>
        <h3 style="margin:6px 0; color:var(--emerald); font-size:21px;">
          ${score === total ? 'نتيجة كاملة! أنت بطل خارق!' : 'أحسنت يا بطل! محاولة رائعة!'}
        </h3>
        <div style="font-size:17px; font-weight:800; margin:6px 0;">
          إجاباتك من أول محاولة: ${toAr(score)} من ${toAr(total)}
        </div>
        <div style="font-size:14px; color:var(--muted); margin-bottom:10px;">
          أطول سلسلة صحيحة: ${toAr(quizState.bestStreak)} 🔥 • كسبت ${toAr(bonus)} نجوم ⭐
        </div>
        <div class="btn-row">
          <button type="button" class="big-btn gold" onclick="KidsApp.startQuiz('${cat}')">العب جولة جديدة 🔄</button>
          <button type="button" class="big-btn soft" onclick="KidsApp.renderQuizHome()">كل المسابقات</button>
        </div>
      </div>
    `;
  }

  // أصوات تقريبية ممتعة للحيوانات تعمل أوفلاين فوراً بدون إنترنت
  let _audioCtx = null;
  function getCtx() {
    if (!_audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) _audioCtx = new AC();
    }
    if (_audioCtx && _audioCtx.state === 'suspended') {
      _audioCtx.resume().catch(() => {});
    }
    return _audioCtx;
  }

  function tone(ctx, f1, f2, dur, type, vol, delay) {
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(f1, t0);
    if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + dur);
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.18, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playAnimalSound(key, arName, soundName) {
    const ctx = getCtx();
    if (!ctx) {
      speakLang(arName, 'ar-SA');
      return;
    }
    showToast(`🔊 ${arName} — صوته: ${soundName}`);
    switch (key) {
      case 'lion': case 'bear':
        tone(ctx, 130, 68, 0.55, 'sawtooth', 0.16, 0);
        tone(ctx, 105, 58, 0.4, 'sawtooth', 0.12, 0.25);
        break;
      case 'cat':
        tone(ctx, 560, 820, 0.22, 'triangle', 0.16, 0);
        tone(ctx, 820, 440, 0.35, 'triangle', 0.14, 0.2);
        break;
      case 'dog':
        tone(ctx, 320, 170, 0.14, 'square', 0.11, 0);
        tone(ctx, 340, 160, 0.15, 'square', 0.11, 0.22);
        break;
      case 'cow':
        tone(ctx, 165, 130, 0.7, 'sawtooth', 0.10, 0);
        break;
      case 'sheep':
        for (let i = 0; i < 4; i++) tone(ctx, 340 + (i % 2) * 35, 310, 0.11, 'triangle', 0.15, i * 0.11);
        break;
      case 'horse':
        tone(ctx, 520, 920, 0.25, 'sawtooth', 0.08, 0);
        tone(ctx, 880, 420, 0.38, 'sawtooth', 0.08, 0.22);
        break;
      case 'rooster':
        tone(ctx, 480, 740, 0.18, 'triangle', 0.14, 0);
        tone(ctx, 740, 620, 0.14, 'triangle', 0.14, 0.18);
        tone(ctx, 640, 920, 0.4, 'triangle', 0.15, 0.32);
        break;
      case 'chicken':
        for (let i = 0; i < 3; i++) tone(ctx, 460, 620, 0.09, 'triangle', 0.13, i * 0.15);
        break;
      case 'duck':
        tone(ctx, 420, 290, 0.16, 'sawtooth', 0.10, 0);
        tone(ctx, 410, 280, 0.18, 'sawtooth', 0.10, 0.24);
        break;
      case 'bird': case 'dove':
        tone(ctx, 1200, 1950, 0.12, 'sine', 0.14, 0);
        tone(ctx, 1800, 1150, 0.12, 'sine', 0.14, 0.14);
        tone(ctx, 1300, 2100, 0.14, 'sine', 0.12, 0.3);
        break;
      case 'owl':
        tone(ctx, 420, 340, 0.3, 'sine', 0.18, 0);
        tone(ctx, 390, 310, 0.36, 'sine', 0.16, 0.42);
        break;
      case 'bee':
        tone(ctx, 190, 210, 0.45, 'sawtooth', 0.06, 0);
        break;
      case 'frog':
        tone(ctx, 180, 260, 0.14, 'triangle', 0.16, 0);
        tone(ctx, 175, 250, 0.14, 'triangle', 0.16, 0.22);
        break;
      case 'elephant':
        tone(ctx, 320, 760, 0.35, 'sawtooth', 0.11, 0);
        tone(ctx, 760, 290, 0.4, 'sawtooth', 0.09, 0.34);
        break;
      case 'wolf':
        tone(ctx, 290, 620, 0.45, 'sine', 0.14, 0);
        tone(ctx, 620, 360, 0.45, 'sine', 0.12, 0.42);
        break;
      case 'monkey':
        for (let i = 0; i < 3; i++) tone(ctx, 680, 980, 0.11, 'sine', 0.14, i * 0.14);
        break;
      case 'crow':
        tone(ctx, 620, 380, 0.22, 'sawtooth', 0.09, 0);
        tone(ctx, 590, 360, 0.22, 'sawtooth', 0.09, 0.28);
        break;
      case 'dolphin':
        tone(ctx, 1400, 2400, 0.18, 'sine', 0.12, 0);
        tone(ctx, 2200, 1500, 0.18, 'sine', 0.12, 0.2);
        break;
      case 'water':
        tone(ctx, 420, 880, 0.12, 'sine', 0.12, 0);
        tone(ctx, 500, 1020, 0.12, 'sine', 0.10, 0.15);
        break;
      default:
        tone(ctx, 440, 660, 0.22, 'sine', 0.12, 0);
        break;
    }
  }

  // فروع اعرف دينك الستة
  function openDeenTopic(topic) {
    showScreen('deen-topic-screen');
    renderDeenTopic(topic);
  }

  function evidenceHtml(topic) {
    const ev = D.deenEvidence && D.deenEvidence[topic];
    if (!ev) return '';
    return `
      <div class="evidence-card">
        <div class="evidence-badge">${esc(ev.badge)}</div>
        <div class="evidence-text">${esc(ev.text)}</div>
        <div class="evidence-src">${esc(ev.src)}</div>
      </div>
    `;
  }

  function renderDeenTopic(topic) {
    const titleEl = document.getElementById('deen-topic-title');
    const body = document.getElementById('deen-topic-body');
    if (!titleEl || !body) return;

    if (topic === 'islam') {
      titleEl.textContent = 'أركان الإسلام الخمسة';
      body.innerHTML = evidenceHtml('islam') + D.islamPillars.map(p => `
        <div class="pillar-card">
          <div class="pillar-num">${p.num}</div>
          <div>
            <div class="pillar-title">${p.icon} ${esc(p.title)}</div>
            <div style="font-size:13.5px; color:var(--muted); line-height:1.6;">${esc(p.desc)}</div>
          </div>
        </div>
      `).join('') + `<button type="button" class="big-btn gold" onclick="KidsApp.addStars(2, 'تعلّمت أركان الإسلام!')">أحفظ أركان الإسلام ⭐</button>`;
      return;
    }

    if (topic === 'iman') {
      titleEl.textContent = 'أركان الإيمان الستة';
      body.innerHTML = evidenceHtml('iman') + D.imanPillars.map(p => `
        <div class="pillar-card" style="border-right-color:#F59E0B;">
          <div class="pillar-num" style="background:linear-gradient(135deg,#F59E0B,#FACC15); color:#241900;">${p.num}</div>
          <div>
            <div class="pillar-title">${p.icon} ${esc(p.title)}</div>
            <div style="font-size:13.5px; color:var(--muted); line-height:1.6;">${esc(p.desc)}</div>
          </div>
        </div>
      `).join('') + `<button type="button" class="big-btn gold" onclick="KidsApp.addStars(2, 'تعلّمت أركان الإيمان!')">أحفظ أركان الإيمان ⭐</button>`;
      return;
    }

    if (topic === 'wudu') {
      titleEl.textContent = 'تعلّم الوضوء';
      body.innerHTML = evidenceHtml('wudu') + `
        <div class="guide-poster-wrap">
          <img src="images/guide-wudu.jpg" alt="خطوات الوضوء المصوّرة للأطفال" class="guide-poster">
          <div class="guide-poster-cap">💧 خطوات الوضوء الصحيحة بالصور خطوة بخطوة</div>
        </div>
      ` + D.wuduSteps.map((s, i) => `
        <div class="pillar-card" style="border-right-color:#0EA5E9;">
          <div class="pillar-num">${toAr(i + 1)}</div>
          <div style="font-weight:700; font-size:14.5px; align-self:center;">${esc(s)}</div>
        </div>
      `).join('') + `
        <div class="kid-card" style="text-align:center; border-color:var(--gold); background:var(--gold-soft);">
          <div style="font-weight:800; color:var(--emerald); margin-bottom:4px;">🤲 دعاء بعد الوضوء</div>
          <div style="font-family:'Amiri',serif; font-size:21px; line-height:1.8;">${esc(D.wuduDua)}</div>
        </div>
        <button type="button" class="big-btn gold" onclick="KidsApp.addStars(2, 'أحسنت! تعلّمت الوضوء')">تعلّمت الوضوء! ⭐</button>
      `;
      return;
    }

    if (topic === 'prayer') {
      titleEl.textContent = 'تعلّم الصلاة';
      body.innerHTML = evidenceHtml('prayer') + `
        <div class="guide-poster-wrap">
          <img src="images/guide-prayer.jpg" alt="خطوات الصلاة المصوّرة للأطفال" class="guide-poster">
          <div class="guide-poster-cap">🕌 خطوات الصلاة الصحيحة بالصور خطوة بخطوة</div>
        </div>
        <button type="button" class="big-btn" style="margin-bottom:12px;" onclick="KidsApp.showScreen('prayer-screen')">🕌 افتح لوحة تلوين الصلوات الخمس</button>
        <div class="kid-card" style="font-size:13.5px; line-height:1.8; text-align:center; font-weight:700;">
          عدد الركعات: الفجر <b>٢</b> • الظهر <b>٤</b> • العصر <b>٤</b> • المغرب <b>٣</b> • العشاء <b>٤</b>
        </div>
      ` + D.prayerSteps.map(p => `
        <div class="pillar-card">
          <div class="pillar-num">${p.step}</div>
          <div>
            <div class="pillar-title">${p.icon} ${esc(p.title)}</div>
            <div style="font-size:13.5px; color:var(--muted); line-height:1.6;">${esc(p.desc)}</div>
          </div>
        </div>
      `).join('') + `<button type="button" class="big-btn gold" onclick="KidsApp.addStars(2, 'تعلّمت الصلاة!')">تعلّمت كيف أصلي ⭐</button>`;
      return;
    }

    if (topic === 'manners') {
      titleEl.textContent = 'أخلاق المسلم';
      body.innerHTML = evidenceHtml('manners') + D.manners.map(m => `
        <div class="kid-card" style="border-right:6px solid #10B981;">
          <div style="font-weight:800; font-size:16px; color:var(--emerald);">${m.icon} ${esc(m.title)}</div>
          <div style="font-size:13.5px; color:var(--muted); margin-top:4px; line-height:1.7;">${esc(m.desc)}</div>
        </div>
      `).join('') + `<button type="button" class="big-btn gold" onclick="KidsApp.addStars(2, 'أخلاقك جميلة يا بطل!')">ألتزم بأخلاق المسلم ⭐</button>`;
      return;
    }

    if (topic === 'events') {
      titleEl.textContent = 'الأعياد والمناسبات';
      body.innerHTML = evidenceHtml('events') + D.events.map(ev => `
        <div class="kid-card" style="border-right:6px solid #F59E0B;">
          <div style="font-weight:800; font-size:16px; color:var(--emerald);">${ev.icon} ${esc(ev.name)}</div>
          <div style="font-size:13.5px; color:var(--muted); margin-top:4px; line-height:1.7;">${esc(ev.desc)}</div>
        </div>
      `).join('');
    }
  }


  // --- قسم المسابقات بجائزة من ولي الأمر ---
  let ctIdx = 0;
  let ctScore = 0;
  let ctLocked = false;

  function getContestData() {
    if (!state.parentContest) {
      state.parentContest = {
        title: 'مسابقة براعم الإيمان',
        prize: 'قطعة شوكولاتة أو هدية من بابا وماما 🍫',
        questions: [],
        wins: 0
      };
    }
    return state.parentContest;
  }

  function renderContestScreen() {
    const body = document.getElementById('contest-body');
    if (!body) return;
    const c = getContestData();
    const qs = c.questions || [];
    if (!qs.length) {
      body.innerHTML = `
        <div class="kid-card" style="text-align:center;">
          <div style="font-size:48px;">🏆</div>
          <h3 style="margin:6px 0; color:var(--emerald);">لا توجد مسابقة جاهزة بعد</h3>
          <p style="font-size:13.5px; color:var(--muted); margin:0;">يمكن لولي الأمر الدخول إلى ركن ولي الأمر 🔒 لإضافة أسئلة المسابقة (٥ أو ١٠ أسئلة) وتحديد الجائزة التي سيربحها الطفل!</p>
        </div>`;
      return;
    }

    if (ctIdx >= qs.length) {
      const pct = Math.round((ctScore / qs.length) * 100);
      const won = pct >= 70;
      if (won) {
        c.wins = (c.wins || 0) + 1;
        saveState();
      }
      body.innerHTML = `
        <div class="kid-card" style="text-align:center;">
          <div style="font-size:60px;">${won ? '🏆🎉' : '💪😊'}</div>
          <h3 style="margin:6px 0; color:var(--emerald);">${esc(c.title)}</h3>
          <div style="font-size:18px; font-weight:800; margin:6px 0;">نتيجتك: ${toAr(ctScore)} من ${toAr(qs.length)} (${toAr(pct)}%)</div>
          ${won ? `<div class="prize-banner">🎉 مبروك يا بطل! ربحت جائزتك من بابا وماما:<br><span style="font-size:20px;">🎁 ${esc(c.prize)}</span></div>`
                : `<p style="font-size:13.5px; color:var(--muted);">قرّبت جداً من الجائزة! حاول مرة ثانية لتحصل على: <b>${esc(c.prize)}</b></p>`}
          <button type="button" class="big-btn" onclick="KidsApp.restartContest()">🔄 أعد المسابقة</button>
        </div>`;
      return;
    }

    const q = qs[ctIdx];
    ctLocked = false;
    body.innerHTML = `
      <div class="prize-banner">🏆 ${esc(c.title)}<br><span style="font-size:13px;">🎁 الجائزة: ${esc(c.prize)}</span></div>
      <div class="kid-card">
        <div style="font-size:12.5px; font-weight:800; color:var(--muted); text-align:center; margin-bottom:6px;">
          السؤال ${toAr(ctIdx + 1)} من ${toAr(qs.length)} • الإجابات الصحيحة: ${toAr(ctScore)}
        </div>
        <div style="font-size:18px; font-weight:800; text-align:center; margin:8px 0 12px;">${esc(q.q)}</div>
        ${(q.opts || []).map((opt, idx) =>
          `<button type="button" class="quiz-opt" onclick="KidsApp.answerContest(${idx}, ${q.ans}, this)">${esc(opt)}</button>`
        ).join('')}
        <div id="ct-next-wrap" style="display:none; margin-top:10px;">
          <button type="button" class="big-btn gold" onclick="KidsApp.nextContestQ()">${ctIdx === qs.length - 1 ? 'اعرض النتيجة والجائزة! 🏆' : 'السؤال التالي ➔'}</button>
        </div>
      </div>`;
  }

  function answerContest(picked, ans, btn) {
    if (ctLocked) return;
    ctLocked = true;
    const allBtns = document.querySelectorAll('#contest-body .quiz-opt');
    allBtns.forEach((b, i) => {
      b.disabled = true;
      if (i === ans) b.classList.add('right');
    });
    if (picked === ans) {
      ctScore++;
      addStars(1, 'إجابة صحيحة! ⭐');
    } else {
      btn.classList.add('wrong');
      showToast('الإجابة الصحيحة موضحة بالأخضر');
    }
    const nw = document.getElementById('ct-next-wrap');
    if (nw) nw.style.display = 'block';
  }

  function nextContestQ() {
    ctIdx++;
    renderContestScreen();
  }

  function restartContest() {
    ctIdx = 0;
    ctScore = 0;
    renderContestScreen();
  }

  function renderParentContestUI() {
    const c = getContestData();
    const tEl = document.getElementById('pc-title');
    const pEl = document.getElementById('pc-prize');
    const wEl = document.getElementById('pc-wins-box');
    const listEl = document.getElementById('pc-q-list');
    if (tEl && !tEl.value) tEl.value = c.title || '';
    if (pEl && !pEl.value) pEl.value = c.prize || '';
    if (wEl) wEl.textContent = `عدد الأسئلة الحالية: ${(c.questions || []).length} • مرات الفوز بالجائزة: ${c.wins || 0}`;
    if (listEl) {
      const qs = c.questions || [];
      if (!qs.length) {
        listEl.innerHTML = `<div style="font-size:12px; color:var(--muted); text-align:center;">لم تُضَف أسئلة للمسابقة بعد.</div>`;
      } else {
        listEl.innerHTML = qs.map((q, i) => `
          <div class="lib-item-row">
            <div class="lib-item-info">
              <div class="lib-item-title">${toAr(i + 1)}. ${esc(q.q)}</div>
              <div class="lib-item-meta">الإجابة الصحيحة: ${esc((q.opts || [])[q.ans] || '')}</div>
            </div>
            <div class="lib-item-actions">
              <button type="button" class="lib-mini-btn danger" onclick="KidsApp.deleteContestQuestion(${i})">حذف</button>
            </div>
          </div>
        `).join('');
      }
    }
  }

  function saveContestHeader() {
    const c = getContestData();
    const title = (document.getElementById('pc-title').value || '').trim();
    const prize = (document.getElementById('pc-prize').value || '').trim();
    if (!title || !prize) {
      showToast('اكتب اسم المسابقة والجائزة أولاً');
      return;
    }
    c.title = title;
    c.prize = prize;
    saveState();
    renderParentContestUI();
    showToast('تم حفظ اسم المسابقة والجائزة! 🏆');
  }

  function addContestQuestion() {
    const c = getContestData();
    const qEl = document.getElementById('pc-q');
    const o0El = document.getElementById('pc-o0');
    const o1El = document.getElementById('pc-o1');
    const o2El = document.getElementById('pc-o2');
    const ansEl = document.getElementById('pc-ans');
    const q = (qEl.value || '').trim();
    const opts = [(o0El.value || '').trim(), (o1El.value || '').trim(), (o2El.value || '').trim()];
    const ans = parseInt(ansEl.value || '0', 10) || 0;
    if (!q || opts.some(o => !o)) {
      showToast('اكتب السؤال والاختيارات الثلاثة');
      return;
    }
    if (!Array.isArray(c.questions)) c.questions = [];
    c.questions.push({ q, opts, ans });
    saveState();
    qEl.value = ''; o0El.value = ''; o1El.value = ''; o2El.value = '';
    renderParentContestUI();
    showToast('تمت إضافة السؤال للمسابقة! ✅');
  }

  function deleteContestQuestion(idx) {
    const c = getContestData();
    if (!confirm('حذف هذا السؤال من المسابقة؟')) return;
    c.questions.splice(idx, 1);
    saveState();
    renderParentContestUI();
    showToast('تم حذف السؤال');
  }


  // --- تخصيص الأيقونات وإضافة أقسام جديدة على الشاشة الرئيسية ---
  async function applyIconOverrides() {
    if (!window.ParentLib) return;
    const imgs = document.querySelectorAll('img[data-sec-img]');
    for (const img of imgs) {
      const sid = img.getAttribute('data-sec-img');
      const def = img.getAttribute('data-default-src');
      const url = await window.ParentLib.getImageBlobUrl('ico_' + sid);
      img.src = url || def;
    }
  }

  async function saveSectionIconOverride() {
    const sel = document.getElementById('p-icon-target');
    const fileEl = document.getElementById('p-icon-file');
    const file = fileEl && fileEl.files && fileEl.files[0];
    if (!sel || !file || !window.ParentLib) {
      showToast('اختر القسم وصورة الأيقونة الجديدة أولاً');
      return;
    }
    await window.ParentLib.saveImageByKey('ico_' + sel.value, file);
    fileEl.value = '';
    await applyIconOverrides();
    showToast('تم تغيير شكل الأيقونة بنجاح! 🖼️');
  }

  async function resetSectionIconOverride() {
    const sel = document.getElementById('p-icon-target');
    if (!sel || !window.ParentLib) return;
    await window.ParentLib.deleteImageByKey('ico_' + sel.value);
    await applyIconOverrides();
    showToast('تم استرجاع الأيقونة الأصلية');
  }

  async function renderCustomHomeSections() {
    const grid = document.getElementById('custom-sections-grid');
    if (!grid) return;
    const list = state.customSections || [];
    if (!list.length) { grid.innerHTML = ''; return; }
    const htmls = [];
    for (const sec of list) {
      if (window.ParentLib) window.ParentLib.registerCustomSection(sec);
      const url = window.ParentLib ? await window.ParentLib.getImageBlobUrl('csec_' + sec.id) : '';
      if (url) {
        htmls.push(`
          <button type="button" class="art-card" onclick="KidsApp.openCustomSection('${esc(sec.id)}')" aria-label="${esc(sec.name)}">
            <img src="${url}" alt="${esc(sec.name)}">
          </button>`);
      } else {
        htmls.push(`
          <button type="button" class="art-card" onclick="KidsApp.openCustomSection('${esc(sec.id)}')" aria-label="${esc(sec.name)}" style="background:none;">
            <div class="custom-sec-fallback">
              <span class="csf-ico">🌟</span>
              <span class="csf-name">${esc(sec.name)}</span>
            </div>
          </button>`);
      }
    }
    grid.innerHTML = htmls.join('');
  }

  function openCustomSection(secId) {
    const sec = (state.customSections || []).find(s => s.id === secId);
    if (!sec) return;
    const tEl = document.getElementById('custom-section-title');
    const dEl = document.getElementById('custom-section-desc');
    if (tEl) tEl.textContent = sec.name;
    if (dEl) {
      if (sec.desc) { dEl.textContent = sec.desc; dEl.style.display = 'block'; }
      else { dEl.style.display = 'none'; }
    }
    showScreen('custom-section-screen');
    if (window.ParentLib) window.ParentLib.renderSlot('lib-slot-custom-section', sec.id);
  }

  function renderParentCustomSectionsList() {
    const listEl = document.getElementById('p-csec-list');
    if (!listEl) return;
    const items = state.customSections || [];
    if (!items.length) {
      listEl.innerHTML = `<div style="font-size:12px; color:var(--muted); text-align:center;">لا توجد أقسام مضافة بعد.</div>`;
      return;
    }
    listEl.innerHTML = items.map(s => `
      <div class="lib-item-row">
        <div class="lib-item-info">
          <div class="lib-item-title">🌟 ${esc(s.name)}</div>
          ${s.desc ? `<div class="lib-item-meta">${esc(s.desc)}</div>` : ''}
        </div>
        <div class="lib-item-actions">
          <button type="button" class="lib-mini-btn danger" onclick="KidsApp.deleteCustomSection('${s.id}')">حذف</button>
        </div>
      </div>
    `).join('');
  }

  async function addCustomSection() {
    const nameEl = document.getElementById('p-csec-name');
    const descEl = document.getElementById('p-csec-desc');
    const iconEl = document.getElementById('p-csec-icon');
    const name = (nameEl ? nameEl.value : '').trim();
    const desc = (descEl ? descEl.value : '').trim();
    if (!name) {
      showToast('من فضلك اكتب اسم القسم الجديد');
      return;
    }
    if (!Array.isArray(state.customSections)) state.customSections = [];
    const sec = { id: 'csec_' + Date.now(), name, desc };
    state.customSections.push(sec);
    saveState();
    const file = iconEl && iconEl.files && iconEl.files[0];
    if (file && window.ParentLib) {
      await window.ParentLib.saveImageByKey('csec_' + sec.id, file);
    }
    if (nameEl) nameEl.value = '';
    if (descEl) descEl.value = '';
    if (iconEl) iconEl.value = '';
    if (window.ParentLib) window.ParentLib.registerCustomSection(sec);
    renderParentCustomSectionsList();
    await renderCustomHomeSections();
    if (window.OfflineSync) window.OfflineSync.maybeShowFirstLaunchBanner();
    showToast('تمت إضافة القسم الجديد على الشاشة الرئيسية! 🌟');
  }

  async function deleteCustomSection(secId) {
    if (!confirm('هل تريد حذف هذا القسم؟')) return;
    state.customSections = (state.customSections || []).filter(s => s.id !== secId);
    saveState();
    if (window.ParentLib) await window.ParentLib.deleteImageByKey('csec_' + secId);
    renderParentCustomSectionsList();
    await renderCustomHomeSections();
    showToast('تم حذف القسم');
  }

  function enterApp() {
    document.body.classList.remove('is-splash');
    showScreen('home-screen');
  }

  // 9د) ألغاز وألعاب: لغز الصورة والحرف الناقص
  function renderPuzzleGame() {
    const card = document.getElementById('puzzle-card');
    if (!card) return;
    puzzleLocked = false;
    const item = D.letters[Math.floor(Math.random() * D.letters.length)];
    const distractors = shuffle(D.letters.filter(x => x.ch !== item.ch)).slice(0, 2);
    const opts = shuffle([item.ch, distractors[0].ch, distractors[1].ch]);
    const rest = item.word.slice(1).replace(/^[\u064B-\u065F\u0670]+/, '');
    const maskedWord = '؟ ' + rest;
    puzzleCur = { item, opts, maskedWord };
    card.innerHTML = `
      <div style="text-align:center; font-weight:800; color:var(--emerald); font-size:15px;">🧩 لغز الصورة والحرف الناقص</div>
      <div class="puzzle-emoji-big">${item.emoji}</div>
      <div id="puzzle-word-display" style="text-align:center; font-family:'Amiri',serif; font-size:32px; font-weight:700; color:var(--text);">${esc(maskedWord)}</div>
      <div style="text-align:center; font-size:12.5px; color:var(--muted); margin-top:4px;">اختر الحرف الصحيح لتكمل الكلمة!</div>
      <div class="puzzle-options">
        ${opts.map(ch =>
          `<button type="button" class="puzzle-opt" onclick="KidsApp.answerPuzzle('${esc(ch)}', this)">${esc(ch)}</button>`
        ).join('')}
      </div>
      <div id="puzzle-next-wrap" style="display:none; margin-top:10px;">
        <button type="button" class="big-btn gold" onclick="KidsApp.nextPuzzle()">لغز جديد! 🎲</button>
      </div>
    `;
  }

  function answerPuzzle(picked, btn) {
    if (!puzzleCur || puzzleLocked) return;
    if (picked === puzzleCur.item.ch) {
      btn.classList.add('right');
      puzzleLocked = true;
      const wd = document.getElementById('puzzle-word-display');
      if (wd) wd.textContent = puzzleCur.item.word;
      speakArabic(puzzleCur.item.word);
      addStars(1, 'حلّيت اللغز يا ذكي');
      const nw = document.getElementById('puzzle-next-wrap');
      if (nw) nw.style.display = 'block';
    } else {
      btn.classList.add('wrong');
      btn.disabled = true;
      showToast('قريب جداً يا بطل! جرّب حرفاً آخر 😊');
    }
  }

  function nextPuzzle() {
    renderPuzzleGame();
  }

  // 10) الأوسمة والنجوم
  function renderBadgesScreen() {
    const lettersCount = Object.keys(state.lettersDone || {}).filter(k => state.lettersDone[k]).length;
    const quizzesCount = state.quizzesCompleted || 0;
    document.getElementById('badges-total').textContent = `مجموع نجومك: ${toAr(state.stars)} ⭐`;
    document.getElementById('badges-grid').innerHTML = D.badges.map(b => {
      let earned = false;
      let reqText = '';
      if (b.type === 'letters') {
        earned = lettersCount >= b.req;
        reqText = `تحتاج ${toAr(b.req)} حروف`;
      } else if (b.type === 'quizzes') {
        earned = quizzesCount >= b.req;
        reqText = b.req === 2 ? 'تحتاج مسابقتين' : `تحتاج ${toAr(b.req)} مسابقات`;
      } else {
        earned = state.stars >= b.req;
        reqText = `تحتاج ${toAr(b.req)} نجوم`;
      }
      return `<div class="badge-card ${earned ? 'earned' : ''}">
        <div class="badge-ico">${earned ? b.icon : '🔒'}</div>
        <div class="badge-name">${esc(b.name)}</div>
        <div class="badge-req">${earned ? 'مفتوح! أحسنت' : reqText}</div>
      </div>`;
    }).join('');
  }

  // 11) ركن ولي الأمر (محمي بسؤال حسابي)
  let forgotPinMode = false;

  function renderParentGate() {
    const gate = document.getElementById('parent-gate');
    if (!gate) return;
    const savedPin = state.parentPin || '';
    if (!savedPin) {
      gate.innerHTML = `
        <div style="font-size:38px; margin-bottom:4px;">🔐</div>
        <h3 style="margin:4px 0; color:var(--emerald);">إنشاء رقم سري لولي الأمر</h3>
        <p style="font-size:13px; color:var(--muted); margin:4px 0 8px;">اختر رقماً سرياً (٤ إلى ٦ أرقام) لحماية قسم ولي الأمر ومكتبة الملفات.</p>
        <input id="parent-pin-setup1" type="password" inputmode="numeric" maxlength="6" class="parent-input" placeholder="الرقم السري الجديد">
        <input id="parent-pin-setup2" type="password" inputmode="numeric" maxlength="6" class="parent-input" placeholder="أعد كتابة الرقم السري">
        <button type="button" class="big-btn" onclick="KidsApp.setupParentPin()">حفظ الرقم السري والدخول</button>
      `;
    } else if (forgotPinMode) {
      gate.innerHTML = `
        <div style="font-size:34px; margin-bottom:4px;">🔓</div>
        <h3 style="margin:4px 0; color:var(--emerald);">إعادة تعيين الرقم السري</h3>
        <p style="font-size:13px; color:var(--muted); margin:4px 0 6px;">للتأكد أنك ولي الأمر، احسب الناتج:</p>
        <div style="font-size:24px; font-weight:800; color:var(--emerald); margin-bottom:4px;">14 × 3 = ؟</div>
        <input id="parent-recovery-ans" type="number" class="parent-input" placeholder="اكتب الناتج">
        <input id="parent-recovery-pin" type="password" inputmode="numeric" maxlength="6" class="parent-input" placeholder="الرقم السري الجديد (٤ إلى ٦ أرقام)">
        <button type="button" class="big-btn" onclick="KidsApp.recoverParentPin()">إعادة التعيين والدخول</button>
        <button type="button" class="pin-forgot-btn" onclick="KidsApp.toggleForgotPin(false)">رجوع لإدخال الرقم السري</button>
      `;
    } else {
      gate.innerHTML = `
        <div style="font-size:38px; margin-bottom:4px;">🔒</div>
        <h3 style="margin:4px 0; color:var(--emerald);">ركن ولي الأمر محمي</h3>
        <p style="font-size:13px; color:var(--muted); margin:4px 0 8px;">أدخل الرقم السري للدخول إلى الإعدادات ومكتبة الملفات.</p>
        <input id="parent-pin-input" type="password" inputmode="numeric" maxlength="6" class="parent-input" placeholder="أدخل الرقم السري">
        <button type="button" class="big-btn" onclick="KidsApp.unlockParent()">دخول</button>
        <button type="button" class="pin-forgot-btn" onclick="KidsApp.toggleForgotPin(true)">نسيت الرقم السري؟</button>
      `;
    }
  }

  function renderParentScreen() {
    const gate = document.getElementById('parent-gate');
    const panel = document.getElementById('parent-panel');
    gate.style.display = parentUnlocked ? 'none' : 'block';
    panel.style.display = parentUnlocked ? 'block' : 'none';
    if (!parentUnlocked) {
      renderParentGate();
      return;
    }

    const todayPrayers = Object.values(state.prayersByDay[todayKey()] || {}).filter(Boolean).length;
    const todayTasks = Object.values(state.tasksByDay[todayKey()] || {}).filter(Boolean).length;
    const storiesCount = Object.keys(state.storiesDone).length;
    const lettersCount = Object.keys(state.lettersDone || {}).filter(k => state.lettersDone[k]).length;
    document.getElementById('parent-stats').innerHTML = `
      <div class="kid-card">⭐ إجمالي النجوم: <b>${toAr(state.stars)}</b></div>
      <div class="kid-card">🔤 الحروف المتعلَّمة: <b>${toAr(lettersCount)} من ${toAr(D.letters.length)}</b></div>
      <div class="kid-card">🎯 المسابقات المكتملة: <b>${toAr(state.quizzesCompleted || 0)}</b> (أفضل نتيجة: ${toAr(state.quizBestScore || 0)}/٦)</div>
      <div class="kid-card">🕌 صلوات اليوم المسجلة: <b>${toAr(todayPrayers)} من ٥</b></div>
      <div class="kid-card">✅ مهام اليوم المنجزة: <b>${toAr(todayTasks)} من ${toAr(getAllTasks().length)}</b></div>
      <div class="kid-card">📚 القصص المكتملة: <b>${toAr(storiesCount)} من ${toAr((D.storyCategories || []).reduce((acc, c) => acc + c.stories.length, 0))}</b></div>
      <div class="kid-card">📿 إجمالي التسبيحات: <b>${toAr(state.tasbeehCount)}</b></div>
    `;
    const sel = document.getElementById('parent-letter-select');
    if (sel && !sel.options.length) {
      sel.innerHTML = D.letters.map(l => `<option value="${esc(l.ch)}">${esc(l.ch)} — ${esc(l.name)}</option>`).join('');
    }
    loadParentLetterLink();
    if (window.ParentLib) window.ParentLib.populateParentUI();
  }

  function loadParentLetterLink() {
    const sel = document.getElementById('parent-letter-select');
    if (!sel) return;
    const ch = sel.value;
    const custom = (state.letterLinks && state.letterLinks[ch]) || {};
    const nIn = document.getElementById('parent-nasheed-url');
    const cIn = document.getElementById('parent-cartoon-url');
    if (nIn) nIn.value = custom.nasheed || '';
    if (cIn) cIn.value = custom.cartoon || '';
  }

  function saveParentLetterLinks() {
    const sel = document.getElementById('parent-letter-select');
    if (!sel) return;
    const ch = sel.value;
    const nasheedRaw = (document.getElementById('parent-nasheed-url').value || '').trim();
    const cartoonRaw = (document.getElementById('parent-cartoon-url').value || '').trim();
    const nasheed = safeHttpUrl(nasheedRaw);
    const cartoon = safeHttpUrl(cartoonRaw);
    if ((nasheedRaw && !nasheed) || (cartoonRaw && !cartoon)) {
      showToast('من فضلك أدخل رابطاً صحيحاً يبدأ بـ https://');
      return;
    }
    if (!state.letterLinks) state.letterLinks = {};
    if (!nasheed && !cartoon) delete state.letterLinks[ch];
    else state.letterLinks[ch] = { nasheed, cartoon };
    saveState();
    showToast(`تم حفظ روابط حرف ${ch} بنجاح`);
  }

  function isValidPin(p) {
    return /^\d{4,6}$/.test(String(p || '').trim());
  }

  function setupParentPin() {
    const p1 = (document.getElementById('parent-pin-setup1').value || '').trim();
    const p2 = (document.getElementById('parent-pin-setup2').value || '').trim();
    if (!isValidPin(p1)) {
      showToast('اكتب رقماً سرياً مكوناً من ٤ إلى ٦ أرقام');
      return;
    }
    if (p1 !== p2) {
      showToast('الرقمان غير متطابقين — حاول مرة أخرى');
      return;
    }
    state.parentPin = p1;
    saveState();
    parentUnlocked = true;
    forgotPinMode = false;
    showToast('تم إنشاء الرقم السري بنجاح! 🔐');
    renderParentScreen();
  }

  function unlockParent() {
    const entered = (document.getElementById('parent-pin-input').value || '').trim();
    if (entered === String(state.parentPin || '')) {
      parentUnlocked = true;
      forgotPinMode = false;
      renderParentScreen();
    } else {
      showToast('الرقم السري غير صحيح');
    }
  }

  function toggleForgotPin(show) {
    forgotPinMode = !!show;
    renderParentGate();
  }

  function recoverParentPin() {
    const ans = parseInt((document.getElementById('parent-recovery-ans').value || '').trim(), 10);
    const newPin = (document.getElementById('parent-recovery-pin').value || '').trim();
    if (ans !== 42) {
      showToast('إجابة سؤال التحقق غير صحيحة');
      return;
    }
    if (!isValidPin(newPin)) {
      showToast('اكتب رقماً سرياً جديداً من ٤ إلى ٦ أرقام');
      return;
    }
    state.parentPin = newPin;
    saveState();
    parentUnlocked = true;
    forgotPinMode = false;
    showToast('تم تغيير الرقم السري والدخول بنجاح! ✅');
    renderParentScreen();
  }

  function changeParentPin() {
    const el = document.getElementById('parent-new-pin');
    const newPin = (el ? el.value : '').trim();
    if (!isValidPin(newPin)) {
      showToast('اكتب رقماً سرياً جديداً من ٤ إلى ٦ أرقام');
      return;
    }
    state.parentPin = newPin;
    saveState();
    if (el) el.value = '';
    showToast('تم تحديث الرقم السري بنجاح 🔐');
  }

  function lockParent() {
    parentUnlocked = false;
    forgotPinMode = false;
    renderParentScreen();
    showToast('تم قفل ركن ولي الأمر 🔒');
  }

  function resetAllProgress() {
    if (!confirm('هل تريد تصفير جميع النجوم والتقدم؟')) return;
    Object.assign(state, defaultState());
    saveState();
    renderParentScreen();
    showToast('تم تصفير التقدم');
  }

  window.KidsApp = {
    enterApp,
    showScreen,
    answerPuzzle,
    nextPuzzle,
    toggleNight,
    selectSurah,
    playAyahAudio,
    finishSurahReading,
    selectHifzSurah,
    revealTile,
    revealAllHifz,
    listenHifzAyah,
    nextHifzAyah,
    togglePrayer,
    openAdhkarCat,
    setAdhkarCat,
    playDhikrAudio,
    playSubhatiAudio,
    saveSubhatiAudio,
    removeSubhatiAudio,
    openKnowledgeTopic,
    toggleKnowledgeDone,
    saveKnowledgeNote,
    addParentKnowledge,
    deleteParentKnowledge,
    renderNasheedScreen,
    addParentTask,
    deleteParentTask,
    addParentDhikr,
    deleteParentDhikr,
    selectSubhatiPhrase,
    moveOneApple,
    resetAppleBaskets,
    tapTasbeeh,
    nextTasbeehPhrase,
    toggleTask,
    openStoryCategory,
    openStoryBook,
    closeStoryBook,
    stepStoryPage,
    answerStoryQuiz,
    addStars: (n, msg) => { if (n > 0) addStars(n, msg); },
    selectLetter,
    stepLetter,
    speakArabic,
    speakLang,
    openLearnTopic,
    playAnimalSound,
    openDeenTopic,
    selectEnLetter,
    stepEnLetter,
    markEnLetterDone,
    markLetterDone,
    answerContest,
    nextContestQ,
    restartContest,
    saveSectionIconOverride,
    resetSectionIconOverride,
    openCustomSection,
    addCustomSection,
    deleteCustomSection,
    saveContestHeader,
    addContestQuestion,
    deleteContestQuestion,
    renderQuizHome,
    startQuiz,
    answerQuiz,
    nextQuizQuestion,
    loadParentLetterLink,
    saveParentLetterLinks,
    setupParentPin,
    unlockParent,
    toggleForgotPin,
    recoverParentPin,
    changeParentPin,
    lockParent,
    resetAllProgress
  };

  window.addEventListener('DOMContentLoaded', () => {
    if (state.night) document.body.classList.add('night-mode');
    updateStarsUI();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  });
})();
