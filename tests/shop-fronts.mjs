// 상가 1층 앞(public/props/shop-fronts.js) 회귀 검사, 실제 서울 청크 4개(c_0_0 명동, c_1_0 명동, c_7_12 강남, c_2_-6 다세대 골목)
//  1. 종류 6개(셔터 함, 유리문, 셔터, 진열대, 탁자 세트, 오토바이)가 모두 놓임, 값 유한, 두 번 같음
//  2. 바닥 소품(진열대,탁자,오토바이) 가운데가 길(c ≤ 9) 밖,건물 밖, 같은 때(낮/밤) 바닥 소품끼리 겹침 0, 입간판과 겹침 0
//  3. 셔터 함 윗면 ≤ projecting-signs 차양 밑면(같은 칸에서 세로로 안 겹침)
//  4. 런타임: 밤(상가 재질 발광 1.15)엔 셔터,탁자, 낮(0.04)엔 진열대만, 바뀌면 같은 배치로 다시 그림, dispose 뒤 장면 비움
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';

let last, rr;
const ready = new Promise(r => { rr = r; });
const origFetch = globalThis.fetch;
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES } });
  await ready;
  for (const [tx, tz] of [[0, 0], [1, 0], [7, 12], [2, -6]]) {
    const bin = fs.readFileSync(`public/chunks/c_${tx}_${tz}.bin`);
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) } });
    assert.equal(last?.type, 'built');
    built.push({ tx, tz, ...last });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const sf = await import('../src/shop-fronts.js');
const ps = await import('../src/projecting-signs.js');
const sb = await import('../src/sidewalk-boards.js');
const makeGeo = p => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(p.col, 3));
  if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
  if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1));
  return g;
};
const kindOf = it => it.t === 0 ? (it.s[2] < 0 ? 'door' : 'housing') : it.t === 1 ? (it.ph === 1 ? 'shutter' : 'stand') : it.t === 2 ? 'tables' : 'bike';
const R = { stand: 0.85, tables: 0.95, bike: 0.95 };
const total = {}, stats = {};
let bad = 0, onRoad = 0, inBld = 0, selfOv = 0, boardOv = 0, awnOv = 0, ms = 0;
const ctxs = [];
for (const c of built) {
  const coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const blds = c.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => coll.quads(b));
  const ctx = { tx: c.tx, tz: c.tz, coll: c.coll, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), rd: sp.run(sp.roadIndex(c.roadSegs, 9, undefined, 0.3)), H: () => 0, ter: () => true, shop: makeGeo(c.shop), rm: c.road ? [makeGeo(c.road)] : [] };
  ctxs.push({ c, coll, ctx });
  const t0 = performance.now();
  const out = sf.placeShopFronts(ctx);
  ms += performance.now() - t0;
  assert.deepEqual(sf.placeShopFronts(ctx), out, 'deterministic');
  const n = {};
  const floor = out.filter(it => R[kindOf(it)]);
  const doors = out.filter(it => kindOf(it) === 'door');
  assert.ok(ctx.shop.attributes.uv, 'test real shop bay numbers including odd starts');
  for (const prop of floor) {
    const kind = kindOf(prop);
    const offset = { stand: .5, tables: 1.5, bike: .75 }[kind];
    for (const door of doors) {
      const dx = prop.x - door.x, dz = prop.z - door.z;
      if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue;
      const sn = Math.sin(door.yaw), cs = Math.cos(door.yaw);
      if (Math.abs(dx*sn + dz*cs - offset) > .01) continue;
      assert.ok(Math.abs(dx*cs - dz*sn) >= (kind === 'stand' ? .7 : R[kind]) + .475,
        kind + ' clears the doorway on the same wall');
    }
  }
  for (const it of out) {
    const k = kindOf(it);
    n[k] = (n[k] || 0) + 1;
    if (![it.x, it.y, it.z, it.yaw, ...(it.s || [])].every(Number.isFinite)) bad++;
  }
  // 진열대 원점은 벽 위(뒷면), 판정은 0.5m 앞 가운데
  const ctr = it => it.t === 1 ? [it.x + Math.sin(it.yaw) * 0.5, it.z + Math.cos(it.yaw) * 0.5] : [it.x, it.z];
  for (const it of floor) {
    const [x, z] = ctr(it);
    if (ctx.rd(x, z, 0, 9, 0, 1)) onRoad++;
    if (ctx.bAt(x, z).some(b => sp.isBldg(b) && sp.pip(x, z, b.pts))) inBld++;
  }
  for (let i = 0; i < floor.length; i++) for (let j = i + 1; j < floor.length; j++) {
    const a = floor[i], b = floor[j];
    if (a.ph && b.ph && a.ph !== b.ph) continue;
    // 탁자 세트,오토바이는 반경 원, 진열대는 벽 앞 상자(가운데 0.5m 앞)
    const pa = a.t === 1 ? [a.x + Math.sin(a.yaw) * 0.5, a.z + Math.cos(a.yaw) * 0.5] : [a.x, a.z], pb = b.t === 1 ? [b.x + Math.sin(b.yaw) * 0.5, b.z + Math.cos(b.yaw) * 0.5] : [b.x, b.z];
    if (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) < (R[kindOf(a)] + R[kindOf(b)] - (a.t === 3 && b.t === 3 ? 0 : 0.5))) selfOv++;
  }
  const boards = sb.placeBoards(ctx);
  for (const it of floor) for (const b of boards) if (Math.hypot(b.x - it.x, b.z - it.z) < 0.9) boardOv++;
  // 차양(projecting-signs, s[0] = 1.7: 밑면 y, 윗면 y + 0.4)과 셔터 함(y ~ y + 0.3): 같은 자리면 함 윗면 ≤ 차양 밑면
  const awn = ps.placeSigns(ctx).filter(g => g.s[0] === 1.7);
  for (const it of out) if (kindOf(it) === 'housing') for (const g of awn) if (Math.hypot(g.x - it.x, g.z - it.z) < 1.6 && it.y + 0.3 > g.y + 1e-6 && it.y < g.y + 0.4) awnOv++;
  for (const [k, v] of Object.entries(n)) total[k] = (total[k] || 0) + v;
  stats[`c_${c.tx}_${c.tz}`] = n;
}
assert.equal(bad, 0, 'finite');
for (const k of ['housing', 'door', 'shutter', 'stand', 'tables', 'bike']) assert.ok(total[k] > 0, `${k} placed: ${JSON.stringify(total)}`);
assert.equal(onRoad, 0, 'floor props off roads');
assert.equal(inBld, 0, 'floor props outside buildings');
assert.equal(selfOv, 0, 'floor props do not overlap each other');
assert.equal(boardOv, 0, 'floor props clear of A-boards');
assert.equal(awnOv, 0, 'shutter housing below awnings');

const G = sf.buildShopFrontGeometries();
// The reflected half of mesh 0 is the physical door. Its glass is rendered
// on the shop wall. A second opaque rectangle used to hide the entire room.
{
  const m = new THREE.Mesh(G[0], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const hit = (x, y) => new THREE.Raycaster(new THREE.Vector3(x, y, -1),
    new THREE.Vector3(0, 0, 1), 0, .999).intersectObject(m).length > 0;
  for (const x of [-.23, 0, .23]) for (const y of [.45, 1, 1.72])
    assert.ok(!hit(x, y), 'the window is transparent through the whole door');
  for (const x of [-.455, .455, -.343]) assert.ok(hit(x, 1), 'frame and handle remain solid');
  m.material.dispose();
}
const tris = G.map(g => (g.index ? g.index.count : g.attributes.position.count) / 3);
// 메시 0 = 셔터 함 + 유리문(보통 것 1,000 이하), 1 = 셔터(1,000 이하), 2 = 탁자와 상차림(보통 것 1,100 이하, 멀리 250). 예산: design-principle/static-assets/README.md
assert.ok(tris.every((t, i) => t > 0 && t <= [1000, 1000, 1100, 12][i]), `triangles ${tris.join('/')}`);
const lv = [2, 0].map(l => sf.buildShopFrontGeometries(l).map(g => g.index.count / 3));
lv[0].forEach((t, i) => { assert.ok(t > tris[i] && t <= [2000, 2000, 1500][i], `detailed ${t}`); assert.ok(lv[1][i] < tris[i] && lv[1][i] <= [300, 300, 300][i], `far ${lv[1][i]}`); });

// The parked scooter files (scripts/gen-parked-scooter.mjs): every version fits the clearance reserved by the placement code
{
  const { parseGlbGeometries } = await import('../src/glb-lite.js');
  for (const [v, cap] of [['', 3000], ['-hi', 6000], ['-far', 900]]) {
    const b = fs.readFileSync(`public/models/parked-scooter${v}.glb`), g = Object.values(parseGlbGeometries(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)))[0];
    const { position, normal, color } = g.attributes, low = [Infinity, Infinity]; let paint = 0;
    assert.ok(g.index.count / 3 <= cap, `scooter${v} triangles ${g.index.count / 3}`);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      assert.ok(Math.hypot(x, z) < R.bike + .05 && y >= -1e-6, 'parked scooter fits its space');
      assert.ok(new THREE.Vector3().fromBufferAttribute(normal, i).lengthSq() > .98, 'no degenerate normals');
      if (Math.abs(z - (z > 0 ? .655 : -.66)) < .15) low[+(z > 0)] = Math.min(low[+(z > 0)], y);
      paint += color.getX(i) === 1 && color.getY(i) === 1 && color.getZ(i) === 1;
    }
    assert.ok(low.every(y => Math.abs(y) < .02), `both tires touch the ground ${low}`);
    assert.ok(paint > 50, 'painted panels take the instance colour');
  }
}

// 런타임: c_0_0, 밤 → 낮 전환
const { c, coll } = ctxs[0], cx = c.tx * 500, cz = c.tz * 500;
const shopMat = new THREE.MeshBasicMaterial(), roadMat = new THREE.MeshBasicMaterial(), grp = new THREE.Group();
grp.add(new THREE.Mesh(ctxs[0].ctx.shop, shopMat));
if (c.road) grp.add(new THREE.Mesh(ctxs[0].ctx.rm[0], roadMat));
for (const m of grp.children) m.geometry.computeBoundingSphere();
shopMat.emissiveIntensity = 1.15;
const streamer = { root: { children: [grp] }, mats: { shop: shopMat, road: roadMat }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c.roadSegs; } };
const scene = new THREE.Scene(), layer = sf.createShopFronts({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0 });
const p = { x: cx + 250, y: 0, z: cz + 250 };
for (let f = 0; f < 3000 && !layer.items.length; f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
const fronts = await import('../public/props/shop-fronts.js'), goodsAt = fronts.GOODS.map(g => g[0].name);
assert.equal(scene.children.length, 4 + goodsAt.length, 'shutter boxes and doors, shutters, tables, scooters and the goods');
assert.ok(layer.meshes.slice(4).every(m => m.material === layer.mesh.material && m.receiveShadow === layer.mesh.receiveShadow && !m.castShadow), 'goods share the page of the doors: no extra draw');
assert.equal(layer.meshes[3].instanceMatrix.count, 800, 'parked scooter pool unchanged');
const nightC = layer.meshes.map(m => m.count);
shopMat.emissiveIntensity = 0.04;
layer.update(1 / 60, p);
const dayC = layer.meshes.map(m => m.count);
const ph = layer.items.reduce((a, it) => (a[it.ph]++, a), [0, 0, 0]);
assert.ok(nightC[1] > 0 && nightC[2] > 0 && dayC[2] === 0, `night shutters and tables, none of the tables by day: night ${nightC} day ${dayC}`);
assert.ok(nightC.slice(4, fronts.DOOR).every(n => !n), 'goods are taken in at night');
// What stands outside fits the trade: the room behind the glass, or the real sign on that bay once it is read.
{
  const { tradeOf, roomTrade, GOODS } = fronts, { roomOf } = await import('../public/props-ext/shop-words.js'), { shape } = await import('../public/props/shop-alley-shapes.js');
  for (const [name, want] of [['망원청과', 0], ['행복슈퍼', 0], ['우리마트', 0], ['스마트안경', -1], ['이마트24 망원점', -1], ['장미꽃집', 1], ['보세의류', 2], ['옷수선', -1], ['미소화장품', 3], ['밝은안경', -1], ['한빛문구', 3]]) assert.equal(tradeOf(name, 1), want, name);
  for (const [name, want] of [['엄마손분식', 4], ['신당동떡볶이', 4], ['맛있는어묵', 4], ['한강김밥', -1], ['튀김이자카야', -1]]) assert.equal(tradeOf(name, 0), want, name);
  assert.ok(fronts.poleShare('장수이용원', 4) > fronts.poleShare('영미용실', 4) && fronts.poleShare('영미용실', 4) > fronts.poleShare('봄헤어', 4) && fronts.poleShare('봄헤어', 4) > 0);
  assert.equal(fronts.poleShare('손톱네일', 4) + fronts.poleShare('헤어학원', 4) + fronts.poleShare('우리분식', 0), 0);
  assert.equal(tradeOf('꽃돼지식당', 0), -1); assert.equal(tradeOf('우리의원', 2), -1);
  const at = [];
  for (let s = 0; s < 40; s++) for (let b = 0; b < 40; b++) { const t = roomTrade(s, b); if (t >= 0) assert.equal(roomOf(s, b), [2, 5, 6, 9, 8][t]); else assert.ok(![2, 5].includes(roomOf(s, b))); at[t] = (at[t] || 0) + 1; }
  assert.ok(at.length === 5, 'every trade occurs');
  const day = layer.items.filter(it => it.ph === 2 && it.trade >= 0), stood = dayC.slice(4, fronts.DOOR).reduce((a, n) => a + n, 0);
  assert.ok(stood > 0 && stood <= day.length, `${stood} of ${day.length} places`);
  // The same bays under real signs: all florists, then all dentists.
  const sign = (name, cat) => { grp.userData = {}; grp.children[0].userData.signInfo = layer.items.filter(it => it.ph === 2).map(it => [it.x, it.z, it.y + 3, name, cat, Math.sin(it.yaw), Math.cos(it.yaw), 1]).concat(name === '꽃집' ? [] : [[0, 0, 0, '', 0, 0, 1, 2]]); layer.update(3, p); return layer.meshes.slice(4, fronts.DOOR).map(m => m.count); };
  const florists = sign('꽃집', 1), dentists = sign('바른치과', 2);
  assert.ok(florists[goodsAt.indexOf('flowerBuckets')] > stood && florists.filter(n => n).length === 1, `florists ${florists}`);
  assert.ok(dentists.every(n => !n), `dentists ${dentists}`);
  // Barbers everywhere: a striped pole on the pier beside the door, clear of the leaf and the shutter box, by day and lit at night.
  const pole = layer.meshes[fronts.POLE], doorsUp = layer.items.filter(it => it.shop), M = new THREE.Matrix4();
  assert.ok(doorsUp.length > 20);
  grp.children[0].userData.signInfo = doorsUp.map(it => [it.shop[0], it.shop[1], it.y + 3, '장수이용원', 4, Math.sin(it.yaw), Math.cos(it.yaw), 1]).concat([[0, 0, 0, '', 0, 0, 1, 2], [0, 0, 0, '', 0, 0, 1, 2]]);
  layer.update(3, p);
  const poles = pole.count; assert.ok(poles > 20, `barbers ${poles}`);
  for (let i = 0; i < poles; i++) {
    pole.getMatrixAt(i, M); const [x, y, z] = [12, 13, 14].map(e => M.elements[e]);
    const it = doorsUp.reduce((a, b) => Math.hypot(a.shop[4] - x, a.shop[5] - z) < Math.hypot(b.shop[4] - x, b.shop[5] - z) ? a : b), d = Math.hypot(it.x - x, it.z - z);
    assert.ok(Math.abs(d - .69) < .01 && y - it.y >= 1.2 && y - it.y <= 1.501, `pole ${d} m from the door, ${y - it.y} m up`);
  }
  assert.equal(pole.instanceColor.array[0], 1);
  shopMat.emissiveIntensity = 1.15; layer.update(1 / 60, p);
  assert.equal(pole.count, poles, 'the pole stays up at night'); assert.ok(pole.instanceColor.array[0] > 1, 'and is lit');
  const lit = hour => { globalThis.__game = { clockH: () => hour }; layer.update(1 / 60, p); let n = 0; for (let i = 0; i < pole.count; i++) n += pole.instanceColor.array[i * 3] > 1; return n; };
  assert.ok(lit(20.6) > poles / 2, 'lit in opening hours'); assert.ok(lit(4) < poles * .3, 'dark once the shop has closed, but for the few that stay open'); assert.equal(pole.count, poles);
  delete globalThis.__game;
  shopMat.emissiveIntensity = .04;
  delete grp.children[0].userData.signInfo; layer.update(3, p);
  assert.deepEqual(layer.meshes.slice(4).map(m => m.count), dayC.slice(4), 'without signs the room decides');
  for (const [f, o] of GOODS) {
    if (f.name === 'patchDoor') continue; // a door, below
    const [far, std, hi] = [0, 1, 2].map(l => shape(f, l, o));
    assert.ok(far.tris <= 400 && std.tris <= 3000 && hi.tris <= 6000 && far.tris < std.tris && std.tris < hi.tris, `${f.name} ${far.tris}/${std.tris}/${hi.tris}`);
    if (f.name === 'shopSurround') {
      for (const k of [far, std, hi]) {
        assert.ok(k.tris <= 160);
        for (const [x, y, z] of k.v) assert.ok(Math.abs(x) <= .66 && y >= -.26 && y <= 2.31 && z >= -.02 && z <= .2);
        assert.ok(k.v.some(([, y]) => y >= 2.3) && k.v.some(([, y]) => y <= -.2));
      }
      continue;
    }
    for (const k of [far, std, hi]) for (const v of k.v) assert.ok(Math.abs(v[0]) < .76 && v[1] > -.001 && v[1] < 1.7 && v[2] > .03 && v[2] < 1, `${f.name} stays in its place ${v.slice(0, 3)}`);
  }
}
assert.equal(dayC[0], nightC[0], 'housing and doors unchanged by day');
assert.equal(dayC[3], nightC[3], 'bikes unchanged by day');
assert.ok(dayC[1] <= ph[2] && nightC[1] + nightC[2] <= ph[1], 'phase items only in their phase');

// A bay whose shutter is down in the shop shader has no glass door, goods or tables in front of it, by day and by night.
{
  const { shuttered, shopFronts } = await import('../public/props-ext/shop-frames.js');
  const { position, normal, uv } = ctxs[0].ctx.shop.attributes, bays = new Map();
  for (const f of shopFronts(position.array, normal.array, uv.array, p.x, p.z, 400)) for (let i = 0; i < f[11]; i++) bays.set(`${Math.round((f[0] + f[2] * (i + .5) * f[8]) * 2)},${Math.round((f[1] + f[3] * (i + .5) * f[8]) * 2)}`, [f[12], f[9] + i * f[10]]);
  const doors = layer.items.filter(it => kindOf(it) === 'door');
  assert.ok(doors.length > 20 && doors.every(it => it.bay));
  const known = new Set([...bays.values()].map(String));
  assert.ok(doors.every(it => known.has(String(it.bay))), 'doors use the bay numbers of the shader');
  // Framed doors, and the frameless ones in their own mesh.
  const shown = () => { const m = new THREE.Matrix4(); let n = layer.meshes[fronts.DOOR].count; for (let i = 0; i < layer.meshes[0].count; i++) { layer.meshes[0].getMatrixAt(i, m); n += m.determinant() < 0; } return n; };
  // Stair bays: an open doorway has no glass door, one with a door keeps it day and night.
  const shows = (it, night, rate) => it.stair ? it.stair[4] : !shuttered(...it.bay, 0, night, rate);
  {
    const { patchDoor, glassDoor, shape } = await import('../public/props/shop-alley-shapes.js'), size = k => [0, 1, 2].map(a => [Math.min(...k.v.map(v => v[a])), Math.max(...k.v.map(v => v[a]))]);
    const [far, std, hi] = [0, 1, 2].map(l => shape(patchDoor, l)), [x, y, z] = size(hi), framed = size(shape(glassDoor, 2));
    assert.ok(far.tris < 60 && std.tris <= shape(glassDoor, 1).tris && hi.tris <= shape(glassDoor, 2).tris, `frameless door ${far.tris}/${std.tris}/${hi.tris}`);
    assert.ok(x[1] - x[0] <= framed[0][1] - framed[0][0] + 1e-9 && y[0] >= 0 && Math.abs(y[1] - framed[1][1]) < 1e-9 && z[0] > 0 && z[1] < .14, 'fits the opening of the framed door');
    const bare = doors.filter(it => fronts.frameless(it.bay)).length / doors.length;
    assert.ok(bare > .25 && bare < .55, `frameless share ${bare}`);
  }
  assert.ok(doors.some(it => it.stair?.[4]) && doors.some(it => it.stair && !it.stair[4]));
  const count = (night, rate) => doors.filter(it => shows(it, night, rate)).length;
  streamer.relief = { night: { value: 0 } }; streamer.windowRates = [0, 0, 0, .93];
  const seen = [];
  for (const [night, rate] of [[0, .93], [1, .93], [1, .78]]) {
    shopMat.emissiveIntensity = night ? 1.15 : .04; streamer.relief.night.value = night; streamer.windowRates[3] = rate;
    layer.update(1 / 60, p);
    seen.push(shown());
    assert.equal(seen.at(-1), count(night, rate), `doors at night ${night}, rate ${rate}`);
  }
  assert.ok(seen[0] > seen[1] && seen[1] > seen[2], `later, more doors behind shutters: ${seen}`);
}
layer.dispose();
assert.equal(scene.children.length, 0, 'dispose');

// The rider climbs a driveway. The scooter stays on the sloped pavement.
{
  const { create } = await import('../public/npc/npc-places.js');
  const old = globalThis.__game;
  const layer = await create({
    getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')),
    toX: x => x, toZ: z => z, ar: [], scene, THREE,
  });
  try {
    let calls = 0;
    globalThis.__game = { surfaceAt: x => { calls++; return 2 + .07 * x; } };
    const rider = { x: 0, y: 2, z: 0, yaw: 0, _cid: 'dl:0', pts: [0,0,0,4] };
    layer.props([rider], false);
    const scooter = scene.children.find(m => m.name === 'npc-parked-scooter');
    assert.ok(scooter && scooter.count === 1 && scooter.instanceMatrix.count === 8);
    const a = new THREE.Matrix4(), b = new THREE.Matrix4();
    scooter.getMatrixAt(0, a);
    rider.y = 3.2; rider.z = 4;
    layer.props([rider], false);
    scooter.getMatrixAt(0, b);
    assert.ok(a.equals(b), 'the rider cannot lift the parked scooter');
    assert.equal(calls, 2, 'wheel contact is sampled once per delivery route');
    for (const z of [-.66,.655]) {
      const p = new THREE.Vector3(0,0,z).applyMatrix4(b);
      assert.ok(Math.abs(p.y - (2 + .07 * p.x)) < 1e-5, 'both wheels rest on the slope');
    }
  } finally {
    globalThis.__game = old;
    layer.dispose();
  }
  assert.equal(scene.children.length, 0);
}
console.log(`[PASS] shop-fronts ${JSON.stringify(stats)} place ${ms.toFixed(0)}ms | tris ${tris.join('/')} | runtime c_0_0 r180 night ${nightC.join('/')} day ${dayC.join('/')}`);
// The door half of a shutter box copy lies well behind the wall, so window openings of the floor above never show it.
for (const lv of [0, 1, 2]) {
  const p = sf.buildShopFrontGeometries(lv)[0].attributes.position, deep = 50;
  let door = 0;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > .3) { door++; assert.ok(p.getZ(i) * deep < -.4, `level ${lv}: hidden door at ${(p.getZ(i) * deep).toFixed(2)} m`); }
  assert.ok(door > 10);
}
// Boxes of other street props hide what would stand inside them. The collider's grid and the whole list give the same picture.
{
  const layer = sf.createShopFronts({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0 });
  for (let f = 0; f < 3000 && !layer.items.length; f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const boxes = layer.items.filter((_, i) => i % 3 === 0).map(it => ({ x0: it.x - .3, x1: it.x + .3, z0: it.z - .3, z1: it.z + .3, top: 2 }));
  for (let i = 0; i < 60; i++) boxes.push({ x0: cx + 9000 + i * 40, x1: cx + 9001 + i * 40, z0: cz, z1: cz + 1, top: 2 });
  const shown = () => layer.meshes.map(m => [m.count, ...m.instanceMatrix.array.slice(0, m.count * 16)].join());
  const redraw = () => { shopMat.emissiveIntensity = .04; layer.update(1 / 60, p); const day = shown(); shopMat.emissiveIntensity = 1.15; layer.update(1 / 60, p); return [day, shown()].join('|'); };
  const free = redraw();
  coll.propObstacles = boxes;
  let asked = 0; const near = coll.nearbyProps; coll.nearbyProps = q => (asked++, near.call(coll, q));
  const grid = redraw();
  assert.ok(asked > 0 && grid !== free, 'the boxes hide some of it, and the grid is asked');
  coll.nearbyProps = null;
  assert.equal(redraw(), grid, 'the whole list hides exactly the same');
  delete coll.nearbyProps; coll.propObstacles = null;
  assert.equal(redraw(), free);
  layer.dispose();
}
