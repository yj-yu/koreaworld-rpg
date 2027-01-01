// 심야 고속버스(public/traffic-ext/intercity.js NIGHT_SVC, NIGHT_SHARE): 23:30~2:00에는 낮 출발의 약 30%만, 2:00~5:30에는 없음. 추정.
// Run: node tests/intercity-night.mjs
import assert from 'node:assert/strict';
import { createIntercity, CITIES, nightCoach, NIGHT_SHARE } from '../public/traffic-ext/intercity.js';

for (const h of [23.5, 0, 1, 1.9]) assert.ok(nightCoach(h), `${h}`);
for (const h of [2, 3, 5, 12, 23.4, NaN]) assert.ok(!nightCoach(h), `${h}`);
const Og = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }, IC = createIntercity({ origin: Og });
const p = c => [(CITIES[c][3] - Og.lon) * Og.kx, (Og.lat - CITIES[c][2]) * Og.kz], [ax, az] = p('daejeon'), [bx, bz] = p('daegu');
const mk = (id, x0, z0, x1, z1, c) => { const L = Math.hypot(x1 - x0, z1 - z0); return { id, u: id * 2, v: id * 2 + 1, c, pts: [x0, z0, x1, z1], L, mx: (x0 + x1) / 2, mz: (z0 + z1) / 2, dx0: (x1 - x0) / L, dz0: (z1 - z0) / L, dead: false, icr: null }; };
const t = 0.4, mx = ax + (bx - ax) * t, mz = az + (bz - az) * t, L0 = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L0, uz = (bz - az) / L0;
IC.plan([mk(0, mx - ux * 600, mz - uz * 600, mx - ux * 100, mz - uz * 100, 0), mk(1, mx + ux * 600, mz + uz * 600, mx + ux * 100, mz + uz * 100, 0)], 0);
const k = IC.dirs.findIndex(d => d.f === 'seoul' && d.t === 'busan'), d = IC.dirs[k];
const count = (h, n) => { let c = 0; IC.due(0, h); for (let s = 1; s <= d.H * n; s += 1) for (const q of IC.due(s, h)) if (q.k === k) { c++; IC.took(k); } return c; };
const day = count(10, 60), night = count(0.5, 60), late = count(3, 60);
assert.equal(day, 60, 'day: one per headway');
assert.ok(night >= 60 * NIGHT_SHARE * 0.6 && night <= 60 * NIGHT_SHARE * 1.4, `night ${night} of 60`);
assert.equal(late, 0, 'none 02:00 to 05:30');
console.log(`[PASS] intercity night: day ${day}, 00:30 ${night}, 03:00 ${late} departures over 60 headways`);
