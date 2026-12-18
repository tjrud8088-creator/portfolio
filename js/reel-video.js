/* Reel video: plays only while visible, never needs a play button.
   - muted + playsinline (required for autoplay on iOS/Chrome)
   - pauses off-screen to save battery/bandwidth
   - prefers-reduced-motion: stays on the poster (WCAG 2.2.2 / 2.3.3) */
(() => {
  const v = document.querySelector('.reel__video');
  if (!v) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const play = () => { if (reduce.matches) return; const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && e.intersectionRatio >= 0.25) play(); else v.pause();
  }, { threshold: [0, 0.25, 0.5] });
  io.observe(v);
  document.addEventListener('visibilitychange', () => { if (document.hidden) v.pause(); });
  reduce.addEventListener && reduce.addEventListener('change', () => { if (reduce.matches) v.pause(); });
})();
