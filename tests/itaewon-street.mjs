// Real shop, sign, terrain and upper window meshes at Itaewon-ro 27ga-gil.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { ChunkCollider, makeGeo, pointInPoly } from '../src/streamer.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { planChunkSigns, setSignBrands } from '../src/signs.js';
import { windowRatesForHour } from '../src/night-windows.js';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';
import { FACE, faceWindows, wallFaces } from '../public/props-ext/facade-relief.js';
import { shopFronts, shopShut, stairOf } from '../public/props-ext/shop-frames.js';
import { S, doorOf, writer } from '../public/props-ext/storefront-kit.js';
import { createStorefronts, AREAS, UPPER_AREAS, LIMIT, LOW, wallIndex } from '../public/props-ext/storefronts.js';
import { front, walls } from '../public/props-ext/itaewon.js';
import { upper } from '../public/props-ext/itaewon-upper.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url));
const bin = name => new Uint8Array(read('public/chunks/' + name + '.bin')).buffer;
const json = name => JSON.parse(read(name + '.json'));
const { origin } = json('public/chunks/manifest'), { segments } = json('data/gwanghwamun/overture-itaewon');
const world = ([lat, lon]) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const roads = segments.filter(s => s.name === '이태원로27가길').flatMap(s => s.g.c.slice(1).map((end, i) => [world(s.g.c[i]), world(end)]));
function nearStreet(x, z) {
  return roads.some(([[a, b], [c, d]]) => {
    const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
    return Math.hypot(a + u * t - x, b + v * t - z) < 12;
  });
}
let result;
const worker = new URL('../src/chunk-worker.js', import.meta.url);
globalThis.self = { location: { href: worker.href }, postMessage: m => { result = m; } };
await import(worker.href);
await self.onmessage({ data: { type: 'init', tables: WORKER_TABLES, overview: decodeTerrainOverview(bin('terrain_overview')) } });
const { brands, look } = json('public/data/sign-brands');
setSignBrands(brands, look);
const collider = new ChunkCollider(), tiles = new Map(), targets = [], hosts = new Set();
const find = wallIndex([{ walls }]), above = wallIndex([upper]);
for (const tz of [6, 7]) {
  const key = '2,' + tz, d = tz === 6 ? 2 : 4;
  await self.onmessage({ data: { type: 'build', lod: 'near', buffer: bin('c_2_' + tz), demBuf: bin('height_1_3'),
    extraDemBufs: ['0_3', '1_' + d, '0_' + d].map(s => bin('height_' + s)) } });
  assert.equal(result.type, 'built', result.message);
  const { coll, shop, road, wall, det, roadSegs } = result, geo = makeGeo(shop);
  collider.setChunk(key, coll); collider.setRoad(key, road, roadSegs);
  const plans = planChunkSigns(json('public/chunks/s_2_' + tz), { shop, blds: coll, pip: pointInPoly, heightAt, maxSigns: 1200,
    rooms: (colors, open) => { geo.userData.open = open; } });
  const rects = [], blades = [];
  for (const [q, t, hw, , y0, y1, floor] of plans) {
    const p = [q[0] + q[8] * t, q[1] + q[9] * t, y0, y1];
    if (floor === 5) blades.push(...p); else rects.push(...p, hw, q[6], q[7]);
  }
  const signs = { rects, blades };
  tiles.set(key, { tx: 2, tz, group: { userData: { shopGeo: geo } }, signMesh: { id: tz, userData: signs } });
  const gen = wallFaces(wall, det);
  let step; do step = gen.next(); while (!step.done);
  const F = step.value;
  for (const f of shopFronts(shop.pos, shop.norm, shop.uv, 0, 0, Infinity)) {
    const [x, z, rx, rz, nx, nz, , , width, , , n] = f;
    const mx = x + rx * width * n / 2, mz = z + rz * width * n / 2;
    const w = find(mx, mz, nx, nz), site = above(mx, mz, nx, nz);
    if (!w && !site) continue;
    assert.ok((w || site).estimated && nearStreet(mx, mz));
    const host = coll.find(b => pointInPoly(mx - .15 * nx, mz - .15 * nz, b.pts));
    assert.ok(host); hosts.add(host);
    const wins = [];
    if (site) for (let k = 0; k < F.length; k += FACE) {
      if (Math.hypot(F[k] - x, F[k + 1] - z) > .05 || F[k + 12] * nx + F[k + 13] * nz < .98) continue;
      const emit = (u, v, dx, dz, bottom, top, recess) => {
        if (recess <= 0) return;
        const a = (u - x) * rx + (v - z) * rz;
        wins.push([a, a + dx * rx + dz * rz, bottom - f[6], top - f[6]]);
      };
      for (let px = Math.floor(Math.min(x, F[k + 2]) / 32); px <= Math.floor(Math.max(x, F[k + 2]) / 32); px++)
        for (let pz = Math.floor(Math.min(z, F[k + 3]) / 32); pz <= Math.floor(Math.max(z, F[k + 3]) / 32); pz++)
          faceWindows(F, k, px * 32, pz * 32, emit);
    }
    const boards = plans.filter(([q]) => q[18] === f[14]);
    targets.push({ w, site, f, signs, boards, wins, top: host.top, open: geo.userData.open });
  }
}
const surface = (x, z) => Math.max(heightAt(x, z), collider.roadAt(x, z));
const hours = [13, 21, 3], counts = [0, 0, 0];
let bays = 0, paths = 0, shared = 0, sections = 0, climb = 0, contacts = 0;
const localWriter = () => {
  const W = writer(); W.put({ x: 0, z: 0, y: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: 1 }); return W;
};
function inspect(W, check) {
  assert.ok([W.P, W.C, W.N, W.U, W.F].every(a => a.every(Number.isFinite)));
  const { P, I, N } = W;
  for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    assert.ok((uy * vz - uz * vy) * N[a] + (uz * vx - ux * vz) * N[a + 1] + (ux * vy - uy * vx) * N[a + 2] > 0, 'outward face');
    const min = j => Math.min(P[a + j], P[b + j], P[c + j]), max = j => Math.max(P[a + j], P[b + j], P[c + j]);
    check(min(0), max(0), min(1), max(1), max(2));
  }
}
for (const { w, site, signs, wins, f, top, open } of targets) {
  const [x, z, rx, rz, nx, nz, y, h, width, first, dir, n, seed] = f;
  for (const t of [0, width * n]) assert.ok(Math.hypot(x + rx * t - 1296.5, z + rz * t - 3501.1) > 14);
  if (site) {
    const parts = upper.prepare(site, f, signs);
    assert.ok(parts.length && !upper.prepare(site, f.map((v, i) => i === 6 ? v + .2 : v), signs).length);
    sections += parts.length;
    for (const part of parts) {
      assert.ok(wins.some(([a, b, l, r]) => Math.abs(a - part.a - part.jamb) < .02 && Math.abs(b - part.b + part.jamb) < .02 &&
        Math.abs(l - part.lo) < .01 && Math.abs(r - part.hi) < .01), 'opening follows the worker and shader');
      for (const level of [0, 1, 2]) {
        const W = localWriter();
        upper.draw(W, part, n * width, level);
        inspect(W, (a, b, lo, hi, d) => {
          assert.ok(lo > h && hi + y < top && d < .45);
          for (const [l, r, bottom, head] of wins)
            assert.ok(a >= r || b <= l || lo >= head || hi <= bottom, 'unobstructed upper glazing');
        });
      }
    }
  }
  if (!w) continue;
  assert.equal(w.bays.length, n);
  const grade = (t, d) => surface(x + rx * t + nx * d, z + rz * t + nz * d) - y;
  climb = Math.max(climb, Math.abs(grade(0, .114) - grade(n * width, .114)));
  w.bays.forEach((o, i) => {
    if (!o) return;
    bays++;
    const k = first + i * dir, [l, r] = doorOf(width, k), s = i * width;
    assert.ok(!stairOf(width, seed, k, h));
    for (const d of [.6, .9, 1.2, 1.5, 1.8]) for (const off of [-.3, 0, .3]) {
      const t = s + (l + r) / 2 + off, u = x + t * rx + d * nx, v = z + t * rz + d * nz;
      assert.ok(!collider.hits({ x: u, z: v }, .35) && !collider.push({ x: u, z: v }, .35, surface(u, v) + .4));
      paths++; if (collider.kindAt(u, v) === 1) shared++;
    }
    hours.forEach((hour, j) => {
      const lit = !shopShut(f, i, hour === 13 ? 0 : 1, windowRatesForHour(hour)[3], open);
      counts[j] += Number(lit);
      const W = localWriter();
      front(W, o, width, k, 2, () => false, lit, h, (t, d) => grade(s + t, d));
      assert.equal(W.F.some((m, i) => !(i % 3) && m === S.lamp), lit);
      inspect(W, (a, b, lo, hi, d) => {
        if (lo < 2.15) assert.ok(d <= .16 && (a >= r || b <= l));
        if (hi > 3.22) assert.ok(d < .05);
      });
      if (j === 0) for (let p = 0; p < W.P.length; p += 3) if (W.P[p + 2] === .114) {
        const gap = grade(s + W.P[p], .114) - W.P[p + 1];
        if (gap < 0) continue;
        assert.ok(gap > .015 && gap < .025); contacts++;
      }
    });
  });
}
assert.equal(targets.filter(t => t.w).length, walls.length);
assert.equal(targets.filter(t => t.site).length, upper.walls.length);
assert.deepEqual([targets.length, bays, sections, paths], [21, 19, 79, 285]);
assert.deepEqual(counts, [17, 15, 1]);
assert.ok(climb > 1.4 && contacts > 250);

const scene = new THREE.Scene(), position = new THREE.Vector3(), night = { value: 0 }, env = { quality: 'high' };
const streamer = { collider, relief: { night, tiles }, windowRates: windowRatesForHour(13) };
globalThis.__game = { camera: { position }, streamer, env, surfaceAt: surface };
globalThis.cancelAnimationFrame = () => {};
const layer = createStorefronts({ THREE }, scene), stats = globalThis.__storefronts;
const district = AREAS.find(a => a.box[0] === 1216), region = UPPER_AREAS.find(a => a.box[0] === 1216);
const settle = () => { for (let i = 0; i < 24; i++) layer.tick(Infinity); };
const here = () => position.set(1230, 62.2, 3507);
const away = () => { position.set(0, 0, 0); layer.tick(); };
const arrive = async () => {
  here(); layer.tick(); await new Promise(done => setImmediate(done)); settle();
};
const load = region.load, base = district.load, fetchBefore = globalThis.fetch;
let peak = 0, sight = 0, doors = 0, boards = 0, upperBoards = 0;
try {
  // An overlay that arrives after departure cannot replace anything.
  let resolve;
  region.load = () => new Promise(r => { resolve = r; });
  here(); layer.tick(); away(); resolve(await load()); await Promise.resolve();
  assert.ok(!stats.ready && !layer.mesh && !stats.upper);
  region.load = load;
  await arrive();
  assert.equal(stats.total, bays);
  for (const [x, z] of [[1224, 3519], [1258, 3504], [1328, 3499], [1380, 3495], [1448, 3495]]) {
    position.set(x, surface(x, z) + 1.63, z);
    for (const quality of ['high', 'low', 'high']) {
      env.quality = quality;
      for (const h of hours) {
        night.value = h === 13 ? 0 : 1; streamer.windowRates = windowRatesForHour(h);
        settle();
        assert.ok(stats.upper > 0 && scene.children.length === 1);
        assert.ok(stats.triangles <= (quality === 'low' ? LOW : LIMIT));
        peak = Math.max(peak, stats.triangles);
        assert.equal(layer.mesh.geometry.index.count, stats.triangles * 3);
        assert.ok(!stats.owns(1411.3, 3490.3), 'the terrace keeps its ground floor');
      }
    }
  }

  // Use the packed mesh from both sides for oblique views of the signs.
  night.value = 0; streamer.windowRates = windowRatesForHour(13);
  const ray = new THREE.Raycaster(), eye = new THREE.Vector3(), target = new THREE.Vector3();
  const both = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

  for (const t of targets) {
    const { f, w } = t;
    const [x, z, rx, rz, nx, nz, y, , width, first, dir, n] = f, L = width * n;
    position.set(x + rx * L / 2 + 1.7 * nx, y + 1.6, z + rz * L / 2 + 1.7 * nz);
    settle();
    const mesh = new THREE.Mesh(layer.mesh.geometry, both);
    mesh.position.copy(layer.mesh.position); mesh.updateMatrixWorld();
    peak = Math.max(peak, stats.triangles);
    function check(to, away, side, what) {
      const u = to[0] + away * nx + side * rx, v = to[2] + away * nz + side * rz;
      eye.set(u, surface(u, v) + 1.63, v); target.set(...to);
      ray.far = target.distanceTo(eye) - .003;
      ray.set(eye, target.sub(eye).normalize());
      const hit = ray.intersectObject(mesh)[0];
      assert.ok(!hit, 'clear view of ' + what + ' at ' + (w || t.site).at);
    }
    for (const [q, s, hw, , lo, hi, floor] of t.boards) {
      if (floor === 5) continue;
      boards++; if (floor > 1) upperBoards++;
      for (const u of [-.9, 0, .9]) for (const h of [lo + .04, (lo + hi) / 2, hi - .04]) for (const side of [-.48, .48]) {
        check([q[0] + q[8] * (s + u * hw) + .075 * nx, h, q[1] + q[9] * (s + u * hw) + .075 * nz], floor === 1 ? 1.65 : 3.75, side, 'sign'); sight++;
      }
    }
    for (let i = 0; i < n; i++) {
      if (!w?.bays[i]) continue;
      const [l, r] = doorOf(width, first + i * dir), s = i * width;
      for (const h of [.16, 1.2, 1.89]) for (const u of [l + .06, (l + r) / 2, r - .06]) {
        check([x + rx * (s + u) + nx * .006, y + h, z + rz * (s + u) + nz * .006], 1.6, 0, 'door'); doors++;
      }
    }
  }
  assert.deepEqual([boards, upperBoards, sight, doors], [27, 4, 486, 171]);
  both.dispose();

  // Simulate an empty or populated JSON district under the same upper
  // layer. Its catalogue and owners survive both sign and tile changes.
  away();
  const first = targets.find(t => t.w && t.site), f = first.f, w = first.w;
  const a = f[0] + f[2] * f[8] * .5, b = f[1] + f[3] * f[8] * .5;
  const low = Array.from({ length: f[11] }, () => ({ k: 'brick', out: [] }));
  let catalog = [];
  delete district.load; district.files = ['fixture'];
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ walls: catalog }) });
  await arrive();
  assert.ok(layer.mesh && stats.upper && !stats.total && !stats.bays);
  streamer.relief.tiles = new Map(); settle();
  assert.ok(!stats.upper && !layer.mesh);
  streamer.relief.tiles = tiles;
  away(); catalog = [{ ...w, bays: low }];
  position.set(a + f[4] * 2, 61, b + f[5] * 2); layer.tick();
  await new Promise(done => setImmediate(done)); settle();
  assert.ok(stats.owns(a, b) && stats.upper > 0 && stats.bays === low.length);
  assert.equal(stats.wallAt(...w.at, f[4], f[5]), low);
  const tile = [...tiles.values()].find(t => t.signMesh.userData === first.signs), original = tile.signMesh, before = stats.upper;
  tile.signMesh = { id: 90, userData: { ...original.userData,
    rects: [...original.userData.rects, ...w.at, f[6] + 4.2, f[6] + 16, f[8] * f[11], f[4], f[5]] } };
  tile.back = { group: tile.group, signMesh: original }; tile.waiting = true;
  settle(); assert.equal(stats.upper, before, 'pending sign data cannot hide the visible wall');
  delete tile.waiting; delete tile.back;
  settle();
  assert.ok(stats.upper < before && stats.owns(a, b));
  tile.signMesh = original; settle();
  assert.equal(stats.upper, before);
} finally {
  region.load = load; district.load = base; delete district.files; globalThis.fetch = fetchBefore;
  layer.dispose();
}
assert.ok(!scene.children.length && !collider.extra.length);

// Check the decoded hero GLB and the place's live food-zone mesh against the new trim.
globalThis.document = { createElement: () => ({ getContext: () => null }) };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const hill = await import('../public/places/itaewon-hill.js');
const st = { pos: { x: 1376, y: 62, z: 3495 } };
let hour = 13;
const K = { THREE, g: { st, streamer: { isChunkLoaded: (x, z) => tiles.has(x + ',' + z) } }, coll: () => collider,
  ground: surface, add: o => o, solid: solids => solids, away: o => Math.hypot(o.x - st.pos.x, o.z - st.pos.z),
  hour: () => hour, dark: () => 0, tr: s => s, fill: s => s };
const town = await hill.create(K);
const food = town.test.Z.find(z => z.id === 'food');
for (let i = 0; i < 50 && !food.mesh; i++) town.tick(.5);
assert.ok(food.mesh);
const people = [];
for (hour of hours) { town.tick(.5); people.push(collider.outdoorVisitors?.length || 0); }
assert.deepEqual(people, [8, 8, 0]);
const { heroLandmarks, landmarkDemY } = json('public/data/world-static');
const hero = heroLandmarks.find(h => h.id === 'itaewon-street');
const { glb } = json('public/data/landmarks-meta').meta.find(h => h.id === hero.id);
const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(read('public/' + glb)).buffer, '');
const [tx, tz] = world([hero.lat, hero.lon]);
model.scene.position.set(tx, landmarkDemY[hero.id], tz);
const obstacles = new Map();
function cells(box, fn) {
  for (let x = Math.floor(box.min.x / 2); x <= Math.floor(box.max.x / 2); x++)
    for (let z = Math.floor(box.min.z / 2); z <= Math.floor(box.max.z / 2); z++)
      fn(x + ',' + z);
}
let fixtures = 0, lamps = 0, checked = 0, ped = 0;
for (const [what, obj] of [['food', food.mesh], ['hero', model.scene]]) {
  obj.updateMatrixWorld();
  obj.traverse(m => {
    if (!m.isMesh) return;
    const { index, attributes: { position } } = m.geometry;
    const pos = i => new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(m.matrixWorld);
    for (let k = 0; k < (index?.count || position.count); k += 3) {
      const tri = new THREE.Triangle(pos(k), pos(k + 1), pos(k + 2));
      const box = new THREE.Box3().setFromPoints([tri.a, tri.b, tri.c]).expandByScalar(.014);
      const part = { what, tri, box };
      cells(box, id => {
        if (!obstacles.has(id)) obstacles.set(id, []);
        obstacles.get(id).push(part);
      });
      if (what === 'food') fixtures++; else lamps++;
    }
  });
}
for (const { f, w, site, signs } of targets) {
  const [x, z, rx, rz, nx, nz, y, h, width, first, dir, n] = f;
  const W = writer();
  if (w) w.bays.forEach((o, i) => {
    if (!o) return;
    const u = x + width * i * rx, v = z + width * i * rz;
    const grade = (a, d) => surface(u + rx * a + nx * d, v + rz * a + nz * d) - y;
    W.put({ x: u, z: v, rx, rz, nx, nz, y, ky: 1 });
    front(W, o, width, first + i * dir, 2, () => false, true, h, grade);
    const [l, r] = doorOf(width, first + i * dir);
    for (const d of [.6, .9, 1.2, 1.5, 1.8]) for (const off of [-.3, 0, .3]) {
      const a = (l + r) / 2 + off, px = u + rx * a + nx * d, pz = v + rz * a + nz * d;
      for (const b of food.solids)
        assert.ok(px < b.x0 - .35 || px > b.x1 + .35 || pz < b.z0 - .35 || pz > b.z1 + .35, 'clear of a place prop');
      for (const p of food.people) assert.ok(Math.hypot(px - p.x, pz - p.z) > .55);
      ped++;
    }
  });
  W.put({ x, z, rx, rz, nx, nz, y, ky: 1 });
  if (site) for (const p of upper.prepare(site, f, signs)) upper.draw(W, p, n * width, 2);
  const at = i => new THREE.Vector3().fromArray(W.P, W.I[i] * 3);
  for (let k = 0; k < W.I.length; k += 3) {
    const tri = new THREE.Triangle(at(k), at(k + 1), at(k + 2));
    const box = new THREE.Box3().setFromPoints([tri.a, tri.b, tri.c]).expandByScalar(.014);
    checked++;
    cells(box, id => {
      for (const p of obstacles.get(id) || []) {
        if (!box.intersectsBox(p.box) || !box.intersectsTriangle(p.tri) || !p.box.intersectsTriangle(tri)) continue;
        assert.fail('overlap with ' + p.what + ' at ' + (w || site).at);
      }
    });
  }
}
assert.ok(fixtures && lamps && checked && ped === paths);
town.dispose();

console.log('Itaewon', { hosts: hosts.size, walls: targets.length, bays, sections, paths, shared, contacts, climb, counts,
  boards, upperBoards, sight, doors, peak, fixtures, lamps, checked, people });
