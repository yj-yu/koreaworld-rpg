// Busan Tower, issue #106. Read only. Run after npm run build from the repo root.
// Screenshots and samples go to a fresh OS temp directory, never to public/.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';
import { inspectGlb } from '../validate-assets.mjs';
import { CHUNK_SIZE, TERRAIN_TILE_SIZE } from '../../src/chunk-decode.js';

const id = 'busan-tower';
const json = path => JSON.parse(readFileSync(path, 'utf8'));

// Production builds split large outlines by id and smaller ones by region.
export function collisionOutline(meta, read) {
  const coll = meta.coll ?? (meta.collG ? read(meta.collG)[meta.id] : meta.collF && read(meta.id));
  assert.ok(coll?.[1]?.pts?.length >= 3, 'Missing plaza outline');
  return coll;
}

// The first collision box is the shaft. Read the lowest vertices of the model,
// which are the buried foot of the plaza wall.
export async function towerPlan(root) {
  const world = json(join(root, 'data/world-static.json'));
  const hero = world.heroLandmarks.find(h => h.id === id);
  const meta = json(join(root, 'data/landmarks-meta.json')).meta.find(m => m.id === id);
  const coll = collisionOutline(meta, key => json(join(root, 'data/lm-coll', key + '.json')));
  const path = join(root, meta.glb);
  const { min, max, tris, bytes, drawCalls } = inspectGlb(readFileSync(path));
  const doc = await new NodeIO().registerExtensions([KHRMeshQuantization]).read(path);
  const rim = new Map();
  for (const node of doc.getRoot().listNodes().filter(n => n.getMesh())) {
    const world = new Matrix4().fromArray(node.getWorldMatrix());
    for (const prim of node.getMesh().listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      for (let i = 0; i < pos.getCount(); i++) {
        const { x, y, z } = new Vector3(...pos.getElement(i, [])).applyMatrix4(world);
        if (Math.abs(y - min[1]) < .001) rim.set([x, z].toString(), [x, z]);
      }
    }
  }
  assert.ok(rim.size >= 3);
  const [west, east, north, south, , angle] = coll[0];
  assert.equal(angle ?? meta.ry, meta.ry, 'Independent collision bearing needs a separate transform');
  return {
    id, lat: hero.lat, lon: hero.lon, height: hero.h, baked: world.landmarkDemY[id],
    plaza: coll[1].pts,
    exclusionRadius: hero.exclusionRadius, yOff: meta.yOff || 0, min, max, tris, bytes, drawCalls,
    points: [
      ['center', 0, 0], ['NW', west, north], ['NE', east, north], ['SE', east, south], ['SW', west, south],
      ...[...rim.values()].sort(([x, z], [a, b]) => Math.atan2(z, x) - Math.atan2(b, a))
        .map(([x, z], i) => ['base-' + i, x, z]),
    ],
  };
}

// Run in the game page. Use the rendered transform and the same collider as the
// player. A sampled obstruction is not proof that every route is blocked.
export function sampleSite({ plan, chunkSize, tileSize, g = globalThis.__game }) {
  const s = g.streamer, c = s.collider;
  const e = g.landmarks.get(plan.id), o = g.manifest.origin;
  const base = e.nearGroup;
  const checked = new Map();
  function sample(label, dx, dz) {
    const p = base.localToWorld(new g.THREE.Vector3(dx, plan.min[1], dz));
    const { x, y, z } = p;
    const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize);
    if (!s.hasTerrainAt(x, z)) throw Error('Terrain missing at ' + label);
    if (!s.isChunkLoaded(Math.floor(x / chunkSize), Math.floor(z / chunkSize))) throw Error('Chunk missing at ' + label);
    checked.set([tx, tz].join(','), s.korea.demMissed(tx, tz));
    const ground = g.heightAt(x, z);
    if (![x, y, z, ground].every(Number.isFinite)) throw Error('Invalid sample at ' + label);
    const roof = c.roofAt(x, z, Infinity);
    const row = {
      label, lon: o.lon + x / o.kx, lat: o.lat - z / o.kz, x, z, ground,
      terrain: s.terrainHeightAt(x, z), base: y, gap: y - ground,
      roof: Number.isFinite(roof) ? roof : null,
    };
    if (label === 'center' && c.lastRoof) {
      const b = c.lastRoof;
      row.roofOutline = Array.from(b.pts, (v, i) => v - (i % 2 ? z : x));
      // The circular exemption in korea-stream.js uses the arithmetic
      // mean of footprint vertices, which can miss an off-centre overlap.
      let dx = 0, dz = 0;
      for (let i = 0; i < row.roofOutline.length; i += 2) {
        dx += row.roofOutline[i];
        dz += row.roofOutline[i + 1];
      }
      row.roofVertexMeanDistance = Math.hypot(dx, dz) * 2 / row.roofOutline.length;
    }
    return row;
  }
  const points = plan.points.map(a => sample(...a));
  // Preserve the original distance grid for comparisons. A blocked probe
  // touching the tower's own plaza cannot establish an external obstruction.
  const radius = .4;
  const outline = plan.plaza.map(([x, z]) => base.localToWorld(new g.THREE.Vector3(x, 0, z)));
  function touchesPlaza(x, z) {
    let inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[j], b = outline[i], dx = b.x - a.x, dz = b.z - a.z;
      const len2 = dx * dx + dz * dz;
      if (!len2) continue;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2));
      if (Math.hypot(x - a.x - t * dx, z - a.z - t * dz) <= radius) return true;
      if ((a.z > z) !== (b.z > z) && x < a.x + (z - a.z) * dx / dz) inside = !inside;
    }
    return inside;
  }
  const approaches = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map((bearing, i) => {
    const a = i * Math.PI / 4, blocked = [], plaza = [], blockedOutside = [];
    for (let d = 16; d <= 52; d++) {
      const x = e.x + d * Math.sin(a), z = e.z - d * Math.cos(a);
      const y = g.heightAt(x, z), p = new g.THREE.Vector3(x, y, z);
      const own = touchesPlaza(x, z);
      if (own) plaza.push(d);
      if (c.push(p, radius, y + .5)) {
        blocked.push(d);
        if (!own) blockedOutside.push(d);
      }
    }
    return { bearing, blocked, plaza, blockedOutside };
  });
  return {
    eyePosition: g.camera.position.toArray(), bearingY: base.rotation.y,
    collisionTops: e.footprints.map(f => f.top), tilesMissed: Object.fromEntries(checked),
    overview: s.korea.macroHeightAt(e.x, e.z), points, approaches,
  };
}

export function contactRange(points) {
  const rim = points.filter(p => p.label.startsWith('base-'));
  assert.ok(rim.length >= 3 && rim.every(p => Number.isFinite(p.gap)), 'Incomplete base ring');
  return { min: Math.min(...rim.map(p => p.gap)), max: Math.max(...rim.map(p => p.gap)) };
}

async function main() {
  const root = resolve('dist'), plan = await towerPlan(root);
  const out = mkdtempSync(join(tmpdir(), 'busan-tower-'));
  const { chromium } = await import('playwright');
  const { preview } = await import('vite');
  const server = await preview({ configFile: false, build: { outDir: root }, preview: { host: '127.0.0.1', port: 0 } });
  let browser;
  try {
    browser = await chromium.launch(process.env.UI_BROWSER_CHANNEL ? { channel: process.env.UI_BROWSER_CHANNEL } : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' });
    const errors = [], dem = new Set(), shots = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('response', r => {
      const m = new URL(r.url()).pathname.match(/\/terrarium\/(14\/\d+\/\d+)\.png$/);
      if (m && r.ok()) dem.add(m[1]);
    });
    await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
    const url = new URL(server.resolvedUrls.local[0]);
    url.search = new URLSearchParams({ server: 'off', lat: plan.lat, lon: plan.lon });
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block', null, { timeout: 60000 });
    await page.evaluate(() => window.__game.renderer.setPixelRatio(.4));
    await page.click('#start');
    await page.waitForFunction(() => window.__game.worldFrames >= 2 && getComputedStyle(document.getElementById('loading')).display === 'none', null, { timeout: 180000 });
    await page.evaluate(() => window.__game.renderer.domElement.setAttribute('data-world-view', ''));
    await page.addStyleTag({ content: 'body * {visibility:hidden !important} canvas[data-world-view] {visibility:visible !important}' });
    for (const [name, east, south, eye, pitch] of [['plaza', 53, 76, 1.7, 24], ['overview', 100, 135, 174, -39], ['north', -15, -53, 1.7, 36]]) {
      const camera = await page.evaluate(async ({ plan, east, south, eye, pitch }) => {
        const g = window.__game, o = g.manifest.origin;
        const result = await g.shot(plan.lat - south / o.kz, plan.lon + east / o.kx, Math.atan2(-east, south) * 180 / Math.PI, eye, pitch, 76, 0);
        await g.settleScene(6000);
        return result;
      }, { plan, east, south, eye, pitch });
      await page.waitForFunction(id => {
        const e = window.__game.landmarks.get(id);
        return e?.demSynced && e.nearGroup.visible && e.nearGroup.children.length;
      }, id, { timeout: 60000 });
      await page.evaluate(() => {
        window.__game.renderer.setPixelRatio(1);
        return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))));
      });
      assert.ok(camera && !camera.insideBuilding, 'Invalid camera at ' + name);
      const site = await page.evaluate(sampleSite, { plan, chunkSize: CHUNK_SIZE, tileSize: TERRAIN_TILE_SIZE });
      const range = contactRange(site.points);
      shots.push({ name, camera, ...site, range });
      await page.screenshot({ path: join(out, name + '.png') });
      await page.evaluate(() => window.__game.renderer.setPixelRatio(.4));
      console.log(name, 'center', site.points[0].ground, 'roof', site.points[0].roof, 'base minus terrain', range);
    }
    const report = { capturedAt: new Date().toISOString(), plan, shots, zoom14: [...dem].sort(), errors };
    writeFileSync(join(out, 'samples.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(out);
    assert.deepEqual(errors, []);
    if (!dem.size || shots.some(s => Object.values(s.tilesMissed).some(Boolean))) {
      console.warn('DEM coverage incomplete. Treat heights as possible fallbacks.');
    }
  } finally {
    await browser?.close();
    await server.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) await main();
