// [BLDG-B] gpu-a shots-1214-p, two fixes:
//  1. regional signal plates with no named road across the arm (src/traffic/road-names.js pickRoadAhead, used by src/traffic/index.js):
//     by Gangneung station 6 of 21 and 6 of 31 plates had no name (the side roads are unnamed minor roads and paths in OSM); they now name
//     the road ahead (a forward-direction plate). Checked on synthetic road names (the real vector tiles need the network): a road across
//     the arm still wins, the road along the approach is the fallback, nothing beyond 30 m, skipped names stay skipped;
//  2. the Odongdo causeway (Yeosu) walked by day (public/npc/regional-crowd.js ATTR_WALKS, ATTR_DAY, promHourW, attrW; public/npc/npc.js
//     promW): the hour weight on its promenade chains, and the real citizen manager at the two causeway points (child run of
//     tests/regional-beach-walkers.mjs): Wednesday 14:00 over a two-minute walk, at least 2 people within 80 m at each point and 10 at the two (before: 0 and 3,
//     the whole area 1 and 3), the evening as before (3 or more at 20:00 at each), quiet at 23:00.
// Run: node tests/regional-plates-day-walks.mjs (offline)
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { pickRoadName, pickRoadAhead } from '../src/traffic/road-names.js';
import * as M from '../public/npc/regional-crowd.js';

// 1) plates
{
  const CELL = 64, names = [['앞길로', 'Apgil-ro', 3], ['옆길로', 'Yeopgil-ro', 4], ['멀리로', 'Meolli-ro', 3], ['승강장', 'Platform', 4]];
  const segs = [], grid = new Map();
  const add = (ax, az, bx, bz, n) => {
    const s = segs.length / 6; segs.push(ax, az, bx, bz, n, -1);
    for (let gx = Math.floor(Math.min(ax, bx) / CELL) - 1; gx <= Math.floor(Math.max(ax, bx) / CELL) + 1; gx++) for (let gz = Math.floor(Math.min(az, bz) / CELL) - 1; gz <= Math.floor(Math.max(az, bz) / CELL) + 1; gz++) { const k = gx * 65536 + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }
  };
  const R = (list, skip = null) => { segs.length = 0; grid.clear(); for (const a of list) add(...a); return { names, segs: Float32Array.from(segs), grid: new Map(grid), skip }; };
  // the head at (1000, 1000), arm along +x (yaw 0: (cos 0, -sin 0))
  const X = 1000, Z = 1000, yaw = 0;
  const approach = [X + 3, Z - 200, X + 3, Z + 200, 0], across = [X - 200, Z + 8, X + 200, Z + 8, 1], far = [X + 40, Z - 200, X + 40, Z + 200, 2];
  let r = R([approach]);
  assert.equal(pickRoadName(r, X, Z, yaw), null, 'no named road across the arm');
  assert.equal(pickRoadAhead(r, X, Z, yaw)?.ko, '앞길로', 'the road ahead names the plate');
  assert.equal(pickRoadAhead(r, X, Z, yaw)?.ahead, 1);
  r = R([approach, across]);
  assert.equal(pickRoadName(r, X, Z, yaw)?.ko, '옆길로', 'a named road across the arm still wins');
  r = R([far]);
  assert.equal(pickRoadAhead(r, X, Z, yaw), null, 'nothing beyond 30 m');
  r = R([[X + 3, Z - 200, X + 3, Z + 200, 3]], [false, false, false, true]);
  assert.equal(pickRoadAhead(r, X, Z, yaw), null, 'a skipped name stays skipped');
  assert.equal(pickRoadAhead(null, X, Z, yaw), null, 'no tile, no plate');
  const src = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
  assert.ok(/pickRoadName\(kR, mx, mz, yaw\) \|\| pickRoadAhead\(kR, mx, mz, yaw\)/.test(src), 'index.js: regional plates fall back to the road ahead');
  console.log('[PASS] 1. pickRoadAhead: the road ahead when none crosses the arm, crossing roads first, 30 m, skip list, no tile');
}

// Lane spacing also uses water on inland lines. Only a beach or
// seafront marks a side that residents may look towards at a stop.
for (const water of [-1, 1]) {
  for (const tag of ['seafront','beach','hill','plain','']) {
    const line = { P:[[60,60],[120,60]], water, ...(tag ? { [tag]:1 } : {}) };
    const lanes = M.promChains([line], 0, 0, 500, () => true, () => 0);
    assert.ok(lanes.length);
    for (const lane of lanes) assert.equal(lane.seaSide,
      tag === 'seafront' || tag === 'beach' ? water : undefined);
  }
}

// 2) Odongdo by day
{
  const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
  const [cx, cz] = toXZ(34.7432, 127.7600), [gx, gz] = toXZ(37.8045, 128.9085);
  assert.equal(M.attrW(cx, cz, O), 1, 'the causeway is in the Odongdo attraction');
  assert.equal(M.attrW(gx, gz, O), 0, 'Gyeongpo is not');
  assert.ok(M.promHourW(14, false, 1) > M.promHourW(20, false, 1) * 0.9 && M.promHourW(14, false, 0) === M.PROM_WD[14] && M.promHourW(20, false, 1) === M.PROM_WD[20], 'day weight at the attraction; the evening and other promenades unchanged');
  assert.ok(M.promHourW(3, false, 1) === M.PROM_WD[3] && M.promHourW(14, true, 1) > M.promHourW(14, false, 1), 'night unchanged, weekends busier');
  const out = {};
  for (const [name, la, lo] of [['od0', 34.7432, 127.7600], ['od1', 34.74437, 127.76247]]) {
    const r = spawnSync(process.execPath, [fileURLToPath(new URL('./regional-beach-walkers.mjs', import.meta.url)), String(la), String(lo), '--causeway'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const m = /^RES (.*)$/m.exec(r.stdout);
    assert.ok(m, `${name}: ${(r.stderr || '').slice(-1500)}`);
    out[name] = JSON.parse(m[1]);
  }
  let day = 0;
  for (const [name, R] of Object.entries(out)) {
    assert.ok(R['3 14'].in80 >= 2, `${name}: ${R['3 14'].in80} within 80 m at 14:00`);
    assert.ok(R['3 14'].shore && R['3 14'].leisure, `${name}: off-duty walkers on the seafront`);
    assert.equal(R['3 14'].idleHome, 0, `${name}: no resting at home while strolling on the coast`);
    assert.ok(R['3 20'].in80 >= 3, `${name}: ${R['3 20'].in80} within 80 m at 20:00`);
    assert.ok(R['3 23'].in80 <= 3, `${name}: quiet at 23:00`);
    day += R['3 14'].people;
  }
  assert.ok(day >= 10, `${day} people at the two causeway points at 14:00`);
  console.log('[PASS] 2. Odongdo causeway: ' + Object.entries(out).map(([n, R]) => `${n} 14:00 ${R['3 14'].in80} (${R['3 14'].people}), 20:00 ${R['3 20'].in80} (${R['3 20'].people}), 23:00 ${R['3 23'].in80}`).join('; '));
}
console.log('=== REGIONAL PLATES AND DAY WALKS TESTS PASSED ===');
