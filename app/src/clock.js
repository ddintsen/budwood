// The block height now: the last height read from the chain, carried forward at the measured block time.
import { useEffect, useState } from 'preact/hooks';
import { CONFIG } from './config.js';

let base = 0;
let at = 0;
let ready = false;
let blockMs = CONFIG.blockSeconds * 1000;

/** The preview can run its blocks faster (?blockms=); the clock follows it. */
export const setBlockMs = (ms) => {
  blockMs = ms;
};

export function syncClock(height, now = Date.now()) {
  base = height;
  at = now;
  ready = true;
}
export const clockReady = () => ready;
export const estimateHeight = (now = Date.now()) => base + Math.max(0, Math.floor((now - at) / blockMs));

/** The estimated block height, updated as blocks are expected to land. */
export function useBlock() {
  const [h, set] = useState(estimateHeight());
  useEffect(() => {
    set(estimateHeight());
    const id = setInterval(() => set(estimateHeight()), 1000);
    return () => clearInterval(id);
  }, []);
  return h;
}
