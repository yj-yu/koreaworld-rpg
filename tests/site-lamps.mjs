// Lamps of squares, pedestrian streets, yards and parks reach the street light map (public/props-ext/site-lamps.js).
// node tests/site-lamps.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { gather, HIGHEST, LAYERS, LOWEST, MOST, REACH, WIDE } from '../public/props-ext/site-lamps.js';
import { falloff, glowSources } from '../public/app-ext/street-glow.js';

const mesh = (name, rows) => {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), Math.max(1, rows.length));
  m.name = name; m.count = rows.length;
  rows.forEach(([x, y, z, s = [1, 1, 1]], i) => m.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), .7), new THREE.Vector3(...s))));
  return m;
};
const run = (meshes, ground = () => 20, x = 0, z = 0) => gather(n => meshes.find(m => m.name === n), ground, x, z);

// 1. A post: the light hangs where the head is, over the ground below it.
{
  const [p] = run([mesh('downtown-lamp-heads', [[5, 24.3, 7]])]);
  assert.deepEqual([p.hx, p.hz, p.y], [5, 7, 20]);
  assert.ok(Math.abs(p.h - 4.3) < 1e-4 && Math.abs(p.r - p.h * WIDE) < 1e-9);
}
// 2. A pedestrian street has no mesh of heads. Its pools lie on the paving.
{
  const [p] = run([mesh('ped-street-light-pools', [[1, 31.05, 2, [3, 1, 4]]])], () => 0);
  assert.ok(Math.abs(p.y - 31.05) < 1e-4 && p.h === 5.5, 'the paving is the foot, not the terrain');
}
// 3. Apartments: posts light the yard, stair windows and canopy lamps do not. River parks: heads only.
{
  const y = 26, rows = [[0, y, 0, [.306, .143, .51]], [9, y, 0, [.367, .459, .367]], [20, y, 0, [.938, 1.04, .071]], [30, 23, 0, [.408, .051, .408]], [40, 22, 0, [1.96, .84, .04]]];
  assert.deepEqual(run([mesh('apt-night-glow', rows)]).map(p => p.hx), [0, 9]);
  assert.deepEqual(run([mesh('river-parks', [[0, 24, 0, [.36, .12, .24]], [3, 22, 0, [.12, 4.2, .12]], [6, 24, 0, [.07, .07, .8]]])]).map(p => p.hx), [0]);
}
// 4. Hidden instances and lamps out of reach are left out, the nearest are kept, and the list stays limited.
{
  assert.equal(run([mesh('plaza-site-lamps', [[0, 20.3, 0], [0, 20 + HIGHEST + 1, 5], [REACH + 5, 25, 0]])]).length, 0);
  assert.ok(LOWEST > .5);
  const many = Array.from({ length: MOST + 300 }, (_, i) => [(MOST + 300 - i) * .3, 25, 0]), list = run([mesh('open-lamp-heads', many)]);
  assert.equal(list.length, MOST);
  assert.ok(Math.max(...list.map(p => p.hx)) < (MOST + 1) * .3);
}
// 5. Every layer that borrows the paint of the street lamp pools (switched off by the light map) is on the list, so no new one stays dark.
{
  const text = fs.readdirSync('public/props').filter(f => f.endsWith('.js')).map(f => [f, fs.readFileSync('public/props/' + f, 'utf8')]);
  const names = new Set(LAYERS.map(l => l[0])), borrowers = text.filter(([, t]) => /InstancedMesh\(pg, src\.material/.test(t));
  assert.ok(borrowers.length >= 10, `${borrowers.length} layers borrow the paint`);
  for (const [f, t] of borrowers) assert.ok([...names].some(n => t.includes(`'${n}'`)), `${f} draws pools without light: add its heads to LAYERS`);
  for (const n of names) assert.ok(text.some(([, t]) => t.includes(`'${n}'`)), `no layer draws ${n}`);
}
// 6. In the map such a lamp is no brighter at its foot than a street lamp, and lights the paving half way to the next one, 20 m on.
{
  const rows = run([mesh('downtown-lamp-heads', [[0, 24.3, 0], [20, 24.3, 0]])]), src = glowSources([], [[], rows]);
  const at = x => src.reduce((s, p) => s + p.k * falloff(Math.abs(p.x - x), p.h) * Math.max(0, 1 - ((p.x - x) / p.r) ** 2) ** 2, 0);
  assert.ok(at(0) > .8 && at(0) < 1.1 && at(10) > .08, `foot ${at(0).toFixed(2)}, between ${at(10).toFixed(2)}`);
}
// 7. Street lamps hand the list on, and stop drawing black pools over the road while the map is on.
{
  const { createStreetlights } = await import('../src/props/streetlights.js');
  const scene = new THREE.Scene(), l = createStreetlights({ scene, manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 }, zones: [] }, heightAt: () => 0, coverAt: () => 0, streamer: { roadWaysAround: () => [], hasTerrainAt: () => true, committedCount: 0 }, coll: {}, isLowSpec: () => false });
  const row = { hx: 1, hz: 2, y: 0, h: 4, dim: .7 }, lane = { hx: 9, hz: 2, y: 0, h: 4, dim: .4 };
  l.laneLamps([lane]); const before = l.lowLamps[1]; l.siteLamps([row]);
  assert.deepEqual(l.lowLamps[1], [lane, row]);
  assert.notEqual(l.lowLamps[1], before, 'a new list calls for a new map');
  l.mapped = true; assert.equal(l.pools.material.visible, false);
  l.mapped = false; assert.equal(l.pools.material.visible, true);
}
console.log('PASS site lamps');
process.exit(0);
