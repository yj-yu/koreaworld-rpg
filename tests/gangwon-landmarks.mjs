// Every Gangwon site in scripts/regional-landmarks/gangwon has its own model, an honest manifest,
// a budget a phone can carry, and the same placement in the shared data files.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { getManifestOrigin } from '../scripts/lib/heritage-park-kit.mjs';

const dir = 'scripts/regional-landmarks/gangwon/';
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const only = process.argv.slice(2);
const world = json('public/data/world-static.json'), en = json('public/i18n/en.json');
const live = new Map(json('public/data/landmarks-meta.json').meta.map(m => [m.id, m]));
const heroes = new Map(world.heroLandmarks.map(h => [h.id, h]));
const O = getManifestOrigin();
const metres = (a, b) => Math.hypot((a.lon - b.lon) * O.kx, (a.lat - b.lat) * O.kz);
const entries = readdirSync(dir).filter(f => f.endsWith('.json')).sort().flatMap(f => json(dir + f).landmarks);
assert.equal(new Set(entries.map(e => e.hero.id)).size, entries.length, 'duplicate site');

for (const { hero, demY, meta, treeClear, i18n } of entries) {
  const { id } = hero;
  if (only.length ? !only.includes(id) : false) continue;
  assert.equal(meta.id, id);
  assert.equal(meta.glb, `models/heroes/${id}.glb`, `${id}: needs its own model`);
  assert.ok(hero.kr === 1 && hero.est === 1 && meta.approxDims, `${id}: mark estimates`);
  assert.ok(hero.lat > 37 && hero.lat < 38.62 && hero.lon > 127 && hero.lon < 129.45, `${id}: outside Gangwon`);
  assert.ok(Number.isFinite(demY) && Number.isFinite(meta.ry), id);
  const manifest = `contributions/assets/${id}.json`, doc = json(manifest);
  assert.deepEqual(checkManifest(manifest, doc).errors, [], manifest);
  assert.deepEqual([doc.origin, doc.files], [[hero.lon, hero.lat], [meta.glb]], `${id}: manifest placement`);

  const bytes = readFileSync('public/' + meta.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', id).errors, []);
  assert.equal((await validateBytes(new Uint8Array(bytes))).issues.numErrors, 0, id);
  assert.ok(stats.drawCalls <= 2, `${id}: ${stats.drawCalls} draws`);
  // Colours come from the vertices. A small palette and a painted picture or two (the court porch in Chuncheon, the ticket windows in Wonju) are allowed.
  assert.ok(stats.textures.length <= 2 && stats.textures.every(t => t.bytes <= 16 * 1024 && t.w <= 256 && t.h <= 256), `${id}: textures ${JSON.stringify(stats.textures)}`);
  assert.ok(stats.tris >= 900 && stats.tris <= 18000 && stats.bytes <= 700 * 1024, `${id}: ${stats.tris} triangles, ${stats.bytes} bytes`);
  const scale = meta.scale ?? 1;
  assert.ok(Math.abs(stats.max[1] * scale + (meta.yOff ?? 0) - hero.h) < .1, `${id}: height ${hero.h}, model ${stats.max[1] * scale + (meta.yOff ?? 0)}`);
  assert.ok(stats.min[1] * scale + (meta.yOff ?? 0) < -.4, `${id}: bury the base`);
  assert.ok(Array.isArray(meta.coll) && meta.coll.length, `${id}: collision`);
  for (const box of meta.coll) if (Array.isArray(box)) assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > stats.min[1] * scale + (meta.yOff ?? 0) // steps down a slope end below the anchor
    && box[0] > stats.min[0] - 1 && box[1] < stats.max[0] + 1 && box[2] > stats.min[2] - 1 && box[3] < stats.max[2] + 1, `${id}: collision box ${box}`);
  // Sites still on a shared archetype keep 250 m to their neighbours.
  for (const other of world.heroLandmarks) if (other.id !== id && live.get(other.id)?.glb?.includes('/shared-kr-'))
    assert.ok(metres(hero, other) >= 250, `${id}: ${metres(hero, other).toFixed()} m from ${other.id}`);

  for (const key of [hero.name, hero.gu]) assert.ok(i18n?.[key] || en[key], `${id}: English for ${key}`);
  if (process.env.PENDING) continue;
  assert.deepEqual(heroes.get(id), hero, `${id}: register the catalog again`);
  assert.deepEqual(live.get(id), JSON.parse(JSON.stringify(meta)), `${id}: register the catalog again`);
  assert.equal(world.landmarkDemY[id], demY);
  assert.ok(treeClear.length === 4 && existsSync('public/' + meta.glb));
}
console.log('[PASS] Gangwon landmarks:', entries.length, 'sites with their own model');
