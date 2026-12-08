// The tree as three.js objects: one mesh of bark, one of raffia, one of cut wood, and instanced flowers, buds and
// leaves. Each casts and receives the sun's shadow with the same motion it is drawn with.
import { Group, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, InstancedBufferAttribute, SRGBColorSpace } from 'three';
import { flowerMesh, budMesh, leafMesh } from './flora.js';
import { barkMaterial, fibreMaterial, petalMaterial, budMaterial, leafMaterial } from './materials.js';
import { barkMaps, fibreMaps } from './textures.js';
import { LOOK } from './look.js';

const attr = (a, n) => new BufferAttribute(a, n);

/** How finely the tree is made, and how many flowers, buds and leaves one point of the data becomes. */
export const treeQuality = (phone) =>
  phone ? { per: 5, fine: 0.72, counts: { open: 3, buds: 1, leaves: 3, scale: 1.12 } } : { per: 7.5, fine: 1, counts: { open: 7, buds: 1, leaves: 5, scale: 1 } };

function solid(a, colourName) {
  const g = new BufferGeometry();
  g.setAttribute('position', attr(a.position, 3));
  g.setAttribute('normal', attr(a.normal, 3));
  g.setAttribute('uv', attr(a.uv, 2));
  g.setAttribute(colourName, attr(a.color, 3));
  g.setAttribute('aCentre', attr(a.centre, 3));
  g.setAttribute('aGrow', attr(a.grow, 2));
  g.setIndex(attr(a.index, 1));
  return g;
}

/** An instanced part: one mesh drawn at every place in `at`. */
export function parts(mesh, at, { material, depth }) {
  if (!at.count) return null;
  const g = new BufferGeometry();
  g.setAttribute('position', attr(mesh.position, 3));
  g.setAttribute('normal', attr(mesh.normal, 3));
  g.setAttribute('aPart', attr(mesh.part, 3));
  g.setIndex(attr(mesh.index, 1));
  g.setAttribute('aBase', new InstancedBufferAttribute(at.base, 3));
  g.setAttribute('aHeart', new InstancedBufferAttribute(at.heart, 3));
  g.setAttribute('aStart', new InstancedBufferAttribute(at.start, 1));
  g.setAttribute('aPhase', new InstancedBufferAttribute(at.phase, 1));
  g.setAttribute('aShade', new InstancedBufferAttribute(at.shade ?? new Float32Array(at.count).fill(1), 1));
  const m = new InstancedMesh(g, material, at.count);
  m.instanceMatrix.array.set(at.matrix);
  m.customDepthMaterial = depth;
  m.frustumCulled = false;
  return m;
}

/** Textures, little meshes and materials: made once for an engine, shared by every tree it shows. */
export function createKit(look = LOOK, art = {}) {
  // the bark made in code is a second of work on a busy machine: only where the painted one did not arrive
  const made = art.bark && art.barkNormal ? null : barkMaps(256);
  if (made) made.map.colorSpace = SRGBColorSpace; // like the painted bark, its values are what the eye sees
  const fibre = fibreMaps(128);
  const kit = {
    bark: barkMaterial({ map: art.bark ?? made.map, normalMap: art.barkNormal ?? made.normalMap, ...look.bark }),
    fibre: fibreMaterial({ map: fibre.map, normalMap: fibre.normalMap }),
    petal: petalMaterial({ stamen: look.stamen }),
    bud: budMaterial(),
    leaf: leafMaterial(look.leaf),
    meshes: { flower: flowerMesh(), bud: budMesh(), leaf: leafMesh() },
    fibreMaps: fibre,
  };
  if (art.petal) kit.petal.painted.value = art.petal;
  kit.dispose = () => {
    for (const k of ['bark', 'fibre', 'petal', 'bud', 'leaf']) {
      kit[k].material.dispose();
      kit[k].depth.dispose();
    }
    [made?.map, made?.normalMap, fibre.map, fibre.normalMap].forEach((t) => t?.dispose());
  };
  return kit;
}

/** Returns { group, dispose }: the meshes of a built tree (see geometry.js). */
export function makeTree(built, kit) {
  const group = new Group();
  const owned = [];
  const add = (mesh) => {
    if (!mesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    owned.push(mesh.geometry);
    group.add(mesh);
  };
  const wood = new Mesh(solid(built.wood, 'aWood'), kit.bark.material);
  wood.customDepthMaterial = kit.bark.depth;
  add(wood);
  for (const part of [built.cord, built.face]) {
    if (!part.index.length) continue;
    const m = new Mesh(solid(part, 'aTone'), kit.fibre.material);
    m.customDepthMaterial = kit.fibre.depth;
    add(m);
  }
  add(parts(kit.meshes.flower, built.flora.flowers, kit.petal));
  add(parts(kit.meshes.bud, built.flora.buds, kit.bud));
  add(parts(kit.meshes.leaf, built.flora.leaves, kit.leaf));
  return {
    group,
    dispose() {
      owned.forEach((g) => g.dispose());
    },
  };
}
