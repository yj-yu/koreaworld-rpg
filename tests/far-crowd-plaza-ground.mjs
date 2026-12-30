#!/usr/bin/env node
// Far crowd on raised plaza paving. A landmark can lay paving over the terrain (meta.plat d: the flagstones of Gwanghwamun Square
// are .13 m up). The player and the near citizens stand on it (landmarks platformAt), and so must the far crowd, whose ground comes
// from ambE.ground in public/npc/npc.js: with the kerbed pavement and the bare terrain only, walkers on a square stood under the
// paving, shoes and contact shade hidden. Real landmark table and height field, the ground function as npc.js has it, and the far
// crowd simulation walking in and out of the square.
// node tests/far-crowd-plaza-ground.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Scene } from 'three';
import '../scripts/lib/world-static.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { createAmbientSim } from '../public/npc/ambient-crowd.js';

const root = new URL('../public/', import.meta.url);
const catalog = JSON.parse(fs.readFileSync(new URL('data/landmarks-meta.json', root)));
const { Request } = globalThis;
globalThis.Request = class extends Request { constructor(u, o) { super(new URL(u, root), o); } };
globalThis.fetch = async request => {
  const u = typeof request === 'string' ? request : request.url;
  if (u.endsWith('landmarks-meta.json')) return Response.json(catalog);
  throw Error('unexpected request ' + u);
};
globalThis.document = { baseURI: root.href, createElement: () => ({ getContext: () => ({ fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }) }) }) };
globalThis.self = globalThis;
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const lm = createLandmarkManager({ scene: new Scene(), heightAt });

// The ground function of the far crowd, taken from npc.js as it stands. Its two outer names are the kerbed pavement (swA: the
// collider's sidewalkAt, below -1e8 where there is none) and the terrain; the landmarks come through globalThis.__game.
const npc = fs.readFileSync(new URL('npc/npc.js', root), 'utf8');
const src = npc.match(/\n {4}ground: (\(x, z\) => \{[^\n]*\}),\n {4}groundLow: lowY,/)?.[1];
assert.ok(src, 'ambE.ground in npc.js is no longer where this test reads it');
// Steps that people walk up (red-road.js registers them) come through onSteps, which is read from npc.js too.
const steps = npc.match(/\n {2}const onSteps = (\(x, z, y\) => \{[^\n]*\});\n/)?.[1];
assert.ok(steps, 'onSteps in npc.js is no longer where this test reads it');
let kerb = () => -1e9;
const coll = {}, onSteps = new Function('coll', 'const { abs, max } = Math; return ' + steps)(coll);
const paving = npc.match(/\n {2}const laid = (\(x, z\) => \{[^\n]*\});\n/)?.[1];
assert.ok(paving, 'laid in npc.js is no longer where this test reads it');
const laid = new Function('coll', 'heightAt', 'return ' + paving)(coll, heightAt);
const ground = new Function('swA', 'heightAt', 'onSteps', 'laid', 'return ' + src)((x, z) => kerb(x, z), heightAt, onSteps, laid);
// what the player stands on where the collider has no surface (main.js surfaceAt): the terrain or the landmark's top over it
const shown = (x, z) => Math.max(heightAt(x, z), lm.platformAt(x, z));

// 1. Before the landmarks are there, and with none in reach: the terrain, as before.
for (const game of [undefined, {}, { landmarks: {} }]) {
  globalThis.__game = game;
  assert.equal(ground(-101.5, -435), heightAt(-101.5, -435));
}
globalThis.__game = { landmarks: lm };
assert.equal(ground(3000, 4000), heightAt(3000, 4000));
// A step lifts the crowd inside its square only.
coll.steps = [{ x: 3000, z: 4000, r: 1, top: () => heightAt(3000, 4000) + .3 }];
assert.equal(ground(3000, 4000), heightAt(3000, 4000) + .3);
assert.equal(ground(3002, 4000), heightAt(3002, 4000));
coll.steps = null;
// The asphalt of an alley or a crossing lies over the terrain: they stand on it, not up to the ankles in it. No bridge overhead.
{
  const h = heightAt(3000, 4000);
  coll.roadAt = (x, z, most) => [h + .12, h + 5].filter(y => y <= most).pop() ?? -Infinity;
  assert.equal(ground(3000, 4000), h + .12);
  coll.roadAt = null;
}

// 2. The south end of Gwanghwamun Square (the paving in front of the Kyobo building), no kerbed pavement: the flagstones.
{
  const x = -101.5, z = -435, h = heightAt(x, z);
  assert.ok(Math.abs(shown(x, z) - h - .13) < .001, 'the square paving moved: pick another spot');
  assert.ok(Math.abs(ground(x, z) - shown(x, z)) < .001, `far crowd ground ${ground(x, z).toFixed(3)} under the paving ${shown(x, z).toFixed(3)}`);
  let paved = 0, off = 0;
  for (let u = -138; u <= -86; u += 2) for (let v = -470; v <= -424; v += 2) {
    const g = heightAt(u, v), top = shown(u, v);
    if (top - g > .55) continue; // a seat wall or a deck: below
    if (top > g) paved++; else off++;
    assert.ok(Math.abs(ground(u, v) - top) < .001, `ground at ${u},${v}: ${ground(u, v).toFixed(3)}, shown ${top.toFixed(3)}`);
  }
  assert.ok(paved > 250 && off > 60, 'samples on and beside the paving ' + [paved, off]);
  // Just north of the paving's edge: the terrain again.
  assert.equal(ground(-110, -428), heightAt(-110, -428));
  // A kerbed pavement higher than the flagstones stays the ground; one lower than them does not bury anybody either.
  kerb = (x, z) => heightAt(x, z) + .25; assert.ok(Math.abs(ground(x, z) - h - .25) < 1e-6);
  kerb = (x, z) => heightAt(x, z) + .05; assert.ok(Math.abs(ground(x, z) - h - .13) < .001);
  kerb = () => -1e9;
}

// 3. Other squares with the same kind of paving.
for (const id of ['seoul-plaza', 'cheonggye-plaza']) {
  const e = lm.get(id), d = e.plat.find(p => p.d != null);
  const cx = e.x + d.pts.reduce((s, p) => s + p[0], 0) / d.pts.length, cz = e.z + d.pts.reduce((s, p) => s + p[1], 0) / d.pts.length;
  let n = 0;
  for (let u = cx - 20; u <= cx + 20; u += 2) for (let v = cz - 20; v <= cz + 20; v += 2) {
    const g = heightAt(u, v), top = shown(u, v); if (Math.abs(top - g - d.d) > .001) continue; // on the flagstones, not on a seat or a block
    n++; assert.ok(Math.abs(ground(u, v) - top) < .001, `${id} ${u.toFixed(1)},${v.toFixed(1)}`);
  }
  assert.ok(n > 20, id + ' paving samples ' + n);
}

// 4. Not a way up: the far crowd follows paths on the ground, so a top the player has to climb to (a statue plinth, a seat
// wall, a block) is not its ground. Only paving within .6 m above the pavement or terrain counts.
{
  let n = 0;
  for (const id of ['gwanghwamun-square', 'seoul-plaza', 'cheonggye-plaza']) for (const p of lm.get(id).plat) {
    if (p.h == null) continue;
    const e = lm.get(id), x = e.x + p.pts.reduce((s, q) => s + q[0], 0) / p.pts.length, z = e.z + p.pts.reduce((s, q) => s + q[1], 0) / p.pts.length, g = heightAt(x, z);
    if (!(shown(x, z) > g + .6)) continue;
    assert.ok(ground(x, z) - g < .56, `far crowd lifted ${(ground(x, z) - g).toFixed(2)} m onto a raised top of ${id} at ${x.toFixed(1)},${z.toFixed(1)}`);
    n++;
  }
  assert.ok(n >= 3, 'raised tops tried ' + n);
}

// 5. The simulation itself: a path from inside the square out over its north edge (z about -431.2 at x -108), on flat ground.
// Walkers on the paving stand on it, walkers past the edge stand on the terrain. 2 m either side of the edge is the step between
// the two (the ground is read again every half second, then eased).
{
  const X = -108, pts = [X, -455, X, -418], l = 37;
  for (let u = X - 3; u <= X + 3; u++) for (let v = -455; v <= -418; v++) {
    assert.ok(Math.abs(heightAt(u, v + 1) - heightAt(u, v)) < .012, 'the path is no longer on flat ground at ' + [u, v]);
    if (v <= -434) assert.ok(Math.abs(shown(u, v) - heightAt(u, v) - .13) < .001, 'the path leaves the flagstones at ' + [u, v]);
    if (v >= -429) assert.equal(shown(u, v), heightAt(u, v), 'the path is not on bare terrain at ' + [u, v]);
  }
  const c = { p: pts, u: [0, l], l, c: 2, v: 1, zn: 'commercial', tx: 0, tz: 0, x: X, z: -436, y0: 0, y1: 0, n0: [], n1: [], hp0: null, hp1: null };
  let sd = 4242; const rand = () => ((sd = (sd * 1103515245 + 12345) >>> 0) / 4294967296);
  const sim = createAmbientSim(60, rand), E = { nets: [{ chs: [c] }], px: X, pz: -436, ok: () => true, density: () => .5, ground, walk: () => true, red: () => false };
  const dt = 1 / 30; let on = 0, past = 0, worst = 0;
  for (let f = 0; f < 2400; f++) {
    sim.frame(dt, E); if (f < 150) continue;
    for (let i = 0; i < sim.N; i++) {
      if (!sim.ch[i] || sim.fade[i] < .5) continue;
      const x = sim.x[i], z = sim.z[i], up = sim.y[i] - heightAt(x, z);
      assert.ok(Math.abs(x - X) < 3, 'walker off the checked strip at x ' + x.toFixed(1));
      if (z < -433.2) { on++; worst = Math.max(worst, Math.abs(up - .13)); assert.ok(Math.abs(up - .13) < .03, `walker ${i} at z ${z.toFixed(1)} stands ${up.toFixed(3)} m over the terrain, the paving is .13 m up`); }
      else if (z > -429.2) { past++; assert.ok(Math.abs(up) < .03, `walker ${i} at z ${z.toFixed(1)} floats ${up.toFixed(3)} m over the terrain past the paving`); }
    }
  }
  assert.ok(on > 3000 && past > 600, 'walker samples on and past the paving ' + [on, past]);
  console.log(`[far-crowd-plaza-ground] ${on} walker samples on the flagstones (worst ${(worst * 1000).toFixed(0)} mm off), ${past} past the edge on the terrain`);
}
console.log('far crowd stands on raised plaza paving: ok');
