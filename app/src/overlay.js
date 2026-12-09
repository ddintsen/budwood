// A sheet, the menu or the picking of a branch stands as a step of its own in the history, so the phone's Back closes
// it and stays on the page.
import { useEffect, useRef } from 'preact/hooks';

const stack = [];
const waiting = []; // steps to take once our own step back has arrived
let ours = 0; // steps back this file takes itself, to be passed over when they arrive

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (!ours) return stack.pop()?.();
    ours -= 1;
    if (!ours) waiting.splice(0).forEach((step) => step());
  });
}

/** Another page is about to be shown: what was open belongs to the old one. */
export const leaveOverlays = () => {
  stack.length = 0;
  waiting.length = 0;
};

export function useBack(open, close) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open) return undefined;
    const shut = () => latest.current();
    const step = () => history.pushState({ over: true }, '');
    stack.push(shut);
    // reopened before the last step back arrived: that step would undo this one, so this one waits for it
    if (ours) waiting.push(step);
    else step();
    return () => {
      const at = stack.indexOf(shut);
      if (at < 0) return; // Back closed it, or another page is shown
      stack.splice(at, 1);
      const unborn = waiting.indexOf(step);
      if (unborn >= 0) waiting.splice(unborn, 1); // closed again before it took its step
      else if (history.state?.over) {
        ours += 1;
        history.back();
      }
    };
  }, [open]);
}
