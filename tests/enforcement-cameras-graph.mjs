// The real cameras on the real street graph of provincial cities: a car driving 25 km/h too fast past each one is photographed once.
import assert from 'node:assert/strict';
import { regionalCity } from './helpers/regional-city.mjs';
import { createFixedCam } from '../public/traffic-ext/enforcement/fixed-cam.js';
import { createCameraPacks } from '../public/traffic-ext/enforcement/packs.js';

const city = await regionalCity(), tick = () => new Promise(r => setTimeout(r, 5)), packs = createCameraPacks(f => fetch('data/enforcement/' + f));
globalThis.__game.st = { car: { vid: 'sedan', pos: { y: 0 } } }; globalThis.__game.fleet = { currentSpec: { kind: 'car' } };
const share = [];
for (const name of ['강릉', '청주', '상무', '삼산']) {
  await city.go(name);
  const [px, pz] = city.place(name);
  const cams = new Set(), edges = city.edges();
  for (const dx of [-800, 0, 800]) for (const dz of [-800, 0, 800]) { // near() looks 400 m around, the graph reaches farther
    for (let k = 0; k < 2; k++) { packs.near(px + dx, pz + dz); await tick(); }
    for (const c of packs.near(px + dx, pz + dz)) if (c.speed) cams.add(c);
  }
  const ctx = { drive: () => true, toast() {}, yAt: () => 0, edgesNear: (x, z, r) => edges.filter(e => e.pts.some((p, i) => i % 2 === 0 && Math.abs(p - x) < r + 250 && Math.abs(e.pts[i + 1] - z) < r + 250)) };
  let shot = 0;
  for (const c of cams) {
    const fines = [], C = createFixedCam(w => fines.push(w), { near: () => [c] }), v = (c.limit + 25) / 3.6;
    for (let s = -40; s < 40; s += v / 30) C.update(1 / 30, c.x + c.ux * s, c.z + c.uz * s, 22, ctx);
    assert.ok(fines.length <= 1, `${name}: ${fines.length} fines at one camera`);
    if (fines.length) { assert.equal(fines[0], 70000, name); shot++; }
  }
  assert.ok(cams.size >= 5, `${name}: ${cams.size} cameras`);
  share.push(`${name} ${shot}/${cams.size}`); assert.ok(shot / cams.size >= .8, share.at(-1));
}
city.close();
console.log('[PASS] enforcement-cameras-graph: ' + share.join(', '));
