import { render } from 'preact';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/hanken-grotesk/wght.css';
import './styles.css';
import './modern.css';
import './world.css';
import './home.css';
import './pages.css';
import './sky.css';
import { App } from './App.jsx';
import { syncHeight } from './boot.js';
import { restoreWallet } from './wallet/wallet.js';
import { startWorld, worldStore } from './world.js';
import { rendered, waiting } from './arrival.js';
import { startTouch } from './touch.js';
import { webglOK } from './scene3d/support.js';
import { preload3D } from './scene3d/preload.js';
import { here } from './base.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Only the home page and a tree's own page, where the living tree is the whole screen, wait behind the ring. Every
// other page opens at once, so a shared link shows its words straight away; a framed tree grows into its frame after.
const ringed = /^\/($|tree\/)/.test(here());
const living = ringed || /^\/(plant|graft|cutting\/)/.test(here());
if (!ringed) document.getElementById('arrival')?.remove();
waiting();
// the 3D code and its art are asked for at once, beside the chain's height
if (living && webglOK()) preload3D().catch(() => {});
// The trees' ages come from the block height: read it once before the first picture, then keep it close.
await Promise.race([Promise.all([syncHeight(), restoreWallet()]), wait(ringed ? 4000 : 900)]);
setInterval(syncHeight, 20000);
startWorld();
render(<App />, document.getElementById('app'));
rendered(worldStore.get().gl);
startTouch();
document.documentElement.dataset.ready = 'true';
