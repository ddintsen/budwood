// The first screen is the key frame: the sample tree on the composed stage. Below it, on the ground, what the orchard is.
import { useRef } from 'preact/hooks';
import { useFit } from '../fit.js';
import { Scene } from '../scene/Scene.jsx';
import { Link } from '../router.jsx';
import { FounderRow, Statement, Steps, WishTree } from './nursery.jsx';
import { growTree, SAMPLE } from '../trees.js';
import { useTitle } from './common.jsx';
import { Strip } from '../ui.jsx';

const { grown } = growTree(SAMPLE, 0);
const TAGS = [{ union: 0, name: 'Crimson graft', origin: 'From sample tree 4021, bound in generation 3', short: 'Sample tree 4021' }];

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
          <Statement />
          <Steps />
          <WishTree />
          <FounderRow />
        </div>
      </main>
    </>
  );
}
