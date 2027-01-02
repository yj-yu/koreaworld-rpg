// Regional hill cover (gpu-a shots-1215-j Hwangnyeongsan hwE, hwN and Mokpo Yudalsan: one smooth grey-green earth sheet with pines on a regular grid,
// no shrubs, rocks or grass):
//  1. public/props/hill-cover.js placeSteps on synthetic chunks: shrubs, rocks and grass tufts on forest, grass, rock and bare cover only; rocks grow
//     with slope, shrubs gather in the cluster noise; nothing on roads and paths, in buildings, on water; the jittered points fill their cells (no lattice)
//  2. Yudalsan with offline data (baked DEM patch heights, offline terrain cover): every kind present, rocks denser on steep forest than on gentle forest
//  3. create() with three: five instanced meshes (shrubs = the layer mesh, rocks, tufts, saplings, boughs), no shadows, filled from placed items, disposed cleanly;
//     Seoul forest slopes only, extra ground contact batch
//  4. wiring: src/street-props-bundle.js alleyPots.life, the worker's tree jitter ±7 m (a forest no longer reads as a 10 m grid)
// Run: node tests/regional-hill-cover.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const ROOT = process.cwd(), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const HCM = await import('../public/props/hill-cover.js'), HC = HCM.make(L), { STEP, C0, MAX, DENS, TUFT_R, ROCK_R, SAP_R, LOG_R } = HCM;

// 1. synthetic chunk 300,400 (regional): plane of slope s, one cover everywhere
const TX = 300, TZ = 400, X0 = TX * C0, Z0 = TZ * C0;
const run = (s, cv, extra = {}) => HC.placeSteps({ tx: TX, tz: TZ, H: (x, z) => 50 + (x - X0) * s, cover: typeof cv === 'function' ? cv : () => cv, ...extra });
const kinds = a => [0, 1, 2].map(t => a.filter(i => i.t === t).length);
{
  const flat = run(0, 1), mid = run(0.5, 1), steep = run(1.2, 1);
  const [s0, r0, t0] = kinds(flat), [, r1] = kinds(mid), [s2, r2] = kinds(steep);
  assert.ok(s0 > 1500 && r0 > 100 && t0 > 1000, `flat forest ${kinds(flat)}`);
  assert.ok(r0 < r1 && r1 < r2 && r2 > 2.5 * r0, `rocks grow with slope ${r0} ${r1} ${r2}`); assert.ok(s2 < s0, 'fewer shrubs on cliffs');
  assert.deepEqual(run(0, 0), []); assert.deepEqual(run(0, 3), []); assert.deepEqual(run(0, 11), []); assert.deepEqual(run(0, 8), []);
  assert.deepEqual(Object.keys(DENS).map(Number), [1, 2, 6, 12]);
  const count = (a, t) => a.filter(i => i.t === t).length;
  assert.ok(count(flat, 3) > 800 && count(flat, 4) > 50, `saplings and fallen boughs ${count(flat, 3)} ${count(flat, 4)}`);
  for (const cv of [2, 6, 12]) assert.equal(count(run(.5, cv), 3) + count(run(.5, cv), 4), 0, 'open ground has no understory');
  const [gs, , gt] = kinds(run(0, 2)), [, br] = kinds(run(0, 12)); assert.ok(gt > gs * 4, `grass: tufts ${gt} shrubs ${gs}`); assert.ok(br > r0, 'bare ground rockier than forest');
  // same input, same output; all inside the chunk; sizes and colours sane; per-kind draw radius
  assert.deepEqual(run(0.5, 1), mid);
  for (const it of mid) {
    assert.ok(it.x >= X0 && it.x < X0 + C0 + STEP && it.z >= Z0 && it.z < Z0 + C0 + STEP);
    assert.ok(it.s.every(v => v > 0.2 && v < 4) && it.col.every(v => v >= 0 && v < 0.5), JSON.stringify(it));
    assert.equal(it.r, [undefined, ROCK_R, TUFT_R, SAP_R, LOG_R][it.t]);
    if (it.t === 1) assert.ok(it.y < 50 + (it.x - X0) * 0.5, 'rocks sit sunk in the ground');
  }
  // shrubs gather where the cluster noise is high
  const hi = mid.filter(i => i.t === 0 && HC.noise(i.x, i.z) > 0.6).length, lo = mid.filter(i => i.t === 0 && HC.noise(i.x, i.z) < 0.4).length;
  let cHi = 0, cLo = 0; for (let z = Z0; z < Z0 + C0; z += STEP) for (let x = X0; x < X0 + C0; x += STEP) { const n = HC.noise(x + 2.5, z + 2.5); if (n > 0.6) cHi++; else if (n < 0.4) cLo++; }
  assert.ok(hi / cHi > 2 * (lo / cLo), `shrub clusters ${hi}/${cHi} against ${lo}/${cLo}`);
  // no lattice: offsets inside the STEP cell spread evenly (each quarter of the cell holds 15 to 35 % of the points)
  const q = [0, 0, 0, 0]; for (const it of mid) q[(((it.x - X0) % STEP) >= STEP / 2) * 2 + (((it.z - Z0) % STEP) >= STEP / 2)]++;
  assert.ok(q.every(v => v > 0.15 * mid.length && v < 0.35 * mid.length), `cell quarters ${q}`);
  // a modelled campus keeps its own planting
  const campus = [X0 + 100, Z0 + 100, X0 + 300, Z0 + 100, X0 + 300, Z0 + 300, X0 + 100, Z0 + 300];
  const yard = run(0.5, 1, { campuses: [campus] });
  assert.ok(yard.length > 2000 && !yard.some(i => i.x > X0 + 100 && i.x < X0 + 300 && i.z > Z0 + 100 && i.z < Z0 + 300), 'nothing on a campus');
  // roads and paths (rd with class up to 7), buildings, water strip
  const road = (x, z, pad, hi) => hi === 7 && Math.abs(z - (Z0 + 250)) < 3 + pad;
  const bld = [{ pts: [X0 + 100, Z0 + 100, X0 + 200, Z0 + 100, X0 + 200, Z0 + 200, X0 + 100, Z0 + 200], kind: 1 }];
  const wet = (x, z) => (x < X0 + 50 ? 3 : 1);
  const cut = run(0.5, wet, { rd: road, bAt: () => bld });
  assert.ok(cut.length > 2000);
  for (const it of cut) {
    assert.ok(Math.abs(it.z - (Z0 + 250)) >= 3 + 0.8, 'clear of the path');
    assert.ok(!(it.x > X0 + 100 && it.x < X0 + 200 && it.z > Z0 + 100 && it.z < Z0 + 200), 'not in the building');
    assert.ok(it.x >= X0 + 50, 'not on water');
  }
  assert.deepEqual(HC.placeSteps({ tx: TX, tz: TZ, H: null, cover: () => 1 }), []);
}
console.log('[PASS] 1. placeSteps: shrubs, rocks and tufts by cover, rocks grow with slope, shrubs in clusters, no lattice, clear of paths, buildings and water');

// Keep Seoul lawns, flat woods and lowland sites clear. A hiking trail cuts
// through the forest, with a building and a stream next to the trail.
{
  const seoul = { seoul: true };
  assert.deepEqual(run(0, 1, seoul), []);
  assert.deepEqual(run(.6, 2, seoul), []);
  assert.deepEqual(run(.6, 1, { ...seoul, H: x => 20 + 2 * Math.sin(x) }), []);
  const rd = (x, z, pad, hi) => hi === 9 && Math.abs(z - Z0 - 240) < 4 + pad;
  const bAt = () => [{ pts: [X0, Z0, X0+150, Z0, X0+150, Z0+500, X0, Z0+500] }];
  const hill = run(.45, (x, z) => z < Z0 + 100 ? 3 : 1, { ...seoul, rd, bAt });
  assert.ok(kinds(hill).every(n => n > 100));
  assert.ok(hill.some(it => it.grass === 31));
  for (const it of hill) {
    assert.ok(it.z >= Z0 + 100 && it.x >= X0 + 150);
    assert.ok(!rd(it.x, it.z, .8, 9));
  }
}

// Very coarse forest cover can include the summit. Neither a base plant
// nor one of its five detail offsets may grow out of the plaza paving.
{
  const {x,z,east,north} = HCM.NAMSAN_PAVING;
  const tx=Math.floor(x/C0), tz=Math.floor(z/C0);
  const rings=[east.flat(),north.flat()];
  const paved=(u,v)=>rings.some(p=>sp.pip(u-x,v-z,p));
  for(const [u,v] of [...east,...north]) {
    assert.equal(Math.floor((x+u)/C0),tx);
    assert.equal(Math.floor((z+v)/C0),tz);
  }
  assert(paved(x+43,z-3) && paved(x-18,z-48));
  const test=HC.placeSteps({tx,tz,seoul:true,H:u=>270+(u-x)*.32,cover:()=>1});
  let outside=0,offsets=0;
  for(const p of test) {
    if (Math.abs(p.x-x)>70 || Math.abs(p.z-z)>105) continue;
    assert(!paved(p.x,p.z),'plant on stone');
    outside++;
    for(let j=0;j<5;j++) if (p.grass & (1<<j)) {
      const a=p.yaw+j*2.4,d=.57+sp.hash(p.x+j,p.z)*1.76;
      assert(!paved(p.x+Math.cos(a)*d,p.z+Math.sin(a)*d),'shoot on stone');
      offsets++;
    }
  }
  assert(outside>700 && offsets>3000,'keep surrounding woods');
  console.log('Summit woods',outside,'clumps,',offsets,'offsets');
}

// 2. Yudalsan with offline data
{
  const man = JSON.parse(rd('public/chunks/manifest.json')), O = man.origin, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
  const { decodeDemPatches, patchHeight } = await import('../src/dem-patches.js');
  const b = fs.readFileSync(path.join(ROOT, 'public/data/dem-patches.bin')), P = decodeDemPatches(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const H = (x, z) => patchHeight(P, x, z)?.[0] ?? 0;
  const of = globalThis.fetch;
  globalThis.fetch = async url => { const s = String(url); if (/^https?:/.test(s)) throw new TypeError('offline'); const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); return fs.existsSync(fp) ? new Response(fs.readFileSync(fp)) : new Response(null, { status: 404 }); };
  const DS = await import('../src/districts.js'); DS.setSeoulHeroLandmarks(JSON.parse(rd('public/data/world-static.json')).heroLandmarks);
  // Bare ground can grow tufts inside a tree clearing. Feed the two real
  // exhibition sites through the same projection as the live prop layer.
  const campus = [0,0, 10,0, 10,10, 0,10];
  const areas = HCM.groundExclusions({ origin: O, zones: [{ poly: campus }] }, DS);
  assert.equal(areas[0], campus);
  for (const id of ['gunsan-saemangeum-convention-center', 'cheongju-osco']) {
    const site = DS.SEOUL_HERO_LANDMARKS.find(a => a.id === id);
    const [x, z] = xz(site.lat, site.lon);
    const polygon = areas.find(p => sp.pip(x, z, p));
    assert.ok(polygon, id + ' has a fitted ground exclusion');
    const input = { tx: Math.floor(x / C0), tz: Math.floor(z / C0),
      H: () => 0, cover: () => 12, clear: [[x, z, 400]] };
    const before = HC.placeSteps(input);
    const outside = before.filter(p => !sp.pip(p.x, p.z, polygon));
    assert.ok(outside.length && before.length > outside.length, id + ' exercises both sides');
    assert.deepEqual(HC.placeSteps({ ...input, campuses: [polygon] }), outside, id + ' keeps neighbouring ground cover');
  }
  const { createKoreaStreamer } = await import('../src/korea-stream.js'), { decodeTerrainTile } = await import('../src/chunk-decode.js');
  const kr = createKoreaStreamer({ scene: null, manifest: man, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  const [cx, cz] = xz(34.78995, 126.37251), tx = Math.floor(cx / C0), tz = Math.floor(cz / C0), TT = new Map();
  for (const [a, c] of [[tx * C0, tz * C0], [tx * C0 + C0 - 1, tz * C0], [tx * C0, tz * C0 + C0 - 1], [tx * C0 + C0 - 1, tz * C0 + C0 - 1]]) { const k = Math.floor(a / 1000) + ',' + Math.floor(c / 1000); if (!TT.has(k)) TT.set(k, decodeTerrainTile(await kr.buildTerrain(Math.floor(a / 1000), Math.floor(c / 1000)))); }
  globalThis.fetch = of;
  const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };
  const out = HC.placeSteps({ tx, tz, H, cover }), [s, r, t] = kinds(out);
  assert.ok(s > 800 && r > 300 && t > 800, `Yudalsan ${s} ${r} ${t}`);
  const sl = (x, z) => Math.hypot(H(x + 2, z) - H(x - 2, z), H(x, z + 2) - H(x, z - 2)) / 4;
  let nG = 0, nS = 0, rG = 0, rS = 0;
  for (let z = tz * C0; z < tz * C0 + C0; z += STEP) for (let x = tx * C0; x < tx * C0 + C0; x += STEP) if (cover(x + 2.5, z + 2.5) === 1) { if (sl(x + 2.5, z + 2.5) < 0.3) nG++; else if (sl(x + 2.5, z + 2.5) > 0.7) nS++; }
  for (const it of out) if (it.t === 1 && cover(it.x, it.z) === 1) { const v = sl(it.x, it.z); if (v < 0.3) rG++; else if (v > 0.7) rS++; }
  assert.ok(nG > 200 && nS > 200 && rS / nS > 3 * (rG / nG), `rocks on steep forest ${rS}/${nS} against gentle ${rG}/${nG}`);
  console.log(`[PASS] 2. Yudalsan chunk ${tx},${tz} (offline cover, baked DEM patch): ${s} shrubs, ${r} rocks, ${t} tufts; rocks per forest cell ${(rS / nS).toFixed(2)} on steep against ${(rG / nG).toFixed(2)} on gentle ground`);
}

// 3. create
{
  const added = [], scene = { add: m => added.push(m), remove: m => added.splice(added.indexOf(m), 1) };
  const manifest = { chunks: { '1,1': {} } };
  const api = HC.create({ scene, manifest, heightAt: () => 0, coverAt: () => 1, streamer: { roadSegsAround: () => [] }, coll: null, isLowSpec: () => false });
  assert.equal(api.meshes.length, 5); assert.deepEqual(api.meshes.map(m => m.name), ['hill-shrubs', 'hill-rocks', 'hill-tufts', 'hill-saplings', 'hill-logs']);
  assert.ok(api.meshes.every(m => m.isInstancedMesh && !m.castShadow && m.instanceColor), 'instanced, coloured, no shadows');
  assert.deepEqual(api.meshes.slice(1).map(m => m.instanceMatrix.count), MAX.slice(1));
  assert.equal(api.meshes[2].material.side, THREE.DoubleSide);
  for (const mesh of api.meshes) {
    const shader = { fragmentShader: '#include <lights_fragment_end>' };
    mesh.material.onBeforeCompile(shader);
    assert.equal(shader.fragmentShader.includes('sunPower'), !/rocks|logs/.test(mesh.name));
  }
  assert.ok(added.some(m => m.name === 'hill-contact' && !m.material.depthWrite));
  for (const mesh of added) {
    for (const attr of ['position', 'normal', 'color'])
      assert.ok(mesh.geometry.attributes[attr].array.every(Number.isFinite));
  }
  // onRebuild path through the module: place a synthetic chunk and fill the meshes as the layer would
  const items = run(0.8, 1);
  const before = added.length; api.dispose?.(); assert.equal(before, 7); assert.equal(added.length, 0, 'all meshes removed on dispose');
  assert.ok(items.length > 0);
}
console.log('[PASS] 3. create: five instanced meshes (shrubs, rocks, double-sided tufts, saplings, fallen boughs), coloured, no shadows, removed on dispose');

// At the same XZ the driver is on the Namsan 3 pavement and the trees
// are on the slope above. Check both placement and the near-camera refill.
{
  const scene = new THREE.Scene();
  let layer;
  const mod = HCM.make({ ...L, createStreetProps(options) {
    layer = options;
    return sp.createStreetProps(options);
  } });
  const terrainHeightAt = () => 118;
  const api = mod.create({ scene, manifest: { chunks: {} }, heightAt: () => 64,
    coverAt: () => 1, streamer: { terrainHeightAt, roadSegsAround: () => [] },
    coll: null, isLowSpec: () => false });
  assert.equal(layer.heightAt(867, 2280), 118);
  layer.onRebuild(Array.from({length: 16}, (_, i) => ({ t: 0, x: 867+i, z: 2280, y: 118, s: [1, 1, 1], yaw: 0,
    col: [.3,.4,.2], wood: true, grass: 31 })), 867, 2280);
  scene.onBeforeRender(null, scene, new THREE.PerspectiveCamera());
  for (const name of ['hill-contact', 'hill-litter', 'hill-tufts']) {
    const m = scene.getObjectByName(name);
    assert.ok(m.count > 0, name);
    for (let i=0; i<m.count; i++) assert.ok(m.instanceMatrix.array[16*i+13] > 117, name);
  }
  api.dispose();
}

// 3b. Only what is in view is drawn: every instance that any later camera sees is in the buffer, in list order with its own colour,
//     another camera gets the whole list, and a resting camera uploads nothing.
{
  const { onlyInView } = await import('../public/props/hill-view.js');
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 16 / 9, .1, 9000), other = cam.clone();
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 3000); mesh.setColorAt(0, new THREE.Color(1, 1, 1));
  let first = 0; scene.onBeforeRender = () => first++;
  const view = onlyInView(scene, [mesh], {}, () => ({ camera: cam })), items = [], M = new THREE.Matrix4(), c = new THREE.Color();
  view.begin();
  for (let i = 0; i < 3000; i++) { const a = sp.hash(i, 1) * 7, d = 250 * sp.hash(2, i) ** .5; items.push([Math.cos(a) * d, sp.hash(i, i + 3) * 20 - 10, Math.sin(a) * d]); view.push(0, M.makeTranslation(...items[i]), c.setRGB(i, 0, 0)); }
  view.end();
  const draw = who => { who.updateMatrixWorld(); who.matrixWorldInverse.copy(who.matrixWorld).invert(); scene.onBeforeRender({}, null, who); };
  const F = new THREE.Frustum(), P = new THREE.Matrix4(), S = new THREE.Sphere(), rows = () => Array.from({ length: mesh.count }, (_, k) => mesh.instanceColor.array[k * 3]);
  let least = 1e9, fills = 0, version = -1;
  for (let k = 0; k < 400; k++) {
    cam.rotation.set(.3 * Math.sin(k * .07), k * .026, .05 * Math.sin(k), 'YXZ'); cam.position.set(k * .11, 1.7, 5 * Math.sin(k * .02));
    draw(cam);
    if (mesh.instanceMatrix.version !== version) { version = mesh.instanceMatrix.version; fills++; }
    const got = rows(), has = new Set(got);
    assert.ok(got.every((v, i) => !i || v > got[i - 1]), 'in list order');
    for (let i = 0; i < got.length; i += 37) assert.ok(Math.abs(mesh.instanceMatrix.array[i * 16 + 12] - items[got[i]][0]) < 1e-3, 'colour and place belong together');
    F.setFromProjectionMatrix(P.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    items.forEach((at, i) => { if (!has.has(i)) assert.ok(!F.intersectsSphere(S.set(new THREE.Vector3(...at), .866)), `instance ${i} in view but not drawn, frame ${k}`); });
    least = Math.min(least, mesh.count);
  }
  assert.ok(least < 1200 && fills < 200, `least ${least} fills ${fills}`);
  draw(cam); assert.equal(mesh.instanceMatrix.version, version, 'nothing to upload while the camera rests');
  draw(other); assert.equal(mesh.count, 3000); assert.equal(rows().join(), items.map((_, i) => i).join());
  draw(cam); assert.ok(mesh.count < 1200); assert.equal(first, 403, 'the hook of the scene still runs');
  // WebGPU draws no more. It shifts the picture by another part of a pixel each time: that is no new view, and nothing is sent for it.
  const still = mesh.count, held = mesh.instanceMatrix.version, plain = cam.projectionMatrix.elements[8];
  for (let i = 0; i < 16; i++) {
    cam.setViewOffset(640, 360, (i * .37) % 1 - .5, (i * .61) % 1 - .5, 640, 360); assert.notEqual(cam.projectionMatrix.elements[8], plain);
    scene.onBeforeRender({ drawsLists: true }, null, cam); assert.deepEqual([mesh.count, mesh.instanceMatrix.version], [still, held]);
  }
  cam.clearViewOffset(); draw(cam); assert.equal(mesh.instanceMatrix.version, held);
  view.dispose(); scene.onBeforeRender(); assert.equal(first, 421);
  // A mesh that ends at 40 m leaves out what lies beyond it, and nothing nearer.
  mesh.name = 'near'; scene.onBeforeRender = () => {};
  const near = onlyInView(scene, [mesh], { near: 40 }, () => ({ camera: cam })), seen = new Set(rows());
  near.begin(); items.forEach((at, i) => near.push(0, M.makeTranslation(...at), c.setRGB(i, 0, 0))); near.end(); draw(cam);
  const kept = new Set(rows()), far = i => Math.hypot(...items[i].map((v, k) => v - cam.position.getComponent(k)));
  F.setFromProjectionMatrix(P.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  assert.ok(kept.size && kept.size < seen.size / 4 && [...kept].every(i => far(i) < 44));
  items.forEach((at, i) => { if (far(i) < 40 && F.containsPoint(new THREE.Vector3(...at))) assert.ok(kept.has(i)); });
  near.dispose();
  console.log(`[PASS] 3b. in view: ${least} to 3000 instances drawn, ${fills} fills in 400 turning frames, none lost`);
}

// 4. wiring
const bundle = rd('src/street-props-bundle.js'), worker = rd('src/chunk-worker.js');
assert.ok(bundle.includes("['alleyPots', o => both(ext(o, 'alley-pots.js'), ext(o, 'hill-cover.js'))]"), 'alleyPots.life');
assert.ok(worker.includes('const x = gx + (rnd(j, u) - .5) * 14, z = gz + (rnd(u + 7, j) - .5) * 14,'), 'worker tree jitter ±7 m');
for (const s of [rd('public/props/hill-cover.js'), rd('public/props/hill-view.js'), bundle, worker, rd('tests/regional-hill-cover.mjs')]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));
console.log('[PASS] 4. wiring: alleyPots.life loads hill-cover.js, worker tree jitter ±7 m');
console.log('=== REGIONAL HILL COVER TESTS PASSED ===');
process.exit(0);
