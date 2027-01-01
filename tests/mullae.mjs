// Real shop quads, signs, street and colliders of the two branches of Dorim-ro 131-gil.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider, makeGeo, pointInPoly } from '../src/streamer.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { planChunkSigns, setSignBrands } from '../src/signs.js';
import { windowRatesForHour } from '../src/night-windows.js';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';
import { shopFronts, shopShut } from '../public/props-ext/shop-frames.js';
import { S, doorOf, writer } from '../public/props-ext/storefront-kit.js';
import { createStorefronts, AREAS, LIMIT, LOW, wallIndex } from '../public/props-ext/storefronts.js';
import { front, walls } from '../public/props-ext/mullae.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url));
const bin = name => new Uint8Array(read('public/chunks/' + name + '.bin')).buffer;
const json = name => JSON.parse(read(name + '.json'));
const key = '-15,11', { origin } = json('public/chunks/manifest');
const { segments } = json('data/gwanghwamun/overture-mullae');
const world = ([lat, lon]) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const roads = segments.filter(s => s.name === '도림로131길').flatMap(s => s.g.c.slice(1).map((end, i) => [world(s.g.c[i]), world(end)]));
const byLane = (x, z) => roads.some(([[a, b], [c, d]]) => {
  const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
  return Math.hypot(a + t * u - x, b + t * v - z) < 5;
});
const worker = new URL('../src/chunk-worker.js', import.meta.url);
let result;
globalThis.self = { location: { href: worker.href }, postMessage: m => { result = m; } };
await import(worker.href);
await self.onmessage({ data: { type: 'init', tables: WORKER_TABLES, overview: decodeTerrainOverview(bin('terrain_overview')) } });
await self.onmessage({ data: { type: 'build', lod: 'near', buffer: bin('c_-15_11'), demBuf: bin('height_-8_5'),
  extraDemBufs: ['-7_5', '-8_6', '-7_6'].map(s => bin('height_' + s)) } });
assert.equal(result.type, 'built', result.message);
const { shop, road, coll } = result, collider = new ChunkCollider();
collider.setChunk(key, coll); collider.setRoad(key, road, result.roadSegs);
const { brands, look } = json('public/data/sign-brands');
setSignBrands(brands, look);
const geo = makeGeo(shop);
const signs = planChunkSigns(json('public/chunks/s_-15_11'), { shop, blds: coll, pip: pointInPoly, heightAt, maxSigns: 1200,
  rooms: (colors, open) => { geo.userData.open = open; } });
const rects = signs.filter(it => it[6] !== 5).flatMap(([q, t, hw, , y0, y1]) => [q[0] + q[8] * t, q[1] + q[9] * t, y0, y1, hw, q[6], q[7]]);
const find = wallIndex([{ walls }]), found = new Set(), hosts = new Set(), targets = [];
const hours = [13, 21, 3], counts = [0, 0, 0], paths = [];
let bays = 0, shared = 0;
for (const f of shopFronts(shop.pos, shop.norm, shop.uv, 0, 0, Infinity)) {
  const [x, z, rx, rz, nx, nz, y, h, width, first, dir, n] = f;
  const mx = x + rx * width * n / 2, mz = z + rz * width * n / 2;
  const site = find(mx, mz, nx, nz);
  if (!site) continue;
  assert.ok(site.estimated && byLane(mx, mz) && !found.has(site));
  assert.equal(site.bays.length, n, site.at.join(','));
  assert.equal(find(mx, mz, -nx, -nz), null);
  found.add(site);
  const host = coll.find(b => b.k === 3 && pointInPoly(mx - nx * .15, mz - nz * .15, b.pts));
  assert.ok(host && !host.ridge); hosts.add(host);
  const boards = signs.filter(([q, , , , , , floor]) => q[18] === f[14] && floor === 1);
  targets.push(...boards);
  for (let i = 0; i < n; i++) {
    const bay = first + i * dir, [l, r] = doorOf(width, bay);
    bays++;
    for (const offset of [-.3, 0, .3]) for (const d of [.6, .9, 1.2, 1.5, 1.8]) {
      const t = i * width + (l + r) / 2 + offset, u = x + rx * t + nx * d, v = z + rz * t + nz * d;
      paths.push([u, v, heightAt(u, v) + .4]);
      if (collider.kindAt(u, v) === 1) shared++;
    }
    const u = x + rx * width * (i + .5), v = z + rz * width * (i + .5);
    const seed = Math.abs(Math.round(u * 7 + v * 13)) % 251;
    hours.forEach((hour, j) => {
      const lit = !shopShut(f, i, hour === 13 ? 0 : 1, windowRatesForHour(hour)[3], geo.userData.open);
      counts[j] += Number(lit);
      const W = writer();
      W.put({ x: 0, y: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: 1 }, seed);
      front(W, { s: seed, ...site.bays[i] }, width, bay, 2, () => false, lit, h);
      assert.equal(W.F.some((m, k) => !(k % 3) && m === S.lamp), lit, 'fixtures use the actual shutter state');
      assert.ok(W.triangles < 750 && [W.P, W.C, W.N, W.U, W.F].every(a => a.every(Number.isFinite)));
      for (let k = 0; k < W.I.length; k += 3) {
        const p = W.I[k] * 3, q = W.I[k + 1] * 3, t = W.I[k + 2] * 3, P = W.P;
        const lo = Math.min(P[p + 1], P[q + 1], P[t + 1]), hi = Math.max(P[p + 1], P[q + 1], P[t + 1]);
        const d = Math.max(P[p + 2], P[q + 2], P[t + 2]);
        if (hi > .09 && lo < 2.1) {
          assert.ok(Math.max(P[p], P[q], P[t]) <= l || Math.min(P[p], P[q], P[t]) >= r, 'full 95 cm door');
          assert.ok(d <= .16, 'no freestanding objects on shared roads');
        }
        for (const it of boards) if (hi + y > it[4] && lo + y < it[5]) assert.ok(d <= .06, 'thin sign tray stays clear');
        const ux = P[q] - P[p], uy = P[q + 1] - P[p + 1], uz = P[q + 2] - P[p + 2];
        const vx = P[t] - P[p], vy = P[t + 1] - P[p + 1], vz = P[t + 2] - P[p + 2];
        assert.ok((uy * vz - uz * vy) * W.N[p] + (uz * vx - ux * vz) * W.N[p + 1] + (ux * vy - uy * vx) * W.N[p + 2] > 0, 'outward face');
      }
    });
  }
}
assert.equal(found.size, walls.length);
assert.deepEqual([hosts.size, walls.length, bays, targets.length, paths.length], [15, 17, 50, 19, 750]);
assert.deepEqual(counts, [46, 42, 5]);
assert.ok(shared > 0 && shared < paths.length);
function approaches() {
  for (const [x, z, y] of paths) assert.ok(!collider.hits({ x, z }, .35) && !collider.push({ x, z }, .35, y), 'pedestrian approach');
}
approaches();

const scene = new THREE.Scene(), position = new THREE.Vector3(), night = { value: 0 };
const tile = { tx: -15, tz: 11, group: { userData: { shopGeo: geo } }, signMesh: { id: 1, userData: { rects } } };
const streamer = { collider, relief: { night, tiles: new Map([[0, tile]]) }, windowRates: windowRatesForHour(13) };
const env = { quality: 'high' };
globalThis.__game = { camera: { position }, streamer, env, surfaceAt: heightAt };
globalThis.cancelAnimationFrame = () => {};
const layer = createStorefronts({ THREE }, scene), stats = globalThis.__storefronts;
const here = () => position.set(-7370, 16.6, 5847);
const away = () => { position.set(0, 0, 0); layer.tick(); };
const district = AREAS.find(d => d.tiles[0] === -15), load = district.load;
const settle = () => { for (let i = 0; i < 24; i++) layer.tick(Infinity); };
const arrive = async () => { here(); layer.tick(); await load(); await Promise.resolve(); };
const ray = new THREE.Raycaster();
let samples = 0, maxGap = 0, peak = 0;
function compareRoofs(mesh) {
  mesh.updateMatrixWorld();
  for (const b of collider.extra) {
    const [x0, z0, x1, z1, rise, run] = b.ridge;
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    assert.ok(b.walkableRoof && rise > 0 && run > 2);
    for (const t of [.12, .35, .65, .85]) for (const s of [-.87, -.6, -.25, 0, .25, .6, .87]) {
      const x = x0 + dx * t + s * run * dz / len, z = z0 + dz * t - s * run * dx / len;
      if (!pointInPoly(x, z, b.pts)) continue;
      const y = collider.roofAt(x, z, Infinity);
      assert.equal(collider.lastRoof, b);
      const host = [...hosts].find(p => pointInPoly(x, z, p.pts));
      assert.ok(host && Math.abs(host.top - b.low) < .001, 'landing begins on its own streamed roof');
      ray.set(new THREE.Vector3(x, 40, z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(mesh)[0];
      assert.ok(hit, 'hole in the steel sheet');
      const gap = Math.abs(hit.point.y - y);
      maxGap = Math.max(maxGap, gap); samples++;
      assert.ok(gap < .025, 'only the raised seam may stand above the calculated pitch');
      if (!s && t === .35) assert.ok(!collider.push({ x, z }, .32, y + .12), 'free ridge landing');
    }
  }
  assert.ok(samples >= 600);
}
try {
  let resolve, loads = 0;
  district.load = () => { loads++; return new Promise(r => { resolve = r; }); };
  settle(); assert.equal(loads, 0);
  here(); settle(); assert.equal(loads, 1);
  away(); resolve(await load()); await Promise.resolve();
  assert.ok(!stats.ready && !scene.children.length && !collider.extra.length, 'late return after departure');
  district.load = load;
  await arrive(); layer.tick(0); away(); // retire while the roof generator is suspended
  assert.equal(collider.extra.length, 0);
  await arrive(); settle();
  assert.equal(stats.total, bays);
  assert.equal(collider.extra.length, 23);
  const mesh = scene.getObjectByName('folded-sheds');
  assert.ok(mesh.geometry.index.count / 3 < 6800 && mesh.material.isMaterial);
  compareRoofs(mesh); approaches();
  for (const [x, z] of [[-7370, 5847], [-7408, 5828], [-7355, 5861], [-7338, 5875]]) {
    position.set(x, 16.65, z);
    for (const h of hours) {
      night.value = h === 13 ? 0 : 1;
      streamer.windowRates = windowRatesForHour(h);
      settle();
      assert.equal(scene.children.length, 2);
      assert.ok(stats.bays > 0 && stats.triangles <= LIMIT);
      peak = Math.max(peak, stats.triangles);
      assert.equal(mesh, scene.getObjectByName('folded-sheds'), 'no roof rebuild with camera or clock');
    }
  }
  env.quality = 'low'; const old = layer.mesh;
  settle(); assert.notEqual(layer.mesh, old, 'detail changes with quality even at rest');
  assert.ok(stats.bays && stats.triangles < LOW);
  assert.equal(collider.extra.length, 23);
  let freed = false;
  mesh.geometry.addEventListener('dispose', () => { freed = true; });
  collider.setChunk(key, null); streamer.relief.tiles.clear(); settle();
  assert.ok(freed && !scene.children.length && !collider.extra.length, 'tile retired while player stayed');
  collider.setChunk(key, coll); streamer.relief.tiles.set(0, tile); settle();
  assert.equal(collider.extra.length, 23);
  away(); assert.ok(!scene.children.length && !collider.extra.length);
  await arrive(); settle(); assert.equal(collider.extra.length, 23);
} finally {
  district.load = load;
  layer.dispose(); geo.dispose();
  delete globalThis.__game; delete globalThis.cancelAnimationFrame;
}
assert.ok(!collider.extra.length && !scene.children.length);
approaches();
console.log('Mullae', { hosts: hosts.size, walls: walls.length, bays, signs: targets.length,
  approaches: paths.length, shared, open: counts, samples, maxGap, peak });
