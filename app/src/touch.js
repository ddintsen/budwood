// Buttons answer the pointer: the fill spreads from where it came in (--mx, --my), and the button leans a few px
// after it. A mouse or a pen only; with reduced motion nothing moves.
export function startTouch() {
  if (!window.matchMedia?.('(pointer: fine)').matches) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let held = null;
  const release = () => {
    if (held) held.style.translate = '';
    held = null;
  };
  window.addEventListener(
    'pointermove',
    (e) => {
      const b = e.target.closest?.('.button, .bw-wallet');
      if (held && held !== b) release();
      if (!b || b.disabled) return;
      const r = b.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      b.style.setProperty('--mx', `${x.toFixed(0)}px`);
      b.style.setProperty('--my', `${y.toFixed(0)}px`);
      // the wallet's pill sits in the header's capsule and stays where it is
      if (!calm.matches && !b.classList.contains('bw-wallet')) b.style.translate = `${((x - r.width / 2) * 0.08).toFixed(1)}px ${((y - r.height / 2) * 0.16).toFixed(1)}px`;
      held = b;
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', release);

  // the lines of a first headline drift apart a little with the hand
  let queued = 0;
  window.addEventListener(
    'pointermove',
    (e) => {
      if (calm.matches || queued) return;
      const x = e.clientX;
      queued = requestAnimationFrame(() => {
        queued = 0;
        const v = (x / window.innerWidth - 0.5).toFixed(3);
        for (const h of document.querySelectorAll('.hero h1, .screen.home h1, .hero .bow')) h.style.setProperty('--px', v);
      });
    },
    { passive: true },
  );
}
