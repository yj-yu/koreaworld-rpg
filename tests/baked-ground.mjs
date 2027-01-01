// Baked props of Seoul (awnings, shop fronts, hanok gates, villa entrances, street furniture, church crosses) stand on the ground of today.
// Terrain, road and building steps move the ground under rows that were baked before. This test measures every row, whatever step was last.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { offGround } from '../scripts/lib/baked-feet.mjs';
import { FILES } from '../scripts/bake-props.mjs';

const SEEN = 1, MANY = 250; // a metre shows at once, a small step counts only when it moved a whole quarter
const rows = JSON.parse(fs.readFileSync(new URL('../public/chunks/bake.json', import.meta.url), 'utf8'));
const FIX = 'Run node scripts/resnap-baked-ground.mjs and commit public/chunks/bake*.json and public/props/seoul-churches.js';
const say = ({ row, y }) => `${FILES[row[0]]} at ${row[1]},${row[3]}: ${row[2]} m, belongs at ${y} m`;

// A gate, an awning and a hydrant lifted or sunk by hand are found and sent back to where they were.
const probe = ['hanok-gate', 'commercial-awning', 'villa-stair-entry', 'seoul-hydrant', 'church-cross'].map(n => rows.find(r => r[0] === FILES.indexOf(n)));
const wrong = probe.map((r, i) => [r[0], r[1], r[2] + (i % 2 ? -3 : 3), ...r.slice(3)]);
const off = await offGround([...rows, ...wrong]);
const caught = new Map(off.filter(o => wrong.includes(o.row)).map(o => [o.row, o.y]));
wrong.forEach((r, i) => assert.ok(Math.abs(caught.get(r) - probe[i][2]) < .8, `${FILES[r[0]]} moved by 3 m was not put back (${caught.get(r)} for ${probe[i][2]})`));

const real = off.filter(o => !wrong.includes(o.row)), seen = real.filter(o => Math.abs(o.y - o.row[2]) > SEEN);
assert.equal(seen.length, 0, `${seen.length} baked props float or sink by more than ${SEEN} m, first ${seen.length && say(seen[0])}. ${FIX}`);
assert.ok(real.length <= MANY, `${real.length} baked props are off the ground, first ${real.length && say(real[0])}. ${FIX}`);

// The 1 km files the game loads hold the same heights.
const key = r => r.slice(0, 5).join(), want = new Map();
for (const r of rows) { const k = Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3); (want.get(k) || want.set(k, new Set()).get(k)).add(key(r)); }
for (const [k, set] of want) for (const r of JSON.parse(fs.readFileSync(new URL(`../public/chunks/bake_${k}.json`, import.meta.url), 'utf8'))) assert.ok(set.has(key(r)), `bake_${k}.json differs from bake.json. ${FIX}`);
console.log(`baked-ground ok: ${rows.length} props, ${real.length} a little off`);
process.exit(0);
