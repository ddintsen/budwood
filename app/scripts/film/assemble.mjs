// Joins the takes capture.mjs filmed, lays the voice over them where each scene starts, and writes the film:
//
//   node scripts/film/assemble.mjs <work folder> [<site media folder>]
//
// <work>/budwood-story-1080.mp4   the full-size film, for uploading elsewhere
// <media>/budwood-story.mp4       1280 by 720 for the site, with its poster (.jpg) and its captions (.vtt)
//
// The captions are the narration itself, timed by the sentence starts the voice service reported (voice.py).
// Music: a file named music.wav (or .mp3, .m4a) in the work folder is laid under the voice. bed.sh writes it from
// the ready-made piece named in MUSIC.txt, whose credit goes into the film file and its captions file.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ORDER } from './takes.mjs';

const work = resolve(process.argv[2] ?? '');
const media = resolve(process.argv[3] ?? join(work, 'site'));
if (!process.argv[2]) {
  console.error('usage: node scripts/film/assemble.mjs <work folder> [<site media folder>]');
  process.exit(2);
}
mkdirSync(media, { recursive: true });
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });
const voice = Object.fromEntries(JSON.parse(readFileSync(join(work, 'voice', 'lengths.json'), 'utf8')).map((l) => [l.id, l]));

// where each take and each spoken scene falls in the whole film
let at = 0;
const scenes = [];
const list = [];
const span = {};
for (const id of ORDER) {
  const take = JSON.parse(readFileSync(join(work, 'takes', `${id}.json`), 'utf8'));
  span[id] = [at, at + take.seconds];
  for (const s of take.scenes) scenes.push({ id: s.id, take: id, start: +(at + s.start).toFixed(3), voiceAt: +(at + s.voiceAt).toFixed(3), voiceEnd: +(at + s.voiceAt + voice[s.id].seconds).toFixed(3) });
  list.push(`file '${join(work, 'takes', `${id}.mp4`).replace(/\\/g, '/')}'`);
  at += take.seconds;
}
const total = +at.toFixed(3);
for (let i = 1; i < scenes.length; i++) if (scenes[i].voiceAt < scenes[i - 1].voiceEnd) throw new Error(`${scenes[i].id} would speak over ${scenes[i - 1].id}`);
writeFileSync(join(work, 'takes.txt'), list.join('\n'));

// the picture: the takes one after another, as they were filmed
ff(['-f', 'concat', '-safe', '0', '-i', join(work, 'takes.txt'), '-c', 'copy', join(work, 'picture.mp4')]);

// the voice: each scene's reading starts at its moment; one loudness for the whole film
const inputs = scenes.flatMap((s) => ['-i', join(work, 'voice', `${s.id}.mp3`)]);
const laid = scenes.map((s, i) => `[${i}:a]aresample=48000,adelay=${Math.round(s.voiceAt * 1000)}:all=1[v${i}]`).join(';');
const mix = `${laid};${scenes.map((_, i) => `[v${i}]`).join('')}amix=inputs=${scenes.length}:normalize=0,apad=whole_dur=${total},loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=out:st=${(total - 1.4).toFixed(2)}:d=1.4,aformat=channel_layouts=stereo[a]`;
ff([...inputs, '-filter_complex', mix, '-map', '[a]', '-t', String(total), '-c:a', 'pcm_s16le', '-ar', '48000', join(work, 'voice.wav')]);

// The music, if the work folder has any (bed.sh writes it from the ready-made piece; any file with that name is used
// the same way). It steps back while the voice speaks and comes forward a little between the scenes.
const music = ['music.wav', 'music.mp3', 'music.m4a'].map((name) => join(work, name)).find((file) => existsSync(file));
let sound = join(work, 'voice.wav');
if (music) {
  const heard = spawnSync('ffmpeg', ['-hide_banner', '-i', music, '-af', 'volumedetect', '-vn', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const mean = Number(/mean_volume: (-?[\d.]+) dB/.exec(heard)?.[1] ?? -20);
  const BED = -27; // the music's mean level in the film where nobody speaks
  const graph = [
    `[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${total},volume=${(BED - mean).toFixed(1)}dB,afade=t=in:d=0.5,afade=t=out:st=${(total - 3.2).toFixed(2)}:d=3.2[m]`,
    '[0:a]asplit[say][key]',
    '[m][key]sidechaincompress=threshold=0.03:ratio=1.9:attack=200:release=1300:knee=6,asplit[bed][alone]',
    '[say][bed]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.85:level=false[a]',
  ].join(';');
  sound = join(work, 'sound.wav');
  // bed.wav is the music alone as it sits in the film, kept for checking its level against the voice
  ff(['-i', join(work, 'voice.wav'), '-i', music, '-filter_complex', graph, '-map', '[a]', '-t', String(total), '-c:a', 'pcm_s16le', '-ar', '48000', sound,
    '-map', '[alone]', '-t', String(total), '-c:a', 'pcm_s16le', '-ar', '48000', join(work, 'bed.wav')]);
}

// A take of somebody else's page (gno.land's) has no cloud of ours to pass through: it comes up out of the colour the
// take before it ended on, and goes into the colour the next one starts with.
const SOFT = ['G'];
const DIP = 0.4;
const tone = (t) => {
  const px = execFileSync('ffmpeg', ['-loglevel', 'error', '-ss', t.toFixed(3), '-i', join(work, 'picture.mp4'), '-frames:v', '1', '-vf', 'scale=1:1:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
  return `0x${[...px.subarray(0, 3)].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
};
const soft = SOFT.filter((id) => span[id]).flatMap((id) => {
  const [a, b] = span[id];
  const dips = [];
  if (a > 0) dips.push(`fade=t=in:st=${a.toFixed(3)}:d=${DIP}:color=${tone(a - 0.05)}:enable='gte(t,${a.toFixed(3)})*lt(t,${(a + DIP).toFixed(3)})'`);
  if (b < total) dips.push(`fade=t=out:st=${(b - DIP).toFixed(3)}:d=${DIP}:color=${tone(b + 0.02)}:enable='gte(t,${(b - DIP).toFixed(3)})*lt(t,${b.toFixed(3)})'`);
  return dips;
});

// the film, twice: full size, and the size the site shows
const fade = [...soft, `fade=t=out:st=${(total - 1.2).toFixed(2)}:d=1.2`].join(',');
const credit = readFileSync(new URL('./MUSIC.txt', import.meta.url), 'utf8').trim();
const tags = ['-metadata', 'title=Budwood: leave something that keeps growing', '-metadata', `comment=Filmed from budwood.click and its preview build. The voice is synthetic. ${credit}`];
ff(['-i', join(work, 'picture.mp4'), '-i', sound, '-vf', fade, '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-g', '60',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', ...tags, join(work, 'budwood-story-1080.mp4')]);
ff(['-i', join(work, 'picture.mp4'), '-i', sound, '-vf', `scale=1280:720:flags=lanczos,${fade}`, '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '24', '-maxrate', '2600k', '-bufsize', '5200k',
  '-pix_fmt', 'yuv420p', '-g', '60', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', ...tags, join(media, 'budwood-story.mp4')]);
// the poster: the tree, its keeper and his lantern, in the flight toward the crown, when no words stand in the frame
ff(['-ss', '10.6', '-i', join(work, 'picture.mp4'), '-frames:v', '1', '-vf', 'scale=1280:720:flags=lanczos', '-q:v', '3', join(media, 'budwood-story.jpg')]);

// the captions: a long sentence is shown in two parts, split at a comma near its middle
const stamp = (t) => {
  const ms = Math.round(t * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}.${p(ms % 1000, 3)}`;
};
const cues = [];
for (const s of scenes) {
  for (const c of voice[s.id].cues) {
    const text = c.text.trim();
    const cut = text.length > 84 ? [...text.matchAll(/, /g)].map((m) => m.index + 1).sort((a, b) => Math.abs(a - text.length / 2) - Math.abs(b - text.length / 2))[0] : 0;
    if (cut) {
      const mid = c.start + (c.end - c.start) * (cut / text.length);
      cues.push([s.voiceAt + c.start, s.voiceAt + mid, text.slice(0, cut).trim()], [s.voiceAt + mid, s.voiceAt + c.end, text.slice(cut).trim()]);
    } else cues.push([s.voiceAt + c.start, s.voiceAt + c.end, text]);
  }
}
for (let i = 0; i < cues.length - 1; i++) cues[i][1] = Math.min(cues[i][1], cues[i + 1][0]);
writeFileSync(join(media, 'budwood-story.vtt'), `WEBVTT\n\nNOTE\n${credit}\n\n${cues.map(([a, b, text]) => `${stamp(a)} --> ${stamp(b)}\n${text}`).join('\n\n')}\n`);
writeFileSync(join(work, 'film.json'), JSON.stringify({ seconds: total, scenes }, null, 2));
const m = Math.floor(total / 60);
console.log(`the film: ${m}:${String(Math.round(total - m * 60)).padStart(2, '0')}, ${scenes.length} spoken scenes, ${cues.length} captions, ${music ? 'with music' : 'no music'}`);
