// The About page, copied from Frantoio Cavalli (docs/design/COPY-MAP.md): one big centred sentence with two old
// photographs set between its words and one oval button; under it the name huge over a faint engraving, our bundle of
// budwood standing in front of it; then more sentences set the same way.
import { PREVIEW } from '../config.js';
import { Link } from '../router.jsx';
import { useInk, useTitle } from './common.jsx';
import hands from '../assets/about/hands.webp';
import family from '../assets/about/family.webp';
import engraving from '../assets/about/engraving.webp';
import bundle from '../assets/about/bundle.webp';

export function About() {
  useTitle('About');
  useInk();
  return (
    <main id="main" class="ab" tabIndex={-1}>
      <div class="ab-first">
        <img class="ab-engraving" src={engraving} alt="" width="1536" height="1024" decoding="async" />
        <section class="ab-say">
          <h1>
            Budwood is the wood <img class="ab-snap ab-snap-a" src={hands} alt="" width="300" height="220" /> a grower <em>cuts buds</em> from, so one tree can <em>live on</em> in many{' '}
            <img class="ab-snap ab-snap-b" src={family} alt="" width="220" height="300" /> other hands.
          </h1>
          <Link class="ab-oval" href="/how">
            How it works
          </Link>
        </section>
        <section class="ab-big" aria-labelledby="ab-living">
          <h2 id="ab-living">
            One <em>living</em>
            <br />
            orchard
          </h2>
          <img class="ab-bundle" src={bundle} alt="A bundle of cuttings tied with raffia" width="395" height="1200" loading="lazy" decoding="async" />
          <Link class="ab-oval" href="/orchard">
            See the orchard
          </Link>
        </section>
      </div>
      <section class="ab-say ab-more">
        <h2>
          A seed starts over. A cutting <em>carries on</em>: the same wood, somewhere new, under the same name.
        </h2>
        <Link class="ab-oval" href="/how">
          How it works
        </Link>
      </section>
      <section class="ab-say ab-more ab-sand">
        <h2>
          {PREVIEW ? 'Once on chain, the contract keeps' : 'The chain keeps'} <em>who took from whom</em>, and when. Nobody, its author included, can quietly rewrite it.
        </h2>
        <Link class="ab-oval" href="/proof">
          Check the proof
        </Link>
      </section>
      <section class="ab-say ab-more">
        <h2>
          No token, no price, no market. <em>Nothing to win</em> and no ranking, on Gno.land, where the source is there to read.
        </h2>
        <Link class="ab-oval" href="/questions">
          Ask a question
        </Link>
      </section>
    </main>
  );
}
