// Exercise the real regional streamer twice, with and without the seven replacements.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Scene } from 'three';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { sharedOnly } from '../scripts/lib/bespoke-sites.mjs';
import { WORLD_STATIC as world } from '../scripts/lib/world-static.mjs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { setSeoulHeroLandmarks, heroLandmarkHitsBuilding } from '../src/districts.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';

const read = path => JSON.parse(fs.readFileSync(path));
const catalog = read('scripts/regional-landmarks/reusable/services.json');
const manifest = read('public/chunks/manifest.json'), o = manifest.origin;
const { meta } = read('public/data/landmarks-meta.json'), en = read('public/i18n/en.json');
const { circles } = read('public/data/landmark-tree-clear.json');
const xOf = lon => (lon - o.lon) * o.kx, zOf = lat => (o.lat - lat) * o.kz;
// Sites with their own model are checked by tests/leveled-landmarks.mjs.
const own = Object.values(catalog.own || {});
const ids = new Set(catalog.landmarks.map(e => e.hero.id));
assert.equal(ids.size + own.length, 7);
assert.equal(catalog.landmarks.length, ids.size);
assert.equal(catalog.archetypes.length, 2);
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const bounds = new Map();
for (const [type, count] of [['police', 4], ['fire', 3]]) {
  const a = catalog.archetypes.find(m => m.id === 'shared-kr-' + type + '-station');
  assert.ok(a, type);
  assert.equal(catalog.landmarks.filter(e => e.meta.glb === a.glb).length + own.filter(v => v === type).length, count);
  const data = fs.readFileSync('public/' + a.glb);
  const root = (await io.readBinary(data)).getRoot();
  const prims = root.listNodes().flatMap(n => n.getMesh()?.listPrimitives() || []);
  assert.equal(data.length, a.bytes);
  assert.equal(prims.length, a.drawCalls);
  assert.equal(prims.reduce((n, p) => n + p.getIndices().getCount() / 3, 0), a.triangles);
  assert.ok(a.bytes <= 400000 && a.drawCalls <= 3 && a.triangles <= 10000, a.id);
  assert.equal(root.listTextures().length, 0);
  const box = getBounds(root.listScenes()[0]);
  assert.ok(Math.abs(box.max[1] - a.baseHeight) < .01 && box.min[1] < 0, a.id);
  bounds.set(a.glb, box);
}

// Clip a road segment against the expanded footprint, including crossings
// whose endpoints both lie outside it. The model coordinates are in metres.
function crosses(a, b, min, max, margin) {
  let start = 0, end = 1;
  for (let i = 0; i < 2; i++) {
    const d = b[i] - a[i], lo = min[i] - margin, hi = max[i] + margin;
    if (!d) {
      if (a[i] < lo || a[i] > hi) return false;
    } else {
      const u = (lo - a[i]) / d, v = (hi - a[i]) / d;
      start = Math.max(start, Math.min(u, v));
      end = Math.min(end, Math.max(u, v));
      if (start > end) return false;
    }
  }
  return true;
}

async function snapshot(heroes) {
  // Exclusions are cached on the first chunk build, so use a fresh streamer per run.
  setSeoulHeroLandmarks(heroes);
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  const out = new Map();
  for (const { hero: h } of catalog.landmarks) {
    const x = xOf(h.lon), z = zOf(h.lat), tile = v => Math.floor(v / CHUNK_SIZE);
    const buildings = [], roads = [];
    for (let i = tile(x - 65); i <= tile(x + 65); i++) for (let j = tile(z - 65); j <= tile(z + 65); j++) {
      const chunk = decodeChunk((await kr.buildChunk(i, j)).raw);
      buildings.push(...chunk.buildings);
      roads.push(...chunk.roads);
    }
    out.set(h.id, { buildings, roads });
  }
  return out;
}

function verify(e, before, after, entry) {
  const { hero: h, jumpSpot: pin, meta: m } = e, id = h.id;
  assert.deepEqual(world.heroLandmarks.filter(l => l.id === id || l.name === h.name), [h]);
  assert.deepEqual(meta.filter(l => l.id === id), [m]);
  assert.deepEqual(world.jumpSpots.filter(p => p[0] === h.name), [pin]);
  assert.equal(world.landmarkDemY[id], e.demY);
  assert.ok(circles.some(c => c.every((v, i) => v === e.treeClear[i])), id + ' tree clearance');
  assert.ok(en[h.name] && en[h.name] === catalog.i18n[h.name] && h.kr && h.est);
  assert.ok(!m.far && m.approxFacade && m.approxDims && m.scale > 0, id);
  const { min, max } = bounds.get(m.glb);
  assert.ok(Math.abs(max[1] * m.scale - h.h) < .02, id);
  const { x, z, footprints } = entry;
  assert.ok(footprints.some(b => pointInPoly(x, z, b.pts)), id + ' centre collision');
  // Compare the surviving buildings in full, including geometry and roof flags.
  const removed = before.buildings.filter(b => pointInPoly(x, z, b.pts));
  assert.equal(removed.length, 1, id + ' replaced building');
  assert.deepEqual(after.buildings, before.buildings.filter(b => b !== removed[0]), id + ' neighbourhood');
  assert.deepEqual(after.roads, before.roads, id + ' roads');

  const px = xOf(pin[2]), pz = zOf(pin[3]), yaw = pin[4];
  assert.ok(Math.cos(Math.atan2(px - x, pz - z) - yaw) > .99995, id + ' view');
  assert.ok(Math.cos(yaw - m.ry) > .99995 && Math.hypot(px - x, pz - z) < 30, id + ' front');
  const cs = Math.cos(m.ry), sn = Math.sin(m.ry);
  const local = (u, v) => [(u - x) * cs - (v - z) * sn, (u - x) * sn + (v - z) * cs];
  const lo = [min[0] * m.scale, min[2] * m.scale], hi = [max[0] * m.scale, max[2] * m.scale];
  const pinPos = local(px, pz);
  // A second rotation of the already oriented collision polygons can leave
  // invisible barriers outside the facade. Keep the collision fit within 12 cm.
  for (const { pts } of footprints) for (let i = 0; i < pts.length; i += 2) {
    const pt = local(pts[i], pts[i + 1]);
    assert.ok(pt.every((v, k) => lo[k] - .12 <= v && v <= hi[k] + .12), id + ' collision outside model');
  }
  const corners = [[min[0], min[2]], [max[0], min[2]], [max[0], max[2]], [min[0], max[2]]];
  const poly = new Float64Array(corners.flatMap(([u, v]) => [
    x + (cs * u + sn * v) * m.scale, z + (cs * v - sn * u) * m.scale
  ]));
  const collider = new ChunkCollider();
  collider.extra = [...footprints];
  for (const { pts } of after.buildings) {
    assert.ok(!heroLandmarkHitsBuilding({ poly }, pts, pts[0], pts[1]), id + ' overlaps a neighbour');
    const xs = pts.filter((v, i) => !(i % 2)), zs = pts.filter((v, i) => i % 2);
    collider.extra.push({ pts, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), top: Infinity });
  }
  for (const { pts, w } of after.roads) for (let i = 2; i < pts.length; i += 2) {
    const a = local(pts[i - 2], pts[i - 1]), b = local(pts[i], pts[i + 1]);
    assert.ok(!crosses(a, b, lo, hi, w / 2), id + ' building over road');
    assert.ok(!crosses(a, b, pinPos, pinPos, w / 2 + 2), id + ' arrival on road');
  }
  // Probe with the player radius, from the arrival point and along four walking directions.
  for (let k = 0; k < 4; k++) {
    const angle = yaw + k * Math.PI / 2;
    for (let j = 0; j <= 28; j++) {
      const point = { x: px - Math.sin(angle) * j / 5, z: pz - Math.cos(angle) * j / 5 };
      const start = { ...point };
      collider.push(point, .35, e.demY + .5);
      assert.deepEqual(point, start, id + ' obstructed arrival');
    }
  }
}

const priorFetch = globalThis.fetch, priorDocument = globalThis.document;
try {
  globalThis.fetch = async url => {
    const file = 'public' + new URL(url, 'https://local.invalid/').pathname;
    return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response(null, { status: 404 });
  };
  const before = await snapshot(world.heroLandmarks.filter(h => !ids.has(h.id)));
  const after = await snapshot(world.heroLandmarks);
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  globalThis.document = { createElement: () => ({ getContext: () => ({
    fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
  }) }) };
  const lm = createLandmarkManager({ scene: new Scene(), nearScale: () => .5 });
  for (const e of sharedOnly(catalog.landmarks)) {
    const id = e.hero.id;
    verify(e, before.get(id), after.get(id), lm.entries.find(l => l.id === id));
  }
  console.log('Regional services: 2 shared models, ' + catalog.landmarks.length + ' single-building replacements, ' + catalog.landmarks.length * 4 + ' walking directions OK');
} finally {
  setSeoulHeroLandmarks(world.heroLandmarks);
  globalThis.document = priorDocument;
  globalThis.fetch = priorFetch;
}
