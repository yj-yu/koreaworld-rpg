import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { cellOf, inPoly, segD, xz } from '../scripts/lib/korea-cells.mjs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkLandmark({ id, name, enName, gu, h, maxTris, maxBytes, colliders = 1 }) {
  const heroes = worldStatic.heroLandmarks.filter(e => e.id === id);
  assert.equal(heroes.length, 1, `${id}: expected single heroLandmarks entry`);
  const [hero] = heroes;
  assert.equal(hero.name, name);
  assert.equal(hero.gu, gu);
  assert.equal(hero.kr, 1);
  assert.equal(hero.est, 1);
  assert.ok(Math.abs(hero.h - h) < 0.5);
  assert.equal(en[name], enName);
  assert.ok(en[gu], `${id}: missing gu translation for ${gu}`);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far && asset.near >= 1200);
  assert.ok(Array.isArray(asset.coll) && asset.coll.length === colliders);

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.deepEqual(manifest.files, [asset.glb]);

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(minY >= -0.05 && minY <= 0.1, `${id}: base should sit at Y=0 (got ${minY})`);
  assert.ok(Math.abs(maxY - h) < 1.5, `${id}: height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(1) };
}

// Check the shipped geometry, including the light strips, from both plazas.
// A painted profile on a solid block must fail even if its budget is identical.
const { scene: tower } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes('models/heroes/gyeongju-tower.glb')).buffer, '');
tower.updateMatrixWorld();
const hit = (x, y, z, dx, dz) =>
  new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz)).intersectObject(tower)[0]?.point;
for (const side of [-1, 1]) {
  const blocked = (x, y) => !!hit(x, y, side * 30, 0, -side);
  for (const y of [6, 20, 35, 55, 64, 69]) {
    assert.ok(!blocked(.1, y), `tower or lights block sky at height ${y}`);
    assert.ok(blocked(side * 15, y), 'glazed flank missing');
  }
  // The passage reaches the plaza, and the top floors close it.
  assert.ok(!blocked(.1, 3) && blocked(.1, 77), 'missing passage or observation deck');
  // Probe from inside the void, beyond both front faces. Nine eave tips
  // project farther into the building than the shaft immediately below.
  // The middle is a square light shaft open to the sky (aerial view), so the
  // storeys are cut through the walls in front of and behind it.
  for (const z of [-5, 5]) for (let y = 5.1; y < 56; y += .2) {
    const w = hit(0, y, z, side, 0)?.x * side;
    assert.ok(w > 2 && w < 15.3, `gap in shaft lining at ${y}, ${z}`);
  }
  for (const z of [-14, 14]) {
    const span = y => hit(0, y, z, side, 0)?.x * side;
    let eaves = 0, last = -1;
    for (let y = 5.1; y < 56; y += .2) {
      const w = span(y);
      assert.ok(w > 2 && w < 15.3, `gap in lining at ${y}, ${z}`);
      if (w - span(y - .5) > .9 && y - last > 2) { eaves++; last = y; }
    }
    assert.equal(eaves, 9, 'nine storeys must read in the depth of the opening');
  }
}

// Neither the light reveal nor a vertical glazing joint may span a turned
// eave. Sample just inside the opening at the front and back cladding.
for (const side of [-1, 1]) {
  for (let y = 4.9; y < 57; y += .47) {
    const x = hit(0, y, 14, side, 0).x - side * .12;
    assert.ok(!hit(x, y, 30, 0, -1), `cladding inside the silhouette at ${x}, ${y}`);
  }
}
// The lateral gaps between the fins are open, with three transverse ties.
for (const y of [14, 30, 48]) assert.ok(!hit(30, y, 0, -1, 0), 'filled side bay');
for (const y of [20.6, 39.4, 55.3]) assert.ok(hit(30, y, 0, -1, 0), 'missing transverse beam');

const gn = checkLandmark({
  id: 'gangneung-ktx-station', name: '강릉역 KTX 역사', enName: 'Gangneung Station KTX',
  gu: '강원 강릉시', h: 26.7, maxTris: 10000, maxBytes: 400000, colliders: 4
});
// The old rectangular hall crossed Yongji-ro. Compare the active footprint
// to the actual road tile, then probe the loaded model at pedestrian height.
const station = meta.find(m => m.id === gn.id);
const site = worldStatic.heroLandmarks.find(h => h.id === gn.id);
const [cx, cz] = xz(site.lon, site.lat);
const cs = Math.cos(station.ry), sn = Math.sin(station.ry);
const toWorld = ([x, z]) => [cx + cs * x + sn * z, cz - sn * x + cs * z];
const roads = cellOf(Math.floor(cx / 500), Math.floor(cz / 500)).r;
const [hall, ...posts] = station.coll;
// buildLandmarkFootprints uses ground-relative tops. Only the rendered GLB
// receives yOff, so the 27.8 m roof lantern with a buried plinth stops at 26.3 m.
assert.equal(hall.h, gn.height + station.yOff);
const outline = hall.pts.flat();
const clearance = ([x, z]) => {
  let gap = Infinity;
  for (const [halfWidth, line] of roads) {
    for (let i = 0; i + 3 < line.length; i += 2)
      gap = Math.min(gap, segD(x, z, ...line.slice(i, i + 4)) - halfWidth);
  }
  return gap;
};
assert.ok(Math.abs(site.lat - 37.76441) < .00004 && Math.abs(site.lon - 128.899536) < .00005);
const wallGap = Math.min(...hall.pts.map(toWorld).map(clearance));
assert.ok(wallGap > 2 && wallGap < 6, 'hall must face the plaza and stay off Yongji-ro');
// Revisit the previous map pin and count quarter-metre centreline samples.
// A corner-distance check alone misses a road running straight through a shell.
const [oldX, oldZ] = xz(128.8994, 37.7641);
let samples = 0, crossed = 0;
for (const [, line] of roads) {
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [x0, z0, x1, z1] = line.slice(i, i + 4), dist = Math.hypot(x1 - x0, z1 - z0);
    for (let j = 0; j < dist; j += .25) {
      const x = x0 + (x1 - x0) * j / dist, z = z0 + (z1 - z0) * j / dist;
      if (Math.hypot(x - oldX, z - oldZ) > 65) continue;
      samples++;
      if (inPoly((x - cx) * cs - (z - cz) * sn, (x - cx) * sn + (z - cz) * cs, outline)) crossed++;
    }
  }
}
assert.ok(samples > 400, 'missing station frontage road');
assert.equal(crossed, 0, 'road still runs through station');
const { scene: hallModel } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes(station.glb)).buffer, '');
hallModel.updateMatrixWorld();
const probe = (x, y, z, dx, dz) => new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz))
  .intersectObject(hallModel)[0]?.point;
for (let i = 0; i < 32; i++) {
  const a = (i + .5) * Math.PI / 16, x = Math.sin(a), z = Math.cos(a);
  // No sky between the glazing and the roof. Sample each side of the screen joint.
  for (const y of [8, 12.28, 12.33, 17.8, 21.92]) {
    const p = probe(48 * x, y, 48 * z, -x, -z);
    assert.ok(p && Math.abs(Math.hypot(p.x, p.z) - 33) < .6, 'broken drum facade');
  }
  const p = probe(34 * x, 1.65 - station.yOff, 34 * z, -x, -z);
  assert.ok(p && inPoly(p.x - .5 * x, p.z - .5 * z, outline) &&
    !inPoly(p.x + .5 * x, p.z + .5 * z, outline), 'hall collision must follow glass');
}
for (const [l, r, back, front, top] of posts) {
  const x = (l + r) / 2;
  const canopy = new Raycaster(new Vector3(x, 12, (back + front) / 2), new Vector3(0, -1, 0))
    .intersectObject(hallModel)[0].point.y;
  assert.ok(Math.abs(canopy + station.yOff - top) < .01, 'canopy collider top mismatch');
  assert.ok(clearance(toWorld([l, front])) > 2);
  assert.ok(Math.abs(probe(x, 3, 42, 0, -1).z - front) < .02, 'misplaced canopy support');
  assert.ok(back > 34, 'leave space behind columns');
}
for (const x of [-7, 0, 7]) {
  assert.ok(Math.abs(probe(x, 3, 45, 0, -1).z - 30.5) < .4, 'door hidden behind a barrier');
  assert.ok(probe(x, 7.12, 45, 0, -1).z >= 35, 'missing entrance canopy');
}
console.log('[PASS] Gyeongbuk and Gangwon landmarks (Gyeongju Tower, Gangneung KTX)', gn, { samples, crossed, wallGap });
