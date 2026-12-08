// Pieces the tree page and the cutting page share: the wish chooser, the copy-link button, the line about where wood came from.
import { useState } from 'preact/hooks';
import { Link } from '../router.jsx';
import { WISHES, wishName } from '../wishes.js';
import { cuttingUrl, copyText } from '../share.js';
import { GEN_START } from '../rules.js';
import { shortAddress, number } from '../trees.js';

export function WishChoice({ value, onChange }) {
  return (
    <fieldset>
      <legend>Wish</legend>
      <div class="choices" role="radiogroup" aria-label="Wish">
        {WISHES.map((w, i) => (
          <label key={w} class={`choice${value === i + 1 ? ' on' : ''}`}>
            <input type="radio" name="wish" checked={value === i + 1} onChange={() => onChange(i + 1)} />
            {w}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Copies the link to a cutting; if the browser will not, shows the link to copy by hand. */
export function CopyLink({ id, secondary = true }) {
  const [state, setState] = useState('idle');
  const url = cuttingUrl(id);
  const copy = async () => setState((await copyText(url)) ? 'copied' : 'shown');
  return (
    <>
      <button class={`button ${secondary ? 'secondary' : 'primary'}`} type="button" onClick={copy} data-keep="box">
        {state === 'copied' ? 'Link copied' : 'Copy the link'}
      </button>
      {state === 'shown' && (
        <p class="help" role="status" data-keep="text">
          Copy it from here: <span class="link-text">{url}</span>
        </p>
      )}
    </>
  );
}

/** Who a cutting is for, in words. */
export const forWhom = (to, address) => (to === '' ? 'whoever comes next' : to === address ? 'you' : shortAddress(to));

/** "Cut from X", "A gift from X": where a tree's wood came from, as one sentence with a link to that tree. */
export function Origin({ t, parent }) {
  const from = parent ? <Link href={`/tree/${parent.id}`}>{parent.name}</Link> : `tree ${t.parent}`;
  if (t.how === 'cut') return <>Cut from {from}, branch {t.branch}, at block {number(t.born)}.</>;
  if (t.how === 'gift') {
    return (
      <>
        A gift from {t.giver ? shortAddress(t.giver) : 'a grower'}, cut from {from}, accepted at block {number(t.born)}, with the wish “{wishName(t.wish)}”.
      </>
    );
  }
  return null;
}

/** A cutting as the tree it becomes on the day it is accepted: its own wood, at the generation it starts in. */
export const asTree = (o, height) => ({ seed: o.seed, habit: o.habit, blossom: o.blossom, leaf: o.leaf, plantedAt: height - GEN_START[o.gen - 1], grafts: [] });

export const ordinal = (n) => ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'][n] ?? `${n}th`;

/** What a variety's wood covers, from the realm's Variety read: "3 trees held by 2 growers, and 1 grafted limb". */
export const woodWords = (v) =>
  `${v.trees} ${v.trees === 1 ? 'tree' : 'trees'}${v.keepers ? ` held by ${v.keepers} ${v.keepers === 1 ? 'grower' : 'growers'}` : ''}${v.limbs ? `${v.keepers ? ', and' : ' and'} ${v.limbs} grafted ${v.limbs === 1 ? 'limb' : 'limbs'}` : ''}`;
