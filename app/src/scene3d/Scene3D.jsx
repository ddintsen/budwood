// The 3D scene of a screen. The orchard itself is one picture behind every page (engine.js keeps its canvas in a box of
// its own for as long as the page lives); a screen takes it up, says which tree stands in it, where the lens is (its
// shot, shots.js) and what hangs on the wood: paper tags, pick rings, and short notes, each from a point of the tree
// that is projected to the screen after every frame. The tree is turned by dragging or with the "Turn the tree"
// control (a raffia cord with a knot for its thumb). A page with a composed shot (`stage`) uses the first screen's
// level lens; every other screen lets its words decide where the tree stands, as in the flat drawing.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fitTree, placeTags } from '../scene/layout.js';
import { groundBand, measure, phoneNow, reduced } from '../scene/measure.js';
import { motionStore } from '../store.js';
import { stageFor, stageTag } from '../scene/place.js';
import { TagCard } from '../scene/TagCard.jsx';
import { engineFor } from './engine.js';
import { shotOf } from './shots.js';
import { memory } from './growth.js';
import { K } from './geometry.js';

const interactive = 'a,button,input,select,textarea,label,summary,.tag,.sheet,.rings,[role=listbox],[role=option],[data-nodrag],form';
/** Where a tree's name stands: on its trunk, a little over the grass (the tree's own measure). */
const FOOT = [0, 0.5, 0];

/** A young tree stands smaller in the orchard instead of filling the screen. */
function standing(fit, grown, env) {
  const most = (env.H * (env.phone ? 0.5 : 0.64)) / 3.6; // px per world unit
  const ppu = fit.scale / K;
  if (ppu <= most) return fit;
  const scale = most * K;
  const centre = (grown.bounds.minX + grown.bounds.maxX) / 2;
  return { ...fit, scale, x: fit.x + centre * (fit.scale - scale) };
}

/** The flat drawing's coordinates that match the stage at the depth of the trunk. */
const stageFit = (stage) => ({ x: stage.px, groundLine: stage.py + (stage.eye * stage.f) / stage.distance, scale: (stage.f / stage.distance) * K });

/** A point of the cord (a quadratic that sags a little) at t 0..1. */
const onCord = (w, t) => {
  const u = 1 - t;
  return [u * u * 7 + 2 * u * t * (w / 2) + t * t * (w - 7), u * u * 19 + 2 * u * t * 34 + t * t * 19];
};

export default function Scene3D({ grown, silhouette = false, label, name = '', tags = [], notes = [], pick = null, animKey = '', className = '', motion = null, onReady, onFail, onLens, ghost = false, shot = 'about', scrub = false, cord: withCord = null, frame: shape = null }) {
  const set = shotOf(shot, typeof innerWidth === 'number' && phoneNow());
  const stage = !!set.stage;
  const turnable = withCord ?? !stage;
  const boxRef = useRef(null);
  const noteRefs = useRef([]);
  const nameRef = useRef(null);
  const chosenRef = useRef(null);
  const noted = useRef([]);
  const engineRef = useRef(null);
  const tagRefs = useRef([]);
  const twineRefs = useRef([]);
  const ringRefs = useRef({});
  const rangeRef = useRef(null);
  const knotRef = useRef(null);
  const hung = useRef([]);
  const seen = useRef({ grown: null, key: '' });
  const calls = useRef({});
  calls.current = { onReady, onFail, onLens };
  const [view, setView] = useState({ W: 1440, H: 900, fit: null, stage: null, tags: [] });
  const [shown, setShown] = useState(0); // counts trees the engine has put up
  const tagKey = tags.map((t) => `${t.union}|${t.name}|${t.origin}`).join(';');
  const limit = pick ? 24 : 40;
  const cordWidth = view.stage ? Math.round(view.stage.cord.w) : 160;
  const cord = useRef({ w: cordWidth, limit });
  cord.current = { w: cordWidth, limit };

  const knot = (deg) => {
    const { w, limit: most } = cord.current;
    const [x, y] = onCord(w, Math.min(Math.max((deg + most) / (2 * most), 0), 1));
    knotRef.current?.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  };

  // ---- take the engine, give it back. Before the layout below measures the page: an effect run after paint could come
  // later than that measure and leave the engine without a view
  useLayoutEffect(() => {
    let engine;
    try {
      engine = engineFor('main');
    } catch (error) {
      console.warn('3D scene unavailable', error);
      calls.current.onFail?.();
      return undefined;
    }
    engineRef.current = engine;
    const host = {
      onReady: () => calls.current.onReady?.(),
      onLost: () => calls.current.onFail?.(),
      still: shot === 'home', // the first screen already shows its still: the live scene takes over as it stands
      onTree: () => setShown((n) => n + 1),
      onFrame: (cam) => {
        for (const o of hung.current) {
          const p = engine.project(o.anchor);
          if (o.hit) {
            const x = p[0].toFixed(1);
            const y = p[1].toFixed(1);
            o.hit.setAttribute('cx', x);
            o.hit.setAttribute('cy', y);
            o.mark.setAttribute('cx', x);
            o.mark.setAttribute('cy', y);
          } else if (o.fixed) {
            // a tag that has its place on the page: it follows the union part of the way, and the twine always reaches
            const dx = Math.min(Math.max((p[0] - o.rest[0]) * 0.45, o.minX), o.maxX);
            const dy = (p[1] - o.rest[1]) * 0.45;
            o.tag.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
            const hx = o.hole[0] + dx;
            const hy = o.hole[1] + dy;
            o.path.setAttribute('d', `M${p[0].toFixed(1)} ${p[1].toFixed(1)}Q${((p[0] + hx) / 2).toFixed(1)} ${(Math.max(p[1], hy) + 24).toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`);
            o.dot.setAttribute('cx', p[0].toFixed(1));
            o.dot.setAttribute('cy', p[1].toFixed(1));
          } else {
            const dx = (p[0] - o.rest[0]).toFixed(1);
            const dy = (p[1] - o.rest[1]).toFixed(1);
            o.tag.style.translate = `${dx}px ${dy}px`;
            if (o.twine) o.twine.style.transform = `translate(${dx}px, ${dy}px)`;
          }
        }
        // a note stands at its point of the wood, on the side away from the trunk
        for (const n of noted.current) {
          const p = engine.project(n.anchor);
          n.el.style.translate = `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`;
          // the word of a ring stands on the side that has room for it
          if (n.turns) n.el.classList.toggle('left', p[0] > innerWidth - 170);
        }
        calls.current.onLens?.(cam);
        const deg = ((cam.own ?? cam.yaw) * 180) / Math.PI;
        knot(deg);
        const range = rangeRef.current;
        if (range && document.activeElement !== range) {
          const value = String(Math.round(deg));
          if (range.value !== value) range.value = value;
        }
      },
    };
    const rig = engine.rig;
    const touchy = (e) => e.pointerType === 'touch';
    const down = (e) => {
      if (e.button > 0 || e.target.closest?.(interactive) || e.clientY > (boxRef.current?.getBoundingClientRect().bottom ?? 0)) return;
      rig.down(e.clientX, performance.now());
    };
    const move = (e) => {
      rig.move(e.clientX, window.innerWidth, performance.now());
      if (!touchy(e)) rig.point(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    };
    const up = () => rig.up(performance.now());
    const key = (e) => {
      if (e.key.startsWith('Arrow') || e.key === 'Tab') rig.touch(performance.now());
    };
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    engine.attach(boxRef.current, host);
    return () => {
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
      rig.up(performance.now());
      hung.current = [];
      noted.current = [];
      engine.detach(host);
      engineRef.current = null;
    };
  }, []);

  // ---- the shot: the path the scroll walks on this page, and the hour of the place
  useLayoutEffect(() => {
    const engine = engineRef.current;
    if (!engine) return undefined;
    const rig = engine.rig;
    const screens = set.unit === 'screens';
    const walk = () => {
      // the home page counts its flight in screens; any other page walks its path from its top to its end
      const total = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      rig.scroll(screens ? window.scrollY / Math.max(1, window.innerHeight) : Math.min(1, window.scrollY / Math.max(total, window.innerHeight * 0.6)));
    };
    rig.path(set.path);
    walk();
    engine.hour(set.hour);
    engine.casting(set.cast ?? null);
    window.addEventListener('scroll', walk, { passive: true });
    window.addEventListener('resize', walk);
    return () => {
      window.removeEventListener('scroll', walk);
      window.removeEventListener('resize', walk);
    };
  }, [shot]);

  // ---- the tree, and what moves when the chain has changed it
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !grown) return;
    const S = seen.current;
    const same = S.key === animKey && S.grown;
    let plan = null;
    if (!reduced()) {
      if (!same && motion?.kind === 'plant') plan = { mode: 'plant' };
      else if (!same && motion?.kind === 'graft' && motion.graft != null) plan = { mode: 'graft', graft: motion.graft };
      else if (same && S.grown !== grown) plan = { mode: 'grow', prev: memory(S.grown) };
    }
    if (motion?.kind && !same) motionStore.set({ kind: null, tree: 0 });
    if (same && S.grown === grown) return;
    S.grown = grown;
    S.key = animKey;
    engine.show(grown, { plan, key: animKey, scrub }).catch((error) => {
      console.warn('3D tree failed', error);
      calls.current.onFail?.();
    });
  }, [grown, animKey]);

  // ---- layout: where the tree stands on this screen, and where its tags hang
  useLayoutEffect(() => {
    if (!grown) return undefined;
    let frame = 0;
    const root = document.documentElement;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const env = measure(groundBand());
        Object.assign(env, { skyGap: 32, maxSink: env.horizon ? 0 : 420 });
        if (stage) {
          const set = stageFor(env);
          // the page's own things (the card on the table, the cord) are placed from the same numbers
          for (const [name, value] of [['--stage-x', `${set.px}px`], ['--stage-y', `${set.py}px`], ['--stage-s', String(set.s)]]) root.style.setProperty(name, value);
          const placed = tags.map((t, i) => ({ ...t, place: stageTag(set, i, tagRefs.current[i]?.offsetHeight || 60) }));
          engineRef.current?.layout(env, null, grown, { pick: !!pick, stage: set });
          setView({ W: env.W, H: env.H, fit: stageFit(set), stage: set, tags: placed });
          return;
        }
        // a younger stage of a tree is shown at the size of the grown one, so it is seen to grow
        const first = fitTree(shape || grown, env);
        const fit = standing(first, shape || grown, env);
        const sizes = tags.map((_, i) => ({ w: tagRefs.current[i]?.offsetWidth || 200, h: tagRefs.current[i]?.offsetHeight || 60 }));
        const placed = placeTags(grown, tags.map((t) => ({ ...t })), fit, env, sizes);
        engineRef.current?.layout(env, fit, shape || grown, { pick: !!pick });
        setView({ W: env.W, H: env.H, fit, stage: null, tags: placed });
        if (first.sink !== undefined && Math.abs(first.sink - env.sink) > 1) {
          root.style.setProperty('--sink', `${first.sink}px`);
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
      for (const name of ['--stage-x', '--stage-y', '--stage-s']) root.style.removeProperty(name);
    };
  }, [grown, shape, tagKey, !!pick, stage]);

  // ---- someone standing by the tree
  const { fit } = view;
  const rings = useMemo(() => {
    if (!pick || !grown || !fit) return [];
    return grown.segments
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s.wood === 0 && pick.ids.has(s.id) && s.kind !== 'sprout')
      .map(({ s, i }) => ({ id: s.id, gen: s.gen, index: i, x: s.x1 }))
      .sort((a, b) => a.x - b.x);
  }, [pick, grown, fit]);

  // ---- what hangs on the wood: each tag from its union, each ring on its branch
  useEffect(() => {
    const engine = engineRef.current;
    const built = engine?.built;
    if (!engine || !built || !fit || !engine.placed || engine.grown !== grown) return;
    const list = [];
    view.tags.forEach((t, i) => {
      const u = grown.unions[t.union];
      const a = built.anchors[t.union];
      const el = tagRefs.current[i];
      const twine = twineRefs.current[i];
      if (!u || !a || !t.place || !el) return;
      const anchor = [a.x, a.y, a.z];
      if (view.stage) {
        const w = el.offsetWidth || 200;
        const hole = [t.place.left + (view.stage.narrow ? 12 : 16), t.place.top + (el.offsetHeight || 60) / 2];
        list.push({ fixed: true, tag: el, path: twine?.querySelector('path'), dot: twine?.querySelector('circle'), anchor, rest: engine.rest(anchor), hole, minX: 8 - t.place.left, maxX: view.W - 8 - w - t.place.left });
      } else list.push({ tag: el, twine, anchor, rest: [fit.x + u.x * fit.scale, fit.groundLine + u.y * fit.scale] });
    });
    for (const ring of rings) {
      const els = ringRefs.current[ring.id];
      if (els?.hit) list.push({ hit: els.hit, mark: els.mark, anchor: [built.mids[ring.index * 3], built.mids[ring.index * 3 + 1], built.mids[ring.index * 3 + 2]] });
    }
    hung.current = list.filter((o) => !o.fixed || (o.path && o.dot));
    // a note stands at a union of the tree, or at a place of its own in the orchard (`at`: x, height, depth)
    noted.current = notes
      .map((n, i) => ({ el: noteRefs.current[i], a: n.at ?? (built.anchors[n.union] && [built.anchors[n.union].x, built.anchors[n.union].y, built.anchors[n.union].z]) }))
      .filter((n) => n.el && n.a)
      .map((n) => ({ el: n.el, anchor: n.a }));
    // what the page's words are about is said on the tree itself: its name at the foot, the chosen branch at its ring
    if (nameRef.current) noted.current.push({ el: nameRef.current, anchor: FOOT });
    const chosen = pick && rings.find((r) => r.id === pick.selected);
    if (chosenRef.current && chosen) noted.current.push({ el: chosenRef.current, turns: true, anchor: [built.mids[chosen.index * 3], built.mids[chosen.index * 3 + 1], built.mids[chosen.index * 3 + 2]] });
    engine.wake();
  }, [view, rings, shown, notes.length, name, pick?.selected]);

  const size = rings.length > 60 ? 6 : rings.length > 40 ? 8 : 12;
  // a finger covers many rings of a full crown: a tap picks the ring nearest to it (a click with no position, from the keyboard or a test, goes to its own ring)
  const tapNearest = (e) => {
    if (!e.clientX && !e.clientY) return;
    const box = e.currentTarget.ownerSVGElement.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    let best = null;
    let reach = (size + 16) ** 2;
    for (const r of rings) {
      const m = ringRefs.current[r.id]?.mark;
      if (!m) continue;
      const d = (Number(m.getAttribute('cx')) - x) ** 2 + (Number(m.getAttribute('cy')) - y) ** 2;
      if (d < reach) (reach = d), (best = r.id);
    }
    if (best == null) return;
    e.stopPropagation();
    pick.onPick(best);
  };
  const [active, setActive] = useState(null);
  useEffect(() => setActive(pick?.selected ?? null), [pick?.selected, pick?.ids]);
  const move = (dir) => {
    if (!rings.length) return;
    const at = rings.findIndex((r) => r.id === active);
    setActive(rings[(at + dir + rings.length) % rings.length].id);
  };
  const onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') (e.preventDefault(), move(1));
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') (e.preventDefault(), move(-1));
    else if ((e.key === 'Enter' || e.key === ' ') && active != null) (e.preventDefault(), pick.onPick(active));
  };
  const turn = (deg) => {
    engineRef.current?.rig.turnTo(deg, performance.now());
    knot(deg);
  };
  // the first screen's tag is already hanging on the still: it stays; elsewhere tags wait for the scene
  const waiting = ghost && !stage;
  const chosenId = pick && fit && rings.some((r) => r.id === pick.selected) ? pick.selected : null;
  const rope = `M7 19Q${cordWidth / 2} 34 ${cordWidth - 7} 19`;
  const [kx, ky] = onCord(cordWidth, 0.5);

  return (
    <>
      <div ref={boxRef} class={`scene scene3d${ghost ? ' ghost' : ''}${silhouette ? ' silhouette' : ''}${className ? ` ${className}` : ''}`} role="img" aria-label={label} />
      {tags.map((t, i) => {
        const p = view.tags[i]?.place;
        return (
          <TagCard
            key={t.name + i}
            tag={t}
            hold={(el) => (tagRefs.current[i] = el)}
            class={`tag${p?.holeRight ? ' hole-right' : ''}${stage ? ' hung' : ''}${waiting ? ' ghost' : ''}`}
            style={p ? { left: `${p.left}px`, top: `${p.top}px` } : { visibility: 'hidden' }}
          />
        );
      })}
      {notes.length > 0 && (
        <ul class={`notes${ghost ? ' ghost' : ''}`} aria-hidden="true">
          {notes.map((n, i) => (
            <li key={n.text} ref={(el) => (noteRefs.current[i] = el)} class={n.left ? 'left' : undefined}>
              <span>{n.text}</span>
            </li>
          ))}
        </ul>
      )}
      {(name || chosenId != null) && !stage && (
        <div class={`notes caps${ghost ? ' ghost' : ''}`} aria-hidden="true">
          {name && (
            <p ref={nameRef} class="cap-name">
              <span>{name}</span>
            </p>
          )}
          {chosenId != null && (
            <p ref={chosenRef} key={chosenId}>
              <span>Branch {chosenId}</span>
            </p>
          )}
        </div>
      )}
      <svg class={`twine${waiting ? ' ghost' : ''}`} aria-hidden="true" focusable="false">
        {view.tags.map((t, i) =>
          t.place ? (
            <g key={i} ref={(el) => (twineRefs.current[i] = el)}>
              <path d={t.place.d || undefined} />
              <circle cx={t.place.kx} cy={t.place.ky} r="3" />
            </g>
          ) : null,
        )}
      </svg>
      {pick && fit && !ghost && (
        <svg class="rings3d">
          <g
            class="rings"
            role="listbox"
            tabIndex={0}
            aria-label={pick.label}
            aria-activedescendant={active != null ? `ring-${active}` : undefined}
            onKeyDown={onKey}
            onClickCapture={tapNearest}
            onFocus={() => active == null && rings.length && setActive(rings[0].id)}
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
                <circle class="hit" cx="-99" cy="-99" r={size + 6} ref={(el) => ((ringRefs.current[r.id] ||= {}).hit = el)} />
                <circle class="mark" cx="-99" cy="-99" r={size} ref={(el) => ((ringRefs.current[r.id] ||= {}).mark = el)} />
              </g>
            ))}
          </g>
        </svg>
      )}
      {turnable && <label class={`turn${stage ? ' staged' : ''}${ghost ? ' ghost' : ''}`} data-nodrag style={view.stage ? { left: `${view.stage.cord.x}px`, top: `${view.stage.cord.y - 22}px` } : undefined}>
        <span class="cord" style={{ width: `${cordWidth}px` }}>
          <svg viewBox={`0 0 ${cordWidth} 44`} width={cordWidth} height="44" aria-hidden="true" focusable="false">
            <path class="rope" d={rope} />
            <g ref={knotRef} transform={`translate(${kx} ${ky})`}>
              <rect class="knot" x="-5.5" y="-5.5" width="11" height="11" transform="rotate(45)" />
            </g>
          </svg>
          <input ref={rangeRef} type="range" min={-limit} max={limit} step="2" defaultValue="0" onInput={(e) => turn(Number(e.currentTarget.value))} />
        </span>
        <span class="word">Turn the tree</span>
      </label>}
    </>
  );
}
