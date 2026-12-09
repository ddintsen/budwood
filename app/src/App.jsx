import { useEffect, useRef } from 'preact/hooks';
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
import { Story } from './screens/Story.jsx';

const PAGES = { '/story': Story, '/about': About, '/how': How, '/journeys': Journeys, '/garden': Garden, '/proof': Proof, '/questions': Questions };

export function App() {
  const { path, query } = useLocation();
  const first = useRef(true);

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
      <Header path={path} />
      {screen}
      {/* a screen that is a tool ends on the label alone; the story has just said the closing words itself */}
      <Footer path={path} full={!/^\/(tree|cutting|plant|graft)(\/|$)/.test(path)} words={path !== '/story'} />
      <WalletSheet />
    </>
  );
}
