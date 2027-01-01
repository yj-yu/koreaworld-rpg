// The circuits and kart tracks outside Seoul: the baked data follows the map, laps have their published length and corners, nothing lies in a building, road or other track.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { corners, createLoop, nearestOn, placeAt } from '../public/raceways/loop.js';
import { CLASSES, lapTime, lineOf, paceOf } from '../public/raceways/pace.js';
import { readSite } from '../public/raceways/read.js';
import { SITES } from '../scripts/lib/raceways/sites.mjs';
import { cellOf, inPoly } from '../scripts/lib/korea-cells.mjs';
import { onRoad } from '../scripts/lib/grounds/clear.mjs';

for (const bake of ['clear-raceway-blocks', 'bake-raceways']) execFileSync('node', [`scripts/${bake}.mjs`, '--check'], { stdio: 'inherit' }); // no plain block stands for a stand any more

// the sums of a loop: a circle of 100 m driven anticlockwise (left hand bends) seen from above, z to the south
{
  const T = createLoop(Array.from({ length: 200 }, (_, i) => [100 * Math.cos(i * Math.PI / 100), -100 * Math.sin(i * Math.PI / 100)]));
  assert.ok(Math.abs(T.L - 200 * Math.PI) < .1 && T.K.every(k => Math.abs(k - .01) < 1e-4));
  const o = placeAt(T, T.L * 7.25, 5, {});
  assert.ok(Math.hypot(o.x, o.z + 95) < .1, 'to the left is towards the middle, any number of laps on');
  const p = nearestOn(T, 0, -95);
  assert.ok(Math.abs(p.s - T.L / 4) < 1 && Math.abs(p.side - 5) < .1);
}

for (const site of SITES) {
  const data = readSite(JSON.parse(readFileSync(`public/data/raceways/${site.id}.json`, 'utf8')));
  const cells = new Map();
  const building = (x, z) => {
    const k = Math.floor(x / 500) + ',' + Math.floor(z / 500);
    if (!cells.has(k)) cells.set(k, [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => cellOf(Math.floor(x / 500) + i, Math.floor(z / 500) + j).b)));
    return cells.get(k).some(P => inPoly(x, z, P));
  };
  for (const t of data.tracks) {
    const { T } = t;
    const links = site.id === 'paju' ? data.paths.reduce((a, p) => a + p.points.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p.points[i][0], q[1] - p.points[i][1]), 0), 0) : 0;
    const off = (T.L + links) / 1000 / t.km - 1;
    assert.ok(Math.abs(off) < (t.kind === 'kart' ? .14 : .08), `${t.id}: ${T.L.toFixed(0)} m against ${t.km} km`);
    if (t.corners) assert.ok(Math.abs(corners(T).length - t.corners) <= 2, `${t.id}: ${corners(T).length} corners against ${t.corners}`);
    const o = {};
    let [crossed, tight] = [0, 0];
    for (let i = 0; i < T.n; i++) {
      assert.ok(Math.abs(t.way[i]) <= t.width / 2 - .6, `${t.id}: the racing line stays on the asphalt`);
      if (Math.abs(T.K[i]) > .125) tight++; // 8 m: less than any kart track has
      for (const side of [t.way[i], t.width / 2, -t.width / 2, t.left[i], -t.right[i]]) {
        placeAt(T, T.S[i], side, o);
        const [x, z] = [o.x + data.x, o.z + data.z];
        assert.ok(!building(x, z), `${t.id}: station ${i} at ${side.toFixed(1)} m lies in a building`);
        if (onRoad(x, z, 0)) crossed++;
      }
    }
    assert.ok(tight <= 3, `${t.id}: ${tight} stations bend tighter than 8 m`);
    // only the bridge of Yongin has a road of the map below it
    if (t.bridge) assert.ok(crossed <= 24, `${t.id}: ${crossed}`);
    else assert.equal(crossed, 0, `${t.id}: a road crosses`);
    // the racing line is worth its name: every class is faster on it than along the middle, and laps take as long as such cars need
    for (const name of t.kind === 'kart' ? ['kart', 'hire'] : ['race', 'club']) {
      const [middle, line] = [T, lineOf(T, t.way)].map(l => lapTime(l, paceOf(l, CLASSES[name])));
      assert.ok(line < middle * .95, `${t.id}, ${name}: ${line.toFixed(1)} s on the racing line, ${middle.toFixed(1)} s in the middle`);
      assert.ok(lapTime(lineOf(T, t.way), paceOf(lineOf(T, t.way), CLASSES[name], 1, true)) > line * 1.06, 'slower in the rain');
    }
  }
  for (const r of [...data.stands, ...data.garages]) {
    const [s, c] = [Math.sin(r.yaw), Math.cos(r.yaw)];
    for (const u of [-.5, -.25, 0, .25, .5]) for (const v of [-.5, .5]) {
      const [x, z] = [r.x + c * u * r.long + s * v * r.deep, r.z - s * u * r.long + c * v * r.deep];
      for (const t of data.tracks) assert.ok(nearestOn(t.T, x, z).far > t.width / 2, `${site.id}: a stand on ${t.id}`);
    }
  }
}
console.log('raceways: data ok');

// The runtime uses local coordinates and one draw, including the start stripe.
import * as THREE from 'three';
import { buildTrack, lapClock, openTrack } from '../public/raceways/track.js';
import { sites } from '../public/raceways/list.js';
for (const [id,x,z] of sites) {
  const site = readSite(JSON.parse(readFileSync('public/data/raceways/'+id+'.json')));
  assert.deepEqual([site.x,site.z],[x,z]);
  const flat = () => 10;
  const m = buildTrack(THREE,site,flat);
  const {position,normal} = m.geometry.attributes;
  assert.ok(position.array.every(Number.isFinite));
  assert.ok(normal.getY(0) > .9, 'road faces up');
  const bytes = Object.values(m.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0);
  assert.ok(bytes < 2000000 && !m.castShadow);
  console.log(id,position.count/3,'triangles',bytes,'bytes');
  m.geometry.dispose(); m.material.dispose();
  for (const t of site.tracks) {
    const clock = lapClock(t);
    const {X,Z,n} = t.T;
    const hit = i => clock(X[i%n],Z[i%n],i*100);
    hit(n-1);
    assert.equal(hit(n).elapsed,null);
    for(let i=n+1;i<2*n;i++) assert.equal(hit(i),undefined);
    assert.equal(hit(2*n).elapsed,100*n);
    hit(Math.floor(n/2));
    hit(n-1);
    assert.equal(hit(n).elapsed,null);
    clock(1e5,1e5,1);
    assert.equal(hit(n),undefined);
  }
  const scene = new THREE.Scene();
  const previous = globalThis.__game;
  globalThis.__game = { st:{mode:'walk'},heightAt:flat };
  const view = openTrack(THREE,scene,site);
  view.step(.1,{x,z});
  assert.equal(scene.children.length,1);
  view.dispose();
  assert.equal(scene.children.length,0);
  globalThis.__game = previous;
}
