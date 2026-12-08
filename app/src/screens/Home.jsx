// The first screen is the key frame: the sample tree on the composed stage. Below it, on the ground, what the orchard is.
import { useRef } from 'preact/hooks';
import { useFit } from '../fit.js';
import { Scene } from '../scene/Scene.jsx';
import { Link } from '../router.jsx';
import { growTree, SAMPLE } from '../trees.js';
import { useTitle } from './common.jsx';
import { Figure, TextLink } from './parts.jsx';
import { Strip } from '../ui.jsx';
import { WISHES } from '../wishes.js';

const { grown } = growTree(SAMPLE, 0);
const SAY = 'A cutting you give away keeps growing in someone else’s hands.'.split(' ');
const TAGS = [{ union: 0, name: 'Crimson graft', origin: 'From sample tree 4021, bound in generation 3', short: 'Sample tree 4021' }];

/** The three ways wood moves: a picture and a name each; what they do is on How it works. */
const WAYS = [
  { id: 'grafted', title: 'Cut and graft', to: '/how#graft' },
  { id: 'founder-5', title: 'Leave a cutting', to: '/how#leave' },
  { id: 'young', title: 'Accept a cutting', to: '/how#accept' },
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
              </div>
            </div>
          </section>

          <ul class="ways" aria-label="Three ways wood moves">
            {WAYS.map((w) => (
              <li key={w.id}>
                <Link href={w.to}>
                  <Figure id={w.id} caption={false} />
                  <h3>{w.title}</h3>
                </Link>
              </li>
            ))}
          </ul>

          <section class="band wished" aria-labelledby="wishes">
            <div class="band-head">
              <h2 id="wishes">Every gift carries a wish</h2>
            </div>
            <div class="band-body">
              <ul class="wishes" aria-label="The eight wishes">
                {WISHES.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
