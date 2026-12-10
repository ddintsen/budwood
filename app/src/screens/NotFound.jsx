// A page that is not there, copied from Synchronized Studio's: black, the three words stacked huge in the middle, a
// tilted ring of small running words round them, two starbursts turning slowly, one line at the foot and one way home.
import { Link } from '../router.jsx';
import { useTitle } from './common.jsx';
import { Icon } from '../ui.jsx';

const RING = 'WHOOPS! THE PAGE YOU ARE TRYING TO REACH DOES NOT GROW HERE · ';

const Burst = ({ at }) => (
  <svg class={`nf-burst nf-burst-${at}`} viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
    {Array.from({ length: 28 }, (_, i) => (
      <line key={i} y2={i % 2 ? -99 : -92} transform={`rotate(${(i * 360) / 28})`} />
    ))}
    <circle r="4.5" />
  </svg>
);

export function NotFound() {
  useTitle('Not found');
  return (
    <main id="main" class="nf" tabIndex={-1}>
      <Burst at="a" />
      <Burst at="b" />
      <svg class="nf-ring" viewBox="0 0 600 720" aria-hidden="true" focusable="false">
        <path id="nf-path" d="M300 15a285 345 0 1 1-0.1 0z" fill="none" />
        <text>
          <textPath href="#nf-path" textLength="1978" lengthAdjust="spacing">
            {RING.repeat(3)}
          </textPath>
        </text>
      </svg>
      <h1>
        <span>Page</span> <span>not</span> <span>found</span>
      </h1>
      <p class="nf-note">Make sure to find your way back to the orchard to enjoy the rest of it</p>
      <Link class="nf-go" href="/">
        Go home
        <span>
          <Icon name="down" />
        </span>
      </Link>
    </main>
  );
}
