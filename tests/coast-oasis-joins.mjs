// 오아시스의 넓은 계단은 열마다 단높이가 다르다. 바닥 밑에서 받침과 직접 맞물리는지 확인한다.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { build, samples } from '../public/coast/oasis.js';

const x=-25584.5344, z=25074.43372, yaw=-Math.atan2(65,193), c=Math.cos(yaw), s=Math.sin(yaw);
const local=(u,h,v)=>new THREE.Vector3(c*u+s*v,h,-s*u+c*v);
for (const slope of [.026,-.026,0]) {
  const readings=new Map(samples({x,z}).map(p=>[String(p),4.46+slope*(c*(p[0]-x)-s*(p[1]-z))]));
  const {mesh}=build({THREE,x,z,height:(...p)=>readings.get(String(p))});
  mesh.updateMatrixWorld();
  function hit(point,direction,distance) {
    const ray=new THREE.Raycaster(local(...point).add(mesh.position),local(...direction));
    const first=ray.intersectObject(mesh)[0];
    assert.ok(first && Math.abs(first.distance-distance)<.001, '접합 위치 '+point);
  }
  const edges=[-22,-17,-11,-5,0,5,11,17,22];
  const v=-15.5+3.5*(15.5-10.84)/9;
  for (let i=1;i<edges.length;i++) {
    const a=edges[i-1], b=edges[i], u=(a+b)/2;
    const ground=4.46+Math.max(slope*a,slope*b)+.085-mesh.position.y;
    const h=ground+(1.29-ground)*4/9;
    hit([u,h+.2,v],[0,-1,0],.2);
    hit([u-1,h-.33,v],[1,0,0],1-.43/2);
  }
  for (const side of [-1,1]) {
    hit([-3,5.88,side*2.26],[1,0,0],.71); // 원통 받침
    hit([-5.9,8.2,side*2.75],[0,1,0],.11); // 조타실 지붕 아랫면
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
}
console.log('OASIS stair supports and wheelhouse joins passed');
