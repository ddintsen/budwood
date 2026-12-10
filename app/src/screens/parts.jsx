// Small pieces the pages share.
import { Link } from '../router.jsx';
import { clockReady, useBlock } from '../clock.js';
import { PREVIEW } from '../config.js';
import { number } from '../trees.js';

export const LATER = 'Arrives when the contract is on Onyx';

/** A link in running words that reads as a link. */
export const TextLink = ({ href, children, ...rest }) => (
  <Link class="textlink" href={href} {...rest}>
    {children}
  </Link>
);

/** The chain's clock, where the story speaks of it: the block Onyx is at now. A preview has no chain and says nothing. */
export function BlockNow() {
  const block = useBlock();
  if (PREVIEW || !clockReady()) return null;
  return <p class="block-now">Onyx block {number(block)} now</p>;
}
