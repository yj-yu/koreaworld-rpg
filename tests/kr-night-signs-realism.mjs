// 한국 야간 창문 점등 곡선, 동네 돌출 간판 업종/야간 발광, 전봇대 지반/이격, 실외기/방범창 스케일 및 GPU 해제 검증
// Run: node tests/kr-night-signs-realism.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WINDOW_LIGHT_RATES, windowRatesForHour, windowLightProbability, isWindowLit, windowBuildingSeed } from '../src/night-windows.js';
import { SIGN_CATEGORIES, pickSignCategory, signNightGlow, placeSigns, createProjectingSigns } from '../src/projecting-signs.js';
import { placePoles, createStreetPoles } from '../src/street-poles.js';
import { placeUnits, createWallUnits } from '../src/wall-units.js';
import { ChunkCollider } from '../src/streamer.js';

// 1. 한국 저녁/심야/주말 창문 점등 곡선 + 기존 TOD 프리셋 하위 호환
{
  // 기존 WINDOW_LIGHT_RATES 그대로 유지
  assert.deepEqual(WINDOW_LIGHT_RATES.noon, [0, 0, 0, 0.20]);
  assert.deepEqual(WINDOW_LIGHT_RATES.night, [0.20, 0.20, 0.22, 0.86]);

  const seed = windowBuildingSeed(320, 480);
  // 평일 업무/상가 위층: 19:30에 절반쯤, 21:00에 4할쯤 (창이 너무 많이 켜지면 가게 불을 이긴다) -> 23:00 대부분 소등 -> 02:00 소수 야근 층만 잔류
  const off1930 = windowRatesForHour(19.5, false)[2];
  const off2100 = windowRatesForHour(21, false)[2];
  const off2300 = windowRatesForHour(23, false)[2];
  const off0200 = windowRatesForHour(2, false)[2];
  assert.ok(off1930 >= 0.5 && off1930 <= 0.6 && off2100 >= 0.35 && off2100 < off1930, `weekday evening office lit: 19:30=${off1930}, 21:00=${off2100}`);
  assert.ok(off2300 <= 0.20 && off2300 < off2100 * 0.35, `office dims by 23:00: ${off2300}`);
  assert.ok(off0200 > 0.03 && off0200 < off2300, `scattered overtime offices at 02:00: ${off0200}`);

  // 주말 업무 감광: 주말 저녁 오피스는 평일 저녁 대비 크게 어두움
  const offWknd1930 = windowRatesForHour(19.5, true)[2];
  assert.ok(offWknd1930 < off1930 * 0.4, `weekend office dimmed: ${offWknd1930} vs weekday ${off1930}`);

  // 주거(아파트,빌라): 19:30~22:30 피크 -> 23:00~02:00 점진 취침 -> 정오 0
  const res1300 = windowRatesForHour(13, false)[0];
  const res2030 = windowRatesForHour(20.5, false)[0];
  const res2300 = windowRatesForHour(23, false)[0];
  const res0000 = windowRatesForHour(0, false)[0];
  const res0200 = windowRatesForHour(2, false)[0];
  assert.equal(res1300, 0, 'residential unlit at midday');
  assert.ok(res2030 >= 0.5 && res2030 > res2300 && res2300 > res0000 && res0000 > res0200 && res0200 > 0, `residential sleep curve: 20:30=${res2030}, 23:00=${res2300}, 00:00=${res0000}, 02:00=${res0200}`);

  // 1층 상가: 저녁 최고, 심야 점진 감소하되 24시간 점포 잔류
  assert.ok(windowRatesForHour(20, false)[3] >= 0.9 && windowRatesForHour(3, false)[3] >= 0.15);

  // windowLightProbability / isWindowLit 숫자 시각 및 weekend 인자 지원
  assert.equal(windowLightProbability('office', 19.5, seed, false), off1930);
  assert.equal(windowLightProbability('office', 19.5, seed, true), offWknd1930);
  assert.equal(typeof isWindowLit('residential', 21, seed, 3, 5, false), 'boolean');
}

// 2. 한국 동네 돌출 간판 업종, 대비, 야간 발광, 퇴화 면 가드, GPU 해제
{
  assert.ok(SIGN_CATEGORIES.length >= 12, '12 neighborhood Korean business categories');
  const names = new Set(SIGN_CATEGORIES.map(c => c[0]));
  for (const w of ['약국', '치과', '한의원', '미용실', '부동산', '카페', '분식', '세탁', '학원', '호프', '당구장', '노래방']) {
    assert.ok(names.has(w), `category present: ${w}`);
  }
  const lum = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const [label, bg, fg] of SIGN_CATEGORIES) {
    assert.ok(!/[\u00b7\u2013\u2014]/.test(label), 'no forbidden punctuation');
    assert.ok(Math.abs(lum(bg) - lum(fg)) >= 0.35, `clear contrast for ${label}: ${bg}/${fg}`);
  }
  const f1 = pickSignCategory(12, 34, 1), f2 = pickSignCategory(12, 34, 2);
  assert.equal(f1[3], 1, 'ground floor picks street-level category');
  assert.equal(f2[3], 2, 'upper floor picks upper-floor category');

  // 야간 발광 세기: 낮 거의 0, 노을 중간, 밤 강함
  assert.ok(signNightGlow(0.04) < 0.01 && signNightGlow(0.52) > 1.0 && signNightGlow(1.15) > 5.0);
  assert.equal(signNightGlow(-1), 0);

  // 퇴화 면(길이 0) 및 좁은 면(L < 2.25)에서 NaN 없이 안전 처리
  const bld = { k: 3, pts: [0, 0, 20, 0, 20, 12, 0, 12], x0: 0, x1: 20, z0: 0, z1: 12, top: 14 };
  const degFaces = [
    { ax: 5, az: 12, bx: 5, bz: 12, st: 4.2, nx: 0, nz: 1, col: [0.8, 0.2, 0.2] },
    { ax: 5, az: 12, bx: 6.5, bz: 12, st: 4.2, nx: 0, nz: 1, col: [0.8, 0.2, 0.2] },
  ];
  const res = placeSigns({ faces: degFaces, blds: [bld], rd: () => false, bAt: () => [bld], H: () => 0 });
  assert.ok(res.every(it => Number.isFinite(it.x) && Number.isFinite(it.y) && Number.isFinite(it.z)), 'no NaN signs on short/degenerate faces');

  // createProjectingSigns 생성 및 GPU 해제(공유 shop.map은 해제하지 않고 자체 mesh,geo,mat만 해제)
  const scene = new THREE.Scene();
  const sharedMap = new THREE.Texture();
  let sharedDisposed = 0, ownDisposed = 0;
  sharedMap.addEventListener('dispose', () => sharedDisposed++);
  const layer = createProjectingSigns({
    scene,
    streamer: { root: { children: [] }, mats: { shop: { map: sharedMap, emissiveIntensity: 1.15 } }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {} },
    coll: new ChunkCollider(), isLowSpec: () => false, heightAt: () => 0,
  });
  assert.ok(layer.mesh.material.lightMapIntensity > 5.0, 'night glow active');
  for (const r of [layer.mesh, layer.mesh.geometry, layer.mesh.material]) r.addEventListener('dispose', () => ownDisposed++);
  layer.dispose();
  layer.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(ownDisposed, 3, 'mesh, geometry, material disposed once');
  assert.equal(sharedDisposed, 0, 'shared shop lightMap not disposed');
}

// 3. 전봇대 지반/이격 가드 및 GPU 해제 (poles + wires)
{
  const road = { c: 5, w: 6, pts: [[0, 0], [160, 0]] };
  const okPoles = placePoles({ roads: [road], heightAt: () => 12, isBlocked: () => false });
  assert.ok(okPoles.length >= 3 && okPoles.every(p => p.y === 12), 'grounded poles along alley');
  // NaN 지반은 배치 생략
  const nanPoles = placePoles({ roads: [road], heightAt: x => x > 60 ? NaN : 12, isBlocked: () => false });
  assert.ok(nanPoles.length > 0 && nanPoles.length < okPoles.length && nanPoles.every(p => Number.isFinite(p.y)), 'skips non-finite terrain height');

  const scene = new THREE.Scene();
  const poles = createStreetPoles({
    scene,
    manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, zones: [] },
    streamer: { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {} },
    coll: new ChunkCollider(), isLowSpec: () => false, heightAt: () => 0,
  });
  assert.equal(scene.children.length, 2, 'poles InstancedMesh + wires LineSegments');
  const pole = scene.children.find(c => c.isInstancedMesh).geometry;
  const delta = pole.morphAttributes.position[0];
  const base = pole.attributes.position;
  let box = false, sleeve = false, transformer = false;
  for (let i = 0; i < base.count; i++) {
    const y = base.getY(i);
    if (delta.getX(i) || delta.getY(i) || delta.getZ(i)) {
      assert.ok(y === 7 && Math.abs(delta.getY(i)) <= .5 && delta.getZ(i) < 0, 'only the transformer moves');
      transformer = true;
    }
    if (y > 2 && y < 3 && base.getZ(i) > .21) box = true;
    if (y > .4 && y < 1.2 && base.getZ(i) > .19) sleeve = true;
  }
  assert.ok(box && sleeve && transformer, 'fixed pole fittings and optional transformer');
  const wires = scene.children.find(c => c.isLineSegments);
  // 전선은 실제 굵기(3 cm)만큼만 화소를 채운다: 1080줄 화면에서 1 km 밖이면 1/10도 안 된다
  wires.material.onBeforeRender({ domElement: { height: 1080 } }, scene, new THREE.PerspectiveCamera(60, 16 / 9, .3, 9000));
  const thin = wires.material.userData.thinLine.value;
  assert.ok(wires.material.transparent && thin / 1000 > .01 && thin / 1000 < .1 && thin / 20 > 1, `far wires fade, near ones stay solid (${thin})`);
  let wireDisposed = 0;
  for (const r of [wires.geometry, wires.material]) r.addEventListener('dispose', () => wireDisposed++);
  poles.dispose();
  poles.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(wireDisposed, 2, 'wire geometry and material disposed cleanly');
}

// 4. 다세대 실외기 + 2층 방범창(it.s 음수 Z 거울 스케일) 행렬 검증 및 GPU 해제
{
  // 다세대 건물(k=2, 높이 14m, 20x12m, 면적 240m2), 도로 없는 쪽 벽에 방범창(s: [w, h, -1]) 생성
  const villa = { k: 2, pts: [40, 40, 60, 40, 60, 52, 40, 52], x0: 40, x1: 60, z0: 40, z1: 52, top: 14 };
  const units = placeUnits({ coll: [villa], rd: () => false, bAt: () => [villa], H: () => 0, ter: () => true });
  const bars = units.filter(u => u.s && u.s[2] === -1);
  assert.ok(bars.length > 0, `placed ${bars.length} 2nd-floor security bars`);

  const scene = new THREE.Scene();
  const coll = new ChunkCollider();
  coll.setChunk('0,0', [villa]);
  const layer = createWallUnits({
    scene,
    streamer: { root: { children: [] }, mats: {}, committedCount: 1, signRev: 0, hasTerrainAt: () => true, *roadWaysAround() {} },
    coll, isLowSpec: () => false, heightAt: () => 0,
  });
  const p = { x: 50, y: 0, z: 50 };
  for (let f = 0; f < 500 && (f < 5 || layer.busy || !layer.mesh.count); f++) {
    layer.update(1 / 60, p);
    await new Promise(r => setImmediate(r));
  }
  assert.ok(layer.mesh.count > 0, `wall units rendered (${layer.mesh.count})`);
  const M = layer.mesh.instanceMatrix.array;
  const det = i => {
    const o = i * 16;
    return M[o] * (M[o + 5] * M[o + 10] - M[o + 6] * M[o + 9])
      - M[o + 1] * (M[o + 4] * M[o + 10] - M[o + 6] * M[o + 8])
      + M[o + 2] * (M[o + 4] * M[o + 9] - M[o + 5] * M[o + 8]);
  };
  let mirrored = 0;
  for (let i = 0; i < layer.mesh.count; i++) if (det(i) < -0.5) mirrored++;
  assert.ok(mirrored > 0, `security bars preserve negative-Z mirror scale in instanceMatrix (${mirrored} mirrored)`);
  // A streamed stair mesh can be replaced by another with the same version.
  // Only the live rooftop batch at scene level must hide the bars.
  const nested = new THREE.Group();
  nested.getObjectByProperty = () => { throw Error('searched unrelated descendants for stair entries'); };
  scene.add(nested);
  const k = layer.items.findIndex((it, i) => det(i) < -.5);
  const it = layer.items[k], entry = dx => {
    const mesh = new THREE.Object3D();
    mesh.name = 'villa-stair-entry'; mesh.count = 1;
    mesh.instanceMatrix = { version: 1, array: new THREE.Matrix4().makeTranslation(it.x + dx, it.y, it.z).elements };
    scene.add(mesh); return mesh;
  };
  const update = () => layer.update(1 / 60, p);
  update();
  const first = entry(0);
  update(); assert.equal(det(k), 0);
  scene.remove(first);
  const next = entry(30);
  update(); assert.ok(det(k) < -.5);
  next.instanceMatrix.array[12] = it.x; next.instanceMatrix.version++;
  update(); assert.equal(det(k), 0);
  scene.remove(next);
  update(); assert.ok(det(k) < -.5);
  scene.remove(nested);
  layer.dispose();
  layer.dispose();
  assert.equal(scene.children.length, 0);
}

console.log('[PASS] kr-night-signs-realism: Korean night window curves, projecting signs, street poles, wall units/bars, GPU disposal');
process.exit(0);
