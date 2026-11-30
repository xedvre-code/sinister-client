/* ------------------------------------------------------------------
   Sinister Client — main.js
   Edit CONFIG below. Everything else is interaction polish.
------------------------------------------------------------------- */
const CONFIG = {
  // Leave a link as '' to keep its default placeholder href.
  links: {
    buy: '',        // e.g. 'https://your-store.example/sinister-client'
    discord: '',    // e.g. 'https://discord.gg/yourinvite'
    terms: '',
    privacy: '',
  },
  plans: [
    {
      name: 'Weekly', price: '$3.99', per: '/ week',
      blurb: 'Try the void with no commitment.',
      perks: ['All visual modules', 'Themes and custom colours', 'Config profiles', 'Discord support'],
    },
    {
      name: 'Monthly', price: '$9.99', per: '/ month', featured: true, badge: 'Most popular',
      blurb: 'The sweet spot for daily play.',
      perks: ['All visual modules', 'Themes and custom colours', 'Config profiles', 'All updates included', 'Priority Discord support'],
    },
    {
      name: 'Lifetime', price: '$29.99', per: 'one time',
      blurb: 'Pay once, keep it for good.',
      perks: ['All visual modules', 'Themes and custom colours', 'Config profiles', 'All future updates', 'Priority Discord support'],
    },
  ],
};

(() => {
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- links ---------- */
  $$('[data-link]').forEach(a => {
    const url = CONFIG.links[a.dataset.link];
    if (url) { a.href = url; if (/^https?:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; } }
  });

  /* ---------- pricing ---------- */
  const plans = $('#plans');
  if (plans) {
    plans.innerHTML = CONFIG.plans.map(p => `
      <article class="card plan reveal${p.featured ? ' featured' : ''}">
        ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
        <span class="name">${p.name}</span>
        <div class="price">${p.price}<small>${p.per}</small></div>
        <p class="blurb">${p.blurb}</p>
        <ul>${p.perks.map(x => `<li>${x}</li>`).join('')}</ul>
        <a class="btn ${p.featured ? 'btn-primary' : 'btn-ghost'} magnetic" data-link="buy" href="#"><span>Get ${p.name}</span></a>
      </article>`).join('');
    $$('a[data-link="buy"]', plans).forEach(a => {
      const url = CONFIG.links.buy;
      if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    });
  }

  /* ---------- footer year ---------- */
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();

  /* ---------- marquee: duplicate tracks for a seamless loop ---------- */
  $$('.track').forEach(t => { t.innerHTML += t.innerHTML; });

  /* ---------- stagger index ---------- */
  $$('.stagger').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--i', i % 4)));
  $$('.hero .reveal').forEach((el, i) => el.style.setProperty('--i', i));

  /* ---------- scroll reveal ---------- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in'));
  }

  /* ---------- count-up stats ---------- */
  const counters = $$('[data-count]');
  const run = el => {
    const end = +el.dataset.count, suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = end + suf; return; }
    const dur = 1800, t0 = performance.now() + 700;
    const tick = now => {
      const t = Math.min(Math.max((now - t0) / dur, 0), 1);
      const e = 1 - Math.pow(1 - t, 4);
      el.textContent = Math.round(end * e) + suf;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const co = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { run(e.target); co.unobserve(e.target); } }), { threshold: 0.6 });
    counters.forEach(c => co.observe(c));
  } else counters.forEach(run);

  /* ---------- nav state + backdrop dimming ---------- */
  const nav = $('#nav');
  const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const s = scrollY / innerHeight;
      nav.classList.toggle('scrolled', scrollY > 24);
      document.documentElement.style.setProperty('--veil', (smooth(0.15, 1.0, s) * 0.8).toFixed(3));
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- pointer effects (desktop only) ---------- */
  if (fine && !reduce) {
    // spotlight on cards
    document.addEventListener('pointermove', e => {
      const card = e.target.closest?.('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });

    // 3D tilt on gallery shots
    $$('.tilt').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.transition = 'transform .1s linear';
        el.style.transform = `rotateY(${(px - 0.5) * 7}deg) rotateX(${(0.5 - py) * 7}deg) translateZ(0)`;
        el.style.setProperty('--gx', (px * 100) + '%');
        el.style.setProperty('--gy', (py * 100) + '%');
      });
      el.addEventListener('pointerleave', () => {
        el.style.transition = 'transform .8s cubic-bezier(.2,.8,.2,1)';
        el.style.transform = '';
      });
    });

    // magnetic buttons
    $$('.magnetic').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        b.style.transform = `translate(${x * 0.18}px, ${y * 0.28}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
})();
