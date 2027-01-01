// 밤하늘 달 원반(src/moon-disc.js): 달 방향에 놓이고, 해 쪽이 밝음(보름은 앞면 다, 상현은 서쪽 하늘 해 쪽인 오른쪽)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createMoonDisc, MOON_D } from '../src/moon-disc.js';
import { nightMoon } from '../src/sun-pos.js';
const cam = new THREE.PerspectiveCamera(65, 1, .3, 24e3); cam.position.set(10, 30, -5); cam.updateMatrixWorld();
const M = createMoonDisc();
// 보름(2026-12-24 22시): 해가 반대편이라 보는 쪽 성분이 거의 1
const full = nightMoon(37.57, 126.98, Date.parse('2026-12-24T12:00:00+09:00'), 22); assert.ok(full.up && full.frac > .98);
M.set(full); M.frame(cam); assert.ok(M.mesh.visible); assert.ok(M.mesh.material.uniforms.uL.value.z > .97, 'full moon lit face ' + M.mesh.material.uniforms.uL.value.z);
assert.ok(Math.abs(M.mesh.position.distanceTo(cam.position) - MOON_D) < 1); assert.ok(M.mesh.position.y > cam.position.y, 'above the horizon');
// 상현(2026-12-17 무렵, 저녁 19시 남쪽 하늘): 해는 서쪽 아래라 오른쪽(서쪽)이 밝음, 보는 쪽 성분은 0 가까이
const q = nightMoon(37.57, 126.98, Date.parse('2026-12-17T12:00:00+09:00'), 19); assert.ok(q.up && q.frac > .35 && q.frac < .7, 'half ' + q.frac);
M.set(q); M.frame(cam); const L = M.mesh.material.uniforms.uL.value; assert.ok(L.x > .7 && Math.abs(L.z) < .35, 'first quarter lit on the right ' + L.toArray());
// 달이 지평선 아래거나 null이면 숨김, 구름 덮개는 불투명도
M.set(null); assert.equal(M.mesh.visible, false); M.set(full, .3); assert.equal(M.mesh.material.uniforms.uK.value, .3);
const env = fs.readFileSync('src/environment.js', 'utf8');
assert.match(env, /moon\.set\(p0\.id === 'night' \? mn : null, 1 - ocv\);/); assert.match(env, /sunDrift\(dt, faced\); moon\.frame\(camera\);/); assert.match(env, /if \(moon\.on\) moon\.set\(sunAt\?\.moon, 1 - o\);/);
// At Seoul Plaza, before any animation step, the old disc filled the
// entire width of City Hall. Exercise both a cold night and a second site.
const view = new THREE.PerspectiveCamera(65, 16/9, .3, 24e3);
const live = createMoonDisc(view);
for (const [x,z] of [[-7,86],[-71,75],[7308,6353]]) {
  view.position.set(x,42,z);
  live.set(null);
  live.set(full);
  assert.ok(live.mesh.visible);
  const d = live.mesh.position.distanceTo(view.position);
  assert.ok(Math.abs(d-MOON_D)<.001,'moon must be positioned before the first frame');
  const diameter = 360/Math.PI * Math.atan(live.mesh.geometry.parameters.width/(2*d));
  assert.ok(Math.abs(diameter-.75)<1e-5);
  assert.ok(live.mesh.material.uniforms.uL.value.z>.97);
}
live.dispose();
M.dispose(); console.log('moon-disc OK');
