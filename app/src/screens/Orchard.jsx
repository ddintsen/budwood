// The orchard, copied from the Thyssen museum's "Artistas migrantes" index (docs/design/COPY-MAP.md): a thin row of
// words under the header, then the trees' names set huge, one to a line, each with its picture standing in the line,
// the sides taking turns. On a phone each name stands over its picture with a ring in the middle of it.
import { useState } from 'preact/hooks';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync } from '../store.js';
import { useBlock } from '../clock.js';
import { PREVIEW } from '../config.js';
import { growTree, blossomName, shortAddress, number } from '../trees.js';
import { HABITS } from '../rules.js';
import { ReadFailed, useInk, useTitle } from './common.jsx';
import { Drawing, Plate, stillOf } from './parts.jsx';
import { wishName } from '../wishes.js';
import { asTree } from './cuttings.jsx';

const PAGE = 24;
const cuttingsWord = (n) => `${n} ${n === 1 ? 'cutting' : 'cuttings'}`;

/** One line of the index: a name, and its picture with a few small words about it. */
function Row({ to, label, name, meta, children }) {
  return (
    <li class="ot-row plot">
      <Link href={to} aria-label={label}>
        <span class="ot-name">{name}</span>
        <span class="ot-fig">
          <span class="ot-pic">{children}</span>
          <span class="ot-meta">{meta}</span>
        </span>
      </Link>
    </li>
  );
}

function Plot({ tree, height, href }) {
  const { grown, age } = growTree(tree, height);
  const still = stillOf(tree, age);
  const n = tree.grafts.length;
  return (
    <Row
      to={href}
      label={`${tree.name}, ${blossomName(tree.blossom)} blossom${n ? `, ${cuttingsWord(n)}` : ''}`}
      name={tree.name}
      meta={[tree.founder ? `${HABITS[tree.habit].name}, generation ${age}` : `by ${shortAddress(tree.owner)}`, n ? cuttingsWord(n) : ''].filter(Boolean).join(' · ')}
    >
      {still ? <Plate id={still} /> : <Drawing class="tile flat" grown={grown} />}
    </Row>
  );
}

/** A cutting lying on the table, drawn as the tree it will be, with its wish. */
function OnTable({ offer, height }) {
  const { grown } = growTree(asTree(offer, height), height);
  return (
    <Row
      to={`/cutting/${offer.id}`}
      label={`A cutting of ${offer.name}, ${blossomName(offer.blossom)} blossom, with the wish ${wishName(offer.wish)}`}
      name={offer.name}
      meta={`Left by ${offer.owner ? shortAddress(offer.owner) : 'a founder'}, “${wishName(offer.wish)}”`}
    >
      <Drawing class="tile flat" grown={grown} />
    </Row>
  );
}

export function Orchard({ query }) {
  const height = useBlock();
  const [more, setMore] = useState({ pages: [], loading: false, error: null });
  const first = useAsync(() => chain.list(0, PAGE), []);
  const table = useAsync(() => chain.table(0, 5), []);
  const onto = Number(query.get('for')) || 0;
  useTitle('The orchard');
  useInk();

  if (first.status === 'error') return <ReadFailed error={first.error} retry={first.retry} />;

  const loading = first.status === 'loading';
  const { total = 0, trees = [] } = first.data ?? {};
  const all = [...trees, ...more.pages.flat()];
  const offers = table.status === 'ok' && !onto ? table.data.offers : [];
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
        ? 'Choose a tree to take a cutting from.'
        : `${number(total)} ${total === 1 ? 'tree' : 'trees'}. Open one to take a cutting.`;

  return (
    <main id="main" tabIndex={-1} class="ot" aria-busy={loading ? 'true' : undefined}>
      <div class="ot-bar">
        <h1>{!loading && total === 0 ? 'No tree yet' : 'The orchard'}</h1>
        <p>{lead}</p>
        <nav aria-label="Around the orchard">
          {!loading && <Link href="/plant">{total === 0 ? 'Plant the first tree' : 'Plant your tree'}</Link>}
          {offers.length > 0 && (
            <a href="#on-table" onClick={(e) => (e.preventDefault(), document.getElementById('on-table')?.scrollIntoView({ behavior: 'smooth' }))}>
              On the table
            </a>
          )}
          <Link href="/journeys">Journeys</Link>
        </nav>
      </div>
      {total > 0 && (
        <ul class="ot-list" aria-label="Trees in the orchard">
          {all.map((t) => (
            <Plot key={t.id} tree={t} height={height} href={`/tree/${t.id}${onto ? `?for=${onto}` : ''}`} />
          ))}
        </ul>
      )}
      {all.length < total && (
        <div class="ot-more">
          <button type="button" onClick={loadMore} disabled={more.loading}>
            {more.loading ? 'Reading older trees' : 'Show older trees'}
          </button>
          {more.error && <p role="alert">{more.error.message}</p>}
        </div>
      )}
      {offers.length > 0 && (
        <section class="on-table" aria-labelledby="on-table">
          <div class="ot-bar">
            <h2 id="on-table">On the table</h2>
            <p>
              {table.data.total} {table.data.total === 1 ? 'cutting lies' : 'cuttings lie'} here for whoever comes next.
            </p>
          </div>
          <ul class="ot-list" aria-label="Cuttings on the table">
            {offers.map((o) => (
              <OnTable key={o.id} offer={o} height={height} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
