// One tree in the scene: its label, its grafts as tags, and the actions that belong to whoever stands here.
// Someone else's tree: choose a branch, then take it as a new tree or graft it onto your own.
// Your own tree: choose a branch, then leave it on the table or for one address, with a wish.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { chain } from '../boot.js';
import { Link, navigate } from '../router.jsx';
import { motionStore, useAsync, useStore } from '../store.js';
import { useBlock } from '../clock.js';
import { PREVIEW } from '../config.js';
import { MAX_AGE } from '../rules.js';
import { Scene } from '../scene/Scene.jsx';
import { isAddress } from '../chain/sim.js';
import { useBack } from '../overlay.js';
import { wishName } from '../wishes.js';
import { walletStore, submit } from '../wallet/wallet.js';
import { growTree, blossomName, cap, shortAddress, number, blocksToNext, wait, isMine } from '../trees.js';
import { Bare, ReadFailed, Reading, Screen, useTitle } from './common.jsx';
import { Band, TextLink } from './parts.jsx';
import { CopyLink, Origin, WishChoice, forWhom } from './cuttings.jsx';

/** On a phone the form of a cutting starts below the tree, so the tree and its rings stay clear to pick from; it peeks in under the cord. */
function useFormDrop() {
  const ref = useRef(null);
  const fit = () => {
    const form = ref.current;
    if (!form) return;
    form.style.marginTop = '';
    if (!matchMedia('(max-width: 699px)').matches) return;
    const scene = document.querySelector('.scene3d, .scene');
    const before = form.previousElementSibling;
    if (!scene || !before) return;
    const top = before.getBoundingClientRect().bottom + scrollY;
    form.style.marginTop = `${Math.max(24, scene.offsetHeight - 150 - top)}px`;
  };
  useLayoutEffect(fit);
  useEffect(() => {
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, []);
  return ref;
}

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
    <Band id="wood" title="The wood and its hands">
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
      <div class="actions">
        <TextLink href={`/variety/${t.id}`}>The whole journey of this wood</TextLink>
      </div>
    </Band>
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
  const formRef = useFormDrop();
  useBack(picking && tapped, () => (setPicking(false), setTapped(false), setSelected(null)));

  useTitle(read.status === 'ok' ? read.data.t.name : 'A tree');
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
      <Screen class={leaving && selected ? 'form' : ''} below={<Wood t={t} hands={hands} line={line} />}>
        <h1 data-keep="text">{t.name}</h1>
        {/* one line: who holds it and how far it has grown; while a branch is chosen, what to do next */}
        <p data-keep="text">
          {leaving || taking ? (
            ready ? (
              selected ? (
                leaving ? `Branch ${selected} chosen. Choose who it is for and a wish.` : `Branch ${selected} chosen.`
              ) : (
                'Choose a ring on a branch.'
              )
            ) : (
              'This tree has not grown enough to give a cutting yet.'
            )
          ) : (
            <>
              {t.founder ? 'A founder, owned by nobody.' : mine ? 'Your tree.' : `Held by ${shortAddress(t.owner)}.`} <Origin t={t} parent={parent} />{' '}
              {age >= MAX_AGE && next <= 0 ? 'Fully grown.' : `Generation ${age} of ${MAX_AGE}${next > 0 ? `, the next in ${wait(next)}` : ''}.`}
              {grafted > 0 ? ` It carries ${grafted} ${grafted === 1 ? 'cutting' : 'cuttings'}.` : ''}
              {offer ? ` A cutting of branch ${offer.branch} is ${offer.to === '' ? 'on the table' : `set aside for ${forWhom(offer.to, wallet.address)}`}, with the wish “${wishName(offer.wish)}”.` : ''}
            </>
          )}
        </p>
        {leaving && selected && (
          <form ref={formRef} onSubmit={leave} noValidate aria-label="Leave a cutting" data-keep="box">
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
            <div class="actions" data-ground>
              <button class="button primary" type="submit" disabled={!wish} data-keep="box">
                Leave the cutting
              </button>
              <button class="button secondary" type="button" onClick={stop} data-keep="box">
                Not now
              </button>
            </div>
          </form>
        )}
        {!(leaving && selected) && (
          <div class="actions" data-ground>
            {mine ? (
              leaving ? (
                <button class="button secondary" type="button" onClick={stop} data-keep="box">
                  Not now
                </button>
              ) : (
                <>
                  {offer ? (
                    <>
                      <CopyLink id={offer.id} secondary={false} />
                      <button class="button secondary" type="button" onClick={withdraw} data-keep="box">
                        Withdraw the cutting
                      </button>
                    </>
                  ) : (
                    <button class="button primary" type="button" onClick={start} disabled={!ready} data-keep="box">
                      Leave a cutting
                    </button>
                  )}
                  <Link class="button secondary" href={`/orchard?for=${t.id}`} data-keep="box">
                    Find a cutting to graft
                  </Link>
                  {grafted > 0 && (
                    <button class="button secondary" type="button" onClick={prune} data-keep="box">
                      Prune the newest cutting
                    </button>
                  )}
                </>
              )
            ) : taking ? (
              <>
                <button class="button primary" type="button" onClick={takeIt} disabled={!selected} data-keep="box">
                  Take it as a new tree
                </button>
                <button class="button secondary" type="button" onClick={graftIt} disabled={!selected} data-keep="box">
                  Graft it onto my tree
                </button>
                <button class="button secondary" type="button" onClick={stop} data-keep="box">
                  Not now
                </button>
              </>
            ) : (
              <>
                <button class="button primary" type="button" onClick={start} disabled={!ready} data-keep="box">
                  Take a cutting
                </button>
                <Link class="button secondary" href={`/variety/${t.id}`} data-keep="box">
                  Its journey
                </Link>
              </>
            )}
          </div>
        )}
      </Screen>
    </>
  );
}

export function NoTree({ id }) {
  useTitle('No such tree');
  return (
    <>
      <Bare label="A bare tree: there is no tree with that number" />
      <Screen>
        <h1 data-keep="text">There is no tree {id}</h1>
        <p data-keep="text">The orchard has no tree with that number.</p>
        <div class="actions" data-ground>
          <Link class="button primary" href="/orchard" data-keep="box">
            See the orchard
          </Link>
        </div>
      </Screen>
    </>
  );
}
