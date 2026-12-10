// Graft, copied from Terminal's calculator (Rejouice): the facts as underlined fields on white at the left, and at the
// right a deep green card that answers them, with the person's own tree in it. The cutting is chosen already (a branch
// of another tree); here they choose where it goes.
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
import { Empty, ReadFailed, Reading, useInk, useTitle } from './common.jsx';
import { treesOf } from './data.js';

export function GraftPage({ query }) {
  useTitle('Graft a cutting');
  useInk();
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
      <Empty word="NO CUTTING" title="Choose a cutting first" line="A graft starts from a branch on another tree. Open a tree and take a cutting from it.">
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
      ? { word: 'CONNECT', title: 'Connect to choose your tree', line: `${cutting} is waiting for your tree.`, action: <button class="button primary" type="button" onClick={connect}>Connect to continue</button> }
      : { word: 'NO TREE', title: 'You have no tree yet', line: `${cutting} needs a tree of yours. A new one takes a graft after about half a minute.`, action: <Link class="button primary" href="/plant">Plant your tree</Link> };
    return (
      <Empty word={why.word} title={why.title} line={why.line}>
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
    <main id="main" class="gf" tabIndex={-1}>
      <div class="gf-fields">
        <p class="gf-kicker">Graft</p>
        <h1>Graft a cutting</h1>
        <p class="gf-what">
          A {blossomName(donor.blossom)} cutting from {donor.name}.
        </p>
        <div class="gf-field gf-wide">
          <label for="onto">Your tree</label>
          <select id="onto" value={ontoId} onChange={(e) => setOntoId(Number(e.currentTarget.value))}>
            {mine.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div class="gf-field">
          <span>Cutting from</span>
          <b>{donor.name}</b>
        </div>
        <div class="gf-field">
          <span>Branch of that tree</span>
          <b>{branch}</b>
        </div>
        <div class="gf-field">
          <span>Its blossom</span>
          <b>{cap(blossomName(donor.blossom))}</b>
        </div>
        <div class="gf-field">
          <span>Your tree's shape</span>
          <b>{cap(HABITS[target.habit].name)}</b>
        </div>
        <div class="gf-field gf-wide">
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
        <div class="gf-grown">
          <span>How far {target.name} has grown</span>
          <i style={{ '--done': `${(age / MAX_AGE) * 100}%` }} />
          <small>
            Generation {age} of {MAX_AGE}
          </small>
        </div>
      </div>
      <div class="gf-card">
        <p class="gf-say">
          With this graft <span>your tree carries</span>
        </p>
        <p class="gf-big">
          {after} {after === 1 ? 'cutting' : 'cuttings'}
        </p>
        <div class="gf-tree tree-room">
          <Scene grown={grown} label={`${target.name}, your tree, with a ring on each branch that takes the cutting`} pick={pick} animKey={`g${target.id}`} />
        </div>
        <div class="gf-sign">
          <p role="status">{note}</p>
          <div>
            <button class="gf-go" type="button" onClick={graft} disabled={!stock}>
              Graft
            </button>
            <Link class="gf-other" href={`/tree/${donor.id}?for=${target.id}`}>
              Another branch
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
