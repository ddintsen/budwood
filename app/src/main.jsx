import { render } from 'preact';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/hanken-grotesk/wght.css';
import './site.css';
import { App } from './App.jsx';
import { syncHeight } from './boot.js';
import { restoreWallet } from './wallet/wallet.js';
import { startWorld } from './world.js';
import { waiting } from './arrival.js';
import { startTouch } from './touch.js';
import { webglOK } from './scene3d/support.js';
import { preload3D } from './scene3d/preload.js';

waiting();
const height = syncHeight();
// the orchard stands behind every page: its code and its art are asked for at once, beside the chain's height
if (webglOK()) preload3D().catch(() => {});
// The trees' ages come from the block height: read it once before the first picture, then keep it close.
// A wallet extension may be locked. It can finish restoring after the orchard opens.
await Promise.all([height, Promise.race([restoreWallet(), new Promise((done) => setTimeout(done, 4000))])]);
setInterval(syncHeight, 20000);
startWorld();
render(<App />, document.getElementById('app'));
startTouch();
document.documentElement.dataset.ready = 'true';
