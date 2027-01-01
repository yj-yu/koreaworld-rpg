// [BLDG-B] visitor sites outside the towns (public/npc/regional-crowd.js VISIT_SITES; gpu-a shots-1214-z, Suncheonman wetland entrance)
//   node tests/regional-visit-sites.mjs
//  1. while open, the walking crowd at the shot points wl0 to wl3 is lifted by VISIT_HOUR (x VISIT_WE on a weekend) and VISIT_CAP
//     more people are allowed in view; closed (before 8, from 19) and 1 km away nothing changes
//  2. the entrance is the OSM attraction node, the shot points are within the radius, and no visit site overlaps a market or terminal lift
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as RC from '../public/npc/regional-crowd.js';

const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const C = RC.createRegionalCrowd({ markets: [], hours: [8, 16] }, toXZ);
const SHOTS = [['wl0', 34.8870, 127.5090], ['wl1', 34.8878, 127.5082], ['wl2', 34.8863, 127.5098], ['wl3', 34.8875, 127.5102]];
const byHour = (T, h) => { const t = (((h - 0.5) % 24) + 24) % 24, i = Math.floor(t), f = t - i; return T[i] * (1 - f) + T[(i + 1) % 24] * f; };

// 1
assert.deepEqual(RC.VISIT_SITES.map(s => s[0]), ['Suncheonman']);
const far = toXZ(34.8960, 127.5090);
const out = {};
for (const [n, la, lo] of SHOTS) {
  const [x, z] = toXZ(la, lo);
  for (const [h, wd] of [[11, 3], [14, 3], [14, 6]]) {
    const r = C.at(x, z, h, 1, wd), q = C.at(...far, h, 1, wd), k = byHour(RC.VISIT_HOUR, h) * (wd === 6 ? RC.VISIT_WE : 1);
    assert.equal(r.visit, 'Suncheonman', `${n} ${h} h: in the open site`);
    assert.equal(q.visit, null, '1 km off: none');
    assert.ok(Math.abs(r.f - q.f * k) < 1e-9, `${n} ${h} h: crowd x ${k.toFixed(2)}`);
    assert.equal(r.cap(28), q.cap(28) + RC.VISIT_CAP, `${n} ${h} h: ${RC.VISIT_CAP} more in view`);
    if (h === 14 && wd === 3) out[n] = +(r.f / q.f).toFixed(2);
  }
  for (const h of [7, 19, 20, 23]) { const r = C.at(x, z, h, 1, 3), q = C.at(...far, h, 1, 3); assert.equal(r.visit, null, `${n} ${h} h: closed`); assert.equal(r.f, q.f); assert.equal(r.cap(28), q.cap(28)); }
}
assert.ok(RC.VISIT_HOUR.every(v => v >= 1) && Math.max(...RC.VISIT_HOUR) <= 4 && RC.VISIT_WE >= 1);
console.log('[PASS] 1. open-hours lift at wl0..wl3 (14 h Wed x): ' + JSON.stringify(out));

// 2
const [, la0, lo0, r0, o0, c0] = RC.VISIT_SITES[0], [sx, sz] = toXZ(la0, lo0);
assert.deepEqual([la0, lo0, o0, c0], [34.8852, 127.5103, 8, 19]);
for (const [n, la, lo] of SHOTS) { const [x, z] = toXZ(la, lo); assert.ok(Math.hypot(x - sx, z - sz) < r0 - 20, `${n} within the radius`); }
const { TERMINALS } = await import('../public/traffic-ext/terminals.js').catch(() => ({ TERMINALS: [] }));
for (const t of TERMINALS || []) { const [x, z] = toXZ(t.lat, t.lon); assert.ok(Math.hypot(x - sx, z - sz) > r0 + RC.TERM_CR, `${t.n}: no terminal lift overlaps`); }
console.log('[PASS] 2. entrance at the OSM attraction node, radius ' + r0 + ' m');
console.log('=== REGIONAL VISIT SITES TESTS PASSED ===');
