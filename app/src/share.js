// The link to one cutting, and the clipboard. A cutting is shared by its link: whoever opens it can accept it.
import { toHost } from './base.js';

export const cuttingPath = (id) => `/cutting/${id}`;
export const cuttingUrl = (id) => `${location.origin}${toHost(cuttingPath(id))}`;

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
