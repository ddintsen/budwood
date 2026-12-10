// A build step: the page asks for its first picture, its typefaces, the 3D code and that scene's art as soon as the
// HTML arrives, instead of one after another as each script runs. A few lines go into the head; they choose by the
// address and the screen, as the app will.
const ART = ['clouds', 'hills', 'hills-near', 'bark', 'bark-normal', 'petal', 'ground'];
const SCENE = /[\\/]src[\\/]scene3d[\\/](Scene3D\.jsx|art\.js)$/;

export function early() {
  let base = '/';
  return {
    name: 'budwood-early',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const files = Object.values(bundle ?? {});
        const url = (f) => `${base}${f.fileName}`;
        const asset = (path) => {
          const found = files.find((f) => f.type === 'asset' && (f.originalFileNames ?? []).some((n) => n.replaceAll('\\', '/').endsWith(path)));
          if (!found) throw new Error(`early: no built file for ${path}`);
          return url(found);
        };
        // the scene's chunks and everything they import, less what the entry already carries
        const chunks = new Map(files.filter((f) => f.type === 'chunk').map((c) => [c.fileName, c]));
        const closure = (names, seen = new Set()) => {
          for (const name of names) if (!seen.has(name) && chunks.has(name)) (seen.add(name), closure(chunks.get(name).imports, seen));
          return seen;
        };
        const first = closure([...chunks.values()].filter((c) => c.isEntry).map((c) => c.fileName));
        const scene = closure([...chunks.values()].filter((c) => c.moduleIds.some((id) => SCENE.test(id))).map((c) => c.fileName));
        const code = [...scene].filter((name) => !first.has(name)).map((name) => `${base}${name}`);
        if (!code.length) throw new Error('early: the 3D chunks were not found');

        const art = (small) => [
          ...ART.map((name) => {
            if (!small) return asset(`assets/r7/${name}.webp`);
            const has = files.some((f) => (f.originalFileNames ?? []).some((n) => n.replaceAll('\\', '/').endsWith(`assets/r7/${name}-small.webp`)));
            return asset(`assets/r7/${name}${has ? '-small' : ''}.webp`);
          }),
        ];
        const probe = asset('assets/r7/probe.bin');
        const fonts = files.filter((f) => f.type === 'asset' && /(instrument-serif-latin-400|hanken-grotesk-latin-wght|geist-mono-latin-wght)-(normal|italic)(-[\w-]+)?\.woff2$/.test(f.fileName)).map(url);
        const still = (kind) => asset(`assets/stills/poster-${kind}.webp`);
        const data = { wide: still('wide'), tall: still('tall'), phone: still('phone'), code, full: art(false), small: art(true), probe };

        const script = `(function(f){var d=document,h=d.head,p=location.pathname;
function ask(rel,href,as,cors){var l=d.createElement('link');l.rel=rel;if(as)l.as=as;if(cors)l.crossOrigin='anonymous';l.href=href;h.appendChild(l)}
if(/[?&]flat(=1)?(&|$)/.test(location.search)||!window.WebGL2RenderingContext)return;
if(p===${JSON.stringify(base)})ask('preload',d.documentElement.clientWidth<700?f.phone:matchMedia('(orientation: portrait)').matches?f.tall:f.wide,'image');
if(p.indexOf(${JSON.stringify(`${base}story`)})===0)return;
f.code.forEach(function(u){ask('modulepreload',u)});
var safari=/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
(d.documentElement.clientWidth<700?f.small:f.full).forEach(function(u){ask('preload',u,safari?'image':'fetch',true)});
ask('preload',f.probe,'fetch',true)})(${JSON.stringify(data)})`;

        // right after the viewport line: before the stylesheet (a script after it would wait for it), and the width is known
        const viewport = /<meta name="viewport"[^>]*>\n/;
        if (!viewport.test(html)) throw new Error('early: no viewport line to follow');
        const links = fonts.map((href) => `<link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" href="${href}">\n`).join('');
        return html.replace(viewport, (line) => `${line}${links}<script>${script}</script>\n`);
      },
    },
  };
}
