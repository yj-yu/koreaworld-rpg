// public/tools/what-is.js(콘솔 도구, 번들 밖): 카메라 앞 원뿔 안 메시,인스턴스를 이름,크기,기울기로. 실제 three 장면
// Run: node tests/what-is.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { whatIs } from '../public/tools/what-is.js';

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 1000);
camera.position.set(0, 1.7, 0); camera.lookAt(-10, 1.7, 0); camera.updateMatrixWorld(); // 서쪽(270도)을 봄
// 벤치 층(이름 있는 부모 안): 0 = 바로 서쪽 8 m 에 Z 축으로 90도 세워진 좌판, 1 = 서쪽 12 m 바르게 놓인 좌판, 2 = 동쪽(뒤) 5 m
const grp = new THREE.Group(); grp.name = 'block-yards'; scene.add(grp);
const seat = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial(), 3);
grp.add(seat);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), put = (i, x, z, q) => seat.setMatrixAt(i, M.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1.6, .06, .4)));
put(0, -8, .3, Q.clone().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2));
put(1, -12, -.5, Q.clone().setFromAxisAngle(new THREE.Vector3(0, 1, 0), .4));
put(2, 5, 0, new THREE.Quaternion());
// 세워진 판(높이 1.6, 두께 0.05) 메시 하나, 원뿔 밖(북쪽 20 m) 메시 하나, 큰 지형 판
const plank = new THREE.Mesh(new THREE.BoxGeometry(.4, 1.6, .05), new THREE.MeshBasicMaterial()); plank.name = 'odd-plank'; plank.position.set(-6, .8, -.4); scene.add(plank);
const off = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()); off.name = 'off-cone'; off.position.set(-2, 0, -20); scene.add(off);
const ground = new THREE.Mesh(new THREE.BoxGeometry(500, 1, 500), new THREE.MeshBasicMaterial()); ground.name = 'terrain'; ground.position.set(-25, 1.2, 0); scene.add(ground);
const G = { THREE, scene, camera };
const r = whatIs(G);
const by = n => r.filter(x => x.name === n);
assert.equal(by('block-yards').length, 2, 'two bench instances ahead, not the one behind');
const up = by('block-yards').find(x => x.i === 0), flat = by('block-yards').find(x => x.i === 1);
assert.ok(up.flags.includes('tilt') && up.tilt === 90 && up.d === 8.2, JSON.stringify(up));
assert.ok(!flat.flags && flat.tilt === 0 && flat.size === '1.60 x 0.06 x 0.40', JSON.stringify(flat));
assert.ok(by('odd-plank')[0]?.flags === 'plank', JSON.stringify(by('odd-plank')));
assert.equal(by('off-cone').length, 0); assert.equal(by('terrain').length, 0, 'big meshes left out by default');
assert.equal(whatIs(G, { all: true, maxD: 40 }).filter(x => x.name === 'terrain').length, 1, 'all: true keeps them');
assert.ok(r.every((x, k) => !k || r[k - 1].ang <= x.ang), 'sorted by angle');
assert.deepEqual(whatIs({}), [], 'no game: empty');
assert.ok(!/[\u00b7\u2013\u2014]/.test(readFileSync(new URL('../public/tools/what-is.js', import.meta.url), 'utf8')));
console.log(`[PASS] what-is: names instances in a cone in front of the camera with size and tilt, flags a bench rotated 90 degrees (tilt) and a standing plank, skips behind, off-cone and huge meshes`);
process.exit(0);
