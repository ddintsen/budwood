// The first screen is the key frame: the sample tree on the composed stage. Below it, on the ground, what the orchard is.
import { useRef } from 'preact/hooks';
import { useFit } from '../fit.js';
import { Scene } from '../scene/Scene.jsx';
import { Link } from '../router.jsx';
import { growTree, SAMPLE } from '../trees.js';
import { useTitle } from './common.jsx';
import { Band, Figure, TextLink, WORKS } from './parts.jsx';
import { Strip } from '../ui.jsx';
import { WISHES } from '../wishes.js';

const { grown } = growTree(SAMPLE, 0);
const SAY = 'Every tree here grows with the blocks, whether or not anyone is watching. A cutting you give away keeps growing in someone else’s hands, and the one they give on carries yours with it. Budwood remembers every hand.'.split(' ');
const TAGS = [{ union: 0, name: 'Crimson graft', origin: 'From sample tree 4021, bound in generation 3', short: 'Sample tree 4021' }];


const WAYS = [
  { id: 'grafted', title: 'Cut and graft', status: WORKS, text: 'Take a grown branch from another tree and bind it onto yours. The new limb keeps its own blossom.', caption: 'An example: sample tree 1857 with a branch of the Crimson founder bound onto it.' },
  { id: 'founder-5', title: 'Leave a cutting', status: WORKS, text: 'Set a branch aside for one person, or leave it on the table for whoever comes next, with a wish.' },
  { id: 'young', title: 'Accept a cutting', status: WORKS, text: 'It arrives already grown, with the giver’s tree written on it and the wishes of the gifts that led to it.' },
];

export function Home() {
  useTitle('');
  const title = useRef(null);
  useFit(title, '');
  return (
    <>
      <Scene
        grown={grown}
        tags={TAGS}
        stage
        label="Sample tree: white blossom on dark wood, with one grafted limb in crimson blossom, bound with raffia. It stands at blue hour among the founder trees; a grower’s table with a lit lantern and an empty rail is in front."
      />
      <main id="main" class="scene-page home-page" tabIndex={-1}>
        <div class="screen home">
          <h1 data-keep="text" ref={title}>
            <span>
              <i>Leave something</i>
            </span>{' '}
            <span>
              <i>that keeps</i>
            </span>{' '}
            <span>
              <i>growing.</i>
            </span>
          </h1>
          <p class="lead" data-keep="text">
            <span class="wide">An orchard on Gno.land. Leave a cutting for a stranger.</span>
            <span class="narrow">Leave a cutting for a stranger.</span>
          </p>
          <div class="actions" data-ground>
            <Link class="button primary" href="/tree/4?pick=1" data-keep="box">
              Cut a branch
            </Link>
            <Link class="button secondary" href="/plant" data-keep="box">
              Raise a seedling
            </Link>
          </div>
          <p class="table-card">
            <span class="wide">Cuttings left for whoever comes next lie on the table in the orchard.</span>
            <span class="narrow">The table is in the orchard.</span>
          </p>
        </div>
        <Strip sample />
        <div class="below">
          <section class="say" aria-labelledby="goes-on">
            <h2 id="goes-on">
              <span>It goes on</span> <span>without you</span>
            </h2>
            <div class="say-body">
              {/* each word lights as the scroll reaches it (styles.css, --i) */}
              <p class="say-text">
                {SAY.map((word, i) => [<span key={i} style={{ '--i': i }}>{word}</span>, ' '])}
              </p>
              <div class="actions">
                <TextLink href="/story">See the story</TextLink>
                <TextLink href="/about">What it is</TextLink>
              </div>
            </div>
          </section>

          <section class="stack" aria-labelledby="ways">
            <h2 id="ways">Three ways wood moves</h2>
            <ul class="ways">
              {WAYS.map((w) => (
                <li key={w.id}>
                  <Figure id={w.id} caption={w.caption} />
                  <h3>{w.title}</h3>
                  <p class="status">{w.status}</p>
                  <p>{w.text}</p>
                </li>
              ))}
            </ul>
            <div class="actions">
              <TextLink href="/how">How it works</TextLink>
            </div>
          </section>

          <section class="band wished" aria-labelledby="wishes">
            <div class="band-head">
              <h2 id="wishes">Every gift carries a wish</h2>
              <p class="status">{WORKS}</p>
            </div>
            <div class="band-body">
              <p>The giver chooses one of eight. A tree keeps the wishes of the unbroken line of gifts behind it, so a cutting given on again and again arrives carrying several. There is nothing to type and nothing to moderate.</p>
              <ul class="wishes" aria-label="The eight wishes">
                {WISHES.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          </section>

          <Band id="stands" title="Where it stands">
            <p>Today this is a preview computed in your browser. The growth rules run in Gno and in JavaScript and are held to the same test vectors, and the preview’s gifts and wishes follow the contract’s rules. Next comes the upload to the Onyx testnet.</p>
            <div class="actions">
              <TextLink href="/proof">Proof and status</TextLink>
            </div>
          </Band>
        </div>
      </main>
    </>
  );
}
