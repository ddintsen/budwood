// The keepers of the orchard: gnomes, since this is Gno.land. Each is a small figure made from plain turned and rounded
// forms (a slumped felt hood down to the nose, a beard, a bell of a coat, an apron with the grafting knife and a hank of
// raffia, boots), lit by the scene's own lights, throwing a shadow on its ground. A gnome takes a pose (POSES) and
// breathes; the cast of a page (SCENES) says who stands where at each part of its path. Nothing is downloaded.
import { CapsuleGeometry, Color, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { shadowMaterial } from './table.js';
import { LAYER } from './pipeline.js';

const lathe = (points, segments = 40, from = Math.PI, length = Math.PI * 2) =>
  new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), segments, from, length);

/** After a turned form is reshaped its seam is closed again: the first and the last column share their normals. */
function seal(geometry, rows, segments) {
  geometry.computeVertexNormals();
  const n = geometry.attributes.normal;
  for (let j = 0; j < rows; j++) {
    const a = j;
    const b = segments * rows + j;
    const x = n.getX(a) + n.getX(b);
    const y = n.getY(a) + n.getY(b);
    const z = n.getZ(a) + n.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l);
    n.setXYZ(b, x / l, y / l, z / l);
  }
  return geometry;
}

/** The hood: a tall felt cone whose point has slumped over backward. */
function hoodGeometry() {
  const profile = [[0.268, 0], [0.276, 0.03], [0.256, 0.07], [0.222, 0.17], [0.172, 0.35], [0.122, 0.55], [0.078, 0.73], [0.042, 0.87], [0.016, 0.96], [0, 0.985]];
  const segments = 44;
  const g = lathe(profile, segments);
  const p = g.attributes.position;
  const from = 0.26;
  const top = 0.985;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y <= from) continue;
    const a = -1.25 * ((y - from) / (top - from)) ** 1.5; // backward, more the higher
    const dy = y - from;
    const z = p.getZ(i);
    p.setY(i, from + dy * Math.cos(a) - z * Math.sin(a));
    p.setZ(i, dy * Math.sin(a) + z * Math.cos(a));
  }
  return seal(g, profile.length, segments);
}

/** The beard: a full drop that comes to a point, its locks cut in as waves. */
function beardGeometry() {
  const profile = [[0, -0.52], [0.05, -0.485], [0.125, -0.37], [0.195, -0.215], [0.236, -0.08], [0.23, 0.02], [0.178, 0.085], [0, 0.105]];
  const segments = 48;
  const g = lathe(profile, segments);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-5) continue;
    const phi = Math.atan2(x, z);
    const low = Math.min(1, Math.max(0, (0.06 - y) / 0.5)); // the locks part toward the point
    const k = 1 + (0.05 + 0.07 * low) * Math.sin(phi * 9 + y * 13) + 0.03 * Math.sin(phi * 4 - y * 7);
    p.setX(i, x * k);
    p.setZ(i, z * k * 0.72);
  }
  return seal(g, profile.length, segments);
}

let SHARED = null;
/** The forms every gnome is made of, built once. */
function forms() {
  if (SHARED) return SHARED;
  const upper = new CapsuleGeometry(0.078, 0.2, 6, 16).translate(0, -0.1, 0);
  const fore = new CapsuleGeometry(0.084, 0.17, 6, 16).translate(0, -0.085, 0);
  SHARED = {
    coat: lathe([[0, 0.07], [0.33, 0.07], [0.368, 0.13], [0.354, 0.3], [0.304, 0.55], [0.244, 0.78], [0.196, 0.94], [0.13, 1.02], [0, 1.05]], 44),
    hem: new TorusGeometry(0.356, 0.026, 10, 44).rotateX(Math.PI / 2),
    apron: lathe([[0.372, 0.17], [0.362, 0.3], [0.313, 0.55], [0.262, 0.74]], 18, -0.62, 1.24),
    belt: new TorusGeometry(0.275, 0.022, 10, 40).rotateX(Math.PI / 2),
    buckle: new CylinderGeometry(0.034, 0.034, 0.014, 6).rotateX(Math.PI / 2),
    raffia: new TorusGeometry(0.062, 0.017, 8, 20),
    knife: new CapsuleGeometry(0.02, 0.11, 4, 10),
    boot: new SphereGeometry(0.165, 22, 16).scale(1, 0.66, 1.55),
    head: new SphereGeometry(0.2, 26, 20),
    nose: new SphereGeometry(0.086, 20, 16).scale(1, 0.94, 1.08),
    whisker: new SphereGeometry(0.075, 18, 14).scale(1.75, 0.6, 0.8),
    beard: beardGeometry(),
    hood: hoodGeometry(),
    brim: new TorusGeometry(0.27, 0.03, 10, 44).rotateX(Math.PI / 2),
    upper,
    fore,
    cuff: new TorusGeometry(0.086, 0.02, 8, 22).rotateX(Math.PI / 2),
    hand: new SphereGeometry(0.086, 18, 14),
    twig: new CylinderGeometry(0.011, 0.02, 0.56, 7).translate(0, 0.2, 0),
    bud: new SphereGeometry(0.062, 12, 10),
    leaf: new SphereGeometry(0.05, 10, 8).scale(0.6, 0.22, 1.5),
    shade: new PlaneGeometry(1.5, 1.2).rotateX(-Math.PI / 2),
  };
  return SHARED;
}

const HOODS = { moss: '#587a30', madder: '#b8402f', ochre: '#cf9630', slate: '#3f5f8e', plum: '#7d4672' };
const cloth = (colour, o = {}) => new MeshStandardMaterial({ color: new Color(colour), roughness: 0.92, metalness: 0, fog: false, ...o });

let WEAR = null;
/** What every gnome wears alike. */
function wear() {
  WEAR ??= {
    coat: cloth('#1c4e5c'),
    apron: cloth('#7a5433', { side: DoubleSide }),
    leather: cloth('#4a2f20', { roughness: 0.7 }),
    brass: new MeshStandardMaterial({ color: new Color('#a8843f'), metalness: 0.8, roughness: 0.4, fog: false }),
    raffia: cloth('#e9d59c'),
    skin: cloth('#e3a586', { roughness: 0.78 }),
    nose: cloth('#e58f79', { roughness: 0.7 }),
    beard: cloth('#efece4', { roughness: 1 }),
    wood: cloth('#4b352c'),
    petal: cloth('#f08aad', { roughness: 0.8 }),
    leaf: cloth('#8fb63f', { roughness: 0.8 }),
  };
  return WEAR;
}

/**
 * What a pose says. lean and roll: the body tips forward and to its side; sit: how far it has sunk to the ground;
 * head: [nod (down is positive), turn, tilt]; arms a (its right) and b (its left): [raise forward, out to the side,
 * bend at the elbow]; boots: [forward, lift, toes up] each. Angles in radians.
 */
const POSES = {
  stand: { lean: -0.05, head: [-0.34, 0.3, 0.04], a: [0.18, 0.2, 0.3], b: [0.5, 0.12, 1.25], boots: [[0.02, 0, 0], [0.05, 0, 0]] },
  sleep: { lean: -0.2, sit: 0.36, head: [0.5, -0.18, 0.1], a: [0.62, 0.02, 1.5], b: [0.56, 0.02, 1.62], boots: [[0.36, 0.05, 1.05], [0.4, 0.05, 0.95]] },
  walk: { lean: 0.1, head: [-0.05, 0.12, 0], a: [0.5, 0.16, 0.55], b: [-0.36, 0.14, 0.3], boots: [[0.17, 0.02, 0.2], [-0.12, 0.06, -0.3]] },
  give: { lean: 0.12, head: [-0.2, 0, 0.03], a: [0.2, 0.22, 0.35], b: [1.18, 0.05, 0.32], boots: [[-0.06, 0, 0], [0.12, 0, 0]] },
  take: { lean: 0.08, head: [-0.3, 0, -0.03], a: [1.02, 0.02, 0.55], b: [0.96, 0.02, 0.6], boots: [[0.1, 0, 0], [-0.04, 0, 0]] },
  reach: { lean: -0.1, rise: 0.05, head: [-0.56, 0.1, 0], a: [0.12, 0.26, 0.3], b: [2.7, 0.16, 0.14], boots: [[0.03, 0, 0], [0.06, 0.03, -0.25]] },
};

/** One gnome. hood: its colour; carries: a cutting in its left hand. Returns { group, pose(name), tick(t) }. */
export function figure({ hood = 'moss', carries = false, seed = 0 } = {}) {
  const G = forms();
  const W = wear();
  const felt = cloth(HOODS[hood] ?? hood);
  const group = new Group();
  const body = new Group();
  const put = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const m = new Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const shade = new Mesh(G.shade, shadowMaterial(0.62));
  shade.position.y = 0.02;
  shade.renderOrder = 2;
  group.add(shade, body);

  const boots = [put(group, G.boot, W.leather, -0.17, 0.105, 0.1), put(group, G.boot, W.leather, 0.17, 0.105, 0.1)];
  put(body, G.coat, W.coat);
  put(body, G.hem, W.coat, 0, 0.115, 0);
  put(body, G.apron, W.apron);
  put(body, G.belt, W.leather, 0, 0.665, 0);
  put(body, G.buckle, W.brass, 0, 0.665, 0.296);
  const hank = put(body, G.raffia, W.raffia, -0.19, 0.585, 0.262);
  hank.rotation.set(0.2, -0.6, 0);
  const knife = put(body, G.knife, W.wood, 0.2, 0.6, 0.262);
  knife.rotation.set(0.12, 0, -0.28);

  const head = new Group();
  head.position.set(0, 1.13, 0.01);
  body.add(head);
  put(head, G.head, W.skin);
  put(head, G.nose, W.nose, 0, -0.045, 0.205);
  for (const side of [-1, 1]) {
    const w = put(head, G.whisker, W.beard, side * 0.095, -0.118, 0.178);
    w.rotation.set(0.1, side * 0.42, side * -0.34);
  }
  const beard = put(head, G.beard, W.beard, 0, -0.12, 0.13);
  beard.rotation.x = -0.27;
  const hat = new Group();
  hat.position.set(0, 0.015, -0.005);
  hat.rotation.x = 0.13;
  head.add(hat);
  put(hat, G.hood, felt);
  put(hat, G.brim, felt, 0, 0.012, 0);

  const arm = (side) => {
    const shoulder = new Group();
    shoulder.position.set(side * 0.2, 0.925, 0.02);
    body.add(shoulder);
    put(shoulder, G.upper, W.coat);
    const elbow = new Group();
    elbow.position.y = -0.2;
    shoulder.add(elbow);
    put(elbow, G.fore, W.coat);
    put(elbow, G.cuff, W.coat, 0, -0.19, 0);
    const hand = new Group();
    hand.position.y = -0.245;
    elbow.add(hand);
    put(hand, G.hand, W.skin);
    return { side, shoulder, elbow, hand };
  };
  const arms = { a: arm(-1), b: arm(1) };

  if (carries) {
    const twig = new Group();
    twig.rotation.set(1.2, 0, 0.1);
    arms.b.hand.add(twig);
    put(twig, G.twig, W.wood);
    for (const [x, y, z, s] of [[0, 0.5, 0, 1.25], [0.05, 0.41, 0.03, 1], [-0.045, 0.34, -0.02, 0.9], [0.02, 0.45, -0.05, 0.85]]) put(twig, G.bud, W.petal, x, y, z).scale.setScalar(s);
    for (const [x, y, z, r] of [[0.07, 0.26, 0, 0.9], [-0.07, 0.18, 0.02, -1.1]]) put(twig, G.leaf, W.leaf, x, y, z).rotation.set(0.4, r, 0.3);
  }

  let now = POSES.stand;
  let sleeping = false;

  function pose(name) {
    const p = POSES[name] ?? POSES.stand;
    now = p;
    sleeping = name === 'sleep';
    body.position.y = (p.rise ?? 0) - (p.sit ?? 0);
    body.rotation.set(p.lean ?? 0, 0, p.roll ?? 0);
    for (const key of ['a', 'b']) {
      const [raise, out, bend] = p[key];
      const { side, shoulder, elbow } = arms[key];
      shoulder.rotation.set(-raise, 0, side * (0.2 + out));
      elbow.rotation.set(-bend, 0, 0);
    }
    p.boots.forEach(([fwd, lift, toes], i) => {
      boots[i].position.set(i ? 0.17 : -0.17, 0.105 + lift, 0.1 + fwd);
      boots[i].rotation.set(-toes, i ? -0.16 : 0.16, 0);
    });
    shade.scale.set(sleeping ? 1.25 : 1, 1, sleeping ? 1.5 : 1);
    shade.position.z = sleeping ? 0.2 : 0.05;
    tick(0);
  }

  /** t in seconds: the figure breathes, and its head and arms are never quite still. */
  function tick(t) {
    const slow = sleeping ? 0.62 : 1;
    const breath = Math.sin(t * 1.55 * slow + seed * 2.1);
    body.scale.set(1 + 0.008 * breath, 1 + (sleeping ? 0.02 : 0.011) * breath, 1 + 0.012 * breath);
    const [nod, turn, tilt] = now.head;
    head.rotation.set(nod + (sleeping ? 0.035 : 0.02) * breath, turn + (sleeping ? 0 : 0.09 * Math.sin(t * 0.42 + seed)), tilt + 0.02 * Math.sin(t * 0.3 + seed * 3));
    for (const key of ['a', 'b']) {
      const { shoulder } = arms[key];
      shoulder.rotation.x = -now[key][0] - 0.022 * breath;
    }
  }

  pose('stand');
  return {
    group,
    pose,
    tick,
    layer(n) {
      group.traverse((o) => o.layers.set(n));
    },
  };
}

/**
 * Who stands where. A keeper is placed from the lantern, in the lens's own space, so it keeps its place beside it as
 * the lens goes round: by [right, toward the lens], face (0 looks at the lens, positive turns toward the tree).
 * The others stand on spots of the orchard: at [x, z] from the trunk, turn (0 looks down the orchard at the lens).
 */
const SCENES = {
  keeper: [{ who: 'keeper', pose: 'stand', by: [-1.55, 0.55], face: 0.42 }],
  away: [
    { who: 'keeper', pose: 'sleep', by: [-1.5, 0.7], face: 0.3 },
    { who: 'walker', pose: 'walk', at: [3.6, -27], turn: 0.75, far: true },
    { who: 'second', pose: 'walk', at: [12.4, -50], turn: -0.5, far: true },
  ],
  // the giver and the taker rise only for their own chapter: in the wide view of the grown tree they stood in the way
  pass: [
    { who: 'keeper', pose: 'sleep', by: [-1.5, 0.7], face: 0.3 },
    { who: 'giver', pose: 'give', at: [11, 18.95], turn: Math.PI - 0.08 },
    { who: 'taker', pose: 'take', at: [11.15, 17.05], turn: 0.1 },
    { who: 'walker', pose: 'walk', at: [3.6, -27], turn: 0.75, far: true },
    { who: 'second', pose: 'walk', at: [12.4, -50], turn: -0.5, far: true },
  ],
  wishes: [{ who: 'keeper', pose: 'reach', by: [-1.6, 0.5], face: 0.85 }],
};

/** The cast of the orchard: every gnome there is, made once; `play` sets a scene, `place` puts it in the frame. */
export function createCast({ calm = false } = {}) {
  const group = new Group();
  const who = {
    keeper: figure({ hood: 'moss', seed: 1 }),
    giver: figure({ hood: 'madder', carries: true, seed: 2 }),
    taker: figure({ hood: 'ochre', seed: 3 }),
    walker: figure({ hood: 'slate', carries: true, seed: 4 }),
    second: figure({ hood: 'plum', carries: true, seed: 5 }),
  };
  const SIZE = { keeper: 1.5, giver: 1.46, taker: 1.36, walker: 1.55, second: 1.42 };
  // how far each has come up out of the grass (0 gone, 1 standing): a gnome arrives and leaves in a moment, not in a cut
  const up = Object.fromEntries(Object.keys(who).map((k) => [k, 0]));
  for (const f of Object.values(who)) {
    f.group.visible = false;
    group.add(f.group);
  }
  let scene = null;
  let roles = [];
  let last = 0;

  function play(name) {
    if (name === scene) return false;
    scene = name;
    roles = SCENES[name] ?? [];
    for (const r of roles) {
      const f = who[r.who];
      f.pose(r.pose);
      f.layer(r.far ? LAYER.far : LAYER.main);
      if (r.at) {
        f.group.position.set(r.at[0], 0, r.at[1]);
        f.group.rotation.y = r.turn ?? 0;
      }
    }
    return true;
  }

  /** lamp: where the lantern stands [x, z] (null: no lantern in this view), yaw: the lens's turn, t: seconds. */
  function place(lamp, yaw, t) {
    const dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    let moving = false;
    for (const [name, f] of Object.entries(who)) {
      const r = roles.find((x) => x.who === name);
      const want = r && (!r.by || lamp) ? 1 : 0;
      if (r?.by && lamp) {
        f.group.position.set(lamp[0] + r.by[0] * cos + r.by[1] * sin, 0, lamp[1] - r.by[0] * sin + r.by[1] * cos);
        f.group.rotation.y = yaw + r.face;
      }
      if (up[name] !== want) {
        up[name] = calm || !dt ? want : want > up[name] ? Math.min(1, up[name] + dt / 0.42) : Math.max(0, up[name] - dt / 0.26);
        moving = true;
      }
      const k = up[name];
      f.group.visible = k > 0.001;
      if (!f.group.visible) continue;
      const e = 1 - (1 - k) ** 3;
      f.group.scale.set(SIZE[name] * (0.7 + 0.3 * e), SIZE[name] * e, SIZE[name] * (0.7 + 0.3 * e));
      f.tick(t);
    }
    return moving;
  }

  return {
    group,
    play,
    place,
    get scene() {
      return scene;
    },
    /** Who is out, and how far up (for the checks). */
    state: () => ({ scene, up: { ...up } }),
    dispose() {
      group.traverse((o) => o.material?.dispose?.());
    },
  };
}
