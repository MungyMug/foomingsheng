// ------------------------------------------------------------
//  Background engine: one canvas, one loop, several "worlds".
//  Each world lives in /worlds and registers itself in window.BG_WORLDS.
//  The engine handles layout measuring, input, the HUD and switching.
//
//  World interface (all optional except id/label):
//    id, label, hint (HTML), front (draw over content?)
//    enter(api)  exit(api)  measure(api)  step(dt)  draw(ctx, dt)
//    click(worldX, worldY, e)  move(screenX, screenY)
// ------------------------------------------------------------
(function () {
  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WORLDS = window.BG_WORLDS || [];
  const ORDER = [...WORLDS.map((w) => w.id), 'off'];

  const elScore = document.getElementById('score');
  const elScoreText = document.getElementById('score-text');
  const elHint = document.getElementById('hint');
  const btn = document.getElementById('world-toggle');

  let sparks = [];

  // ---------- shared helpers handed to every world ----------
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rectOf = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height };
  };
  const inside = (x, y, r, pad) => x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;

  const api = {
    ctx, HUD_H: 64,
    W: 0, H: 0, dpr: 1, docH: 0,
    solids: [], clears: [],
    get scrollY() { return scrollY; },
    small: () => innerWidth < 720,
    rng,
    blocked(x, y, pad) {
      return api.solids.some((r) => inside(x, y, r, pad)) || api.clears.some((r) => inside(x, y, r, pad));
    },
    insideSolid(x, y, pad) { return api.solids.some((r) => inside(x, y, r, pad)); },
    burst(x, y, color, n, power = 1) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = (120 + Math.random() * 260) * power;
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120 * power, life: 0.5 + Math.random() * 0.4, color });
      }
    },
    setScore(html, bump) {
      elScoreText.innerHTML = html;
      if (bump) { elScore.classList.remove('bump'); void elScore.offsetWidth; elScore.classList.add('bump'); }
    },
    toast(html, ms) { if (window.showToast) window.showToast(html, ms); }
  };

  // ---------- layout ----------
  function measure() {
    api.dpr = Math.min(devicePixelRatio || 1, 2);
    api.W = innerWidth; api.H = innerHeight;
    canvas.width = Math.round(api.W * api.dpr); canvas.height = Math.round(api.H * api.dpr);
    api.docH = document.documentElement.scrollHeight;
    api.solids = [...document.querySelectorAll('[data-solid]')].map(rectOf);
    api.clears = [...document.querySelectorAll('[data-clear]')].map(rectOf);
    if (current && current.measure) current.measure(api);
    if (!running) render(0);
  }

  // ---------- loop ----------
  // fade: how visible the moving things (balls, coins, sparks) are, 0..1.
  // Pausing fades them out, then the loop stops; Play fades them back in.
  const FADE_TIME = 0.35;
  let current = null, running = false, last = 0, paused = false;
  let fade = 1, fadeTarget = 1;
  Object.defineProperty(api, 'fade', { get: () => fade });

  function render(dt) {
    const { dpr, W, H } = api;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!current) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, -scrollY * dpr); // world space
    current.draw && current.draw(ctx, dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, -scrollY * dpr);
    for (const s of sparks) {
      ctx.globalAlpha = Math.min(1, s.life * 2) * fade;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000 || 0, 1 / 30);
    last = now;
    if (fade !== fadeTarget) {
      const d = dt / FADE_TIME;
      fade = fadeTarget > fade ? Math.min(fadeTarget, fade + d) : Math.max(fadeTarget, fade - d);
    }
    if (!paused) {
      current.step && current.step(dt);
      for (const s of sparks) { s.vy += 700 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
      sparks = sparks.filter((s) => s.life > 0);
    }
    render(paused ? 0 : dt);
    if (paused && fade === fadeTarget) { running = false; return; } // fully faded: rest
    requestAnimationFrame(frame);
  }
  function start() {
    if (running || !current || document.hidden) return;
    if (paused && fade === fadeTarget) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }
  function stop() { running = false; }

  // ---------- switching worlds ----------
  function setWorld(id, announce) {
    if (current && current.exit) current.exit(api);
    stop();
    sparks = [];
    current = WORLDS.find((w) => w.id === id) || null;
    localStorage.setItem('world', current ? current.id : 'off');
    document.body.dataset.world = current ? current.id : 'off';
    canvas.classList.toggle('front', !!(current && current.front));
    elScore.hidden = !current;
    if (elHint) {
      elHint.classList.remove('done');
      elHint.innerHTML = current ? current.hint : 'Background is off. Press <span class="key">Game</span> above to turn it on.';
    }
    if (current) {
      current.enter && current.enter(api);
      current.measure && current.measure(api);
      start();
      if (announce) api.toast(`<b>${current.label}</b> &middot; ${current.hint.replace(/<[^>]+>/g, '')}`, 3800);
    }
    render(0);
  }
  // ---------- pause / play ----------
  // Pausing freezes the game and fades the balls, coins and sparks away (pegs
  // and slots stay). Clicks do nothing while paused. Every visit starts running.
  function setPaused(p, announce) {
    paused = p;
    localStorage.removeItem('paused'); // pause is not remembered: every visit starts running
    document.body.dataset.paused = p ? 'yes' : 'no';
    btn.setAttribute('aria-pressed', String(p));
    btn.title = p ? 'Resume the background game' : 'Pause the background game';
    btn.innerHTML = p ? '<b>&#9654;</b> Play' : '<b>&#10074;&#10074;</b> Pause';
    fadeTarget = p ? 0 : 1;
    if (!announce) fade = fadeTarget; // on page load: no fade animation
    if (paused && fade === fadeTarget) { stop(); render(0); } else start();
    if (announce) api.toast(p ? 'Background paused. Press <b>Play</b> to bring it back.' : 'Background running again.', 2600);
  }
  btn.addEventListener('click', () => setPaused(!paused, true));

  // ---------- input ----------
  document.addEventListener('pointerdown', (e) => {
    if (!current || !current.click || paused || e.button !== 0) return;
    if (e.target.closest('a, button, input, textarea, [data-solid], .hud')) return;
    current.click(e.clientX, e.clientY + scrollY, e);
    if (elHint) elHint.classList.add('done');
  });
  addEventListener('pointermove', (e) => { if (current && current.move) current.move(e.clientX, e.clientY, e); }, { passive: true });
  addEventListener('scroll', () => { if (!running) render(0); }, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  let resizeTimer;
  const remeasure = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(measure, 120); };
  addEventListener('resize', remeasure);
  new ResizeObserver(remeasure).observe(document.body);

  // ---------- boot ----------
  // Always start with the game running (pause only lasts for this visit).
  const startPaused = false;
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => {
    measure();
    paused = startPaused;
    setWorld(ORDER[0], false);
    setPaused(startPaused, false);
  });
})();
