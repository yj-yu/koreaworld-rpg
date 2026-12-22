// Seoul Traditional Markets & Alley Street Props audit & runtime test
// Verifies: 5-market coverage (광장,남대문,통인,망원,경동시장 + 을지로/명동 골목),
// 0 building/car-road/bridge/landmark/stream/water conflicts, GLB integrity & shader emissive rules,
// desktop <= +3 DC placement & obstacle footprints, low-spec 0 DC hiding, and dispose() 0 GPU leaks.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../src/three-ns.js';
import { parseGlbGeometries } from '../src/glb-lite.js';
import {
  decodeChunk, decodeTerrainOverview, decodeTerrainTile,
  TERRAIN_TILE_SIZE, chunkKey,
} from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { createRooftopProps } from '../src/props/rooftop-props.js';
import { ChunkCollider } from '../src/streamer.js';
import '../scripts/lib/world-static.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const readJson = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

// ── 1. GLB integrity, size/triangle budget, -0.35 m skirt & shader emissive audit ──
const step = (e, x) => (x >= e ? 1 : 0);
function evalEmissive(r, g, b, vly) {
  const redB = step(0.6, r - Math.max(g, b));
  const grnB = step(0.5, g - Math.max(r, b));
  const yelB = step(0.9, Math.min(r, g)) * step(b, 0.7);
  const kM = step(0.74, vly) * step(vly, 1.8) * step(0.78, g) * step(0.6, b) * step(r, 0.48);
  const day = (redB + grnB + yelB) * 0.15 + kM * 0.22;
  const sg = step(6.2, vly);
  const wS = step(0.75, Math.min(r, g, b));
  const gS = step(0.08, g) * step(r, 0.03);
  const bS = step(0.3, b) * step(r, 0.05);
  const aS = step(0.45, r) * step(0.12, g) * step(b, 0.05);
  const sM = sg * Math.min(1, wS + gS + bS + aS);
  const cM = step(0.8, vly) * step(vly, 2.2) * step(0.75, r) * step(0.38, g) * step(b, 0.025);
  const dM = step(0.7, vly) * step(vly, 1.6) * step(0.75, r) * step(0.06, g) * step(g, 0.22) * step(b, 0.02);
  const rM = step(0.45, vly) * step(vly, 0.95) * step(0.88, Math.min(r, g, b));
  const hM = step(1.64, vly) * step(vly, 2.02) * (1.55 * step(0.3, g) * step(0.08, b) * step(r, 0.05) + 0.52 * step(0.85, Math.min(r, g, b)));
  const wG = step(2.2, vly) * step(vly, 5.25) * step(0.86, r) * step(0.68, g) * step(0.26, b) * step(b, 0.48);
  const uL = step(1.55, vly) * step(vly, 5.65) * (
    step(0.48, b) * step(0.48, g) * step(r, 0.15)
    + step(0.7, r) * step(0.22, b) * step(g, 0.25)
    + step(0.88, r) * step(0.44, g) * step(g, 0.65) * step(0.1, b) * step(b, 0.24)
    + step(0.94, b) * step(0.8, r)
  );
  const uI = step(0.45, vly) * step(vly, 2.55) * step(0.86, r) * step(0.74, g) * step(g, 0.86) * step(0.52, b) * step(b, 0.68);
  const night = sM + cM + dM + rM + hM + wG + uL + uI;
  return { day, night, wG, uI, other: sM + cM + dM + rM + hM + uL };
}

for (const spec of [
  { file: 'market-stall-awning.glb',  maxTris: 3000, maxKB: 160, maxSkirt: -0.34, expectUI: true,  expectWG: true  },
  { file: 'alley-convex-mirror.glb',  maxTris: 600, maxKB: 45, maxSkirt: -0.34, expectUI: false, expectWG: false },
  { file: 'market-standing-sign.glb', maxTris: 1000, maxKB: 45, maxSkirt: -0.34, expectUI: true,  expectWG: false },
]) {
  const full = path.join(ROOT, 'public/models', spec.file);
  const buf = fs.readFileSync(full);
  assert.ok(buf.length <= spec.maxKB * 1024, `${spec.file} exceeds ${spec.maxKB} KiB (${buf.length} B)`);
  const parsed = parseGlbGeometries(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const geos = Object.values(parsed);
  assert.equal(geos.length, 1, `${spec.file} must have 1 geometry`);
  const geo = geos[0];
  const tris = geo.index.count / 3;
  assert.ok(tris > 0 && tris <= spec.maxTris, `${spec.file} tris=${tris} must be <= ${spec.maxTris}`);
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  const col = geo.getAttribute('color');
  assert.ok(pos && norm && col && col.count === pos.count, `${spec.file} must have Float32 POSITION/NORMAL/COLOR_0`);
  geo.computeBoundingBox();
  assert.ok(geo.boundingBox.min.y <= spec.maxSkirt, `${spec.file} skirt min.y=${geo.boundingBox.min.y} must be <= ${spec.maxSkirt}`);
  let dayHits = 0, nightHits = 0, uIHits = 0, wGHits = 0, otherHits = 0;
  for (let i = 0; i < pos.count; i++) {
    const e = evalEmissive(col.getX(i), col.getY(i), col.getZ(i), pos.getY(i));
    if (e.day > 0) dayHits++;
    if (e.night > 0) nightHits++;
    if (e.uI > 0) uIHits++;
    if (e.wG > 0) wGHits++;
    if (e.other > 0) otherHits++;
  }
  assert.equal(dayHits, 0, `${spec.file} must have 0 daytime glow vertices (got ${dayHits})`);
  assert.equal(otherHits, 0, `${spec.file} must not trigger unintended night shader tags (got ${otherHits})`);
  assert.equal(uIHits > 0, spec.expectUI, `${spec.file} uI night glow mismatch (hits=${uIHits})`);
  assert.equal(wGHits > 0, spec.expectWG, `${spec.file} wG night glow mismatch (hits=${wGHits})`);
  if (!spec.expectUI && !spec.expectWG) {
    assert.equal(nightHits, 0, `${spec.file} must have 0 night glow vertices`);
  }
  geo.dispose();
}

// ── 2. 5-Market real chunk / HDEM / building / car-road / bridge / landmark / stream audit ──
const markets = readJson('public/data/seoul-markets.json');
const requiredIds = ['gwangjang', 'namdaemun', 'tongin', 'mangwon', 'gyeongdong'];
for (const id of requiredIds) {
  assert.ok(markets.some(m => m.id === id), `required traditional market ${id} must be present`);
}

const totalA = markets.reduce((s, m) => s + m.a.length, 0);
const totalM = markets.reduce((s, m) => s + m.m.length, 0);
const totalS = markets.reduce((s, m) => s + m.s.length, 0);
const totalAll = totalA + totalM + totalS;
assert.ok(totalAll >= 55 && totalAll <= 80, `total market props=${totalAll} must be within 55..80`);
const md = markets.filter(m => m.id === 'myeongdong-central');
assert.equal(md.length,1);
assert.ok(md[0].v.length > 0);
const coords = new Set();
for (const [x,z,yaw] of md[0].v) {
  assert.ok(x >= 510 && x <= 630 && z >= 279 && z <= 650 && Number.isFinite(yaw));
  assert.ok(!coords.has(x+','+z));
  coords.add(x+','+z);
}
for (const m of markets) {
  if (m === md[0]) {
    assert.deepEqual([m.a,m.m,m.s],[[],[],[]], 'already in the street GLB');
    continue;
  }
  assert.ok(m.a.length >= 1 && m.m.length >= 1 && m.s.length >= 1, `${m.id} must have stalls, mirrors, and signs`);
}

const man = readJson('public/chunks/manifest.json');
const { lat: LAT, lon: LON, kx, kz } = man.origin;
const toX = lo => (lo - LON) * kx, toZ = la => (LAT - la) * kz;
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', man.terrain.overview)));
const tiles = new Map();
const getTile = (tx, tz) => {
  const k = tx + ',' + tz;
  if (!tiles.has(k)) {
    const f = path.join(ROOT, 'public', man.terrain.template.replace('{tx}', tx).replace('{tz}', tz));
    tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f)) : null);
  }
  return tiles.get(k);
};
function sampleTri(H, nx, nz, x0, z0, cell, x, z) {
  const fx = Math.min(Math.max((x - x0) / cell, 0), nx - 1.0001);
  const fz = Math.min(Math.max((z - z0) / cell, 0), nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}
const heightAt = (x, z) => {
  const t = getTile(Math.floor(x / TERRAIN_TILE_SIZE), Math.floor(z / TERRAIN_TILE_SIZE));
  if (t && x >= t.x0 && z >= t.z0 && x <= t.x0 + (t.n - 1.0001) * t.cell && z <= t.z0 + (t.n - 1.0001) * t.cell) {
    return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z);
  }
  return sampleTri(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, x, z);
};
const coverAt = (x, z) => {
  const t = getTile(Math.floor(x / TERRAIN_TILE_SIZE), Math.floor(z / TERRAIN_TILE_SIZE));
  if (t) {
    const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell);
    if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i];
  }
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
  return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
};
const pip = (x, z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
};
const segD = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};
const polyEdgeDist = (px, pz, P) => {
  let best = Infinity;
  for (let i = 0; i < P.length; i += 2) {
    const j = (i + 2) % P.length;
    best = Math.min(best, segD(px, pz, P[i], P[i + 1], P[j], P[j + 1]));
  }
  return best;
};
const chunkCache = new Map();
function getChunk(tx, tz) {
  const k = chunkKey(tx, tz);
  if (chunkCache.has(k)) return chunkCache.get(k);
  const m = man.chunks[k];
  if (!m) { chunkCache.set(k, null); return null; }
  const dec = decodeChunk(ab(path.join(ROOT, 'public/chunks', m.file)));
  chunkCache.set(k, dec);
  return dec;
}

const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
const zones = (man.zones || []).map(z => z.poly).filter(p => p?.length > 5);
const streams = readJson('public/data/seoul-streams.json');
const streamPts = [];
for (const s of streams) for (const arr of [s.s, s.l]) for (const [la, lo] of arr) streamPts.push([toX(lo), toZ(la)]);

let bldgHits = 0, roadHits = 0, bridgeHits = 0, lmHits = 0, zoneHits = 0, waterHits = 0, streamHits = 0, slopeHits = 0, selfHits = 0;
const allPlaced = [];

for (const mk of markets) {
  for (const [kind, list, hx, hz, bldgPad, maxDh] of [
    ['stall',  mk.a, 1.52, 0.86, 0.55, 0.30],
    ['mirror', mk.m, 0.40, 0.30, 0.45, 0.28],
    ['sign',   mk.s, 0.74, 0.42, 0.50, 0.28],
  ]) {
    for (const [la, lo, yaw] of list) {
      const x = toX(lo), z = toZ(la);
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const pts = [
        [x, z],
        [x + hx * cos + hz * sin, z - hx * sin + hz * cos],
        [x - hx * cos + hz * sin, z + hx * sin + hz * cos],
        [x + hx * cos - hz * sin, z - hx * sin - hz * cos],
        [x - hx * cos - hz * sin, z + hx * sin - hz * cos],
      ];
      const hs = pts.map(([px, pz]) => heightAt(px, pz));
      if (Math.max(...hs) - Math.min(...hs) > maxDh) slopeHits++;
      for (const [sx, sz] of streamPts) if (Math.hypot(x - sx, z - sz) < 5.0) streamHits++;
      for (const [ox, oz, okind] of allPlaced) {
        const minSep = (kind === 'stall' && okind === 'stall') ? 4.2 : 2.8;
        if (Math.hypot(x - ox, z - oz) < minSep) selfHits++;
      }
      allPlaced.push([x, z, kind]);
      for (const [px, pz] of pts) {
        if (coverAt(px, pz) === 3) waterHits++;
        if (lms.some(l => inHeroLandmarkExclusion(l, px, pz, 2))) lmHits++;
        if (zones.some(p => pip(px, pz, p))) zoneHits++;
        for (let cx = Math.floor((px - 40) / 500); cx <= Math.floor((px + 40) / 500); cx++) {
          for (let cz = Math.floor((pz - 40) / 500); cz <= Math.floor((pz + 40) / 500); cz++) {
            const dec = getChunk(cx, cz);
            if (!dec) continue;
            for (const b of dec.buildings) {
              if (pip(px, pz, b.pts) || polyEdgeDist(px, pz, b.pts) < bldgPad) bldgHits++;
            }
            for (const r of dec.roads) {
              const bridge = !!(r.flags & 1);
              if (r.c > 4 && !bridge) continue;
              const pad = r.w * 0.5 + (bridge ? 4.0 : 1.4);
              for (let i = 0; i + 3 < r.pts.length; i += 2) {
                if (segD(px, pz, r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3]) < pad) {
                  if (bridge) bridgeHits++; else roadHits++;
                }
              }
            }
          }
        }
      }
    }
  }
}

assert.equal(bldgHits, 0, `building intrusions=${bldgHits}`);
assert.equal(roadHits, 0, `car-road intrusions=${roadHits}`);
assert.equal(bridgeHits, 0, `bridge intrusions=${bridgeHits}`);
assert.equal(lmHits, 0, `hero landmark intrusions=${lmHits}`);
assert.equal(zoneHits, 0, `campus zone intrusions=${zoneHits}`);
assert.equal(waterHits, 0, `water intrusions=${waterHits}`);
assert.equal(streamHits, 0, `stream prop overlaps=${streamHits}`);
assert.equal(slopeHits, 0, `steep slope violations=${slopeHits}`);
assert.equal(selfHits, 0, `market prop self-overlaps=${selfHits}`);

// ── 3. Live createRooftopProps runtime placement, obstacles, lowspec 0 DC & dispose() 0 GPU leaks ──
const scene = new THREE.Scene();
const coll = new ChunkCollider();
let low = false;
const originalFetch = globalThis.fetch;
let props;
try {
  globalThis.fetch = async url => {
    if (url.endsWith('.glb')) {
      return new Response(fs.readFileSync(path.join(ROOT, 'public/models', url.split('/').at(-1))));
    }
    if (url === 'data/rooftop-props-meta.json' || url === 'data/seoul-markets.json') {
      return new Response(fs.readFileSync(path.join(ROOT, 'public', url)));
    }
    return Response.json([]);
  };
  props = createRooftopProps({
    scene, manifest: { origin: man.origin, zones: [] }, heightAt, coll, isLowSpec: () => low,
    streamer: { committedCount: 1, roadSegsAround: () => [], roadWaysAround: () => [] },
  });
  await props.readyPromise;
  const gw = markets.find(m => m.id === 'gwangjang');
  const px = toX(gw.c[1]), pz = toZ(gw.c[0]);
  props.update(1, { x: px, z: pz }, 'night');

  const stallMesh = scene.getObjectByName('market-stall-awning');
  const mirrorMesh = scene.getObjectByName('alley-convex-mirror');
  const signMesh = scene.getObjectByName('market-standing-sign');
  assert.ok(stallMesh && mirrorMesh && signMesh, 'all 3 market InstancedMeshes must be created');
  assert.ok(stallMesh.count > 0 && stallMesh.visible, 'market stalls visible near Gwangjang Market');
  assert.ok(mirrorMesh.count > 0 && mirrorMesh.visible, 'alley convex mirrors visible near Gwangjang Market');
  assert.ok(signMesh.count > 0 && signMesh.visible, 'standing signs visible near Gwangjang Market');

  // Verify collision footprints block player at each placed prop
  const [saLa, saLo] = gw.a[0];
  const [miLa, miLo] = gw.m[0];
  const [siLa, siLo] = gw.s[0];
  assert.ok(coll.push({ x: toX(saLo), z: toZ(saLa) }, 0.3, 0.5), 'market stall counter blocks movement');
  assert.ok(coll.push({ x: toX(miLo), z: toZ(miLa) }, 0.3, 0.5), 'alley convex mirror pole blocks movement');
  assert.ok(coll.push({ x: toX(siLo), z: toZ(siLa) }, 0.3, 0.5), 'market standing sign blocks movement');

  // Low-spec mode must hide all 3 meshes (0 DC) and clear obstacles
  low = true;
  props.update(1, { x: px, z: pz }, 'night');
  assert.equal(stallMesh.visible, false, 'lowspec hides market stalls (0 DC)');
  assert.equal(mirrorMesh.visible, false, 'lowspec hides alley convex mirrors (0 DC)');
  assert.equal(signMesh.visible, false, 'lowspec hides standing signs (0 DC)');
  assert.equal(coll.propObstacles, null, 'lowspec clears obstacles');

  // The street GLB streams separately. Neither its visibility nor its
  // replacement should allocate another mesh, even on a low-end device.
  const [mx,mz,yaw] = md[0].v[0];
  const lookup = () => scene.userData.myeongdongStalls(mx,mz);
  const root = new THREE.Group(), mesh = new THREE.Mesh(stallMesh.geometry,stallMesh.material);
  root.name = 'seoul-hero-landmarks'; scene.add(root);
  assert.equal(lookup(),undefined);
  for (const lite of [true,false,true]) {
    low = lite;
    const street = new THREE.Group();
    street.name = 'lm-near-myeongdong-street'; root.add(street);
    assert.equal(lookup(),undefined);
    street.add(mesh);
    props.update(.2, { x:mx,z:mz },'night');
    const marker = lookup();
    assert.ok(marker?.isObject3D && !marker.isMesh && !marker.parent);
    assert.equal(marker.count, md[0].v.length);
    assert.equal(lookup(),marker);
    const a = marker.instanceMatrix.array;
    assert.ok(Math.hypot(mx-a[12],mz-a[14],heightAt(mx,mz)-a[13],Math.sin(yaw)-a[8],Math.cos(yaw)-a[10]) < .001);
    assert.equal(scene.userData.myeongdongStalls(0,0),undefined);
    for (const obj of [mesh, street, root]) {
      obj.visible = false; assert.equal(lookup(),undefined);
      obj.visible = true; assert.equal(lookup(),marker);
    }
    root.remove(street); street.clear();
    assert.equal(lookup(),undefined);
  }
  scene.remove(root);
  assert.equal(lookup(),undefined);

  // Dispose must release every geometry, InstancedMesh, and material exactly once (0 GPU leaks)
  const disposed = new Map();
  const tracked = new Set([
    stallMesh, stallMesh.geometry,
    mirrorMesh, mirrorMesh.geometry,
    signMesh, signMesh.geometry,
    stallMesh.material,
  ]);
  for (const r of tracked) r.addEventListener('dispose', () => disposed.set(r, (disposed.get(r) || 0) + 1));
  props.dispose();
  props.dispose();
  assert.equal(scene.userData.myeongdongStalls,undefined);
  assert.equal(scene.children.length, 0, 'dispose removes all meshes from scene');
  assert.equal(disposed.size, tracked.size, 'every tracked GPU resource disposed');
  assert.ok([...disposed.values()].every(n => n === 1), 'every resource disposed exactly once');
} finally {
  props?.dispose();
  globalThis.fetch = originalFetch;
}

console.log(`[PASS] R19 5 Seoul traditional markets + alleys (${totalA} stalls + ${totalM} mirrors + ${totalS} signs = ${totalAll} instances, 0 bldg/road/bridge/landmark/stream conflicts, GLBs & lowspec 0 DC & dispose 0 leaks verified)`);
