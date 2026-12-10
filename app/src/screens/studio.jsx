// The pieces of the planting bench: the three things a grower chooses, one category at a time, and the stages of growth.
// The tree itself is shown by the orchard beside them, so a choice is a word (and, for a colour, its swatch).
import { useEffect, useState } from 'preact/hooks';
import { BLOSSOMS, BLOSSOM_HEX, HABITS, LEAF_HEX, LEAVES } from '../rules.js';
import { cap } from '../trees.js';

export const FULL = 7;

/** True on a phone, where the tree has a room of its own above the choices. */
export function useNarrow() {
  const query = '(max-width: 699px), (max-width: 1099px) and (orientation: portrait)'; // the tabbed layouts (styles.css)
  const [narrow, setNarrow] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return undefined;
    const m = matchMedia(query);
    const on = () => setNarrow(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return narrow;
}

const TABS = [
  ['habit', 'Shape'],
  ['blossom', 'Blossom'],
  ['leaf', 'Leaf'],
];

const Card = ({ kind, name, value, on, onPick, children, text }) => (
  <label class={`${kind} card${on ? ' on' : ''}`} title={text}>
    <input type="radio" name={name} value={value} checked={on} onChange={onPick} aria-label={text} />
    {children}
    <span class="card-name" aria-hidden="true">
      {text}
    </span>
  </label>
);

/** The three things a grower chooses, one category at a time. */
export function Wardrobe({ habit, blossom, leaf, pick }) {
  const [tab, setTab] = useState('habit');
  const turn = (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = TABS[(TABS.findIndex(([id]) => id === tab) + step + TABS.length) % TABS.length][0];
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  return (
    <div class="wardrobe">
      <div class="tabs" role="tablist" aria-label="What to shape" onKeyDown={turn}>
        {TABS.map(([id, label]) => (
          <button key={id} id={`tab-${id}`} class="tab" type="button" role="tab" aria-selected={tab === id} aria-controls={`panel-${id}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <div class="panel" id="panel-habit" role="tabpanel" aria-labelledby="tab-habit" hidden={tab !== 'habit'}>
        <div class="cards three" role="radiogroup" aria-label="Habit">
          {HABITS.map((h, i) => (
            <Card key={h.name} kind="choice" name="habit" value={i} on={habit === i} onPick={() => pick('habit', i)} text={cap(h.name)} />
          ))}
        </div>
      </div>
      <div class="panel" id="panel-blossom" role="tabpanel" aria-labelledby="tab-blossom" hidden={tab !== 'blossom'}>
        <div class="cards four" role="radiogroup" aria-label="Blossom">
          {BLOSSOMS.map((b, i) => (
            <Card key={b} kind="swatch" name="blossom" value={i} on={blossom === i} onPick={() => pick('blossom', i)} text={cap(b)}>
              <i class="dot" style={{ background: BLOSSOM_HEX[i] }} />
            </Card>
          ))}
        </div>
      </div>
      <div class="panel" id="panel-leaf" role="tabpanel" aria-labelledby="tab-leaf" hidden={tab !== 'leaf'}>
        <div class="cards four" role="radiogroup" aria-label="Leaf">
          {LEAVES.map((l, i) => (
            <Card key={l} kind="swatch" name="leaf" value={i} on={leaf === i} onPick={() => pick('leaf', i)} text={cap(l)}>
              <i class="dot" style={{ background: LEAF_HEX[i] }} />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

const stageWord = (age) => (age >= FULL ? 'fully grown' : age >= 3 ? 'can take a graft' : 'young wood');

/** The stages of growth: drag through the generations, or watch them pass. */
export function Stages({ age, setAge }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return undefined;
    if (age >= FULL) {
      setPlaying(false);
      return undefined;
    }
    const t = setTimeout(() => setAge(age + 1), 1300);
    return () => clearTimeout(t);
  }, [playing, age]);
  const play = () => {
    if (playing) return setPlaying(false);
    if (age >= FULL) setAge(1);
    setPlaying(true);
  };
  const text = `Generation ${age} of ${FULL}, ${stageWord(age)}`;
  return (
    <div class="stages" data-keep="box">
      <button class="button secondary play" type="button" onClick={play}>
        {playing ? 'Pause' : 'Watch it grow'}
      </button>
      <div class="years">
        <input
          type="range"
          min="1"
          max={FULL}
          step="1"
          value={age}
          style={{ '--done': `${((age - 1) / (FULL - 1)) * 100}%` }}
          aria-label="Preview a generation"
          aria-valuetext={text}
          onInput={(e) => {
            setPlaying(false);
            setAge(Number(e.currentTarget.value));
          }}
        />
        <p aria-hidden="true">{text}</p>
      </div>
    </div>
  );
}

const FIRST = ['Lantern', 'Evening', 'Quiet', 'Raffia', 'Early', 'Far', 'Kind', 'Late', 'Amber', 'Patient'];
const LAST = ['Bough', 'Sister', 'Crown', 'Morning', 'Wanderer', 'Gift', 'Branch', 'Neighbour', 'Spring', 'Friend'];
const any = (list) => list[Math.floor(Math.random() * list.length)];
export const suggestName = () => `${any(FIRST)} ${any(LAST)}`;
export const other = (current, count) => (current + 1 + Math.floor(Math.random() * (count - 1))) % count;
