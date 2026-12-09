// Wave 16 Local-Assets Live Promotion audit & runtime test
// Verifies all 6 promoted Korean Blender GLBs (slots 43..48), shader day/night emissive hygiene,
// real-chunk/HDEM/building/road/bridge/landmark/water/slope/existing-prop 0-conflict audit,
// runtime instancing & collision obstacles, low-spec 0 DC hiding, and dispose() 0 GPU leaks.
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
import { MOUNTAIN_DECKS } from '../src/props/mountain-decks.js';
import { proceduralTrunks } from '../src/props/park-props-placement.js';
import { createRooftopProps } from '../src/props/rooftop-props.js';
import { ChunkCollider } from '../src/streamer.js';
import '../scripts/lib/world-static.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const readJson = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

const PROMOTED = [
  { slot: 43, key: 'f', file: 'park-drinking-fountain-illustrative', hx: 0.28, hz: 0.28, rS: 0.45, expectPB: false },
  { slot: 44, key: 'w', file: 'seoul-park-waist-twister-illustrative', hx: 0.35, hz: 0.37, rS: 0.45, expectPB: false },
  { slot: 45, key: 'p', file: 'park-parallel-bars-illustrative', hx: 0.82, hz: 0.38, rS: 0.80, expectPB: false },
  { slot: 46, key: 'd', file: 'seoul-trail-dust-station-illustrative', hx: 0.37, hz: 0.24, rS: 0.45, expectPB: false },
  { slot: 47, key: 'b', file: 'seoul-bike-pump-illustrative', hx: 0.25, hz: 0.14, rS: 0.45, expectPB: false },
  { slot: 48, key: 't', file: 'yeouido-phone-booth', hx: 0.46, hz: 0.44, rS: 0.45, expectPB: true },
];

// ── 1. Meta slots 43..48 & GLB integrity + shader emissive audit ──
const meta = readJson('public/data/rooftop-props-meta.json');
for (const p of PROMOTED) {
  assert.equal(meta.files[p.slot], p.file, `slot ${p.slot} must map to ${p.file}`);
  assert.ok(Array.isArray(meta.obstacles[String(p.slot)]) && meta.obstacles[String(p.slot)].length > 0, `slot ${p.slot} must define obstacle box`);
}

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
  const pB = step(1.98, vly) * step(vly, 2.18) * step(0.5, r) * step(r, 0.56) * step(0.6, g) * step(g, 0.66) * step(0.58, b) * step(b, 0.64);
  return { day, pB, otherNight: sM + cM + dM + rM + hM + wG + uL + uI };
}

for (const spec of PROMOTED) {
  const full = path.join(ROOT, 'public/models', spec.file + '.glb');
  const buf = fs.readFileSync(full);
  const parsed = parseGlbGeometries(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const geos = Object.values(parsed);
  assert.equal(geos.length, 1, `${spec.file} must parse as single geometry via glb-lite`);
  const geo = geos[0];
  const tris = geo.index.count / 3;
  assert.ok(tris > 0 && tris <= 1100, `${spec.file} tris=${tris} out of bounds`);
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  const col = geo.getAttribute('color');
  assert.ok(pos && norm && col && col.count === pos.count, `${spec.file} missing POSITION/NORMAL/COLOR_0`);
  geo.computeBoundingBox();
  assert.ok(geo.boundingBox.min.y >= -0.005, `${spec.file} min.y=${geo.boundingBox.min.y}`);
  let dayHits = 0, pbHits = 0, otherNightHits = 0;
  for (let i = 0; i < pos.count; i++) {
    const e = evalEmissive(col.getX(i), col.getY(i), col.getZ(i), pos.getY(i));
    if (e.day > 0) dayHits++;
    if (e.pB > 0) pbHits++;
    if (e.otherNight > 0) otherNightHits++;
  }
  assert.equal(dayHits, 0, `${spec.file} daytime glow leak (${dayHits} verts)`);
  assert.equal(otherNightHits, 0, `${spec.file} unintended night glow leak (${otherNightHits} verts)`);
  assert.equal(pbHits > 0, spec.expectPB, `${spec.file} pB night fascia glow mismatch (${pbHits})`);
  geo.dispose();
}

// Verify pB night fascia rule does NOT leak into any of the 43 pre-existing GLBs
for (let i = 0; i < 43; i++) {
  const f = meta.files[i];
  const buf = fs.readFileSync(path.join(ROOT, 'public/models', f + '.glb'));
  const geo = Object.values(parseGlbGeometries(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)))[0];
  const pos = geo.getAttribute('position'), col = geo.getAttribute('color');
  let pbHits = 0;
  for (let v = 0; v < pos.count; v++) {
    if (evalEmissive(col.getX(v), col.getY(v), col.getZ(v), pos.getY(v)).pB > 0) pbHits++;
  }
  assert.equal(pbHits, 0, `existing slot ${i} (${f}) must not trigger pB phone booth glow (${pbHits})`);
  geo.dispose();
}

// ── 2. Exhaustive Seoul real-chunk / HDEM / conflict audit ──
const community = readJson('public/data/seoul-community-props.json');
const counts = { f: 0, w: 0, p: 0, d: 0, b: 0, t: 0 };
for (const s of community) for (const k of Object.keys(counts)) counts[k] += s[k].length;
const totalAll = Object.values(counts).reduce((a, b) => a + b, 0);
assert.ok(totalAll >= 72 && totalAll <= 96, `total instances=${totalAll} must be within 72..96`);
for (const k of Object.keys(counts)) assert.ok(counts[k] >= 10, `prop ${k} count=${counts[k]} must be >= 10`);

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
const bakeCache = new Map();
function getBake(x, z) {
  const out = [];
  for (let tx = Math.floor((x - 25) / 1000); tx <= Math.floor((x + 25) / 1000); tx++) {
    for (let tz = Math.floor((z - 25) / 1000); tz <= Math.floor((z + 25) / 1000); tz++) {
      const k = `${tx}_${tz}`;
      if (!bakeCache.has(k)) {
        const f = path.join(ROOT, `public/chunks/bake_${k}.json`);
        bakeCache.set(k, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []);
      }
      for (const r of bakeCache.get(k)) out.push(r);
    }
  }
  return out;
}

const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
const zones = (man.zones || []).map(z => z.poly).filter(p => p?.length > 5);
const existingPts = [];
for (const p of readJson('public/data/seoul-parks.json')) for (const [la, lo] of [...p.p, ...p.b]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const p of readJson('public/data/hanriver-parks.json')) for (const [la, lo] of [...p.r, ...p.g, ...p.k]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const s of readJson('public/data/seoul-streams.json')) for (const [la, lo] of [...s.s, ...s.l]) existingPts.push([toX(lo), toZ(la), 4.0]);
for (const m of readJson('public/data/seoul-markets.json')) for (const [la, lo] of [...m.a, ...m.m, ...m.s]) existingPts.push([toX(lo), toZ(la), 4.0]);
for (const [la, lo] of readJson('public/data/ddareungi-parks.json')) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const [, la, lo] of MOUNTAIN_DECKS) existingPts.push([toX(lo), toZ(la), 5.0]);

const hasTree = proceduralTrunks(man.grid, coverAt);
let bldgHits = 0, roadHits = 0, bridgeHits = 0, lmHits = 0, zoneHits = 0, waterHits = 0, propHits = 0, treeHits = 0, slopeHits = 0, floatHits = 0, selfHits = 0;
const placed = [];

for (const site of community) {
  for (const spec of PROMOTED) {
    for (const [la, lo, yaw] of site[spec.key]) {
      const x = toX(lo), z = toZ(la);
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const pts = [
        [x, z],
        [x + spec.hx * cos + spec.hz * sin, z - spec.hx * sin + spec.hz * cos],
        [x - spec.hx * cos + spec.hz * sin, z + spec.hx * sin + spec.hz * cos],
        [x + spec.hx * cos - spec.hz * sin, z - spec.hx * sin - spec.hz * cos],
        [x - spec.hx * cos - spec.hz * sin, z + spec.hx * sin - spec.hz * cos],
      ];
      const hs = pts.map(([px, pz]) => heightAt(px, pz));
      const minH = Math.min(...hs), maxH = Math.max(...hs);
      if (maxH - minH > 0.06) slopeHits++;
      const h0 = heightAt(x, z), h1 = heightAt(x + cos * spec.rS, z - sin * spec.rS), h2 = heightAt(x - cos * spec.rS, z + sin * spec.rS);
      const yPlaced = Math.min(h0, h1, h2) - 0.015;
      if (yPlaced > minH + 0.005) floatHits++;
      if (hasTree(x, z, 3.0)) treeHits++;
      for (const [ex, ez, rad] of existingPts) if (Math.hypot(x - ex, z - ez) < rad) propHits++;
      for (const r of getBake(x, z)) if (Math.hypot(x - r[1], z - r[3]) < 3.5) propHits++;
      for (const [ox, oz] of placed) if (Math.hypot(x - ox, z - oz) < 2.2) selfHits++;
      placed.push([x, z]);
      for (const [px, pz] of pts) {
        if (coverAt(px, pz) === 3) waterHits++;
        if (lms.some(l => inHeroLandmarkExclusion(l, px, pz, 2))) lmHits++;
        if (zones.some(p => pip(px, pz, p))) zoneHits++;
        for (let cx = Math.floor((px - 40) / 500); cx <= Math.floor((px + 40) / 500); cx++) {
          for (let cz = Math.floor((pz - 40) / 500); cz <= Math.floor((pz + 40) / 500); cz++) {
            const dec = getChunk(cx, cz);
            if (!dec) continue;
            for (const b of dec.buildings) {
              if (pip(px, pz, b.pts) || polyEdgeDist(px, pz, b.pts) < 0.75) bldgHits++;
            }
            for (const r of dec.roads) {
              const bridge = !!(r.flags & 1);
              if (r.c > 4 && !bridge) continue;
              const pad = r.w * 0.5 + (bridge ? 4.0 : 1.3);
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
assert.equal(propHits, 0, `existing prop overlaps=${propHits}`);
assert.equal(treeHits, 0, `procedural tree trunk overlaps=${treeHits}`);
assert.equal(slopeHits, 0, `steep slope violations (>0.06m)=${slopeHits}`);
assert.equal(floatHits, 0, `zero-skirt corner float violations=${floatHits}`);
assert.equal(selfHits, 0, `self-overlaps=${selfHits}`);

// ── 3. Live createRooftopProps runtime placement, obstacles, lowspec 0 DC & dispose() 0 GPU leaks ──
const scene = new THREE.Scene();
const coll = new ChunkCollider();
let low = false;
const originalFetch = globalThis.fetch;
let props;
try {
  globalThis.fetch = async url => {
    if (url.endsWith('.glb')) return new Response(fs.readFileSync(path.join(ROOT, 'public/models', url.split('/').at(-1))));
    if (url === 'data/rooftop-props-meta.json' || url === 'data/seoul-community-props.json') {
      return new Response(fs.readFileSync(path.join(ROOT, 'public', url)));
    }
    return Response.json([]);
  };
  props = createRooftopProps({
    scene, manifest: { origin: man.origin, zones: [] }, heightAt, coll, isLowSpec: () => low,
    streamer: { committedCount: 1, roadSegsAround: () => [], roadWaysAround: () => [] },
  });
  await props.readyPromise;
  const meshes = PROMOTED.map(p => scene.getObjectByName(p.file));
  for (let i = 0; i < PROMOTED.length; i++) assert.ok(meshes[i], `InstancedMesh ${PROMOTED[i].file} must exist`);

  // Check Yeouido Park (f, w, p), Yeouido Plaza (t, b), Namsan Trailhead (d)
  const checkSite = (id, keys) => {
    const site = community.find(s => s.id === id);
    assert.ok(site, `site ${id} missing`);
    props.update(1, { x: toX(site.c[1]), z: toZ(site.c[0]) }, 'night');
    for (const k of keys) {
      const p = PROMOTED.find(x => x.key === k);
      const m = scene.getObjectByName(p.file);
      assert.ok(m.count > 0 && m.visible, `${p.file} must render at ${id}`);
      const [la, lo] = site[k][0];
      assert.ok(coll.push({ x: toX(lo), z: toZ(la) }, 0.3, 0.5), `${p.file} obstacle must block movement at ${id}`);
    }
  };
  checkSite('yeouido-park', ['f', 'w', 'p']);
  checkSite('yeouido-plaza', ['t', 'b']);
  checkSite('namsan-trail', ['d']);

  // Low-spec mode must hide all 6 meshes (0 DC) and clear obstacles
  low = true;
  props.update(1, { x: toX(126.9222), z: toZ(37.5262) }, 'night');
  for (const m of meshes) assert.equal(m.visible, false, `lowspec hides ${m.name} (0 DC)`);
  assert.equal(coll.propObstacles, null, 'lowspec clears obstacles');

  // Dispose must release every tracked GPU resource exactly once (0 leaks)
  const disposed = new Map();
  const tracked = new Set([...meshes, ...meshes.map(m => m.geometry), meshes[0].material]);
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

console.log(`[PASS] Wave 16 promoted 6 local GLBs (${counts.f} fountains + ${counts.w} waist-twisters + ${counts.p} parallel-bars + ${counts.d} dust-stations + ${counts.b} bike-pumps + ${counts.t} phone-booths = ${totalAll} instances, 0 conflicts, 0 float, lowspec 0 DC, dispose 0 leaks)`);
