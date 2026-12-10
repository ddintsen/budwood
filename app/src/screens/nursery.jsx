// The four engraved plates: how wood travels from one hand to the next (the garden and the guide show them).
import { Link } from '../router.jsx';
import cut from '../assets/nursery/cut.webp';
import join from '../assets/nursery/join.webp';
import bind from '../assets/nursery/bind.webp';
import bloom from '../assets/nursery/bloom.webp';

export const STEPS = [
  { n: 'I', art: cut, w: 474, h: 395, title: 'Take a cutting', line: 'Choose a branch on any tree. That tree loses nothing.', to: '/how#take' },
  { n: 'II', art: join, w: 95, h: 393, title: 'Graft it', line: 'Bind it onto your own. The limb keeps its blossom.', to: '/how#graft' },
  { n: 'III', art: bind, w: 205, h: 384, title: 'Leave one', line: 'For a stranger, with one of the eight wishes.', to: '/how#leave' },
  { n: 'IV', art: bloom, w: 363, h: 389, title: 'It grows on', line: 'Block by block, while you are somewhere else.', to: '/how#grows' },
];

/** A plate on the page that explains itself opens its own words there; elsewhere it leads to that page. */
const open = (id) => () => {
  const box = document.getElementById(id)?.closest('details');
  if (box) box.open = true;
};

/** The four plates: how wood travels from one hand to the next. */
export function Steps({ title = 'How wood travels', local = false }) {
  return (
    <section class="steps" aria-labelledby="travels">
      <h2 id="travels">{title}</h2>
      <ol>
        {STEPS.map((s) => {
          const hash = s.to.slice(s.to.indexOf('#') + 1);
          const A = local ? 'a' : Link;
          return (
            <li key={s.n}>
              <A href={local ? `#${hash}` : s.to} onClick={local ? open(hash) : undefined}>
                <span class="step-art">
                  <img src={s.art} width={s.w} height={s.h} alt="" loading="lazy" decoding="async" />
                </span>
                <span class="step-n" aria-hidden="true">
                  {s.n}
                </span>
                <h3>{s.title}</h3>
                <p>{s.line}</p>
              </A>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
