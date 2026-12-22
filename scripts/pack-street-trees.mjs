// Packs the tree skeletons the game grows into public/models/street-trees.bin (public/props-ext/tree-grow.js reads it).
// Source: the tree file of bikenyc (https://bikenyc.netlify.app, files/green__trees-8975ded1c2.bin), published by its author for
// reuse. Only the species that stand on Korean streets are kept, under the slot names of the game's tree pools.
// The elm skeleton stands in for zelkova: the same family and the same vase shaped crown (an estimate, not a survey).
// Use: node scripts/pack-street-trees.mjs <green__trees-8975ded1c2.bin>
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readTrees } from '../public/props-ext/tree-grow.js';

const KEEP = { gink: 'ginkgo.a', zelk: 'elm.a', plan: 'plane.a', chry: 'cherry.a' };

let raw = fs.readFileSync(process.argv[2]);
if (raw[0] === 0x1f && raw[1] === 0x8b) raw = gunzipSync(raw);
const { heads, body } = readTrees(new Uint8Array(raw));
const bytes = (from, n) => Buffer.from(body.buffer, body.byteOffset + from, n);
const parts = [], out = [];
let at = 0;
const add = part => { const from = at; parts.push(part); at += part.length; return from; };
for (const [name, source] of Object.entries(KEEP)) {
  const { high, wide, chains, points, sprays, lengthsAt, woodAt, spraysAt } = heads.find(h => h.name === source);
  out.push({ name, high, wide, chains, sprays,
    lengthsAt: add(bytes(lengthsAt, chains * 2)), woodAt: add(bytes(woodAt, points * 10)), spraysAt: add(bytes(spraysAt, sprays * 22)) });
}
const json = Buffer.from(JSON.stringify(out)), size = Buffer.alloc(4);
size.writeUInt32LE(json.length);
const file = Buffer.concat([size, json, ...parts]);
fs.writeFileSync(new URL('../public/models/street-trees.bin', import.meta.url), file);
console.log('street-trees.bin ' + file.length + ' bytes, ' + out.map(h => h.name).join(', '));
