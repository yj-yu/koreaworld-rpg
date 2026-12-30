// Seoul 5 Mountains Granite Outcrop PBR & Timber Viewing Deck verification suite
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { decodeTerrainTile, decodeChunk } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import '../scripts/lib/world-static.mjs';
import { MOUNTAIN_DECKS, createMountainDecks } from '../src/props/mountain-decks.js';

const toAB = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

// 1) Granite Outcrop PBR shader contract in public/data/streamer-shaders.json
{
  const sh = JSON.parse(fs.readFileSync('public/data/streamer-shaders.json', 'utf8'));
  assert.ok(Array.isArray(sh.terrain) && sh.terrain.length === 7, 'four terrain sections, the screen reflection mask, the forest crowns and their light');
  const [t0, t1, t2, t3, mask] = sh.terrain;
  assert.match(mask, /if\(uTrace>\.5\)gl_FragColor\.a=1\.-clamp\(\.61\*wM\*\(1\.-\.8\*seaK\),0\.,\.94\);/, 'water trace mask only when enabled');
  assert.doesNotMatch(mask, /totalEmissiveRadiance/);
  assert.match(t0, /uniform float uNight,uWet,uSnow;/, 'R15 uniforms preserved');
  assert.match(t1, /gAlt=S\(65\.,118\.,vTrW\.y\)/, 'urban elevation <65m guard present');
  assert.match(t1, /1\.-S\(\.91,\.94,tN\.y\)/, 'flat slope >0.94 guard present');
  assert.match(t1, /gRn=S\(/, 'vertical water-runoff streaks present');
  assert.match(t1, /gJn=\(1\.-S\(/, 'horizontal jointing crevices present');
  assert.match(t1, /gMs=S\(/, 'soil-rock moss/pine-needle collar present');
  assert.match(t1, /trSn=uSnow\*\(1\.-w0\)/, 'R15 snow hook preserved');
  assert.match(t1, /gLdg=/, 'horizontal ledge snow catch present');
  // The old 35 cm height difference left a moving grid on steep slopes.
  // Joints and grains now share the visible relief. The normal correction
  // is bounded, shrinks under snow and uses derivatives outside branches.
  assert.match(t0, /mod\(cell\.xyx,1024\.\)/, 'granite hash wraps with the terrain anchor');
  assert.match(t1, /ridgeNoise\(fineRock.*1\.-S\(\.04,\.17,gPx\)/, 'filter fine grains in the distance');
  assert.ok(t3.indexOf('dFdx(relief)') >= 0 && t3.indexOf('dFdx(relief)') < t3.indexOf('if(wM'), 'differentiate before water and rock branches');
  assert.match(t3, /max\(abs\(area\),1e-8\)/, 'guard against edge-on fragments');
  assert.match(t3, /inversesqrt\(1\.\+16\.\*dot\(grad,grad\)\).*1\.-\.76\*trSn/, 'limit relief to 0.25, or 0.06 under snow');
  assert.doesNotMatch(t3, /gStep|gh=trH2L|1\.15,max\(tRk,gM\)/, 'no second layer of gridded granite normal offsets');
  // Terrain may only dim the night fill (totalEmissiveRadiance*=...), never add or assign glow.
  assert.doesNotMatch(t1 + t2 + t3, /totalEmissiveRadiance\s*(\+=|-=|=(?!=))/, 'zero terrain night-glow leak');
  for (const m of (t1 + t2 + t3).matchAll(/totalEmissiveRadiance\*=([^;]+);/g)) assert.match(m[1], /^1\.-\.?\d*\*/, 'terrain emissive change must be a dimming factor 1.-k*x');
  assert.match(t2, /gRg=clamp\(/, 'directional granite roughness modulation present');
  assert.match(t2, /\.68,\.92/, 'granite roughness stays within 0.68..0.92');
  assert.match(t3, /normal=normalize\(mix\(normal/, 'terrain normal perturbation preserved');
  console.log('[PASS] R21 Granite Outcrop PBR shader contract (urban <65m/flat >0.94 clean, 0 night glow leak)');
}

// 2) GLB integrity, budget of a big prop's standard version (<= 64 KiB, <= 3,000 tris, design-principle/static-assets), -4.5m stilts & LED color isolation
const glbPath = 'public/models/seoul-mountain-deck.glb';
const glbBuf = fs.readFileSync(glbPath);
assert.ok(glbBuf.byteLength <= 64 * 1024, `GLB size ${glbBuf.byteLength} exceeds 64 KiB`);
assert.equal(new DataView(toAB(glbBuf)).getUint32(0, true), 0x46546c67, 'valid GLB magic');

const parseDeckGlb = () => new Promise((res, rej) => new GLTFLoader().parse(toAB(glbBuf), '', res, rej));
{
  const gltf = await parseDeckGlb();
  gltf.scene.updateMatrixWorld(true);
  let meshCount = 0, tris = 0, ledVerts = 0, maxNonLedRB = 0;
  let bb = null;
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    meshCount++;
    const g = o.geometry;
    tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    assert.ok(g.attributes.position && g.attributes.normal && g.attributes.color, 'position/normal/COLOR_0 required');
    const src = g.attributes.position, v = new THREE.Vector3();
    bb = new THREE.Box3();
    for (let i = 0; i < src.count; i++) bb.expandByPoint(v.fromBufferAttribute(src, i).applyMatrix4(o.matrixWorld));
    const col = g.attributes.color;
    for (let i = 0; i < col.count; i++) {
      const r = col.getX(i), b = col.getZ(i), rb = r - b;
      if (r > 0.85 && rb > 0.75) ledVerts++;
      else if (rb > maxNonLedRB) maxNonLedRB = rb;
    }
    g.dispose();
  });
  assert.equal(meshCount, 1, 'single merged mesh for <= 1 DC');
  assert.ok(tris > 100 && tris <= 3000, `tri count ${tris} must be in (100, 3000]`);
  assert.ok(bb.min.y <= -4.45, `cantilevered stilts must extend <= -4.45m, got ${bb.min.y.toFixed(3)}`);
  assert.ok(bb.max.y >= 2.2, `signpost height must reach >= 2.2m, got ${bb.max.y.toFixed(3)}`);
  assert.ok(ledVerts >= 32, `solar step LED vertices missing (${ledVerts})`);
  assert.ok(maxNonLedRB < 0.35, `non-LED vertex R-B=${maxNonLedRB.toFixed(3)} too close to LED mask`);
  console.log(`[PASS] R21 GLB integrity: ${glbBuf.byteLength} B (${(glbBuf.byteLength / 1024).toFixed(1)} KiB <= 64 KiB), ${tris} tris (<= 3,000), stilts minY=${bb.min.y.toFixed(2)}m, maxY=${bb.max.y.toFixed(2)}m, LEDs=${ledVerts}v (maxNonLedRB=${maxNonLedRB.toFixed(3)})`);
}

// 3) 5-Mountain coverage, HDEM grounding & 0 building/road/landmark overlap audit
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const { lat, lon, kx, kz } = manifest.origin;
const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));

const tileCache = new Map();
function sampleHdem(x, z) {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = `${tx}_${tz}`;
  let t = tileCache.get(k);
  if (t === undefined) {
    const p = `public/chunks/height_${tx}_${tz}.bin`;
    t = fs.existsSync(p) ? decodeTerrainTile(toAB(fs.readFileSync(p))) : null;
    tileCache.set(k, t);
  }
  if (!t) return null;
  const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell;
  const ix = Math.floor(fx), iz = Math.floor(fz);
  if (ix < 0 || iz < 0 || ix >= t.n - 1 || iz >= t.n - 1) return null;
  const u = fx - ix, v = fz - iz;
  const i00 = iz * t.n + ix, i10 = i00 + 1, i01 = i00 + t.n, i11 = i01 + 1;
  const h = (t.heights[i00] * (1 - u) + t.heights[i10] * u) * (1 - v) + (t.heights[i01] * (1 - u) + t.heights[i11] * u) * v;
  const cov = t.cover[Math.round(fz) * t.n + Math.round(fx)];
  return { h, cov };
}
const heightAt = (x, z) => sampleHdem(x, z)?.h ?? 0;

const chunkCache = new Map();
function getChunk(tx, tz) {
  const k = `${tx}_${tz}`;
  if (chunkCache.has(k)) return chunkCache.get(k);
  const p = `public/chunks/c_${tx}_${tz}.bin`;
  const d = fs.existsSync(p) ? decodeChunk(toAB(fs.readFileSync(p))) : null;
  chunkCache.set(k, d);
  return d;
}
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
}

{
  assert.ok(MOUNTAIN_DECKS.length >= 10 && MOUNTAIN_DECKS.length <= 15, `expected 10..15 decks, got ${MOUNTAIN_DECKS.length}`);
  const mtns = new Set(MOUNTAIN_DECKS.map(r => r[0]));
  for (let m = 0; m < 5; m++) assert.ok(mtns.has(m), `mountain ${m} missing from MOUNTAIN_DECKS`);

  let minBldgAll = Infinity, minRoadAll = Infinity, minStiltEmbed = Infinity;
  for (const [mtn, la, lo, yaw] of MOUNTAIN_DECKS) {
    const x = toX(lo), z = toZ(la);
    const s = sampleHdem(x, z);
    assert.ok(s && s.cov !== 3 && s.h > 120, `site (${la},${lo}) must sit on mountain HDEM >120m non-water`);
    for (const l of lms) assert.ok(!inHeroLandmarkExclusion(l, x, z, 12), `site (${la},${lo}) overlaps hero landmark ${l.id}`);

    const ctx = Math.floor(x / 500), ctz = Math.floor(z / 500);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const ch = getChunk(ctx + dx, ctz + dz);
        if (!ch) continue;
        for (const b of ch.buildings) {
          const pts = b.pts, n = pts.length >> 1;
          let inside = false, bd = Infinity;
          for (let i = 0, j = n - 1; i < n; j = i++) {
            const xi = pts[i * 2], zi = pts[i * 2 + 1], xj = pts[j * 2], zj = pts[j * 2 + 1];
            if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
            bd = Math.min(bd, segDist(x, z, xi, zi, xj, zj));
          }
          if (inside) bd = 0;
          if (bd < minBldgAll) minBldgAll = bd;
          assert.ok(bd >= 10, `site (${la},${lo}) too close to building (${bd.toFixed(1)}m)`);
        }
        for (const r of ch.roads) {
          const pts = r.pts, hw = (r.w || 4) * 0.5;
          for (let i = 0; i < pts.length - 2; i += 2) {
            const rd = segDist(x, z, pts[i], pts[i + 1], pts[i + 2], pts[i + 3]) - hw;
            if (rd < minRoadAll) minRoadAll = rd;
            assert.ok(rd >= 8, `site (${la},${lo}) too close to road (${rd.toFixed(1)}m)`);
          }
        }
      }
    }

    // Verify deck top clears uphill terrain AND all 4 stilts (-4.5m) embed below downhill terrain (0 floating!)
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    let deckY = s.h;
    for (const lx of [-2.0, 0, 2.0]) {
      const h = heightAt(x + lx * cy - 1.75 * sy, z - lx * sy - 1.75 * cy);
      if (h > deckY) deckY = h;
    }
    deckY += 0.10;
    for (const [lx, lz] of [[-1.85, 1.52], [1.85, 1.52], [-1.85, -1.18], [1.85, -1.18]]) {
      const wx = x + lx * cy + lz * sy, wz = z - lx * sy + lz * cy;
      const gH = heightAt(wx, wz);
      const embed = gH - (deckY - 4.50);
      if (embed < minStiltEmbed) minStiltEmbed = embed;
      assert.ok(embed >= 0.5, `stilt floating at (${la},${lo}) corner (${lx},${lz}): embed=${embed.toFixed(2)}m`);
    }
  }
  console.log(`[PASS] R21 5-Mountain HDEM & 0-overlap audit: ${MOUNTAIN_DECKS.length} sites across 5 mountains, minBldg=${minBldgAll.toFixed(1)}m, minRoad=${minRoadAll.toFixed(1)}m, minStiltEmbed=${minStiltEmbed.toFixed(2)}m (>0.5m)`);
}

// 4) Runtime instancer: desktop <= 1 DC, lowspec 0 DC, TOD uNight hook, dispose() 0 leaks
{
  const scene = new THREE.Scene();
  let low = false;
  const decks = createMountainDecks({
    scene,
    manifest,
    heightAt,
    streamer: { committedCount: 1, terrainLoaded: 4, stats: () => ({ terrainLoaded: 4 }) },
    isLowSpec: () => low,
    loadGlb: parseDeckGlb,
  });
  await decks.readyPromise;
  assert.ok(decks.mesh && decks.mesh.isInstancedMesh, 'single InstancedMesh created');
  assert.equal(scene.children.length, 1, '1 scene child (<= 1 DC)');

  // Test shader compilation hook & TOD uNight updates
  const fakeShader = {
    uniforms: {},
    fragmentShader: '#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>',
  };
  decks.mesh.material.onBeforeCompile(fakeShader);
  assert.ok('uNight' in fakeShader.uniforms, 'uNight uniform bound');
  assert.match(fakeShader.fragmentShader, /mLed=smoothstep/);
  assert.match(fakeShader.fragmentShader, /diffuseColor\.rgb=mix\(diffuseColor\.rgb/);

  // Near Inwangsan (desktop -> visible)
  const inwang = decks.sites[12];
  decks.update(0.1, { x: inwang.x, z: inwang.z }, 'noon');
  assert.equal(decks.mesh.visible, true, 'visible near mountain on desktop');
  assert.ok(decks.count >= 3, `expected >=3 decks near Inwangsan, got ${decks.count}`);
  assert.equal(fakeShader.uniforms.uNight.value, 0, 'uNight=0 at noon');

  decks.update(0.1, { x: inwang.x, z: inwang.z }, 'sunset');
  assert.equal(fakeShader.uniforms.uNight.value, 0.55, 'uNight=0.55 at sunset');

  decks.update(0.1, { x: inwang.x, z: inwang.z }, 'night');
  assert.equal(fakeShader.uniforms.uNight.value, 1, 'uNight=1 at night');

  // Lowspec / mobile -> hidden (0 DC!)
  low = true;
  decks.update(0.1, { x: inwang.x, z: inwang.z }, 'night');
  assert.equal(decks.mesh.visible, false, 'hidden on lowspec (0 DC)');
  assert.equal(decks.count, 0, 'count=0 when lowspec');

  // Far away in flat west Seoul -> hidden after initial warm render (0 DC!)
  low = false;
  decks.mesh.onBeforeRender?.();
  decks.update(0.1, { x: -16000, z: 1000 }, 'noon');
  assert.equal(decks.mesh.visible, false, 'hidden far from mountains (0 DC)');

  // Dispose -> 0 leaks
  let geoDisposed = 0, matDisposed = 0;
  decks.mesh.geometry.addEventListener('dispose', () => geoDisposed++);
  decks.mesh.material.addEventListener('dispose', () => matDisposed++);
  decks.dispose();
  decks.dispose(); // idempotent
  assert.equal(scene.children.length, 0, 'scene empty after dispose');
  assert.equal(decks.mesh, null, 'mesh reference cleared');
  assert.equal(geoDisposed, 1, 'geometry disposed exactly once');
  assert.equal(matDisposed, 1, 'material disposed exactly once');
  console.log('[PASS] R21 runtime instancer: desktop <= 1 DC, lowspec 0 DC, TOD uNight synced, dispose() 0 leaks');
}
