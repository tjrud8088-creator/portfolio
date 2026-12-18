/* Animated weekly-trend chart + recovery ring inside the Deft card art.
   Draws left→right, holds, fades, repeats. Only runs while visible; static final state under reduced motion. */
(() => {
  const svg = document.querySelector('.dart__live');
  if (!svg) return;
  const $ = (s) => svg.querySelector(s);
  const clipR = $('#dart-clip rect'), dots = [...svg.querySelectorAll('.dart__dot')], arc = $('.dart__arc'), num = $('.dart__num');
  const gChart = $('.dart__chart'), gRing = $('.dart__ring');
  const C = 2 * Math.PI * 47, X0 = 596, SPAN = 560, T = 8;
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const render = (t) => {
    const p = ease((t - 0.5) / 2.4), r = ease((t - 0.3) / 1.9);
    const fade = t > 7.1 ? Math.max(0, 1 - (t - 7.1) / 0.8) : 1;
    clipR.setAttribute('width', (p * SPAN).toFixed(1));
    dots.forEach((d) => {
      const s = Math.min(1, Math.max(0, (X0 + p * SPAN - +d.dataset.x) / 28));
      d.setAttribute('transform', `translate(${d.dataset.x} ${d.dataset.y}) scale(${(s * (2 - s)).toFixed(3)})`);
      d.style.opacity = s ? 1 : 0;
    });
    arc.setAttribute('stroke-dasharray', `${(C * 0.76 * r).toFixed(1)} ${C}`);
    num.textContent = Math.round(76 * r);
    gChart.style.opacity = fade; gRing.style.opacity = fade;
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { render(3.5); return; }
  let raf = 0, t0 = 0;
  const loop = (now) => { if (!t0) t0 = now; render(((now - t0) / 1000) % T); raf = requestAnimationFrame(loop); };
  const start = () => { if (!raf) { t0 = 0; raf = requestAnimationFrame(loop); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  render(0);
  new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? start() : stop())), { threshold: 0.2 }).observe(svg);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})();
