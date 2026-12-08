// One cutting that has been left: the page its link opens. It is drawn as the tree it will become, with who left it, the wish,
// and what the person standing here may do: accept it, share it, take it back, or read why they cannot.
import { chain } from '../boot.js';
import { Link } from '../router.jsx';
import { useAsync, useStore } from '../store.js';
import { useBlock } from '../clock.js';
import { PREVIEW } from '../config.js';
import { Scene } from '../scene/Scene.jsx';
import { Provenance } from '../ui.jsx';
import { wishName } from '../wishes.js';
import { walletStore, submit, connect } from '../wallet/wallet.js';
import { growTree, blossomName, shortAddress, number } from '../trees.js';
import { Bare, ReadFailed, Reading, Screen, useTitle } from './common.jsx';
import { CopyLink, asTree, forWhom, ordinal } from './cuttings.jsx';

export function CuttingPage({ id }) {
  const height = useBlock();
  const wallet = useStore(walletStore);
  const ready = wallet.phase === 'ready';
  const read = useAsync(async () => {
    const offer = await chain.offer(id);
    const taken = offer.taken ? await chain.tree(offer.taken).catch(() => null) : null; // the tree it became, once accepted
    return { offer, taken };
  }, [id]);
  // what the table asks of whoever stands here: one accept from the table, then one more for each of your cuttings accepted
  const grower = useAsync(() => (ready ? chain.grower(wallet.address) : Promise.resolve(null)), [ready, wallet.address, read.data?.offer.state]);

  useTitle(read.status === 'ok' ? `A cutting of ${read.data.offer.name}` : 'A cutting');
  if (read.status === 'loading') return <Reading what="Reading the cutting" />;
  if (read.status === 'error') {
    const missing = /no cutting|no offer/i.test(read.error?.message ?? '');
    return missing ? <NoCutting id={id} /> : <ReadFailed error={read.error} retry={read.retry} title="The cutting did not load" />;
  }

  const { offer: o, taken } = read.data;
  const { grown } = growTree(asTree(o, height), height);
  const own = ready && wallet.address === o.owner;
  const table = o.to === '';
  const forMe = ready && o.to === wallet.address;
  const forOther = ready && !table && !forMe && !own;
  const g = grower.status === 'ok' ? grower.data : null;
  const waiting = table && ready && !own && g && !g.mayTakeFromTable;
  const open = o.state === 'open';

  const accept = () =>
    submit({
      kind: 'accept',
      label: `Accept branch ${o.branch} of ${o.name}, with the wish “${wishName(o.wish)}”`,
      func: 'Accept',
      args: [String(o.id)],
      done: {
        line: `The cutting is your tree now, in its ${ordinal(o.gen)} generation. It remembers who left it and carries the wish.`,
        action: 'Open your tree',
        href: (tx) => (tx.treeId ? `/tree/${tx.treeId}` : '/garden'),
      },
    });
  const withdraw = () =>
    submit({
      kind: 'withdraw',
      label: `Take back the cutting of ${o.name}`,
      func: 'Withdraw',
      args: [String(o.id)],
      done: { line: 'The cutting is withdrawn. Its link says so.', action: 'Open the tree', href: `/tree/${o.tree}` },
    });

  const who = o.owner ? shortAddress(o.owner) : 'a founder';
  const quicker = o.state === 'accepted' && table && ready && !own && taken?.owner !== wallet.address;
  const lead = !open
    ? o.state === 'accepted'
      ? `${quicker ? 'Someone was quicker. It was accepted' : 'Accepted'} at block ${number(o.closedAt)}${taken?.owner ? ` by ${taken.owner === wallet.address ? 'you' : shortAddress(taken.owner)}` : ''}. It grows on as tree ${o.taken}.`
      : `Withdrawn at block ${number(o.closedAt)}. It cannot be accepted any more.`
    : `Left by ${who} at block ${number(o.height)}, ${table ? 'for whoever comes next' : `for ${forWhom(o.to, wallet.address)}`}.`;
  const reason = !open
    ? ''
    : own
      ? 'It is your cutting. Share its link, or take it back.'
      : forOther
        ? `It was left for ${shortAddress(o.to)}. Only that address can accept it.`
        : waiting
          ? 'Take one, leave one: you can accept from the table again once someone accepts a cutting of yours. Leave one from your own tree.'
          : ready
            ? `It arrives as a tree in its ${ordinal(o.gen)} generation, with your address on it and the giver’s tree written in its past.`
            : 'Connect your wallet to accept it. Nothing is asked of you until you do.';

  return (
    <>
      <Scene
        grown={grown}
        label={`A cutting of ${o.name}: a ${blossomName(o.blossom)}-blossom tree in its ${ordinal(o.gen)} generation, as it will be when it is accepted.`}
        animKey={`c${o.id}`}
      />
      <Screen>
        <h1 data-keep="text">A cutting of {o.name}</h1>
        <p data-keep="text">
          {lead} {open || o.state === 'accepted' ? `Its wish: “${wishName(o.wish)}”.` : ''}
        </p>
        {reason && <p data-keep="text">{reason}</p>}
        <Provenance />
        <div class="actions" data-ground>
          {open && own ? (
            <>
              <CopyLink id={o.id} secondary={false} />
              <button class="button secondary" type="button" onClick={withdraw} data-keep="box">
                Withdraw the cutting
              </button>
            </>
          ) : open && !forOther ? (
            ready ? (
              <button class="button primary" type="button" onClick={accept} disabled={waiting || !g} data-keep="box">
                Accept the cutting
              </button>
            ) : (
              <button class="button primary" type="button" onClick={connect} data-keep="box">
                {PREVIEW ? 'Connect to accept' : 'Connect Adena to accept'}
              </button>
            )
          ) : null}
          {o.state === 'accepted' && (
            <Link class="button primary" href={`/tree/${o.taken}`} data-keep="box">
              Open the tree it became
            </Link>
          )}
          <Link class="button secondary" href={`/tree/${o.tree}`} data-keep="box">
            The tree it was cut from
          </Link>
        </div>
      </Screen>
    </>
  );
}

export function NoCutting({ id }) {
  useTitle('No such cutting');
  return (
    <>
      <Bare label="A bare tree: there is no cutting with that number" />
      <Screen>
        <h1 data-keep="text">There is no cutting {id}</h1>
        <p data-keep="text">Nobody has left a cutting with that number. Check the link, or see what lies on the table.</p>
        <div class="actions" data-ground>
          <Link class="button primary" href="/orchard" data-keep="box">
            See the orchard
          </Link>
        </div>
      </Screen>
    </>
  );
}
