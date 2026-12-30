// Rides outside Seoul: every kind built on level and on rough ground in each season and with the park open and closed, the seasons, the frames of a track, the store
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore } from '../public/grounds/store.js';
import { KINDS, PATHS, TYPES, boxOf, pack, unpack } from '../public/grounds/rides/format.js';
import { parkCloses, parkOpen, poolState, slopeState, stateOf } from '../public/grounds/rides/season.js';
import { framesOf, ringAt, sweep } from '../public/grounds/rides/sweep.js';
import * as skyline from '../public/grounds/rides/skyline.js';
import * as theme from '../public/grounds/rides/theme.js';
import { store } from '../public/grounds/rides/real.js';
import { sculpt } from '../public/nature/kit.js';
import { checkSite, outward, testEnv } from './lib/countryside.mjs';
import { DATA, moduleOf, moved, readRides } from './lib/grounds-rides.mjs';

// ---- seasons ----

const day = (m, d) => Math.round((Date.UTC(2026, m - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);
assert.deepEqual([[7, 20], [10, 10], [1, 15], [5, 1], [12, 5]].map(d => poolState(day(...d))), ['open', 'empty', 'covered', 'empty', 'covered']);
assert.deepEqual([[1, 15], [12, 25], [3, 1], [8, 1]].map(d => slopeState(day(...d), 0)), ['snow', 'snow', 'off', 'off']);
assert.equal(slopeState(day(8, 1), 1), 'mat');
assert(parkCloses(day(8, 1)) === 21 && parkCloses(day(1, 5)) === 18);
assert(parkOpen({ day: day(8, 1), hour: 20 }) && !parkOpen({ day: day(1, 5), hour: 20 }) && !parkOpen({ day: day(8, 1), hour: 9 }));

// ---- a line in space ----

const loop = Array.from({ length: 26 }, (_, i) => {
  const t = (i - 1) / 23 * 2 * Math.PI;
  return { p: [10 * Math.sin(t), 10 - 10 * Math.cos(t), 0], face: Math.PI / 2 };
});
const F = framesOf(loop);
assert(F[0].up[1] > .98 && F[12].up[1] < -.95, 'riders hang head down on the top of a loop');
for (const f of F) for (const [a, b] of [['up', 'right'], ['up', 'along'], ['right', 'along']]) assert(Math.abs(f[a].reduce((s, v, k) => s + v * f[b][k], 0)) < 1e-9);
const bent = framesOf([0, 1, 2].map(i => ({ p: [i, 0, 0], face: Math.PI / 2, bank: .5 })))[0];
assert(bent.right[1] < -.4, 'in a bend to the right the right side is the low one');
const tube = sculpt();
sweep(tube, F, ringAt(0, 0, .5, 6), [1, 1, 1], { closed: true, smooth: true });
assert.equal(outward(tube.done()), 1, 'a tube is seen from outside');

// ---- the rows ----

const all = readRides().map(r => r.site);
const kinds = [...Object.keys(KINDS), ...Object.keys(PATHS)];
for (const kind of kinds) assert(all.some(s => s.kind === kind), `${kind} is somewhere`);
for (const type of TYPES) assert(all.some(s => s.kind === 'track' && TYPES[s.type] === type), type);

const LEVEL = { H: () => 12 };
const ROUGH = { H: (x, z) => 20 + .05 * x + .3 * Math.sin(x / 9) * Math.cos(z / 12) };
const TIMES = [{ day: day(7, 20), hour: 15 }, { day: day(1, 15), hour: 20 }, { day: day(10, 10), hour: 11 }];
const HIGH = { wheel: 60, drop: 48, ship: 14, swing: 14, tower: 20, slide: 18, track: 75, station: 14, cars: 8, chute: 5, ice: 7, gate: 7, pool: 6, play: 9 };
const tris = {};
const look = {};
for (const kind of kinds) {
  const list = all.filter(s => s.kind === kind);
  const big = [...list].sort((a, b) => (b.points?.length || b.r) - (a.points?.length || a.r))[0];
  const some = [big, ...[0, .3, .6, .95].map(t => list[Math.floor(t * list.length)])];
  for (const found of some) {
    for (const ground of [LEVEL, ROUGH]) {
      for (const time of TIMES) {
        const env = await testEnv({ ...ground, ...time });
        let site = moved(found, 40, -30);
        // heights over the sea are those of the place: bring them to the ground of the test
        const own = site.floor ?? (kind === 'track' ? Math.min(...site.points.map(p => p.y)) : null);
        const base = Math.max(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => env.H(40 + a * site.r, -30 + b * site.r)));
        if (site.floor !== undefined) site.floor = base + 1.5;
        else if (own !== null) site = { ...site, points: site.points.map(p => ({ ...p, y: p.y - own + base + 2 })) };
        site.state = stateOf(site, env);
        for (const part of kind === 'wheel' ? ['frame', 'cabins'] : [undefined]) {
          const a = checkSite(moduleOf(kind), { ...site, part }, env, { high: HIGH[kind] || 7, deep: 5 });
          assert(a.tris[0] > 0, `${kind} is seen in ${site.state}`);
          a.shapes.forEach((g, i) => assert(outward(g) > .98, `${kind} ${site.state}: ${outward(g).toFixed(3)} of side ${i} looks outward`));
          const name = kind === 'track' ? TYPES[site.type] : kind + (part || '');
          a.tris.forEach((t, i) => { (tris[name] ||= [0, 0])[i] = Math.max(tris[name][i], t); });
          ((look[kind] ||= {})[site.state] ||= [a.shapes[0].c, a.shapes[0].k].map(l => l.join()).join() + a.tris);
        }
      }
    }
  }
}
for (const [kind, states] of Object.entries({ pool: 3, slope: 2, ice: 2, shades: 2, carousel: 2, stall: 2 })) assert(Object.keys(look[kind]).length >= states && new Set(Object.values(look[kind])).size >= 2, `${kind} changes with the season or hour`);

// ---- a row comes back, keys ----

for (const s of all.filter((_, i) => i % 7 === 0)) assert.deepEqual(pack(unpack([0, 0, ...pack(s)], s.x, s.z)), pack(s));
assert(boxOf({ kind: 'gate', long: 12 })[0] === 12);

// ---- both modules with one store ----

const get = async name => (name.endsWith('.json') ? JSON.parse(readFileSync(new URL(name, DATA))) : new Uint8Array(readFileSync(new URL(name, DATA))));
const fresh = createStore('rides', unpack, { get });
const wheel = all.find(s => s.kind === 'wheel');
Object.assign(store, fresh);
const env = await testEnv({ day: day(7, 20), hour: 15 });
for (let i = 0; i < 2; i++) {
  for (const m of [theme, skyline]) m.sites(store, wheel.x, wheel.z, m.R, env);
  await new Promise(r => setTimeout(r, 50));
}
const [low, tall] = [theme, skyline].map(m => m.sites(store, wheel.x, wheel.z, m.R, env));
assert(low.length > 8 && tall.length > 3 && !low.some(s => tall.includes(s)), `${low.length} and ${tall.length}`);
assert.equal(tall.filter(s => s.kind === 'wheel' && s.x === wheel.x).length, 2, 'a wheel comes in two sites');
assert(skyline.sites(store, wheel.x, wheel.z, skyline.R, env).every((s, i) => s === tall[i]), 'the same objects each time');
assert(tall.every(s => s.version === 'lit' || s.kind === 'track' || s.version === 'open'));
theme.sites(store, wheel.x, wheel.z, theme.R, await testEnv({ day: day(7, 20), hour: 23 }));
assert(low.some(s => s.version === 'dark'), 'the lamps go out when the park closes');
assert.deepEqual(theme.away(store), []);

console.log(`[PASS] ${all.length} things, most triangles far and near:`, Object.entries(tris).map(([k, t]) => `${k} ${t.join('+')}`).join(', '));
