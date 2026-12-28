// Mainland beach departure, survey reuse and scene teardown. Exercise the
// same 40 m cover and repeated scans as the beach pieces test.
import assert from 'node:assert/strict';
import { mock } from 'node:test';
import { readFileSync } from 'node:fs';
import { classAt, toXZ } from '../scripts/lib/beaches/cover.mjs';
import { measure } from '../public/beaches/ground.js';
import { stretches } from '../public/beaches/plan.js';
import { note, standing } from '../public/beaches/stands.js';
import * as theme from '../public/beaches/theme.js';
import * as shades from '../public/beaches/shades.js';

let clock = 0;
const timer = mock.method(performance, 'now', () => clock);
const raw = JSON.parse(readFileSync(new URL('../public/data/country/beaches.json', import.meta.url)));
let requests = 0, probes = 0;
const env = {
  json: async () => { requests++; return raw; },
  xz: toXZ,
  cover(x, z) { probes++; return ({ 100: 3, 13: 3, 12: 8 })[classAt(x, z)] ?? 2; },
};
const list = await theme.load(env);
assert.equal(await shades.load(env), list);
const other = await theme.load({ ...env });
assert.equal(requests, 2);
assert.notEqual(other[0], list[0]);

// Some sheltered stretches have no visible sand. Avoid extra probes for
// those too, while keeping the original expiry and the per-look limit.
const b = list.find(p => p.id === 'sampo');
const [x, z] = b.L[40];
const here = () => theme.sites(list, x, z, theme.R + 40, env);
const inland = () => theme.sites(list, 40000, 40000, theme.R + 40, env);
for (let i = 0; i < 10; i++) here();
const first = here().filter(s => s.b === b);
assert(first.length > theme.LOOKS);
const { i, g } = first[0];
const built = new Set(['old']);
for (const kind of ['tower', 'shade']) {
  note(b, kind, i, 'old', g, new Set([1]));
  assert.equal(standing(b, kind, i, 1, built), g);
}
const before = probes;
inland();
assert(!b.cut && !b.kept);
for (const kind of ['tower', 'shade']) assert.equal(standing(b, kind, i, 1, built), null);
const layout = rows => rows.filter(s => s.b === b).map(s => [s.i, s.g]);
assert.deepEqual(layout(here()), layout(first));
assert.equal(probes, before, 'an immediate return reuses the survey');
clock += 9000;
inland();
assert.deepEqual(layout(here()), layout(first), 'old profiles still cover the whole beach during refresh');
assert(probes > before);
assert.equal([...b.cut.values()].filter(c => c.at === clock).length, theme.LOOKS);

// Visit every coast, including back-to-back arrivals at adjacent beaches.
let sites = 0;
for (const beach of list) {
  for (let j = 0; j < stretches(beach); j += theme.LOOKS) {
    const [a, c] = beach.L[theme.pointOf(beach, j)];
    sites += theme.sites(list, a, c, theme.R + 40, env).length;
  }
}
inland();
assert(sites > 1000);
assert(list.every(p => !p.cut && !p.kept && !p.now));
const bytes = list.reduce((s, p) => s + (p.saved?.byteLength || 0), 0);
assert(bytes > 0 && bytes < 128 * 1024);
const missing = list.find(p => p.saved?.some((v, k) => k % 3 === 2 && v === 0));
const noSand = missing.saved.findIndex((v, k) => k % 3 === 2 && v === 0);
const left = { n: 1 };
assert.equal(measure(env, missing, (noSand - 2) / 3, left), null);
assert.equal(left.n, 1);

// Disposing a superseded scene must not detach the new scene's street hook.
const old = {}, scene = {};
globalThis.__game = { scene: old };
here();
assert(old.userData.nearby);
globalThis.__game.scene = scene;
theme.sites(other, x, z, theme.R + 40, env);
assert(!old.userData.nearby);
theme.away(list);
assert(!b.cut && !b.kept);
assert(scene.userData.nearby);
theme.away(other);
assert(!scene.userData.nearby);
delete globalThis.__game;
timer.mock.restore();
console.log('beach departure OK:', list.length, 'beaches,', bytes, 'survey bytes');
