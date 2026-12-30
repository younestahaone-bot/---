/* ==========================================================================
   معلّم القرآن — تطبيق براعم الإيمان
   - المصحف الملوّن بالتجويد (الفاتحة + جزء تبارك + جزء عمّ) بنفس صفحات المصحف الورقي
   - قراءة وتحفيظ بصوت الشيخ محمود خليل الحصري (المعلّم) مع تكرار للأطفال
   - اختبر حفظك بالميكروفون بمحرك مطابقة متسامح مع المدود والتنفس
   ========================================================================== */
(function () {
  'use strict';

  const PAGE_CACHE = 'baraem-tajweed-pages-v1';
  const SURAH_CACHE = 'baraem-surah-text-v1';
  const HUSARY_BASE = 'https://everyayah.com/data/Husary_Muallim_128kbps';

  // جدول رموز AlQuran Cloud (quran-tajweed) الموثق
  const RULES = {
    h: { label: 'وصل', name: 'همزة الوصل', color: '#7A868E', silent: true },
    s: { label: 'ساكن', name: 'حرف غير منطوق', color: '#7A868E', silent: true },
    l: { label: 'شمسية', name: 'لام شمسية', color: '#7A868E', silent: true },
    n: { label: 'مد ٢', name: 'مدّ طبيعي', color: '#2563EB' },
    p: { label: 'مد ٢-٦', name: 'مدّ جائز', color: '#1D4ED8' },
    o: { label: 'مد ٤-٥', name: 'مدّ واجب متصل', color: '#1E3A8A' },
    m: { label: 'مد ٦', name: 'مدّ لازم', color: '#312E81' },
    q: { label: 'قلقلة', name: 'قلقلة (قطب جد)', color: '#DC2626' },
    c: { label: 'إخفاء ش', name: 'إخفاء شفوي', color: '#C026D3' },
    f: { label: 'إخفاء', name: 'إخفاء حقيقي', color: '#9333EA' },
    w: { label: 'إدغام ش', name: 'إدغام شفوي', color: '#16A34A' },
    i: { label: 'إقلاب', name: 'إقلاب', color: '#0284C7' },
    a: { label: 'إدغام', name: 'إدغام بغنة', color: '#059669' },
    u: { label: 'بلا غنة', name: 'إدغام بلا غنة', color: '#15803D' },
    d: { label: 'متجانسين', name: 'إدغام متجانسين', color: '#475569' },
    b: { label: 'متقاربين', name: 'إدغام متقاربين', color: '#475569' },
    g: { label: 'غنة', name: 'غنة مشددة', color: '#EA580C' }
  };

  // فهرس الفاتحة + جزء تبارك (67–77) + جزء عمّ (78–114) بأرقام صفحات مصحف المدينة
  const SURAHS_META = [
    { n: 1, name: 'الفاتحة', juz: 1, p: 1 },
    // جزء تبارك (صفحات 562 - 581)
    { n: 67, name: 'الملك', juz: 29, p: 562 },
    { n: 68, name: 'القلم', juz: 29, p: 564 },
    { n: 69, name: 'الحاقة', juz: 29, p: 566 },
    { n: 70, name: 'المعارج', juz: 29, p: 568 },
    { n: 71, name: 'نوح', juz: 29, p: 570 },
    { n: 72, name: 'الجن', juz: 29, p: 572 },
    { n: 73, name: 'المزمل', juz: 29, p: 574 },
    { n: 74, name: 'المدثر', juz: 29, p: 575 },
    { n: 75, name: 'القيامة', juz: 29, p: 577 },
    { n: 76, name: 'الإنسان', juz: 29, p: 578 },
    { n: 77, name: 'المرسلات', juz: 29, p: 580 },
    // جزء عمّ (صفحات 582 - 604)
    { n: 78, name: 'النبأ', juz: 30, p: 582 },
    { n: 79, name: 'النازعات', juz: 30, p: 583 },
    { n: 80, name: 'عبس', juz: 30, p: 585 },
    { n: 81, name: 'التكوير', juz: 30, p: 586 },
    { n: 82, name: 'الانفطار', juz: 30, p: 587 },
    { n: 83, name: 'المطففين', juz: 30, p: 587 },
    { n: 84, name: 'الانشقاق', juz: 30, p: 589 },
    { n: 85, name: 'البروج', juz: 30, p: 590 },
    { n: 86, name: 'الطارق', juz: 30, p: 591 },
    { n: 87, name: 'الأعلى', juz: 30, p: 591 },
    { n: 88, name: 'الغاشية', juz: 30, p: 592 },
    { n: 89, name: 'الفجر', juz: 30, p: 593 },
    { n: 90, name: 'البلد', juz: 30, p: 594 },
    { n: 91, name: 'الشمس', juz: 30, p: 595 },
    { n: 92, name: 'الليل', juz: 30, p: 595 },
    { n: 93, name: 'الضحى', juz: 30, p: 596 },
    { n: 94, name: 'الشرح', juz: 30, p: 596 },
    { n: 95, name: 'التين', juz: 30, p: 597 },
    { n: 96, name: 'العلق', juz: 30, p: 597 },
    { n: 97, name: 'القدر', juz: 30, p: 598 },
    { n: 98, name: 'البينة', juz: 30, p: 598 },
    { n: 99, name: 'الزلزلة', juz: 30, p: 599 },
    { n: 100, name: 'العاديات', juz: 30, p: 599 },
    { n: 101, name: 'القارعة', juz: 30, p: 600 },
    { n: 102, name: 'التكاثر', juz: 30, p: 600 },
    { n: 103, name: 'العصر', juz: 30, p: 601 },
    { n: 104, name: 'الهمزة', juz: 30, p: 601 },
    { n: 105, name: 'الفيل', juz: 30, p: 601 },
    { n: 106, name: 'قريش', juz: 30, p: 602 },
    { n: 107, name: 'الماعون', juz: 30, p: 602 },
    { n: 108, name: 'الكوثر', juz: 30, p: 602 },
    { n: 109, name: 'الكافرون', juz: 30, p: 603 },
    { n: 110, name: 'النصر', juz: 30, p: 603 },
    { n: 111, name: 'المسد', juz: 30, p: 603 },
    { n: 112, name: 'الإخلاص', juz: 30, p: 604 },
    { n: 113, name: 'الفلق', juz: 30, p: 604 },
    { n: 114, name: 'الناس', juz: 30, p: 604 }
  ];

  // الصفحات المسموحة في مصحف الأطفال: الفاتحة (1) + تبارك (562-581) + عمّ (582-604)
  const ALLOWED_PAGES = [1];
  for (let p = 562; p <= 604; p++) ALLOWED_PAGES.push(p);

  let currentPage = 604; // نبدأ بالمعوذات وسورة الإخلاص لقربها من الطفل
  let showLabels = false;
  let fontPx = 22;
  let repeatTimes = 1;
  let audioEl = null;
  let currentQueue = [];
  let queueIdx = 0;
  let queueRepeatLeft = 0;
  let isPlaying = false;
  let activeAyahKey = '';

  // حالة اختبر حفظك (التسميع بالميكروفون)
  let tasmeeSurahNum = 112;
  let tasmeeWords = [];
  let tasmeeCursor = 0;
  let tasmeeAyahs = [];
  let recognition = null;
  let tasmeeListening = false;
  let lastFinalCount = 0;
  let tasmeeDoneCount = 0;
  let tasmeeErrCount = 0;

  function esc(s) {
    return String(s || '')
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

  function notify(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(notify._t);
    notify._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function husaryUrl(surahNum, ayahNum) {
    const s = String(surahNum).padStart(3, '0');
    const a = String(ayahNum).padStart(3, '0');
    return `${HUSARY_BASE}/${s}${a}.mp3`;
  }

  function stopPlayback() {
    isPlaying = false;
    currentQueue = [];
    queueIdx = 0;
    activeAyahKey = '';
    if (audioEl) {
      try { audioEl.pause(); audioEl.currentTime = 0; } catch (e) {}
    }
    document.querySelectorAll('.km-ayah.playing').forEach(el => el.classList.remove('playing'));
    const btn = document.getElementById('km-play-page-btn');
    if (btn) btn.textContent = '▶ تشغيل الصفحة';
  }

  function playAyahList(list, startRepeat) {
    stopPlayback();
    if (!list || !list.length) return;
    currentQueue = list.slice();
    queueIdx = 0;
    queueRepeatLeft = (startRepeat || repeatTimes) - 1;
    isPlaying = true;
    const btn = document.getElementById('km-play-page-btn');
    if (btn) btn.textContent = '⏹ إيقاف';
    playCurrentInQueue();
  }

  function playCurrentInQueue() {
    if (!isPlaying || queueIdx >= currentQueue.length) {
      stopPlayback();
      return;
    }
    const item = currentQueue[queueIdx];
    activeAyahKey = `${item.surah}:${item.ayah}`;
    document.querySelectorAll('.km-ayah.playing').forEach(el => el.classList.remove('playing'));
    const el = document.querySelector(`.km-ayah[data-key="${activeAyahKey}"]`);
    if (el) el.classList.add('playing');

    const status = document.getElementById('km-audio-status');
    if (status) {
      status.textContent = `🎧 الحصري المعلّم — ${item.surahName || ''} آية ${toAr(item.ayah)} (المتبقي: ${toAr(queueRepeatLeft + 1)}×)`;
    }

    if (!audioEl) {
      audioEl = new Audio();
      audioEl.addEventListener('ended', () => {
        if (!isPlaying) return;
        if (queueRepeatLeft > 0) {
          queueRepeatLeft--;
          setTimeout(() => { if (isPlaying) playCurrentInQueue(); }, 650); // مهلة بسيطة ليردّد الطفل
        } else {
          queueIdx++;
          queueRepeatLeft = repeatTimes - 1;
          setTimeout(() => { if (isPlaying) playCurrentInQueue(); }, 450);
        }
      });
      audioEl.addEventListener('error', () => {
        notify('تعذّر تشغيل صوت الحصري — تأكد من اتصال الإنترنت');
        stopPlayback();
      });
    }
    audioEl.src = husaryUrl(item.surah, item.ayah);
    audioEl.play().catch(() => {
      notify('الصوت يحتاج اتصال إنترنت عند التشغيل الأول');
      stopPlayback();
    });
  }

  // تحليل نص quran-tajweed إلى HTML آمن وملوّن
  function parseTajweed(raw) {
    if (!raw) return '';
    const text = String(raw);
    const re = /\[([a-z])(?::[0-9]+)?\[([^\]]*)\]/g;
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) out += esc(text.slice(last, m.index));
      const code = m[1];
      const seg = m[2];
      const rule = RULES[code];
      if (!rule) {
        out += esc(seg);
      } else {
        const cls = rule.silent ? 'km-tj km-silent' : 'km-tj';
        out += `<span class="${cls}" style="--tj-c:${rule.color};" data-label="${esc(rule.label)}">${esc(seg)}</span>`;
      }
      last = re.lastIndex;
    }
    if (last < text.length) out += esc(text.slice(last));
    return out;
  }

  async function fetchPageData(page) {
    const url = `https://api.alquran.cloud/v1/page/${page}/quran-tajweed`;
    if ('caches' in window) {
      try {
        const c = await caches.open(PAGE_CACHE);
        const hit = await c.match(url);
        if (hit) return await hit.json();
      } catch (e) {}
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error('network');
    const json = await res.json();
    if (json && json.code === 200) {
      if ('caches' in window) {
        try {
          const c = await caches.open(PAGE_CACHE);
          await c.put(url, new Response(JSON.stringify(json), { headers: { 'Content-Type': 'application/json' } }));
        } catch (e) {}
      }
      return json;
    }
    throw new Error('bad_data');
  }

  let pageAyahsQueue = [];

  async function renderMushaf(page) {
    if (ALLOWED_PAGES.includes(page)) currentPage = page;
    stopPlayback();

    const sel = document.getElementById('km-surah-select');
    if (sel && !sel.options.length) {
      sel.innerHTML = `
        <option value="1">سورة الفاتحة (ص ١)</option>
        <optgroup label="جزء تبارك (٢٩)">
          ${SURAHS_META.filter(s => s.juz === 29).map(s => `<option value="${s.p}">${s.name} (ص ${toAr(s.p)})</option>`).join('')}
        </optgroup>
        <optgroup label="جزء عمّ (٣٠)">
          ${SURAHS_META.filter(s => s.juz === 30).map(s => `<option value="${s.p}">${s.name} (ص ${toAr(s.p)})</option>`).join('')}
        </optgroup>
      `;
    }

    const frame = document.getElementById('km-page-frame');
    if (!frame) return;
    frame.classList.toggle('km-show-labels', showLabels);
    frame.style.setProperty('--km-font', `${fontPx}px`);
    frame.innerHTML = `<div style="text-align:center; padding:36px 12px; color:var(--muted); font-weight:700;">⏳ جاري تحميل صفحة ${toAr(currentPage)} من المصحف الملوّن...</div>`;

    const idx = ALLOWED_PAGES.indexOf(currentPage);
    const pInfo = document.getElementById('km-page-label');
    if (pInfo) pInfo.textContent = `صفحة ${toAr(currentPage)}`;
    const prevBtn = document.getElementById('km-prev-btn');
    const nextBtn = document.getElementById('km-next-btn');
    if (prevBtn) prevBtn.disabled = idx <= 0;
    if (nextBtn) nextBtn.disabled = idx >= ALLOWED_PAGES.length - 1;

    try {
      const json = await fetchPageData(currentPage);
      const ayahs = (json.data && json.data.ayahs) || [];
      if (!ayahs.length) throw new Error('empty');

      const juzNum = ayahs[0].juz;
      const firstSurah = ayahs[0].surah.name.replace(/^سُورَةُ\s*/, '');
      pageAyahsQueue = ayahs.map(a => ({
        surah: a.surah.number,
        ayah: a.numberInSurah,
        surahName: a.surah.name
      }));

      let html = `
        <div class="km-page-head">
          <span>الجزء ${toAr(juzNum)}</span>
          <span>سورة ${esc(firstSurah)}</span>
        </div>
        <div class="km-page-body">
      `;

      let lastSurah = -1;
      for (const a of ayahs) {
        if (a.numberInSurah === 1 && a.surah.number !== lastSurah) {
          html += `<div class="km-surah-banner"><span>${esc(a.surah.name)}</span></div>`;
          if (a.surah.number !== 1 && a.surah.number !== 9) {
            html += `<div class="km-basmala">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>`;
          }
        }
        lastSurah = a.surah.number;
        let text = a.text || '';
        // إزالة البسملة المكررة من بداية الآية الأولى في بعض السور غير الفاتحة
        if (a.numberInSurah === 1 && a.surah.number !== 1 && a.surah.number !== 9) {
          text = text.replace(/^بِسْمِ\s+[\s\S]*?الرَّحِيمِ\s*/, '').trim() || text;
        }
        const key = `${a.surah.number}:${a.numberInSurah}`;
        html += `<span class="km-ayah" data-key="${key}" onclick="QuranTeacher.playSingleAyah(${a.surah.number}, ${a.numberInSurah}, '${esc(a.surah.name)}')">${parseTajweed(text)}<span class="km-ayah-num">﴿${toAr(a.numberInSurah)}﴾</span></span> `;
      }

      html += `</div><div class="km-page-foot"><span>${toAr(currentPage)}</span></div>`;
      frame.innerHTML = html;
      const status = document.getElementById('km-audio-status');
      if (status) status.textContent = 'اضغط على أي آية ليقرأها الحصري المعلّم وتردّد وراءه 🎧';
    } catch (e) {
      frame.innerHTML = `
        <div style="text-align:center; padding:26px 14px;">
          <div style="font-size:38px;">📶</div>
          <h4 style="margin:6px 0; color:var(--emerald);">الصفحة تحتاج إنترنت لأول مرة فقط</h4>
          <p style="font-size:13px; color:var(--muted); margin:0 0 10px;">بعد فتح الصفحة مرة واحدة تُحفظ على جهازك وتعمل أوفلاين بدون إنترنت.</p>
          <button type="button" class="big-btn soft" onclick="QuranTeacher.renderMushaf(${currentPage})">إعادة المحاولة</button>
        </div>
      `;
    }
  }

  function stepPage(delta) {
    const idx = ALLOWED_PAGES.indexOf(currentPage);
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < ALLOWED_PAGES.length) {
      renderMushaf(ALLOWED_PAGES[nextIdx]);
    }
  }

  function jumpToSurahPage(pageStr) {
    const p = parseInt(pageStr, 10);
    if (ALLOWED_PAGES.includes(p)) renderMushaf(p);
  }

  function toggleLabels() {
    showLabels = !showLabels;
    const frame = document.getElementById('km-page-frame');
    if (frame) frame.classList.toggle('km-show-labels', showLabels);
    const btn = document.getElementById('km-labels-btn');
    if (btn) btn.classList.toggle('active', showLabels);
  }

  function cycleFont() {
    fontPx = fontPx >= 28 ? 19 : fontPx + 3;
    const frame = document.getElementById('km-page-frame');
    if (frame) frame.style.setProperty('--km-font', `${fontPx}px`);
    const btn = document.getElementById('km-font-btn');
    if (btn) btn.textContent = `خط ${toAr(fontPx)}`;
  }

  function toggleLegend() {
    const el = document.getElementById('km-legend');
    if (!el) return;
    if (el.style.display === 'block') {
      el.style.display = 'none';
      return;
    }
    const items = [
      { c: '#2563EB', t: 'مدّ طبيعي (٢)' },
      { c: '#1E3A8A', t: 'مدّ متصل / لازم' },
      { c: '#EA580C', t: 'غنة مشددة (٢)' },
      { c: '#059669', t: 'إدغام بغنة' },
      { c: '#9333EA', t: 'إخفاء حقيقي' },
      { c: '#DC2626', t: 'قلقلة (قطب جد)' },
      { c: '#0284C7', t: 'إقلاب' },
      { c: '#7A868E', t: 'حرف غير منطوق' }
    ];
    el.innerHTML = `<div class="km-legend-grid">${items.map(it =>
      `<span><i style="background:${it.c};"></i>${it.t}</span>`
    ).join('')}</div>`;
    el.style.display = 'block';
  }

  function cycleRepeat() {
    repeatTimes = repeatTimes === 1 ? 2 : (repeatTimes === 2 ? 3 : 1);
    const btn = document.getElementById('km-repeat-btn');
    if (btn) btn.textContent = `تكرار ${toAr(repeatTimes)}×`;
    notify(`سيردّد الحصري المعلّم كل آية ${toAr(repeatTimes)} مرات`);
  }

  function playSingleAyah(surah, ayah, surahName) {
    playAyahList([{ surah, ayah, surahName }], repeatTimes);
  }

  function playPage() {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    if (!pageAyahsQueue.length) {
      notify('حمّل الصفحة أولاً');
      return;
    }
    playAyahList(pageAyahsQueue, repeatTimes);
  }

  // =========================================================================
  // اختبر حفظك بالميكروفون (محرك مطابقة دقيق ولطيف للأطفال)
  // =========================================================================
  function collapseElongations(word) {
    if (!word) return '';
    return String(word)
      .replace(/([اوي])\1+/g, '$1')
      .replace(/(.)\1{2,}/g, '$1');
  }

  function normalizeAr(text) {
    const cleaned = String(text || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[^\u0621-\u064A\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned.split(' ').filter(Boolean).map(collapseElongations).join(' ');
  }

  function toSkeleton(word) {
    const c = collapseElongations(word).replace(/(.)\1+/g, '$1');
    if (c.length <= 2) return c;
    return c[0] + c.slice(1).replace(/ا/g, '');
  }

  function isNoise(tok) {
    if (!tok || tok.length < 2) return true;
    const set = new Set(['اه', 'ااه', 'ها', 'هاا', 'ام', 'مم', 'هم', 'اح', 'او', 'اي', 'ايه', 'اا', 'هه', 'وه', 'ه', 'ا', 'و']);
    return set.has(collapseElongations(tok));
  }

  function levDist(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }

  function isWordMatch(spokenNorm, targetNorm) {
    if (!spokenNorm || !targetNorm) return false;
    const s = collapseElongations(spokenNorm);
    const t = collapseElongations(targetNorm);
    if (!s || !t) return false;
    if (s === t) return true;
    // سقوط أو التقاط واو/فاء/باء/لام العطف
    if (s.length >= 3 && t.length >= 3) {
      if ('و' + s === t || s === 'و' + t) return true;
      if ('ف' + s === t || s === 'ف' + t) return true;
    }
    // هيكل الحروف لتجاهل المدود (الضالين، العالمين)
    if (toSkeleton(s) === toSkeleton(t)) return true;
    // تشابه متسامح للأطفال >= 0.70
    const maxLen = Math.max(s.length, t.length);
    if (maxLen >= 4) {
      const dist = levDist(s, t);
      if ((maxLen - dist) / maxLen >= 0.70) return true;
    } else if (maxLen === 3 && levDist(s, t) <= 1 && s[0] === t[0]) {
      return true;
    }
    return false;
  }

  function mergeSinglePrefixTokens(tokens) {
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if ((t === 'و' || t === 'ف' || t === 'ب') && i + 1 < tokens.length) {
        out.push(t + tokens[i + 1]);
        i++;
      } else if (!isNoise(t)) {
        out.push(t);
      }
    }
    return out;
  }

  async function fetchSurahAyahs(surahNum) {
    const url = `https://api.alquran.cloud/v1/surah/${surahNum}/quran-simple-enhanced`;
    if ('caches' in window) {
      try {
        const c = await caches.open(SURAH_CACHE);
        const hit = await c.match(url);
        if (hit) {
          const j = await hit.json();
          if (j && j.data && j.data.ayahs) return j.data.ayahs.map(a => a.text);
        }
      } catch (e) {}
    }
    try {
      const res = await fetch(url);
      if (res.ok) {
        const j = await res.json();
        if (j && j.code === 200 && j.data && j.data.ayahs) {
          if ('caches' in window) {
            try {
              const c = await caches.open(SURAH_CACHE);
              await c.put(url, new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } }));
            } catch (e) {}
          }
          return j.data.ayahs.map(a => a.text);
        }
      }
    } catch (e) {}
    // fallback إلى السور المدمجة أوفلاين
    const local = (window.KIDS_DATA && window.KIDS_DATA.surahs || []).find(s => s.num === surahNum);
    return local ? local.ayahs.slice() : null;
  }

  function stopTasmee() {
    tasmeeListening = false;
    if (recognition) {
      try { recognition.stop(); } catch (e) {}
      recognition = null;
    }
    const btn = document.getElementById('ts-mic-btn');
    if (btn) {
      btn.classList.remove('listening');
      btn.textContent = '🎤 ابدأ القراءة';
    }
  }

  async function initTasmeeScreen(surahNum) {
    stopTasmee();
    stopPlayback();
    if (surahNum) tasmeeSurahNum = parseInt(surahNum, 10) || 112;

    const sel = document.getElementById('ts-surah-select');
    if (sel && !sel.options.length) {
      sel.innerHTML = SURAHS_META.map(s => `<option value="${s.n}">${s.name} (${s.juz === 1 ? 'الفاتحة' : (s.juz === 29 ? 'تبارك' : 'عمّ')})</option>`).join('');
    }
    if (sel) sel.value = String(tasmeeSurahNum);

    const box = document.getElementById('ts-words-box');
    if (box) box.innerHTML = `<div style="text-align:center; padding:18px; color:var(--muted);">جاري تجهيز السورة للتسميع...</div>`;

    const ayahs = await fetchSurahAyahs(tasmeeSurahNum);
    if (!ayahs) {
      if (box) box.innerHTML = `<div style="text-align:center; padding:16px; color:var(--muted);">هذه السورة تحتاج إنترنت أول مرة فقط. جرّب الفاتحة أو الإخلاص أو المعوذات أوفلاين!</div>`;
      return;
    }

    tasmeeAyahs = ayahs;
    tasmeeWords = [];
    ayahs.forEach((rawAyah, aIdx) => {
      let clean = rawAyah;
      if (aIdx === 0 && tasmeeSurahNum !== 1 && tasmeeSurahNum !== 9) {
        clean = clean.replace(/^بِسْمِ\s+[\s\S]*?الرَّحِيمِ\s*/, '').trim() || clean;
      }
      clean.split(/\s+/).filter(Boolean).forEach(w => {
        const norm = normalizeAr(w);
        if (norm) tasmeeWords.push({ display: w, norm, ayah: aIdx + 1, state: 'pending' });
      });
    });

    tasmeeCursor = 0;
    lastFinalCount = 0;
    tasmeeDoneCount = 0;
    tasmeeErrCount = 0;
    renderTasmeeWords();
    const heard = document.getElementById('ts-heard');
    if (heard) heard.textContent = 'اضغط «ابدأ القراءة» واقرأ بهدوء ووضوح...';
  }

  function renderTasmeeWords() {
    const box = document.getElementById('ts-words-box');
    if (!box) return;
    let html = '';
    let prevAyah = -1;
    tasmeeWords.forEach((w, i) => {
      if (prevAyah !== -1 && w.ayah !== prevAyah) {
        html += `<span class="ts-ayah-sep">﴿${toAr(prevAyah)}﴾</span> `;
      }
      prevAyah = w.ayah;
      const cls = w.state === 'ok' ? 'ts-w ok' : (w.state === 'warn' ? 'ts-w warn' : (i === tasmeeCursor ? 'ts-w next' : 'ts-w hidden'));
      const txt = (w.state === 'ok' || w.state === 'warn') ? esc(w.display) : '•••';
      html += `<span class="${cls}" data-i="${i}">${txt}</span> `;
    });
    if (prevAyah !== -1) html += `<span class="ts-ayah-sep">﴿${toAr(prevAyah)}﴾</span>`;
    box.innerHTML = html;

    const stats = document.getElementById('ts-stats');
    if (stats) stats.textContent = `✅ ${toAr(tasmeeDoneCount)} / ${toAr(tasmeeWords.length)}   •   💛 ملاحظات: ${toAr(tasmeeErrCount)}`;
  }

  function processSpokenTokens(rawTokens, isFinal) {
    const tokens = mergeSinglePrefixTokens(rawTokens);
    for (let ti = 0; ti < tokens.length; ti++) {
      if (tasmeeCursor >= tasmeeWords.length) break;
      const tok = tokens[ti];
      const cur = tasmeeWords[tasmeeCursor];

      // 1. مطابقة مباشرة مع الكلمة الحالية
      if (isWordMatch(tok, cur.norm)) {
        cur.state = 'ok';
        tasmeeDoneCount++;
        tasmeeCursor++;
        continue;
      }

      // 2. مطابقة كلمتين مدمجتين (مثل: ولالضالين -> ولا الضالين)
      if (tasmeeCursor + 1 < tasmeeWords.length) {
        const pairNorm = cur.norm + tasmeeWords[tasmeeCursor + 1].norm;
        if (isWordMatch(tok, pairNorm)) {
          cur.state = 'ok';
          tasmeeWords[tasmeeCursor + 1].state = 'ok';
          tasmeeDoneCount += 2;
          tasmeeCursor += 2;
          continue;
        }
      }

      // 3. بحث أمامي محافظ جداً (1 interim / 2 final) حتى لا تقفز الكلمات بالخطأ
      const lookLimit = isFinal ? 2 : 1;
      let matchedAhead = -1;
      for (let k = 1; k <= lookLimit && tasmeeCursor + k < tasmeeWords.length; k++) {
        if (isWordMatch(tok, tasmeeWords[tasmeeCursor + k].norm)) {
          matchedAhead = k;
          break;
        }
      }
      if (matchedAhead !== -1) {
        if (isFinal) {
          for (let j = 0; j < matchedAhead; j++) {
            tasmeeWords[tasmeeCursor + j].state = 'warn';
            tasmeeErrCount++;
          }
          tasmeeWords[tasmeeCursor + matchedAhead].state = 'ok';
          tasmeeDoneCount++;
          tasmeeCursor += matchedAhead + 1;
        }
      }
      // ملاحظة مهمة: لا نعلّم الكلمة خطأ تلقائياً بسبب تأخر الميكروفون أو التنفس!
    }
    renderTasmeeWords();

    if (tasmeeCursor >= tasmeeWords.length && tasmeeWords.length > 0) {
      stopTasmee();
      if (window.KidsApp && window.KidsApp.addStars) {
        window.KidsApp.addStars(3, 'أتممت تسميع السورة يا بطل!');
      } else {
        notify('ممتاز! أتممت تسميع السورة ⭐');
      }
    }
  }

  function toggleTasmeeMic() {
    if (tasmeeListening) {
      stopTasmee();
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      notify('المتصفح لا يدعم الميكروفون — استخدم Chrome على أندرويد');
      return;
    }
    recognition = new SR();
    recognition.lang = 'ar-SA';
    recognition.continuous = true;
    recognition.interimResults = true;
    lastFinalCount = 0;

    recognition.onstart = () => {
      tasmeeListening = true;
      const btn = document.getElementById('ts-mic-btn');
      if (btn) {
        btn.classList.add('listening');
        btn.textContent = '⏹ إيقاف الميكروفون';
      }
      notify('الميكروفون شغّال — اقرأ يا بطل 🎤');
    };

    recognition.onresult = (event) => {
      let interim = '';
      let finalTokens = [];
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = (res[0] && res[0].transcript) || '';
        const norm = normalizeAr(transcript);
        if (res.isFinal) {
          finalTokens = finalTokens.concat(norm.split(' ').filter(Boolean));
        } else {
          interim += ' ' + transcript;
        }
      }
      const heard = document.getElementById('ts-heard');
      if (heard) {
        const preview = (finalTokens.join(' ') + ' ' + interim).trim();
        if (preview) heard.textContent = 'سمعت: ' + preview;
      }
      if (finalTokens.length) processSpokenTokens(finalTokens, true);
      else if (interim.trim()) processSpokenTokens(normalizeAr(interim).split(' ').filter(Boolean), false);
    };

    recognition.onerror = () => {
      notify('تأكد من السماح للميكروفون واتصال الإنترنت');
      stopTasmee();
    };
    recognition.onend = () => {
      if (tasmeeListening) {
        try { recognition.start(); } catch (e) { stopTasmee(); }
      }
    };

    try { recognition.start(); } catch (e) {
      notify('تعذّر تشغيل الميكروفون');
    }
  }

  function peekNextWord() {
    if (tasmeeCursor >= tasmeeWords.length) return;
    tasmeeWords[tasmeeCursor].state = 'ok';
    tasmeeDoneCount++;
    tasmeeCursor++;
    renderTasmeeWords();
  }

  function hearCurrentTasmeeAyah() {
    if (tasmeeCursor >= tasmeeWords.length) return;
    const ayNum = tasmeeWords[tasmeeCursor].ayah;
    const meta = SURAHS_META.find(s => s.n === tasmeeSurahNum);
    playAyahList([{ surah: tasmeeSurahNum, ayah: ayNum, surahName: meta ? meta.name : '' }], 1);
  }

  window.QuranTeacher = {
    SURAHS_META,
    renderMushaf,
    stepPage,
    jumpToSurahPage,
    toggleLabels,
    cycleFont,
    toggleLegend,
    cycleRepeat,
    playSingleAyah,
    playPage,
    stopPlayback,
    initTasmeeScreen,
    toggleTasmeeMic,
    stopTasmee,
    peekNextWord,
    hearCurrentTasmeeAyah
  };
})();
