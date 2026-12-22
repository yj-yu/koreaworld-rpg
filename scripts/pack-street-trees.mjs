// Packs the tree skeletons the game grows into public/models/street-trees.bin (public/props-ext/tree-grow.js reads it).
// Source: the tree file of bikenyc (https://bikenyc.netlify.app, files/green__trees-8975ded1c2.bin), published by its author for
// reuse. Only the species that stand on Korean streets are kept, under the slot names of the game's tree pools.
// The elm skeleton stands in for zelkova: the same family and the same vase shaped crown (an estimate, not a survey).
// The pine skeleton is a cone shaped forest pine. redPine() below bends it into the habit of a red pine on a Korean street:
// a slightly crooked bare trunk under a flat, spreading crown. The proportions are an estimate by eye, not a survey.
// Use: node scripts/pack-street-trees.mjs <green__trees-8975ded1c2.bin>
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readTrees } from '../public/props-ext/tree-grow.js';

const KEEP = { gink: 'ginkgo.a', zelk: 'elm.a', plan: 'plane.a', chry: 'cherry.a', pine: 'pine.a' };

let raw = fs.readFileSync(process.argv[2]);
if (raw[0] === 0x1f && raw[1] === 0x8b) raw = gunzipSync(raw);
const { heads, body } = readTrees(new Uint8Array(raw));
const bytes = (from, n) => Buffer.from(body.buffer, body.byteOffset + from, n);
const parts = [], out = [];
let at = 0;
const add = part => { const from = at; parts.push(part); at += part.length; return from; };
for (const [name, source] of Object.entries(KEEP)) {
  const { high, wide, chains, points, sprays, lengthsAt, woodAt, spraysAt } = heads.find(h => h.name === source);
  const tree = { high, wide, lengths: bytes(lengthsAt, chains * 2), wood: bytes(woodAt, points * 10), sprays: bytes(spraysAt, sprays * 22) };
  if (name === 'pine') redPine(tree);
  out.push({ name, high: tree.high, wide: tree.wide, chains: tree.lengths.length / 2, sprays: tree.sprays.length / 22,
    lengthsAt: add(tree.lengths), woodAt: add(tree.wood), spraysAt: add(tree.sprays) });
}

function redPine(tree) {
  const UNIT = 1200, read = (b, at) => [0, 2, 4].map(k => b.readInt16LE(at + k) / UNIT), chains = [];
  for (let c = 0, at = 0; c < tree.lengths.length / 2; c++) {
    const n = tree.lengths.readUInt16LE(c * 2);
    chains.push({ n, wood: Buffer.from(tree.wood.subarray(at, at += n * 10)) });
  }
  // Drop the low branches with everything that grows on them: each part belongs to the chain it stands closest to.
  const points = chains.map(({ n, wood }) => Array.from({ length: n }, (_, i) => read(wood, i * 10)));
  const parent = (p, before) => {
    let best = 0, near = 1e9;
    for (let c = 0; c < before; c++) for (const q of points[c]) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < near) { near = d; best = c; } }
    return best;
  };
  const gone = [];
  chains.forEach((c, i) => { const up = i && parent(points[i][0], i); gone[i] = i > 0 && (gone[up] || !up && points[i][0][1] < tree.high * .42); });
  const kept = [];
  for (let at = 0; at < tree.sprays.length; at += 22) {
    const spray = Buffer.from(tree.sprays.subarray(at, at + 22)), p = read(spray, 0);
    if (gone[parent(p, chains.length)] || p[1] < tree.high * .4) continue;
    // Red pine carries its needles in flat pads: lay each spray down along its branch and stand a shorter one across it for depth.
    let [ax, ay, az] = [6, 7, 8].map(k => spray.readInt8(k) / 127); ay = ay * .4 + .16;
    const put = (b, at, v) => { const m = Math.hypot(...v) || 1; v.forEach((c, k) => b.writeInt8(Math.max(-127, Math.min(127, Math.round(c / m * 127))), at + k)); };
    const m = Math.hypot(ax, ay, az); ax /= m; ay /= m; az /= m;
    put(spray, 6, [ax, ay, az]); put(spray, 9, [-ax * ay, 1 - ay * ay, -az * ay]);
    spray[15] = Math.min(255, spray[15] * 1.25);
    const cross = Buffer.from(spray);
    put(cross, 9, [-az, .25, ax]);
    cross[15] *= .7;
    kept.push(spray, cross);
  }
  // Bend the rest: the crown spreads and flattens towards the top, the trunk leans one way and back.
  const smooth = t => (t = Math.min(1, Math.max(0, t))) * t * (3 - 2 * t);
  // and the pads gather in storeys with air between them
  const STOREY = tree.high * .13, foot = tree.high * .45;
  const layer = y => y < foot ? y : y + STOREY * .13 * Math.sin((y - foot) / STOREY * 2 * Math.PI);
  let high = 0, wide = 0;
  const bend = (b, at) => {
    const [x, y, z] = read(b, at), t = y / tree.high, spread = 1 + .85 * smooth((t - .45) / .45);
    const p = [x * spread + tree.high * .035 * Math.sin(Math.max(0, t) * 5), layer(t > .55 ? tree.high * (.55 + (t - .55) * .72) : y), z * spread + tree.high * .02 * Math.sin(Math.max(0, t) * 7)];
    p.forEach((v, k) => b.writeInt16LE(Math.round(v * UNIT), at + k * 2));
    high = Math.max(high, p[1]); wide = Math.max(wide, Math.hypot(p[0], p[2]));
  };
  const alive = chains.filter((_, i) => !gone[i]);
  for (const { n, wood } of alive) for (let i = 0; i < n; i++) bend(wood, i * 10);
  for (const spray of kept) {
    bend(spray, 0);
    const [ax, ay, az, fx, , fz] = [6, 7, 8, 9, 10, 11].map(k => spray.readInt8(k) / 127), size = spray[15] / 150;
    high = Math.max(high, read(spray, 0)[1] + Math.max(0, ay) * size + Math.abs(az * fx - ax * fz) * size / 2);
  }
  tree.high = high; tree.wide *= wide / Math.max(...points.flat().map(p => Math.hypot(p[0], p[2])));
  tree.lengths = Buffer.concat(alive.map(({ n }) => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; }));
  tree.wood = Buffer.concat(alive.map(c => c.wood)); tree.sprays = Buffer.concat(kept);
}
const json = Buffer.from(JSON.stringify(out)), size = Buffer.alloc(4);
size.writeUInt32LE(json.length);
const file = Buffer.concat([size, json, ...parts]);
fs.writeFileSync(new URL('../public/models/street-trees.bin', import.meta.url), file);
console.log('street-trees.bin ' + file.length + ' bytes, ' + out.map(h => h.name).join(', '));
