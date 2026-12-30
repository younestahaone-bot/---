(function () {
  const esc = (s) => String(s || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const toAr = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const shuffle = (arr) => arr.slice().sort(() => Math.random() - 0.5);

  function addStar(n, msg) {
    if (window.KidsApp && window.KidsApp.addStars) window.KidsApp.addStars(n, msg);
  }
  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function openGame(id) {
    stopLoops();
    const hub = document.getElementById('games-cards-hub');
    const stage = document.getElementById('games-stage-wrap');
    const backBtn = document.getElementById('games-stage-back');
    const titles = {
      puzzle: '🧩 الحرف الناقص',
      memory: '🃏 تطابق الذاكرة',
      math: '🔢 سباق الحساب',
      colors: '🎨 أين اللون؟',
      xo: '⭕ النجمة والهلال',
      count: '🧺 عدّ الفواكه',
      catch: '🍎 التقاط النجوم والتفاح',
      paint: '🖌️ لوحة الرسم والتلوين',
      breaker: '🧱 تحطيم الطوب الملوّن',
      bubbles: '🫧 فرقعة الفقاعات'
    };
    const tEl = document.getElementById('game-fs-title');
    if (tEl) tEl.textContent = titles[id] || 'لعبة';
    if (hub) hub.style.display = 'none';
    if (stage) stage.style.display = 'flex';
    if (backBtn) backBtn.style.display = 'inline-flex';
    document.body.style.overflow = 'hidden';

    if (id === 'puzzle') renderPuzzleWrapper();
    else if (id === 'memory') initMemoryGame();
    else if (id === 'math') renderMathGame();
    else if (id === 'colors') renderColorGame();
    else if (id === 'xo') initXOGame();
    else if (id === 'count') renderCountGame();
    else if (id === 'catch') initCatchGame();
    else if (id === 'paint') initPaintGame();
    else if (id === 'breaker') initBreakerGame();
    else if (id === 'bubbles') initBubbleGame();
  }

  let activeLoop = null;
  let activeTimer = null;
  function stopLoops() { if (activeLoop) { cancelAnimationFrame(activeLoop); activeLoop = null; } if (activeTimer) { clearInterval(activeTimer); activeTimer = null; } }

  function backToGamesHub() {
    stopLoops();
    const hub = document.getElementById('games-cards-hub');
    const stage = document.getElementById('games-stage-wrap');
    const backBtn = document.getElementById('games-stage-back');
    if (hub) hub.style.display = 'grid';
    if (stage) stage.style.display = 'none';
    if (backBtn) backBtn.style.display = 'none';
    document.body.style.overflow = '';
  }

  function getBox() {
    return document.getElementById('game-active-box');
  }

  // 1) لغز الحرف الناقص (uses existing KidsApp puzzle logic in #puzzle-card)
  function renderPuzzleWrapper() {
    const box = getBox();
    if (!box) return;
    box.innerHTML = `<div id="puzzle-card" class="kid-card"></div>`;
    if (window.KidsApp && window.KidsApp.nextPuzzle) window.KidsApp.nextPuzzle();
  }

  // 2) لعبة تطابق الذاكرة
  let memCards = [];
  let memFlipped = [];
  let memMatched = 0;
  let memMoves = 0;
  let memLock = false;

  function initMemoryGame() {
    const icons = ['🕌', '🌙', '📖', '⭐', '🍎', '🐝'];
    memCards = shuffle([...icons, ...icons]).map((ico, i) => ({ id: i, ico, flipped: false, matched: false }));
    memFlipped = [];
    memMatched = 0;
    memMoves = 0;
    memLock = false;
    drawMemory();
  }

  function drawMemory() {
    const box = getBox();
    if (!box) return;
    box.innerHTML = `
      <div class="kid-card" style="text-align:center;">
        <div style="font-weight:800; color:var(--emerald); font-size:16px;">🃏 لعبة تطابق الذاكرة</div>
        <div style="font-size:12.5px; color:var(--muted); margin:4px 0 10px;">المحاولات: <b>${toAr(memMoves)}</b> • الأزواج: <b>${toAr(memMatched)} / ٦</b></div>
        <div class="mem-grid">
          ${memCards.map(c => `
            <button type="button" class="mem-card ${c.flipped || c.matched ? 'open' : ''} ${c.matched ? 'matched' : ''}" onclick="KidsGames.flipMem(${c.id})">
              ${c.flipped || c.matched ? c.ico : '❓'}
            </button>
          `).join('')}
        </div>
        <button type="button" class="big-btn soft" style="margin-top:12px;" onclick="KidsGames.initMemoryGame()">🔄 جولة جديدة</button>
      </div>`;
  }

  function flipMem(id) {
    if (memLock) return;
    const card = memCards.find(c => c.id === id);
    if (!card || card.flipped || card.matched) return;
    card.flipped = true;
    memFlipped.push(card);
    drawMemory();

    if (memFlipped.length === 2) {
      memMoves++;
      const [a, b] = memFlipped;
      if (a.ico === b.ico) {
        a.matched = b.matched = true;
        memMatched++;
        memFlipped = [];
        drawMemory();
        if (memMatched === 6) {
          addStar(2, 'بطل الذاكرة! فزت باللعبة 🌟');
        } else {
          toast('رائع! زوج متطابق ✨');
        }
      } else {
        memLock = true;
        setTimeout(() => {
          a.flipped = b.flipped = false;
          memFlipped = [];
          memLock = false;
          drawMemory();
        }, 650);
      }
    }
  }

  // 3) سباق الحساب الصغير
  let mathAns = 0;
  let mathStreak = 0;
  function renderMathGame() {
    const box = getBox();
    if (!box) return;
    const isAdd = Math.random() > 0.35;
    let a = Math.floor(Math.random() * 9) + 1;
    let b = Math.floor(Math.random() * 9) + 1;
    if (!isAdd && b > a) [a, b] = [b, a];
    mathAns = isAdd ? a + b : a - b;
    const sym = isAdd ? '+' : '-';
    const set = new Set([mathAns]);
    while (set.size < 3) {
      const cand = Math.max(0, mathAns + (Math.floor(Math.random() * 5) - 2));
      set.add(cand);
    }
    const opts = shuffle(Array.from(set));
    box.innerHTML = `
      <div class="kid-card" style="text-align:center;">
        <div style="font-weight:800; color:var(--emerald); font-size:16px;">🔢 سباق الحساب الصغير</div>
        <div style="font-size:12.5px; color:var(--muted); margin:4px 0;">إجابات صحيحة متتالية: <b>${toAr(mathStreak)}</b></div>
        <div class="game-hero-q" style="direction:ltr;">${a} ${sym} ${b} = ?</div>
        <div class="puzzle-options">
          ${opts.map(v => `<button type="button" class="puzzle-opt" onclick="KidsGames.answerMath(${v}, this)">${toAr(v)}</button>`).join('')}
        </div>
      </div>`;
  }

  function answerMath(val, btn) {
    if (val === mathAns) {
      btn.classList.add('right');
      mathStreak++;
      if (mathStreak % 3 === 0) addStar(1, 'عبقري الرياضيات! 🌟');
      else toast('إجابة صحيحة يا بطل! ⭐');
      setTimeout(renderMathGame, 550);
    } else {
      btn.classList.add('wrong');
      btn.disabled = true;
      mathStreak = 0;
      toast('حاول مرة أخرى 😊');
    }
  }

  // 4) لعبة الألوان
  const COLOR_BANK = [
    { ar: 'أَحْمَر', hex: '#EF4444' },
    { ar: 'أَزْرَق', hex: '#3B82F6' },
    { ar: 'أَخْضَر', hex: '#22C55E' },
    { ar: 'أَصْفَر', hex: '#EAB308' },
    { ar: 'بُرْتُقَالِي', hex: '#F97316' },
    { ar: 'بَنَفْسَجِي', hex: '#A855F7' },
    { ar: 'وَرْدِي', hex: '#EC4899' },
    { ar: 'بُنِّي', hex: '#92400E' }
  ];
  let targetColor = null;

  function renderColorGame() {
    const box = getBox();
    if (!box) return;
    const picks = shuffle(COLOR_BANK).slice(0, 4);
    targetColor = picks[Math.floor(Math.random() * picks.length)];
    box.innerHTML = `
      <div class="kid-card" style="text-align:center;">
        <div style="font-weight:800; color:var(--emerald); font-size:16px;">🎨 أين اللون المطلوب؟</div>
        <div class="game-hero-q" style="font-family:'Amiri',serif;">اختر اللون: <span style="color:#0284C7;">${esc(targetColor.ar)}</span></div>
        <div class="color-game-grid">
          ${picks.map(c => `
            <button type="button" class="color-game-btn" style="background:${c.hex};" onclick="KidsGames.pickColor('${esc(c.ar)}')" aria-label="${esc(c.ar)}"></button>
          `).join('')}
        </div>
      </div>`;
  }

  function pickColor(arName) {
    if (targetColor && arName === targetColor.ar) {
      addStar(1, 'ممتاز! لون صحيح 🎨');
      setTimeout(renderColorGame, 420);
    } else {
      toast('لا، جرّب لوناً آخر يا بطل 😊');
    }
  }

  // 5) لعبة X O (🌙 ضد ⭐)
  let xoBoard = [];
  let xoOver = false;
  const XO_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  function initXOGame() {
    xoBoard = Array(9).fill('');
    xoOver = false;
    drawXO('دورك! اضغط على أي مربع (⭐)');
  }

  function checkWinner(b) {
    for (const [x,y,z] of XO_LINES) {
      if (b[x] && b[x] === b[y] && b[y] === b[z]) return b[x];
    }
    return b.every(Boolean) ? 'draw' : '';
  }

  function drawXO(status) {
    const box = getBox();
    if (!box) return;
    box.innerHTML = `
      <div class="kid-card" style="text-align:center;">
        <div style="font-weight:800; color:var(--emerald); font-size:16px;">⭕ لعبة النجمة والهلال (X O)</div>
        <div style="font-size:13.5px; font-weight:700; color:var(--muted); margin:6px 0 10px;">${esc(status)}</div>
        <div class="xo-grid">
          ${xoBoard.map((cell, i) => `<button type="button" class="xo-cell" onclick="KidsGames.playXO(${i})">${cell}</button>`).join('')}
        </div>
        <button type="button" class="big-btn soft" style="margin-top:12px;" onclick="KidsGames.initXOGame()">🔄 لعبة جديدة</button>
      </div>`;
  }

  function playXO(i) {
    if (xoOver || xoBoard[i]) return;
    xoBoard[i] = '⭐';
    let w = checkWinner(xoBoard);
    if (w) {
      xoOver = true;
      if (w === '⭐') { addStar(2, 'فزت يا بطل! 🏆'); drawXO('مبروك! فزت أنت ⭐'); }
      else drawXO('تعادل جميل! جرّب مرة أخرى');
      return;
    }
    const empties = xoBoard.map((v, idx) => v ? -1 : idx).filter(idx => idx >= 0);
    if (empties.length) {
      const bot = empties[Math.floor(Math.random() * empties.length)];
      xoBoard[bot] = '🌙';
    }
    w = checkWinner(xoBoard);
    if (w) {
      xoOver = true;
      if (w === '🌙') drawXO('فاز الهلال! العب مرة أخرى 😊');
      else drawXO('تعادل جميل! جرّب مرة أخرى');
      return;
    }
    drawXO('دورك! (⭐)');
  }

  // 6) لعبة عدّ الفواكه
  let countAns = 0;
  function renderCountGame() {
    const box = getBox();
    if (!box) return;
    const fruits = ['🍎', '🍊', '🍓', '🍌', '🍇', '🍉'];
    const ico = fruits[Math.floor(Math.random() * fruits.length)];
    countAns = Math.floor(Math.random() * 8) + 2; // 2..9
    const set = new Set([countAns]);
    while (set.size < 3) {
      const cand = Math.max(1, Math.min(10, countAns + (Math.floor(Math.random() * 5) - 2)));
      set.add(cand);
    }
    const opts = shuffle(Array.from(set));
    box.innerHTML = `
      <div class="kid-card" style="text-align:center;">
        <div style="font-weight:800; color:var(--emerald); font-size:16px;">🧺 لعبة عدّ الفواكه</div>
        <div style="font-size:13px; color:var(--muted); margin:4px 0;">عُدّ الفواكه واختر الرقم الصحيح!</div>
        <div class="count-game-tray">${ico.repeat(countAns)}</div>
        <div class="puzzle-options">
          ${opts.map(v => `<button type="button" class="puzzle-opt" onclick="KidsGames.answerCount(${v}, this)">${toAr(v)}</button>`).join('')}
        </div>
      </div>`;
  }

  function answerCount(val, btn) {
    if (val === countAns) {
      btn.classList.add('right');
      addStar(1, 'شاطر في العدّ! 🧺');
      setTimeout(renderCountGame, 550);
    } else {
      btn.classList.add('wrong');
      btn.disabled = true;
      toast('عُدّهم بهدوء مرة تانية 😊');
    }
  }


  // 7) لعبة التقاط النجوم والتفاح (Canvas Arcade)
  function initCatchGame() {
    const box = getBox();
    if (!box) return;
    box.innerHTML = `
      <div class="kid-card" style="text-align:center; padding:10px;">
        <div style="font-weight:800; color:var(--emerald); font-size:15.5px;">🍎 التقاط النجوم والتفاح</div>
        <div id="catch-hud" style="font-size:13px; font-weight:800; color:var(--muted); margin:4px 0 6px;">النقاط: ٠ • ❤️❤️❤️</div>
        <canvas id="catch-canvas" width="320" height="360" class="arcade-canvas"></canvas>
        <div style="font-size:11.5px; color:var(--muted); margin-top:4px;">حرّك السلة بإصبعك أو بالماوس لالتقاط ⭐ و 🍎 وتفادي 💣</div>
        <button type="button" class="big-btn soft" style="margin-top:8px;" onclick="KidsGames.initCatchGame()">🔄 العب من جديد</button>
      </div>`;
    const canvas = document.getElementById('catch-canvas');
    const ctx = canvas.getContext('2d');
    const hud = document.getElementById('catch-hud');
    let basketX = 160, score = 0, lives = 3, over = false;
    let items = [], spawnTick = 0;

    function moveBasket(clientX) {
      const r = canvas.getBoundingClientRect();
      basketX = Math.max(30, Math.min(290, (clientX - r.left) * (canvas.width / r.width)));
    }
    canvas.addEventListener('pointermove', e => moveBasket(e.clientX));
    canvas.addEventListener('pointerdown', e => moveBasket(e.clientX));

    function tick() {
      if (over) return;
      ctx.fillStyle = '#0F2B46';
      ctx.fillRect(0, 0, 320, 360);
      // twinkling stars bg
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(40, 40, 2, 2); ctx.fillRect(260, 80, 2, 2); ctx.fillRect(150, 25, 2, 2);

      spawnTick++;
      if (spawnTick % 36 === 0) {
        const rnd = Math.random();
        const type = rnd < 0.22 ? 'bad' : (rnd < 0.62 ? 'apple' : 'star');
        items.push({ x: 24 + Math.random() * 272, y: -15, vy: 2.3 + Math.min(2.5, score * 0.06), type });
      }

      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy;
        const ico = it.type === 'bad' ? '💣' : (it.type === 'apple' ? '🍎' : '⭐');
        ctx.fillText(ico, it.x, it.y);
        if (it.y >= 305 && it.y <= 345 && Math.abs(it.x - basketX) < 38) {
          if (it.type === 'bad') { lives--; }
          else { score += (it.type === 'star' ? 2 : 1); }
          items.splice(i, 1);
        } else if (it.y > 370) {
          items.splice(i, 1);
        }
      }

      // Draw basket
      ctx.font = '44px sans-serif';
      ctx.fillText('🧺', basketX, 340);

      if (hud) hud.textContent = `النقاط: ${toAr(score)} • ${'❤️'.repeat(Math.max(0, lives))}`;
      if (lives <= 0) {
        over = true;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(0, 0, 320, 360);
        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 26px Cairo, sans-serif';
        ctx.fillText('انتهت اللعبة!', 160, 165);
        ctx.font = 'bold 18px Cairo, sans-serif';
        ctx.fillText(`نقاطك: ${toAr(score)}`, 160, 200);
        if (score >= 5) addStar(Math.min(3, Math.floor(score / 8) + 1), 'بطل التقاط النجوم! ⭐');
        return;
      }
      activeLoop = requestAnimationFrame(tick);
    }
    tick();
  }

  // 8) لوحة الرسم والتلوين الحرة
  function initPaintGame() {
    const box = getBox();
    if (!box) return;
    const palette = ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#3B82F6', '#A855F7', '#EC4899', '#1E293B', '#FFFFFF'];
    const stamps = ['⭐', '🌙', '🕌', '❤️', '🌸', '🦋'];
    box.innerHTML = `
      <div class="kid-card" style="text-align:center; padding:10px;">
        <div style="font-weight:800; color:var(--emerald); font-size:15.5px;">🎨 لوحة الرسم والتلوين</div>
        <canvas id="paint-canvas" width="320" height="300" class="arcade-canvas" style="background:#FFFFFF; border-color:#2196F3;"></canvas>
        <div class="paint-palette">
          ${palette.map((c, i) => `<button type="button" class="paint-dot ${i === 4 ? 'active' : ''}" style="background:${c};" onclick="KidsGames.setPaintColor('${c}', this)"></button>`).join('')}
        </div>
        <div class="paint-palette" style="margin-top:6px;">
          ${stamps.map(s => `<button type="button" class="paint-stamp" onclick="KidsGames.setPaintStamp('${s}', this)">${s}</button>`).join('')}
        </div>
        <div class="btn-row" style="margin-top:8px;">
          <button type="button" class="big-btn soft" onclick="KidsGames.clearPaint()">🧽 مسح اللوحة</button>
          <button type="button" class="big-btn gold" onclick="KidsGames.rewardPaint()">أنهيت رسمتي! ⭐</button>
        </div>
      </div>`;
    const canvas = document.getElementById('paint-canvas');
    const ctx = canvas.getContext('2d');
    window._paintState = { color: '#3B82F6', stamp: '', drawing: false, lastX: 0, lastY: 0, canvas, ctx };

    function pos(e) {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
    }
    canvas.addEventListener('pointerdown', e => {
      const st = window._paintState;
      const p = pos(e);
      if (st.stamp) {
        ctx.font = '32px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(st.stamp, p.x, p.y + 10);
        return;
      }
      st.drawing = true; st.lastX = p.x; st.lastY = p.y;
    });
    canvas.addEventListener('pointermove', e => {
      const st = window._paintState;
      if (!st.drawing || st.stamp) return;
      const p = pos(e);
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.color === '#FFFFFF' ? 18 : 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(st.lastX, st.lastY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      st.lastX = p.x; st.lastY = p.y;
    });
    window.addEventListener('pointerup', () => { if (window._paintState) window._paintState.drawing = false; });
  }

  function setPaintColor(c, btn) {
    if (!window._paintState) return;
    window._paintState.color = c;
    window._paintState.stamp = '';
    document.querySelectorAll('.paint-dot, .paint-stamp').forEach(el => el.classList.remove('active'));
    btn.classList.add('active');
  }
  function setPaintStamp(s, btn) {
    if (!window._paintState) return;
    window._paintState.stamp = s;
    document.querySelectorAll('.paint-dot, .paint-stamp').forEach(el => el.classList.remove('active'));
    btn.classList.add('active');
  }
  function clearPaint() {
    if (!window._paintState) return;
    window._paintState.ctx.clearRect(0, 0, 320, 300);
  }
  function rewardPaint() {
    addStar(1, 'فنان رائع! رسمة جميلة 🎨');
  }

  // 9) تحطيم الطوب (Star Breaker)
  function initBreakerGame() {
    const box = getBox();
    if (!box) return;
    box.innerHTML = `
      <div class="kid-card" style="text-align:center; padding:10px;">
        <div style="font-weight:800; color:var(--emerald); font-size:15.5px;">🧱 تحطيم الطوب الملوّن</div>
        <div id="brk-hud" style="font-size:13px; font-weight:800; color:var(--muted); margin:4px 0 6px;">النقاط: ٠</div>
        <canvas id="brk-canvas" width="320" height="340" class="arcade-canvas"></canvas>
        <div style="font-size:11.5px; color:var(--muted); margin-top:4px;">حرّك المضرب بإصبعك لتكسر كل الطوب الملوّن!</div>
        <button type="button" class="big-btn soft" style="margin-top:8px;" onclick="KidsGames.initBreakerGame()">🔄 جولة جديدة</button>
      </div>`;
    const canvas = document.getElementById('brk-canvas');
    const ctx = canvas.getContext('2d');
    const hud = document.getElementById('brk-hud');

    let px = 160, pw = 72, bx = 160, by = 240, vx = 2.6, vy = -2.8, score = 0, over = false;
    const colors = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6'];
    const bricks = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        bricks.push({ x: 14 + c * 49, y: 24 + r * 24, w: 44, h: 18, color: colors[r], alive: true });
      }
    }

    function moveP(clientX) {
      const r = canvas.getBoundingClientRect();
      px = Math.max(pw / 2, Math.min(320 - pw / 2, (clientX - r.left) * (320 / r.width)));
    }
    canvas.addEventListener('pointermove', e => moveP(e.clientX));
    canvas.addEventListener('pointerdown', e => moveP(e.clientX));

    function tick() {
      if (over) return;
      ctx.fillStyle = '#0B1E36';
      ctx.fillRect(0, 0, 320, 340);

      bx += vx; by += vy;
      if (bx < 8 || bx > 312) vx = -vx;
      if (by < 8) vy = -vy;
      if (by > 306 && by < 322 && Math.abs(bx - px) < pw / 2 + 6 && vy > 0) {
        vy = -Math.abs(vy);
        vx += (bx - px) * 0.04;
      }

      let left = 0;
      for (const b of bricks) {
        if (!b.alive) continue;
        left++;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        if (bx > b.x && bx < b.x + b.w && by > b.y && by < b.y + b.h) {
          b.alive = false;
          vy = -vy;
          score += 5;
        }
      }

      // paddle & ball
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(px - pw / 2, 312, pw, 12);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();

      if (hud) hud.textContent = `النقاط: ${toAr(score)} • المتبقي: ${toAr(left)}`;

      if (left === 0 || by > 346) {
        over = true;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(0, 0, 320, 340);
        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 24px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(left === 0 ? 'فزت يا بطل! 🏆' : 'حاول مرة أخرى!', 160, 170);
        if (left === 0) addStar(2, 'بطل تحطيم الطوب! 🏆');
        return;
      }
      activeLoop = requestAnimationFrame(tick);
    }
    tick();
  }

  // 10) لعبة فرقعة الفقاعات (Bubble Pop)
  function initBubbleGame() {
    const box = getBox();
    if (!box) return;
    box.innerHTML = `
      <div class="kid-card" style="text-align:center; padding:10px;">
        <div style="font-weight:800; color:var(--emerald); font-size:15.5px;">🫧 فرقعة الفقاعات</div>
        <div id="bub-hud" style="font-size:13px; font-weight:800; color:var(--muted); margin:4px 0 6px;">النقاط: ٠ • الوقت: ٢٠</div>
        <div id="bub-arena" class="bub-arena"></div>
        <button type="button" class="big-btn soft" style="margin-top:8px;" onclick="KidsGames.initBubbleGame()">🔄 جولة جديدة</button>
      </div>`;
    const arena = document.getElementById('bub-arena');
    const hud = document.getElementById('bub-hud');
    let score = 0, timeLeft = 20;
    const colors = ['#38BDF8', '#F472B6', '#34D399', '#FBBF24', '#A78BFA'];

    function spawnBubble() {
      if (timeLeft <= 0 || !arena) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bub-item';
      const sz = 44 + Math.floor(Math.random() * 24);
      b.style.width = sz + 'px';
      b.style.height = sz + 'px';
      b.style.left = (Math.random() * 78 + 4) + '%';
      b.style.top = (Math.random() * 72 + 6) + '%';
      b.style.background = colors[Math.floor(Math.random() * colors.length)];
      b.textContent = '✨';
      b.onclick = () => {
        score++;
        b.remove();
        if (hud) hud.textContent = `النقاط: ${toAr(score)} • الوقت: ${toAr(timeLeft)}`;
        spawnBubble();
      };
      arena.appendChild(b);
      setTimeout(() => b.remove(), 2200);
    }

    for (let i = 0; i < 4; i++) spawnBubble();
    activeTimer = setInterval(() => {
      timeLeft--;
      spawnBubble();
      if (hud) hud.textContent = `النقاط: ${toAr(score)} • الوقت: ${toAr(Math.max(0, timeLeft))}`;
      if (timeLeft <= 0) {
        clearInterval(activeTimer);
        activeTimer = null;
        if (arena) arena.innerHTML = `<div style="padding-top:100px; font-weight:800; font-size:20px; color:var(--emerald);">انتهى الوقت! فرّعت ${toAr(score)} فقاعة 🎉</div>`;
        if (score >= 8) addStar(2, 'بطل الفقاعات! 🫧');
      }
    }, 1000);
  }

  window.KidsGames = {
    openGame,
    backToGamesHub,
    initMemoryGame,
    flipMem,
    renderMathGame,
    answerMath,
    renderColorGame,
    pickColor,
    initXOGame,
    playXO,
    renderCountGame,
    answerCount,
    initCatchGame,
    initPaintGame,
    setPaintColor,
    setPaintStamp,
    clearPaint,
    rewardPaint,
    initBreakerGame,
    initBubbleGame
  };
})();
