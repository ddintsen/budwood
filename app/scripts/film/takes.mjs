// The story film, take by take: what the camera and the pointer do while each scene of narration.json is spoken.
// A take is one unbroken run of the site; the film cuts between takes inside the site's own cloud passage.
// Times are seconds of film; scroll positions are screens from the top of the page, as the home flight counts them.

const NOTE_PREVIEW = 'Preview in the browser: nothing is signed or sent, and blocks pass faster';
const NOTE_GNOWEB = "gno.land's own page of the contract: the realm writes this text and draws each tree.";
const GNOWEB = 'https://onyx.testnets.gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard';

/** The order the takes are joined in (the file below lists them as they were written). */
export const ORDER = ['A', 'B', 'C', 'D', 'E', 'G', 'F'];

export const TAKES = [
  {
    id: 'A',
    base: 'live',
    path: '/',
    what: 'the ring opens on the orchard; the flight through graft and the tree that grows with the blocks',
    async play(s, { voice }) {
      // the ring counts while the orchard is built; the film starts on its last numbers
      await s.until(() => Number(document.querySelector('.arrival-count')?.textContent ?? 100) >= 93 || !document.getElementById('arrival'));
      s.rolling = true;
      s.scene('01-once', 2.3);
      await s.scroll([[8.2, 0], [12.7, 1.28], [15.4, 1.95], [22.6, 2.3], [25.0, 2.66], [27.8, 3.45], [39.9, 5.5]]);
      await s.to(1.6);
      await s.note('budwood.click, read live from the Onyx testnet');
      await s.to(6.4);
      await s.note('');
      await s.to(12.7);
      s.scene('02-graft', 0.4);
      await s.to(25.0);
      s.scene('03-grow', 0.5);
      await s.said('03-grow', voice, 0.9);
      await s.flyOut();
    },
  },
  {
    id: 'B',
    base: 'live',
    path: '/tree/4',
    what: "a founder's own page on the live site: turned by hand, then what the contract says of it",
    async play(s, { voice, W, H }) {
      await s.settle();
      await s.under();
      s.rolling = true;
      s.scene('04-orchard', 1.0);
      await s.flyIn();
      await s.hold(1.3);
      await s.glide({ x: W * 0.8, y: H * 0.46 }, 0.9);
      await s.drag(-300, 0, 2.4);
      await s.hold(0.3);
      s.hidePointer();
      await s.scroll([[2.4, 0.8]]);
      await s.said('04-orchard', voice, 0.9);
      await s.flyOut();
    },
  },
  {
    id: 'C',
    base: 'preview',
    path: '/plant?blockms=100',
    what: 'the preview build: plant a seedling, watch it grow, find a cutting in the orchard, bind it on',
    async play(s, { voice }) {
      const inSheet = (tag, words) => s.until(({ tag, words }) => [...document.querySelectorAll(`section.sheet ${tag}`)].some((b) => b.textContent.trim() === words), { tag, words });
      const landed = (re) => s.until((src) => new RegExp(src).test(location.pathname + location.search) && !document.documentElement.dataset.fly, re.source);
      await s.settle();
      await s.note(NOTE_PREVIEW);
      await s.under();
      s.rolling = true;
      s.scene('05-plant', 1.2);
      await s.flyIn();
      await s.hold(0.9);
      await s.click({ css: '#tree-name' }, { move: 0.9, rest: 0.15 });
      await s.type('Morning');
      await s.hold(0.3);
      await s.click({ css: 'button[role="tab"]', text: 'Blossom' }, { move: 0.7, rest: 0.4 });
      await s.click({ css: 'label.card:has(input[aria-label="Violet"])' }, { move: 0.6, rest: 0.8 });
      await s.click({ css: 'button', text: 'Plant' }, { move: 0.8, rest: 0.3 });
      await inSheet('button', 'Approve');
      await s.hold(0.5);
      await s.click({ css: 'section.sheet button', text: 'Approve' }, { move: 0.7, rest: 0.3 });
      await inSheet('a', 'Open your tree');
      await s.hold(0.4);
      await s.click({ css: 'section.sheet a', text: 'Open your tree' }, { move: 0.6, rest: 0.2 });
      s.hidePointer();
      await landed(/\/tree\/9$/);
      await s.said('05-plant', voice, 0.2);
      await s.hold(1.4); // the seedling grows with the preview's blocks
      s.scene('06-cutting', 2.6);
      await s.click({ css: 'main a', has: 'Find a cutting' }, { move: 0.9, rest: 0.2 });
      await landed(/\/orchard\?for=9$/);
      await s.hold(0.5);
      // down the names: the tree under the pointer stands in the orchard
      await s.glide({ css: 'main a', has: 'founder', nth: 2 }, 0.9);
      await s.hold(0.5);
      await s.glide({ css: 'main a', has: 'founder', nth: 5 }, 0.8);
      await s.hold(0.5);
      await s.click({ css: 'main a', has: 'Coral founder' }, { move: 0.7, rest: 0.2 });
      await landed(/\/tree\/8\?for=9$/);
      await s.until(() => document.querySelectorAll('.ring .hit').length > 4);
      await s.hold(0.7);
      await s.click({ css: '.ring .hit', nth: 'middle' }, { move: 0.9, rest: 0.5 });
      await s.click({ css: 'button', text: 'Graft it onto my tree' }, { move: 0.8, rest: 0.2 });
      await landed(/\/graft\?/);
      await s.until(() => document.querySelectorAll('.ring .hit').length > 0);
      await s.hold(0.6);
      await s.click({ css: '.ring .hit', nth: 0 }, { move: 0.9, rest: 0.5 });
      await s.click({ css: 'button', text: 'Graft' }, { move: 0.8, rest: 0.3 });
      await inSheet('button', 'Approve');
      await s.hold(0.4);
      await s.click({ css: 'section.sheet button', text: 'Approve' }, { move: 0.7, rest: 0.3 });
      await inSheet('a', 'Open your tree');
      await s.hold(0.4);
      await s.click({ css: 'section.sheet a', text: 'Open your tree' }, { move: 0.6, rest: 0.2 });
      s.hidePointer();
      await landed(/\/tree\/9$/);
      await s.until(() => !!document.querySelector('.tag'));
      await s.hold(4.4);
      await s.said('06-cutting', voice, 0.8);
      await s.flyOut();
    },
  },
  {
    id: 'D',
    base: 'live',
    path: '/',
    what: 'the home flight again: a cutting given from hand to hand, then the tree of the eight wishes',
    async play(s, { voice }) {
      await s.settle();
      await s.jump(7.95);
      await s.hold(1.6);
      await s.under();
      s.rolling = true;
      s.scene('07-pass', 1.0);
      await s.flyIn();
      await s.scroll([[0.6, 7.98], [4.2, 8.55], [6.6, 9.75], [12.8, 10.5]]);
      await s.to(1.2);
      await s.note('budwood.click again, the live site');
      await s.to(4.6);
      await s.note('');
      await s.said('07-pass', voice, 0.8);
      await s.flyOut();
    },
  },
  {
    id: 'E',
    base: 'live',
    path: '/proof',
    what: 'what is real today: the page of facts',
    async play(s, { voice }) {
      await s.settle();
      await s.under();
      s.rolling = true;
      s.scene('08-chain', 1.0);
      await s.flyIn();
      await s.hold(2.2);
      await s.scroll([[2.4, await s.level({ css: 'main h2', text: 'How it stands' }, 0.2)]]);
      await s.said('08-chain', voice, 1.2);
      await s.flyOut();
    },
  },
  {
    id: 'G',
    url: `${GNOWEB}`,
    what: "gno.land's own pages of the contract: the orchard as the realm writes it, a tree as the realm draws it",
    async play(s, { voice }) {
      await s.note(NOTE_GNOWEB, 'foot');
      await s.hold(0.6);
      s.rolling = true;
      s.scene('08b-realm', 0.5);
      await s.hold(0.9);
      await s.scroll([[3.6, 0.52]]);
      await s.hold(4.4);
      s.rolling = false;
      await s.page.goto(`${GNOWEB}:tree/1`, { waitUntil: 'networkidle' });
      await s.remount();
      await s.note(NOTE_GNOWEB, 'foot');
      await s.hold(0.6);
      s.rolling = true;
      await s.hold(0.7);
      await s.scroll([[4.2, 0.62]]);
      await s.said('08b-realm', voice, 1.0);
    },
  },
  {
    id: 'F',
    base: 'live',
    path: '/',
    what: 'the end of the home page: night falls over the orchard',
    async play(s, { voice }) {
      await s.settle();
      const end = await s.depth();
      await s.jump(end - 1.75);
      await s.hold(1.6);
      await s.under();
      s.rolling = true;
      s.scene('09-end', 1.6);
      await s.flyIn();
      await s.scroll([[0.5, end - 1.74], [5.6, end]]);
      await s.said('09-end', voice, 3.4);
    },
  },
];
