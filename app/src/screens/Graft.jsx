// Graft: the cutting is chosen (a branch of another tree); here the person chooses where it goes on their own tree.
import { useEffect, useState } from 'preact/hooks';
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync, useStore } from '../store.js';
import { useBlock } from '../clock.js';
import { Scene } from '../scene/Scene.jsx';
import { stockIds } from '../chain/sim.js';
import { MAX_GRAFTS } from '../rules.js';
import { Provenance } from '../ui.jsx';
import { walletStore, submit, connect } from '../wallet/wallet.js';
import { growTree, blossomName, cap, blocksToNext, wait, isMine } from '../trees.js';
import { Bare, ReadFailed, Reading, Screen, useTitle } from './common.jsx';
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
      <>
        <Bare label="A bare tree: no cutting is chosen" />
        <Screen>
          <h1 data-keep="text">Choose a cutting first</h1>
          <p data-keep="text">A graft starts from a branch on another tree. Open a tree and take a cutting from it.</p>
          <div class="actions" data-ground>
            <Link class="button primary" href="/orchard" data-keep="box">
              See the orchard
            </Link>
          </div>
        </Screen>
      </>
    );
  }
  if (read.status === 'loading') return <Reading what="Reading your trees" />;
  if (read.status === 'error') return <ReadFailed error={read.error} retry={read.retry} title="The cutting did not load" />;

  const { donor, mine } = read.data;
  const target = mine.find((t) => t.id === ontoId);
  const cutting = `Branch ${branch} of ${donor.name} (${blossomName(donor.blossom)} blossom)`;

  if (!ready || !target) {
    const why = !ready
      ? { title: 'Connect to choose your tree', line: `${cutting} is waiting. Connect your wallet and the page shows your trees.`, action: <button class="button primary" type="button" onClick={connect} data-keep="box">Connect to continue</button> }
      : { title: 'You have no tree yet', line: `${cutting} needs a tree of yours to be bound on. Plant one first; it takes about thirty seconds to reach the generation that takes a cutting.`, action: <Link class="button primary" href="/plant" data-keep="box">Plant your tree</Link> };
    return (
      <>
        <Bare label="A bare tree: no tree of yours is shown yet" />
        <Screen>
          <h1 data-keep="text">{why.title}</h1>
          <p data-keep="text">{why.line}</p>
          <div class="actions" data-ground>
            {why.action}
          </div>
        </Screen>
      </>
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

  return (
    <>
      <Scene grown={grown} label={`${target.name}, your tree, with a ring on each branch that takes the cutting`} pick={pick} animKey={`g${target.id}`} />
      <Screen>
        <h1 data-keep="text">Graft a cutting</h1>
        <p data-keep="text">
          A {blossomName(donor.blossom)} cutting from {donor.name}.{' '}
          {young ? `${target.name} takes a cutting from generation 3, in ${wait(blocksToNext(target, height))}.` : full ? `${target.name} already carries ${MAX_GRAFTS} cuttings. Prune one first.` : stock ? 'The branch is chosen. Graft to sign it.' : `Choose the branch it goes on: ${ids.size} ${ids.size === 1 ? 'ring marks' : 'rings mark'} where ${target.name} takes it now.`}
        </p>
        {mine.length > 1 && (
          <div class="field" data-keep="box">
            <label for="onto">Your tree</label>
            <select id="onto" value={ontoId} onChange={(e) => setOntoId(Number(e.currentTarget.value))}>
              {mine.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <Provenance />
        <div class="actions" data-ground>
          <button class="button primary" type="button" onClick={graft} disabled={!stock} data-keep="box">
            Graft
          </button>
          <Link class="button secondary" href={`/tree/${donor.id}?for=${target.id}`} data-keep="box">
            Another branch
          </Link>
        </div>
      </Screen>
    </>
  );
}
