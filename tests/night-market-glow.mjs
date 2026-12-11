// 야시장 밤 불빛(gpu-a shots-1211-m 3: 노점이 밤에 어둡게 묻힘): 차양 제 색(빛 안 받는 재질), 차양 아랫면 따뜻한 빛 판, 바닥 빛 웅덩이(가산),
// 차양 앞 처진 전구 줄(화면 픽셀 크기 점, 14 m 에서도 보임)과 전선, 모두 톤매핑 없이. 그리기 8번(노점 4 + 불빛 4), 닫거나 멀어지면 모두 dispose
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const el = () => { const cls = new Set(); return { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; };
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });

const { createNightMarkets } = await import('../public/journey/night-market.js');
const bp = createNightMarkets(toXZ).markets.find(m => m.id === 'busan-bupyeong');
const at = (y, mo, d, h) => Date.UTC(y, mo - 1, d, 0) + (h - 9) * 36e5, fri = at(2026, 12, 11, 20);
const scene = new THREE.Scene(), GROUND = 12;
// 노점 줄: 동서로 난 5.8 m 골목(부산에서 고른 길과 같은 폭), 한 줄 5칸
const lane = [{ c: 3, w: 5.8, ax: bp.x - 30, az: bp.z + 20, bx: bp.x + 30, bz: bp.z + 20 }];
const G = { st: { mode: 'walk', onGround: true, camYaw: 0, pos: { x: bp.x, z: bp.z } }, THREE, scene, heightAt: () => GROUND, streamer: { roadSegsAround: () => lane, nearestRoad: () => null } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G });
cd.checkNight(bp.x, bp.z, fri);
const st = cd.nightStalls, n = st.n;
assert.equal(n, 5);
const stalls = scene.getObjectByName('journey-night-market'), glow = scene.getObjectByName('journey-night-market-glow');
assert.ok(stalls && glow && st.glow === glow);

// 1. 차양: 빛을 받지 않는 재질(밤에도 제 색), 등은 톤매핑 없이 밝게
const [roof, , , lamp] = stalls.children;
assert.ok(roof.material.isMeshBasicMaterial && roof.material.toneMapped === false, 'canopy reads in its own colour at night');
assert.ok(lamp.material.toneMapped === false && lamp.material.emissiveIntensity >= 3);

// 2. 불빛 묶음 4개
const by = k => glow.getObjectByName(k), under = by('canopy-underside'), pool = by('light-pool'), bulbs = by('string-bulbs'), wire = by('string-wire');
assert.deepEqual(glow.children.map(o => o.name), ['canopy-underside', 'light-pool', 'string-bulbs', 'string-wire']);
const lum = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
for (const o of [under, pool, bulbs]) assert.equal(o.material.toneMapped, false, o.name + ' not tone mapped (exposure .56 would dim it)');
assert.ok(lum(under.material.color) > 0.5, 'warm bright underside');
const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), nrm = new THREE.Vector3();
const roofY = i => { roof.getMatrixAt(i, m4); return p.setFromMatrixPosition(m4).y; };
for (let i = 0; i < n; i++) {
  under.getMatrixAt(i, m4); p.setFromMatrixPosition(m4);
  nrm.set(0, 0, 1).transformDirection(m4);
  assert.ok(Math.abs(Math.abs(nrm.y) - 1) < 1e-6, 'underside lies flat');
  assert.ok(p.y < roofY(i) - 0.06 && p.y > GROUND + 2, 'just below the canopy');
  pool.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); nrm.set(0, 0, 1).transformDirection(m4);
  assert.ok(Math.abs(nrm.y) > 0.999 && p.y > GROUND && p.y < GROUND + 0.1, 'pool on the ground');
  const [sx, sz] = st.at[i]; assert.ok(Math.hypot(p.x - sx, p.z - sz) < 0.5, 'pool under its stall');
}
assert.equal(under.count, n); assert.equal(pool.count, n);
// 웅덩이: 가산 혼합, 깊이 안 씀, 가운데 밝고 가장자리 0
assert.equal(pool.material.blending, THREE.AdditiveBlending); assert.equal(pool.material.depthWrite, false); assert.ok(pool.material.polygonOffset);
const img = pool.material.map.image, R = img.width, A = (i, j) => img.data[(j * R + i) * 4 + 3];
assert.ok(A(R / 2, R / 2) > 200 && A(0, R / 2) === 0 && A(0, 0) === 0, 'radial falloff');
// 전구: 노점마다 7개, 화면 픽셀 크기(멀리서도 같은 크기) 5 px, 차양 앞 끝 아래로 처짐, 따뜻한 두 색
const pos = bulbs.geometry.getAttribute('position');
assert.equal(pos.count, 7 * n);
assert.ok(bulbs.material.sizeAttenuation === false && bulbs.material.size >= 4 && bulbs.material.vertexColors);
for (let i = 0; i < n; i++) {
  const ry = roofY(i), ys = [];
  for (let k = 0; k < 7; k++) { const y = pos.getY(i * 7 + k); ys.push(y); assert.ok(y < ry && y > ry - 0.5, 'bulbs hang just under the canopy edge'); }
  assert.ok(ys[3] < ys[0] - 0.2 && Math.abs(ys[0] - ys[6]) < 1e-6, 'string sags in the middle');
}
// 14 m 거리, 시야 75°, 화면 높이 1080 px 에서 전구 사이 간격(0.47 m)이 점 크기보다 커서 줄로 읽힘
const gap = Math.hypot(pos.getX(1) - pos.getX(0), pos.getY(1) - pos.getY(0), pos.getZ(1) - pos.getZ(0));
const pxAt14 = gap / (2 * 14 * Math.tan(37.5 * Math.PI / 180)) * 1080;
assert.ok(pxAt14 > bulbs.material.size * 2, `bulb spacing ${pxAt14.toFixed(0)} px at 14 m`);
const cols = bulbs.geometry.getAttribute('color'); assert.ok(lum(new THREE.Color(cols.getX(0), cols.getY(0), cols.getZ(0))) > 0.8);
assert.equal(wire.geometry.getAttribute('position').count, 2 * 6 * n, 'wire segments between bulbs');

// 3. 그리기 수: 노점 4 + 불빛 4
let draws = 0; scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) draws++; });
assert.equal(draws, 8);

// 4. 닫으면 노점과 불빛 모두 장면에서 빠지고 dispose(기하 8, 재질 8, 텍스처 1)
let gd = 0, md = 0, td = 0;
for (const g of [stalls, glow]) for (const o of g.children) { o.geometry.addEventListener('dispose', () => gd++); o.material.addEventListener('dispose', () => md++); }
pool.material.map.addEventListener('dispose', () => td++);
cd.checkNight(bp.x, bp.z, at(2026, 12, 11, 23.6));
assert.equal(cd.nightStalls, null);
assert.ok(!scene.getObjectByName('journey-night-market') && !scene.getObjectByName('journey-night-market-glow'));
assert.deepEqual([gd, md, td], [8, 8, 1]);
console.log('[PASS] night market glow: unlit canopies, warm underside, additive light pool, sagging pixel-size string bulbs and wire, not tone mapped, 8 draw calls, all disposed');
