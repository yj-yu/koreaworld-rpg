// Regional metro entrances (Busan, Daegu, Gwangju, Daejeon) and citizens going in and out.
//  1. public/props-ext/regional-metro.json (scripts/bake-regional-subway.mjs, OSM ODbL): underground stations of the four cities with entrance
//     canopies, none in Seoul, the bake reproducible (--check when the raw input is present);
//  2. metroRate: weekday commute peaks well above noon, near none at night, no peak at weekends;
//  3. createMetroFlow with a fake entrance and crowd: people come up out of the mouth and walk off, others walk into the mouth and are
//     hidden, everyone is given back, only the 4 nearest entrances within 150 m;
//  4. wiring: sign-extras loads metro-entrances.js (Seoul canopy boxes, mouth at -z 2.6 m, scene.userData.mx), npc.js runs the flow.
// Run: node tests/korea-regional-metro.mjs
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const W = fileURLToPath(new URL('..', import.meta.url));
const { createMetroFlow, metroRate } = await import('../public/npc/regional-crowd.js');

// 1) data
{
  const j = JSON.parse(fs.readFileSync(W + 'public/props-ext/regional-metro.json', 'utf8'));
  assert.match(j.source, /OpenStreetMap.*ODbL/, 'source and licence recorded');
  const per = {}; for (const s of j.s) per[s[4]] = (per[s[4]] || 0) + 1;
  for (const [c, n] of [['busan', 80], ['daegu', 50], ['gwangju', 18], ['daejeon', 20]]) assert.ok(per[c] >= n, `${c}: ${per[c]} stations >= ${n}`);
  assert.ok(j.e.length >= 800, `${j.e.length} entrances`);
  const n = j.s.map(() => 0); for (const e of j.e) { assert.ok(e[0] >= 0 && e[0] < j.s.length && Number.isFinite(e[1]) && Number.isFinite(e[2]) && Math.abs(e[3]) <= 180 && (e[5] === 0 || e[5] === 1)); n[e[0]]++; }
  assert.ok(n.filter(x => !x).length <= 2, 'nearly every station has a canopy');
  const O = JSON.parse(fs.readFileSync(W + 'public/chunks/manifest.json', 'utf8')).origin;
  for (const s of j.s) { const x = (s[2] - O.lon) * O.kx, z = -(s[1] - O.lat) * O.kz; assert.ok(!fs.existsSync(W + `public/chunks/c_${Math.floor(x / 500)}_${Math.floor(z / 500)}.bin`), `${s[0]} outside Seoul`); }
  const sm = j.s.findIndex(s => s[0] === '서면' && s[4] === 'busan');
  assert.ok(sm >= 0 && n[sm] >= 5, `Seomyeon has ${n[sm]} canopies`);
  // each canopy within 400 m of its station
  for (const e of j.e) { const s = j.s[e[0]], x = (s[2] - O.lon) * O.kx, z = -(s[1] - O.lat) * O.kz; assert.ok(Math.hypot(e[1] - x, e[2] - z) < 420, `${s[0]} canopy near its station`); }
  const out = execFileSync(process.execPath, [W + 'scripts/bake-regional-subway.mjs', '--check'], { encoding: 'utf8' });
  assert.match(out, /--check( OK|: no raw input)/, 'bake reproducible (or raw input absent)');
  console.log(`[PASS] 1. ${j.s.length} stations ${JSON.stringify(per)}, ${j.e.length} canopies (${j.e.filter(e => e[5]).length} estimated), Seomyeon ${n[sm]}`);
}

// 2) rate by hour
{
  const r = h => metroRate(h, false);
  assert.ok(r(8) > 2 * r(12) && r(18.5) > 2 * r(12), `commute peaks (${r(8).toFixed(2)}, ${r(18.5).toFixed(2)}) over noon (${r(12).toFixed(2)})`);
  assert.ok(r(3) < 0.1 && r(3) < r(22), 'near none at night');
  assert.equal(metroRate(8, true), metroRate(8, false) * 0.45, 'no commute peak at the weekend');
  console.log(`[PASS] 2. people a minute per entrance each way: 08 ${r(8).toFixed(2)}, 12 ${r(12).toFixed(2)}, 18:30 ${r(18.5).toFixed(2)}, 03 ${r(3).toFixed(2)}`);
}

// 3) flow
{
  // entrance at the origin, mouth facing +x (yaw -90 deg: outward (-sin y, -cos y) = (1, 0)), mouth 2.6 m out at (2.6, 0)
  const y = -Math.PI / 2, mx = [{ x: 0, z: 0, yaw: y, mx: 2.6, mz: 0, y: 0 }];
  for (let i = 1; i <= 5; i++) mx.push({ x: 30 * i, z: 300, yaw: 0, mx: 30 * i, mz: 297.4, y: 0 });
  const mk = (i, x, z) => ({ x, z, y: 0, yaw: 0, pts: [x, z, x + 10, z], vi: 0, d: 1, wt: 0, ab: 0, st: 0, activity: i % 2 ? 'commute_transit' : 'walk' });
  const crowd = []; for (let i = 0; i < 30; i++) crowd.push(mk(i, -80 - i * 3, 40));
  const queue = { ...mk(99, 8, 4), wt: 1e9 }; crowd.push(queue);
  const step = dt => { for (const a of crowd) { if (a.ab) continue; if (a.st) { const dx = a.st.x - a.x, dz = a.st.z - a.z, r = Math.hypot(dx, dz), s = Math.min(r, 1.4 * dt); if (r > .15) { a.x += dx / r * s; a.z += dz / r * s; } else if (a.st.h) a.ab = 1; } else if (!(a.wt > 0) && a.pts.length > 4) { const tx = a.pts[4], tz = a.pts[5], r = Math.hypot(tx - a.x, tz - a.z), s = Math.min(r, 1.3 * dt); if (r > .1) { a.x += (tx - a.x) / r * s; a.z += (tz - a.z) / r * s; } } } };
  const F = createMetroFlow(), seen = { v: false }, ctx = { unseen: (x, z) => !seen.v || Math.hypot(x, z) > 70, px: 0, pz: 0, h: 8, wkEnd: false };
  let upAtMouth = 0;
  for (let t = 0; t < 120; t += .1) {
    F.frame(.1, t, mx, crowd, ctx);
    for (const a of crowd) if (a._rd === 4 && !a.ab && Math.hypot(a.x - (2.6 - 1.2), a.z) < .05) upAtMouth++;
    step(.1);
  }
  const s = F.stats;
  assert.ok(s.up >= 2 && s.down >= 2, `people come up (${s.up}) and go down (${s.down}) in 2 min at 08`);
  assert.ok(upAtMouth > 0, 'coming up starts at the top of the stairs inside the canopy');
  assert.ok(s.entrances === 1, 'only entrances within 150 m (the others are 300 m away)');
  assert.ok(!queue._rd && queue.wt === 1e9, 'the bus stop queue is never borrowed');
  // given back once out of view and 30 s later
  // no entrance near any more (the player walked away): only the give-back runs
  for (let t = 120; t < 200; t += 1) { F.frame(1, t, [], crowd, ctx); step(1); }
  assert.ok(crowd.every(a => !a._rd && !a._rb && !a.ab), 'everyone given back');
  // 4 nearest only
  const many = []; for (let i = 0; i < 8; i++) many.push({ x: i * 10, z: 5, yaw: 0, mx: i * 10, mz: 2.4, y: 0 });
  const F2 = createMetroFlow(); F2.frame(.1, 0, many, crowd, ctx); assert.equal(F2.stats.entrances, 4, 'at most 4 entrances'); F2.frame(.1, 1, [], [], ctx);
  // leaving the regions: all back at once
  const F3 = createMetroFlow(); for (let t = 0; t < 30; t += .1) { F3.frame(.1, t, mx, crowd, ctx); step(.1); }
  F3.frame(.1, 31, [], [], ctx); assert.ok(crowd.every(a => !a._rd && !a._rb), 'restored when the crowd goes');
  console.log(`[PASS] 3. flow at 08 for 2 min at one entrance: ${s.up} up, ${s.down} down; given back; 4 nearest entrances only`);
}

// 4) wiring
{
  const se = fs.readFileSync(W + 'public/props-ext/sign-extras.js', 'utf8'), me = fs.readFileSync(W + 'public/props-ext/metro-entrances.js', 'utf8'), npc = fs.readFileSync(W + 'public/npc/npc.js', 'utf8');
  assert.match(se, /import\('\.\/metro-entrances\.js'\)\.then\(m => \{ if \(!dead\) me = m\.createMetroEntrances\(deps, scene, heightAt\); \}/);
  assert.match(se, /\(\) => me\?\.update\(px, pz\)/); assert.match(se, /me\?\.dispose\(\)/);
  assert.match(me, /boxes\(G\.canopy\)/, 'Seoul canopy boxes'); assert.match(me, /MOUTH = 2\.6/); assert.match(me, /scene\.userData\.mx = mx/);
  assert.match(me, /setInterval\(/, 'follows the player by itself'); assert.match(me, /clearInterval\(iv\)/);
  assert.match(npc, /regMet\.frame\(dt, simT, lastRc \? scene\.userData\.mx : \[\], lastRc \? crowd : \[\], \{ unseen: ridersUnseen, px, pz, h, wkEnd: isWeekend\(\) \}\)/);
  assert.match(npc, /regMet = m\.createMetroFlow\(\)/); assert.match(npc, /metro: regMet && \{/);
  console.log('[PASS] 4. sign-extras loads the canopies, npc.js runs the flow (regional only), countInView().metro');
}
console.log('=== KOREA REGIONAL METRO TESTS PASSED ===');
