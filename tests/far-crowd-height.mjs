#!/usr/bin/env node
// Nobody in a full street walks in the air or in the ground. Asking for the ground under a walker is rationed per frame; the ration
// went to the same first walkers on every frame, so in a full hilly street at 30 frames a second the last third kept the height they
// came in at (Myeongdong: 91 of 411 people off by more than .2 m, up to 2.5 m).
// node tests/far-crowd-height.mjs
import assert from 'node:assert/strict';
import { createAmbientSim, ambRand } from '../public/npc/ambient-crowd.js';

const chain = p => { const u = [0]; for (let k = 2; k < p.length; k += 2) u.push(u.at(-1) + Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1])); return { p: Float32Array.from(p), u, l: u.at(-1), c: 3, v: 1, zn: 'commercial', tx: 0, tz: 0, x: (p[0] + p.at(-2)) / 2, z: (p[1] + p.at(-1)) / 2, y0: 0, y1: 0, n0: [], n1: [] }; };
const hill = (x, z) => 4 * Math.sin(x / 40) + 3 * Math.cos(z / 35); // up to 13 % steep
for (const [people, fps] of [[600, 30], [600, 60], [600, 15], [1500, 30]]) {
  const chs = []; for (let k = -5; k <= 5; k++) chs.push(chain([-110, k * 18, 110, k * 18]), chain([k * 18 + 9, -110, k * 18 + 9, 110]));
  let asked = 0; const sim = createAmbientSim(people, ambRand(7)), E = { nets: [{ chs }], px: 0, pz: 0, ok: () => true, density: () => 1, walk: () => true, seen: () => false, ground: (x, z) => (asked++, hill(x, z)) };
  let worst = 0, off = 0, n = 0; for (let f = 0; f < 40 * fps; f++) {
    if (f === 20 * fps) asked = 0; sim.frame(1 / fps, E); if (f < 20 * fps || f % fps) continue;
    for (let i = 0; i < people; i++) if (sim.ch[i]) { const d = Math.abs(sim.y[i] - hill(sim.x[i], sim.z[i])); n++; if (d > .2) off++; worst = Math.max(worst, d); }
  }
  console.log(`${people} walkers at ${fps} fps: worst ${worst.toFixed(2)} m, ${off} of ${n} looks over .2 m, ${(asked / 20 / fps).toFixed(0)} heights a frame`);
  assert.ok(n / 20 > people * .8, 'the street is not full: ' + n / 20);
  assert.ok(worst < .25 && off < n * .001, 'somebody walks in the air or in the ground');
  assert.ok(asked / 20 < people * 3.2, 'more heights are asked for than walkers need');
}

// A stepped plaza is still in the round-robin pass. Follow a single
// walker to hold the viewing distance constant across the 50 m LOD.
{
  const stairs = { ...chain([0, 0, 78, 0]), c: 4, v: 1.3, plaza: true, kp: true, groundDelay: .075 };
  const sim = createAmbientSim(1, ambRand(877));
  let asked = 0, ground = 0;
  const env = { nets: [{ chs: [stairs] }], px: 39, pz: 64, ok: () => true, density: () => .05,
    oldShare: 0, pairs: 0, ground: () => (asked++, ground) };
  function frames(n, distance) {
    asked = 0;
    for (let j = 0; j < n; j++) {
      if (sim.live) { env.px = sim.x[0]; env.pz = sim.z[0] + distance; }
      sim.frame(.05, env);
    }
    return asked;
  }
  frames(60, 64);
  assert.equal(sim.live, 1);
  for (let i = 0; i < 20 && !frames(1, 64); i++) {}
  assert.equal(asked, 1);
  ground = -.16;
  assert.equal(frames(2, 53), 1, 'missed a step on the first near stride');
  assert.ok(sim.y[0] < 0, 'walked past the riser at the old height');
  assert.equal(frames(30, 20), 15, '75 ms needs two frames at 20 Hz');
  const far = frames(40, 65);
  assert.ok(far >= 3 && far <= 5, 'quick sampling continued in the distance: ' + far);
}
console.log('far-crowd-height OK');
