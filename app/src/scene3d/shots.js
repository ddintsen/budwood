// Where the lens stands on each page, and the hour it is there. Every page is a place in the one orchard: `path` is
// what the scroll walks (rig.js: stop(k, { dolly, lift, turn, shift, tilt, roll, cx, cz, mist, grow })), from the top
// of the page (k 0) to its end (k 1). The home page counts in screens instead (`unit: 'screens'`), because its
// chapters are pinned to the scroll. `stage`: the lens is the composed one of the first screen (level, the trunk where
// the art direction put it); without it the page's own words decide where the tree stands (scene/layout.js).
import { stop as s } from './rig.js';

/** The home flight, in screens. The chapters of the page (screens/Home.jsx, CHAPTERS) are timed to these stops. */
const HOME = [
  s(0),
  // through the name, up into the crown
  s(0.85, { dolly: 0.6, lift: 1.5, turn: 6, tilt: 2.2 }),
  // 01 Graft: close on the bound union, drifting a little while it is read
  s(1.6, { dolly: 0.34, lift: 1.05, turn: 14, tilt: 0.5, cx: 0.9 }),
  s(2.5, { dolly: 0.3, lift: 1.15, turn: 24, tilt: 0.5, cx: 0.9 }),
  // up through the cloud; behind it the tree goes back to its first day
  s(3.0, { dolly: 0.7, lift: 8.5, turn: 8, tilt: 5, roll: -3, mist: 1 }),
  s(3.08, { dolly: 0.8, lift: 8.5, turn: -30, tilt: 5, roll: 3, mist: 1, grow: 0 }),
  // 02 While you were away: down in the meadow, and the scroll grows the tree
  // (the lens starts low by the lantern and backs away and up as the wood rises)
  s(3.6, { dolly: 0.55, lift: -1.2, turn: -30, tilt: 0.2, grow: 0 }),
  // (far enough, and low enough in the frame, for the grown crown to stand under the chapter's words, not behind them)
  s(5.4, { dolly: 1.5, lift: 0.5, turn: -6, tilt: 1.5, grow: 1 }),
  // 03 The orchard: low over the grass, past the tree and in among the founders
  s(6.3, { dolly: 1.1, lift: -1.3, turn: -4, tilt: 3.1, cx: 8, cz: -30, soft: 0.1 }),
  s(7.1, { dolly: 1.0, lift: -1.5, turn: -8, tilt: 3.0, cx: 10, cz: -40, soft: 0.1 }),
  // 04 Pass it on: down in the grass by two gnomes, one handing the other a cutting, the open sky over them
  s(7.9, { dolly: 0.53, lift: -1.2, turn: 97, tilt: -0.46, cx: 11, cz: 18 }),
  s(8.7, { dolly: 0.5, lift: -1.2, turn: 87, tilt: -0.46, cx: 11, cz: 18 }),
  // cloud again; behind it the wish tree takes the sample's place
  s(9.2, { dolly: 1.3, lift: 8, turn: 4, tilt: 5, roll: 3, mist: 1 }),
  // 05 The eight wishes: the tree to the right of the stanza, the lens going slowly round it
  s(9.8, { dolly: 1.1, lift: 0.5, turn: -20, tilt: 0.5, shift: 0.17 }),
  s(11, { dolly: 1.04, lift: 0.7, turn: 16, tilt: 0.5, shift: 0.17 }),
  // night falls over it (the page's end): the lens keeps going round and draws back a little
  s(12, { dolly: 1.14, lift: 1.0, turn: 32, tilt: 0.5, shift: 0.17 }),
];

// A chapter opens on the same picture at its own hour and from its own side: the words in the sky, the tree small
// under them (the opening's words keep the lower third of the screen free, site.css `.open`).

/** Where the lantern stands, its keeper stands by it. */
const KEEPER = [[0, 'keeper']];

export const SHOTS = {
  // the gnomes of the flight change where nobody sees it (up in the crown, behind the two clouds): the keeper by his
  // lantern; then he sleeps while the tree grows, others walk the orchard and two pass a cutting on; then the keeper
  // under the wish tree
  home: { hour: 'day', stage: true, unit: 'screens', path: HOME, cast: [[0, 'keeper'], [1, ''], [3.04, 'away'], [6.9, 'pass'], [9.2, 'wishes']] },
  how: { hour: 'morning', stage: true, path: [s(0, { dolly: 1.9, lift: 0.5, turn: -30, tilt: 3.7 }), s(1, { dolly: 0.92, lift: 0.9, turn: 26, tilt: 0.2 })], cast: KEEPER },
  orchard: { hour: 'noon', path: [s(0, { turn: 18 }), s(1, { dolly: 1.12, lift: 0.5, turn: -8 })] },
  tree: { hour: 'gold', path: [s(0), s(1, { dolly: 1.2, lift: 1.6, turn: -14, tilt: -1.2 })] },
  variety: { hour: 'gold', path: [s(0, { turn: 12 }), s(1, { dolly: 1.15, lift: 0.8, turn: -8 })] },
  cutting: { hour: 'evening', path: [s(0, { turn: -14 }), s(1, { dolly: 1.1, lift: 0.4, turn: -4 })] },
  plant: { hour: 'morning', path: [s(0)] },
  graft: { hour: 'evening', path: [s(0, { turn: 10 })] },
  garden: { hour: 'evening', path: [s(0, { turn: -10 }), s(1, { dolly: 1.1, lift: 0.5, turn: 4 })] },
  journeys: { hour: 'blue', stage: true, path: [s(0, { dolly: 1.85, lift: 0.6, turn: -18, tilt: 3.6 }), s(1, { dolly: 1.9, lift: 0.4, turn: 10, tilt: 3.2 })], cast: KEEPER },
  about: { hour: 'day', stage: true, path: [s(0, { dolly: 1.9, lift: 0.4, turn: -37, tilt: 3.7 }), s(1, { dolly: 1.05, lift: 0.5, turn: -8 })], cast: KEEPER },
  proof: { hour: 'dawn', stage: true, path: [s(0, { dolly: 1.8, lift: 0.5, turn: 0, tilt: 3.0 }), s(1, { dolly: 1.6, lift: 0.3, turn: 12, tilt: 2.6 })], cast: KEEPER },
  questions: { hour: 'overcast', stage: true, path: [s(0, { dolly: 1.9, lift: 0.1, turn: 34, tilt: 3.9 }), s(1, { dolly: 1.9, lift: 0.1, turn: 20, tilt: 3.9 })], cast: KEEPER },
  lost: { hour: 'cloud', stage: true, path: [s(0, { dolly: 1.2, lift: 9, tilt: 6, mist: 0.55 })], cast: KEEPER },
};

/** The same flight on a phone, where a stop may stand differently (there is no room beside the tree). */
const tall = (path, over) => path.map((p) => (over[p.k] ? { ...p, ...over[p.k] } : p));
const PHONE = {
  home: tall(HOME, {
    // 02: the sleeper and his lantern would stand off the left edge
    3.6: { dolly: 0.75, shift: 0.17 },
    7.9: { dolly: 0.6 },
    8.7: { dolly: 0.57 },
    // 05: the wish tree in the room between the stanza and the eight wishes
    9.8: { shift: 0, dolly: 2.0, lift: 0.2, tilt: 0.9 },
    11: { shift: 0, dolly: 1.9, lift: 0.3, tilt: 0.9 },
    12: { shift: 0, dolly: 2.0, lift: 0.5, tilt: 0.9 },
  }),
};
/** A chapter's opening on a phone: its words take more of the height, so the tree stands lower and further off. */
const low = (path) => path.map((p, i) => (i ? p : { ...p, dolly: p.dolly * 1.1, tilt: p.tilt + 1.5 }));

export function shotOf(name, phone = false) {
  const shot = SHOTS[name] ?? SHOTS.about;
  if (!phone) return shot;
  if (PHONE[name]) return { ...shot, path: PHONE[name] };
  return shot.stage && shot.path.length > 1 ? { ...shot, path: (PHONE[name] = low(shot.path)) } : shot;
}
