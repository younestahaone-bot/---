(function () {
  const PAGES_CACHE = 'baraem-tajweed-pages-v1';
  const AUDIO_CACHE = 'baraem-husary-audio-v1';
  const DONE_FLAG = 'baraem_offline_sync_v1';

  // Counts of ayahs per surah for Fatihah (1), Tabarak (67-77), Amma (78-114)
  const SURAH_AYAH_COUNTS = {
    1: 7,
    67: 30, 68: 52, 69: 52, 70: 44, 71: 28, 72: 28, 73: 20, 74: 56, 75: 40, 76: 31, 77: 50,
    78: 40, 79: 46, 80: 42, 81: 29, 82: 19, 83: 36, 84: 25, 85: 22, 86: 17, 87: 19, 88: 26,
    89: 30, 90: 20, 91: 15, 92: 21, 93: 11, 94: 8, 95: 8, 96: 19, 97: 5, 98: 8, 99: 8,
    100: 11, 101: 11, 102: 8, 103: 3, 104: 9, 105: 5, 106: 4, 107: 7, 108: 3, 109: 6, 110: 3,
    111: 5, 112: 4, 113: 5, 114: 6
  };

  let running = false;
  let cancelReq = false;

  const pad3 = (n) => String(n).padStart(3, '0');
  const toAr = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

  function getPagesList(scope) {
    const pages = [1];
    if (scope === 'all') {
      for (let p = 562; p <= 604; p++) pages.push(p);
    } else {
      for (let p = 582; p <= 604; p++) pages.push(p);
    }
    return pages;
  }

  function getAudioList(scope) {
    const surahs = scope === 'all'
      ? [1, ...Array.from({ length: 11 }, (_, i) => 67 + i), ...Array.from({ length: 37 }, (_, i) => 78 + i)]
      : [1, ...Array.from({ length: 37 }, (_, i) => 78 + i)];
    const urls = [];
    for (const s of surahs) {
      const cnt = SURAH_AYAH_COUNTS[s] || 0;
      for (let a = 1; a <= cnt; a++) {
        urls.push(`https://everyayah.com/data/Husary_Muallim_128kbps/${pad3(s)}${pad3(a)}.mp3`);
      }
    }
    return urls;
  }

  function setStatus(text, pct) {
    const st = document.getElementById('offline-sync-status');
    const bar = document.getElementById('offline-sync-bar');
    if (st) st.textContent = text;
    if (bar && typeof pct === 'number') bar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }

  async function downloadBatch(cache, urls, onStep, concurrency = 4) {
    let idx = 0;
    let done = 0;
    async function worker() {
      while (idx < urls.length && !cancelReq) {
        const myUrl = urls[idx++];
        try {
          const hit = await cache.match(myUrl);
          if (!hit) {
            const res = await fetch(myUrl);
            if (res.ok) await cache.put(myUrl, res.clone());
          }
        } catch (e) {}
        done++;
        onStep(done);
      }
    }
    const workers = Array.from({ length: concurrency }, () => worker());
    await Promise.all(workers);
  }

  async function startSync(scope = 'amma') {
    if (running) return;
    if (!navigator.onLine) {
      setStatus('لا يوجد إنترنت الآن — اتصل بالإنترنت أول مرة ثم اضغط تنزيل.', 0);
      return;
    }
    running = true;
    cancelReq = false;
    const cancelBtn = document.getElementById('offline-sync-cancel');
    if (cancelBtn) cancelBtn.style.display = 'inline-block';

    try {
      const pages = getPagesList(scope);
      const audios = getAudioList(scope);
      const total = pages.length + audios.length;
      let completed = 0;

      const pCache = await caches.open(PAGES_CACHE);
      const aCache = await caches.open(AUDIO_CACHE);

      setStatus(`جاري تنزيل صفحات المصحف الملوّن (${toAr(pages.length)} صفحة)...`, 2);
      const pageUrls = pages.map(p => `https://api.alquran.cloud/v1/page/${p}/quran-tajweed`);
      await downloadBatch(pCache, pageUrls, () => {
        completed++;
        setStatus(`جاري تنزيل المصحف: ${toAr(completed)} / ${toAr(total)}`, Math.round((completed / total) * 100));
      }, 4);

      if (!cancelReq) {
        setStatus(`جاري تنزيل صوت الحصري المعلّم (${toAr(audios.length)} آية)...`, Math.round((completed / total) * 100));
        await downloadBatch(aCache, audios, () => {
          completed++;
          setStatus(`جاري تنزيل الصوتيات: ${toAr(completed)} / ${toAr(total)}`, Math.round((completed / total) * 100));
        }, 5);
      }

      if (cancelReq) {
        setStatus('تم إيقاف التنزيل — يمكنك إكماله لاحقاً وسيكمل من حيث توقف.', Math.round((completed / total) * 100));
      } else {
        localStorage.setItem(DONE_FLAG, scope);
        setStatus('✅ اكتمل تنزيل القرآن والصوتيات! يعمل التطبيق الآن بدون إنترنت بالكامل.', 100);
        const banner = document.getElementById('first-sync-banner');
        if (banner) banner.style.display = 'none';
      }
    } catch (e) {
      setStatus('حدث خطأ أثناء التنزيل — تأكد من الاتصال بالإنترنت والمساحة الفارغة.', 0);
    } finally {
      running = false;
      if (cancelBtn) cancelBtn.style.display = 'none';
    }
  }

  function cancelSync() {
    cancelReq = true;
  }

  function dismissBanner() {
    const banner = document.getElementById('first-sync-banner');
    if (banner) banner.style.display = 'none';
    localStorage.setItem('baraem_sync_dismissed', '1');
  }

  function maybeShowFirstLaunchBanner() {
    const banner = document.getElementById('first-sync-banner');
    if (!banner) return;
    const synced = localStorage.getItem(DONE_FLAG);
    const dismissed = localStorage.getItem('baraem_sync_dismissed');
    if (!synced && !dismissed && navigator.onLine) {
      banner.style.display = 'block';
    }
  }

  window.OfflineSync = {
    startSync,
    cancelSync,
    dismissBanner,
    maybeShowFirstLaunchBanner
  };
})();
