// A variety as its journey: the tree it started on in the live scene, then every tree carrying its wood in the order it
// was bound there, joined by one warm thread drawn down the page.
import { useState } from 'preact/hooks';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync, useStore } from '../store.js';
import { useBlock } from '../clock.js';
import { walletStore } from '../wallet/wallet.js';
import { Scene } from '../scene/Scene.jsx';
import { blossomName, growTree, isMine, number, shortAddress } from '../trees.js';
import { wishName } from '../wishes.js';
import { ReadFailed, Reading, Screen, useTitle } from './common.jsx';
import { NoTree, label } from './Tree.jsx';
import { Drawing, Plate, TextLink } from './parts.jsx';
import { woodWords } from './cuttings.jsx';

/** One warm thread through the stops; each piece starts and ends where the next one picks it up. */
const Thread = ({ last }) => (
  <svg class="thread" viewBox="0 0 48 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d={last ? 'M24 0C24 12 34 22 30 34' : 'M24 0C24 12 34 22 30 38S14 62 18 76S24 92 24 100'} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke" />
  </svg>
);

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
  const mine = isMine(t, wallet.address);
  const others = v.trees - 1;

  const path = (
    <section class="journey" aria-labelledby="path">
      <h2 id="path">The path</h2>
      <ol class="path">
        {steps.map((s, i) => {
          const tree = trees[s.tree];
          const [line, status] = stepWords(s);
          return (
            <li key={`${s.tree}-${s.how}-${s.block}-${i}`}>
              <Thread last={i === steps.length - 1 && steps.length >= v.total} />
              {tree.founder && s.how === 'founder' ? <Plate id={`founder-${tree.id}`} /> : <Drawing class="tile flat" grown={growTree(tree, height).grown} />}
              <div class="stop">
                <h3>
                  <Link href={`/tree/${tree.id}`}>{tree.name}</Link>
                </h3>
                <p>{line}</p>
                {status && <p class="status">{status}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      {others === 0 && v.limbs === 0 && !mine && (
        <div class="next-stop">
          <span class="next-plate" aria-hidden="true" />
          <div>
            <p class="next-title">The next stop is open.</p>
            <TextLink href={`/tree/${t.id}?pick=1`}>Cut from tree {t.id}</TextLink>
          </div>
        </div>
      )}
      {steps.length < v.total && (
        <div class="actions">
          <button class="button secondary" type="button" onClick={loadMore} disabled={more.loading}>
            {more.loading ? 'Reading more of the path' : 'Show the rest of the path'}
          </button>
          {more.error && <p role="alert">{more.error.message}</p>}
        </div>
      )}
    </section>
  );

  return (
    <>
      <Scene grown={grown} label={label(t, { age })} animKey={`v${t.id}`} />
      <Screen below={path}>
        <h1 data-keep="text">{t.name}</h1>
        <p class="lead" data-keep="text">
          {others === 0 && v.limbs === 0
            ? `No one has taken this wood yet.${mine ? '' : ' Be the second to keep it.'}`
            : `Its ${blossomName(t.blossom)} blossom grows on ${woodWords(v)}${v.deepest ? `, as far as ${v.deepest} ${v.deepest === 1 ? 'hand' : 'hands'} down` : ''}.`}
        </p>
        <div class="actions" data-ground>
          <Link class="button primary" href={mine ? `/tree/${t.id}` : `/tree/${t.id}?pick=1`} data-keep="box">
            {mine ? 'Open your tree' : 'Cut a branch'}
          </Link>
          <TextLink href="/journeys" data-keep="box">
            All journeys
          </TextLink>
        </div>
      </Screen>
    </>
  );
}
