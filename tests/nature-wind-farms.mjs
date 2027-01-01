// Wind turbines: places, sizes, wind and cost
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { shape, tipSpeed, facing, windMs, SEEN, MOST, CLOSE } from '../public/nature/wind-farms.js';
import { swayWindMs } from '../src/tree-wind.js';
import { merge } from '../scripts/bake-wind-farms.mjs';

execFileSync(process.execPath, ['scripts/bake-wind-farms.mjs', '--check']);
const { size, at } = JSON.parse(readFileSync('public/data/nature/wind-farms.json', 'utf8')), T = []; for (let i = 0; i < at.length; i += 4) T.push(at.slice(i, i + 4));
const K = 111320 * Math.cos(37.5665 * Math.PI / 180), xz = (lat, lon) => [(lon - 126.978) * K, (37.5665 - lat) * 110950], near = (lat, lon, r) => { const [x, z] = xz(lat, lon); return T.filter(t => Math.hypot(t[0] - x, t[1] - z) < r); };

// places: Jeju, the farm in the sea off Hangyeong, Gapado, Jaeundo; none of the farm in Yeongdeok that is being taken down, none in Seoul
assert(T.length > 760 && T.length < 860, `${T.length} turbines`); assert(T.filter(t => t[1] > 43e4).length > 120);
assert.equal(near(33.3606, 126.1783, 1600).filter(t => t[3]).length, 10, 'Tamra offshore farm'); assert.equal(near(33.1677, 126.269, 400).length, 2, 'Gapado'); assert(near(34.9, 126.012, 5000).length >= 18, 'Jaeundo');
assert.equal(near(36.418, 129.417, 2500).length, 0, 'Yeongdeok'); assert(T.every(t => Math.hypot(t[0], t[1]) > 32500), 'the list is fetched only outside this circle');
for (const [i, a] of T.entries()) { assert(size[a[2]], 'size class'); assert(!T.slice(0, i).some(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < 24), `two machines on one spot ${a}`); }
// the two sources: a coarse registered place moves to the satellite one, a machine seen only from above stays, a double sighting does not
const reg = (n, lat, lon) => [n, '1', '2022-01', 'land', lat, lon], M = merge([reg('a', '35.123', '127.456'), reg('b', '35.50000001', '127.50000001')], [['35.12350', '127.45650', '2022'], ['35.50010', '127.50010', '2020'], ['35.9', '127.9', '2023']]);
assert.equal(M.length, 3); const [ax, az] = xz(35.1235, 127.4565); assert(M.some(m => Math.hypot(m.p[0] - ax, m.p[1] - az) < 1)); assert.equal(M.filter(m => !m.farm).length, 1);

// cost: the densest neighbourhood of the country and the detailed ones stay under 20,000 triangles
const far = shape(false), fine = shape(true); let most = 0; for (const a of T) most = Math.max(most, T.filter(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < SEEN).length);
assert(most <= MOST, `${most} machines in sight`); assert(most * far.I.length / 3 + CLOSE * fine.I.length / 3 < 20000);
for (const s of [far, fine]) { assert(s.P.every(Number.isFinite) && s.I.every(i => i < s.P.length / 3) && s.K.length === s.P.length / 3); // every face looks outward
  for (let i = 0; i < s.I.length; i += 3) { const [a, b, c] = [0, 1, 2].map(j => s.P.slice(s.I[i + j] * 3, s.I[i + j] * 3 + 3)), u = b.map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]), n = [0, 1, 2].map(j => s.N[s.I[i] * 3 + j] + s.N[s.I[i + 1] * 3 + j] + s.N[s.I[i + 2] * 3 + j]); assert((u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] > -1e-9, `face ${i / 3}`); } }

// wind: idle in still air and in a storm, never over the tip limit; the front looks at where the wind comes from (x east, z south)
assert(tipSpeed(1) < 1 && tipSpeed(30) < 1); assert(tipSpeed(5) > 40 && tipSpeed(5) < 60); for (let v = 0; v < 40; v++) assert(tipSpeed(v) <= 80);
for (const [deg, x, z] of [[0, 0, -1], [90, 1, 0], [180, 0, 1], [270, -1, 0]]) assert(Math.hypot(Math.sin(facing(deg)) - x, Math.cos(facing(deg)) - z) < 1e-9, `wind from ${deg}`);
for (const W of [undefined, { mode: 'wind' }, { mode: 'rain', liveData: { windSpeedMs: 2 } }, { liveOn: true, mode: 'wind', liveData: { windSpeedMs: 1.2 } }, { liveOn: true, liveData: { windSpeedMs: 9 } }]) assert.equal(windMs(W), swayWindMs(W), 'same wind as the trees');

console.log(`[OK] ${T.length} wind turbines (${most} at most in sight)`);
