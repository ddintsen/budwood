// Graft: the facts and the two choices down the left of the screen, and the person's own tree living in the orchard to
// the right, a ring on each branch that takes the cutting now. The cutting is chosen already (a branch of another
// tree); here they choose where it goes.
import { useEffect, useState } from 'preact/hooks';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync, useStore } from '../store.js';
import { useBlock } from '../clock.js';
import { Scene } from '../scene/Scene.jsx';
import { stockIds } from '../chain/sim.js';
import { HABITS, MAX_AGE, MAX_GRAFTS } from '../rules.js';
import { walletStore, submit, connect } from '../wallet/wallet.js';
import { growTree, blossomName, cap, blocksToNext, wait, isMine } from '../trees.js';
import { Empty, ReadFailed, Reading, useTitle } from './common.jsx';
import { treesOf } from './data.js';

export function GraftPage({ query }) {
  useTitle('Graft a cutting');
  const height = useBlock();
  const wallet = useStore(walletStore);
  const donorId = Number(query.get('donor')) || 0;
  const branch = Number(query.get('branch')) || 0;
  const [ontoId, setOntoId] = useState(Number(query.get('onto')) || 0);
  const [stock, setStock] = useState(null);
  const ready = wallet.phase === 'ready';

  const read = useAsync(async () => {
    const donor = await chain.tree(donorId);
    const mine = ready ? await treesOf(wallet.address) : [];
    return { donor, mine };
  }, [donorId, ready, wallet.address]);

  const mineIds = read.status === 'ok' ? read.data.mine.map((t) => t.id).join(',') : '';
  useEffect(() => {
    if (read.status !== 'ok') return;
    const own = read.data.mine;
    if (!own.some((t) => t.id === ontoId)) setOntoId(own[0]?.id ?? 0);
  }, [mineIds]);
  useEffect(() => setStock(null), [ontoId]);

  if (!donorId || !branch) {
    return (
      <Empty title="Choose a cutting first" line="A graft starts from a branch on another tree. Open a tree and take a cutting from it.">
        <Link class="button primary" href="/orchard">
          See the orchard
        </Link>
      </Empty>
    );
  }
  if (read.status === 'loading') return <Reading what="Reading your trees" />;
  if (read.status === 'error') return <ReadFailed error={read.error} retry={read.retry} title="The cutting did not load" />;

  const { donor, mine } = read.data;
  const target = mine.find((t) => t.id === ontoId);
  const cutting = `Branch ${branch} of ${donor.name} (${blossomName(donor.blossom)} blossom)`;

  if (!ready || !target) {
    const why = !ready
      ? { title: 'Connect to choose your tree', line: `${cutting} is waiting for your tree.`, action: <button class="button primary" type="button" onClick={connect}>Connect to continue</button> }
      : { title: 'You have no tree yet', line: `${cutting} needs a tree of yours. A new one takes a graft after about half a minute.`, action: <Link class="button primary" href="/plant">Plant your tree</Link> };
    return (
      <Empty title={why.title} line={why.line}>
        {why.action}
      </Empty>
    );
  }

  const { grown, age } = growTree(target, height);
  const bound = age - 1;
  const others = target.grafts.map((g) => g.at);
  const young = bound < 2;
  const full = target.grafts.length >= MAX_GRAFTS;
  const ids = new Set(young || full ? [] : stockIds(target.seed, target.habit, bound, others));
  const pick = young || full ? null : { ids, selected: stock, onPick: setStock, label: `Branches of ${target.name} that take a cutting now` };

  const graft = () =>
    submit({
      kind: 'graft',
      label: `Graft branch ${branch} of ${donor.name} onto ${target.name}`,
      func: 'Graft',
      args: [String(target.id), String(stock), String(donor.id), String(branch)],
      done: { line: `The cutting is bound on ${target.name}. Its union shows on the tree, tagged with where it came from.`, action: 'Open your tree', href: `/tree/${target.id}` },
    });

  const note = young
    ? `${target.name} takes a cutting from generation 3, in ${wait(blocksToNext(target, height))}.`
    : full
      ? `${target.name} already carries ${MAX_GRAFTS} cuttings. Prune one first.`
      : stock
        ? 'The branch is chosen. Graft to sign it.'
        : `Choose the branch it goes on: ${ids.size} ${ids.size === 1 ? 'ring marks' : 'rings mark'} where ${target.name} takes it now.`;
  const after = target.grafts.length + (stock ? 1 : 0);

  return (
    <>
      <Scene grown={grown} shot="graft" name={target.name} label={`${target.name}, your tree, with a ring on each branch that takes the cutting`} pick={pick} animKey={`g${target.id}`} />
      <main id="main" class="page bench" tabIndex={-1}>
        <div class="first top">
          <div class="words" data-keep>
            <p class="over">Graft</p>
            <h1 class="long">Graft a cutting</h1>
            <p class="lead">
              A {blossomName(donor.blossom)} cutting from {donor.name}.
            </p>
            <div class="field">
              <label for="onto">Your tree</label>
              <select id="onto" value={ontoId} onChange={(e) => setOntoId(Number(e.currentTarget.value))}>
                {mine.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <dl class="facts">
              <div>
                <dt>Cutting from</dt>
                <dd>{donor.name}</dd>
              </div>
              <div>
                <dt>Branch of that tree</dt>
                <dd>{branch}</dd>
              </div>
              <div>
                <dt>Its blossom</dt>
                <dd>{cap(blossomName(donor.blossom))}</dd>
              </div>
              <div>
                <dt>Your tree's shape</dt>
                <dd>{cap(HABITS[target.habit].name)}</dd>
              </div>
              <div>
                <dt>How far {target.name} has grown</dt>
                <dd>
                  Generation {age} of {MAX_AGE}
                </dd>
              </div>
            </dl>
            <div class="field">
              <label for="stock">Branch it goes on</label>
              <select id="stock" value={stock ?? ''} disabled={young || full} onChange={(e) => setStock(e.currentTarget.value ? Number(e.currentTarget.value) : null)}>
                <option value="">Choose one here or on the tree</option>
                {[...ids].map((i) => (
                  <option key={i} value={i}>
                    Branch {i}
                  </option>
                ))}
              </select>
            </div>
            <p class="say-now">
              With this graft your tree carries {after} {after === 1 ? 'cutting' : 'cuttings'}.
            </p>
            <p role="status">{note}</p>
            <div class="actions">
              <button class="button primary" type="button" onClick={graft} disabled={!stock}>
                Graft
              </button>
              <Link class="button secondary" href={`/tree/${donor.id}?for=${target.id}`}>
                Another branch
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
