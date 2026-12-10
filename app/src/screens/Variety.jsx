// A variety as its journey, copied from Lusion's "Porsche: Dream Machine" page: a large name on a flat blush ground, the
// words and two short lists under it, a big rounded picture cut by the right edge; then every tree carrying the wood, in
// the order it was bound there.
import { useState } from 'preact/hooks';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync, useStore } from '../store.js';
import { useBlock } from '../clock.js';
import { walletStore } from '../wallet/wallet.js';
import { blossomName, growTree, isMine, number, shortAddress } from '../trees.js';
import { wishName } from '../wishes.js';
import { ReadFailed, Reading, useInk, useTitle } from './common.jsx';
import { NoTree } from './Tree.jsx';
import { Drawing, Plate, stillOf } from './parts.jsx';
import { woodWords } from './cuttings.jsx';

const PAGE = 24;

/** The trees a page of the journey points at, read once each. */
async function treesFor(steps) {
  const ids = [...new Set(steps.map((s) => s.tree))];
  const trees = {};
  await Promise.all(ids.map((id) => chain.tree(id).then((t) => (trees[id] = t))));
  return trees;
}

/** One step of a journey, in words. */
function stepWords(s) {
  const who = s.owner ? shortAddress(s.owner) : '';
  switch (s.how) {
    case 'cut':
      return [`Tree ${s.tree}, cut from tree ${s.from}, branch ${s.branch}.`, `${who ? `Grown by ${who}` : 'Grown'}, from block ${number(s.block)}.`];
    case 'gift':
      return [`Tree ${s.tree}, left by ${s.giver ? shortAddress(s.giver) : 'a grower'} and accepted, cut from tree ${s.from}.`, `With the wish “${wishName(s.wish)}”. ${who ? `Grown by ${who}` : 'Grown'}, from block ${number(s.block)}.`];
    case 'graft':
      return [`Tree ${s.tree}, where a limb of tree ${s.from} was bound at block ${number(s.block)}.`, s.prunedAt ? `Pruned at block ${number(s.prunedAt)}.` : who ? `Held by ${who}.` : ''];
    default:
      return [`Tree ${s.tree}, where this variety started.`, s.how === 'founder' ? 'A founder: planted with the realm, owned by nobody.' : `Raised from seed${who ? ` by ${who}` : ''} at block ${number(s.block)}.`];
  }
}

export function VarietyPage({ id }) {
  const height = useBlock();
  const wallet = useStore(walletStore);
  const [more, setMore] = useState({ steps: [], trees: {}, loading: false, error: null });
  const read = useAsync(async () => {
    const v = await chain.variety(id, 0, PAGE);
    const [root, trees] = await Promise.all([chain.tree(v.variety), treesFor(v.journey)]);
    return { v, root, trees };
  }, [id]);
  useTitle(read.status === 'ok' ? `${read.data.root.name}, its journey` : 'A journey');
  useInk();
  if (read.status === 'loading') return <Reading what="Reading the variety" />;
  if (read.status === 'error') {
    return /no tree/i.test(read.error?.message ?? '') ? <NoTree id={id} /> : <ReadFailed error={read.error} retry={read.retry} title="The variety did not load" />;
  }
  const { v, root: t } = read.data;
  const steps = [...v.journey, ...more.steps];
  const trees = { ...read.data.trees, ...more.trees };
  const loadMore = async () => {
    setMore((m) => ({ ...m, loading: true, error: null }));
    try {
      const next = await chain.variety(id, steps.length, PAGE);
      const got = await treesFor(next.journey);
      setMore((m) => ({ steps: [...m.steps, ...next.journey], trees: { ...m.trees, ...got }, loading: false, error: null }));
    } catch (error) {
      setMore((m) => ({ ...m, loading: false, error }));
    }
  };
  const { grown, age } = growTree(t, height);
  const still = stillOf(t, age);
  const mine = isMine(t, wallet.address);
  const others = v.trees - 1;

  const lead =
    others === 0 && v.limbs === 0
      ? `No one has taken this wood yet.${mine ? '' : ' Be the second to keep it.'}`
      : `Its ${blossomName(t.blossom)} blossom grows on ${woodWords(v)}${v.deepest ? `, as far as ${v.deepest} ${v.deepest === 1 ? 'hand' : 'hands'} down` : ''}.`;

  return (
    <main id="main" class="vr" tabIndex={-1}>
      <div class="vr-first">
        <div class="vr-words">
          <h1>{t.name}</h1>
          <div class="vr-two">
            <div>
              <p>{lead}</p>
              <p>A variety keeps its name wherever its wood grows. Each cutting carries it on to a new tree, and the realm writes down every step.</p>
            </div>
            <dl>
              <dt>The wood</dt>
              <dd>
                {v.trees} {v.trees === 1 ? 'tree' : 'trees'}
              </dd>
              <dd>
                {v.limbs} grafted {v.limbs === 1 ? 'limb' : 'limbs'}
              </dd>
              <dd>
                {v.deepest} {v.deepest === 1 ? 'hand' : 'hands'} down
              </dd>
              <dt>Links</dt>
              <dd>
                <Link href={`/tree/${t.id}`}>The first tree</Link>
              </dd>
              <dd>
                <Link href="/journeys">All journeys</Link>
              </dd>
            </dl>
          </div>
          <Link class="vr-go" href={mine ? `/tree/${t.id}` : `/tree/${t.id}?pick=1`}>
            {mine ? 'Open your tree' : 'Cut a branch'}
          </Link>
        </div>
        <div class="vr-shot">{still ? <Plate id={still} /> : <Drawing class="vr-drawing" grown={grown} label={`${t.name}, the tree this variety started on`} />}</div>
      </div>

      <section class="vr-path" aria-labelledby="path">
        <h2 id="path">The path</h2>
        <ol class="path">
          {steps.map((s, i) => {
            const tree = trees[s.tree];
            const [line, status] = stepWords(s);
            return (
              <li key={`${s.tree}-${s.how}-${s.block}-${i}`}>
                <span class="vr-n" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3>
                    <Link href={`/tree/${tree.id}`}>{tree.name}</Link>
                  </h3>
                  <p>{line}</p>
                  {status && <p>{status}</p>}
                </div>
                <span class="vr-thumb" aria-hidden="true">
                  {tree.founder && s.how === 'founder' ? <Plate id={`founder-${tree.id}`} /> : <Drawing class="vr-drawing" grown={growTree(tree, height).grown} />}
                </span>
              </li>
            );
          })}
        </ol>
        {others === 0 && v.limbs === 0 && !mine && (
          <p class="vr-open">
            The next stop is open. <Link href={`/tree/${t.id}?pick=1`}>Cut from tree {t.id}</Link>
          </p>
        )}
        {steps.length < v.total && (
          <div class="vr-more">
            <button type="button" onClick={loadMore} disabled={more.loading}>
              {more.loading ? 'Reading more of the path' : 'Show the rest of the path'}
            </button>
            {more.error && <p role="alert">{more.error.message}</p>}
          </div>
        )}
      </section>
    </main>
  );
}
