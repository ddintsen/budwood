// Films the site for the story film, one frame at a time.
//
//   node scripts/film/capture.mjs <work folder> --live=<chain build folder or address> [--only=A,C] [--size=1280x720] [--scale=1.5]
//
// The window is 1280 by 720 and drawn at one and a half times that, so the film is 1920 by 1080 and its words are
// large enough to read in a small player.
//
// The page runs on a film clock: every clock the app reads (animation frames, timers, the time of day) is held still
// and moved on by one frame's worth before each picture is taken, and CSS transitions are moved on by the same
// amount. So a flight that takes two seconds on the site takes two seconds in the film, however long a frame took to
// draw, and no frame is ever dropped. Each take (takes.mjs) is written as its own video with a record of where each
// spoken scene starts in it; assemble.mjs joins the takes and lays the voice over them.
//
// "Live" takes read the Onyx testnet through a chain build of the app. "Preview" takes use the preview build, where
// the orchard is computed in the browser and nothing is signed; those takes say so on the screen.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { build, serve } from '../../e2e/helpers.mjs';
import { TAKES } from './takes.mjs';

const work = resolve(process.argv[2] ?? '');
const flag = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? fallback;
if (!process.argv[2]) {
  console.error('usage: node scripts/film/capture.mjs <work folder> --live=<chain build folder or address> [--only=A,C]');
  process.exit(2);
}
const [W, H] = flag('size', '1280x720').split('x').map(Number);
const SCALE = Number(flag('scale', '1.5'));
const FPS = 30;
const STEPS = [33, 33, 34];
const only = flag('only', '')?.split(',').filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(join(work, 'takes'), { recursive: true });

/** A smooth path through waypoints that never overshoots one (monotone cubic, Fritsch and Carlson). */
function path(points) {
  const n = points.length;
  const x = points.map((p) => p[0]);
  const y = points.map((p) => p[1]);
  const d = [];
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  const m = [d[0] ?? 0];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2] ?? 0);
  // a path starts and ends at rest
  m[0] = 0;
  m[n - 1] = 0;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) m[i] = m[i + 1] = 0;
    else {
      const a = m[i] / d[i];
      const b = m[i + 1] / d[i];
      const s = a * a + b * b;
      if (s > 9) {
        const k = 3 / Math.sqrt(s);
        m[i] = k * a * d[i];
        m[i + 1] = k * b * d[i];
      }
    }
  }
  return {
    end: x[n - 1],
    at(t) {
      if (t <= x[0]) return y[0];
      if (t >= x[n - 1]) return y[n - 1];
      let i = 0;
      while (t > x[i + 1]) i += 1;
      const h = x[i + 1] - x[i];
      const k = (t - x[i]) / h;
      const k2 = k * k;
      const k3 = k2 * k;
      return (2 * k3 - 3 * k2 + 1) * y[i] + (k3 - 2 * k2 + k) * h * m[i] + (-2 * k3 + 3 * k2) * y[i + 1] + (k3 - k2) * h * m[i + 1];
    },
  };
}

/** What runs inside the page: the pointer and the note the film adds, and the stepping of CSS animations. */
function inPage() {
  const root = document.documentElement;
  const pointer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  pointer.setAttribute('viewBox', '0 0 24 24');
  pointer.setAttribute('aria-hidden', 'true');
  pointer.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;width:26px;height:26px;pointer-events:none;opacity:0;transform-origin:3px 2px;filter:drop-shadow(0 2px 5px rgba(6,28,68,.45))';
  pointer.innerHTML = '<path d="M3 2l15.5 9.2-6.6 1.5L8.6 19z" fill="#fff" stroke="#0d2b54" stroke-width="1.2" stroke-linejoin="round"/>';
  const note = document.createElement('p');
  note.setAttribute('aria-hidden', 'true');
  note.style.cssText =
    "position:fixed;z-index:2147483646;margin:0;padding:8px 14px;border-radius:14px;background:rgba(8,30,64,.82);color:#fff;opacity:0;font:500 14px/1.4 'Hanken Grotesk Variable','Hanken Grotesk',system-ui,sans-serif;white-space:nowrap;pointer-events:none";
  root.append(note, pointer);
  const seen = new WeakMap();
  const over = new WeakSet();
  let noteTo = 0;
  let noteNow = 0;
  let shown = 0;
  globalThis.__film = {
    /** Before the clock moves: where the page is scrolled to and where the pointer is. */
    before(y, m) {
      if (y !== null) scrollTo({ top: y * innerHeight, behavior: 'instant' });
      shown += ((m.show ? 1 : 0) - shown) * 0.25;
      pointer.style.opacity = String(Math.round(shown * 100) / 100);
      pointer.style.transform = `translate(${m.x - 3}px, ${m.y - 2}px) scale(${m.down ? 0.84 : 1})`;
    },
    /** After the clock has moved by dt ms: CSS transitions and animations move by the same amount. */
    after(dt) {
      noteNow += Math.sign(noteTo - noteNow) * Math.min(Math.abs(noteTo - noteNow), dt / 400);
      note.style.opacity = String(Math.round(noteNow * 100) / 100);
      for (const a of document.getAnimations()) {
        if (over.has(a)) continue;
        let t = seen.get(a);
        const first = t === undefined;
        if (first) {
          t = 0;
          try {
            a.pause();
          } catch {}
        }
        // an animation the stylesheet holds still (words that wait for a flight to end) stays where it is
        const target = a.effect?.target;
        const held = a.animationName && target && getComputedStyle(target, a.effect.pseudoElement ?? undefined).animationPlayState.split(', ').every((s) => s === 'paused');
        if (!held) t += dt;
        seen.set(a, t);
        const end = a.effect?.getComputedTiming().endTime;
        try {
          if (Number.isFinite(end) && t >= end) {
            over.add(a);
            a.finish();
          } else a.currentTime = t;
        } catch {}
      }
    },
    /** The film's own line: under the logo, or in the lower right corner of a page that is not this site. */
    note(text, place) {
      if (text) {
        note.textContent = text;
        const edge = 'clamp(20px, 2.8vw, 40px)';
        Object.assign(note.style, place === 'foot' ? { top: 'auto', left: 'auto', right: edge, bottom: '24px' } : { top: '78px', left: edge, right: 'auto', bottom: 'auto' });
      }
      noteTo = text ? 1 : 0;
    },
    /** The middle of what the film is about to point at. css, and optionally the words it must hold or its place in the list. */
    find({ css, text, has, nth = 0 }) {
      const all = [...document.querySelectorAll(css)].filter((el) => {
        const r = el.getBoundingClientRect();
        const words = (el.getAttribute('aria-label') ?? el.textContent).trim();
        return r.width > 0 && r.height > 0 && (!text || words === text) && (!has || words.includes(has));
      });
      return all[nth === 'middle' ? Math.floor(all.length / 2) : nth < 0 ? all.length + nth : nth] ?? null;
    },
    spot(target) {
      const el = this.find(target);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    },
    /** How far the page must be scrolled, in screens, for a thing to stand at `place` of the window's height. */
    level(target, place) {
      const el = this.find(target);
      if (!el) return null;
      const most = (document.documentElement.scrollHeight - innerHeight) / innerHeight;
      return Math.max(0, Math.min(most, (el.getBoundingClientRect().top + scrollY - place * innerHeight) / innerHeight));
    },
  };
}

class Stage {
  constructor(page, cdp) {
    this.page = page;
    this.cdp = cdp;
    this.ms = 0;
    this.count = 0;
    this.frames = 0;
    this.rolling = false;
    this.sink = null;
    this.scrollPath = null;
    this.mousePath = null;
    this.mouse = { x: W * 0.5, y: H * 0.66, show: false, down: false };
    this.marks = [];
  }
  /** Seconds of film taken so far in this take. */
  get time() {
    return this.frames / FPS;
  }
  /** Seconds the page's clock has been moved, filmed or not. */
  get clock() {
    return this.ms / 1000;
  }
  async tick() {
    const step = STEPS[this.count++ % 3];
    const now = this.clock + step / 1000;
    let y = null;
    if (this.scrollPath) {
      y = this.scrollPath.at(now);
      if (now >= this.scrollPath.end) this.scrollPath = null;
    }
    if (this.mousePath) {
      const k = Math.min(1, (now - this.mousePath.t0) / this.mousePath.len);
      const e = k * k * (3 - 2 * k);
      this.mouse.x = this.mousePath.from.x + (this.mousePath.to.x - this.mousePath.from.x) * e;
      this.mouse.y = this.mousePath.from.y + (this.mousePath.to.y - this.mousePath.from.y) * e;
      if (k >= 1) this.mousePath = null;
      await this.page.mouse.move(this.mouse.x, this.mouse.y);
    }
    await this.page.evaluate(({ y, m }) => globalThis.__film.before(y, m), { y, m: this.mouse });
    await this.page.clock.runFor(step);
    await this.page.evaluate((dt) => globalThis.__film.after(dt), step);
    this.ms += step;
    if (this.rolling) {
      const { data } = await this.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true });
      await this.sink.write(Buffer.from(data, 'base64'));
      this.frames += 1;
    } else await sleep(10);
  }
  async hold(seconds) {
    for (let n = Math.round(seconds * FPS); n > 0; n--) await this.tick();
  }
  /** Runs the clock until the page says yes (a function evaluated in the page), for at most `max` seconds of its clock. */
  async until(fn, arg, max = 30) {
    const end = this.clock + max;
    while (this.clock < end) {
      if (await this.page.evaluate(fn, arg)) return true;
      await this.tick();
    }
    return false;
  }
  /** Runs the take on to a moment of its own filmed time. */
  async to(seconds) {
    while (this.time < seconds - 1e-6) await this.tick();
  }
  /** The scroll, as waypoints [seconds from now, screens from the top], walked smoothly from where the page is. */
  async scroll(points) {
    const from = await this.page.evaluate(() => scrollY / innerHeight);
    this.scrollPath = path([[this.clock, from], ...points.map(([t, v]) => [this.clock + t, v])]);
  }
  /** How many screens the page can be scrolled by. */
  depth() {
    return this.page.evaluate(() => (document.documentElement.scrollHeight - innerHeight) / innerHeight);
  }
  async level(target, place = 0.3) {
    const v = await this.page.evaluate(([t, p]) => globalThis.__film.level(t, p), [target, place]);
    if (v === null) throw new Error(`nothing to scroll to: ${JSON.stringify(target)}`);
    return v;
  }
  /** After the page itself has changed (another document): the film's pointer and note are put back. */
  remount() {
    return this.page.evaluate(inPage);
  }
  async jump(screens) {
    this.scrollPath = null;
    await this.page.evaluate((k) => scrollTo({ top: k === 'end' ? document.documentElement.scrollHeight : k * innerHeight, behavior: 'instant' }), screens);
  }
  async spot(target) {
    if (typeof target.x === 'number') return target;
    const p = await this.page.evaluate((t) => globalThis.__film.spot(t), target);
    if (!p) throw new Error(`nothing to point at: ${JSON.stringify(target)}`);
    return p;
  }
  /** The pointer glides to a thing on the page, or to a point. */
  async glide(target, seconds = 0.8) {
    const to = await this.spot(target);
    this.mouse.show = true;
    this.mousePath = { from: { x: this.mouse.x, y: this.mouse.y }, to, t0: this.clock, len: seconds };
    await this.hold(seconds);
  }
  async press() {
    this.mouse.down = true;
    await this.page.mouse.down();
    await this.tick();
    await this.tick();
  }
  async release() {
    this.mouse.down = false;
    await this.page.mouse.up();
    await this.tick();
  }
  async click(target, { move = 0.8, rest = 0.35 } = {}) {
    // a thing below the window, or at its very edge, is scrolled up to where it can be seen being pressed
    const at = await this.spot(target);
    if (at.y > H * 0.9 || at.y < H * 0.14) {
      await this.scroll([[0.9, await this.level(target, 0.7)]]);
      await this.hold(1.0);
    }
    await this.glide(target, move);
    await this.hold(0.12);
    await this.press();
    await this.release();
    await this.hold(rest);
  }
  /** Drags from where the pointer is by dx, dy over some seconds. */
  async drag(dx, dy, seconds) {
    await this.press();
    this.mousePath = { from: { x: this.mouse.x, y: this.mouse.y }, to: { x: this.mouse.x + dx, y: this.mouse.y + dy }, t0: this.clock, len: seconds };
    await this.hold(seconds);
    await this.release();
  }
  async type(text, per = 0.07) {
    for (const ch of text) {
      await this.page.keyboard.type(ch);
      await this.hold(per);
    }
  }
  hidePointer() {
    this.mouse.show = false;
  }
  note(text, place = 'head') {
    return this.page.evaluate(([t, p]) => globalThis.__film.note(t, p), [text, place]);
  }
  /** A spoken scene starts here; its voice comes in `lead` seconds later. */
  scene(id, lead = 0.5) {
    this.marks.push({ id, start: +this.time.toFixed(3), voiceAt: +(this.time + lead).toFixed(3) });
    console.log(`  ${id} at ${this.time.toFixed(2)} s`);
  }
  /** The scene with this voice has had its say (lengths.json) and `tail` seconds more. */
  async said(id, voice, tail = 0.6) {
    const mark = this.marks.find((m) => m.id === id);
    await this.to(mark.voiceAt + voice[id] + tail);
  }
  /** The world is built and at rest. */
  async settle(max = 30) {
    await this.until(() => !!globalThis.__scene?.placed && !!globalThis.__scene?.drawn && !document.documentElement.dataset.fly && !document.querySelector('main[aria-busy="true"]'), null, max);
    await this.page.evaluate(() => {
      globalThis.__filmSettled = false;
      globalThis.__scene.settled().then(() => (globalThis.__filmSettled = true));
    });
    await this.until(() => globalThis.__filmSettled, null, max);
  }
  /** The site's own passage, used as the film's cut: the lens lifts into cloud at the end of a take... */
  async flyOut() {
    await this.page.evaluate(() => {
      document.documentElement.dataset.fly = 'out';
      globalThis.__scene.rig.fly(1, 900, 1);
    });
    await this.hold(0.94);
  }
  /** ...and comes down out of it at the start of the next. Call `under` off camera, then `flyIn` on camera. */
  async under() {
    await this.page.evaluate(() => {
      document.documentElement.dataset.fly = 'in';
      globalThis.__scene.rig.fly(1, 1, 1);
    });
    await this.hold(0.3);
  }
  async flyIn() {
    await this.page.evaluate(() => {
      globalThis.__scene.rig.snap();
      globalThis.__scene.rig.fly(0, 1300, 1);
    });
    await this.hold(0.4);
    await this.page.evaluate(() => delete document.documentElement.dataset.fly);
  }
}

/** One take's frames go straight into its video file. */
function sinkTo(file) {
  const ff = spawn(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0',
      '-vf', 'scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-r', String(FPS), file],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );
  const closed = new Promise((ok, fail) => ff.on('close', (code) => (code === 0 ? ok() : fail(new Error(`ffmpeg left with ${code}`)))));
  return {
    write: (buf) => new Promise((ok) => (ff.stdin.write(buf) ? ok() : ff.stdin.once('drain', ok))),
    end: () => {
      ff.stdin.end();
      return closed;
    },
  };
}

// where the takes are filmed from
const bases = {};
const servers = [];
const liveArg = flag('live', '');
if (/^https?:/.test(liveArg)) bases.live = liveArg.replace(/\/$/, '');
else if (liveArg) {
  servers.push(await serve(liveArg, 4641));
  bases.live = 'http://127.0.0.1:4641';
}
const voice = Object.fromEntries(JSON.parse(readFileSync(join(work, 'voice', 'lengths.json'), 'utf8')).map((l) => [l.id, l.seconds]));
const takes = TAKES.filter((t) => !only.length || only.includes(t.id));
if (takes.some((t) => t.base === 'live') && !bases.live) throw new Error('the live takes need --live=<chain build folder or address>');
if (takes.some((t) => t.base === 'preview')) {
  const dir = join(work, 'preview-build');
  if (!existsSync(join(dir, 'index.html')) || flag('rebuild', '')) build(dir);
  servers.push(await serve(dir, 4642));
  bases.preview = 'http://127.0.0.1:4642';
}

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
try {
  for (const take of takes) {
    if (!take.url && !bases[take.base]) throw new Error(`take ${take.id} needs --${take.base}`);
    const t0 = Date.now();
    console.log(`take ${take.id}: ${take.what}`);
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, colorScheme: 'dark' });
    const page = await context.newPage();
    const said = [];
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && said.push(`${m.type()}: ${m.text()}`));
    page.on('pageerror', (e) => said.push(`pageerror: ${e.message}`));
    await page.clock.install();
    const cdp = await context.newCDPSession(page);
    const stage = new Stage(page, cdp);
    const file = join(work, 'takes', `${take.id}.mp4`);
    stage.sink = sinkTo(file);
    // the site treats a driven browser as a test and skips its passages, unless the address asks for them
    const address = take.url ?? `${bases[take.base]}${take.path}${take.path.includes('?') ? '&' : '?'}arrival=1`;
    await page.goto(address, { waitUntil: take.url ? 'networkidle' : 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(inPage);
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 50));
    try {
      await take.play(stage, { voice, W, H });
    } catch (e) {
      // what the page showed when the take lost its way
      stage.rolling = false;
      await page.screenshot({ path: join(work, 'takes', `${take.id}-lost.jpg`), type: 'jpeg', quality: 80 }).catch(() => {});
      console.error(`  lost at ${stage.time.toFixed(2)} s on ${page.url()}: ${e.message}\n  words in a sheet: ${await page.evaluate(() => [...document.querySelectorAll('section.sheet')].map((x) => x.innerText.replace(/\s+/g, ' ')).join(' | ')).catch(() => '')}`);
      await stage.sink.end().catch(() => {});
      await context.close();
      process.exitCode = 1;
      continue;
    }
    stage.rolling = false;
    await stage.sink.end();
    writeFileSync(join(work, 'takes', `${take.id}.json`), JSON.stringify({ id: take.id, frames: stage.frames, seconds: +(stage.frames / FPS).toFixed(3), scenes: stage.marks }, null, 2));
    console.log(`  ${stage.frames} frames, ${(stage.frames / FPS).toFixed(1)} s of film in ${((Date.now() - t0) / 1000).toFixed(0)} s${said.length ? `\n  the console said:\n   ${[...new Set(said)].slice(0, 8).join('\n   ')}` : ''}`);
    await context.close();
  }
} finally {
  await browser.close();
  for (const s of servers) s.close();
}
