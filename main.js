// Page content + HUD behaviour (the background game lives in engine.js + worlds/plinko.js)
(function () {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Projects ----------
  const list = document.getElementById('project-list');
  list.innerHTML = window.SITE.projects.map((p) => {
    const motion = p.gif
      ? ` data-still="${esc(p.image)}" data-gif="${esc(p.gif)}"`
      : p.gallery ? ` data-still="${esc(p.image)}" data-gallery="${esc(p.gallery.join('|'))}"` : '';
    const badge = p.gif ? '▶ Hover to play' : p.gallery ? `▶ Hover · ${p.gallery.length} levels` : '';
    const cover = p.image
      ? `<img src="${esc(p.image)}" alt="${esc(p.title)} gameplay" loading="lazy"${motion}>${badge ? `<span class="play-badge" aria-hidden="true">${badge}</span>` : ''}`
      : `<span class="cover-title" aria-hidden="true">${esc(p.title)}</span>`;
    const links = p.links.map((l, i) =>
      `<a class="btn${i === 0 ? ' primary' : ''}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('');
    return `
      <article class="card panel${p.featured ? ' featured' : ''}" style="--c:${esc(p.color)}" data-solid>
        <div class="cover" style="--c:${esc(p.color)}">${cover}<span class="cart">${esc(p.engine)}</span></div>
        <div class="card-body">
          <span class="kicker">${esc(p.kicker)}</span>
          <h3>${esc(p.title)}</h3>
          <p class="role">${esc(p.role)}</p>
          <p class="summary">${esc(p.summary)}</p>
          <ul class="points">${p.points.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          <ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          ${links ? `<div class="links">${links}</div>` : ''}
        </div>
      </article>`;
  }).join('');

  // Covers with a gif or gallery: show the still, animate while the card is
  // hovered (or tapped on touch screens). Extra files only load on first play.
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  list.querySelectorAll('img[data-gif], img[data-gallery]').forEach((img) => {
    if (reduceMotion) return;
    const card = img.closest('.card');
    const shots = img.dataset.gallery ? img.dataset.gallery.split('|') : null;
    let timer = null, n = 0;
    const play = () => {
      card.classList.add('playing');
      if (!shots) { img.src = img.dataset.gif; return; }
      clearInterval(timer);
      n = 0;
      timer = setInterval(() => { n = (n + 1) % shots.length; img.src = shots[n]; }, 1300);
    };
    const stop = () => { clearInterval(timer); img.src = img.dataset.still; card.classList.remove('playing'); };
    card.addEventListener('mouseenter', play);
    card.addEventListener('mouseleave', stop);
    card.addEventListener('touchstart', () => (card.classList.contains('playing') ? stop() : play()), { passive: true });
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  // ---------- Scroll progress + active section ----------
  const bar = document.getElementById('progress-bar');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navLinks = [...document.querySelectorAll('[data-nav]')];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('active', a.dataset.nav === e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section').forEach((s) => io.observe(s));

  // ---------- Toast (used by the game) ----------
  const toast = document.getElementById('toast');
  let toastTimer;
  window.showToast = (html, ms = 4500) => {
    toast.innerHTML = html;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), ms);
  };
})();
