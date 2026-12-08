// Which world the whole site is drawn in: the blue hour (WebGL; the live scene and the stills it rendered) or, where
// the browser cannot draw 3D, the flat spring sky with the same trees drawn flat. One answer for every page.
import { createStore } from './store.js';
import { webglOK } from './scene3d/support.js';

export const worldStore = createStore({ gl: false });

function set(gl) {
  document.documentElement.classList.toggle('gl', gl);
  if (worldStore.get().gl !== gl) worldStore.set({ gl });
}

export const startWorld = () => set(webglOK());
/** The 3D scene could not be drawn after all: the flat drawing takes over. */
export const loseWorld = () => set(false);
