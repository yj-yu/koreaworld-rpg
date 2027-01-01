// Regional KTX stations (Dongdaegu, Busan, Gwangju-Songjeong, Daejeon): passengers in and out of the station doors at train times, and
// taxi ranks near the station taking more fares after a train.
//  1. public/props-ext/ktx-stations.json (scripts/bake-ktx-stations.mjs, OSM ODbL): the four stations with doors near the station point;
//  2. arrivals (public/props-ext/ktx-stations.js detectArrivals) from trains shaped like bldg-a's trains.js trains: a KTX or Mugunghwa
//     head within 300 m counts once per train, at most one per station per 240 s, freight never;
//  3. the door flow (public/npc/regional-crowd.js stationRate, createStationFlow): an arrival's passengers come out over 3 minutes;
//  4. taxi ranks (public/traffic-ext/regional.js createTaxiRanks): more fares in the 5 minutes after a train than without;
//  5. wiring: sign-extras hands the trains over and loads ktx-stations.js, npc.js runs the door flow.
// Run: node tests/korea-ktx-stations.mjs
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const W = fileURLToPath(new URL('..', import.meta.url));
const { detectArrivals, trainHead, ARR_GAP, ARR_N } = await import('../public/props-ext/ktx-stations.js');
const { stationRate, createStationFlow, STN_SPAN } = await import('../public/npc/regional-crowd.js');
const { createTaxiRanks, rankBoost } = await import('../public/traffic-ext/regional.js');

// 1) data
{
  const j = JSON.parse(fs.readFileSync(W + 'public/props-ext/ktx-stations.json', 'utf8'));
  assert.match(j.source, /OpenStreetMap.*ODbL/);
  assert.deepEqual(j.s.map(s => s[0]).sort(), ['광주송정역', '대전역', '동대구역', '부산역'].sort());
  for (const [n, x, z, d] of j.s) {
    assert.ok(d.length >= 2, `${n}: ${d.length} doors`);
    for (const [dx, dz, y, e] of d) assert.ok(Math.hypot(dx - x, dz - z) < 350 && Math.abs(y) <= 180 && (e === 0 || e === 1), `${n} door near its station`);
  }
  const out = execFileSync(process.execPath, [W + 'scripts/bake-ktx-stations.mjs', '--check'], { encoding: 'utf8' });
  assert.match(out, /--check OK|--check: no raw input/, 'bake reproducible (or raw input absent)');
  console.log('[PASS] 1. ' + j.s.map(s => `${s[0]} ${s[3].length} doors (${s[3].filter(d => d[3]).length} est)`).join(', '));
}

// 2) arrivals: a straight run along +x through a station at (1000, 0)
{
  const pts = [], D = []; for (let i = 0; i <= 40; i++) { pts.push([i * 50, 0, 0]); D.push(i * 50); }
  const r = { pts, D, L: 2000 }, S = [{ name: 'S', x: 1000, z: 0, arr: [] }], seen = new Map();
  const tr = (kind, u, dir = 1) => ({ r, dir, u, kind });
  assert.deepEqual(trainHead(tr('ktx', 300)), [300, 0]); assert.deepEqual(trainHead(tr('ktx', 300, -1)), [1700, 0]);
  const a = tr('ktx', 0), b = tr('mugunghwa', 0), f = tr('freight', 0);
  let got = [];
  for (let t = 0; t < 60; t += .25) { a.u += 42 * .25; f.u += 19 * .25; got.push(...detectArrivals(S, [a, f], t, seen)); }
  assert.equal(got.length, 1, 'one arrival for a KTX passing'); assert.equal(S[0].arr[0][1], ARR_N.ktx);
  for (let t = 60; t < 120; t += .25) { b.u += 28 * .25; got.push(...detectArrivals(S, [b], t, seen)); }
  assert.equal(S[0].arr.length, 1, `a second train within ${ARR_GAP} s passes through`);
  const c = tr('mugunghwa', 0); for (let t = 400; t < 480; t += .25) { c.u += 28 * .25; detectArrivals(S, [c], t, seen); }
  assert.equal(S[0].arr.length, 2, 'the next train after the gap counts'); assert.equal(S[0].arr[1][1], ARR_N.mugunghwa);
  console.log(`[PASS] 2. arrivals: KTX ${ARR_N.ktx}, Mugunghwa ${ARR_N.mugunghwa} passengers; once per train, one per ${ARR_GAP} s, freight never`);
}

// 3) door flow
{
  const m = { arr: [[0, 40, 'ktx']], nd: 2 };
  let tot = 0; for (let t = 0; t < STN_SPAN; t += 1) tot += (stationRate(m, 18, t)[0] - stationRate({ arr: [] }, 18, t)[0]) / 60;
  assert.ok(Math.abs(tot - 20) < .5, `a door releases its share of the passengers over ${STN_SPAN} s (${tot.toFixed(1)} of 20)`);
  assert.ok(stationRate(m, 18, 10)[0] > 3 * stationRate(m, 18, 150)[0], 'most at once, tapering off');
  assert.ok(stationRate({ arr: [] }, 3, 0)[0] < .05, 'near none at night without a train');
  // two doors 6 m apart, mouths facing +x; a crowd out of view to borrow from
  const doors = [0, 6].map(z => ({ x: -1, z, yaw: -Math.PI / 2, mx: 0, mz: z, y: 0, nd: 2, arr: [] }));
  const mk = i => ({ x: -100 - i, z: 50, y: 0, yaw: 0, pts: [-100 - i, 50, -90 - i, 50], vi: 0, d: 1, wt: 0, ab: 0, st: 0 });
  const run = arr => {
    const crowd = []; for (let i = 0; i < 40; i++) crowd.push(mk(i));
    for (const d of doors) d.arr = arr;
    const F = createStationFlow(), ctx = { unseen: () => true, px: 0, pz: 0, h: 18, now: 0 };
    for (let t = 0; t < 180; t += .1) {
      ctx.now = t; F.frame(.1, t, doors, crowd, ctx);
      for (const a of crowd) { if (a.ab) continue; if (a.st) { const dx = a.st.x - a.x, dz = a.st.z - a.z, r = Math.hypot(dx, dz), s = Math.min(r, 1.4 * .1); if (r > .15) { a.x += dx / r * s; a.z += dz / r * s; } else if (a.st.h) a.ab = 1; } else if (a.pts.length > 4) { const tx = a.pts[4], tz = a.pts[5], r = Math.hypot(tx - a.x, tz - a.z), s = Math.min(r, 1.3 * .1); if (r > .1) { a.x += (tx - a.x) / r * s; a.z += (tz - a.z) / r * s; } } }
    }
    return F.stats;
  };
  const quiet = run([]), busy = run([[0, 40, 'ktx']]);
  assert.ok(busy.up >= quiet.up + 25, `a train brings people out (${busy.up} against ${quiet.up} in 3 min)`);
  assert.ok(busy.down >= 3, 'travellers go in');
  console.log(`[PASS] 3. door flow over 3 min at 18:00: ${busy.up} out after a KTX (${quiet.up} without), ${busy.down} in`);
}

// 4) taxi ranks
{
  assert.equal(rankBoost(0, 0, [{ x: 100, z: 0, arr: [[0, 40]] }], 0), 1);
  assert.ok(Math.abs(rankBoost(0, 0, [{ x: 100, z: 0, arr: [[0, 40]] }], 150) - .5) < 1e-9);
  assert.equal(rankBoost(0, 0, [{ x: 900, z: 0, arr: [[0, 40]] }], 0), 0, 'only ranks within 600 m');
  const run = arr => {
    const R = createTaxiRanks(), slots = []; for (let i = 0; i < 6; i++) slots.push([0, 0, -i * 5.6, 0]);
    const crowd = []; for (let i = 0; i < 40; i++) crowd.push({ isCrowd: true, x: -6 - (i % 5) * 3, z: -10 + (i / 5 | 0) * 4, y: 0 });
    let t = 0, win = 0, d0 = 0;
    const ctx = { side: () => 1, unseen: () => true, launch: () => true, capture: null, setSlot() {}, park() {}, stopIfOn() {}, nearCitizen: (x, z, r) => crowd.find(a => !a.ab && !a.st && Math.hypot(a.x - x, a.z - z) < r) || null, ktx: () => [{ name: 'S', x: 50, z: 0, arr }], pnow: () => t };
    R.set(slots, ctx);
    for (; t < 600; t += .1) {
      R.frame(.1, t, ctx); if (t >= 60 && t < 360) win += R.stats.departs - d0; d0 = R.stats.departs;
      for (const a of crowd) if (a.st && !a.ab) { const dx = a.st.x - a.x, dz = a.st.z - a.z, d = Math.hypot(dx, dz), s = Math.min(d, 1.3 * .1); if (d > 1e-6) { a.x += dx / d * s; a.z += dz / d * s; } }
    }
    return { win, ...R.stats };
  };
  const q = run([]), b = run([[60, 40, 'ktx'], [300, 40, 'ktx']]);
  assert.ok(b.win >= q.win + 2 && b.boosted > 0, `more fares in the 5 min after trains (${b.win} against ${q.win})`);
  console.log(`[PASS] 4. taxi rank: ${b.win} fares in the 5 min after trains at 60 and 300 s (${q.win} without); ${b.departs} against ${q.departs} in 10 min`);
}

// 5) wiring
{
  const se = fs.readFileSync(W + 'public/props-ext/sign-extras.js', 'utf8'), npc = fs.readFileSync(W + 'public/npc/npc.js', 'utf8'), rg = fs.readFileSync(W + 'public/traffic-ext/regional.js', 'utf8');
  assert.match(se, /scene\.userData\.trainsApi = \(\) => rw\?\.trains;/); assert.match(se, /import\('\.\/ktx-stations\.js'\)/); assert.match(se, /kt\?\.dispose\(\)/);
  assert.match(npc, /regKtx\.frame\(dt, simT, lastRc \? scene\.userData\.kx : \[\], lastRc \? crowd : \[\], \{ unseen: ridersUnseen, px, pz, h, now: performance\.now\(\) \/ 1e3 \}\)/);
  assert.match(npc, /regKtx = m\.createStationFlow\(\)/); assert.match(npc, /ktx: regKtx && \{/);
  assert.match(rg, /globalThis\.__game\?\.scene\?\.userData\?\.kxS/);
  console.log('[PASS] 5. sign-extras hands the trains to ktx-stations.js, npc.js runs the door flow, the ranks read the arrivals');
}
console.log('=== KOREA KTX STATIONS TESTS PASSED ===');
