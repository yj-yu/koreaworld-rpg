// The real western shops of c_13_5, near the former rice mill at 성수이로 78.
// https://korean.visitseoul.net/restaurants/daelimchanggo/KOPf8jiyc
// https://korean.visitseoul.net/shopping/2024-musinsa-daelim/KOPnh3bjr
// https://about.musinsa.com/ja/newsroom/kankoku-fashion-seongsu-shopping-by-musinsa-vol2
// Viewed 2026-12-28. The third section of the store operator's page shows the
// adjoining gables. The rear lights are inferred from the interior, the rise,
// roof finish, trusses, hardware and window contents are estimates. Geometry
// uses the game footprints and sign data. No images or lettering imported.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider, makeGeo, pointInPoly } from '../src/streamer.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { planChunkSigns, setSignBrands, signMount } from '../src/signs.js';
import { windowRatesForHour } from '../src/night-windows.js';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';
import { shopFronts, shopShut, stairOf } from '../public/props-ext/shop-frames.js';
import { S, doorOf, writer } from '../public/props-ext/storefront-kit.js';
import { AREAS, createStorefronts, wallIndex } from '../public/props-ext/storefronts.js';
import { walls, front } from '../public/props-ext/seongsu.js';
import { model } from '../public/props-ext/mill-roofs.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url));
const bin = name => new Uint8Array(read('public/chunks/' + name + '.bin')).buffer;
const json = name => JSON.parse(read(name + '.json'));
let result;
const worker = new URL('../src/chunk-worker.js', import.meta.url);
globalThis.self = { location: { href: worker.href }, postMessage: m => { result = m; } };
await import(worker.href);
await self.onmessage({ data: { type: 'init', tables: WORKER_TABLES, overview: decodeTerrainOverview(bin('terrain_overview')) } });
await self.onmessage({ data: { type: 'build', lod: 'near', buffer: bin('c_13_5'), demBuf: bin('height_6_2'),
  extraDemBufs: ['7_2', '6_3', '7_3'].map(p => bin('height_' + p)) } });
assert.equal(result.type, 'built', result.message);
const { brands, look } = json('public/data/sign-brands');
setSignBrands(brands, look);
const { coll, shop, road, roadSegs } = result, geo = makeGeo(shop);
const key = '13,5', collider = new ChunkCollider();
collider.setChunk(key, coll); collider.setRoad(key, road, roadSegs);
const plans = planChunkSigns(json('public/chunks/s_13_5'), { shop, blds: coll, pip: pointInPoly, heightAt, maxSigns: 1200,
  rooms: (colors, open) => { geo.userData.open = open; } });
const rects = [], blades = [];
for (const [q, t, hw, , y0, y1, floor] of plans) {
  const p = [q[0] + t * q[8], q[1] + t * q[9], y0, y1];
  if (floor === 5) blades.push(...p); else rects.push(...p, hw, q[6], q[7]);
}
const tile = { tx: 13, tz: 5, group: { userData: { shopGeo: geo } }, signMesh: { id: 1, userData: { rects, blades } } };
const tiles = new Map([[key, tile]]), surface = (x, z) => Math.max(heightAt(x, z), collider.roadAt(x, z));
const find = wallIndex([{ walls }]), doors = [], hosts = new Set(), boards = [], hours = [13, 21, 3], counts = [0, 0, 0];

function inspect({ P, N, F, C, I, U }) {
  for (const a of [P, N, F, C, U]) assert.ok(a.every(Number.isFinite));
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    assert.ok((uy * vz - uz * vy) * N[a] + (uz * vx - ux * vz) * N[a + 1] + (ux * vy - uy * vx) * N[a + 2] > 1e-9);
  }
}
let paths = 0, pavement = 0, contacts = 0;
for (const f of shopFronts(shop.pos, shop.norm, shop.uv, 0, 0, Infinity)) {
  const [x, z, rx, rz, nx, nz, y, h, width, first, dir, n, seed] = f;
  const mx = x + rx * n * width / 2, mz = z + rz * n * width / 2, w = find(mx, mz, nx, nz);
  if (!w) continue;
  assert.ok(w.estimated && w.bays.length === n && w.face >= 286 && w.face <= 289);
  const host = coll.find(b => pointInPoly(mx - .15 * nx, mz - .15 * nz, b.pts));
  assert.ok(host && !host.ridge && !host.fittedRoof && host.tops);
  hosts.add(host);
  boards.push(...plans.filter(([q]) => q[18] === f[14]));
  for (let i = 0; i < n; i++) {
    const k = first + i * dir, [l, r] = doorOf(width, k), m = i * width;
    assert.ok(!stairOf(width, seed, k, h));
    doors.push([f, m + (l + r) / 2]);
    for (const d of [.6, .9, 1.2, 1.5, 1.8]) for (const off of [-.3, 0, .3]) {
      const t = m + (l + r) / 2 + off, u = x + rx * t + nx * d, v = z + rz * t + nz * d;
      assert.ok(!collider.hits({ x: u, z: v }, .35) && !collider.push({ x: u, z: v }, .35, surface(u, v) + .4));
      const kind = collider.kindAt(u, v);
      assert.notEqual(kind, 1); paths++; pavement += kind === 2;
    }
    const grade = (t, d) => surface(x + rx * (t + m) + nx * d, z + rz * (t + m) + nz * d) - y;
    hours.forEach((hour, j) => {
      const lit = !shopShut(f, i, hour === 13 ? 0 : 1, windowRatesForHour(hour)[3], geo.userData.open);
      counts[j] += Number(lit);
      for (const level of [0, 1, 2]) {
        const W = writer();
        W.put({ x: 0, z: 0, y: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: 1 });
        front(W, w.bays[i], width, k, level, () => false, lit, h, grade);
        inspect(W);
        if (!lit) assert.ok(!W.F.some((s, i) => i % 3 === 0 && (s === S.lamp || s === S.glass)));
        const { P, I } = W;
        for (let a = 0; a < I.length; a += 3) {
          const p = I[a] * 3, q = I[a + 1] * 3, r0 = I[a + 2] * 3;
          if (Math.min(P[p + 1], P[q + 1], P[r0 + 1]) >= 2.24) continue;
          assert.ok(Math.max(P[p], P[q], P[r0]) <= l || Math.min(P[p], P[q], P[r0]) >= r);
          assert.ok(Math.max(P[p + 2], P[q + 2], P[r0 + 2]) <= .24);
        }
        if (!level && !j) for (let p = 0; p < P.length; p += 3) if (P[p + 1] < -.004 && P[p + 2] === .032) {
          const gap = grade(P[p], P[p + 2]) - P[p + 1];
          assert.ok(gap > 0 && gap < .09); contacts++;
        }
      }
    });
  }
}
assert.deepEqual([hosts.size, doors.length, paths], [3, 6, 90]);
assert.deepEqual(counts, [6, 6, 2]);
assert.ok(contacts >= 24);
function draw(list) {
  const gen = model(list, walls);
  let step; do step = gen.next(); while (!step.done);
  return step.value;
}
const { W, roofs } = draw(coll);
inspect(W);
assert.ok(W.triangles <= 1750 && roofs.length === hosts.size && roofs.every(r => [...hosts].some(b => r.pts === b.pts)));
for (const change of [{ ridge: [1] }, { fittedRoof: true }, { k: 2 }, { tops: null }, { top: 30 }])
  assert.equal(draw([...hosts].map(b => ({ ...b, ...change }))).roofs.length, 0);

const scene = new THREE.Scene(), position = new THREE.Vector3(), night = { value: 0 }, env = { quality: 'high' };
const streamer = { collider, relief: { night, tiles }, windowRates: windowRatesForHour(13) };
globalThis.__game = { camera: { position }, streamer, env, surfaceAt: surface };
globalThis.cancelAnimationFrame = () => {};
const layer = createStorefronts({ THREE }, scene), stats = globalThis.__storefronts;
const settle = () => { for (let i = 0; i < 24; i++) layer.tick(Infinity); };
const at = () => position.set(6879.575, 19.074, 2750.605);
const roof = () => scene.getObjectByName('seongsu-mill');
const ray = new THREE.Raycaster(), eye = new THREE.Vector3(), target = new THREE.Vector3();
const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
function packed(m) {
  const o = new THREE.Mesh(m.geometry, material);
  o.position.copy(m.position); o.updateMatrixWorld();
  return o;
}
function clear(objects) {
  const D = eye.distanceTo(target);
  ray.set(eye, target.clone().sub(eye).normalize()); ray.far = D - .002;
  assert.equal(ray.intersectObjects(objects, false).length, 0, 'sightline ' + eye.toArray() + ' to ' + target.toArray());
}
let landings = 0, edges = 0, gap = 0, signRays = 0, doorRays = 0, peak = 0;
try {
  const area = AREAS.find(a => a.box[0] === 6891);
  await area.load();
  at(); layer.tick(); await new Promise(done => setImmediate(done)); settle();
  assert.equal(stats.total, 6);
  assert.equal(collider.extra.length, 3);
  const top = packed(roof());
  for (const { pts, low, top: y, x0, x1, z0, z1 } of collider.extra) {
    for (let x = x0 + .224; x < x1; x += 1.059) for (let z = z0 + .183; z < z1; z += .923) {
      if (!pointInPoly(x, z, pts)) continue;
      ray.set(eye.set(x, y + 1, z), target.set(0, -1, 0)); ray.far = 6;
      const hit = ray.intersectObject(top, false)[0];
      assert.ok(hit);
      const h = collider.roofAt(x, z, Infinity);
      assert.ok(h > low && !collider.push({ x, z }, .25, h + .08), 'walkable roof ' + [x, z, h]);
      gap = Math.max(gap, Math.abs(hit.point.y - h)); landings++;
    }
    for (let i = 0; i < pts.length; i += 2) {
      const j = (i + 2) % pts.length, dx = pts[j] - pts[i], dz = pts[j + 1] - pts[i + 1], d = Math.hypot(dx, dz);
      const nx = dz / d, nz = -dx / d;
      for (let a = .1; a < d; a += .4) {
        const x = pts[i] + dx * a / d, z = pts[i + 1] + dz * a / d;
        for (const offset of [.004, .095]) {
          ray.set(eye.set(x + nx * .08, low + offset, z + nz * .08), target.set(-nx, 0, -nz)); ray.far = .09;
          assert.ok(ray.intersectObject(top, false).some(h => Math.abs(h.distance - .08) < .001));
          edges++;
        }
      }
    }
  }
  assert.ok(landings > 1300 && edges > 1500 && gap < .025, JSON.stringify({ landings, edges, gap }));
  for (const [x, z] of [[6879.575, 2750.605], [6882.869, 2741.331], [6898.986, 2746.349],
    [6946.61, 2760.35], [6945.04, 2765.11], [6948.18, 2755.6], [6945.8594, 2762.6342]]) {
    assert.equal(collider.kindAt(x, z), 2);
    assert.ok(!collider.hits({ x, z }, .65) && !collider.push({ x, z }, .65, surface(x, z) + .33));
  }
  for (const quality of ['high', 'low', 'high']) for (const h of hours) {
    env.quality = quality; night.value = h === 13 ? 0 : 1; streamer.windowRates = windowRatesForHour(h);
    settle();
    assert.equal(stats.bays, 6);
    assert.ok(stats.triangles < 2000 && scene.children.length === 2 && roof().geometry === top.geometry);
    assert.equal(layer.mesh.geometry.index.count, stats.triangles * 3);
    peak = Math.max(peak, stats.triangles);
    if (h !== 13) continue;
    const objects = [top, packed(layer.mesh)];
    for (const [[x, z, rx, rz, nx, nz, y], t] of doors) for (const u of [-.35, 0, .35]) for (const v of [.43, 1.15, 2.18]) {
      eye.set(x + rx * t + nx * 2, y + 1.86, z + rz * t + nz * 2);
      target.set(x + rx * (t + u), y + v, z + rz * (t + u));
      clear(objects); doorRays++;
    }
    for (const it of boards) {
      const [[x, z, , , , , nx, nz, rx, rz], t, hw, , lo, hi] = it;
      for (const side of [-3, 0, 3]) for (const u of [-.98, 0, .98]) for (const v of [lo + .02, hi - .02]) {
        eye.set(x + rx * (t + side) + nx * 5, lo - 1.25, z + rz * (t + side) + nz * 5);
        target.set(x + rx * (t + u * hw) + nx * signMount(it), v, z + rz * (t + u * hw) + nz * signMount(it));
        clear(objects); signRays++;
      }
    }
  }
  position.set(6945.86, 19.87, 2762.63); settle();
  assert.ok(roof() && !layer.mesh && stats.bays === 0 && collider.extra.length === 3);
  at(); settle();
  const before = roof();
  collider.setChunk(key, coll.slice());
  layer.tick(0);
  collider.setChunk(key, coll);
  settle();
  assert.ok(before !== roof() && !before.parent && collider.extra.length === 3);
  position.set(0, 0, 0); layer.tick();
  assert.ok(!stats.ready && !scene.children.length && !collider.extra.length);
} finally {
  layer.dispose(); material.dispose(); geo.dispose(); delete globalThis.__game;
}
console.log('[PASS] Seongsui-ro 78', { paths, pavement, contacts, counts, landings, edges, maxGapMM: Math.round(gap * 1000), signRays, doorRays, roof: W.triangles, peak });
