// Hands on a handrail: the rails known to the hands lie where the bridge builder draws them, the hand slides down, takes hold and takes
// hold again on the way up, never more than an arm away, and lets go at the end, in a run and with a full hand. Nothing is laid out before somebody comes by.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { read, keepRight, takesRail } from '../public/npc/bridge-walks.js';
import { decodeRoadStructures } from '../public/lib/road-structures.js';
import { kit, RAIL_H, STAIR_H } from '../public/structs/footbridge-detail.js';
import { addWalk, addRail, nearest, createGrip, size } from '../public/lib/handrails.js';
import { createRail } from '../public/interact/rail.js';
import { flightsOf } from '../public/people/treads.js';

const { hypot, abs, max, min } = Math, file = fs.readFileSync(new URL('../public/data/road-structures.bin', import.meta.url));
const raw = decodeRoadStructures(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)), items = read(raw);
const long = P => P.reduce((l, p, i) => l + (i ? hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
const along = (P, Y, s) => { let i = 1, at = 0; for (; i < P.length; i++) { const L = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= at + L || i === P.length - 1) { const t = L ? (s - at) / L : 0; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, Y[i - 1] + (Y[i] - Y[i - 1]) * t, (P[i][0] - P[i - 1][0]) / L, (P[i][1] - P[i - 1][1]) / L]; } at += L; } };
// the way road-structs.js cuts a line before it is drawn
const dense = (P, Y, step) => { const Q = [], H = []; P.forEach((p, i) => { if (!i) { Q.push(p); H.push(Y[0]); return; } const a = P[i - 1], n = max(1, Math.ceil(hypot(p[0] - a[0], p[1] - a[1]) / step)); for (let k = 1; k <= n; k++) { Q.push([a[0] + (p[0] - a[0]) * k / n, a[1] + (p[1] - a[1]) * k / n]); H.push(Y[i - 1] + (Y[i] - Y[i - 1]) * k / n); } }); return [Q, H]; };

const walks = []; flightsOf(raw, w => { walks.push(w); addWalk(w); });
assert.ok(walks.length >= items.length - 5 && walks.length <= items.length, `${walks.length} walks with rails`);
assert.equal(size(), 0, 'no rail is laid out while nobody is there');

// ---- the drawn bar against the known one
const gaps = [];
for (const w of walks.filter((_, i) => i % 9 === 0)) {
  const [Q, H] = dense(w.P, w.Y, w.stair ? .5 : 1.2), V = [], K = kit({ v: (x, y, z, nx, ny, nz) => V.push([x, y, z, ny]) - 1, q() {}, t() {} }, { along, plen: long });
  const draw = K.railing; V.length = 0; draw(Q, H, 1, w.w / 2 - .05, w.stair ? STAIR_H : RAIL_H, [1, 1, 1], .2, w.stair && .86);
  // the two edges of the top face follow each other at the same height
  const top = []; for (let i = 0; i + 1 < V.length; i += 2) if (V[i][3] === 1 && V[i + 1][3] === 1) top.push([(V[i][0] + V[i + 1][0]) / 2, (V[i][1] + V[i + 1][1]) / 2, (V[i][2] + V[i + 1][2]) / 2]);
  const mine = w.stair ? top.slice(top.length / 2) : top; assert.ok(mine.length > 1, 'a drawn bar');
  for (let i = 1; i < mine.length; i++) for (const t of [.25, .5, .75]) {
    const [x, y, z] = mine[i].map((v, k) => mine[i - 1][k] + (v - mine[i - 1][k]) * t), L = hypot(mine[i][0] - mine[i - 1][0], mine[i][2] - mine[i - 1][2]); if (L < .3) continue;
    let best = 9; for (const r of [-1, 1]) { const u = (mine[i][0] - mine[i - 1][0]) / L, v = (mine[i][2] - mine[i - 1][2]) / L, h = nearest(x - v * r * .4, y - 1, z + u * r * .4, .7); if (!h) continue; best = min(best, hypot(h.rail.ax + h.rail.ux * h.t - x, h.rail.ay + h.rail.rise * h.t - y, h.rail.az + h.rail.uz * h.t - z)); }
    gaps.push(best);
  }
}
gaps.sort((a, b) => a - b); const at = q => gaps[gaps.length * q | 0];
assert.ok(gaps.length > 300 && at(.97) < .005, `known rails lie on the drawn ones: ${gaps.length} places, 97 % within ${at(.97).toFixed(4)} m`);
assert.ok(size() < 2600, `${size()} rails at most are kept`);

// ---- one stair, 10 m long and 6 m high, climbed and descended
const X = 90000, stair = { P: [[X, 0], [X, 10]], Y: [0, 6], w: 2.6, stair: true }; addWalk(stair);
const any = () => true, go = (dir, speed, free = any, side = .8) => { const g = createGrip(), out = []; for (let z = dir > 0 ? 0 : 10, k = 0; k < 900 && z >= 0 && z <= 10; k++, z += dir * speed / 60) { const h = g.step(1 / 60, X - side * dir, z * .6, z, dir > 0 ? 0 : Math.PI, speed, free); out.push(h ? { ...h, body: z } : null); } return out; };
{
  const up = go(1, .55), held = up.filter(Boolean); assert.ok(held.length > up.length * .95, 'the hand is on the rail all the way up');
  for (const h of held) { assert.equal(h.side, 'R'); assert.ok(abs(h.x - (X - 1.1525)) < 1e-6 && abs(h.y - (h.z * .6 + .86)) < 1e-6, 'on the bar'); assert.ok(h.z - h.body < .45 && h.z - h.body > -.12, `an arm away: ${h.z - h.body}`); }
  let still = 0; for (let i = 1; i < held.length; i++) { const d = abs(held[i].z - held[i - 1].z); if (d < 1e-9) still++; assert.ok(d < .05, 'the hand never jumps'); } assert.ok(still > held.length * .4, `it holds on: ${still} of ${held.length}`);
  const down = go(-1, .7).filter(Boolean); assert.ok(down.length > 500); for (let i = 1; i < down.length; i++) { assert.equal(down[i].side, 'R'); assert.ok(down[i].z <= down[i - 1].z + 1e-9 && down[i - 1].z - down[i].z < .05, 'it slides down without a jump'); }
  assert.ok(go(1, .55, s => s === 'L').every(h => !h), 'a full hand stays where it is'); assert.ok(go(1, .55, any, 0).every(h => !h), 'nobody reaches over from the middle'); assert.equal(go(1, .55, any, -.8).find(Boolean).side, 'L');
}
assert.equal(nearest(X - .8, 30, 5), null, 'a rail on another level is none');
// ---- the player: stairs, a run, a deck to lean on
{
  addWalk({ P: [[X, 100], [X, 140]], Y: [5, 5], w: 3.6, stair: false });
  const st = { pos: { x: X - .8, y: 3, z: 5 }, yaw: 0, mode: 'walk', onGround: true }, velVec = { x: 0, z: .6 }, r = createRail({ st, velVec, G: () => null }), step = (n, away) => { for (let i = 0; i < n; i++) r.step(1 / 60, away); };
  step(2); assert.equal(st.handrail.side, 'R'); velVec.z = 4; step(1); assert.equal(st.handrail, null, 'nobody runs with a hand on the rail'); velVec.z = .6; step(2); assert.ok(st.handrail);
  st.doing = { do: 'press' }; step(1); assert.equal(st.handrail, null, 'other work comes first'); st.doing = null; st.hands = [{ side: 'R' }]; step(2); assert.ok(!st.handrail); st.hands = null; step(2); assert.ok(st.handrail); step(1, true); assert.ok(!st.handrail, 'not indoors');
  Object.assign(st.pos, { x: X + 1.35, y: 5, z: 120 }); st.yaw = Math.PI / 2; velVec.z = 0; step(30); assert.ok(!st.handrail, 'not at once'); step(60); assert.ok(st.handrail?.two);
  const { L, R } = st.handrail; assert.ok(abs(L.z - R.z) > .35); const left = { x: Math.cos(st.yaw), z: -Math.sin(st.yaw) }; assert.ok((L.x - st.pos.x) * left.x + (L.z - st.pos.z) * left.z > .1 && (R.x - st.pos.x) * left.x + (R.z - st.pos.z) * left.z < -.1, 'each hand on its own side');
  assert.ok(abs(L.y - 6.2) < 1e-9); velVec.z = 1; step(1); assert.equal(st.handrail, null, 'walking on lets go');
}
// ---- hill walks hand in many pieces at once: a few at a time, and never more than a limit
{
  const list = globalThis.__koopRails; for (let i = 0; i < 6000; i++) list.push([i * 3, 1, 50000, i * 3 + 2, 1, 50000, 0, 1]); const was = size(); nearest(0, 0, 0); assert.ok(size() - was <= 64, 'a bite a time');
  for (let i = 0; i < 200; i++) nearest(0, 0, 0); assert.equal(list.length, 0); assert.ok(size() <= 2500); addRail(0, 1, 50100, 2, 1, 50100, 0, 1); const n = size(); addRail(0, 1, 50100, 2, 1, 50100, 0, 1); assert.equal(size(), n, 'the same rail once');
  assert.ok(nearest(1, 0, 50100.3)); const bad = [NaN, 1, 0, 1, 1, 0, 0, 1]; addRail(...bad); assert.equal(size(), n, 'nonsense is left out');
}
// ---- who wants it, and where they walk
{
  const share = age => { let n = 0; for (let i = 0; i < 20000; i++) n += takesRail({ npc: { age }, hs0: Math.imul(i, 0x9e3779b1) >>> 0 }); return n / 20000; };
  assert.ok(share(80) > .85 && share(68) > .6 && share(30) < .2 && share(55) > share(30)); const who = (age, hs0) => ({ npc: { age }, hs0, ch: { bridge: .85 } });
  for (let i = 0; i < 300; i++) { const a = who(20 + i % 60, Math.imul(i, 0x9e3779b1) >>> 0); for (const s of [.01, .5, .99]) { const o = keepRight(a, s, false); assert.ok(o > .1 && o <= .85, `on the right half, inside the rail: ${o}`); if (takesRail(a)) assert.ok(.85 + .45 - .1475 - o < .5, 'within reach of the rail'); } assert.equal(keepRight(a, .5, true), 0); }
}
console.log(`handrails: ${walks.length} walks, ${gaps.length} places on the drawn bars, 97 % within ${(at(.97) * 1000).toFixed(1)} mm`);
