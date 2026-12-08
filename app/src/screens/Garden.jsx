// Your garden: your trees, who took wood from them and what you took from others. Plain facts only.
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync, useStore } from '../store.js';
import { useBlock } from '../clock.js';
import { PREVIEW } from '../config.js';
import { MAX_AGE } from '../rules.js';
import { walletStore, connect } from '../wallet/wallet.js';
import { growTree, number, shortAddress } from '../trees.js';
import { Provenance } from '../ui.jsx';
import { useTitle } from './common.jsx';
import { namesOf, treesOf } from './data.js';
import { Band, Drawing, Hero } from './parts.jsx';
import { CONFIG } from '../config.js';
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

function Mine({ entry, height }) {
  const { tree, donors, takers, parent, line } = entry;
  const offer = tree.offer;
  const grownFrom = line?.trees?.length ?? 0;
  const { grown, age } = growTree(tree, height);
  return (
    <li>
      <Drawing class="tile flat" grown={grown} />
      <div class="stop">
        <h2>
          <Link href={`/tree/${tree.id}`}>{tree.name}</Link>
        </h2>
        <p>
          Generation {age} of {MAX_AGE}.
        </p>
        {tree.parent > 0 && (
          <p>
            <Origin t={tree} parent={parent} />
          </p>
        )}
        <p>{donors.length ? <>Carries wood from <Trees list={donors} />.</> : 'No grafts yet.'}</p>
        <p>{takers.length ? <>Its wood grows on <Trees list={takers} />.</> : 'Nobody has grafted from it yet.'}</p>
        {grownFrom > 0 && <p>{grownFrom === 1 ? 'One tree has' : `${grownFrom} trees have`} grown from it as cuttings.</p>}
        {offer && (
          <p>
            <Link href={`/cutting/${offer.id}`}>A cutting of branch {offer.branch}</Link> {offer.to === '' ? 'is on the table' : `is set aside for ${shortAddress(offer.to)}`}, with the wish “{wishName(offer.wish)}”.
          </p>
        )}
      </div>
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
  const { grower, seen, now, away = [] } = current ? read.data : {};
  const none = current && trees.length === 0;

  return (
    <main id="main" class="page" tabIndex={-1}>
      <Hero
        plate="garden"
        title="Your garden."
        lead={
          !ready
            ? `Connect a wallet to see your trees, who took wood from them and what you took from others.${PREVIEW ? ' In this preview the wallet is a stand-in kept in your browser.' : ''}`
            : none
              ? 'No trees yet. Raise a seedling and it will be here.'
              : read.status === 'error'
                ? `${read.error?.message || 'The node did not answer.'} Nothing on this page is guessed.`
                : trees.length
                  ? 'Your trees, who took wood from them and what you took from others.'
                  : 'Reading your trees.'
        }
      >
        {!ready && (
          <div class="actions">
            <button class="button primary" type="button" onClick={connect}>
              Connect wallet
            </button>
          </div>
        )}
        {none && (
          <div class="actions">
            <Link class="button primary" href="/plant">
              Raise a seedling
            </Link>
          </div>
        )}
        {ready && read.status === 'error' && (
          <div class="actions">
            <button class="button primary" type="button" onClick={read.retry}>
              Try again
            </button>
          </div>
        )}
      </Hero>
      <div class="below">
        <Provenance />
        {ready && trees.length > 0 && (
          <ul class="mine" aria-label="Your trees">
            {trees.map((entry) => (
              <Mine key={entry.tree.id} entry={entry} height={height} />
            ))}
          </ul>
        )}
        {ready && current && trees.length > 0 && (
          <Band id="away" title="While you were away">
            {away.length > 0 ? (
              <ul class="away" aria-label="What happened to your wood">
                {away.map(({ c, mine }) => (
                  <li key={c.id}>
                    {shortAddress(c.owner)}{' '}
                    {c.parent !== mine.id ? (
                      <>took a cutting from tree {c.parent}, which carries the wood of <Link href={`/tree/${mine.id}`}>{mine.name}</Link>, </>
                    ) : c.how === 'gift' ? (
                      <>accepted your cutting of <Link href={`/tree/${mine.id}`}>{mine.name}</Link>, with the wish “{wishName(c.wish)}”, </>
                    ) : (
                      <>took a cutting of <Link href={`/tree/${mine.id}`}>{mine.name}</Link>, </>
                    )}
                    at block {number(c.born)}. <Link href={`/tree/${c.id}`}>See tree {c.id}</Link>.
                  </li>
                ))}
              </ul>
            ) : (
              <p>{seen ? `Nothing has grown from your wood since block ${number(seen)}.` : 'This is your first look here. What happens to your wood while you are away will be listed on your next visit.'}</p>
            )}
            {grower && (
              <p>
                {grower.mayTakeFromTable
                  ? 'You can accept a cutting from the table now.'
                  : 'Take one, leave one: you can accept from the table again once someone accepts a cutting of yours.'}
              </p>
            )}
          </Band>
        )}
      </div>
    </main>
  );
}
