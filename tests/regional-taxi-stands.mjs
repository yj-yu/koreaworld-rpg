import { sampled } from './helpers/coverage.mjs';
// V30 regional taxi stands at the big KTX stations and bus terminals of the five regional metro cities (scripts/bake-rest-vehicles.mjs
//   rest-veh rank taxis, kind 9; runtime public/traffic-ext/regional.js createTaxiRanks via src/traffic/index.js refreshParked). Estimated.
//   1. data: Dongdaegu, Busan, Gwangju-Songjeong, Daejeon, Ulsan stations: at least 9 rank taxis within 400 m in at least 2 ranks
//      (rows of 3+ chained head to tail within 7.5 m on one heading, the runtime rule), the forecourt ones (a bus stop named after the
//      station) within 150 m of that stop; their terminals (Dongdaegu, Busan Nopo, Gwangju U-square, Daejeon complex, Ulsan): 6+ in
//      400 m; no two rank taxis closer than 5 m; other KTX stations keep one rank of at most 8
//   2. runtime: desktop traffic carries 22 rank taxi slots (10 + 12) in regional cities, low spec 3
//   3. runtime at each of the five stations (tests/korea-taxi-ranks.mjs at the head of the station's nearest rank): citizens board, taxis leave, the
//      rank refills
// Reference points below are approximate (public map positions, test only).
import assert from 'node:assert/strict';
import { STATIONS as QUEUES } from './helpers/taxi-queue.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd(), O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz], ll = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
const T = 6000, q = T / 4e4, taxis = [];
for (const f of fs.readdirSync('public/data/rest-veh')) {
  const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync(path.join('public/data/rest-veh', f));
  for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6; if (b[o + 5] === 9) taxis.push({ x: +m[1] * T + b.readUInt16LE(o) * q, z: +m[2] * T + b.readUInt16LE(o + 2) * q, yaw: b[o + 4] * Math.PI / 128 }); }
}
// runtime rank rule (regional.js set): chained within RANK_GAP, |sin(yaw difference)| <= 0.2, 3+
const ranksOf = L => { const used = new Set(), out = []; L.forEach((s, i) => { if (used.has(i)) return; const mem = [i]; used.add(i); for (let g = true; g;) { g = false; L.forEach((t, j) => { if (used.has(j) || Math.abs(Math.sin(t.yaw - s.yaw)) > 0.2) return; if (mem.some(k => Math.hypot(L[k].x - t.x, L[k].z - t.z) < 7.5)) { mem.push(j); used.add(j); g = true; } }); } if (mem.length >= 3) out.push(mem.map(k => L[k])); }); return out; };
const near = (x, z, r) => taxis.filter(t => Math.hypot(t.x - x, t.z - z) < r);
const RR = JSON.parse(fs.readFileSync('research/nationsim/data/regional_rail.json', 'utf8')), byName = n => Object.values(RR.stations).find(s => s.name === n);
const BS = []; for (const f of fs.readdirSync('public/korea').filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) for (const s of JSON.parse(fs.readFileSync(path.join('public/korea', f), 'utf8'))) BS.push([s[0] / 10, s[1] / 10, s[4]]);
const STATIONS = ['동대구역', '부산역', '광주송정역', '대전역', '울산'], runAt = [], lines = [];
for (const n of STATIONS) {
  const S = byName(n); assert.ok(S, n); const [x, z] = xz(S.lat, S.lon), base = n.replace(/역$/, '') + '역';
  const stop = BS.filter(b => b[2].startsWith(base) && Math.hypot(b[0] - x, b[1] - z) < 700).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0];
  const [cx, cz] = stop ? [stop[0], stop[1]] : [x, z], L = near(cx, cz, 400), R = ranksOf(L);
  lines.push(`${n}: ${L.length} rank taxis in ${R.length} ranks (${R.map(r => r.length).join('+')}) within 400 m of ${stop ? 'the forecourt stop ' + stop[2] : 'the station (no named stop)'}`);
  assert.ok(L.length >= 9 && R.length >= 2, `${n}: rank taxis ${L.length}, ranks ${R.length}`);
  if (stop) assert.ok(R.some(r => r.some(t => Math.hypot(t.x - stop[0], t.z - stop[1]) < 150)), `${n}: a rank within 150 m of the forecourt stop`);
  const h = R.sort((a, b) => Math.hypot(a[0].x - cx, a[0].z - cz) - Math.hypot(b[0].x - cx, b[0].z - cz))[0], c = h.reduce((m, t) => (t.x * Math.sin(t.yaw) + t.z * Math.cos(t.yaw) > m.x * Math.sin(m.yaw) + m.z * Math.cos(m.yaw) ? t : m)); // rank head (most forward)
  runAt.push([n, ...ll(c.x, c.z)]);
}
const TERM = { 'Dongdaegu terminal': [35.8780, 128.6262], 'Busan Nopo terminal': [35.2836, 129.0951], 'Gwangju U-square': [35.1603, 126.8790], 'Daejeon complex terminal': [36.3505, 127.4371], 'Ulsan express terminal': [35.5357, 129.3405] };
for (const [n, [la, lo]] of Object.entries(TERM)) { const [x, z] = xz(la, lo), L = near(x, z, 400); lines.push(`${n}: ${L.length} rank taxis within 400 m`); assert.ok(L.length >= 6, `${n}: rank taxis ${L.length}`); }
// no overlapping taxis anywhere
const G = new Map(); for (const t of taxis) { const k = Math.floor(t.x / 10) + ',' + Math.floor(t.z / 10); (G.get(k) || G.set(k, []).get(k)).push(t); }
let close = 0; for (const t of taxis) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const u of G.get((Math.floor(t.x / 10) + a) + ',' + (Math.floor(t.z / 10) + b)) || []) if (u !== t && Math.hypot(u.x - t.x, u.z - t.z) < 5) close++;
assert.equal(close, 0, 'no two rank taxis closer than 5 m');
// other KTX stations: unchanged rule, one rank of at most 8
for (const l of RR.lines) if (l.kind === 'ktx') for (const s of l.stations) { const S = RR.stations[s]; if (STATIONS.includes(S.name)) continue; const [x, z] = xz(S.lat, S.lon), R = ranksOf(near(x, z, 280)); assert.ok(R.every(r => r.length <= 8), `${S.name}: rank of ${R.map(r => r.length)}`); }
for (const l of lines) console.log('[info]', l);
// 2. pool size
const src = fs.readFileSync('src/traffic/index.js', 'utf8');
assert.ok(/PK_N = lowSpec \? 3 : 10, PK_A = lowSpec \? 0 : 12/.test(src) && src.includes('pk <= 5 || pk === 9 ? PK_A : 0') && src.includes('krN && j === 9 ? lim : PK_N') && src.includes('best[9].slice(0, PK_N + PK_A)'), 'taxi rank pool 10 + 12 in regional cities');
// Combine the two tests only for identical five-decimal player positions.
// Data checks above cover every location. Exercise a straight queue and
// the Ulsan loop on PRs and nightly. Full runs retain all stations and fallback points.
const runtime = sampled ? runAt.filter(([name]) => name === '부산역' || name === '울산') : runAt;
assert.equal(runtime.length, sampled ? 2 : STATIONS.length);
const queues = new Set(process.argv.includes('--with-queue') ?
  QUEUES.filter(([name]) => !sampled || name === 'busan').map(([,lat,lon]) => [lat.toFixed(5),lon.toFixed(5)].join(',')) : []);
// 3. runtime at each station
for (const [n, la, lo] of runtime) {
  console.log(`[info] runtime at ${n}`);
  const point = [la.toFixed(5), lo.toFixed(5)];
  const checkQueue = queues.delete(point.join(','));
  const args = ['tests/korea-taxi-ranks.mjs', ...point];
  if (checkQueue) args.push('--with-queue');
  const out = execFileSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 900000 });
  if (checkQueue) {
    const result = out.split('\n').find(line => line.startsWith('[result]'));
    assert.ok(result, n + ' queue was not measured');
    console.log(n, result);
  }
  assert.ok(out.includes('=== KOREA TAXI RANKS TESTS PASSED ==='), `${n}: runtime ranks`);
  console.log(n, out.split('\n').find(l => l.startsWith('[info] ') && l.includes(' s: ')));
}
console.log(`[PASS] regional taxi stands: all five station and terminal layouts, boarding and refill at ${runtime.length} stations`);
// If rank data moves, still cover every original queue coordinate.
for (const point of queues) execFileSync(process.execPath, ['tests/regional-ktx-taxi-queue.mjs', ...point.split(',')], { stdio: 'inherit' });
