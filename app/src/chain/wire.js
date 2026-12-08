// What the node says and how this app reads it.
export class ChainReadError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ChainReadError';
  }
}

/** vm/qeval answers `("text" string)` or `(8 int)`. Returns the string or the number. */
export function parseQeval(text) {
  const str = /^\(("(?:[^"\\]|\\.)*") string\)$/s.exec(text);
  if (str) return JSON.parse(str[1]); // the realm writes plain ASCII JSON: Go's quoting and JSON's agree
  const num = /^\((-?\d+) u?int\d*\)$/.exec(text);
  if (num) return Number(num[1]);
  throw new ChainReadError('The realm answered in a form this page does not read.');
}

/** The reason a node gives for a failed query or transaction: the last panic text, or the plain message. */
export function reasonOf(base) {
  const text = [base?.Log, base?.Error?.Message, typeof base?.Error === 'string' ? base.Error : ''].filter(Boolean).join('\n');
  const panics = [...text.matchAll(/panic:\s*([^\n]+)/g)];
  if (panics.length) return panics[panics.length - 1][1].trim();
  const abort = /abort[^:]*:\s*([^\n]+)/i.exec(text);
  if (abort) return abort[1].trim();
  return text.split('\n').find(Boolean)?.slice(0, 200) || 'The chain gave no reason.';
}

export const toBase64 = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
export const fromBase64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

/** Adena gives a transaction hash in base64; the node's tx call wants base64 too. Hex is turned into it. */
export function hashParam(hash) {
  if (/^[0-9a-fA-F]{64}$/.test(hash)) return btoa(String.fromCharCode(...hash.match(/../g).map((h) => parseInt(h, 16))));
  return hash.replace(/-/g, '+').replace(/_/g, '/');
}
