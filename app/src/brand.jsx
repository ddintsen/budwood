/** The mark: a bud set in a diamond (the diamond is the page marker of the whole site), and the name beside it. The
 * letters take the text colour, so it is white on a picture. */
export function Wordmark() {
  return (
    <span class="logo" role="img" aria-label="Budwood">
      <svg viewBox="0 0 28 28" aria-hidden="true" focusable="false">
        <path class="logo-diamond" d="M14 1.6 26.4 14 14 26.4 1.6 14Z" fill="none" stroke="currentColor" stroke-width="1.7" />
        <path class="logo-bud" d="M14 20.4c-3.4-1.7-4.7-5-4.7-8 2.8 0 4.7 1.7 4.7 3.9 0-2.2 1.9-3.9 4.7-3.9 0 3-1.3 6.3-4.7 8Z" fill="currentColor" />
      </svg>
      <span class="logo-name" aria-hidden="true">
        budwood
      </span>
    </span>
  );
}
