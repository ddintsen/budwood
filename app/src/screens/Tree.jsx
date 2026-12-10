// One tree in the scene: its label, its grafts as tags, and the actions that belong to whoever stands here.
// Someone else's tree: choose a branch, then take it as a new tree or graft it onto your own.
// Your own tree: choose a branch, then leave it on the table or for one address, with a wish.
import { useState } from 'preact/hooks';
import { chain } from '../boot.js';
import { Link, navigate } from '../router.jsx';
import { motionStore, useAsync, useStore } from '../store.js';
import { useBlock } from '../clock.js';
import { PREVIEW } from '../config.js';
import { HABITS, MAX_AGE } from '../rules.js';
import { Scene } from '../scene/Scene.jsx';
import { isAddress } from '../chain/sim.js';
import { useBack } from '../overlay.js';
import { wishName } from '../wishes.js';
import { walletStore, submit } from '../wallet/wallet.js';
import { growTree, blossomName, cap, shortAddress, number, blocksToNext, wait, isMine } from '../trees.js';
import { Empty, ReadFailed, Reading, useInkOver, useTitle } from './common.jsx';
import { TextLink } from './parts.jsx';
import { CopyLink, Origin, WishChoice, forWhom } from './cuttings.jsx';

export const label = (t, grown) =>
  `${t.name}: a ${blossomName(t.blossom)}-blossom tree, generation ${grown.age ?? ''}${t.grafts.length ? `, with ${t.grafts.length} grafted ${t.grafts.length === 1 ? 'limb' : 'limbs'} bound with raffia` : ''}.`;

async function donorNames(t) {
  const ids = [...new Set(t.grafts.map((g) => g.from))];
  const names = {};
  await Promise.all(ids.map((id) => chain.tree(id).then((d) => (names[id] = d.name), () => (names[id] = `tree ${id}`))));
  return names;
}

/** Where this tree's wood came from and where it went: the parent, the hands, the line. Each read may fail alone. */
async function woodOf(t) {
  const [parent, hands, line] = await Promise.all([
    t.parent ? chain.tree(t.parent).catch(() => null) : null,
    t.parent ? chain.hands(t.id).catch(() => null) : null,
    chain.line(t.id).catch(() => null),
  ]);
  return { parent, hands, line };
}

const handsWord = (n) => (n === 1 ? 'hand' : 'hands');

/** The hands the wood came through and the line that grew from it, on the ground below the first screen. */
function Wood({ t, hands, line }) {
  const came = hands?.hands ?? [];
  const grown = line?.trees?.length ?? 0;
  if (!came.length && !grown) return null;
  return (
    <section class="tr-wood" aria-labelledby="wood">
      <h3 id="wood">The wood and its hands</h3>
      {came.length > 0 && (
        <>
          <p>
            This wood came to {t.name} through {came.length} {handsWord(came.length)}, newest first{hands.cutShort ? ' (the older ones are not listed)' : ''}.
          </p>
          <ul class="hands" aria-label="The hands this wood came through">
            {came.map((h) => (
              <li key={`${h.tree}-${h.child}`}>
                {h.owner ? shortAddress(h.owner) : 'The realm'} held <Link href={`/tree/${h.tree}`}>tree {h.tree}</Link> from block {number(h.born)} and passed it on at block {number(h.passed)}
                {h.how === 'gift' ? `, as a gift with the wish “${wishName(h.wish)}”` : ', as a cutting'}.
              </li>
            ))}
          </ul>
        </>
      )}
      {grown > 0 && (
        <p>
          {grown === 1 ? 'One tree has' : `${grown} trees have`} grown from {t.name}{line.deepest > 1 ? `, as far as ${line.deepest} ${handsWord(line.deepest)} down` : ''}
          {line.cutShort ? ', and more are not counted here' : ''}.
        </p>
      )}
      <p>
        <TextLink href={`/variety/${t.id}`}>The whole journey of this wood</TextLink>
      </p>
    </section>
  );
}

export function TreePage({ id, query }) {
  const height = useBlock();
  const wallet = useStore(walletStore);
  const motion = useStore(motionStore);
  const read = useAsync(async () => {
    const t = await chain.tree(id);
    return { t, names: await donorNames(t), ...(await woodOf(t)) };
  }, [id]);
  const onto = Number(query.get('for')) || 0;
  const [picking, setPicking] = useState(query.get('pick') === '1' || onto > 0);
  const [tapped, setTapped] = useState(false); // picking begun on this page, so Back ends it
  const [selected, setSelected] = useState(null);
  const [to, setTo] = useState('table');
  const [addr, setAddr] = useState('');
  const [touched, setTouched] = useState(false);
  const [wish, setWish] = useState(0);
  useBack(picking && tapped, () => (setPicking(false), setTapped(false), setSelected(null)));

  useTitle(read.status === 'ok' ? read.data.t.name : 'A tree');
  useInkOver('.tr-story');
  if (read.status === 'loading') return <Reading what="Reading the tree" />;
  if (read.status === 'error') {
    const missing = /no tree/i.test(read.error?.message ?? '');
    return missing ? <NoTree id={id} /> : <ReadFailed error={read.error} retry={read.retry} title="The tree did not load" />;
  }

  const { t, names, parent, hands, line } = read.data;
  const { grown, age } = growTree(t, height);
  const mine = isMine(t, wallet.address);
  const tags = grown.unions.map((u, k) => {
    const g = t.grafts[u.graft];
    const donor = names[g.from] ?? `tree ${g.from}`;
    return { union: k, name: `${cap(blossomName(g.blossom))} graft`, origin: `From ${donor}, tree ${g.from}, bound in generation ${g.bound}`, short: `From ${donor}` };
  });
  const ready = age >= 2;
  const ids = new Set(ready ? grown.segments.filter((s) => s.wood === 0 && s.kind !== 'sprout' && s.step <= age - 2).map((s) => s.id) : []);
  const next = blocksToNext(t, height);
  const offer = t.offer;

  const prune = () =>
    submit({
      kind: 'prune',
      label: `Prune the newest cutting of ${t.name}`,
      func: 'Prune',
      args: [String(t.id)],
      done: { line: 'The newest cutting is gone and its branch grows back as it would have.', action: 'Close' },
    });
  const withdraw = () =>
    submit({
      kind: 'withdraw',
      label: `Take back the cutting of ${t.name}`,
      func: 'Withdraw',
      args: [String(offer.id)],
      done: { line: 'The cutting is withdrawn. Its link says so, and the branch can give another.', action: 'Close' },
    });
  const takeIt = () =>
    submit({
      kind: 'take',
      label: `Take branch ${selected} of ${t.name} as a new tree`,
      func: 'Take',
      args: [String(t.id), String(selected)],
      done: {
        line: 'The cutting is planted as your tree. It starts in its third generation and grows with the blocks.',
        action: 'Open your tree',
        href: (tx) => (tx.treeId ? `/tree/${tx.treeId}` : '/garden'),
      },
    });
  const graftIt = () => navigate(`/graft?donor=${t.id}&branch=${selected}${onto ? `&onto=${onto}` : ''}`);

  const toTable = to === 'table';
  const problem = toTable
    ? ''
    : !addr.trim()
      ? 'Enter the address it is for.'
      : !isAddress(addr.trim())
        ? 'That is not an address.'
        : addr.trim() === wallet.address
          ? 'You cannot leave a cutting for yourself.'
          : '';
  const leave = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!selected || !wish || problem || offer) return;
    const who = toTable ? 'the table' : `the way to ${shortAddress(addr.trim())}`;
    submit({
      kind: 'offer',
      label: `Leave branch ${selected} of ${t.name} on ${who}, with the wish “${wishName(wish)}”`,
      func: 'Offer',
      args: [String(t.id), String(selected), toTable ? '' : addr.trim(), String(wish)],
      done: {
        line: toTable ? 'The cutting is on the table. Anyone can accept it, and its link is yours to share.' : 'The cutting is set aside for that address. Send them its link.',
        action: 'Open the cutting',
        href: (tx) => (tx.resultId ? `/cutting/${tx.resultId}` : `/tree/${t.id}`),
      },
    });
  };
  const start = () => (setPicking(true), setTapped(true));
  const stop = () => (setPicking(false), setTapped(false), setSelected(null));

  const grafted = t.grafts.length;
  const leaving = picking && mine && !offer;
  const taking = picking && !mine;
  const blossom = blossomName(t.blossom);
  const asking = leaving && selected;

  // what to do next, while a branch is being chosen
  const say = !(leaving || taking)
    ? ''
    : !ready
      ? 'This tree has not grown enough to give a cutting yet.'
      : selected
        ? leaving
          ? `Branch ${selected} chosen. Choose who it is for and a wish.`
          : `Branch ${selected} chosen.`
        : 'Choose a ring on a branch.';

  return (
    <>
      <Scene
        grown={grown}
        tags={tags}
        label={label(t, { age })}
        animKey={`${t.id}-${grafted}`}
        motion={motion.kind && motion.tree === t.id ? { kind: motion.kind, graft: grafted - 1 } : null}
        pick={leaving || taking ? { ids, selected, onPick: setSelected, label: `Branches of ${t.name} that can give a cutting` } : null}
      />
      {/* Heirloom House: the picture fills the screen, a huge pale word lies across it, the name stands in the middle
          with a small line over it; the story follows on a soft ground */}
      <main id="main" class="tr" data-picking={leaving || taking ? '' : undefined} data-asking={asking ? '' : undefined} data-blossom={t.blossom} tabIndex={-1}>
        <div class="tr-hero">
          <p class="tr-script" aria-hidden="true">
            {cap(blossom)}
          </p>
          <div class="tr-title">
            <p class="tr-data" data-clear>
              Generation {age} of {MAX_AGE}
              {age >= MAX_AGE && next <= 0 ? ', fully grown' : next > 0 ? `, the next in ${wait(next)}` : ''}
            </p>
            <h1 data-clear>{t.name}</h1>
          </div>
          {say && (
            <p class="tr-say" role="status">
              {say}
            </p>
          )}
          {!asking && (
            <div class="tr-acts actions">
            {mine ? (
              leaving ? (
                <button class="button secondary" type="button" onClick={stop}>
                  Not now
                </button>
              ) : (
                <>
                  {offer ? (
                    <>
                      <CopyLink id={offer.id} secondary={false} />
                      <button class="button secondary" type="button" onClick={withdraw}>
                        Withdraw the cutting
                      </button>
                    </>
                  ) : (
                    <button class="button primary" type="button" onClick={start} disabled={!ready}>
                      Leave a cutting
                    </button>
                  )}
                  <Link class="button secondary" href={`/orchard?for=${t.id}`}>
                    Find a cutting to graft
                  </Link>
                  {grafted > 0 && (
                    <button class="button secondary" type="button" onClick={prune}>
                      Prune the newest cutting
                    </button>
                  )}
                </>
              )
            ) : taking ? (
              <>
                <button class="button primary" type="button" onClick={takeIt} disabled={!selected}>
                  Take it as a new tree
                </button>
                <button class="button secondary" type="button" onClick={graftIt} disabled={!selected}>
                  Graft it onto my tree
                </button>
                <button class="button secondary" type="button" onClick={stop}>
                  Not now
                </button>
              </>
            ) : (
              <>
                <button class="button primary" type="button" onClick={start} disabled={!ready}>
                  Take a cutting
                </button>
                <Link class="button secondary" href={`/variety/${t.id}`}>
                  Its journey
                </Link>
              </>
            )}
            </div>
          )}
        </div>
        {asking && (
          <div class="tr-form">
          <form onSubmit={leave} noValidate aria-label="Leave a cutting">
            <fieldset>
              <legend>For</legend>
              <div class="choices" role="radiogroup" aria-label="Who the cutting is for">
                <label class={`choice${toTable ? ' on' : ''}`}>
                  <input type="radio" name="to" checked={toTable} onChange={() => setTo('table')} />
                  Whoever comes next
                </label>
                <label class={`choice${toTable ? '' : ' on'}`}>
                  <input type="radio" name="to" checked={!toTable} onChange={() => setTo('address')} />
                  One address
                </label>
              </div>
            </fieldset>
            {!toTable && (
              <div class="field">
                <label for="leave-to">Address</label>
                <input
                  id="leave-to"
                  type="text"
                  value={addr}
                  autocomplete="off"
                  spellcheck={false}
                  aria-invalid={touched && problem ? 'true' : 'false'}
                  aria-describedby="leave-help"
                  onInput={(e) => setAddr(e.currentTarget.value)}
                  onBlur={() => setTouched(true)}
                />
                <p id="leave-help" class="help" aria-live="polite">
                  {touched && problem ? problem : PREVIEW ? 'In this preview the other grower is preview-wallet-b.' : 'A g1 address. Only that address can accept it.'}
                </p>
              </div>
            )}
            <WishChoice value={wish} onChange={setWish} />
            <div class="actions">
              <button class="button primary" type="submit" disabled={!wish}>
                Leave the cutting
              </button>
              <button class="button secondary" type="button" onClick={stop}>
                Not now
              </button>
            </div>
          </form>
          </div>
        )}
        <div class="tr-story">
          <div class="tr-side">
            <p>{t.name}</p>
          </div>
          <div class="tr-body">
            <h2>
              {HABITS[t.habit].name === 'upright' ? 'An' : 'A'} {HABITS[t.habit].name} tree in {blossom} blossom
            </h2>
            <p>
              {t.founder ? 'A founder, owned by nobody.' : mine ? 'Your tree.' : `Held by ${shortAddress(t.owner)}.`} <Origin t={t} parent={parent} />
              {grafted > 0 ? ` It carries ${grafted} ${grafted === 1 ? 'cutting' : 'cuttings'}.` : ''}
              {offer ? ` A cutting of branch ${offer.branch} is ${offer.to === '' ? 'on the table' : `set aside for ${forWhom(offer.to, wallet.address)}`}, with the wish “${wishName(offer.wish)}”.` : ''}
            </p>
            {tags.length > 0 && (
              <ul class="tr-grafts" aria-label="Grafted limbs">
                {tags.map((g) => (
                  <li key={g.union}>
                    <b>{g.name}</b> {g.origin}.
                  </li>
                ))}
              </ul>
            )}
            <Wood t={t} hands={hands} line={line} />
          </div>
        </div>
      </main>
    </>
  );
}

export function NoTree({ id }) {
  useTitle('No such tree');
  return (
    <Empty word="NO TREE" title={`There is no tree ${id}`} line="The orchard has no tree with that number.">
      <Link class="button primary" href="/orchard">
        See the orchard
      </Link>
    </Empty>
  );
}
