import { render } from 'preact';
import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/hanken-grotesk/wght.css';
import './styles.css';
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

waiting();
// the 3D code and its art are asked for at once, beside the chain's height
if (webglOK() && !here().startsWith('/story')) preload3D().catch(() => {});
// The trees' ages come from the block height: read it once before the first picture, then keep it close.
await Promise.race([Promise.all([syncHeight(), restoreWallet()]), wait(4000)]);
setInterval(syncHeight, 20000);
startWorld();
render(<App />, document.getElementById('app'));
rendered(worldStore.get().gl);
startTouch();
document.documentElement.dataset.ready = 'true';
