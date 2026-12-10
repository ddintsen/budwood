// Journeys: every variety by name, as one index on the centre axis of the orchard at the blue hour. A row is the name,
// what it is in a quiet line, and the way in.
import { chain } from '../boot.js';
import { useAsync } from '../store.js';
import { LIMITS } from '../chain/sim.js';
import { BLOSSOMS, HABITS } from '../rules.js';
import { Link } from '../router.jsx';
import { Scene } from '../scene/Scene.jsx';
import { SAMPLE_GROWN, SAMPLE_LABEL } from '../trees.js';
import { useTitle } from './common.jsx';
import { woodWords } from './cuttings.jsx';
import { Icon } from '../ui.jsx';

const FOUNDERS = 8;
const RECENT = 3; // pages of the newest trees searched for seedlings

/** Said only of wood that has travelled. */
const spread = (v) => (v.trees === 1 && v.limbs === 0 ? '' : `On ${woodWords(v)}.`);

function Row({ tree, stats }) {
  const travelled = spread(stats);
  return (
    <li>
      <Link href={`/variety/${tree.id}`} aria-label={tree.name}>
        <span class="index-name">{tree.name}</span>
        <span class="index-facts">
          <span>{BLOSSOMS[tree.blossom]} blossom</span>
          <span>{HABITS[tree.habit].name}</span>
          {travelled && <span>{travelled}</span>}
        </span>
        <Icon name="right" />
      </Link>
    </li>
  );
}

export function Journeys() {
  useTitle('Journeys');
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
    <>
      <Scene grown={SAMPLE_GROWN} shot="journeys" label={SAMPLE_LABEL} />
      <main id="main" class="page chapter" tabIndex={-1}>
        <header class="open long">
          <p class="over rise">Varieties</p>
          <h1 class="rise" style={{ '--i': 1 }}>
            Each variety keeps its name wherever its wood goes.
          </h1>
          <div class="actions rise" style={{ '--i': 2 }}>
            <Link class="button primary" href="/orchard">
              See the orchard
            </Link>
          </div>
        </header>
        {read.status === 'ok' && (
          <ul class="index varieties" aria-label="Varieties">
            {read.data.map(({ tree, stats }) => (
              <Row key={tree.id} tree={tree} stats={stats} />
            ))}
          </ul>
        )}
        {read.status === 'loading' && <p class="note">Reading the varieties.</p>}
        {read.status === 'error' && (
          <div class="note" role="alert">
            <p>{read.error?.message || 'The node did not answer.'}</p>
            <button class="button secondary" type="button" onClick={read.retry}>
              Try again
            </button>
          </div>
        )}
      </main>
    </>
  );
}
