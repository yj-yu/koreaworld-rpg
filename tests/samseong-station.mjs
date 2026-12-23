import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { validateBytes } from 'gltf-validator';
import { Raycaster, Scene, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const bytes = path => readFileSync('public/' + path);
const origin = JSON.parse(bytes('chunks/manifest.json')).origin;
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkLandmark({ id, name, enName, chunkPath, h, ptsLen, maxTris, maxBytes, minTopMargin }) {
  const chunk = decodeChunk(new Uint8Array(bytes(chunkPath)).buffer);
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
  assert.ok(asset.inline && asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === (id === 'park-hyatt-seoul' ? 1 : 0));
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

  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    assert.ok(yAt(a.min[1]) > 4.5, `${id}: leave storefronts visible`);
    // The hotel grille shares the metal mesh. Check its actual triangles
    // separately below and retain the 2 m rule on every body triangle.
    if (id === 'park-hyatt-seoul' && node.name.endsWith('_panel')) assert.ok(yAt(a.max[1]) < 107.16);
    else assert.ok(yAt(a.max[1]) < fp.h - minTopMargin, `${id}: leave rooftop sign space visible`);
  }
  return { id, triangles, bytes: glb.length };
}

const glass = checkLandmark({
  id: 'glass-tower', name: '글라스타워', enName: 'Glass Tower',
  chunkPath: 'chunks/c_14_12.bin', h: 138.0, ptsLen: 158, maxTris: 7000, maxBytes: 64000, minTopMargin: -3.2
});
const hyatt = checkLandmark({
  id: 'park-hyatt-seoul', name: '파크 하얏트 서울', enName: 'Park Hyatt Seoul',
  chunkPath: 'chunks/c_15_12.bin', h: 100.9, ptsLen: 40, maxTris: 7000, maxBytes: 64000, minTopMargin: 2.0
});

// Decode the compressed facade rather than trusting the atlas in isolation.
// At standing height both names used to float above the unoccupied corners
// of their bounding boxes. Their real faces bend or turn well before that.
const names = JSON.parse(bytes('data/tower-names.json'));
// Use the UVs read at real floor heights on the north curve. Keep long rooms,
// quieter floors and the steel bands recognisable after PNG quantisation.
function checkOffices(day, night, edge, panes) {
  const { width, height } = day;
  assert.equal(width, night.width);
  assert.equal(height, night.height);
  const at = floor => {
    const h = 127.56 - floor * (127.56 - 12.6) / 28;
    const hit = edge.ray(.5, h).intersectObject(panes)[0];
    assert.ok(hit, 'missing office glazing');
    return Math.floor(hit.uv.y * height);
  };
  const mean = (map, bay, y, radius, channel) => {
    let total = 0, n = 0;
    for (let k = y-radius; k <= y+radius; k++) {
      for (let x = Math.floor(bay*width/32)+1; x < (bay+1)*width/32; x++) {
        total += map.data[(k*width+x)*4+channel];
        n++;
      }
    }
    return total/n;
  };
  let frames = 0, quiet = 0;
  const rows = [];
  for (let f = 0; f < 28; f++) {
    const glass = at(f+.58), slab = at(f+.17);
    let row = '', contrast = 0;
    for (let b = 0; b < 32; b++) {
      const r = mean(night,b,glass,2,0), g = mean(night,b,glass,2,1);
      row += r < 95 && g < 70 ? '.' : g-r > 10 ? 'C' : r-g > 10 ? 'W' : 'L';
      contrast += mean(day,b,glass,1,1) - mean(day,b,slab,0,1);
    }
    rows.push(row);
    if (contrast/32 > 22) frames++;
    if (row.replaceAll('.', '').length < 7) quiet++;
  }
  const top = rows.slice(0,8).join('/');
  assert.ok(frames >= 24, 'inter-floor bands should read against the daylight glazing');
  assert.ok(/C{9}/.test(top) && /W{9}/.test(top), 'missing broad cool or warm offices');
  assert.ok(quiet >= 2 && quiet < 10, 'office floors are uniformly dark or lit');
}

async function checkStreet(id, file, height, hotel) {
  const m = meta.find(a => a.id === id);
  const x = (m.lon - origin.lon) * origin.kx, z = (origin.lat - m.lat) * origin.kz;
  const base = worldStatic.landmarkDemY[id] + m.yOff;
  assert.ok(!names.some(a => a[7] === (hotel ? '파크 하얏트' : '글라스타워') &&
    Math.hypot(a[0] - x, a[1] - z) < 40), id + ' duplicate sign on outer rectangle');

  const glb = bytes(m.glb);
  const { issues } = await validateBytes(Uint8Array.from(glb));
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 2)));
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const material = model.materials.find(a => a.emissiveTexture);
  assert.ok(material?.pbrMetallicRoughness.baseColorTexture && model.images.length === 2);
  const maps = new Map();
  for (const image of model.images) {
    assert.equal(image.mimeType, 'image/png');
    const view = model.bufferViews[image.bufferView];
    const start = 28 + glb.readUInt32LE(12) + (view.byteOffset || 0);
    const { data, width, height } = PNG.sync.read(glb.subarray(start, start + view.byteLength));
    maps.set(image, { data, width, height });
    assert.ok(width * height <= 256 * 416);
    assert.ok(data.every((v, i) => i % 4 !== 3 || v === 255), id + ' opaque facade');
  }
  const meshes = await landmarkMeshes(m);
  const panes = meshes.find(q => q.material.emissiveMap);
  assert.ok(panes && meshes.length === 2);

  const chunk = decodeChunk(Uint8Array.from(bytes(file)).buffer);
  const { pts } = chunk.buildings.find(b => Math.abs(b.h - height) < .2 &&
    b.pts.length === (hotel ? 40 : 158));
  const edges = Array.from({ length:pts.length / 2 }, (_, i) => {
    const j = (2 * i + 2) % pts.length;
    const a = pts[2 * i], b = pts[2 * i + 1], dx = pts[j] - a, dz = pts[j + 1] - b;
    const normal = new Vector3(dz, 0, -dx).normalize();
    const at = (u, y, offset) => new Vector3(a + dx * u - x, y, b + dz * u - z).addScaledVector(normal, offset);
    const ray = (u, y) => new Raycaster(at(u, y, .45), normal.clone().negate(), 0, .42);
    return { at, ray };
  });
  if (!hotel) {
    const atlas = info => maps.get(model.images[model.textures[info.index].source]);
    checkOffices(atlas(material.pbrMetallicRoughness.baseColorTexture), atlas(material.emissiveTexture), edges[70], panes);
    // Each exposed face carries the raised edge of every floor slab.
    // Check the actual depth relative to the glazing just above it.
    const trim = meshes.find(q => !q.material.emissiveMap);
    for (let i=70; i<79; ++i) {
      for (let row=1; row<28; ++row) {
        const y = 127.56-(127.56-12.6)*row/28;
        const [edge] = edges[i].ray(.5,y).intersectObject(trim);
        const [pane] = edges[i].ray(.5,y+.44).intersectObject(panes);
        const projection = pane?.distance-edge?.distance;
        assert.ok(projection>.043 && projection<.097, 'Glass Tower floor trim '+[i,row,projection]);
      }
    }
  }
  for (const { ray } of edges) {
    // Even narrow returns and the angled wing retain their own glazing.
    for (const y of [9, 26, 78]) {
      assert.ok(ray(.5, y).intersectObject(panes).length, id + ' missing glazing');
    }
  }
  const sign = hotel ? [[12, .48], [12, .31], [12, .12]] : [[78, .7], [74, .8], [72, .2]];
  const u = sign.map(([i, f]) => edges[i].ray(f, hotel ? 97 : 132)
    .intersectObject(panes)[0].uv.x);
  assert.ok(u[0] < .12 && u[1] > .32 && u[1] < .68 && u[2] > .88, id + ' reversed or misplaced name ' + u);

  // Upper edges of the existing shop signs in game metres. Preserve them on
  // the sloping service side, where a flat 4.5 m cutoff is insufficient.
  for (const [i, y] of (hotel ? [[19, 7.88]] : [[34, 5.92], [70, 6.22]])) {
    for (const u of [.15, .5, .85]) assert.equal(edges[i].ray(u, y).intersectObjects(meshes).length, 0);
  }
  // Clearance above the actual DEM at either end of each portico.
  for (const i of (hotel ? [12] : [72, 73, 74])) {
    for (const u of (hotel ? [.18, .46] : [.08, .92])) {
      const p = edges[i].at(u, 0, 1.4);
      const hit = new Raycaster(p, new Vector3(0, 1, 0), 0, 6).intersectObjects(meshes)[0];
      const clearance = hit && base + hit.point.y - heightAt(p.x + x, p.z + z);
      assert.ok(clearance > 3.7, id + ' entrance clearance ' + clearance);
    }
  }
}
await checkStreet(glass.id, 'chunks/c_14_12.bin', 138, false);
await checkStreet(hyatt.id, 'chunks/c_15_12.bin', 100.9, true);

// Only the small photographed grille rises above the sign reserve. Verify
// its landing in the real chunk and landmark manager, including the 1.8 m
// offset between model-local heights and metadata contact heights.
async function checkRoof() {
  const site = meta.find(a => a.id === 'park-hyatt-seoul');
  const tile = name => Uint8Array.from(bytes('chunks/' + name + '.bin')).buffer;
  const init = { overview:decodeTerrainOverview(tile('terrain_overview')) };
  const reader = await createRealChunkReader({ init, variant:'samseong-roof' });
  const chunk = reader(15, 12, { demBuf:tile('height_7_6'), extraDemBufs:[tile('height_8_6')] });
  const baseline = new ChunkCollider(), coll = new ChunkCollider();
  for (const c of [baseline, coll]) c.setChunk('15,12', chunk.coll);
  const restore = localLandmarkFiles();
  globalThis.fetch = async () => Response.json({ ...JSON.parse(bytes('data/landmarks-meta.json')), meta:[site] });
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const lm = createLandmarkManager({ scene:new Scene(), coll });
  restore();
  const { x, z, y, footprints } = lm.get(site.id);
  assert.ok(site.walkableRoof && footprints.length === 1 && footprints[0].walkableRoof);
  const [roof] = footprints;
  const body = chunk.coll.find(c => c.pts.length === 40 && Math.abs(c.x0 - 7583.3) < .1);
  assert.ok(body && Math.abs(body.top - 128.42) < .06);
  const meshes = await landmarkMeshes(site);
  const origin = new Vector3(-23.15, 0, 24.975), tangent = new Vector3(15.2, 0, -36.1).normalize();
  const outward = new Vector3(tangent.z, 0, -tangent.x);
  const xyz = (t, d) => origin.clone().addScaledVector(tangent, t).addScaledVector(outward, d);
  let supports = 0, above = 0, faces = 0;
  for (const { geometry:g, material, matrixWorld } of meshes) {
    const point = i => new Vector3().fromBufferAttribute(g.attributes.position, g.index.getX(i)).applyMatrix4(matrixWorld);
    for (let i = 0; i < g.index.count; i += 3) {
      const tri = [point(i), point(i + 1), point(i + 2)];
      if (tri.every(p => p.y < site.h + 2.05)) { faces++; continue; }
      assert.ok(!material.emissiveMap && !material.transparent && !material.emissive.getHex());
      for (const p of tri) {
        const local = p.clone().sub(origin), a = local.dot(tangent), d = local.dot(outward);
        assert.ok(p.y > site.h + .65 && p.y < 107.16, 'the sign band must remain clear');
        assert.ok(a > 10.4 && a < 26.6 && d < -1.58 && d > -8.29);
        assert.ok(pointInPoly(p.x + x, p.z + z, body.pts));
        if (y + site.yOff + p.y < body.top) supports++;
      }
      above++;
    }
  }
  assert.ok(above > 20 && faces > 100 && supports >= 18);
  // The entire raised lid supports a person, including the spaces between
  // the ribs. The old flat roof remains a continuous passage around it.
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  for (let j = 0; j < 17; j++) for (let k = 0; k < 9; k++) {
    const p = xyz(10.58 + .99 * j, -8.17 + .8 * k), a = x + p.x, b = z + p.z;
    ray.ray.origin.set(p.x, 116, p.z);
    const visible = y + site.yOff + ray.intersectObjects(meshes)[0].point.y;
    assert.ok(Math.abs(visible - roof.top) < .04);
    assert.equal(coll.roofAt(a, b, Infinity), roof.top);
    assert.equal(coll.roofAt(a, b, visible + 1, .4), roof.top);
    assert.ok(!coll.push({ x:a, z:b }, .35, roof.top + .5));
    assert.ok(coll.push({ x:a, z:b }, .6, roof.top - 1));
    assert.ok(baseline.hits({ x:a, z:b }, .35), 'no new street obstacle');
  }
  for (let j = 0; j <= 20; j++) {
    const u = j / 20;
    for (const [s, d] of [[9.7+17.6*u,-.8], [9.7+17.6*u,-9.05], [9.7,-.8-8.25*u], [27.3,-.8-8.25*u]]) {
      const p = xyz(s, d), q = { x:x+p.x, z:z+p.z };
      assert.equal(coll.roofAt(q.x, q.z, Infinity), body.top);
      assert.ok(!coll.push(q, .35, body.top + .5), 'roof lane blocked');
    }
  }
}
await checkRoof();
console.log('[PASS] Samseong Station facades (Glass Tower, Park Hyatt Seoul)', glass, hyatt);
