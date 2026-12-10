// Plant, copied from Akaru's contact page: one huge word top left with the picture framed on the right, a hairline, a
// round arrow with one sentence, then the steps numbered 01 to 03. The picture is the tree being chosen, and it stays
// in sight. Shape, blossom and leaf are chosen by their pictures and the years can be looked ahead. The tree shown is one of that kind;
// its exact shape is set by the block it is planted in, not by anything on this page.
import { useMemo, useState } from 'preact/hooks';
import { Scene } from '../scene/Scene.jsx';
import { BLOSSOMS, BLOSSOM_HEX, HABITS, LEAVES, grow } from '../rules.js';
import { cleanName, LIMITS, RealmPanic } from '../chain/sim.js';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { motionStore, useAsync, useStore } from '../store.js';
import { walletStore, submit } from '../wallet/wallet.js';
import { Empty, useInk, useTitle } from './common.jsx';
import { Burst, FULL, Stages, Wardrobe, other, suggestName } from './studio.jsx';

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
  useInk();
  const [name, setName] = useState('');
  const [habit, setHabit] = useState(1);
  const [blossom, setBlossom] = useState(3);
  const [leaf, setLeaf] = useState(1);
  const [touched, setTouched] = useState(false);
  const [age, setAge] = useState(FULL);
  const [epoch, setEpoch] = useState(0); // going back in the years starts the tree again
  const [burst, setBurst] = useState(0);
  const full = useMemo(() => grow({ seed: EXAMPLE_SEED, habit, blossom, leaf, age: FULL, grafts: [] }), [habit, blossom, leaf]);
  const grown = useMemo(() => (age === FULL ? full : grow({ seed: EXAMPLE_SEED, habit, blossom, leaf, age, grafts: [] })), [full, age]);
  const toAge = (next) => {
    if (next < age) setEpoch((n) => n + 1);
    setAge(next);
  };
  // a new shape comes up out of the ground; a new colour is thrown into the air
  const sprout = () => motionStore.set({ kind: 'plant', tree: 0 });
  const changed = () => {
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
      <Empty word="ONE EACH" title="You have raised your seedling" line="Each address raises one. From here, wood comes as cuttings.">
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
    <main id="main" class="pl" tabIndex={-1}>
      <div class="pl-head">
        <h1>Plant</h1>
        <p>One seedling for each address</p>
      </div>
      <div class="pl-side">
        <div class="pl-view tree-room">
          <Scene grown={grown} frame={full} label={kind} animKey={`${habit}-${blossom}-${leaf}-${epoch}`} />
          <Burst at={burst} color={BLOSSOM_HEX[blossom]} />
        </div>
      </div>
      <div class="pl-lead">
        <button type="button" class="pl-down" aria-label="To the first step" onClick={() => document.getElementById('tree-name')?.focus()}>
          <svg viewBox="0 0 40 48" aria-hidden="true" focusable="false">
            <path d="M20 2v42M3 27l17 17 17-17" fill="none" stroke="currentColor" stroke-width="2.4" />
          </svg>
        </button>
        <p>Three small choices, and it grows by itself.</p>
      </div>
      <form class="pl-steps" onSubmit={plant} noValidate aria-label="Your tree">
        <div class="pl-step">
          <span aria-hidden="true">01</span>
          <div>
            <h2>Name it</h2>
            <div class="pl-named">
              <label for="tree-name">Name</label>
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
              <button class="pl-quiet suggest" type="button" aria-label="Suggest a name" title="Suggest a name" onClick={() => setName(suggestName())}>
                Suggest
              </button>
            </div>
            <p id="name-help" class="pl-help" aria-live="polite">
              {touched && problem ? problem : ''}
            </p>
          </div>
        </div>
        <div class="pl-step">
          <span aria-hidden="true">02</span>
          <div>
            <h2>Shape it</h2>
            <Wardrobe habit={habit} blossom={blossom} leaf={leaf} seed={EXAMPLE_SEED} pick={pick} />
            <button class="pl-quiet surprise" type="button" onClick={surprise}>
              Surprise me
            </button>
          </div>
        </div>
        <div class="pl-step">
          <span aria-hidden="true">03</span>
          <div>
            <h2>Plant it</h2>
            <Stages age={age} setAge={toAge} />
            <button class="pl-go" type="submit">
              Plant
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}
