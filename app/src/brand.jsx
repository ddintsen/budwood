import { WORDMARK_BOX, WORDMARK_INK, WORDMARK_GRAFT } from './brand-paths.js';

/** The wordmark: "budwood" with a cutting grafted onto the stem of its b. Letters take the text colour. */
export function Wordmark() {
  return (
    <svg class="logo" viewBox={WORDMARK_BOX} role="img" aria-label="Budwood" focusable="false">
      <path class="logo-ink" d={WORDMARK_INK} />
      <path class="logo-graft" d={WORDMARK_GRAFT} />
    </svg>
  );
}
