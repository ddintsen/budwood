// A small store for the few things that are shared: the wallet, the transaction, the sheet, the block.
import { useEffect, useReducer, useState } from 'preact/hooks';

export function createStore(initial) {
  let state = initial;
  const subs = new Set();
  return {
    get: () => state,
    set(patch) {
      state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
      subs.forEach((f) => f());
    },
    subscribe(f) {
      subs.add(f);
      return () => subs.delete(f);
    },
  };
}

export function useStore(store) {
  const [, tick] = useReducer((x) => x + 1, 0);
  useEffect(() => store.subscribe(tick), [store]);
  return store.get();
}

/** What the chain has just changed that the scene should show moving: { kind: 'plant' | 'graft', tree } or none. */
export const motionStore = createStore({ kind: null, tree: 0 });

/** Bumped whenever a transaction confirms, so every screen reads the orchard again. */
export const dataVersion = createStore({ n: 0 });

/** Runs a read and keeps its three states: loading, ok, error. Reads again when a transaction confirms. */
export function useAsync(read, deps) {
  const [state, set] = useState({ status: 'loading' });
  const [tries, retry] = useReducer((x) => x + 1, 0);
  const { n } = useStore(dataVersion);
  useEffect(() => {
    let live = true;
    set((s) => (s.status === 'ok' ? s : { status: 'loading' }));
    read().then(
      (data) => live && set({ status: 'ok', data }),
      (error) => live && set({ status: 'error', error }),
    );
    return () => {
      live = false;
    };
  }, [...deps, tries, n]);
  return { ...state, retry: () => retry() };
}
