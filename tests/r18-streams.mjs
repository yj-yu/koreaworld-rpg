// Seoul 5 Tributary Streams Waterfront Props audit & runtime test
// Verifies: 5-stream coverage, 0 building/road/bridge/landmark intrusions, GLB integrity & shader emissive rules,
// desktop <= +2 DC placement, low-spec 0 DC hiding, and dispose() 0 GPU leaks.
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

// ── 1. GLB integrity, size/triangle budget, skirt depth & shader emissive audit ──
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
  return { day, night, wG, uI };
}

for (const spec of [
  { file: 'stream-stepping-stones.glb', maxSkirt: -0.44, expectNight: false },
  { file: 'stream-promenade-lamp.glb', maxSkirt: -0.34, expectNight: true },
]) {
  const full = path.join(ROOT, 'public/models', spec.file);
  const buf = fs.readFileSync(full);
  assert.ok(buf.length <= 45 * 1024, `${spec.file} exceeds 45 KiB (${buf.length} B)`);
  const parsed = parseGlbGeometries(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const geos = Object.values(parsed);
  assert.equal(geos.length, 1, `${spec.file} must have 1 geometry`);
  const geo = geos[0];
  const tris = geo.index.count / 3;
  assert.ok(tris > 0 && tris <= 1000, `${spec.file} tris=${tris} must be <= 1000`);
  const pos = geo.getAttribute('position');
  const col = geo.getAttribute('color');
  assert.ok(pos && col && col.count === pos.count, `${spec.file} must have vertex colors`);
  geo.computeBoundingBox();
  assert.ok(geo.boundingBox.min.y <= spec.maxSkirt, `${spec.file} skirt min.y=${geo.boundingBox.min.y} must be <= ${spec.maxSkirt}`);
  let dayHits = 0, nightHits = 0, uIHits = 0, wGHits = 0;
  for (let i = 0; i < pos.count; i++) {
    const e = evalEmissive(col.getX(i), col.getY(i), col.getZ(i), pos.getY(i));
    if (e.day > 0) dayHits++;
    if (e.night > 0) nightHits++;
    if (e.uI > 0) uIHits++;
    if (e.wG > 0) wGHits++;
  }
  assert.equal(dayHits, 0, `${spec.file} must have 0 daytime glow vertices`);
  if (spec.expectNight) {
    assert.ok(nightHits > 0 && uIHits > 0 && wGHits > 0, `${spec.file} must trigger night-only uI+wG glow`);
  } else {
    assert.equal(nightHits, 0, `${spec.file} must have 0 night glow vertices`);
  }
  geo.dispose();
}

// ── 2. 5-Stream real chunk / HDEM / building / road / bridge / landmark audit ──
const streams = readJson('public/data/seoul-streams.json');
const requiredIds = ['cheonggyecheon', 'jungnangcheon', 'anyangcheon', 'hongjecheon', 'yangjaecheon'];
assert.deepEqual(streams.map(s => s.id).sort(), [...requiredIds].sort(), 'all 5 Seoul tributary streams must be present');

const totalStones = streams.reduce((a, s) => a + s.s.length, 0);
const totalLamps = streams.reduce((a, s) => a + s.l.length, 0);
const totalAll = totalStones + totalLamps;
assert.ok(totalAll >= 40 && totalAll <= 65, `total stream props=${totalAll} must be within 40..65`);
for (const s of streams) {
  assert.ok(s.s.length >= 1 && s.l.length >= 1, `${s.id} must have both stepping stones and promenade lamps`);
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
  let fx = Math.min(Math.max((x - x0) / cell, 0), nx - 1.0001);
  let fz = Math.min(Math.max((z - z0) / cell, 0), nz - 1.0001);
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

let bldgHits = 0, roadHits = 0, bridgeHits = 0, lmHits = 0, zoneHits = 0, coverHits = 0, slopeHits = 0;

for (const st of streams) {
  for (const [kind, list, halfSpan, maxDh] of [
    ['stone', st.s, 2.6, 0.35],
    ['lamp', st.l, 1.5, 0.30],
  ]) {
    for (const [la, lo, yaw] of list) {
      const x = toX(lo), z = toZ(la);
      const tx = Math.cos(yaw), tz = -Math.sin(yaw);
      const pts = [[x, z], [x + tx * halfSpan, z + tz * halfSpan], [x - tx * halfSpan, z - tz * halfSpan]];
      const hs = pts.map(([px, pz]) => heightAt(px, pz));
      if (Math.max(...hs) - Math.min(...hs) > maxDh) slopeHits++;
      if (kind === 'stone') {
        if (coverAt(x, z) !== 3) coverHits++;
      } else {
        if (!pts.every(([px, pz]) => coverAt(px, pz) !== 3)) coverHits++;
      }
      for (const [px, pz] of pts) {
        if (lms.some(l => inHeroLandmarkExclusion(l, px, pz, 2))) lmHits++;
        if (zones.some(p => pip(px, pz, p))) zoneHits++;
        for (let cx = Math.floor((px - 50) / 500); cx <= Math.floor((px + 50) / 500); cx++) {
          for (let cz = Math.floor((pz - 50) / 500); cz <= Math.floor((pz + 50) / 500); cz++) {
            const dec = getChunk(cx, cz);
            if (!dec) continue;
            for (const b of dec.buildings) {
              if (pip(px, pz, b.pts) || polyEdgeDist(px, pz, b.pts) < 1.5) bldgHits++;
            }
            for (const r of dec.roads) {
              const bridge = !!(r.flags & 1);
              if (r.c > 4 && !bridge) continue;
              const pad = r.w * 0.5 + (bridge ? 4.0 : 1.5);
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
assert.equal(bridgeHits, 0, `bridge pier intrusions=${bridgeHits}`);
assert.equal(lmHits, 0, `hero landmark intrusions=${lmHits}`);
assert.equal(zoneHits, 0, `campus zone intrusions=${zoneHits}`);
assert.equal(coverHits, 0, `water/bank cover mismatches=${coverHits}`);
assert.equal(slopeHits, 0, `steep slope violations=${slopeHits}`);

// ── 3. Live createRooftopProps runtime placement, lowspec 0 DC & dispose() 0 GPU leaks ──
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
    if (url === 'data/rooftop-props-meta.json' || url === 'data/seoul-streams.json') {
      return new Response(fs.readFileSync(path.join(ROOT, 'public', url)));
    }
    return Response.json([]);
  };
  props = createRooftopProps({
    scene, manifest: { origin: man.origin, zones: [] }, heightAt, coll, isLowSpec: () => low,
    streamer: { committedCount: 1, roadSegsAround: () => [], roadWaysAround: () => [] },
  });
  await props.readyPromise;
  // Place player at Cheonggye Plaza crossing
  const cgStone = streams.find(s => s.id === 'cheonggyecheon').s[0];
  const cgLamp = streams.find(s => s.id === 'cheonggyecheon').l[0];
  const px = toX(cgStone[1]), pz = toZ(cgStone[0]);
  props.update(1, { x: px, z: pz }, 'night');

  const stoneMesh = scene.getObjectByName('stream-stepping-stones');
  const lampMesh = scene.getObjectByName('stream-promenade-lamp');
  assert.ok(stoneMesh && lampMesh, 'both stream InstancedMeshes must be created');
  assert.ok(stoneMesh.count > 0 && stoneMesh.visible, 'stepping stones visible near Cheonggyecheon');
  assert.ok(lampMesh.count > 0 && lampMesh.visible, 'promenade lamps visible near Cheonggyecheon');
  assert.equal(coll.push({ x: px, z: pz }, 0.3, 0.5), null, 'stepping stones remain walkable');
  const m = new THREE.Matrix4();
  stoneMesh.getMatrixAt(0, m);
  const foot = new THREE.Vector3(-.47, .30, -.05).applyMatrix4(m);
  const stoneY = coll.footingAt(foot, foot.y - .3, foot.y + .01);
  assert.ok(Math.abs(stoneY - foot.y) < .001, 'stand on the actual placed stone');
  assert.equal(coll.push(foot, .3, foot.y + .5), null, 'clear the sides while on top');
  assert.ok(coll.push({ x: toX(cgLamp[1]), z: toZ(cgLamp[0]) }, 0.3, 0.5), 'promenade lamp handrail blocks movement');

  // Low-spec mode must hide both meshes (0 DC) and clear obstacles
  low = true;
  props.update(1, { x: px, z: pz }, 'night');
  assert.equal(stoneMesh.visible, false, 'lowspec hides stepping stones (0 DC)');
  assert.equal(lampMesh.visible, false, 'lowspec hides promenade lamps (0 DC)');
  assert.equal(coll.propObstacles, null, 'lowspec clears obstacles');
  assert.equal(coll.footingAt(foot, foot.y - .3, foot.y + .01), -Infinity, 'no invisible stepping stone');

  // Dispose must release every geometry, InstancedMesh, and material exactly once (0 GPU leaks)
  const disposed = new Map();
  const tracked = new Set([stoneMesh, stoneMesh.geometry, lampMesh, lampMesh.geometry, stoneMesh.material]);
  for (const r of tracked) r.addEventListener('dispose', () => disposed.set(r, (disposed.get(r) || 0) + 1));
  props.dispose();
  props.dispose();
  assert.equal(scene.children.length, 0, 'dispose removes all meshes from scene');
  assert.equal(disposed.size, tracked.size, 'every tracked GPU resource disposed');
  assert.ok([...disposed.values()].every(n => n === 1), 'every resource disposed exactly once');
} finally {
  props?.dispose();
  globalThis.fetch = originalFetch;
}

console.log(`[PASS] R18 5 tributary streams (${totalStones} stones + ${totalLamps} lamps = ${totalAll} instances, 0 bldg/road/bridge/landmark conflicts, GLBs & lowspec 0 DC & dispose 0 leaks verified)`);
