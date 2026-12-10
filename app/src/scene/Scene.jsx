// The sky is the page and the tree is the interface: a full-bleed scene with the tree standing in it,
// tags hanging from its unions and, when a branch is to be picked, a ring on every branch that can be.
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { bez, treeMarkup } from '../rules.js';
import { motionStore, useStore } from '../store.js';
import { fitTree, placeTags } from './layout.js';
import { groundBand, measure, reduced } from './measure.js';
import { animatedStage } from './stage.js';
import { Distance } from './Distance.jsx';
import { Still } from './Still.jsx';
import { loseWorld, worldStore } from '../world.js';
import { arrive, lifting } from '../arrival.js';
import { preload3D } from '../scene3d/preload.js';
import { shotOf } from '../scene3d/shots.js';

/**
 * The markup of the tree and the motion that goes with it. Things move when the chain changes something: a planted
 * tree grows from the ground, a bound cutting seats, is wound and tagged (the motion flag the wallet sets when
 * the transaction confirms), and wood that is new or longer than a moment ago grows on. A page load is still.
 * While a motion plays the markup is held, so the next block cannot cut it short.
 */
function useStage(grown, animKey, motion) {
  const ref = useRef({ grown: null, key: '', html: '', until: 0, timer: 0, plan: null, tagDelay: 0, consume: false });
  const [, tick] = useReducer((x) => x + 1, 0);
  const S = ref.current;
  useEffect(() => () => clearTimeout(S.timer), []);
  useEffect(() => {
    if (S.consume) {
      S.consume = false;
      motionStore.set({ kind: null, tree: 0 });
    }
  });
  if (grown && (S.grown !== grown || S.key !== animKey)) {
    const now = Date.now();
    const same = S.key === animKey && S.grown;
    if (same && now < S.until) {
      clearTimeout(S.timer);
      S.timer = setTimeout(tick, S.until - now + 40);
    } else {
      let plan = null;
      if (!reduced()) {
        if (!same && motion?.kind === 'plant') plan = { mode: 'plant' };
        else if (!same && motion?.kind === 'graft' && motion.graft != null) plan = { mode: 'graft', graft: motion.graft };
        else if (same) plan = { mode: 'grow', prev: S.grown };
      }
      if (motion?.kind && !same) S.consume = true;
      const out = plan ? animatedStage(grown, plan) : null;
      S.html = out && out.total > 0 ? out.html : treeMarkup(grown);
      S.plan = out && out.total > 0 ? plan : null;
      S.tagDelay = out?.tagDelay ?? 0;
      S.until = out && out.total > 0 && plan.mode !== 'grow' ? now + out.total + 100 : 0;
      S.grown = grown;
      S.key = animKey;
    }
  }
  return S;
}

function FlatScene({ grown, silhouette = false, label, tags = [], pick = null, animKey = '', className = '', motion = null, deep = false, frame: shape = null }) {
  const stage = useStage(grown, animKey, motion);
  const [view, setView] = useState({ W: 1440, H: 900, phone: false, fit: null, tags: [] });
  const tagRefs = useRef([]);
  const tagKey = tags.map((t) => `${t.union}|${t.name}|${t.origin}`).join(';');

  useLayoutEffect(() => {
    if (!grown) return undefined;
    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const env = measure(deep ? groundBand() : undefined);
        if (deep || env.room) Object.assign(env, { skyGap: 32, maxSink: env.room ? 0 : 420 });
        const fit = fitTree(shape || grown, env);
        const sizes = tags.map((_, i) => ({ w: tagRefs.current[i]?.offsetWidth || 200, h: tagRefs.current[i]?.offsetHeight || 60 }));
        const placed = placeTags(grown, tags.map((t) => ({ ...t })), fit, env, sizes);
        setView({ W: env.W, H: env.H, phone: env.phone, fit, tags: placed });
        // on a phone the words come down toward a short tree: set it, and measure again with the words in place
        if (fit.sink !== undefined && Math.abs(fit.sink - env.sink) > 1) {
          document.documentElement.style.setProperty('--sink', `${fit.sink}px`);
          run();
        }
      });
    };
    run();
    window.addEventListener('resize', run);
    document.fonts?.ready.then(run);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(run) : null;
    const main = document.querySelector('main');
    if (ro && main) ro.observe(main);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', run);
      ro?.disconnect();
    };
  }, [grown, shape, tagKey]);

  const { fit } = view;
  const rings = useMemo(() => {
    if (!pick || !grown || !fit) return [];
    return grown.segments
      .filter((s) => s.wood === 0 && pick.ids.has(s.id) && s.kind !== 'sprout')
      .map((s) => {
        const [mx, my] = bez(s, 520);
        return { id: s.id, gen: s.gen, cx: fit.x + mx * fit.scale, cy: fit.groundLine + my * fit.scale };
      });
  }, [pick, grown, fit]);

  const size = rings.length > 40 ? 8 : 12; // fewer rings, larger marks
  const [active, setActive] = useState(null);
  useEffect(() => setActive(pick?.selected ?? null), [pick?.selected, pick?.ids]);
  const move = (dir) => {
    if (!rings.length) return;
    const order = [...rings].sort((a, b) => a.cx - b.cx || a.cy - b.cy);
    const at = order.findIndex((r) => r.id === active);
    const next = order[(at + dir + order.length) % order.length] ?? order[0];
    setActive(next.id);
  };
  const onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') (e.preventDefault(), move(1));
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') (e.preventDefault(), move(-1));
    else if ((e.key === 'Enter' || e.key === ' ') && active != null) (e.preventDefault(), pick.onPick(active));
  };
  const activeRing = rings.find((r) => r.id === active);

  return (
    <>
      <div class={`scene${silhouette ? ' silhouette' : ''}${className ? ` ${className}` : ''}`}>
        <svg id="tree" role="img" aria-label={label} viewBox={`0 0 ${view.W} ${view.H}`} preserveAspectRatio="xMinYMin meet">
          <Distance W={view.W} groundLine={fit?.groundLine ?? view.H - (view.phone ? 144 : 56)} phone={view.phone} />
          {grown && fit && (
            <g transform={`translate(${fit.x.toFixed(1)} ${fit.groundLine}) scale(${fit.scale.toFixed(5)})`}>
              <g key={animKey} class={stage.plan?.mode === 'plant' || stage.plan?.mode === 'graft' ? 'intro' : 'arrive'} dangerouslySetInnerHTML={{ __html: stage.html }} />
            </g>
          )}
          {pick && fit && (
            <g
              class="rings"
              role="listbox"
              tabIndex={0}
              aria-label={pick.label}
              aria-activedescendant={activeRing ? `ring-${activeRing.id}` : undefined}
              onKeyDown={onKey}
              onFocus={() => active == null && rings.length && setActive([...rings].sort((a, b) => a.cx - b.cx)[0].id)}
            >
              {rings.map((r) => (
                <g
                  key={r.id}
                  id={`ring-${r.id}`}
                  role="option"
                  aria-selected={pick.selected === r.id}
                  aria-label={`Branch ${r.id}, generation ${r.gen}`}
                  class={`ring${pick.selected === r.id ? ' chosen' : ''}${active === r.id ? ' current' : ''}`}
                  onClick={() => pick.onPick(r.id)}
                >
                  <circle class="hit" cx={r.cx} cy={r.cy} r={size + 6} />
                  <circle class="mark" cx={r.cx} cy={r.cy} r={size} />
                </g>
              ))}
            </g>
          )}
        </svg>
      </div>
      {tags.map((t, i) => {
        const p = view.tags[i]?.place;
        const fresh = stage.plan?.mode === 'graft' && grown?.unions[t.union]?.graft === stage.plan.graft;
        return (
          <aside
            key={t.name + i}
            ref={(el) => (tagRefs.current[i] = el)}
            class={`tag${p?.holeRight ? ' hole-right' : ''}${fresh ? ' swing' : ''}`}
            style={p ? { left: `${p.left}px`, top: `${p.top}px`, '--d': `${stage.tagDelay}ms` } : { visibility: 'hidden' }}
          >
            <h2>{t.name}</h2>
            <p>
              <span class="wide">{t.origin}</span>
              <span class="narrow">{t.short ?? t.origin}</span>
            </p>
          </aside>
        );
      })}
      <svg class="twine" aria-hidden="true" focusable="false">
        {view.tags.map((t, i) =>
          t.place ? (
            <g key={i} class={stage.plan?.mode === 'graft' && grown?.unions[t.union]?.graft === stage.plan.graft ? 'fresh' : undefined} style={{ '--d': `${stage.tagDelay}ms` }}>
              <path d={t.place.d} />
              <circle cx={t.place.kx} cy={t.place.ky} r="3" />
            </g>
          ) : null,
        )}
      </svg>
    </>
  );
}

let loaded = null; // the 3D scene, once its code has arrived
let warm = false; // it has drawn at least once, so a new screen need not stand a flat drawing in for it

/**
 * The scene of a screen: the three.js scene when the browser has WebGL (loaded after the first paint; the flat
 * drawing stands in until the first frame is ready and then cross-fades), the flat drawing otherwise. The composed
 * first screen has a still of its own scene, which stands in the same way and stays where there is no 3D.
 */
export function Scene(props) {
  const { gl } = useStore(worldStore);
  const home = props.shot === 'home';
  const staged = !!shotOf(props.shot).stage;
  const [mod, setMod] = useState(() => loaded);
  const [ready, setReady] = useState(() => warm);
  const [flatGone, setFlatGone] = useState(() => warm);
  useEffect(() => {
    if (!gl || mod) return undefined;
    // the code may have arrived for another screen between this one's first drawing and now: take it
    if (loaded) {
      setMod(() => loaded);
      return undefined;
    }
    let live = true;
    // the composed first screen builds once its still is being shown
    Promise.all([preload3D(), home ? lifting : null]).then(
      ([component]) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            loaded = component;
            if (live) setMod(() => component);
          }),
        ),
      () => live && loseWorld(),
    );
    return () => {
      live = false;
    };
  }, [gl, mod]);
  useEffect(() => {
    if (!ready) return undefined;
    const t = setTimeout(() => setFlatGone(true), 380);
    return () => clearTimeout(t);
  }, [ready]);
  useEffect(() => () => document.documentElement.style.removeProperty('--sink'), []);
  const Three = gl ? mod : null;
  // the composed first screen waits on its own sky: a flat tree standing elsewhere would jump when the scene arrives
  return (
    <>
      {/* a page whose words decide where the tree stands draws it flat until the orchard is there, or for good */}
      {!staged && !(gl && flatGone) && <FlatScene {...props} pick={gl ? null : props.pick} deep />}
      {/* the first screen shows a still of its own scene while that scene is built, or for good */}
      {home && !(gl && flatGone) && <Still tags={Three ? null : props.tags} onShown={arrive} />}
      {Three && (
        <Three
          {...props}
          ghost={!ready}
          onReady={() => {
            warm = true;
            setReady(true);
            arrive();
          }}
          onFail={() => {
            warm = false;
            loseWorld();
            arrive();
          }}
        />
      )}
    </>
  );
}
