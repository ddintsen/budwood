// Plant: the three small choices down the left of the screen, and the tree being chosen living in the orchard to the
// right, where it stays in sight. The years can be looked ahead. The tree shown is one of that kind; its exact shape is
// set by the block it is planted in, not by anything on this page.
import { useMemo, useState } from 'preact/hooks';
import { Scene } from '../scene/Scene.jsx';
import { BLOSSOMS, HABITS, LEAVES, grow } from '../rules.js';
import { cleanName, LIMITS, RealmPanic } from '../chain/sim.js';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { motionStore, useAsync, useStore } from '../store.js';
import { walletStore, submit } from '../wallet/wallet.js';
import { Empty, useTitle } from './common.jsx';
import { FULL, Stages, Wardrobe, other, suggestName } from './studio.jsx';

const EXAMPLE_SEED = 9137;

function nameProblem(name) {
  try {
    cleanName(name);
    return '';
  } catch (e) {
    if (e instanceof RealmPanic) return e.message.charAt(0).toUpperCase() + e.message.slice(1) + '.';
    throw e;
  }
}

export function PlantPage() {
  useTitle('Plant your tree');
  const [name, setName] = useState('');
  const [habit, setHabit] = useState(1);
  const [blossom, setBlossom] = useState(3);
  const [leaf, setLeaf] = useState(1);
  const [touched, setTouched] = useState(false);
  const [age, setAge] = useState(FULL);
  const [epoch, setEpoch] = useState(0); // going back in the years starts the tree again
  const full = useMemo(() => grow({ seed: EXAMPLE_SEED, habit, blossom, leaf, age: FULL, grafts: [] }), [habit, blossom, leaf]);
  const grown = useMemo(() => (age === FULL ? full : grow({ seed: EXAMPLE_SEED, habit, blossom, leaf, age, grafts: [] })), [full, age]);
  const toAge = (next) => {
    if (next < age) setEpoch((n) => n + 1);
    setAge(next);
  };
  // a new shape comes up out of the ground
  const sprout = () => motionStore.set({ kind: 'plant', tree: 0 });
  const changed = () => setAge(FULL);
  const pick = (what, value) => {
    if (what === 'habit') {
      sprout();
      setHabit(value);
      changed();
    } else if (what === 'blossom') {
      setBlossom(value);
      changed();
    } else {
      setLeaf(value);
      changed();
    }
  };
  const surprise = () => {
    sprout();
    setHabit(other(habit, HABITS.length));
    setBlossom(other(blossom, BLOSSOMS.length));
    setLeaf(other(leaf, LEAVES.length));
    changed();
  };
  const problem = nameProblem(name);
  const wallet = useStore(walletStore);
  // an address raises one seedling; after that wood comes as cuttings
  const grower = useAsync(() => (wallet.phase === 'ready' ? chain.grower(wallet.address) : Promise.resolve(null)), [wallet.phase, wallet.address]);
  const seedling = grower.status === 'ok' && grower.data ? grower.data.seedling : 0;

  const plant = (e) => {
    e.preventDefault();
    setTouched(true);
    if (problem) return;
    submit({
      kind: 'plant',
      label: `Plant ${name}`,
      func: 'Plant',
      args: [name, String(habit), String(blossom), String(leaf)],
      done: { line: 'Your tree is planted. It starts growing with the next block.', action: 'Open your tree', href: (tx) => (tx.treeId ? `/tree/${tx.treeId}` : '/orchard') },
    });
  };

  if (seedling) {
    return (
      <Empty title="You have raised your seedling" line="Each address raises one. From here, wood comes as cuttings.">
        <Link class="button primary" href="/orchard">
          See the orchard
        </Link>
        <Link class="button secondary" href={`/tree/${seedling}`}>
          Open your seedling
        </Link>
      </Empty>
    );
  }

  const kind = `A ${BLOSSOMS[blossom]}-blossom ${HABITS[habit].name} tree, ${age === FULL ? 'grown' : `at generation ${age}`}: an example of the kind you are choosing.`;
  return (
    <>
      <Scene grown={grown} frame={full} shot="plant" name={name.trim()} label={kind} animKey={`${habit}-${blossom}-${leaf}-${epoch}`} />
      <main id="main" class="page bench" tabIndex={-1}>
        <div class="first top">
          <div class="words" data-keep>
            <p class="over">One seedling for each address</p>
            <h1>Plant</h1>
            <p class="lead">Three small choices, and it grows by itself.</p>
            <form onSubmit={plant} noValidate aria-label="Your tree">
              <div class="step">
                <h2>Name it</h2>
                <div class="field">
                  <label class="sr-only" for="tree-name">Name</label>
                  <div class="named">
                    <input
                      id="tree-name"
                      type="text"
                      value={name}
                      maxLength={LIMITS.name}
                      autocomplete="off"
                      aria-invalid={touched && problem ? 'true' : 'false'}
                      aria-describedby="name-help"
                      onInput={(e) => setName(e.currentTarget.value)}
                      onBlur={() => setTouched(true)}
                    />
                    <button class="button secondary suggest" type="button" aria-label="Suggest a name" title="Suggest a name" onClick={() => setName(suggestName())}>
                      Suggest
                    </button>
                  </div>
                  <p id="name-help" class="help" aria-live="polite">
                    {touched && problem ? problem : ''}
                  </p>
                </div>
              </div>
              <div class="step">
                <h2>Shape it</h2>
                <Wardrobe habit={habit} blossom={blossom} leaf={leaf} pick={pick} />
                <button class="textbutton surprise" type="button" onClick={surprise}>
                  Surprise me
                </button>
              </div>
              <div class="step">
                <h2>Plant it</h2>
                <Stages age={age} setAge={toAge} />
                <p class="help">This tree is a sample.</p>
                <div class="actions">
                  <button class="button primary" type="submit">
                    Plant
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}
