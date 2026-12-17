import { useEffect, useState } from 'preact/hooks';
import { useStore } from '../store.js';
import { loseWorld, worldStore } from '../world.js';
import { preload3D } from '../scene3d/preload.js';

let loaded = null;

export function Scene(props) {
  const { gl } = useStore(worldStore);
  const [Three, setThree] = useState(() => loaded);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!gl || Three) return;
    let live = true;
    preload3D().then((component) => {
      loaded = component;
      if (live) setThree(() => component);
    }, () => live && loseWorld());
    return () => { live = false; };
  }, [gl, Three]);
  useEffect(() => () => document.documentElement.style.removeProperty('--sink'), []);

  if (!gl) return (
    <button class="button primary scene-retry" onClick={() => location.reload()}>
      3D unavailable. Enable WebGL 2 and retry
    </button>
  );
  return Three && <Three {...props} ghost={!ready} onReady={() => setReady(true)} onFail={loseWorld} />;
}
