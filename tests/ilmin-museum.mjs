// Live parcel, five walking surfaces and four floors of sashes at both detail levels.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Raycaster, Scene, Vector3 } from 'three';
import { validateBytes } from 'gltf-validator';
import { PNG } from 'pngjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { setLandmarkDemY } from '../src/districts.js';
import { isWindowLit, windowBuildingSeed } from '../src/night-windows.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { FACE, wallFaces } from '../public/props-ext/facade-relief.js';
import { columnWalls } from '../public/props-ext/stair-columns.js';
import { landmarkBlock } from './helpers/landmark-block.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read = path => readFileSync(new URL('../public/'+path, import.meta.url));
const json = path => JSON.parse(read(path+'.json'));
const id = 'ilmin-museum', catalog = json('data/landmarks-meta'), data = json('data/world-static');
const matches = catalog.meta.filter(m => m.id === id || m.name === '일민미술관');
assert.equal(matches.length, 1);
const [m] = matches;
assert.ok(m.inline && m.approxDims && m.approxFacade && !m.far);
assert.equal(json('i18n/en')[m.name], 'Ilmin Museum of Art');
assert.ok(!data.heroLandmarks.some(q => q.id === id || q.name === m.name));
assert.deepEqual(m.hostChunk, [-1, -1]);
assert.equal(m.plat.length, 5);
const buf = read(m.glb);
assert.ok(buf.length <= 1400000 && verifyGlbBuffer(buf).passed);
const { issues } = await validateBytes(buf);
assert.equal(issues.numWarnings + issues.numErrors, 0, JSON.stringify(issues.messages));
const end = 20 + buf.readUInt32LE(12), model = JSON.parse(buf.toString('utf8', 20, end));
const calls = model.meshes.flatMap(mesh => mesh.primitives);
assert.equal(calls.length, 1);
const count = model.accessors[calls[0].indices].count;
const { standardCount, detailWithin } = model.nodes[0].extras;
assert.ok(count/3 <= 10000 && standardCount < count && standardCount/3 < 7500);
assert.equal(model.images.length, 1);
const layer = model.materials[0];
assert.ok(layer.extras.receiveShadow && layer.emissiveTexture.texCoord === 1);
const v = model.bufferViews[model.images[0].bufferView], off = end + 8 + v.byteOffset;
const { width, height, data: pixels } = PNG.sync.read(buf.subarray(off, off + v.byteLength));
assert.deepEqual([width, height], [1024, 512]);
function nightRed(hit) {
  const i = Math.floor(hit.uv.x*width) + width/2, j = Math.floor(hit.uv.y*height);
  return pixels[(j*width+i)*4];
}

const prevFetch = globalThis.fetch;
let colours;
try {
  globalThis.fetch = async path => path === 'data/building-colors.json' || path === 'data/community.json'
    ? Response.json(json(path.slice(0, -5))) : new Response(null, { status: 404 });
  colours = (await loadWorkerData(p => p)).bldgColors;
} finally { globalThis.fetch = prevFetch; }
const { buildings, walls, roads, coll, wall, det } = await landmarkBlock(-1, -1, colours);

// Generate the same stair columns as the live street. A GLB-only ray
// misses the white concrete shaft that used to cover the door glass.
function done(iterator) {
  let step;
  do step = iterator.next(); while (!step.done);
  return step.value;
}
const faces = done(wallFaces(wall, det));
const atEntrance = o => Math.abs((faces[o]+faces[o+2])/2 + 38.1) < .05 &&
  Math.abs((faces[o+1]+faces[o+3])/2 + 373.85) < .05;
const entrance = Array.from({ length: faces.length / FACE }, (_, i) => i * FACE).filter(atEntrance);
assert.ok(entrance.length && entrance.every(o => faces[o+10] >= 5000), 'Registered stone facade');
assert.ok(!done(columnWalls(faces, () => true)).some(({ o }) => atEntrance(o)), 'Clear museum doors');
const b = buildings[14], [host] = walls.filter(w => w.pts.join() === b.pts.join());
assert.deepEqual([b.k, b.h, b.hEst, host.win, host.fl, host.open], [7, 24.6, 0, 210, 7, false]);
const [x, z] = [-29.433333, -368.5], Y = heightAt(x, z);
assert.ok(Math.abs(host.top - Y - b.h) < .001 && Math.abs(data.landmarkDemY[id] - Y) < .001);
const front = (u, d) => {
  const w = Math.hypot(1, 36.1);
  return [-38.6+(u-36.1*d)/w, -391.9+(36.1*u+d)/w];
};
const center = Math.hypot(1, 36.1)*.375;
assert.ok(!json('chunks/s_-1_-1').some(([a, b]) => a > -42 && a < -16 && b > -393 && b < -354));
for (const file of ['bake.json', 'bake_-1_-1.json'])
  assert.ok(!read('chunks/'+file).includes('[5,-38.1,38.7,-373.8,'), 'The stock awning masks the right sash');

setLandmarkDemY(data.landmarkDemY);
const restore = localLandmarkFiles(), serve = globalThis.fetch;
globalThis.fetch = async r => (r.url ?? r) === 'data/landmarks-meta.json'
  ? Response.json({ ...catalog, meta: matches }) : serve(r);
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  for (const scale of [1, .6]) {
    const lm = createLandmarkManager({ scene: new Scene(), heightAt, coll, nearScale: () => scale });
    const entry = lm.get(id), player = { x: -55, z: -380 };
    assert.ok(Math.hypot(entry.x-x, entry.z-z) < .001 && !entry.farMesh);
    await lm.ensureNear(player);
    lm.update(player);
    const group = entry.nearGroup;
    assert.ok(group.visible && group.children.length === 1);
    group.updateMatrixWorld(true);
    const mesh = group.children[0], mat = mesh.material;
    assert.ok(mesh.castShadow && mesh.receiveShadow && !mat.transparent);
    assert.equal(mesh.geometry.drawRange.count, scale === 1 ? Infinity : standardCount);
    const bounds = new Box3().setFromObject(group, true);
    assert.ok(Math.abs(bounds.max.y-Y-m.h) < .005);
    for (const [time, factor] of [['night', 1], ['sunset', .55], ['noon', 0]]) {
      lm.setTod({ id: time });
      assert.ok(Math.abs(mat.emissiveIntensity-factor*m.emissiveNight) < .001);
    }

    const ray = new Raycaster();
    const hit = ([a, b], y, [c, d], h = y) => {
      ray.set(new Vector3(a, Y+y, b), new Vector3(c-a, h-y, d-b).normalize());
      ray.far = Math.hypot(c-a, d-b, h-y);
      const sample = ray.intersectObject(mesh, false)[0];
      assert.ok(sample, 'Open cladding at '+[a,b,y]);
      return sample;
    };
    const west = (u, y) => hit(front(u, 4), y, front(u, -.1));
    const depth = (u, y) => 4-west(center+u, y).distance;
    assert.ok(depth(.4, 2) < .10 && depth(1.13, 2) > .40, 'Inset behind carved granite');
    assert.ok(depth(0, 4.85) > 1.25 && depth(0, 24.68) > 1.52, 'Splayed base and projecting rosette');
    assert.ok(nightRed(west(center+2.04, 3.66)) > 200, 'Lantern');
    // 14 regular upper sashes per storey, plus the three canted faces.
    const seed = windowBuildingSeed(x, z);
    let on = 0;
    for (const f of [5.69, 10.59, 15.49, 20.39]) {
      const y = f+1.41;
      assert.ok(depth(.17, y) > 1.24);
      for (const sign of [-1, 1]) {
        const s = west(center+sign*1.48, y);
        assert.ok(s.distance > 3.16 && s.distance < 3.53 && sign*s.face.normal.z > .55);
      }
      for (const i of [-3, -2, -1, 1, 2, 3, 4, 5]) {
        for (const delta of Math.abs(i) === 3 ? [0] : [-.682, .682]) {
          const u = center + 3.81*i + delta, s = west(u+.159, y);
          assert.ok(Math.abs(s.distance-3.919) < .006, 'Recessed sash at '+[u,y]);
          const bay = 3 + Math.floor((1-u/Math.hypot(1,36.1))*10);
          const lit = isWindowLit('office', 'night', seed, bay, Math.floor(y*7/23.7));
          assert.equal(nightRed(s) > 90, lit, 'Worker night occupancy at '+[u,y]);
          if (lit) on++;
        }
      }
    }
    assert.ok(on > 4 && on < 30);
    // A short rear window on the north return has a higher sill.
    const north = (u, y) => hit([-38.6+u, -396], y, [-38.6+u, -391.5]);
    assert.ok(north(13.47, 5.91).distance < north(13.47, 6.95).distance-.12);
    assert.ok(north(13.47, 26.7).distance < 4);
    assert.ok(north(17.914, 7.31).distance < 3.77, 'Close tile seam past the last jamb');

    // Compare the GLB treads against walking height, then push into the
    // original wall. Elevated oriel collision must not block the entrance.
    for (const u of [-.54, 0, .54]) {
      let y = heightAt(...front(center+u, 2.17));
      for (let i = 0; i < 5; i++) {
        const p = front(center+u, 1.78-.319*i), next = lm.platformAt(...p, y, .29);
        assert.ok(next > y && next-y < .22 && Math.abs(next-hit(p, 1.72, p, -1).point.y) < .005);
        assert.ok(!coll.push({ x: p[0], z: p[1] }, .4, next+1));
        y = next;
      }
    }
    const contact = (u, d, h) => {
      const [x,z] = front(center+u, d);
      return coll.push({ x, z }, .26, Y+h)?.b;
    };
    assert.equal(contact(0, .08, 1), host);
    assert.ok(contact(0, 1.05, 5)?._landmark && contact(-1.28, 1.05, .18)?._landmark);
    const path = roads[52];
    assert.deepEqual([path.c, path.w], [7, 2.6]);
    const [a,b,c,d] = path.pts.slice(-4);
    for (let i = 0; i <= 48; i++) {
      const x = a+(c-a)*i/48, z = b+(d-b)*i/48, y = heightAt(x,z);
      assert.equal(lm.platformAt(x, z, y, .6), -Infinity);
      assert.ok(!coll.push({x,z}, .4, y+1));
    }
    lm.update({ x: x+detailWithin+1, z });
    assert.equal(mesh.geometry.drawRange.count, standardCount);
    lm.update({ x: x+scale*m.near+1, z });
    assert.ok(!group.visible);
    lm.dispose();
  }
} finally {
  restore();
}
console.log('Ilmin Museum of Art', buf.length, 'bytes, triangles', count/3, standardCount/3, 'one draw');
