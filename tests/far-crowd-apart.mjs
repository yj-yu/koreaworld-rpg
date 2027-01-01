#!/usr/bin/env node
// Two people do not stand in each other. Friends were pressed into each other by somebody in their way or when they turned round,
// whoever kept to the edge of a narrow way walked through a person standing there, and people at one spot of the kerb shared it
// until the light turned. Strangers who pass each other on a narrow way may still touch for a moment.
// node tests/far-crowd-apart.mjs
import assert from 'node:assert/strict';
import { createAmbientSim, ambRand } from '../public/npc/ambient-crowd.js';

const N = 400, fps = 30, IN = .3; // m between two middles: one body is in the other
const chain = (p, c) => { const u = [0]; for (let k = 2; k < p.length; k += 2) u.push(u.at(-1) + Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1])); return { p: Float32Array.from(p), u, l: u.at(-1), c, v: 1, zn: 'commercial', tx: 0, tz: 0, x: (p[0] + p.at(-2)) / 2, z: (p[1] + p.at(-1)) / 2, y0: 0, y1: 0, n0: [], n1: [] }; };
const friends = (S, i, j) => S.mate[i] === j || S.g3[i] === j || S.g3[j] === i || S.g3[i] >= 0 && S.g3[i] === S.mate[j] || S.g3[j] >= 0 && S.g3[j] === S.mate[i];
const inside = (S, i, x, z) => Math.hypot(S.x[i] - x, S.z[i] - z) < IN;

// streets of four widths in a grid, with 20 people standing in the way
const sum = { friends: 0, standing: 0, frames: 0 };
for (const [c, width] of [[1, [2, 2]], [3, [1.5, 1.5]], [4, null], [6, null]]) {
  const chs = [], ends = {}; for (let a = -3; a <= 3; a++) for (let b = -3; b < 3; b++) chs.push(chain([b * 36, a * 36, b * 36 + 36, a * 36], c), chain([a * 36, b * 36, a * 36, b * 36 + 36], c));
  for (const q of chs) for (const e of [0, 1]) (ends[e ? [q.p[2], q.p[3]] : [q.p[0], q.p[1]]] ??= []).push([q, e]);
  for (const l of Object.values(ends)) for (const [q, e] of l) for (const [o, f] of l) if (o !== q) q[e ? 'n1' : 'n0'].push([o, f]);
  const oth = new Float64Array(40); for (let k = 0; k < 20; k++) { oth[k * 2] = (k % 5 - 2) * 36 + 12; oth[k * 2 + 1] = (Math.floor(k / 5) - 2) * 36 + .3; }
  const S = createAmbientSim(N, ambRand(3)), E = { nets: [{ chs }], px: 0, pz: 0, ok: () => true, density: () => .09, walk: () => true, seen: () => false, ground: () => 0, oth, nOth: 20, ...(width && { width: () => width, pave: () => true }) };
  for (let f = 0; f < 60 * fps; f++) {
    S.frame(1 / fps, E); if (f < 20 * fps) continue; sum.frames++;
    for (let i = 0; i < N; i++) if (S.ch[i] && S.fade[i] > .5 && Math.hypot(S.x[i], S.z[i]) < 60) {
      for (let k = 0; k < 20; k++) if (inside(S, i, oth[k * 2], oth[k * 2 + 1])) sum.standing++;
      for (let j = i + 1; j < N; j++) if (S.ch[j] && S.fade[j] > .5 && friends(S, i, j) && inside(S, i, S.x[j], S.z[j])) sum.friends++;
    }
  }
}
// a red light of 45 s
const wait = { waiting: 0, inside: 0 };
for (let seed = 1; seed < 6; seed++) {
  const A = chain([-50, 0, -6, 0], 3), B = chain([6, 0, 50, 0], 3); A.n1 = [[B, 0, true, [-6, 0, 6, 0]]]; B.n0 = [[A, 1, true, [6, 0, -6, 0]]];
  let t = 0; const S = createAmbientSim(70, ambRand(seed)), E = { nets: [{ chs: [A, B] }], px: 0, pz: 0, ok: () => true, density: () => .5, walk: () => t % 60 < 15, seen: () => true, ground: () => 0 };
  for (let f = 0; f < 150 * fps; f++) {
    t += 1 / fps; S.frame(1 / fps, E); if (f < 20 * fps) continue;
    for (let i = 0; i < 70; i++) if (S.st[i] === 2) { wait.waiting++; for (let j = i + 1; j < 70; j++) if (S.st[j] === 2 && inside(S, i, S.x[j], S.z[j])) wait.inside++; }
  }
}
console.log(`in each other, per frame: friends ${(sum.friends / sum.frames).toFixed(3)}, in somebody standing ${(sum.standing / sum.frames).toFixed(3)}; at the light ${(wait.inside / wait.waiting * 100).toFixed(2)} % of those waiting`);
assert.ok(sum.friends / sum.frames < .03, 'friends walk in each other');
assert.ok(sum.standing / sum.frames < .03, 'people walk through somebody standing');
assert.ok(wait.waiting > 5000 && wait.inside / wait.waiting < .005, 'people wait at the light in each other');
console.log('far-crowd-apart OK');
