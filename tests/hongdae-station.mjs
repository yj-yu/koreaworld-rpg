import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { decodeChunk } from '../src/chunk-decode.js';

const bytes = path => readFileSync('public/' + path);
const chunk = decodeChunk(new Uint8Array(bytes('chunks/c_-10_2.bin')).buffer);
const origin = JSON.parse(bytes('chunks/manifest.json')).origin;
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkHongdaeLandmark({ id, name, enName, h, ptsLen, maxTris, maxBytes, minTopMargin }) {
  const matches = chunk.buildings.filter(b => Math.abs(b.h - h) < 0.2 && b.pts.length === ptsLen);
  assert.equal(matches.length, 1, `${id}: expected unique chunk footprint`);
  const fp = matches[0];
  const n = fp.pts.length / 2;
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += fp.pts[2 * i]; cz += fp.pts[2 * i + 1]; }
  cx /= n; cz /= n;

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.equal(asset.name, name);
  assert.equal(en[name], enName);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);
  assert.ok(asset.inline && asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === 0);
  assert.ok(Math.abs(asset.h - fp.h) < 0.2);
  assert.ok(Math.abs((asset.lon - origin.lon) * origin.kx - cx) < 0.02, `${id}: lon mismatch`);
  assert.ok(Math.abs((origin.lat - asset.lat) * origin.kz - cz) < 0.02, `${id}: lat mismatch`);

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.equal(manifest.attribution, 'KO-OP (yj-yu/koreaworld-rpg)');
  assert.deepEqual(manifest.files, [asset.glb]);

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(minY >= -0.05 && minY <= 0.05, `${id}: corner pilasters should ground at y=0 (got ${minY})`);
  assert.ok(maxY < fp.h - minTopMargin, `${id}: leave rooftop sign space visible`);
  return { id, triangles, bytes: glb.length };
}

const l7 = checkHongdaeLandmark({
  id: 'l7-hongdae', name: 'L7 홍대', enName: 'L7 Hongdae',
  h: 80.0, ptsLen: 20, maxTris: 3300, maxBytes: 217000, minTopMargin: -4
});
const lg = checkHongdaeLandmark({
  id: 'lg-palace-hongdae', name: 'LG 팰리스', enName: 'LG Palace',
  h: 71.9, ptsLen: 48, maxTris: 3950, maxBytes: 284000, minTopMargin: -4
});
// 양화로 양쪽의 두 건물은 서로 마주 본다. 전체 높이와 예산만 보면 층을 가로지르는 조명을 놓친다.
async function* streetTriangles(id, facing) {
  const doc = await new NodeIO().read(`public/models/heroes/${id}.glb`);
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const lit = prim.getMaterial().getEmissiveFactor().some(c => c > 0);
    const indices = prim.getIndices(), normals = prim.getAttribute('NORMAL'), pos = prim.getAttribute('POSITION');
    for (let i = 0; i < indices.getCount(); i += 3) {
      const [nx, , nz] = normals.getElement(indices.getScalar(i), []);
      if (nx * facing < .65 || nz * facing < .65) continue;
      const pts = [0, 1, 2].map(k => pos.getElement(indices.getScalar(i + k), []));
      const ys = pts.map(p => p[1]), bottom = Math.min(...ys), top = Math.max(...ys);
      const along = pts.map(([x, , z]) => x * nz - z * nx);
      const width = Math.max(...along) - Math.min(...along);
      yield { lit, along, width, bottom, top, pts };
    }
  }
}

async function checkL7Windows() {
  const bands = new Map(), windows = [], fins = new Set();
  for await (const { lit, along, width, bottom, top } of streetTriangles(l7.id, 1)) {
    if (!lit && width > 45 && bottom > 20 && bottom < 66 && top - bottom < 1) bands.set(bottom, top);
    if (!lit) continue;
    assert.ok(bottom >= 4.65, 'ground level shop doors remain open');
    if (bottom > 20 && bottom < 66) windows.push({ bottom, top });
    if (bottom > 66 && top - bottom > 2 && width < .5) fins.add(Math.min(...along));
  }
  const levels = [...bands.keys()].sort((a, b) => a - b);
  assert.equal(levels.length, 14, '13 room tiers between podium and lounge');
  const occupied = new Set();
  for (const { bottom, top } of windows) {
    const level = levels.findIndex((y, i) => bottom >= bands.get(y) && top <= levels[i + 1]);
    assert.ok(level >= 0, 'each lit window stays between two adjacent floor bands');
    occupied.add(level);
  }
  assert.equal(occupied.size, 13, 'all tiers represented at night');
  assert.ok(fins.size >= 12, 'individual light strips across the crown');
}

async function checkLgWindows() {
  const glass = new Map(), litWindows = [];
  // From the Yanghwa-ro wall's western end, the two 2F signs occupy
  // 15.31 to 21.73 m. The nearer channel rails sit 3 cm off the wall.
  const asset = meta.find(m => m.id === lg.id);
  const ox = (asset.lon - origin.lon) * origin.kx, oz = (origin.lat - asset.lat) * origin.kz;
  const w = Math.hypot(31.5, 29.6), u = 31.5 / w, v = -29.6 / w;
  let panels = 0;
  for await (const { lit, width, bottom, top, pts } of streetTriangles(lg.id, -1)) {
    if (bottom < 7.27 && top > 6.55) {
      const rel = pts.map(([x, , z]) => [x + ox + 4839.2, z + oz - 1155.5]);
      const offset = rel.map(([x, z]) => u * x + v * z);
      if (Math.min(...offset) < 21.73 && Math.max(...offset) > 15.31) {
        const depth = Math.max(...rel.map(([x, z]) => v * x - u * z));
        if (depth > 0) {
          panels++;
          assert.ok(depth < .028, 'LG Palace 2F glass covers the projecting sign rails');
        }
      }
    }
    if (bottom < 4.65) assert.ok(!lit && width < .8, 'only narrow piers at shop entrances');
    if (bottom < 12.5 || bottom >= 67) continue;
    if (!lit && width > 40) glass.set(bottom, top);
    if (lit) litWindows.push({ bottom, top });
  }
  const levels = [...glass.entries()].sort(([a], [b]) => a - b);
  assert.ok(panels >= 4, 'wall and glazing remain behind both signs');
  assert.equal(levels.length, 16, 'LG Palace should show one glass ribbon per office floor');
  const occupied = new Set();
  for (const { bottom, top } of litWindows) {
    const level = levels.findIndex(([low, high]) => bottom >= low && top <= high);
    assert.ok(level >= 0 && top - bottom < 3.4, 'lit offices stay inside a single glass ribbon');
    occupied.add(level);
  }
  assert.equal(occupied.size, 16, 'LG Palace lights reach all tiers including corner bays');
}
await checkLgWindows();
await checkL7Windows();
console.log('[PASS] Hongik Univ Station facades (L7 Hongdae, LG Palace)', l7, lg);
