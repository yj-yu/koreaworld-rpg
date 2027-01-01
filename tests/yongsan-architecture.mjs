// Local-space checks on the Yongsan hero models.
// The broader station test covers the actual map exits, traffic and railway.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, DoubleSide, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function model(id, budget, height, limit = 20000) {
  const bytes = readFileSync('public/models/heroes/' + id + '.glb');
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { scene, parser, animations } = await loader.parseAsync(data, '');
  scene.updateMatrixWorld(true);
  let calls = 0, triangles = 0;
  scene.traverse(obj => {
    if (!obj.isMesh) return;
    obj.material.side = DoubleSide;
    triangles += obj.geometry.index.count / 3;
    calls++;
  });
  assert.ok(calls <= budget && triangles <= limit, id + ' geometry budget');
  assert.ok(!animations.length && !parser.json.textures?.length, id + ' static vertex colors');
  const bounds = new Box3().setFromObject(scene);
  assert.ok(Math.abs(bounds.max.y - height) < .03, id + ' roof silhouette');
  console.log(id, { calls, triangles, bytes: bytes.length });
  return (origin, direction, distance) =>
    new Raycaster(new Vector3(...origin), new Vector3(...direction), 0, distance)
      .intersectObject(scene, true);
}

const station = await model('yongsan-station', 6, 42.37, 34500);
for (const x of [-71, -70, -69, -68, -67]) {
  const path = station([x, 1.6, 99], [0, 0, -1], 40);
  assert.equal(path.length, 0, 'clear approach alongside steps at ' + x);
}
// A short planting bed, three distinct metal units and an unblocked crossing.
// Probe beside the centre of each lid to avoid a vertex/triangle boundary.
const above = (x, z) => station([x, 5, z], [0, -1, 0], 9)[0];
const bed = above(-32.53,128.47);
assert.ok(bed && bed.point.y < .66 && bed.point.y > .1, 'planting bed below eye level');
for (const x of [-3.84, -1.36, 1.12]) {
  const top = above(x+.08,116.6);
  assert.equal(top?.object.material.name, 'Silver_Steel_Vault_Ribs');
  assert.ok(Math.abs(top.point.y-1.82) < .04, 'metal cap ' + x);
}
for (const x of [-2.6, -.12]) assert.ok(above(x,116.66).point.y < -.54, 'space between units');
for (const u of [-22.3,-21,-19.7]) assert.equal(station([u,.8,137], [0,0,-1], 23).length, 0);
const heights = new Set();
for (let z = 95.25; z > 62.5; z -= .5) {
  const tread = station([-58, 10, z], [0, -1, 0], 10)[0];
  assert.ok(tread, 'missing stair tread at ' + z);
  heights.add(tread.point.y.toFixed(2));
}
assert.equal(heights.size, 54, 'three flights of 18 risers');
// At the head of the three flights, paired sliding leaves and handles have
// to sit between the streamed wall and the camera wall. A backdrop or a
// bright line painted through the wall would also pass the stair count.
for (const u of [-62.26, -56.5, -50.74]) {
  const first = (x, y) => {
    const hit = station([u+x, y, 65], [0, 0, -1], 5)[0];
    assert.ok(hit && hit.point.z > 61.96 && hit.point.z < 62.12, 'landing depth');
    return hit.object.material.name;
  };
  for (const d of [-1, 1]) {
    assert.equal(first(.55*d, 11), 'Cyan_Concourse_Glass');
    assert.equal(first(1.34*d, 11), 'Silver_Steel_Vault_Ribs');
  }
  assert.equal(first(.51, 12.1), 'Night_Glow_Concourse_Warm');
}
for (const y of [12.95, 18.93, 24.91]) {
  const louvre = station([-1.61, y, 110], [0, 0, -1], 9)[0];
  assert.ok(louvre && Math.abs(louvre.point.z-103.9) < .025, 'folded screen between retail wings');
}
// Sample the visible surface over each of the three station name characters.
for (const u of [-5.5, 0, 5.5]) {
  let letters = 0;
  for (let dx = -1.8; dx < 1.8; dx += .3) {
    for (let y = 31.9; y < 35.5; y += .3) {
      const hit = station([-22 + u + dx, y, 116], [0, 0, -1], 8)[0];
      if (hit?.object.material.name === 'Night_Glow_KTX_Arch_LED') letters++;
    }
  }
  assert.ok(letters > 10, 'visible curved lettering at ' + u);
}

// Sample just off the centre mullion of each recessed bay. Above a pair of
// doors the glass is dark, while the six displays show the lit interior.
let doors = 0, windows = 0;
for (let i = 0; i < 9; i++) {
  const x = 3.5 + (i + .5) * 47 / 9 + .68;
  const surface = y => station([x, y, 110], [0, 0, -1], 8)[0]?.object.material.name;
  assert.equal(surface(6.83), 'Night_Glow_Bronze_Wash', 'indirect cove lighting ' + i);
  const pane = surface(3.24);
  if (pane === 'Cyan_Concourse_Glass') doors++;
  if (pane === 'Night_Glow_Concourse_Warm') windows++;
}
assert.deepEqual([doors, windows], [3, 6], 'distinct entrance and display glazing');

const frontHlod = decodeHLOD(Uint8Array.from(readFileSync('public/chunks/hlod.bin')).buffer);
for (const [x,z] of [[-1092.9,4166.4], [-1077.2,4136.9]]) {
  assert.ok(!frontHlod.some(b => Math.hypot(b.cx-x,b.cz-z) < 1.5), 'house in distant plaza');
}

const tower = await model('amorepacific-hq', 5, 112.45);
// A recessed dark panel is insufficient. Each aperture must open into
// the same central courtyard and terminate at the opposite inner wall.
for (const [nx, nz, height] of [[-1, 0, 63], [0, 1, 37], [0, -1, 90]]) {
  for (const u of [-10, 0, 10]) {
    const hit = tower([nx*50+nz*u, height, nz*50-nx*u], [-nx, 0, -nz], 75)[0];
    assert.ok(hit?.distance > 65 && hit.distance < 68, 'open garden ' + [nx, nz, u]);
  }
}
const pond = tower([0, 120, 0], [0, -1, 0], 120)[0];
assert.ok(Math.abs(pond.point.y - 23.13) < .03, 'open atrium down to reflecting pool');

// The west and centre hotels meet only high above the passage. The eastern
// pair share a low ballroom. Neither the GLB nor the world tile can close
// these openings. Check the geometry from the river and the market side.
const hotel = await model('seoul-dragon-city', 5, 149.99);
for (const sign of [-1, 1]) {
  const cross = (x, y) => hotel([x, y, sign*34], [0, 0, -sign], 68);
  for (const x of [-73, -62, -51]) {
    for (const y of [1.7, 54, 104]) assert.equal(cross(x, y).length, 0, 'open arch');
    assert.ok(cross(x, 123).length, 'upper link');
  }
  for (const x of [-100, -24, 96]) assert.ok(cross(x, 90).length, 'hotel tower');
  assert.equal(cross(30, 58).length, 0, 'separate towers');
  assert.ok(cross(30, 19).length, 'ballroom');
}
const read = name => readFileSync('public/' + name);
const { buildings, roads } = decodeChunk(read('chunks/c_-3_7.bin'));
assert.equal(buildings[263].h, 140, 'west guest rooms');
assert.equal(buildings[265].h, 32, 'shared eastern base');
const skyline = decodeHLOD(Uint8Array.from(read('chunks/hlod.bin')).buffer);
const mass = skyline.filter(b => Math.hypot(b.cx + 1391.78, b.cz - 3831.13) < .02);
assert.deepEqual(mass.map(b => b.h), [32], 'same base in the streamed distance tile');
const metadata = JSON.parse(read('data/landmarks-meta.json'));
const id = 'seoul-dragon-city', entry = metadata.meta.find(e => e.id === id);
const { origin } = JSON.parse(read('chunks/manifest.json'));
const x0 = (entry.lon - origin.lon)*origin.kx, z0 = (origin.lat - entry.lat)*origin.kz;
const c = Math.cos(entry.ry), s = Math.sin(entry.ry);
const footway = roads[77];
assert.equal(footway.c, 7);
assert.ok(footway.w >= 2.6 - .01);
for (let i = 0; i < footway.pts.length-2; i += 2) {
  const [x, z, u, v] = footway.pts.slice(i, i+4);
  const n = Math.ceil(Math.hypot(x-u, z-v)*4);
  for (let k = 0; k <= n; k++) {
    const dx = x-x0 + (u-x)*k/n, dz = z-z0 + (v-z)*k/n;
    const a = c*dx-s*dz, b = s*dx+c*dz;
    for (const [l, r, lo, hi] of entry.coll) {
      const d = Math.hypot(Math.max(0, l-a, a-r), Math.max(0, lo-b, b-hi));
      assert.ok(d > footway.w/2 + .125, 'no new ground obstacle on footway 77');
    }
  }
}
// A clear collider is not sufficient if a projecting brace obstructs the view.
for (const y of [.55, 1.7]) {
  const direction = new Vector3(1, 0, .004).normalize().toArray();
  assert.equal(hotel([80.4, y, -19.58], direction, 47).length, 0, 'visible width of footway');
}
for (const x of [-73, -62, -51]) {
  assert.ok(entry.coll.every(([l, r]) => x < l || x > r), 'no collider under the bridge');
}
console.log('[PASS] Yongsan architecture');
