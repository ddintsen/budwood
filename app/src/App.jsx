import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { match, navigate, useLocation } from './router.jsx';
import { Footer, Header, WalletSheet } from './ui.jsx';
import { startOver } from './boot.js';
import { startWorld } from './world.js';
import { Home } from './screens/Home.jsx';
import { Orchard } from './screens/Orchard.jsx';
import { TreePage } from './screens/Tree.jsx';
import { CuttingPage } from './screens/Cutting.jsx';
import { VarietyPage } from './screens/Variety.jsx';
import { PlantPage } from './screens/Plant.jsx';
import { GraftPage } from './screens/Graft.jsx';
import { About } from './screens/About.jsx';
import { How } from './screens/How.jsx';
import { Journeys } from './screens/Journeys.jsx';
import { Garden } from './screens/Garden.jsx';
import { Proof } from './screens/Proof.jsx';
import { Questions } from './screens/Questions.jsx';
import { NotFound } from './screens/NotFound.jsx';

const PAGES = { '/about': About, '/how': How, '/journeys': Journeys, '/garden': Garden, '/proof': Proof, '/questions': Questions };

/** Which place of the orchard a path is (scene3d/shots.js), and which of the two layouts its page has. */
const PLACES = [
  [/^\/$/, 'home', 'flight'],
  [/^\/orchard$/, 'orchard', 'bench'],
  [/^\/tree\//, 'tree', 'bench'],
  [/^\/variety\//, 'variety', 'bench'],
  [/^\/cutting\//, 'cutting', 'bench'],
  [/^\/plant$/, 'plant', 'bench'],
  [/^\/graft$/, 'graft', 'bench'],
  [/^\/garden$/, 'garden', 'bench'],
  [/^\/(how|about|journeys|proof|questions)$/, null, 'chapter'],
  [/./, 'lost', 'chapter'],
];

export function App() {
  const { path: asked, query } = useLocation();
  // the old night story is told by the home page now
  const path = asked === '/story' ? '/' : asked;
  const first = useRef(true);

  useLayoutEffect(() => {
    const [at, place, layout] = PLACES.find(([test]) => test.test(path));
    document.documentElement.dataset.place = place ?? path.match(at)[1];
    document.documentElement.dataset.layout = layout;
  }, [path]);
  useEffect(() => {
    if (asked === '/story') navigate('/', { replace: true });
  }, [asked]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    startWorld(); // a page that lost its 3D picture asks for it again on the next one
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [path]);
  useEffect(() => {
    const reset = () => {
      startOver();
      navigate('/');
    };
    document.addEventListener('budwood:reset-preview', reset);
    return () => document.removeEventListener('budwood:reset-preview', reset);
  }, []);

  let screen;
  let m;
  if (path === '/') screen = <Home />;
  else if (path === '/orchard') screen = <Orchard query={query} />;
  else if (path === '/plant') screen = <PlantPage />;
  else if (path === '/graft') screen = <GraftPage query={query} />;
  else if ((m = match('/tree/:id', path))) screen = <TreePage key={m.id} id={Number(m.id)} query={query} />;
  else if ((m = match('/cutting/:id', path))) screen = <CuttingPage key={m.id} id={Number(m.id)} />;
  else if ((m = match('/variety/:id', path))) screen = <VarietyPage key={m.id} id={Number(m.id)} />;
  else if (Object.hasOwn(PAGES, path)) {
    const Page = PAGES[path];
    screen = <Page />;
  } else screen = <NotFound />;

  return (
    <>
      <a class="skip" href="#main">
        Skip to the content
      </a>
      <div class="depth" aria-hidden="true" />
      <Header path={path} />
      {screen}
      {/* a screen that is a tool ends on the label alone; the story has just said the closing words itself */}
      <Footer path={path} />
      <WalletSheet />
    </>
  );
}
