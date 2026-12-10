// A page that is not there: the lens is up in the cloud over the orchard, the words say so, and one way leads home.
import { Link } from '../router.jsx';
import { Scene } from '../scene/Scene.jsx';
import { SAMPLE_GROWN, SAMPLE_LABEL } from '../trees.js';
import { useTitle } from './common.jsx';

export function NotFound() {
  useTitle('Not found');
  return (
    <>
      <Scene grown={SAMPLE_GROWN} shot="lost" label={SAMPLE_LABEL} />
      <main id="main" class="page chapter" tabIndex={-1}>
        <header class="open">
          <h1 class="rise">Page not found</h1>
          <p class="lead rise" style={{ '--i': 1 }}>
            The page you are trying to reach does not grow here.
          </p>
          <div class="actions rise" style={{ '--i': 2 }}>
            <Link class="button primary" href="/">
              Go home
            </Link>
          </div>
        </header>
      </main>
    </>
  );
}
