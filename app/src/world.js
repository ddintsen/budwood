// The site has one look, the blue hour. What differs is how a tree is drawn: live in 3D where the browser can (WebGL),
// and elsewhere flat, among the same pictures the 3D scene rendered beforehand. One answer for every page.
import { createStore } from './store.js';
import { webglOK } from './scene3d/support.js';

export const worldStore = createStore({ gl: false });

function set(gl) {
  document.documentElement.classList.add('gl'); // the blue hour's dress (styles.css)
  document.documentElement.classList.toggle('flat', !gl);
  if (worldStore.get().gl !== gl) worldStore.set({ gl });
}

export const startWorld = () => set(webglOK());
/** The 3D scene could not be drawn after all: the flat drawing takes over. */
export const loseWorld = () => set(false);
