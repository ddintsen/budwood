import { createStore } from './store.js';
import { webglOK } from './scene3d/support.js';

export const worldStore = createStore({ gl: false });

function set(gl) {
  document.documentElement.classList.add('gl'); // the blue hour's dress (styles.css)
  document.documentElement.classList.toggle('flat', !gl);
  if (worldStore.get().gl !== gl) worldStore.set({ gl });
}

export const startWorld = () => set(webglOK());
export const loseWorld = () => set(false);
