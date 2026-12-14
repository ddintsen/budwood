// The orchard: every tree by name down the left of the screen, and to the right the living tree of the name the pointer
// or the keys rest on (on a touch screen, of the name at the middle of the screen). Cuttings on the table follow.
import { useEffect, useRef, useState } from 'preact/hooks';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync } from '../store.js';
import { useBlock } from '../clock.js';
import { CONFIG, PREVIEW } from '../config.js';
import { Scene } from '../scene/Scene.jsx';
import { growTree, blossomName, shortAddress, number, SAMPLE_GROWN, SAMPLE_LABEL } from '../trees.js';
import { HABITS } from '../rules.js';
import { ReadFailed, useTitle } from './common.jsx';
import { wishName } from '../wishes.js';
import { asTree } from './cuttings.jsx';
import { Icon } from '../ui.jsx';

const PAGE = 24;
const cuttingsWord = (n) => `${n} ${n === 1 ? 'cutting' : 'cuttings'}`;

/** One line of the index: a name and a few small words about it. `mark` is what the row shows in the orchard. */
function Row({ to, label, name, meta, mark, on, show }) {
  return (
    <li class={`plot${on ? ' on' : ''}`} data-mark={mark} onPointerEnter={() => show(mark)} onFocusIn={() => show(mark)}>
      <Link href={to} aria-label={label}>
        <span class="plot-name">{name}</span>
        <span class="plot-meta">{meta}</span>
        <Icon name="right" />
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
  const [mark, setMark] = useState('');
  const list = useRef(null);
  const timer = useRef(0);
  useTitle('The orchard');

  // the row the pointer rests on is shown after a moment, so a pointer crossing the list does not rebuild eight trees
  const show = (next) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMark(next), 140);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  // without a pointer that can rest, the row at the middle of the screen is the one shown
  useEffect(() => {
    if (typeof matchMedia !== 'function' || !matchMedia('(hover: none)').matches) return undefined;
    const run = () => {
      const rows = [...(list.current?.querySelectorAll('.plot') ?? [])];
      const mid = window.innerHeight * 0.46;
      const at = rows.find((r) => r.getBoundingClientRect().bottom > mid) ?? rows[rows.length - 1];
      if (at) show(at.dataset.mark);
    };
    window.addEventListener('scroll', run, { passive: true });
    return () => window.removeEventListener('scroll', run);
  }, []);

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
      : `Reading the orchard from ${CONFIG.short}.`
    : total === 0
      ? 'Nobody has planted here yet.'
      : onto
        ? 'Choose a tree to take a cutting from.'
        : `${number(total)} ${total === 1 ? 'tree' : 'trees'}. Open one to take a cutting.`;

  // what stands in the orchard: the tree or the cutting of the marked row, else the first tree, else the sample
  const offer = mark.startsWith('c') ? offers.find((o) => `c${o.id}` === mark) : null;
  const tree = offer ? null : (all.find((t) => `t${t.id}` === mark) ?? all[0]);
  const subject = offer
    ? { key: `c${offer.id}`, name: `A cutting of ${offer.name}`, grown: growTree(asTree(offer, height), height).grown, label: `A cutting of ${offer.name}, ${blossomName(offer.blossom)} blossom, as the tree it will be.` }
    : tree
      ? { key: `t${tree.id}`, name: tree.name, grown: growTree(tree, height).grown, label: `${tree.name}: ${HABITS[tree.habit].name}, ${blossomName(tree.blossom)} blossom.` }
      : { key: 'sample', grown: SAMPLE_GROWN, label: SAMPLE_LABEL };

  return (
    <>
      <Scene grown={subject.grown} shot="orchard" name={subject.name} label={subject.label} animKey={subject.key} cord={false} />
      <main id="main" tabIndex={-1} class="page bench" aria-busy={loading ? 'true' : undefined} ref={list}>
        <div class="first top">
          <div class="words" data-keep>
            <h1>{!loading && total === 0 ? 'No tree yet' : 'The orchard'}</h1>
            <p class="lead">{lead}</p>
            <nav class="links" aria-label="Around the orchard">
              {!loading && (
                <Link class="textlink" href="/plant">
                  {total === 0 ? 'Plant the first tree' : 'Plant your tree'}
                </Link>
              )}
              {offers.length > 0 && (
                <a class="textlink" href="#on-table" onClick={(e) => (e.preventDefault(), document.getElementById('on-table')?.scrollIntoView({ behavior: 'smooth' }))}>
                  On the table
                </a>
              )}
              <Link class="textlink" href="/journeys">
                Journeys
              </Link>
            </nav>
          </div>
        </div>
        {total > 0 && (
          <ul class="plots" aria-label="Trees in the orchard" data-keep>
            {all.map((t) => {
              const { age } = growTree(t, height);
              const n = t.grafts.length;
              return (
                <Row
                  key={t.id}
                  to={`/tree/${t.id}${onto ? `?for=${onto}` : ''}`}
                  label={`${t.name}, ${blossomName(t.blossom)} blossom${n ? `, ${cuttingsWord(n)}` : ''}`}
                  name={t.name}
                  meta={[t.founder ? `${HABITS[t.habit].name}, generation ${age}` : `by ${shortAddress(t.owner)}`, n ? cuttingsWord(n) : ''].filter(Boolean).join(', ')}
                  mark={`t${t.id}`}
                  on={subject.key === `t${t.id}`}
                  show={show}
                />
              );
            })}
          </ul>
        )}
        {all.length < total && (
          <div class="below">
            <button class="button secondary" type="button" onClick={loadMore} disabled={more.loading}>
              {more.loading ? 'Reading older trees' : 'Show older trees'}
            </button>
            {more.error && <p role="alert">{more.error.message}</p>}
          </div>
        )}
        {offers.length > 0 && (
          <section class="on-table" aria-labelledby="on-table">
            <div class="words">
              <h2 id="on-table">On the table</h2>
              <p>
                {table.data.total} {table.data.total === 1 ? 'cutting lies' : 'cuttings lie'} here for whoever comes next.
              </p>
            </div>
            <ul class="plots" aria-label="Cuttings on the table">
              {offers.map((o) => (
                <Row
                  key={o.id}
                  to={`/cutting/${o.id}`}
                  label={`A cutting of ${o.name}, ${blossomName(o.blossom)} blossom, with the wish ${wishName(o.wish)}`}
                  name={o.name}
                  meta={`Left by ${o.owner ? shortAddress(o.owner) : 'a founder'}, “${wishName(o.wish)}”`}
                  mark={`c${o.id}`}
                  on={subject.key === `c${o.id}`}
                  show={show}
                />
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
