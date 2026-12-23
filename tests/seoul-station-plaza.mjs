import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { decodeChunk, decodeTerrainOverview, decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { pointInPoly, sampleTri } from '../src/streamer.js';
import { planChunkSigns } from '../src/signs.js';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkedSquareFloors } from './helpers/seoul-square.mjs';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';

const bytes = path => readFileSync('public/' + path);
const chunk = decodeChunk(new Uint8Array(bytes('chunks/c_-1_2.bin')).buffer);
const origin = JSON.parse(bytes('chunks/manifest.json')).origin;
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkLandmark({ id, name, enName, h, ptsLen, maxTris, maxBytes, minTopMargin }) {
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

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  if (id === 'seoul-square') {
    const art = model.materials.find(m => m.emissiveTexture);
    assert.ok(art && art.pbrMetallicRoughness.baseColorTexture.index !== art.emissiveTexture.index,
      'daylight window detail and the night artwork must remain separate');
    const signs = JSON.parse(bytes('data/tower-names.json'));
    assert.ok(!signs.some(([x,z,,,,,,label]) => label === name && Math.hypot(x-cx,z-cz) < 45),
      'the generic rooftop sign would overlap the custom facade');
  }

  for (const node of model.nodes) for (const draw of model.meshes[node.mesh].primitives) {
    const a = model.accessors[draw.attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    const floor = yAt(a.min[1]);
    const checkedArcade = id === 'seoul-square' && testedFloors.some(h => Math.abs(floor-h) < .004);
    assert.ok(floor > 4.5 || checkedArcade, `${id}: leave storefronts visible`);
    assert.ok(yAt(a.max[1]) < fp.h - minTopMargin, `${id}: leave rooftop sign space visible`);
  }
  return { id, triangles, bytes: glb.length };
}

// The station-facing skin must sit outside the stock wall. A disconnected
// portico or a reversed facade can pass a triangle and bounding-box check.
async function checkPortico() {
  const { pts } = chunk.buildings.find(b => Math.abs(b.h - 105) < .2 && b.pts.length === 32);
  const ring = Array.from({ length: 16 }, (_, i) => new Vector3(pts[i*2], 0, pts[i*2+1]));
  const center = ring.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(ring.length);
  const along = ring[14].clone().sub(ring[0]).normalize();
  const out = new Vector3(-along.z, 0, along.x);
  const front = ring[0].clone().lerp(ring[14], .5).sub(center);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({ name: 'NoBrowser', loadTexture: async () => new Texture() }));
  const { scene } = await loader.parseAsync(Uint8Array.from(bytes('models/heroes/yonsei-severance.glb')).buffer, '');
  scene.updateMatrixWorld(true);
  const hit = (u, h) => new Raycaster(front.clone().addScaledVector(along, u)
    .addScaledVector(out, 12).setY(h), out.clone().negate()).intersectObject(scene)[0];
  for (const u of [-24, -12, 0, 12, 24]) {
    const pane = hit(u, 52);
    assert.ok(pane?.distance < 11.9 && pane.distance > 11.4, 'outside the chunk, within the curtain wall');
    const { map, emissiveMap } = pane.object.material;
    assert.ok(map && emissiveMap && map !== emissiveMap, 'separate glazing and occupied office windows');
    assert.ok(hit(u, 101)?.distance < 12, 'crown return');
  }
  for (const u of [-13.65, -8.19, -2.73, 2.73, 8.19, 13.65]) {
    assert.ok(hit(u, 5)?.distance < 8.5 && hit(u, 7)?.distance < 11, 'canopy and six column heads');
  }
  assert.ok(hit(0, 7)?.distance > 11, 'open transom between columns');

  // The four inferred labels used to need a 2 m gap, leaving a glass
  // strip above the silver lip. Its real name now faces the station only.
  const labels = JSON.parse(bytes('data/tower-names.json'));
  assert.ok(!labels.some(([x,z]) => Math.hypot(x-center.x,z-center.z) < 3));
  const { checkSeveranceRoof, checkSeveranceLettering } = await import('./helpers/severance-crown.mjs');
  checkSeveranceRoof(scene, center, pts);
  checkSeveranceLettering(bytes('models/heroes/yonsei-severance.glb'), hit, scene, center, ring);
}

// The glass lobby and its small bronze plaque belong to the base building,
// not the GLB. Exercise the same worker and sign placement as the game.
async function checkLobby() {
  const saved = { fetch, self: globalThis.self };
  try {
    globalThis.fetch = async p => p.endsWith('.json') ? Response.json(JSON.parse(bytes(p)))
      : new Response(null, { status: 404 });
    const { tables, bldgColors } = await loadWorkerData(p => p);
    const [entry, duplicate] = bldgColors.filter(row => row[13] >>> 20 === 3);
    assert.ok(entry && !duplicate && entry[12] === 4);
    const [x, z, radius2] = entry;
    const owns = b => {
      const mean = k => b.pts.reduce((s,p,i) => s + (i%2 === k ? p : 0), 0) * 2 / b.pts.length;
      return (mean(0)-x)**2 + (mean(1)-z)**2 < radius2;
    };
    const matches = chunk.buildings.filter(owns);
    assert.equal(matches.length, 1);
    const [{ pts, h }] = matches;
    assert.ok(h === 105 && pts.length === 32);
    const buf = p => Uint8Array.from(bytes('chunks/' + p + '.bin')).buffer;
    const overview = decodeTerrainOverview(buf('terrain_overview')), demBuf = buf('height_-1_1');
    const tile = decodeTerrainTile(demBuf), buffer = buf('c_-1_2');
    const ground = (a,b) => sampleTri(tile.heights,tile.n,tile.n,tile.x0,tile.z0,tile.cell,a,b,tile.cover);
    let built;
    globalThis.self = { postMessage(m) { built = m; } };
    await import('../src/chunk-worker.js');
    const build = rows => {
      self.onmessage({ data: { type:'init', tables, overview, roofPalette: ROOF_PALETTE, bldgColors:rows } });
      self.onmessage({ data: { type:'build', lod:'near', buffer, demBuf } });
      assert.equal(built.type, 'built', built.message);
      return built;
    };
    const before = build(bldgColors.filter(r => r !== entry)), after = build(bldgColors);
    for (const key of ['coll','shop','road','trees0Mats','trees1Mats']) {
      assert.ok(isDeepStrictEqual(before[key], after[key]), 'unexpected change to ' + key);
    }
    const { checkSeveranceLanding, checkSeveranceSills } = await import('./helpers/severance-crown.mjs');
    const office = meta.find(e => e.id === 'yonsei-severance');
    checkSeveranceLanding(after.coll, pts, worldStatic.landmarkDemY[office.id] + office.yOff);
    const trim = tables[20][3], added = after.det.idx.length - before.det.idx.length;
    assert.deepEqual(Object.keys(trim), ['14','15']);
    await checkSeveranceSills(after, trim, pts, ground, demBuf);
    assert.ok(added > 0 && added <= 174*3 && added === Object.values(trim).flat().length*6);
    const shops = JSON.parse(bytes('chunks/s_-1_2.json'));
    const placards = planChunkSigns(shops, { shop:after.shop, blds:after.coll,
      heightAt:ground, pip:pointInPoly, maxSigns:1200 });
    const [wall, t, half, , low, high, floor] = placards.find(p => p[8] === '연세세브란스빌딩');
    assert.equal(floor, 7, 'plaque remains on the original glass');
    assert.ok(Math.abs(wall[10]-26.667) < .01);
    const columns = [], pulls = [];
    for (const [edge, pieces] of Object.entries(trim)) {
      const i = 2*edge, j = (i+2)%32, len = Math.hypot(pts[j]-pts[i], pts[j+1]-pts[i+1]);
      for (const [u,d,y,w,height,depth] of pieces) {
        const along = len*u, center = (+edge === 14 ? 25.737 : -.93)-along;
        assert.ok(!depth && d > 0 && d < .15 && Math.min(along,len-along) >= w/2-.001);
        const bottom = ground(x,z)+y;
        if (+edge === 14 && Math.abs(along-t) < half+w/2 && bottom < high && bottom+height > low)
          assert.ok(d < .08, 'keep all relief behind the metal plaque');
        if (height > 4 && w > 1) columns.push(center);
        if (d > .12) pulls.push(center);
      }
    }
    for (const [i, col] of columns.sort((a,b) => b-a).entries()) assert.ok(Math.abs(col-(2.5-i)*5.46) < .01);
    assert.equal(columns.length, 6);
    for (const c of [-5.46,0,5.46]) assert.equal(pulls.filter(x => Math.abs(x-c)<.4).length, 2);
  } finally {
    Object.assign(globalThis, saved);
  }
}

const testedFloors = await checkedSquareFloors(chunk.buildings[97], meta.find(e => e.id === 'seoul-square'),
  worldStatic.landmarkDemY['seoul-square']);
const sq = checkLandmark({
  id: 'seoul-square', name: '서울스퀘어', enName: 'Seoul Square',
  h: 81.9, ptsLen: 74, maxTris: 4800, maxBytes: 100000, minTopMargin: -9.5
});
const ys = checkLandmark({
  id: 'yonsei-severance', name: '연세세브란스빌딩', enName: 'Yonsei Severance Building',
  h: 105.0, ptsLen: 32, maxTris: 2000, maxBytes: 28000, minTopMargin: .01
});
await checkPortico();
await checkLobby();
console.log('[PASS] Seoul Station Plaza facades (Seoul Square, Yonsei Severance)', sq, ys);
