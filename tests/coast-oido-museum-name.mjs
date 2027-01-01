// 유리문 쪽으로 걸어올 때 경사진 현관 벽이 한글 여덟 글자를 가리지 않는다.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { build } from '../public/coast/oido-museum.js';

const yaw = Math.atan2(13.3,45.4), c = Math.cos(yaw), s = Math.sin(yaw);
const eye = new THREE.Vector3(-5.385*c+13.5*s,1.65,5.385*s+13.5*c);
const ray = new THREE.Raycaster(), center = new THREE.Vector3(), corner = new THREE.Vector3();
for (const slope of [0,.14]) {
  const {mesh} = build({THREE,x:0,z:0,height:(x,z)=>slope*x+.03*z});
  mesh.updateMatrixWorld();
  const origin = eye.clone().add(mesh.position);
  const {attributes:{position,color},index} = mesh.geometry;
  assert.ok(index.count/3 <= 3100);
  const letters = Array(8).fill(0);
  for (let i=0;i<index.count;i+=3) {
    center.set(0,0,0);
    for (let j=0;j<3;j++) center.add(corner.fromBufferAttribute(position,index.getX(i+j)));
    center.divideScalar(3);
    const u = center.x*c-center.z*s, v = center.x*s+center.z*c;
    if (Math.abs(u+5.385)>1.1 || center.y<3 || center.y>3.5 || v<7 || v>8) continue;
    const wall = 7.48+(center.y-2.91)*(11.1-7.48)/(8.7-2.91);
    assert.ok(v-wall>.01 && v-wall<.05);
    const slot = Math.floor((u+5.385)/.247+4);
    assert.ok(slot>=0 && slot<8);
    letters[slot]++;
    ray.set(origin,corner.subVectors(center,eye).normalize());
    const hit = ray.intersectObject(mesh)[0];
    assert.ok(hit && Math.abs(hit.distance-eye.distanceTo(center))<.001);
    const k = hit.face.a;
    assert.ok(Math.max(color.getX(k),color.getY(k),color.getZ(k))<.12);
  }
  assert.ok(letters.every(n=>n>=8));
  mesh.geometry.dispose();
  mesh.material.dispose();
}
console.log('오이도박물관 현관 한글 가시성 통과');
