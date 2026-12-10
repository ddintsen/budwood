// Every variety in the orchard that a person can follow: the founders first, then the visitor's own trees.
import { chain } from '../boot.js';
import { useAsync } from '../store.js';
import { useBlock } from '../clock.js';
import { LIMITS } from '../chain/sim.js';
import { growTree } from '../trees.js';
import { useTitle } from './common.jsx';
import { Drawing, Plate } from './parts.jsx';
import { Card, Cards, Cover } from './world.jsx';
import { woodWords } from './cuttings.jsx';

const FOUNDERS = 8;
const RECENT = 3; // pages of the newest trees searched for seedlings

/** Said only of wood that has travelled. */
const spread = (v) => (v.trees === 1 && v.limbs === 0 ? '' : `On ${woodWords(v)}.`);

const KNOTS = 12; // as many as one length of twine shows

/** How far this wood has got: a knot for the tree it started on and one for every tree and limb that carries it since. */
function Twine({ stats }) {
  const knots = Math.min(stats.trees + stats.limbs, KNOTS);
  const at = (i) => i / (KNOTS - 1);
  return (
    <span class="twine" aria-hidden="true" style={{ '--reach': at(knots - 1) }}>
      {Array.from({ length: knots }, (_, i) => (
        <i key={i} style={{ '--at': at(i) }} />
      ))}
    </span>
  );
}

function Variety({ tree, stats, height }) {
  return (
    <Card
      to={`/variety/${tree.id}`}
      label={tree.name}
      name={tree.name}
      meta={
        <>
          <Twine stats={stats} />
          {spread(stats)}
        </>
      }
    >
      {tree.founder ? <Plate id={`founder-${tree.id}`} /> : <Drawing class="tile flat" grown={growTree(tree, height).grown} />}
    </Card>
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
    <main id="main" class="page world journeys" tabIndex={-1}>
      <Cover plate="journeys" title="Where each variety went." lead="A variety keeps its name wherever its wood grows." />
      {read.status === 'ok' && (
        <Cards label="Varieties" kind="varieties">
          {read.data.map(({ tree, stats }) => (
            <Variety key={tree.id} tree={tree} stats={stats} height={height} />
          ))}
        </Cards>
      )}
      <div class="world-below">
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
      </div>
    </main>
  );
}
