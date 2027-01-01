// Shape of the Everland and Caribbean Bay attractions, from the same functions that build them. Needs no network.
// Files, budgets, licences and registration are checked by tests/bespoke-landmarks.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SITES as MODULES } from '../scripts/regional-landmarks/everland/sites.mjs';
import { groundOf, heightAt, insideOf, lineLength, frames, V } from '../scripts/regional-landmarks/everland/kit.mjs';
import { latLonToXZ } from '../scripts/lib/heritage-park-kit.mjs';
import * as coaster from '../scripts/regional-landmarks/everland/loop-coaster.mjs';
import * as flume from '../scripts/regional-landmarks/everland/flume.mjs';
import * as mega from '../scripts/regional-landmarks/everland/mega-storm.mjs';
import * as aqua from '../scripts/regional-landmarks/everland/aqua-loop.mjs';
import * as tower from '../scripts/regional-landmarks/everland/tower-slides.mjs';
import * as pool from '../scripts/regional-landmarks/everland/wave-pool.mjs';
import * as gate from '../scripts/regional-landmarks/everland/main-gate.mjs';
import { smooth } from '../scripts/regional-landmarks/everland/kit.mjs';

const SITES = MODULES.map(m => m.site());
const read = id => JSON.parse(fs.readFileSync(`scripts/regional-landmarks/bespoke/${id}.json`, 'utf8'));
const dist = (a, b) => V(a).distanceTo(V(b));
// Lowest distance of a line above the ground, away from its two ends.
const clearance = (P, g) => Math.min(...P.map(([x, y, z]) => y - g(x, z)));

// Every place stands on the ground that the model was built for.
for (const s of SITES) {
  const { hero, demY } = read(s.id), [X, Z] = latLonToXZ(s.lat, s.lon);
  assert.ok(Math.abs(hero.lat - s.lat) < 1e-6 && Math.abs(hero.lon - s.lon) < 1e-6, s.id + ': rebuild');
  assert.ok(Math.abs(heightAt(X, Z) - demY) < .8, `${s.id}: ground ${heightAt(X, Z)} against ${demY}`);
}
// No two outlines overlap at a corner, and none reaches the two older models of the park.
const outlines = SITES.map(s => { const { hero } = read(s.id), [X, Z] = latLonToXZ(hero.lat, hero.lon); return [s.id, hero.exclusionOutline.map(([x, z]) => [x + X, z + Z])]; });
for (const [a, P] of outlines) for (const [b, Q] of outlines) if (a !== b) assert.ok(!P.some(p => insideOf(Q, ...p)), `${a} reaches into ${b}`);

{ // Rolling X-Train
  const { P, ups, total } = coaster.route(), F = frames(P, ups), g = groundOf(coaster.lat, coaster.lon), n = P.length;
  assert.ok(total > 600 && total < 760, 'published length 700 m, model ' + total.toFixed(0));
  assert.ok(Math.max(...P.map(p => p[1])) - Math.min(...P.map(p => p[1])) > 26, 'about 30 m high');
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, d = dist(P[i], P[j]);
    assert.ok(d > coaster.STEP * .7 && d < coaster.STEP * 1.1, 'gap in the track at ' + i);
    assert.ok(V(F[i].up).dot(V(F[j].up)) > .5 && V(F[i].t).dot(V(F[j].t)) > .7, 'kink at ' + i);
    assert.ok(Math.abs(V(F[i].up).dot(V(F[i].t))) < 1e-6, 'rails out of square at ' + i);
  }
  let turns = 0; for (let i = 0; i < n; i++) if (F[i].up[1] >= 0 && F[(i + 1) % n].up[1] < 0) turns++;
  assert.equal(turns, 4, 'two loops and a double corkscrew');
  assert.ok(clearance(P, g) > .4, 'track cuts the ground');
  // Trains pass each other's track with room for the riders.
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const apart = Math.min(j - i, n - j + i) * coaster.STEP; if (apart > 14) assert.ok(dist(P[i], P[j]) > 2.1, `track ${i} meets ${j}: ${dist(P[i], P[j]).toFixed(1)} m`); }
}
{ // Thunder Falls
  const A = flume.first(), B = flume.second(), g = groundOf(flume.lat, flume.lon), up = P => Math.max(...P.map(p => p[1]));
  assert.ok(clearance(A, g) > .5 && clearance(B, g) > .5, 'channel under the ground');
  assert.ok(Math.hypot(A.at(-1)[0] - B[0][0], A.at(-1)[2] - B[0][2]) < 3.4, 'both halves meet on the turntable');
  assert.ok(dist(A[0], B.at(-1)) < .5, 'the circuit closes in the station');
  assert.ok(up(B) - Math.min(...B.map(p => p[1])) > 19, '20 m drop');
}
// Water runs downhill. Only Mega Storm climbs, on its motors.
const falls = (P, name, slack = .02) => { for (let i = 1; i < P.length; i++) assert.ok(P[i][1] <= P[i - 1][1] + slack, `${name} runs uphill at ${i}`); };
{
  const g = groundOf(tower.lat, tower.lon);
  for (const k of Object.keys(tower.SLIDES)) { const P = tower.line(k); falls(P, k, .06); assert.ok(clearance(P, g) > 1.2, k + ' under the ground'); }
  const [E, W] = [tower.line('yellowEast'), tower.line('yellowWest')];
  for (const p of E) for (const q of W) assert.ok(dist(p, q) > 2.8, 'the yellow channels touch');
}
{
  const g = groundOf(aqua.lat, aqua.lon), lift = K => smooth(K.map(([x, z, y]) => [x, y, z]), 1.6);
  for (const K of aqua.LANES) { falls(lift(K), 'speed lane', .08); assert.ok(clearance(lift(K), g) > .6, 'lane under the ground'); }
  for (const K of aqua.PIPES) for (const L of aqua.LANES) for (const p of lift(K).slice(3)) for (const q of lift(L)) if (p[0] > -26 && p[0] < 34) assert.ok(dist(p, q) > 1.15, 'pipe cuts a lane at ' + p.map(v => v.toFixed(1)));
}
{
  const P = mega.line(), g = groundOf(mega.lat, mega.lon);
  assert.ok(clearance(P, g) > 1.9, 'Mega Storm under the ground');
  let climbs = 0; for (let i = 6; i < P.length; i += 6) if (P[i][1] > P[i - 6][1] + .3 && P[i - 6][1] <= (P[i - 12]?.[1] ?? 1e9)) climbs++;
  assert.ok(climbs >= 1, 'an uphill run');
}
{ // Wave pool: level ground from shore to beach, just under the water. The game seats the model on the ground at its anchor, so no node is dug out.
  const { pads, demY } = read(pool.id), [X, Z] = latLonToXZ(pool.lat, pool.lon), [{ level, nodes }] = pads;
  assert.ok(Math.abs(level - demY) < .3 && level - demY < pool.WATER - .1, 'ground above the water');
  assert.ok(nodes.every(n => n.length === 2) && nodes.length > 120);
  const has = new Set(nodes.map(String));
  for (const [x, z] of pool.SHORE) for (const i of [0, 10]) for (const j of [0, 10]) assert.ok(has.has(String([Math.floor((x + X) / 10) * 10 + i, Math.floor((z + Z) / 10) * 10 + j])), `slope at the shore ${x}, ${z}`);
}
{ // No car park stalls on the walks and pools of either park.
  const { LANDMARK_LAWNS } = await import('../public/props/landmark-lawns-data.js');
  const yards = LANDMARK_LAWNS.map(r => r.reduce((P, v, i) => (i % 2 ? P.at(-1).push(v) : P.push([v]), P), []));
  for (const s of SITES) if (s.id !== gate.id) { const [X, Z] = latLonToXZ(s.lat, s.lon); assert.ok(yards.some(P => insideOf(P, X, Z)), s.id + ': outside the park outlines'); }
}
{ // Main gate: a person can walk through between any two piers.
  const { meta } = read(gate.id);
  const piers = meta.coll.filter(c => c.pts?.length === 4 && Math.max(...c.pts.map(p => p[0])) - Math.min(...c.pts.map(p => p[0])) < 2);
  assert.equal(piers.length, gate.PIERS.length * 2);
  for (let i = 1; i < gate.PIERS.length; i++) assert.ok(gate.PIERS[i] - gate.PIERS[i - 1] - .84 > 3, 'opening too narrow');
}
console.log('[PASS] Everland and Caribbean Bay:', SITES.length, 'attractions');
