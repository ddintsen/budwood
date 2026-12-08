// Every variety in the orchard that a person can follow: the founders first, then the visitor's own trees.
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync } from '../store.js';
import { useBlock } from '../clock.js';
import { LIMITS } from '../chain/sim.js';
import { describe, growTree } from '../trees.js';
import { Provenance } from '../ui.jsx';
import { useTitle } from './common.jsx';
import { Drawing, Hero, Plate } from './parts.jsx';
import { woodWords } from './cuttings.jsx';

const FOUNDERS = 8;
const RECENT = 3; // pages of the newest trees searched for seedlings

const spread = (v) => (v.trees === 1 && v.limbs === 0 ? 'Still only on its own tree.' : `On ${woodWords(v)}.`);

function Variety({ tree, stats, height }) {
  return (
    <li>
      <Link href={`/variety/${tree.id}`}>
        {tree.founder ? <Plate id={`founder-${tree.id}`} /> : <Drawing class="tile flat" grown={growTree(tree, height).grown} />}
        <h2>{tree.name}</h2>
        <span class="traits">{describe(tree)}</span>
        <span class="spread">{spread(stats)}</span>
      </Link>
    </li>
  );
}

export function Journeys() {
  useTitle('Journeys');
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
    <main id="main" class="page" tabIndex={-1}>
      <Hero plate="journeys" title="Where each variety went." lead="A variety keeps its name wherever its wood grows." />
      <div class="below">
        <p class="note">Wood moves three ways: a cutting you take, a cutting you accept as a gift with its wish, and a limb you graft onto your own tree.</p>
        <Provenance />
        {read.status === 'loading' && <p class="note">Reading the varieties.</p>}
        {read.status === 'error' && (
          <div class="note" role="alert">
            <p>{read.error?.message || 'The node did not answer.'}</p>
            <div class="actions">
              <button class="button primary" type="button" onClick={read.retry}>
                Try again
              </button>
            </div>
          </div>
        )}
        {read.status === 'ok' && (
          <ul class="varieties" aria-label="Varieties">
            {read.data.map(({ tree, stats }) => (
              <Variety key={tree.id} tree={tree} stats={stats} height={height} />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
