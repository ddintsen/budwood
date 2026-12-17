// Check Budwood on Gno.land mainnet from your own terminal:
//   node tools/check-mainnet.mjs
//
// It needs Node 18 or newer and a copy of this repository: nothing to install, no wallet, no key.
// It only reads, through the public RPC (or yours: --rpc https://your-node), and checks that
//   - the growth rules and the orchard on mainnet are the code in realm/,
//   - every tree, grown here in JavaScript and then by the contract on mainnet, is the same
//     drawing down to the last byte (the two SHA-256 sums are compared).
// Exit code: 0 every check passed, 1 a check failed, 2 mainnet could not be read.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { grow } from '../prototype/first-frame/grow.mjs';
import { pictureSVG } from '../prototype/first-frame/draw.mjs';

const OWNER = 'g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a';
const GROWTH = `gno.land/p/${OWNER}/growth`;
const ORCHARD = `gno.land/r/${OWNER}/orchard`;
const FOLDER = new URL('../realm/', import.meta.url);
const flag = process.argv.indexOf('--rpc');
const RPC = flag > 0 ? process.argv[flag + 1] : 'https://rpc.gno.land';

let passed = 0, failed = 0;
function check(ok, text) {
  if (ok) passed++; else failed++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${text}`);
}

async function getJSON(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${new URL(url).host} answered HTTP ${response.status}`);
  return response.json();
}

async function query(path, data) {
  const quoted = (text) => encodeURIComponent(`"${text}"`);
  const answer = await getJSON(`${RPC}/abci_query?path=${quoted(path)}&data=${quoted(Buffer.from(data).toString('base64'))}`);
  const { Data, Error: refused } = answer.result.response.ResponseBase;
  if (refused) throw new Error(`mainnet refused ${path}: ${JSON.stringify(refused).slice(0, 200)}`);
  return Buffer.from(Data ?? '', 'base64').toString('utf8');
}

// The sources carry placeholder paths; the upload writes the real address in (tools/pack-realm.mjs).
const withAddress = (text) => text.replaceAll('\r\n', '\n')
  .replaceAll('gno.land/p/budwood/growth', GROWTH)
  .replaceAll('/r/budwood/orchard', `/r/${OWNER}/orchard`);

async function compareCode(path, folder) {
  const onChain = (await query('vm/qfile', path)).split('\n').filter((name) => name.endsWith('.gno')).sort();
  const here = readdirSync(new URL(`${folder}/`, FOLDER)).filter((name) => name.endsWith('.gno') && !name.endsWith('_test.gno')).sort();
  const different = [];
  for (const name of onChain.filter((file) => here.includes(file))) {
    const repository = withAddress(readFileSync(new URL(`${folder}/${name}`, FOLDER), 'utf8'));
    if (await query('vm/qfile', `${path}/${name}`) !== repository) different.push(name);
  }
  check(onChain.join() === here.join() && !different.length, different.length
    ? `${folder}: different in ${different.join(', ')}`
    : `${folder}: ${onChain.length} files, the same as realm/${folder}`);
}

// The tree's facts as the contract keeps them, written as the Gno value its growth rules take.
const gnoTree = (tree, grafts) => `Tree{Seed:${tree.seed},Habit:${tree.habit},Blossom:${tree.blossom},Leaf:${tree.leaf},Age:${tree.age},Elong:${tree.elong},Grafts:[]Graft{${
  grafts.map((g) => `{On:${g.on},At:${g.at},Bound:${g.bound},Seed:${g.seed},Habit:${g.habit},Blossom:${g.blossom},Leaf:${g.leaf}}`).join(',')}}}`;

async function main() {
  const { sync_info: tip, node_info: node } = (await getJSON(`${RPC}/status`)).result;
  if (node.network !== 'gnoland-1') throw new Error(`${RPC} serves ${node.network}, not gnoland-1`);
  console.log(`${node.network}, block ${tip.latest_block_height}, read from ${RPC}\n`);

  console.log(`Code published by ${OWNER}`);
  await compareCode(GROWTH, 'p/growth');
  await compareCode(ORCHARD, 'r/orchard');

  const count = Number(/\((\d+) int\)/.exec(await query('vm/qeval', `${ORCHARD}.Count()`))[1]);
  console.log(`\n${count} trees, each grown here and then by the contract`);
  for (let id = 1; id <= count; id++) {
    const answer = await query('vm/qeval', `${ORCHARD}.TreeJSON(${id})`); // ("…a JSON text, quoted…" string)
    const tree = JSON.parse(JSON.parse(answer.slice(1, answer.lastIndexOf(' string)'))));
    const grafts = tree.grafts.filter((graft) => !graft.prunedAt); // a pruned branch is remembered but no longer drawn
    const here = createHash('sha256').update(pictureSVG(grow({ ...tree, grafts, elongation: tree.elong }))).digest('hex');
    const there = /[0-9a-f]{64}/.exec(await query('vm/qeval', `${GROWTH}.Digest(PictureSVG(Grow(${gnoTree(tree, grafts)})))`))?.[0];
    check(here === there, here === there
      ? `tree ${String(id).padEnd(3)} ${here.slice(0, 16)}…  ${tree.name}${tree.parent ? `, ${tree.how === 'gift' ? 'a gift' : 'a cutting'} from tree ${tree.parent}` : ''}`
      : `tree ${id}: here ${here}, on mainnet ${there}`);
  }
  console.log(failed ? `\n${failed} of ${passed + failed} checks failed.` : `\nAll ${passed} checks passed.`);
  process.exitCode = failed ? 1 : 0;
}

main().catch((error) => {
  console.error(`\nMainnet could not be read: ${error.message}`);
  process.exitCode = 2;
});
