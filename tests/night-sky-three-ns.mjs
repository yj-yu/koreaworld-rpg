// 밤하늘(public/journey/night-sky.js)이 쓰는 THREE.X 가 게임이 실제로 주는 것(__game.THREE = src/three-ns.js 모음)에 모두 있는지.
// shots-1212-o: THREE.BackSide 가 three-ns 에 없어 side 가 기본(FrontSide)으로 떨어져 공이 스스로 가려짐(별 없음). 없는 이름은 ?? 대체값이어야 하고 그 값은 three 와 같아야 함
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as FULL from 'three';
import * as NS from '../src/three-ns.js';

const rd = p => fs.readFileSync(p, 'utf8');
// 게임이 넘기는 THREE 가 three-ns 인지(main.js G 의 THREE)
const main = rd('src/main.js');
assert.ok(/^import \* as THREE from '\.\/three-ns\.js';/m.test(main), 'main.js THREE is three-ns');
assert.ok(/const G = \{[\s\S]*?\bTHREE,[\s\S]*?\};/.test(main), '__game.THREE is that namespace');
const cdSrc = rd('public/journey/city-discovery.js');
assert.ok(cdSrc.includes('createNightSky({ THREE: G.THREE,'), 'city-discovery hands G.THREE to the night sky');

const src = rd('public/journey/night-sky.js');
const used = [...new Set([...src.matchAll(/\bTHREE\.([A-Za-z_][A-Za-z0-9_]*)/g)].map(m => m[1]))].sort();
assert.ok(used.length >= 5, 'symbols found: ' + used);
const missing = [];
for (const s of used) {
  if (s in NS && NS[s] !== undefined) continue;
  // 없으면 반드시 ?? 대체값, 그 값이 three 와 같음
  const m = src.match(new RegExp(`THREE\\.${s}\\s*\\?\\?\\s*([A-Za-z_0-9.]+)`));
  if (!m) { missing.push(s); continue; }
  const fb = /^\d+(\.\d+)?$/.test(m[1]) ? +m[1] : (await import('../public/journey/night-sky.js'))[m[1]];
  assert.equal(fb, FULL[s], `fallback for THREE.${s} equals three's value`);
}
assert.deepEqual(missing, [], 'every THREE.X used by night-sky.js exists on __game.THREE or has a ?? fallback');
// city-discovery 가 G.THREE 에서 쓰는 이름(열기 조건)도 있음
for (const m of cdSrc.matchAll(/G\?\.THREE\?\.([A-Za-z]+)/g)) assert.ok(NS[m[1]], 'three-ns has ' + m[1]);

// 게임 모음으로 실제로 만들면 안쪽 면(BackSide), 더하기 섞기, 공
const { createNightSky } = await import('../public/journey/night-sky.js');
const scene = new FULL.Scene();
const ns = createNightSky({ THREE: NS, scene, G: { st: { pos: { x: 0, z: 0 } }, env: { tod: 'night' }, weather: { mode: 'clear' } }, cities: [], toXZ: () => [1e6, 1e6], now: () => 0 });
assert.equal(ns.material.side, FULL.BackSide, 'dome renders its inside');
assert.equal(ns.material.blending, FULL.AdditiveBlending);
assert.ok(ns.mesh.geometry.type === 'SphereGeometry' && ns.material.type === 'ShaderMaterial');
assert.ok(ns.material.uniforms.uPole.value.isVector3);
// 그 밖의 재질 속성이 undefined 로 떨어지지 않음
for (const k of ['transparent', 'depthWrite', 'fog', 'toneMapped', 'side', 'blending']) assert.notEqual(ns.material[k], undefined, k);
ns.dispose();
// 같은 함정이 남지 않게: three-ns 에 BackSide 가 없다는 사실을 적어 둠(나중에 생기면 대체값이 그 값과 같음을 위에서 봄)
assert.ok(!('BackSide' in NS) || NS.BackSide === FULL.BackSide);

console.log(`[PASS] night sky three-ns: ${used.length} THREE symbols (${used.join(', ')}) all on __game.THREE (src/three-ns.js) or with a matching ?? fallback (BackSide -> 1); built from the game namespace the dome is BackSide + additive`);
