// 서울역 두 역사 사이의 광장과 선로를 열어 두고, 원경 전환 때 두 동 모두 유지한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Scene, Raycaster, Vector3, Texture } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { checkApproaches } from './helpers/seoul-station-approaches.mjs';
import { decodeTerrainTile } from '../src/chunk-format.js';

// 신역사 앞 차양에서 광장으로 나가는 곳은 공원이나 숲이 아니다.
const tile = decodeTerrainTile(fs.readFileSync('public/chunks/height_-1_1.bin'));
for (let x = -580; x <= -530; x += tile.cell) {
  for (let z = 1270; z <= 1320; z += tile.cell) {
    const i = ((z - tile.z0) * tile.n + x - tile.x0) / tile.cell;
    assert.ok([0, 6].includes(tile.cover[i]), 'east plaza pavement at ' + x + ',' + z);
  }
}

const id = 'seoul-station';
const meta = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json'));
meta.meta = meta.meta.filter(m => m.id === id);
const { document, fetch } = globalThis;
globalThis.fetch = async () => Response.json(meta);
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
}) }) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const scene = new Scene();
let scale = 1;
const coll = new ChunkCollider();
const lm = createLandmarkManager({ scene, heightAt, coll, nearScale: () => scale });
globalThis.document = document;
globalThis.fetch = fetch;
const e = lm.get(id);
assert.ok(e.farMesh && e.footprints.length >= 3);
const blocked = (x, z) => e.footprints.some(f => f.x0 < x && x < f.x1 && f.z0 < z && z < f.z1);
assert.ok(blocked(-560, 1178) && blocked(-696, 1254) && blocked(-594, 1254), 'historic station and KTX hall');
assert.ok(!blocked(-610, 1178) && !blocked(-616, 1254) && !blocked(-609, 1254), 'adjacent building and rail lines');
try {
  const at = d => lm.update({ x: e.x + d, z: e.z });
  // Exercise the production loader and decoder in Node, replacing only HTTP and image decode.
  const load = GLTFLoader.prototype.loadAsync;
  globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
  GLTFLoader.prototype.loadAsync = function (url) {
    assert.equal(url, 'models/heroes/seoul-station.glb');
    this.register(() => ({ name: 'SkipImageDecode', loadTexture: async () => new Texture() }));
    return this.parseAsync(Uint8Array.from(fs.readFileSync('public/' + url)).buffer, '');
  };
  try {
    at(20);
    assert.ok(!e.nearGroup.visible && e.farMesh.visible, 'placeholder during initial fetch');
    await e.nearPromise;
  } finally {
    GLTFLoader.prototype.loadAsync = load;
    globalThis.document = document;
  }
  assert.ok(e.nearLoaded);
  const n = e.nearGroup.children.reduce((count, mesh) => count + (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3, 0);
  assert.ok(n < 27000 && e.nearGroup.children.length <= 7, 'shared materials and bounded triangles');
  // 구역사 정면 유리와 석재가 같은 평면을 차지하면 모바일에서
  // 카메라 각도에 따라 유리 면의 절반이 벽처럼 보인다.
  e.nearGroup.updateMatrixWorld(true);
  const face = (y,z) => new Raycaster(
    new Vector3(e.x+46, e.nearGroup.position.y+y, e.z+z), new Vector3(-1,0,0)
  ).intersectObjects(e.nearGroup.children);
  for (const z of [-5.2, -3.5, .44, 3.5, 5.2]) {
    const hits = face(10.2,z);
    assert.ok(hits.length >= 2 && hits[1].distance-hits[0].distance > .04, 'coplanar entrance faces at '+z);
  }
  // 광장에서 본 돔 반원창과 양 날개의 창살, 석재 테두리가 유리에 묻히지 않는다.
  const depth = (y,z) => face(y,z)[0].distance;
  const fanGlass = depth(23.7,.52);
  assert.ok(fanGlass < 13 && depth(23.7,.03) < fanGlass-.05 &&
    depth(25.74,.21) < fanGlass-.15, 'dome fanlight, radial bars and stone arch');
  for (const z of [-21,-15.5,-10.5,10.5,15.5,21]) {
    for (const y of [5,10]) {
      const glass = depth(y,z+Math.sign(z)*.5);
      assert.ok(depth(y,z) < glass-.04 && depth(y,z+Math.sign(z)*1.32) < glass-.08,
        'wing window mullion and stone jamb at '+y+','+z);
    }
  }
  // 문턱의 양쪽 끝과 가운데가 실제 지형을 뚫고 나오고 뒤에 출입문이 이어진다.
  const base = heightAt(e.x,e.z);
  const threshold = (x,z) => {
    const [step] = new Raycaster(
      new Vector3(x, e.nearGroup.position.y+3, e.z+z), new Vector3(0,-1,0)
    ).intersectObjects(e.nearGroup.children);
    assert.ok(step && step.face.normal.y > .99, 'level threshold at '+z);
    return 3-step.distance;
  };
  let tallest = 0;
  for (const center of [-5.2, 0, 5.2]) for (const dz of [-1.4, 0, 1.4]) {
    const z = center+dz, x = e.x+39;
    const level = threshold(x,z);
    assert.ok(base + level > heightAt(x,e.z+z)+.08, 'buried threshold at '+z);
    assert.ok(Math.abs(lm.platformAt(x,e.z+z)-e.y-level) < .01, 'landing and collision mismatch');
    let prev = level;
    for (const dx of [39.65,40.07,40.31]) {
      const stone = dx < 40.31 ? threshold(e.x+dx,z) : -Infinity;
      if (dx < 40.31) assert.ok(Math.abs(lm.platformAt(e.x+dx,e.z+z)-e.y-stone) < .01, 'stair mismatch');
      const surface = Math.max(stone,heightAt(e.x+dx,e.z+z)-base);
      tallest = Math.max(tallest,Math.abs(prev-surface));
      prev = surface;
    }
    assert.ok(tallest <= .2, 'oversized step at '+z);
    const [door] = face(level+.15,z);
    assert.ok(door && door.distance < 8.2, 'door missing behind threshold at '+z);
  }
  // Check the safety stripe on the packed sliding doors against the actual plaza,
  // instead of testing only the idealized elevation at each doorway center.
  for (const z of [100,110,120,130,140]) {
    const stripe = face(.075,z+.7)[0];
    assert.ok(stripe && stripe.object.material.name === 'Wayfinding' && Math.abs(stripe.point.x-e.x+4.48) < .02,
      'level door stripe at ' + z);
    for (let offset = -19; offset <= 19; offset++) {
      const v = z + offset*.2;
      const sill = heightAt(e.x-4.5,e.z+v);
      assert.ok(Math.abs(sill-30) < .12, 'uneven entrance at ' + v);
      assert.ok(Math.abs(heightAt(e.x+.5,e.z+v)-sill)/5 < .04, 'steep 5 m approach at ' + v);
      for (let i = 0; i <= 18; i++) {
        const dx = i*.4-4.5; // outer canopy edge is at +2.7 m
        assert.ok(Math.abs(heightAt(e.x+dx,e.z+v)-30) < .18, 'uneven apron at ' + [dx,v]);
      }
    }
  }
  // 원시 선로 좌표의 양옆 2 m는 하부 충돌체가 없어야 한다.
  const rail = JSON.parse(fs.readFileSync('public/rail/s_-1_0.json'));
  let points = 0;
  for (const group of Object.values(rail.t)) for (const [, path] of group) {
    let x = 0, z = 0;
    for (let i = 0; i < path.length; i += 3) {
      x += path[i]; z += path[i + 1];
      if (z < 12140 || z > 13880 || x < -7040 || x > -5890) continue;
      points++;
      for (const d of [-2, 0, 2]) assert.ok(!blocked(x / 10 + d, z / 10), 'rail clearance');
    }
  }
  assert.ok(points > 10);
  await checkApproaches(e, lm, coll, rail);
  assert.ok(!blocked(-556, 1270) && !blocked(-705, 1245), 'east exit and west pedestrian path');
  for (scale of [1, .6]) {
    at(e.nearRadius * scale - 1);
    assert.ok(e.nearGroup.visible && !e.farMesh.visible);
    at(e.nearRadius * scale + 1);
    assert.ok(e.farMesh.visible && !e.nearGroup.visible);
  }
  for (const meshes of [e.nearGroup.children, [e.farMesh]]) {
    let dome = false, roof = false, link = false;
    for (const mesh of meshes) {
      const p = mesh.geometry.attributes.position;
      assert.ok(p.array.every(Number.isFinite));
      for (let i = 0; i < p.count; i++) {
        if (p.getZ(i) > 228 && p.getY(i) > 14) link = true;
        if (p.getY(i) > 27 && Math.abs(p.getX(i) - 24) < 10 && Math.abs(p.getZ(i)) < 10) dome = true;
        if (p.getY(i) > 35 && Math.abs(p.getX(i) + 61) <= 60 && Math.abs(p.getZ(i) - 198) < 25) roof = true;
      }
    }
    assert.ok(dome && roof && link, 'both roofs and the link survive the LOD switch');
  }
  console.log('[PASS] Seoul Station: historic dome, KTX hall, normal and low-end LOD, rail clearance', { points, triangles: n, draws: e.nearGroup.children.length, maxRiser: tallest.toFixed(2) });
} finally { lm.dispose(); }
