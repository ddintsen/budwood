// The orchard: the trees in rows, each drawn by the shared rules, newest first, read from the realm.
import { useState } from 'preact/hooks';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync } from '../store.js';
import { useBlock } from '../clock.js';
import { PREVIEW } from '../config.js';
import { Provenance } from '../ui.jsx';
import { growTree, blossomName, shortAddress, number } from '../trees.js';
import { ReadFailed, useTitle } from './common.jsx';
import { Drawing, Hero, Plate, stillOf } from './parts.jsx';
import { wishName } from '../wishes.js';
import { asTree } from './cuttings.jsx';

const PAGE = 24;

function Plot({ tree, height, href }) {
  const { grown, age } = growTree(tree, height);
  const still = stillOf(tree, age);
  const cuttings = tree.grafts.length;
  return (
    <li class="plot">
      <Link href={href} aria-label={`${tree.name}, ${blossomName(tree.blossom)} blossom${cuttings ? `, ${cuttings} ${cuttings === 1 ? 'cutting' : 'cuttings'}` : ''}`}>
        {still ? <Plate id={still} /> : <Drawing class="tile flat" grown={grown} />}
        <span class="name">{tree.name}</span>
        <span class="meta">
          {tree.founder ? 'Founder' : `by ${shortAddress(tree.owner)}`}
          {cuttings ? `, ${cuttings} ${cuttings === 1 ? 'cutting' : 'cuttings'}` : ''}
        </span>
      </Link>
    </li>
  );
}

/** A cutting lying on the table, drawn as the tree it will be, with its wish. */
function OnTable({ offer, height }) {
  const { grown } = growTree(asTree(offer, height), height);
  return (
    <li class="plot">
      <Link href={`/cutting/${offer.id}`} aria-label={`A cutting of ${offer.name}, ${blossomName(offer.blossom)} blossom, with the wish ${wishName(offer.wish)}`}>
        <Drawing class="tile flat" grown={grown} />
        <span class="name">{offer.name}</span>
        <span class="meta">
          Left by {offer.owner ? shortAddress(offer.owner) : 'a founder'}, “{wishName(offer.wish)}”
        </span>
      </Link>
    </li>
  );
}

export function Orchard({ query }) {
  const height = useBlock();
  const [more, setMore] = useState({ pages: [], loading: false, error: null });
  const first = useAsync(() => chain.list(0, PAGE), []);
  const table = useAsync(() => chain.table(0, 5), []);
  const onto = Number(query.get('for')) || 0;
  useTitle('The orchard');

  if (first.status === 'error') return <ReadFailed error={first.error} retry={first.retry} />;

  const loading = first.status === 'loading';
  const { total = 0, trees = [], height: read } = first.data ?? {};
  const all = [...trees, ...more.pages.flat()];
  const loadMore = async () => {
    setMore((m) => ({ ...m, loading: true, error: null }));
    try {
      const next = await chain.list(all.length, PAGE);
      setMore((m) => ({ pages: [...m.pages, next.trees], loading: false, error: null }));
    } catch (error) {
      setMore((m) => ({ ...m, loading: false, error }));
    }
  };
  const lead = loading
    ? PREVIEW
      ? 'Reading the preview orchard.'
      : 'Reading the orchard from Onyx.'
    : total === 0
      ? 'Nobody has planted here yet.'
      : onto
        ? 'Choose a tree to take a cutting from. You will pick the branch on the next page.'
        : `${number(total)} ${total === 1 ? 'tree' : 'trees'}, newest first. Open one to see its cuttings and take one of your own.`;

  return (
    <main id="main" tabIndex={-1} class="page orchard" aria-busy={loading ? 'true' : undefined}>
      <Hero plate="orchard" title={!loading && total === 0 ? 'No tree yet' : 'The orchard'} lead={lead}>
        <Provenance read={read} />
        {!loading && (
          <div class="actions">
            <Link class="button primary" href="/plant">
              {total === 0 ? 'Plant the first tree' : 'Plant your tree'}
            </Link>
          </div>
        )}
      </Hero>
      <div class="below">
        {table.status === 'ok' && !onto && (
          <section class="on-table" aria-labelledby="on-table">
            <h2 id="on-table">On the table</h2>
            {table.data.offers.length ? (
              <>
                <p class="note">
                  {table.data.total} {table.data.total === 1 ? 'cutting lies' : 'cuttings lie'} here for whoever comes next. Accept one and it is your tree; leave one of your own to accept another.
                </p>
                <ul class="rows" aria-label="Cuttings on the table">
                  {table.data.offers.map((o) => (
                    <OnTable key={o.id} offer={o} height={height} />
                  ))}
                </ul>
              </>
            ) : (
              <p class="note">No cuttings on the table yet. Take any branch of a tree, then leave one.</p>
            )}
          </section>
        )}
        {total > 0 && (
          <ul class="rows" aria-label="Trees in the orchard">
            {all.map((t) => (
              <Plot key={t.id} tree={t} height={height} href={`/tree/${t.id}${onto ? `?for=${onto}` : ''}`} />
            ))}
          </ul>
        )}
        {all.length < total && (
          <div class="actions">
            <button class="button secondary" type="button" onClick={loadMore} disabled={more.loading}>
              {more.loading ? 'Reading older trees' : 'Show older trees'}
            </button>
            {more.error && <p role="alert">{more.error.message}</p>}
          </div>
        )}
      </div>
    </main>
  );
}
