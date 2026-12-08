// Whether this browser can run the 3D scene. Asked once; the context made to answer is kept for the scene's renderer,
// because making a context is one of the slowest steps of a first load.
const ASK = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true };

let answer;
let spare = null;

export function webglOK() {
  if (answer !== undefined) return answer;
  try {
    if (/[?&]flat(=1)?(&|$)/.test(location.search)) return (answer = false);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', ASK);
    answer = !!context;
    if (context) spare = { canvas, context };
  } catch {
    answer = false;
  }
  return answer;
}

/** The canvas and context for a new engine: the spare one the first time, a new canvas after that. */
export function takeContext() {
  const one = spare ?? { canvas: document.createElement('canvas'), context: undefined };
  spare = null;
  return one;
}
