// A headline set large (wide screens on one line, upright ones line by line): --fit is the size at which its pieces, a word's space apart, fill the width
// (styles.css, poster). The space never stretches: a short title simply stops sooner, at the tallest size allowed.
import { useLayoutEffect } from 'preact/hooks';

export function useFit(ref, key) {
  useLayoutEffect(() => {
    const h = ref.current;
    const box = h?.closest('.screen, .hero');
    if (!box) return undefined;
    const run = () => {
      const pieces = [...h.querySelectorAll(':scope > span')];
      // on a phone or an upright screen every line takes the width on its own
      if (window.matchMedia('(max-width: 699px), (orientation: portrait)').matches) {
        for (const piece of pieces) piece.style.setProperty('--line', '100px');
        const home = box.classList.contains('home');
        const tallest = window.innerHeight * (home ? (window.innerWidth < 700 ? 0.105 : 0.098) : 0.125);
        const target = h.clientWidth * 0.99;
        // the face is cut differently at each size, so a line is measured again at the size it was given
        for (let pass = 0; pass < 4; pass += 1) {
          for (const piece of pieces) {
            const size = parseFloat(piece.style.getPropertyValue('--line'));
            const width = piece.offsetWidth;
            if (width && target) piece.style.setProperty('--line', `${Math.floor(Math.min((size * target) / width, tallest) * 4) / 4}px`);
          }
        }
        return;
      }
      for (const piece of pieces) piece.style.removeProperty('--line');
      box.style.setProperty('--fit', '100px');
      const used = pieces.reduce((sum, piece) => sum + piece.offsetWidth, 0) + (pieces.length - 1) * 14;
      if (used && h.clientWidth) box.style.setProperty('--fit', `${Math.floor(Math.min((h.clientWidth * 99) / used, window.innerHeight * (box.classList.contains('split') ? 0.23 : 0.28)))}px`);
    };
    run();
    document.fonts?.ready.then(run);
    document.fonts?.addEventListener?.('loadingdone', run);
    window.addEventListener('resize', run);
    return () => {
      document.fonts?.removeEventListener?.('loadingdone', run);
      window.removeEventListener('resize', run);
    };
  }, [key]);
}
