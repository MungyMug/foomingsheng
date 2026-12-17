// ------------------------------------------------------------
//  World: PLINKO
//  Balls rain from the sky, bounce off pegs and land on the page's
//  cards. Click empty space to drop your own ball.
//
//  Scoring:
//   - One row of slots sits at the bottom of the "bonus board"
//     (#bonus in index.html), near the end of the page. Your balls
//     score the slot's value when they drop in; edges pay more.
//   - A ball has to bounce off at least MIN_PEGS pegs to score,
//     so dropping straight into a slot earns nothing.
//   - Coins are worth COIN_PTS each.
//   - Rain balls never score; they just fall into the slots.
//
//  Readability: pegs are almost invisible at rest and light up
//  near the cursor and near falling balls. Pegs close to text
//  stay dimmer still.
// ------------------------------------------------------------
(function () {
  const GRAVITY = 1700;
  const PEG_GAP = 62;
  const PEG_R = 3;
  const BALL_R = [6, 9];
  const BOUNCE_PEG = 0.55;
  const BOUNCE_SOLID = 0.35;
  const RAIN_EVERY = 1.1;
  const REST_FADE = 2.2;
  const COLORS = ['#ff6b5b', '#ffd166', '#5ef2c2', '#7aa2ff', '#c792ea'];

  // scoring
  const MIN_PEGS = 3;
  const COIN_PTS = 100;
  const SLOT_VALUES = [10, 25, 50, 100, 250]; // centre → edge
  const SLOT_TIER_COLORS = ['#9aa3c7', '#7aa2ff', '#5ef2c2', '#ffd166', '#ff6b5b'];
  const POST_H = 30;
  const POST_W = 4;

  // peg visibility
  const PEG_ALPHA = 0.07;        // at rest, open space
  const PEG_ALPHA_NEAR_TEXT = 0.03;
  const NEAR_TEXT = 70;          // px from content that counts as "near text"
  const CURSOR_LIGHT_R = 170;
  const BALL_LIGHT_R = 90;

  let api;
  let pegRows = new Map(), coins = [], balls = [], slotRows = [], popups = [];
  const collected = new Set();
  let rainTimer = 0, rainBoost = 0, lastScroll = 0, t = 0;
  let score = 0, best = +(localStorage.getItem('plinko-best') || 0);
  let toldFirstCoin = false, toldFirstScore = false, toldNoPegs = false;
  let mouse = null; // screen coords
  let oy = 0;        // scroll offset used while drawing (world y - oy = screen y)

  const W = {
    id: 'plinko',
    label: 'Plinko',
    hint: '<span class="key">Click</span> empty space to drop a ball. Grab the coins, then try the bonus board at the bottom.',

    enter(a) { api = a; lastScroll = scrollY; },
    exit() { balls = []; popups = []; },

    measure() {
      const gap = pegGap();

      // one slot row at the bottom of the bonus board, near the end of the page
      const small = api.small();
      const board = document.getElementById('bonus');
      slotRows = (board && board.offsetHeight ? [board] : []).map((el) => {
        const r = el.getBoundingClientRect();
        const y = r.bottom + scrollY - POST_H - 10;
        let n = Math.round(api.W / (small ? 70 : 110));
        n = Math.max(5, Math.min(13, n % 2 ? n : n + 1));
        const w = api.W / n;
        const slots = [];
        for (let i = 0; i < n; i++) {
          const d = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2); // 0 centre … 1 edge
          const tier = Math.round(d * (SLOT_VALUES.length - 1));
          slots.push({ value: SLOT_VALUES[tier], tier, flash: 0 });
        }
        const posts = [];
        for (let i = 1; i < n; i++) posts.push({ x: i * w - POST_W / 2, y, w: POST_W, h: POST_H });
        return { y, w, slots, posts };
      });
      const nearSlots = (y) => slotRows.some((s) => y > s.y - 34 && y < s.y + POST_H + 46);

      // pegs
      pegRows = new Map();
      const content = [...api.solids, ...api.clears];
      let row = 0;
      for (let y = api.HUD_H + 140; y < api.docH - 40; y += gap * 0.87, row++) {
        const off = row % 2 ? gap / 2 : 0;
        const pegs = [];
        if (!nearSlots(y)) {
          for (let x = off + gap / 2; x < api.W; x += gap) {
            if (api.blocked(x, y, 22)) continue;
            const nearText = content.some((r) =>
              x > r.x - NEAR_TEXT && x < r.x + r.w + NEAR_TEXT && y > r.y - NEAR_TEXT && y < r.y + r.h + NEAR_TEXT);
            pegs.push({ x, y, glow: 0, base: nearText ? PEG_ALPHA_NEAR_TEXT : PEG_ALPHA });
          }
        }
        pegRows.set(row, { y, pegs });
      }

      // coins
      const rand = api.rng(1337);
      coins = [];
      const want = Math.min(24, Math.max(8, Math.round(api.docH / 520)));
      let tries = 0;
      while (coins.length < want && tries++ < 4000) {
        const y = api.HUD_H + 220 + rand() * (api.docH - api.HUD_H - 320);
        const x = 20 + rand() * (api.W - 40);
        if (api.blocked(x, y, 36) || nearSlots(y)) continue;
        if (coins.some((c) => Math.hypot(c.x - x, c.y - y) < 160)) continue;
        coins.push({ x, y, r: 10, phase: rand() * 6.28 });
      }
      coins.sort((a, b) => a.y - b.y);
      coins.forEach((c, i) => (c.id = i));
      hud(false);
    },

    click(x, y) {
      spawn(x, y, (Math.random() - 0.5) * 40, -60, true);
      api.burst(x, y, '#ffffff', 6, 0.6);
    },

    move(x, y) { mouse = { x, y }; },

    step(dt) {
      const sub = 3;
      for (let i = 0; i < sub; i++) step(dt / sub);
      for (const p of popups) { p.y -= 40 * dt; p.life -= dt; }
      popups = popups.filter((p) => p.life > 0);
      for (const s of slotRows) for (const sl of s.slots) if (sl.flash > 0) sl.flash = Math.max(0, sl.flash - dt * 2);
    },

    draw(ctx, dt) {
      // Draw in screen space (y - oy). Chrome drops small GPU-drawn circles at
      // large page coordinates (~4000px+), so pegs and balls vanished near the end.
      oy = scrollY;
      ctx.setTransform(api.dpr, 0, 0, api.dpr, 0, 0);
      const top = scrollY - 40, bottom = scrollY + api.H + 40;
      drawPegs(ctx, dt, top, bottom);
      drawSlots(ctx, top, bottom);
      drawCoins(ctx, top, bottom);
      drawBalls(ctx, top, bottom);
      drawPopups(ctx);
    }
  };

  // ---------- drawing ----------
  function drawPegs(ctx, dt, top, bottom) {
    const mx = mouse ? mouse.x : -9999, my = mouse ? mouse.y + scrollY : -9999;
    const near = balls.filter((b) => b.y > top - BALL_LIGHT_R && b.y < bottom + BALL_LIGHT_R);
    for (const R of pegRows.values()) {
      if (R.y < top || R.y > bottom) continue;
      for (const p of R.pegs) {
        let light = 0;
        const dmx = p.x - mx, dmy = p.y - my;
        if (Math.abs(dmx) < CURSOR_LIGHT_R && Math.abs(dmy) < CURSOR_LIGHT_R)
          light = Math.max(light, 1 - Math.hypot(dmx, dmy) / CURSOR_LIGHT_R);
        for (const b of near) {
          const dx = p.x - b.x, dy = p.y - b.y;
          if (Math.abs(dx) > BALL_LIGHT_R || Math.abs(dy) > BALL_LIGHT_R) continue;
          light = Math.max(light, (1 - Math.hypot(dx, dy) / BALL_LIGHT_R) * 0.8);
        }
        const a = p.base + light * 0.3 + p.glow * 0.7;
        ctx.fillStyle = `rgba(200, 210, 255, ${Math.min(1, a)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y - oy, PEG_R + p.glow * 1.5 + light * 0.6, 0, 6.283); ctx.fill();
        if (p.glow > 0) p.glow = Math.max(0, p.glow - dt * 2.5);
      }
    }
  }

  function drawSlots(ctx, top, bottom) {
    ctx.font = `700 ${api.small() ? 10 : 11}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    for (const S of slotRows) {
      if (S.y + POST_H < top || S.y > bottom) continue;
      S.slots.forEach((sl, i) => {
        const x = i * S.w, col = SLOT_TIER_COLORS[sl.tier];
        if (sl.flash > 0) {
          const g = ctx.createLinearGradient(0, S.y - oy, 0, S.y - oy + POST_H);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(1, hexA(col, 0.35 * sl.flash));
          ctx.fillStyle = g;
          ctx.fillRect(x + POST_W / 2, S.y - oy, S.w - POST_W, POST_H);
        }
        ctx.fillStyle = hexA(col, 0.18 + sl.flash * 0.5);
        ctx.fillRect(x + 6, S.y - oy + POST_H - 2, S.w - 12, 2);
        ctx.fillStyle = hexA(col, 0.4 + sl.flash * 0.6);
        ctx.fillText(sl.value, x + S.w / 2, S.y - oy + POST_H - 9);
      });
      ctx.fillStyle = 'rgba(200, 210, 255, 0.16)';
      for (const p of S.posts) {
        ctx.beginPath(); ctx.roundRect(p.x, p.y - oy, p.w, p.h, 2); ctx.fill();
      }
    }
  }

  function drawCoins(ctx, top, bottom) {
    if (api.fade <= 0) return;
    ctx.globalAlpha = api.fade;
    for (const c of coins) {
      if (collected.has(c.id) || c.y < top || c.y > bottom) continue;
      const spin = Math.abs(Math.cos(t * 2.4 + c.phase));
      ctx.save();
      ctx.translate(c.x, c.y - oy + Math.sin(t * 2 + c.phase) * 3);
      ctx.shadowColor = 'rgba(255, 209, 102, 0.7)'; ctx.shadowBlur = 14;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.ellipse(0, 0, Math.max(2, c.r * spin), c.r, 0, 0, 6.283); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#e0a93a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, Math.max(0.5, c.r * spin * 0.55), c.r * 0.55, 0, 0, 6.283); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawBalls(ctx, top, bottom) {
    for (const b of balls) {
      if (b.y < top || b.y > bottom) continue;
      // your balls and rain balls look identical
      ctx.globalAlpha = Math.max(0, b.alpha) * api.fade;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y - oy, b.r, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - oy - b.r * 0.35, b.r * 0.3, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPopups(ctx) {
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (const p of popups) {
      ctx.globalAlpha = Math.min(1, p.life * 2) * api.fade;
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y - oy);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- game logic ----------
  function hud(bump) {
    const got = coins.filter((c) => collected.has(c.id)).length;
    api.setScore(
      `<i class="ico coin"></i><b>${got}</b>/${coins.length}<span class="sep">&middot;</span><b>${score.toLocaleString()}</b> pts`,
      bump);
    const el = document.getElementById('score');
    if (el) el.title = `Score: ${score.toLocaleString()} · Best: ${best.toLocaleString()}`;
  }

  function addScore(pts, x, y, color) {
    score += pts;
    if (score > best) { best = score; localStorage.setItem('plinko-best', best); }
    popups.push({ x, y, text: `+${pts}`, color, life: 1.1 });
    hud(true);
  }

  function popup(x, y, text, color) { popups.push({ x, y, text, color, life: 1.3 }); }

  function pegGap() { return api.small() ? PEG_GAP * 0.85 : PEG_GAP; }

  function spawn(x, y, vx, vy, player) {
    const max = api.small() ? 35 : 80;
    if (balls.length >= max) {
      const i = balls.findIndex((b) => !b.player && b.rest > 0.3);
      balls.splice(i >= 0 ? i : 0, 1);
    }
    const r = BALL_R[0] + Math.random() * (BALL_R[1] - BALL_R[0]);
    balls.push({ x, y, vx, vy, r, color: COLORS[(Math.random() * COLORS.length) | 0], rest: 0, alpha: 1, player: !!player, hits: 0 });
  }

  // returns 0 no contact, 1 touching, 2 bounced
  function collideCircle(b, px, py, pr, bounce) {
    const dx = b.x - px, dy = b.y - py, d2 = dx * dx + dy * dy, min = b.r + pr;
    if (d2 >= min * min || d2 === 0) return 0;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
    b.x = px + nx * min; b.y = py + ny * min;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + bounce) * vn * nx; b.vy -= (1 + bounce) * vn * ny;
      b.vx += (Math.random() - 0.5) * 30;
      return 2;
    }
    return 1;
  }

  function collideRect(b, r, bounce) {
    const cx = Math.max(r.x, Math.min(b.x, r.x + r.w)), cy = Math.max(r.y, Math.min(b.y, r.y + r.h));
    const dx = b.x - cx, dy = b.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= b.r * b.r) return;
    if (d2 === 0) { b.y = r.y - b.r; b.vy = Math.min(b.vy, 0); return; }
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
    b.x = cx + nx * b.r; b.y = cy + ny * b.r;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + bounce) * vn * nx; b.vy -= (1 + bounce) * vn * ny;
      b.vx *= 0.985;
    }
  }

  function catchInSlot(b, S) {
    const i = Math.max(0, Math.min(S.slots.length - 1, Math.floor(b.x / S.w)));
    const sl = S.slots[i], col = SLOT_TIER_COLORS[sl.tier];
    const cx = i * S.w + S.w / 2;
    b.alpha = 0; // consumed
    if (!b.player) { sl.flash = Math.max(sl.flash, 0.35); return; }
    sl.flash = 1;
    if (b.hits >= MIN_PEGS) {
      addScore(sl.value, cx, S.y - 6, col);
      api.burst(cx, S.y + POST_H - 6, col, sl.tier >= 3 ? 22 : 10, sl.tier >= 3 ? 1 : 0.6);
      if (!toldFirstScore) {
        toldFirstScore = true;
        api.toast('Scored! The edge slots pay the most.', 3800);
      }
    } else {
      popup(cx, S.y - 6, 'no pegs, no points', '#9aa3c7');
      if (!toldNoPegs) {
        toldNoPegs = true;
        api.toast(`Balls need to bounce off ${MIN_PEGS}+ pegs to score. Drop from higher up.`, 3800);
      }
    }
  }

  function step(dt) {
    t += dt;
    const ds = Math.abs(scrollY - lastScroll);
    lastScroll = scrollY;
    rainBoost = Math.min(rainBoost + ds * 0.004, 6) * Math.pow(0.25, dt);
    rainTimer -= dt * (1 + rainBoost);
    if (rainTimer <= 0) {
      rainTimer = RAIN_EVERY * (0.6 + Math.random() * 0.8) * (api.small() ? 1.8 : 1);
      spawn(20 + Math.random() * (api.W - 40), scrollY + api.HUD_H - 10, (Math.random() - 0.5) * 60, 0, false);
    }

    const gap = pegGap();
    for (const b of balls) {
      const prevY = b.y;
      b.vy += GRAVITY * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.6; }
      if (b.x > api.W - b.r) { b.x = api.W - b.r; b.vx = -Math.abs(b.vx) * 0.6; }

      const row = Math.round((b.y - (api.HUD_H + 140)) / (gap * 0.87));
      for (let k = row - 1; k <= row + 1; k++) {
        const R = pegRows.get(k);
        if (!R) continue;
        for (const p of R.pegs) {
          if (Math.abs(p.x - b.x) > 20) continue;
          const hit = collideCircle(b, p.x, p.y, PEG_R, BOUNCE_PEG);
          if (hit) p.glow = 1;
          if (hit === 2 && b.player) b.hits++;
        }
      }
      for (const r of api.solids) {
        if (b.y + b.r < r.y || b.y - b.r > r.y + r.h || b.x + b.r < r.x || b.x - b.r > r.x + r.w) continue;
        collideRect(b, r, BOUNCE_SOLID);
      }
      for (const S of slotRows) {
        if (b.y + b.r < S.y - 4 || b.y - b.r > S.y + POST_H + 4) continue;
        for (const p of S.posts) collideRect(b, p, BOUNCE_PEG);
        const line = S.y + POST_H - 6;
        if (prevY < line && b.y >= line) { catchInSlot(b, S); break; }
      }
      if (b.alpha <= 0) continue;
      for (const c of coins) {
        if (collected.has(c.id)) continue;
        if (Math.hypot(b.x - c.x, b.y - c.y) < b.r + c.r) {
          collected.add(c.id);
          api.burst(c.x, c.y, '#ffd166', 18);
          addScore(COIN_PTS, c.x, c.y - 16, '#ffd166');
          coinToast();
        }
      }
      b.rest = Math.hypot(b.vx, b.vy) < 40 ? b.rest + dt : 0;
      if (b.rest > REST_FADE) b.alpha -= dt * 1.5;
    }

    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r, d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const imp = -(1.4 * rel) / 2;
          a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
        }
      }
    }
    const top = scrollY - api.H, bottom = scrollY + api.H * 2;
    balls = balls.filter((b) => b.alpha > 0 && b.y < api.docH + 50 && b.y > top && b.y < bottom);
  }

  function coinToast() {
    const got = coins.filter((c) => collected.has(c.id)).length;
    if (got === coins.length) api.toast('All coins collected. Clearly you like to playtest. <a href="#contact">Let’s talk →</a>', 7000);
    else if (!toldFirstCoin) { toldFirstCoin = true; api.toast(`Coin! +${COIN_PTS}. ${coins.length - got} left on this page.`, 2800); }
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${Math.max(0, Math.min(1, a))})`;
  }

  (window.BG_WORLDS = window.BG_WORLDS || []).push(W);
})();
