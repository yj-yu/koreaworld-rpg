// 수평으로 정확히 45도, 135도 방향을 볼 때 (__game.shot 의 흔한 값) 하늘 상자 꼭짓점의
// 클립 좌표 w가 0이 되면 원근 보간이 깨져 하늘이 단색 삼각형으로 그려진다.
// 하늘 상자를 돌려 두어 정수 도 단위 시선에서는 어떤 꼭짓점도 w = 0 근처에 오지 않는지 본다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const m = src.match(/const sky = new Sky\(\);[^\n]*sky\.rotation\.y = ([\d.]+);/);
assert.ok(m, 'the sky box keeps a yaw offset');
const yaw = +m[1], half = 25000;
let worst = Infinity;
for (let deg = 0; deg < 360; deg += .5) {
  const h = deg * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h);
  for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    // three.js의 Y축 회전: x' = x cos + z sin, z' = -x sin + z cos
    const x = half * (cx * Math.cos(yaw) + cz * Math.sin(yaw)), z = half * (-cx * Math.sin(yaw) + cz * Math.cos(yaw));
    worst = Math.min(worst, Math.abs(fx * x + fz * z));
  }
}
assert.ok(worst > 20, `a sky box corner comes within ${worst.toFixed(2)} m of the eye plane at a half degree heading`);
console.log(`PASS sky-box-corner (closest corner ${worst.toFixed(0)} m from the eye plane)`);
