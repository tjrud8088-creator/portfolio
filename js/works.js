/* Landing scroll scenes + cursor + hover motion. No libraries. Native scrolling is never intercepted.
   Each scene reads its raw progress from the scroll position, eases it (frame-rate independent), then renders.
   Because the render is a pure function of the eased progress, scrolling back up plays everything in reverse. */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const SMOOTH = 5.5; /* higher = snappier; lower = silkier */

  const prog = (root, stage) => {
    const r = root.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - stage.offsetHeight));
  };

  /* ---------- scenes ---------- */
  const scenes = [];

  const wordsRoot = document.querySelector('[data-words]');
  if (wordsRoot) {
    const stage = wordsRoot.querySelector('.words__stage');
    const ws = [...wordsRoot.querySelectorAll('[data-w]')];
    const st = wordsRoot.querySelector('[data-w-statement]');
    const sub = wordsRoot.querySelector('[data-w-sub]');
    const n = ws.length;
    scenes.push({
      root: wordsRoot, stage, cur: 0,
      render(p) {
        ws.forEach((el, i) => {
          const s = i * 0.06, t = clamp((p - s) / 0.46);
          const e = inOut(t);
          const y = lerp(105, -45, e);
          const o = Math.min(smooth(clamp(t / 0.12)), 1 - smooth(clamp((t - 0.82) / 0.18)));
          el.style.transform = `translate3d(0,${y.toFixed(2)}vh,0)`;
          el.style.opacity = o.toFixed(3);
        });
        const a = smooth(clamp((p - 0.5) / 0.2)), b = smooth(clamp((p - 0.66) / 0.18));
        st.style.opacity = a.toFixed(3);
        st.style.transform = `translate3d(0,${((1 - a) * 48).toFixed(1)}px,0)`;
        sub.style.opacity = b.toFixed(3);
        sub.style.transform = `translate3d(0,${((1 - b) * 36).toFixed(1)}px,0)`;
      }
    });
  }

  const reelRoot = document.querySelector('[data-reel]');
  if (reelRoot) {
    const stage = reelRoot.querySelector('.reel__stage');
    const rows = [...reelRoot.querySelectorAll('[data-row]')];
    scenes.push({
      root: reelRoot, stage, cur: 0,
      render(p) {
        rows.forEach((row, i) => {
          const dir = +row.dataset.row, inner = row.firstElementChild;
          const range = inner.scrollWidth - row.clientWidth;
          const k = (i === 1 ? 1 : 0.7);
          const x = dir > 0 ? -p * range * k : -(1 - p) * range * k;
          inner.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
        });
        const slot = reelRoot.querySelector('.reel__slot');
        /* narrow screens (matches the 900px CSS breakpoint): start at 62vw and grow to 88vw so the video stays legible */
        const narrow = window.matchMedia('(max-width: 900px)').matches;
        const w = narrow ? lerp(62, 88, inOut(clamp(p / 0.45))) : lerp(26, 44, inOut(clamp(p / 0.45)));
        slot.style.setProperty('--slot-w', w.toFixed(2) + 'vw');
      }
    });
  }

  const svcRoot = document.querySelector('[data-svc]');
  if (svcRoot) {
    const stage = svcRoot.querySelector('.svc__stage');
    const items = [...svcRoot.querySelectorAll('[data-svc-i]')];
    const no = svcRoot.querySelector('[data-svc-no]');
    const line = svcRoot.querySelector('.svc__line');
    const N = items.length;
    const ROW = () => items[0].querySelector('.svc__row').offsetHeight;
    const cards = items.map((el) => el.querySelector('.svc__card'));
    let ch = cards.map((c) => c.offsetHeight);
    let rowH = ROW();
    const measure = () => { ch = cards.map((c) => c.offsetHeight); rowH = ROW(); };
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(measure); cards.forEach((c) => ro.observe(c)); }
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    let lastNo = -1;
    /* a row click scrolls to the point where that project is open */
    svcRoot.querySelectorAll('[data-svc-go]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = +btn.dataset.svcGo;
        const span = svcRoot.offsetHeight - stage.offsetHeight;
        const top = svcRoot.getBoundingClientRect().top + window.scrollY + (i / (N - 1)) * 0.9 * span + 2;
        window.scrollTo({ top, behavior: 'smooth' });
      });
    });
    scenes.push({
      root: svcRoot, stage, cur: 0,
      render(p) {
        if (reduce) return;
        const t = clamp(p / 0.9) * (N - 1);
        const i0 = Math.min(N - 2, Math.floor(t));
        const f = t - i0;
        /* hold on each project, then move to the next in the middle part of the segment */
        const x = i0 + smooth(clamp((f - 0.28) / 0.44));
        items.forEach((el, i) => {
          const open = clamp(1 - Math.abs(i - x));
          const h = lerp(rowH, ch[i] || rowH, open);
          el.style.setProperty('--h', h.toFixed(1) + 'px');
          el.style.setProperty('--co', clamp(open * 2.4).toFixed(3));
          el.style.setProperty('--ro', clamp(1 - open * 2.4).toFixed(3));
          el.style.setProperty('--c', clamp((open - 0.45) / 0.5).toFixed(3));
          const on = open > 0.5;
          if (el._on !== on) {
            el._on = on;
            el.classList.toggle('is-on', on);
            el.querySelector('.svc__card').toggleAttribute('inert', !on);
            el.querySelector('.svc__row').toggleAttribute('inert', on);
          }
        });
        const idx = clamp(Math.round(x), 0, N - 1);
        if (idx !== lastNo) { lastNo = idx; no.textContent = String(idx + 1).padStart(2, '0'); }
        line.style.setProperty('--p', p.toFixed(4));
      }
    });
  }

  /* ---------- cursor ---------- */
  let cx = -100, cy = -100, tx = -100, ty = -100, curEl = null, lbl = null, shown = false;
  if (fine && !reduce) {
    curEl = document.createElement('div');
    curEl.className = 'cur';
    curEl.setAttribute('aria-hidden', 'true');
    curEl.innerHTML = '<span class="cur__dot"></span>';
    document.body.appendChild(curEl);
    lbl = curEl.firstChild;
    const pile = document.querySelector('[data-pile]');
    if (pile) pile.setAttribute('data-cursor', 'arrow');
    const LABELS = { arrow: '→', play: '▶', view: 'View' };
    const setState = (t) => {
      const el = t && t.closest ? t.closest('[data-cursor]') : null;
      const kind = el ? el.getAttribute('data-cursor') : '';
      const link = !kind && t && t.closest && t.closest('a, button');
      curEl.classList.toggle('is-label', !!kind);
      curEl.classList.toggle('is-link', !!link);
      lbl.textContent = kind ? LABELS[kind] || '' : '';
    };
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (!shown) { shown = true; cx = tx; cy = ty; curEl.classList.add('is-on'); }
      setState(e.target);
    }, { passive: true });
    addEventListener('pointerdown', () => curEl.classList.add('is-down'));
    addEventListener('pointerup', () => curEl.classList.remove('is-down'));
    document.documentElement.addEventListener('pointerleave', () => { shown = false; curEl.classList.remove('is-on'); });
  }

  /* ---------- hover motion on project pictures ---------- */
  const tilts = fine && !reduce ? [...document.querySelectorAll('[data-tilt]')].map((el) => {
    const s = { el, tx: 0, ty: 0, x: 0, y: 0, hot: false };
    el.addEventListener('pointerenter', () => { s.hot = true; });
    el.addEventListener('pointerleave', () => { s.hot = false; s.tx = 0; s.ty = 0; });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      s.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      s.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    return s;
  }) : [];

  if (reduce) { scenes.forEach((s) => s.render(1)); return; }

  /* ---------- one loop ---------- */
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = 1 - Math.exp(-dt * SMOOTH);
    const vh = window.innerHeight;
    scenes.forEach((s) => {
      const r = s.root.getBoundingClientRect();
      if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) return; /* offscreen: skip work */
      const target = prog(s.root, s.stage);
      s.cur = Math.abs(target - s.cur) < 0.00005 ? target : lerp(s.cur, target, k);
      s.render(s.cur);
    });
    if (curEl) {
      const ck = 1 - Math.exp(-dt * 16);
      cx = lerp(cx, tx, ck); cy = lerp(cy, ty, ck);
      curEl.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
    }
    tilts.forEach((s) => {
      const tk = 1 - Math.exp(-dt * 9);
      s.x = lerp(s.x, s.tx, tk); s.y = lerp(s.y, s.ty, tk);
      s.el.style.setProperty('--rx', (-s.y * 5).toFixed(2) + 'deg');
      s.el.style.setProperty('--ry', (s.x * 6).toFixed(2) + 'deg');
      const img = s.el.firstElementChild;
      img.style.setProperty('--tx', (-s.x * 22).toFixed(1) + 'px');
      img.style.setProperty('--ty', (-s.y * 16).toFixed(1) + 'px');
    });
    requestAnimationFrame(loop);
  };
  /* start from the true scroll position so a reload mid-page doesn't animate in from zero */
  scenes.forEach((s) => { s.cur = prog(s.root, s.stage); s.render(s.cur); });
  requestAnimationFrame(loop);
})();

/* Top-tab "Case Studies" (#work): jump straight to the card section.
   Page-level smooth scrolling would drag the user through every section in between, so scroll instantly. */
(() => {
  document.querySelectorAll('a[href="#work"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const t = document.getElementById('work');
      if (!t) return;
      e.preventDefault();
      const root = document.documentElement, prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY);
      root.style.scrollBehavior = prev;
      history.replaceState(null, '', '#work');
      const menu = document.querySelector('.menu-btn[aria-expanded="true"]');
      if (menu) menu.click();
    });
  });
})();
