// Journeys, copied from Fluid Glass's project index (Exo Ape): a small label top left, one large sentence top right with
// a square dark button, then hairline rows: the name, its facts in small rounded boxes, an arrow at the end.
import { chain } from '../boot.js';
import { useAsync } from '../store.js';
import { useBlock } from '../clock.js';
import { LIMITS } from '../chain/sim.js';
import { BLOSSOMS, HABITS } from '../rules.js';
import { growTree } from '../trees.js';
import { Link } from '../router.jsx';
import { useInk, useTitle } from './common.jsx';
import { Drawing, Plate } from './parts.jsx';
import { woodWords } from './cuttings.jsx';
import { Icon } from '../ui.jsx';

const FOUNDERS = 8;
const RECENT = 3; // pages of the newest trees searched for seedlings

/** Said only of wood that has travelled. */
const spread = (v) => (v.trees === 1 && v.limbs === 0 ? '' : `On ${woodWords(v)}.`);

function Row({ tree, stats, height }) {
  const travelled = spread(stats);
  return (
    <li>
      <Link href={`/variety/${tree.id}`} aria-label={tree.name}>
        <span class="jn-name">{tree.name}</span>
        <span class="jn-tags">
          <span>{BLOSSOMS[tree.blossom]} blossom</span>
          <span>{HABITS[tree.habit].name}</span>
          {travelled && <span class="jn-far">{travelled}</span>}
        </span>
        <span class="jn-arrow" aria-hidden="true">
          <Icon name="turn" />
        </span>
        <span class="jn-peek" aria-hidden="true">
          {tree.founder ? <Plate id={`founder-${tree.id}`} /> : <Drawing class="jn-drawing" grown={growTree(tree, height).grown} />}
        </span>
      </Link>
    </li>
  );
}

export function Journeys() {
  useTitle('Journeys');
  useInk();
  const height = useBlock();
  // every variety starts on a tree that was not cut from another: the founders, then the newest seedlings
  const read = useAsync(async () => {
    const founders = await Promise.all(Array.from({ length: FOUNDERS }, (_, i) => chain.tree(i + 1)));
    const seedlings = [];
    for (let page = 0; page < RECENT; page++) {
      const got = await chain.list(page * LIMITS.page, LIMITS.page);
      seedlings.push(...got.trees.filter((t) => !t.founder && t.parent === 0));
      if ((page + 1) * LIMITS.page >= got.total) break;
    }
    const trees = [...founders, ...seedlings];
    const stats = await Promise.all(trees.map((t) => chain.variety(t.id, 0, 1)));
    return trees.map((tree, i) => ({ tree, stats: stats[i] }));
  }, []);

  return (
    <main id="main" class="jn" tabIndex={-1}>
      <div class="jn-head">
        <p class="jn-label">Varieties</p>
        <div>
          <h1>Each variety keeps its name wherever its wood goes.</h1>
          <Link class="jn-go" href="/orchard">
            See the orchard
          </Link>
        </div>
      </div>
      {read.status === 'ok' && (
        <ul class="jn-rows varieties" aria-label="Varieties">
          {read.data.map(({ tree, stats }) => (
            <Row key={tree.id} tree={tree} stats={stats} height={height} />
          ))}
        </ul>
      )}
      {read.status === 'loading' && <p class="jn-note">Reading the varieties.</p>}
      {read.status === 'error' && (
        <div class="jn-note" role="alert">
          <p>{read.error?.message || 'The node did not answer.'}</p>
          <button class="jn-go" type="button" onClick={read.retry}>
            Try again
          </button>
        </div>
      )}
    </main>
  );
}
