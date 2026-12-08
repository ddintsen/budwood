// Plant: the grower's workshop for the one seedling. Shape, blossom and leaf are chosen by their pictures, the tree
// answers each choice, the keeper stands by, and the years can be looked ahead. The tree shown is one of that kind;
// its exact shape is set by the block it is planted in, not by anything on this page.
import { useMemo, useState } from 'preact/hooks';
import { Scene } from '../scene/Scene.jsx';
import { BLOSSOMS, BLOSSOM_HEX, HABITS, LEAVES, grow } from '../rules.js';
import { cleanName, LIMITS, RealmPanic } from '../chain/sim.js';
import { Provenance } from '../ui.jsx';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { motionStore, useAsync, useStore } from '../store.js';
import { walletStore, submit } from '../wallet/wallet.js';
import { Screen, useTitle } from './common.jsx';
import { Burst, FULL, Stages, Wardrobe, other, suggestName, useNarrow } from './studio.jsx';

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
  const [pose, setPose] = useState('read');
  const [burst, setBurst] = useState(0);
  const full = useMemo(() => grow({ seed: EXAMPLE_SEED, habit, blossom, leaf, age: FULL, grafts: [] }), [habit, blossom, leaf]);
  const grown = useMemo(() => (age === FULL ? full : grow({ seed: EXAMPLE_SEED, habit, blossom, leaf, age, grafts: [] })), [full, age]);
  const toAge = (next) => {
    if (next < age) setEpoch((n) => n + 1);
    setAge(next);
  };
  // a new shape comes up out of the ground; a new colour is thrown into the air
  const sprout = () => motionStore.set({ kind: 'plant', tree: 0 });
  const changed = (stance) => {
    setPose(stance);
    setAge(FULL);
    setBurst((n) => n + 1);
  };
  const pick = (what, value) => {
    if (what === 'habit') {
      sprout();
      setHabit(value);
      changed('cut');
    } else if (what === 'blossom') {
      setBlossom(value);
      changed('lift');
    } else {
      setLeaf(value);
      changed('tie');
    }
  };
  const surprise = () => {
    sprout();
    setHabit(other(habit, HABITS.length));
    setBlossom(other(blossom, BLOSSOMS.length));
    setLeaf(other(leaf, LEAVES.length));
    changed('carry');
  };
  const phone = useNarrow();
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
      <>
        <Scene grown={grown} label="A tree of the kind you raised, grown." />
        <Screen>
          <h1 data-keep="text">You have raised your seedling</h1>
          <p data-keep="text">Each address raises one seedling. After that wood comes as cuttings: take one from a tree, or accept one from the table.</p>
          <Provenance />
          <div class="actions" data-ground>
            <Link class="button primary" href="/orchard" data-keep="box">
              See the orchard
            </Link>
            <Link class="button secondary" href={`/tree/${seedling}`} data-keep="box">
              Open your seedling
            </Link>
          </div>
        </Screen>
      </>
    );
  }

  const kind = `A ${BLOSSOMS[blossom]}-blossom ${HABITS[habit].name} tree, ${age === FULL ? 'grown' : `at generation ${age}`}: an example of the kind you are choosing.`;
  const tree = <Scene grown={grown} frame={full} companion={pose} label={kind} animKey={`${habit}-${blossom}-${leaf}-${epoch}`} />;
  return (
    <>
      {!phone && tree}
      <Screen class="form studio">
        {phone && <div class="tree-room">{tree}</div>}
        <h1 data-keep="text">Plant your tree</h1>
        <form onSubmit={plant} noValidate data-keep="box" aria-label="Your tree">
          <div class="field">
            <label for="tree-name">Name</label>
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
              <button
                class="button secondary suggest"
                type="button"
                aria-label="Suggest a name"
                title="Suggest a name"
                onClick={() => {
                  setName(suggestName());
                  setPose('read');
                }}
              >
                Suggest
              </button>
            </div>
            <p id="name-help" class="help" aria-live="polite">
              {touched && problem ? problem : 'Up to 24 letters, digits, spaces, hyphens and apostrophes.'}
            </p>
          </div>
          <Wardrobe habit={habit} blossom={blossom} leaf={leaf} seed={EXAMPLE_SEED} pick={pick} />
          <div class="actions" data-ground>
            <button class="button primary" type="submit" data-keep="box">
              Plant
            </button>
            <button class="button secondary surprise" type="button" onClick={surprise} data-keep="box">
              Surprise me
            </button>
          </div>
          <p class="help">The tree on the page is one of this kind. Its exact shape is set when it is planted.</p>
        </form>
        <Provenance />
        <Stages age={age} setAge={toAge} />
        <Burst at={burst} color={BLOSSOM_HEX[blossom]} />
      </Screen>
    </>
  );
}
