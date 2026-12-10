// Your garden: each of your trees has a screen of its own down the left, with what happened to its wood, and the tree
// of the screen being read lives in the orchard to the right. What happened while you were away follows.
import { useEffect, useRef, useState } from 'preact/hooks';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync, useStore } from '../store.js';
import { useBlock } from '../clock.js';
import { CONFIG, PREVIEW } from '../config.js';
import { MAX_AGE } from '../rules.js';
import { Scene } from '../scene/Scene.jsx';
import { walletStore, connect } from '../wallet/wallet.js';
import { blossomName, growTree, number, shortAddress, SAMPLE_GROWN, SAMPLE_LABEL } from '../trees.js';
import { useTitle } from './common.jsx';
import { namesOf, treesOf } from './data.js';
import { wishName } from '../wishes.js';
import { Origin } from './cuttings.jsx';

const SEEN = new Map();

/** "A", "A and B", "A, B and C", each a link to that tree. */
function Trees({ list }) {
  return list.map((t, i) => (
    <>
      {i === 0 ? '' : i === list.length - 1 ? ' and ' : ', '}
      <Link key={t.id} href={`/tree/${t.id}`}>
        {t.name}
      </Link>
    </>
  ));
}

/** The three things a grower does here, shown while the garden is still empty. */
const WAYS = [
  { kicker: 'One for each address', name: 'Raise a seedling', text: 'Name it, choose its blossom and leaf. It grows block by block, for seven generations.', to: '/how#raise' },
  { kicker: 'From any tree', name: 'Graft a branch', text: 'Take a cutting and bind it onto your own tree. The limb keeps the blossom it came with.', to: '/how#graft' },
  { kicker: 'For a stranger', name: 'Leave a cutting', text: 'Put it on the table with one of eight wishes. Whoever comes next may take it.', to: '/how#leave' },
];

function Mine({ entry, height }) {
  const { tree, donors, takers, parent, line } = entry;
  const offer = tree.offer;
  const grownFrom = line?.trees?.length ?? 0;
  const { age } = growTree(tree, height);
  return (
    <li data-tree={tree.id}>
      <h2>
        <Link href={`/tree/${tree.id}`}>{tree.name}</Link>
      </h2>
      <p class="over">
        Generation {age} of {MAX_AGE}.
      </p>
      <div class="gd-facts">
        {tree.parent > 0 && (
          <p>
            <Origin t={tree} parent={parent} />
          </p>
        )}
        {donors.length > 0 && (
          <p>
            Carries wood from <Trees list={donors} />.
          </p>
        )}
        {takers.length > 0 && (
          <p>
            Its wood grows on <Trees list={takers} />.
          </p>
        )}
        {grownFrom > 0 && <p>{grownFrom === 1 ? 'One tree has' : `${grownFrom} trees have`} grown from it as cuttings.</p>}
        {offer && (
          <p>
            <Link href={`/cutting/${offer.id}`}>A cutting of branch {offer.branch}</Link> {offer.to === '' ? 'is on the table' : `is set aside for ${shortAddress(offer.to)}`}, with the wish “{wishName(offer.wish)}”.
          </p>
        )}
      </div>
      <Link class="button secondary" href={`/tree/${tree.id}`} aria-label={`Open ${tree.name}`}>
        Open the tree
      </Link>
    </li>
  );
}

export function Garden() {
  useTitle('Your garden');
  const height = useBlock();
  const wallet = useStore(walletStore);
  const ready = wallet.phase === 'ready';
  const read = useAsync(async () => {
    const reader = ready ? wallet.address : '';
    if (!ready) return { reader, list: [], away: [] };
    const mine = await treesOf(wallet.address);
    const names = await namesOf(mine.flatMap((t) => t.grafts.map((g) => g.from)));
    const list = await Promise.all(
      mine.map(async (tree) => {
        const donors = [...new Set(tree.grafts.map((g) => g.from))].map((id) => ({ id, name: names[id] }));
        const [takers, parent, line] = await Promise.all([
          chain.spread(tree.id).then((r) => r.trees),
          tree.parent ? chain.tree(tree.parent).catch(() => null) : null,
          chain.line(tree.id).catch(() => null),
        ]);
        return { tree, donors, takers, parent, line };
      }),
    );
    const grower = await chain.grower(wallet.address).catch(() => null);
    const now = list.find((e) => e.line)?.line.height ?? 0;
    const key = `budwood.seen.${CONFIG.chainId || 'preview'}.${wallet.address}`;
    if (!SEEN.has(key)) SEEN.set(key, Number(localStorage.getItem(key)) || 0); // the block of the last visit, kept for this page load
    const seen = SEEN.get(key);
    if (now) localStorage.setItem(key, String(now));
    // what happened to the wood since the last visit: trees grown from yours by someone else
    const away = seen
      ? list
          .flatMap((e) => (e.line?.trees ?? []).filter((c) => c.owner !== wallet.address && c.born > seen).map((c) => ({ c, mine: e.tree })))
          .sort((a, b) => b.c.born - a.c.born)
      : [];
    return { reader, list, grower, seen, now, away };
  }, [ready, wallet.address]);

  const current = ready && read.status === 'ok' && read.data.reader === wallet.address; // not what was read before the wallet connected
  const trees = current ? read.data.list : [];
  const { grower, seen, away = [] } = current ? read.data : {};
  const none = current && trees.length === 0;
  const failed = ready && read.status === 'error';

  // the tree of the screen that holds the middle of the window is the one that stands in the orchard
  const [at, setAt] = useState(0);
  const slides = useRef(null);
  useEffect(() => {
    const run = () => {
      const list = [...(slides.current?.querySelectorAll('[data-tree]') ?? [])];
      let n = 0;
      list.forEach((s, i) => s.getBoundingClientRect().top < window.innerHeight / 2 && (n = i));
      setAt(n);
    };
    run();
    window.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run);
    return () => {
      window.removeEventListener('scroll', run);
      window.removeEventListener('resize', run);
    };
  }, [trees.length]);

  const shown = trees[Math.min(at, trees.length - 1)]?.tree;
  const subject = shown
    ? { key: `m${shown.id}`, name: shown.name, grown: growTree(shown, height).grown, label: `${shown.name}, your tree: ${blossomName(shown.blossom)} blossom.` }
    : { key: 'sample', grown: SAMPLE_GROWN, label: SAMPLE_LABEL };

  return (
    <>
      <Scene grown={subject.grown} shot="garden" name={subject.name} label={subject.label} animKey={subject.key} />
      <main id="main" class="page bench" tabIndex={-1} ref={slides}>
        {trees.length > 0 ? (
          <>
            <h1 class="sr-only">Your garden</h1>
            <ul class="mine" aria-label="Your trees">
              {trees.map((entry) => (
                <Mine key={entry.tree.id} entry={entry} height={height} />
              ))}
            </ul>
          </>
        ) : (
          <>
            <section class="way">
              <h1>Your garden</h1>
              <p class="lead">
                {!ready
                  ? 'Your trees, and where their wood went.'
                  : none
                    ? 'No trees yet. Raise a seedling and it will be here.'
                    : failed
                      ? read.error?.message || 'The node did not answer.'
                      : 'Reading your trees.'}
              </p>
              {!ready && (
                <button class="button primary" type="button" onClick={connect}>
                  {PREVIEW ? 'Connect wallet' : 'Connect Adena'}
                </button>
              )}
              {none && (
                <Link class="button primary" href="/plant">
                  Raise a seedling
                </Link>
              )}
              {failed && (
                <button class="button primary" type="button" onClick={read.retry}>
                  Try again
                </button>
              )}
            </section>
            {(!ready || none) &&
              WAYS.map((w) => (
                <section class="way" key={w.name}>
                  <p class="over">{w.kicker}</p>
                  <h2>{w.name}</h2>
                  <p class="lead">{w.text}</p>
                  <Link class="button secondary" href={w.to}>
                    How it works
                  </Link>
                </section>
              ))}
          </>
        )}

        {trees.length > 0 && (
          <section class="gd-away" aria-labelledby="away">
            <h2 id="away">While you were away</h2>
            <div>
              {away.length > 0 ? (
                <ul aria-label="What happened to your wood">
                  {away.map(({ c, mine }) => (
                    <li key={c.id}>
                      {shortAddress(c.owner)}{' '}
                      {c.parent !== mine.id ? (
                        <>
                          took a cutting from tree {c.parent}, which carries the wood of <Link href={`/tree/${mine.id}`}>{mine.name}</Link>,{' '}
                        </>
                      ) : c.how === 'gift' ? (
                        <>
                          accepted your cutting of <Link href={`/tree/${mine.id}`}>{mine.name}</Link>, with the wish “{wishName(c.wish)}”,{' '}
                        </>
                      ) : (
                        <>
                          took a cutting of <Link href={`/tree/${mine.id}`}>{mine.name}</Link>,{' '}
                        </>
                      )}
                      at block {number(c.born)}. <Link href={`/tree/${c.id}`}>See tree {c.id}</Link>.
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{seen ? `Nothing has grown from your wood since block ${number(seen)}.` : 'This is your first look here. What happens to your wood while you are away will be listed on your next visit.'}</p>
              )}
              {grower && <p>{grower.mayTakeFromTable ? 'You can accept a cutting from the table now.' : 'Take one, leave one: you can accept from the table again once someone accepts a cutting of yours.'}</p>}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
