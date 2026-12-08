import { Link } from '../router.jsx';
import { useTitle } from './common.jsx';
import { Band, Hero, TextLink } from './parts.jsx';

export function About() {
  useTitle('About');
  return (
    <main id="main" class="page" tabIndex={-1}>
      <Hero plate="about" title="An orchard where wood travels." lead="Budwood is the wood a grower cuts buds from. Here it grows into an orchard." />
      <div class="below">
        <Band id="do" title="What you do">
          <p class="lead">Raise a seedling: choose its form, blossom and leaf, and name it. It grows as blocks pass. Then take a grown branch from another tree, as a tree of its own or grafted onto yours. Leave a cutting on the table for whoever comes next, with a wish, and accept the ones left for you.</p>
        </Band>
        <Band id="for" title="What it is for">
          <p class="lead">Giving something living that takes nothing from the giver’s tree and cannot be faked: the record says whose tree it came from, and who passed it on before.</p>
        </Band>
        <div class="trio">
          <section aria-labelledby="graft">
            <h2 id="graft">Why a graft</h2>
            <p>A seed starts over. A cutting carries on: the same wood, growing somewhere new, under the same name.</p>
          </section>
          <section aria-labelledby="chain">
            <h2 id="chain">Why a chain</h2>
            <p>The point is the record of who took from whom, and when. Once the contract is on chain, nobody, its author included, can quietly rewrite it, and anyone can read it without a server of ours.</p>
          </section>
          <section aria-labelledby="gno">
            <h2 id="gno">Why Gno.land</h2>
            <p>Contract source is readable on the chain, a contract can draw its own pages, and other contracts can import it. Budwood is written for all three: the growth rules are a package of their own, and the contract draws every tree itself.</p>
          </section>
        </div>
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
