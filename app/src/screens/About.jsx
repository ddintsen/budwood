import { PREVIEW } from '../config.js';
import { Link } from '../router.jsx';
import { useTitle } from './common.jsx';
import { Band, Hero, TextLink } from './parts.jsx';
import bloom from '../assets/nursery/bloom.webp';

export function About() {
  useTitle('About');
  return (
    <main id="main" class="page about" tabIndex={-1}>
      <Hero plate="about" title="An orchard where wood travels." lead="Budwood is the wood a grower cuts buds from." note="An example graft, not a tree in the orchard." />
      <div class="below">
        <div class="trio">
          <section aria-labelledby="graft">
            <h2 id="graft">Why a graft</h2>
            <p>A seed starts over. A cutting carries on: the same wood, somewhere new, under the same name.</p>
          </section>
          <section aria-labelledby="chain">
            <h2 id="chain">Why a chain</h2>
            <p>It keeps who took from whom, and when. {PREVIEW ? 'Once the contract is on chain,' : 'The contract is on chain:'} nobody, its author included, can quietly rewrite it.</p>
          </section>
          <section aria-labelledby="gno">
            <h2 id="gno">Why Gno.land</h2>
            <p>The contract’s source is readable on the chain, it draws every tree itself, and other contracts can import its growth rules.</p>
          </section>
        </div>
        <img class="about-plate" src={bloom} width="363" height="389" alt="" loading="lazy" decoding="async" />
        <Band id="not" title="What it is not">
          <p class="lead">No token, price or market. Nothing to win and no ranking. No random numbers and no database of our own.</p>
          <div class="actions">
            <Link class="button primary" href="/how">
              How it works
            </Link>
            <TextLink href="/orchard">See the orchard</TextLink>
          </div>
        </Band>
      </div>
    </main>
  );
}
