// Near and distant cornices at the bend in Chungmu-ro 11-gil, including the
// signs of the existing shops and the raised shutters under the new walls.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { ChunkCollider, makeGeo, pointInPoly } from '../src/streamer.js';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { loadWorkerData, shopRows } from '../src/worker-init-data.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { planChunkSigns, setSignBrands, signMount } from '../src/signs.js';
import { windowRatesForHour } from '../src/night-windows.js';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';
import { CELL, FACE, faceWindows, wallFaces } from '../public/props-ext/facade-relief.js';
import { shopFronts, shopShut, stairOf } from '../public/props-ext/shop-frames.js';
import { doorOf, writer } from '../public/props-ext/storefront-kit.js';
import { createStorefronts, UPPER_AREAS, LIMIT, LOW, RANGE, wallIndex } from '../public/props-ext/storefronts.js';
import { upper } from '../public/props-ext/euljiro-upper.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url));
const bin = name => new Uint8Array(read('public/chunks/' + name + '.bin')).buffer;
const json = name => JSON.parse(read(name + '.json'));
const { origin, signMountCm } = json('public/chunks/manifest');
const exclusions = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l,
  lon => (lon - origin.lon) * origin.kx, lat => (origin.lat - lat) * origin.kz));
const line = json('data/gwanghwamun/overture-euljiro').segments.find(t => t.id === 'a051f932-19ce-47d9-ab84-0b48267138b2');
assert.equal(line.name, '충무로11길');
const path = line.g.c.map(([lat, lon]) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz]);
function beside([x, z]) {
  return path.slice(1).some(([u, v], i) => {
    const [a, b] = path[i], dx = u - a, dz = v - b;
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(a + t * dx - x, b + t * dz - z) < 16;
  });
}
const { brands, look } = json('public/data/sign-brands');
setSignBrands(brands, look);
const { tables, bldgColors, commSigns, signFaces } = await loadWorkerData(f => f);
assert.ok(tables && bldgColors);
let tile;
const worker = new URL('../src/chunk-worker.js', import.meta.url);
globalThis.self = { location: { href: worker.href }, postMessage: m => { tile = m; } };
await import(worker.href);
await self.onmessage({ data: { type: 'init', tables, bldgColors, roofPalette: ROOF_PALETTE,
  overview: decodeTerrainOverview(bin('terrain_overview')) } });
const collider = new ChunkCollider(), tiles = new Map(), selected = [], hosts = new Set();
const above = wallIndex([upper]), below = wallIndex([json('public/data/storefronts/jongno-euljiro')]);
let faces;
// Include the shops across the southern chunk boundary in the 95 m budget.
for (const tz of [-1, 0]) {
  const key = '2,' + tz, next = -1 - tz;
  await self.onmessage({ data: { type: 'build', lod: 'near', key, buffer: bin('c_2_' + tz),
    demBuf: bin('height_1_' + tz), extraDemBufs: ['0_' + tz, '1_' + next, '0_' + next].map(s => bin('height_' + s)) } });
  assert.equal(tile.type, 'built', tile.message);
  const { coll, shop, road, roadSegs, wall, det } = tile, geo = makeGeo(shop);
  collider.setChunk(key, coll); collider.setRoad(key, road, roadSegs);
  // Match the streamed sign context, including surveyed mounts and
  // modelled buildings. Omitting these can move names to another wall.
  const near = exclusions.filter(l => l && Math.abs(l.x - 1250) < 450 && Math.abs(l.z - 500 * tz - 250) < 450);
  for (let i = 0; i < look.models?.length; i += 3)
    if (Math.abs(look.models[i] - 1250) < 400 && Math.abs(look.models[i + 1] - 500 * tz - 250) < 400)
      near.push({ x: look.models[i], z: look.models[i + 1], r: look.models[i + 2] });
  const plain = q => !near.some(l => inHeroLandmarkExclusion(l, (q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2));
  const plans = planChunkSigns(shopRows(commSigns.get(key), json('public/chunks/s_2_' + tz)),
    { shop, blds: coll, pip: pointInPoly, heightAt, maxSigns: 1200, signFaces: signFaces.get(key), signMountCm: signMountCm?.[key], plain,
      rooms: (_, open) => { geo.userData.open = open; } });
  const signs = { rects: [], blades: [] };
  for (const [q, s, hw, , lo, hi, floor] of plans) {
    const p = [q[0] + q[8] * s, q[1] + q[9] * s, lo, hi];
    if (floor === 5) signs.blades.push(...p); else signs.rects.push(...p, hw, q[6], q[7]);
  }
  tiles.set(key, { tx: 2, tz, group: { userData: { shopGeo: geo } }, signMesh: { id: tz, userData: signs } });
  if (tz !== -1) continue;
  const worker = wallFaces(wall, det);
  let r; do r = worker.next(); while (!r.done);
  faces = r.value;
  faces.by = new Map();
  for (const f of shopFronts(shop.pos, shop.norm, shop.uv, 0, 0, Infinity)) {
    const [x, z, rx, rz, nx, nz, y, , width, , , n] = f;
    const mx = x + rx * width * n / 2, mz = z + rz * width * n / 2;
    const site = above(mx, mz, nx, nz);
    if (!site) continue;
    const host = coll.find(b => b.bx == null && !b.in && pointInPoly(mx - .15 * nx, mz - .15 * nz, b.pts));
    assert.ok(host && site.estimated && beside(site.at) && Math.abs(host.top - y - site.top) < .06);
    hosts.add(host);
    // Enumerate actual 32 m cells, including every coping and sill on a seam.
    const cell = Math.floor(mx / CELL) + ',' + Math.floor(mz / CELL), bars = [], indices = [];
    for (let k = 0; k < faces.length; k += FACE) {
      if (Math.hypot(faces[k] - x, faces[k + 1] - z) > .055 || faces[k + 12] * nx + faces[k + 13] * nz < .98) continue;
      indices.push(k);
      const emit = (u, v, dx, dz, bottom, top, glass, ...rest) => {
        const a = (u - x) * rx + (v - z) * rz, b = a + dx * rx + dz * rz;
        if (glass) bars.push([a, b, bottom - y - .055, top - y, 'pane']);
        else if (top > bottom) bars.push([a - .09, b + .09, bottom - y, top - y, 'pipe']);
        else bars.push([a, b, bottom - y - .055 * rest[16], top - y, 'ledge']);
      };
      const cells = i => Math.floor(faces[k + i] / CELL);
      for (let a = Math.min(cells(0), cells(2)); a <= Math.max(cells(0), cells(2)); a++)
        for (let b = Math.min(cells(1), cells(3)); b <= Math.max(cells(1), cells(3)); b++)
          faceWindows(faces, k, a * CELL, b * CELL, emit);
    }
    if (!faces.by.has(cell)) faces.by.set(cell, []);
    faces.by.get(cell).push(...indices);
    const boards = plans.filter(([q]) => q[18] === f[14]);
    const neighbours = coll.filter(b => b !== host && b.bx == null && !b.in && b.pts && b.x0 < host.x1 + .55 && b.x1 > host.x0 - .55 &&
      b.z0 < host.z1 + .55 && b.z1 > host.z0 - .55);
    selected.push({ f, site, signs, bars, boards, cell, indices, neighbours, open: geo.userData.open, ground: below(mx, mz, nx, nz) });
  }
}
assert.deepEqual([selected.length, hosts.size, RANGE], [13, 9, 95]);
const surface = (x, z) => Math.max(heightAt(x, z), collider.roadAt(x, z));
const triangles = [0, 0, 0], hours = [13, 21, 3], openAt = [0, 0, 0], fixtures = [];
let sections = 0, panes = 0, shutters = 0, paths = 0, shared = 0, probes = 0;
function inspect(W, f, site, bars, neighbours) {
  const { P, I, N } = W;
  assert.ok(I.length && [P, W.C, N, W.F, W.U].every(a => a.every(Number.isFinite)));
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const u = P[b] - P[a], v = P[b + 1] - P[a + 1], w = P[b + 2] - P[a + 2];
    const p = P[c] - P[a], q = P[c + 1] - P[a + 1], r = P[c + 2] - P[a + 2];
    assert.ok((v * r - w * q) * N[a] + (w * p - u * r) * N[a + 1] + (u * q - v * p) * N[a + 2] > 1e-8);
    const low = k => Math.min(P[a + k], P[b + k], P[c + k]), high = k => Math.max(P[a + k], P[b + k], P[c + k]);
    assert.ok(low(1) > f[7] && high(1) < site.top - .065 && low(2) > -.01 && high(2) < .50);
    // Check the entire block, even an apparently empty gap to a blind
    // party wall. Some of the old courtyards are only 10 cm across.
    if (neighbours) {
      const [x, z, rx, rz, nx, nz] = f;
      for (const k of [a, b, c, -1]) {
        const avg = j => k < 0 ? (P[a + j] + P[b + j] + P[c + j]) / 3 : P[k + j];
        const u = x + avg(0) * rx + avg(2) * nx, v = z + avg(0) * rz + avg(2) * nz;
        assert.ok(!neighbours.some(b => pointInPoly(u, v, b.pts)), 'neighbour at ' + site.at);
        probes++;
      }
    }
    for (const [left, right, bottom, top, label] of bars)
      assert.ok(low(0) >= right || high(0) <= left || low(1) >= top || high(1) <= bottom, label + ' at ' + site.at);
  }
  return [0, 1, 2].flatMap(k => {
    const a = P.filter((_, j) => j % 3 === k);
    return [Math.min(...a), Math.max(...a)];
  });
}
for (const { f, site, signs, bars, boards, indices, cell, neighbours, ground, open } of selected) {
  const [x, z, rx, rz, nx, nz, y, h, width, first, dir, n, seed] = f;
  const parts = upper.prepare(site, f, signs, faces);
  const glass = new Set(bars.filter(a => a[4] === 'pane').map(a => a.slice(0, 4).join()));
  assert.equal(glass.size, site.n * site.lights.length / 2);
  panes += glass.size;
  assert.deepEqual(upper.prepare(site, f, signs), parts, 'same silhouette before and after window indexing');
  assert.ok(parts.length && !upper.prepare(site, f.map((v, i) => i === 6 ? v + .2 : v), signs).length);
  for (const [q, s, hw, , lo, hi, floor, , name] of boards) {
    const a = (q[0] + s * q[8] - x) * rx + (q[1] + s * q[9] - z) * rz;
    const d = floor === 5 ? .22 : hw;
    bars.push([a - d, a + d, lo - y, hi - y, name]);
  }
  for (const part of parts) {
    if (['unit', 'flue', 'pipe'].includes(part.type)) {
      fixtures.push(part.type);
      const m = (part.a + part.b) / 2;
      const blades = [x + rx * m, z + rz * m, y + part.lo, y + part.hi];
      assert.ok(!upper.prepare(site, f, { blades }, faces).some(p => p.type === part.type));
      if (part.type === 'pipe') {
        // A future glazing pattern can occupy the old solid pier.
        const changed = faces.slice(indices[0], indices[0] + FACE);
        changed[7] += .65;
        changed.by = new Map([[cell, [0]]]);
        assert.ok(!upper.prepare(site, f, signs, changed).some(p => p.type === 'pipe'));
      }
    }
    sections++;
    let coarse;
    for (const level of [0, 1, 2]) {
      const W = writer();
      W.put({ x: 0, z: 0, y: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: 1 });
      upper.draw(W, part, width * n, level);
      const bounds = inspect(W, f, site, bars, level === 2 ? neighbours : null);
      coarse ||= bounds;
      assert.ok(bounds.every((v, i) => Math.abs(v - coarse[i]) < .055), 'large LOD change at ' + site.at);
      triangles[level] += W.triangles;
    }
  }
  ground?.bays.forEach((o, i) => {
    if (o?.k !== 'workshop') return;
    const bay = first + dir * i, [a, b] = doorOf(width, bay);
    assert.ok(!stairOf(width, seed, bay, h));
    shutters++;
    hours.forEach((hour, j) => { if (!shopShut(f, i, hour === 13 ? 0 : 1, windowRatesForHour(hour)[3], open)) openAt[j]++; });
    for (const d of [.6, .9, 1.2, 1.5, 1.8]) for (const off of [-.3, 0, .3]) {
      const t = i * width + (a + b) / 2 + off, u = x + rx * t + nx * d, v = z + rz * t + nz * d;
      assert.ok(!collider.hits({ x: u, z: v }, .35) && !collider.push({ x: u, z: v }, .35, surface(u, v) + .4), 'blocked door ' + site.at);
      paths++; if (collider.kindAt(u, v) === 1) shared++;
    }
  });
}
assert.deepEqual(fixtures.sort(), ['flue', 'pipe', 'unit']);
assert.deepEqual([shutters, paths], [15, 225]);
assert.deepEqual([panes, sections, probes], [97, 68, triangles[2] * 4]);
assert.ok(openAt[0] > openAt[2] && triangles[2] < 2300);
// The two shop floors differ by 69 cm. Their folded eaves must meet at
// the same point above the pavement at both near and distant settings.
for (const level of [0, 2]) {
  function joint(style) {
    const { site, f, signs } = selected.find(t => t.site.style === style);
    const [x, z, rx, rz, nx, nz, y] = f, W = writer();
    W.put({ x, z, rx, rz, nx, nz, y, ky: 1 });
    upper.draw(W, upper.prepare(site, f, signs, faces).find(p => p.type === 'bend'), site.length, level);
    return W.P.reduce((p, v, i) => { if (!(i % 3)) p.push(W.P.slice(i, i + 3)); return p; }, []);
  }
  const a = joint('corner'), b = joint('return');
  const common = a.filter(([x, y, z]) => b.some(([u, v, w]) => Math.hypot(x - u, y - v, z - w) < .001));
  assert.ok(common.some(([x, , z]) => Math.hypot(x - 1208.4, z + 98.2) > .4));
}

// Existing lamps, cables and furniture have a 197 m catchment. Check
// the model itself, not just the little exclusion square at its centre.
const { heroLandmarks, landmarkDemY } = json('public/data/world-static');
const hero = heroLandmarks.find(h => h.id === 'euljiro-street');
const { glb } = json('public/data/landmarks-meta').meta.find(h => h.id === hero.id);
const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(read('public/' + glb)).buffer, '');
model.scene.position.set((hero.lon - origin.lon) * origin.kx, landmarkDemY[hero.id], (origin.lat - hero.lat) * origin.kz);
model.scene.updateMatrixWorld(true);
let existing = 0;
const cells = new Map();
function visit(tri, fn) {
  const box = new THREE.Box3().setFromPoints([tri.a, tri.b, tri.c]).expandByScalar(.01);
  for (let i = Math.floor(box.min.x / 3); i <= Math.floor(box.max.x / 3); i++)
    for (let j = Math.floor(box.min.z / 3); j <= Math.floor(box.max.z / 3); j++)
      fn(i + ',' + j, box);
}
model.scene.traverse(m => {
  if (!m.isMesh) return;
  const { index, attributes: { position } } = m.geometry;
  const vertex = i => new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(m.matrixWorld);
  for (let i = 0; i < (index?.count || position.count); i += 3) {
    const tri = new THREE.Triangle(vertex(i), vertex(i + 1), vertex(i + 2));
    existing++;
    visit(tri, (id, box) => {
      if (box.max.y < 33.9 || box.max.x < 1150 || box.min.x > 1249 || box.max.z < -105 || box.min.z > -49) return;
      if (!cells.has(id)) cells.set(id, []);
      cells.get(id).push({ tri, box });
    });
  }
});
assert.ok(existing && cells.size);
for (const { f, site, signs } of selected) {
  const [x, z, rx, rz, nx, nz, y] = f, W = writer();
  W.put({ x, z, rx, rz, nx, nz, y, ky: 1 });
  for (const part of upper.prepare(site, f, signs, faces)) upper.draw(W, part, f[8] * f[11], 2);
  const vertex = i => new THREE.Vector3().fromArray(W.P, W.I[i] * 3);
  for (let i = 0; i < W.I.length; i += 3) {
    const tri = new THREE.Triangle(vertex(i), vertex(i + 1), vertex(i + 2));
    visit(tri, (id, box) => {
      for (const o of cells.get(id) || [])
        assert.ok(!box.intersectsBox(o.box) || !box.intersectsTriangle(o.tri) || !o.box.intersectsTriangle(tri), 'street fixture ' + site.at);
    });
  }
}

// Run the production selection, not just the 13 new walls. Compare a view
// with and without the upper storeys, including every existing ground vertex.
const region = UPPER_AREAS.find(a => a.box[0] === 1159), load = region.load;
const savedFetch = globalThis.fetch;
globalThis.fetch = async url => ({ ok: true, json: async () => JSON.parse(readFileSync(url)) });
globalThis.cancelAnimationFrame = () => {};
const position = new THREE.Vector3(), night = { value: 0 }, env = { quality: 'high' };
const streamer = { collider, relief: { night, tiles }, windowRates: windowRatesForHour(13) };
globalThis.__game = { camera: { position }, streamer, env, surfaceAt: surface };
const peak = { high: 0, low: 0 }, extra = { high: 0, low: 0 };
const walk = [[1162, -86], [1187, -85], [1198, -89], [1216, -92], [1224, -91], [1227, -74], [1230, -57]];
const eye = (x, z) => position.set(x, surface(x, z) + 1.63, z);
const layers = [];
async function start(enabled) {
  const scene = new THREE.Scene();
  region.load = enabled ? load : async () => ({ upper: { ...upper, walls: [] } });
  eye(...walk[0]);
  const layer = createStorefronts({ THREE }, scene), stats = globalThis.__storefronts;
  layers.push(layer);
  const settle = () => { for (let i = 0; i < 24; i++) layer.tick(Infinity); };
  layer.tick();
  await new Promise(resolve => setImmediate(resolve));
  settle();
  assert.ok(stats.ready && layer.mesh);
  return { layer, scene, stats, settle };
}
let rays = 0, boards = 0, blades = 0, doors = 0;
const both = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
try {
  const before = await start(false), after = await start(true);
  const mesh = after.layer.mesh;
  assert.ok(mesh && after.stats.upper);
  globalThis.__reliefStats = { of: k => k === '2,-1' ? faces : null };
  after.settle();
  assert.notEqual(after.layer.mesh, mesh, 'an index can arrive while standing still');
  assert.equal(upper.faces('2,0'), null);
  assert.deepEqual(after.layer.mesh.geometry.index.array, mesh.geometry.index.array);
  function compare() {
    before.settle(); after.settle();
    const a = before.stats, b = after.stats, q = env.quality;
    assert.equal(after.scene.children.length, 1);
    assert.equal(a.bays, b.bays);
    assert.equal(a.total, b.total);
    assert.ok(!a.upper && b.upper && b.triangles > a.triangles);
    assert.ok(b.triangles <= (q === 'low' ? LOW : LIMIT));
    const g = before.layer.mesh.geometry, h = after.layer.mesh.geometry;
    assert.equal(h.index.count, b.triangles * 3);
    assert.deepEqual(h.index.array.subarray(0, g.index.count), g.index.array);
    for (const [k, attr] of Object.entries(g.attributes))
      assert.deepEqual(h.attributes[k].array.subarray(0, attr.array.length), attr.array);
    peak[q] = Math.max(peak[q], b.triangles);
    extra[q] = Math.max(extra[q], b.triangles - a.triangles);
    return g.index.count;
  }
  for (const p of walk) {
    eye(...p);
    for (env.quality of ['low', 'high']) for (const h of hours) {
      night.value = h === 13 ? 0 : 1;
      streamer.windowRates = windowRatesForHour(h);
      compare();
    }
  }
  night.value = 0; streamer.windowRates = windowRatesForHour(13);
  const ray = new THREE.Raycaster();
  for (const { f, site, boards: plans, ground } of selected) {
    const [x, z, rx, rz, nx, nz, y, , width, first, dir, n] = f, length = width * n;
    eye(x + rx * length / 2 + nx * 1.8, z + rz * length / 2 + nz * 1.8);
    const start = compare(), shown = after.layer.mesh, view = new THREE.Mesh(shown.geometry, both);
    view.position.copy(shown.position); view.updateMatrixWorld();
    // Existing ground geometry is identical. Cast only into the new suffix.
    view.geometry.setDrawRange(start, view.geometry.index.count - start);
    function clear(a, d, h, side, back) {
      const tx = x + a * rx + d * nx, tz = z + a * rz + d * nz;
      const px = tx + rx * side + nx * back, pz = tz + rz * side + nz * back;
      const p = new THREE.Vector3(px, surface(px, pz) + 1.63, pz), q = new THREE.Vector3(tx, h, tz);
      ray.far = q.distanceTo(p) - .003;
      ray.set(p, q.sub(p).normalize());
      assert.ok(!ray.intersectObject(view).length, 'blocked sightline at ' + site.at);
    }
    for (const board of plans) {
      const [f, t, w, , bottom, top, floor] = board;
      const a = (f[0] + t * f[8] - x) * rx + (f[1] + t * f[9] - z) * rz, mount = signMount(board);
      if (floor === 5) blades++; else boards++;
      for (const h of [bottom + .04, (bottom + top) / 2, top - .04]) for (const side of [-1, 1]) for (const i of [-1, 0, 1]) {
        if (floor === 5) clear(a + side * .09, mount + .42 + .17 * i, h, side * 3, 1.6);
        else clear(a + .86 * w * i, mount + .075, h, side * .48, floor === 1 ? 1.7 : 3.8);
        rays++;
      }
    }
    ground?.bays.forEach((o, i) => {
      if (o?.k !== 'workshop') return;
      const [a, b] = doorOf(width, first + dir * i);
      for (const h of [.17, 1.2, 1.9]) for (const t of [a + .06, (a + b) / 2, b - .06]) {
        clear(i * width + t, .01, y + h, 0, 1.6);
        doors++;
      }
    });
    view.geometry.setDrawRange(0, Infinity);
  }
  assert.ok(boards >= 5 && blades >= 2 && doors === 135);
  eye(1398, -76);
  after.settle();
  assert.ok(!after.stats.upper && after.stats.ready);
} finally {
  for (const layer of layers) layer.dispose();
  both.dispose(); region.load = load; globalThis.fetch = savedFetch;
  delete globalThis.__reliefStats; delete globalThis.__game;
}
console.log({ faces: selected.length, hosts: hosts.size, panes, shutters, openAt, sections, triangles, probes,
  paths, shared, boards, blades, rays, doors, existing, peak, extra });
