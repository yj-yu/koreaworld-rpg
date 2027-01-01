// 각원사 청동대불. 워커가 보낸 단일면을 실제 장면과 충돌기에 붙여 앞뒤를 확인한다.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { survey, assemble } from '../public/coast/assemble.js';
import { install } from '../public/coast/attach.js';

const kit = new URL('../src/props/scenery-kit.js', import.meta.url).href;
const origin = { lat:37.5665, lon:126.978, kx:88237.38064104556, kz:110950 };
const x = (127.19688-origin.lon)*origin.kx, z = (origin.lat-36.835157)*origin.kz;
const site = { id:'gagwonsa', x, z, origin };
const { points } = await survey(site);
assert.deepEqual(points[0], [x,z]);
assert.equal(points.length, 17);
const scene = new THREE.Scene(), collider = new ChunkCollider();
// 내장 빠름과 상세는 같은 표고다. 나머지 두 행은 공개 빠름과 상세다.
const terrain = [
  [216.34,215.9,216.077,216.297,216.532,216.738,216.883,216.946,216.916,216.799,216.599,216.357,216.117,215.927,215.797,215.735,215.786],
  [181.344,180.53,180.686,180.95,181.291,181.639,181.943,182.156,182.245,182.196,182.018,181.737,181.397,181.048,180.748,180.549,180.487],
  [183.899,183.312,183.464,183.679,183.895,184.094,184.276,184.413,184.484,184.466,184.238,183.939,183.66,183.432,183.318,183.364,183.256],
];

for (const heights of terrain) {
  const { value:data } = await assemble(kit, site, heights);
  const { y, pos, colors, normals, indices } = data;
  assert.ok(indices.length/3 <= 10920 && pos.every(Number.isFinite));
  assert.ok([pos,colors,normals,indices].reduce((n,a) => n+a.byteLength,0) <= 650000);
  assert.ok(indices.every(i => i*3 < pos.length));
  assert.equal(normals.length, pos.length);
  assert.equal(colors.length, pos.length);
  let bottom = Infinity, top = -Infinity;
  for (let i=0; i<pos.length; i+=3) {
    bottom = Math.min(bottom, pos[i+1]);
    top = Math.max(top, pos[i+1]);
    assert.ok(Math.abs(Math.hypot(normals[i],normals[i+1],normals[i+2])-127) < 1);
  }
  assert.ok(y+bottom < Math.min(...heights) && y+.47 > Math.max(...heights));
  assert.ok(Math.abs(top-15) < .02);
  const leave = install(THREE, scene, { st:{}, streamer:{collider} }, site, data);
  scene.updateMatrixWorld();
  assert.equal(scene.children.length, 1);
  const [mesh] = scene.children;
  assert.ok(mesh.material.side === THREE.FrontSide && !mesh.material.map && mesh.material.vertexColors);
  const front = new THREE.Vector3(-Math.cos(.334),0,Math.sin(.334));
  const right = new THREE.Vector3(front.z,0,-front.x);
  function depth(u, h, side=1) {
    const eye = new THREE.Vector3(x,y+h,z).addScaledVector(right,u).addScaledVector(front,9*side);
    const ray = new THREE.Raycaster(eye,front.clone().multiplyScalar(-side));
    return 9-ray.intersectObject(mesh)[0].distance;
  }
  assert.ok(depth(0,12.08)>1.5 && depth(0,12.08,-1)>1.2, '코와 뒤통수');
  assert.ok(depth(-2.65,9.12)>3.4 && depth(2.12,5.37)>3.7, '두 손의 높이와 방향');
  for (let i=1; i<points.length; i++) {
    const [X,Z] = points[i], p = new THREE.Vector3(x+1.01*(X-x),heights[i],z+1.01*(Z-z));
    assert.ok(collider.push(p,.35,p.y+.5));
    assert.ok(Math.hypot(p.x-x,p.z-z)>5.7);
    p.set(x+1.15*(X-x),heights[i],z+1.15*(Z-z));
    assert.ok(!collider.push(p,.35,p.y+.5), '기단 둘레 보행');
  }
  leave();
  assert.equal(scene.children.length, 0);
  assert.equal(collider.extra.length, 0);
}
console.log('각원사 청동대불 단일면과 기단 보행 확인');
