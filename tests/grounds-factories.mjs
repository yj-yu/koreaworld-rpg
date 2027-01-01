// The yards of factories: rules of the hours, every kind built on level and on rough ground in each of its states, the store, and guessed car parks that give way
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { ISO, LORRIES, NAMES, TALL, boxOf, decode, unpack } from '../public/grounds/factories/format.js';
import { factoryRings, ringOf } from '../public/grounds/factories/real.js';
import { lit, lorryAt, open, share, working } from '../public/grounds/factories/rules.js';
import * as skyline from '../public/grounds/factories/skyline.js';
import * as theme from '../public/grounds/factories/theme.js';
import { createStore } from '../public/grounds/store.js';
import { inside, placer } from '../scripts/lib/grounds/shapes.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const DATA = new URL('../public/data/grounds/', import.meta.url);
const pairs = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
const own = { ...theme, build: (s, env, out) => theme.build(s, env, Object.assign(out, { coll: [] })) };

// ---- rules ----

const tuesday = { day: 120, hour: 10, weekday: 2, holiday: false };
const night = { ...tuesday, hour: 2 };
const sunday = { ...tuesday, weekday: 0 };
assert(working(tuesday) && !working(night) && !working(sunday) && !working({ ...tuesday, holiday: true }) && open(tuesday) && !open(sunday));
for (const shift of [0, 1]) assert(share(tuesday, shift) > share(night, shift) && share(night, shift) > share(sunday, shift), 'fewer lorries at night, fewest on Sunday');
assert(share(night, 1) > share(night, 0) && lit({ shift: 1 }, night) && !lit({ shift: 0 }, night) && lit({ shift: 0 }, tuesday));
const parked = clock => Array.from({ length: 4000 }, (_, seed) => lorryAt({ seed, shift: 0, alone: 13.6 }, clock));
assert(Math.abs(parked(tuesday).filter(Boolean).length / 4000 - share(tuesday, 0)) < .03);
assert.deepEqual(parked(tuesday), parked({ ...tuesday, hour: 11 }), 'a lorry stays for hours');
assert(Array.from({ length: 500 }, (_, seed) => lorryAt({ seed, shift: 1, alone: 0 }, night)).every(v => v !== 1), 'a rigid lorry leaves no trailer');
assert(LORRIES.every(l => l.long <= 16.7) && ISO[40] === 12.192 && ISO[20] === 6.058);

// ---- the kinds, as they are in the tiles ----

const { groups } = JSON.parse(readFileSync(new URL('index.json', DATA)));
const tiles = groups.factories;
const all = [];
for (let i = 0; i < tiles.length; i += 2) {
  for (const row of decodeTile(new Uint8Array(readFileSync(new URL(tileName('factories', tiles[i], tiles[i + 1]), DATA))))) all.push(unpack(row, tiles[i] * TILE + row[0] / 10, tiles[i + 1] * TILE + row[1] / 10));
}
const level = await testEnv({ H: () => 12, day: 120, hour: 10, weekday: 2 });
const rough = await testEnv({ H: (x, z) => 20 + .02 * x + .12 * Math.sin(x / 9) * Math.cos(z / 12), day: 20, hour: 2, weekday: 0 });
const FAR = { gantry: 15, silos: 16, columns: 29, flue: 19 }; // metres of the high ones
const most = {};
for (const kind of NAMES) {
  const list = all.filter(s => s.kind === kind);
  assert(list.length > 3, `${kind} stands ${list.length} times`);
  // the largest of its kind, and some others with other looks, loads and forms
  const by = f => [...list].sort((a, b) => f(b) - f(a))[0];
  const samples = [by(s => s.r), by(s => (s.tiers || 1) * s.r), by(s => s.high || 0), ...new Map(list.map(s => [[s.load, s.form, s.type, s.feet].join(), s])).values(), ...[.2, .5, .8].map(t => list[Math.floor(t * list.length)])];
  let seen = 0;
  for (const found of samples) {
    for (const env of [level, rough]) {
      for (const version of kind === 'lorry' ? [0, 1, 2] : [0, 1]) {
        if (version === 1 && kind === 'lorry' && !LORRIES[found.type].alone) continue;
        const site = { ...found, x: 40, z: -30, version };
        const a = checkSite(own, site, env, { high: FAR[kind] || 14, deep: 2.6 });
        if (kind === 'lorry' && !version) {
          assert.deepEqual(a.tris, [0, 0], 'the place is empty');
          continue;
        }
        if (env === level) assert(a.tris[0] > 0, `${kind} is seen`);
        if (a.tris[0]) seen++;
        a.shapes.forEach((g, i) => assert(outward(g) > .985, `${kind}: ${outward(g).toFixed(3)} of side ${i} looks outward`));
        a.tris.forEach((t, i) => { (most[kind] ||= [0, 0])[i] = Math.max(most[kind][i], t); });
      }
    }
  }
  assert(seen, kind);
}

// lamps shine only where somebody works
const glow = version => Math.max(...buildSite(own, { ...all.find(s => s.kind === 'lamp'), x: 0, z: 0, version }, level).shapes[0].k.filter((_, i) => i % 4 === 1));
assert(glow(1) === 255 && glow(0) === 0);

// a yard is no place for what the running game has there
const busy = await testEnv({ H: () => 12, free: () => false });
for (const kind of ['goods', 'boxes', 'dock', 'steel', 'silos', 'green', 'lamp']) assert.deepEqual(buildSite(own, { ...all.find(s => s.kind === kind) }, busy).tris, [0, 0], kind);

// ---- the store and both modules ----

const get = async name => (name.endsWith('.json') ? JSON.parse(readFileSync(new URL(name, DATA))) : new Uint8Array(readFileSync(new URL(name, DATA))));
const store = createStore('factories', decode, { get });
const at = all.find(s => s.kind === 'dock');
const look = (m, env = level) => m.sites(store, at.x, at.z, m.R, env);
for (let i = 0; i < 2; i++) {
  look(theme);
  await new Promise(r => setTimeout(r, 60));
}
const [ground, sky] = [look(theme), look(skyline)];
assert(ground.some(s => s.kind === 'dock') && ground.every(s => !TALL.has(s.kind)) && sky.every(s => TALL.has(s.kind)));
assert(look(theme).every((s, i) => s === ground[i]), 'the same objects each time');
assert.equal(new Set(ground.map(s => s.k)).size, ground.length);
const lorries = ground.filter(s => s.kind === 'lorry');
const close = s => Math.hypot(s.x - at.x, s.z - at.z) < 45 + s.r;
const kept = lorries.filter(close).map(s => s.version);
const quiet = await testEnv({ H: () => 12, day: 123, hour: 3, weekday: 0 });
look(theme, quiet);
assert.deepEqual(lorries.filter(close).map(s => s.version), kept, 'no lorry leaves before the eyes of the player');
assert.deepEqual(theme.away(store), []);

// ---- guessed car parks ----

const real = globalThis.fetch;
globalThis.fetch = async url => ({ ok: true, json: () => get('index.json'), arrayBuffer: async () => (await get(String(url).split('/').at(-1))).slice().buffer });
const wait = factoryRings({ tx: Math.floor(at.x / 500), tz: Math.floor(at.z / 500) });
let step;
for (let i = 0; !(step = wait.next()).done; i++) {
  assert(i < 100, 'the wait ends');
  await new Promise(r => setTimeout(r, 5));
}
globalThis.fetch = real;
assert(step.value.length > 3 && step.value.every(P => P.length === 8 && P.every(Number.isFinite)));
const goods = all.find(s => s.kind === 'goods');
const place = placer(goods);
const [, d] = boxOf(goods);
assert(inside(...place(0, d / 2 + 5.9), pairs(ringOf(goods))) && !inside(...place(0, d / 2 + 6.1), pairs(ringOf(goods))), 'the lane before a thing belongs to its ground');

console.log(`[PASS] ${NAMES.length} kinds, most triangles far and near:`, Object.entries(most).map(([k, t]) => `${k} ${t.join('+')}`).join(', '));
