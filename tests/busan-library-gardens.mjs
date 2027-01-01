// 부산도서관. Decimetres on the 10 m game triangles. The same doors
// and colonnades before and after the detailed terrain arrives.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const id = 'lib-busan-library';
const offline = [
  557,563,569,576,582,588,595,601,607,614,620,626,633,639,
  559,566,572,578,585,591,597,604,610,616,623,629,635,642,
  562,568,575,581,587,594,600,606,613,619,625,632,638,644,
  565,571,577,584,590,596,603,609,615,622,628,634,641,647,
  567,574,580,586,593,599,605,612,618,624,631,637,643,650,
  570,576,583,589,595,602,608,614,620,627,633,639,646,652,
  573,579,585,591,598,604,610,617,623,629,636,642,648,655,
  575,581,588,594,600,607,613,619,626,632,638,645,651,657,
  578,584,590,597,603,609,616,622,628,635,641,647,654,660,
  580,587,593,599,606,612,618,625,631,637,644,650,656,663,
  583,589,596,602,608,615,621,627,634,640,646,653,659,665,
  586,592,598,605,611,617,624,630,636,642,649,655,661,668,
  588,594,601,607,613,620,626,632,639,645,651,658,664,670,
  591,597,603,610,616,622,629,635,641,648,654,660,667,673,
  593,600,606,612,619,625,631,638,644,650,657,663,669,676,
];
const detail = [
  60,59,60,60,60,61,61,65,61,60,63,68,70,70,
  60,62,60,60,61,61,62,62,64,61,64,69,70,70,
  60,60,61,61,64,62,63,64,68,64,65,69,70,70,
  60,60,60,60,61,63,68,65,69,69,69,70,70,70,
  60,60,60,60,60,62,68,66,68,74,74,73,71,70,
  60,60,60,60,60,62,68,67,69,71,73,78,74,71,
  60,60,60,60,60,62,68,68,71,73,74,79,78,77,
  60,60,60,60,62,64,69,73,76,77,78,80,80,82,
  61,61,61,61,65,69,70,71,71,71,75,79,80,83,
  66,66,66,66,68,70,70,70,70,70,74,79,80,84,
  68,70,74,73,73,73,73,73,72,71,74,79,80,84,
  81,74,75,75,79,79,79,79,77,73,75,79,80,84,
  87,81,79,79,79,79,79,79,83,77,78,80,80,84,
  92,89,85,87,84,82,82,82,83,84,82,82,82,85,
  83,85,85,85,85,85,85,86,90,89,88,88,88,89,
];

const parts = await readParts(id);
assert.equal(parts.length,1);
const [{indices,standardCount,vertices}] = parts;
assert.ok(indices.length/3<=12350 && standardCount/3<=4000);
for (const {x,y,z} of vertices) assert.ok(Math.hypot(x,z)<48 && y<=25.31);

const {e,load,world,walk,floor,heightAt,ray,probe,citizen,lm,coll} =
  await approach(id,177050,265520,14,15);
const yaw = -10.6*Math.PI/180, c=Math.cos(yaw), s=Math.sin(yaw);
const point = (u,v) => [u*c+v*s,v*c-u*s];
const at = (u,v,h) => [...point(u,v),h];
const coords = (u,v) => world(...point(u,v));
const ground = (u,v) => {
  const p = coords(u,v), g = heightAt(...p);
  return floor(...p,g,2.5)-e.y;
};
// Side panels run into the camera's 1.35 m corner blend. Include them
// in the passage tests and check the full 7 m along the five open lanes.
const doors = [-2.12,-1.23,-.34,.58,1.48];
const lanes = [-2.88,...doors,2.18];
const hit = (u,v,y) => {
  const [x,z] = coords(u,v);
  return coll.push({x,z},.35,e.y+y+.5);
};

for (const [grid,y] of [[offline,62.470738],[detail,7.364073]]) {
  const stats = load(grid,y);
  for (const run of [false,true]) {
    const both = (a,b) => { walk(a,b,run); walk(b,a,run); };
    // From just inside the southern kerb to the recessed lobby.
    for (const u of lanes) both(at(u,53.8,null),at(u,32.76,.36));
    both(point(-23,38.5),point(23,38.5));
    both(point(-41,28.96),point(-15.35,28.96));
    both(point(38.3,29.10),point(6.95,29.10));
    // The fourth floor is reached separately. Its cafe-side paths must
    // remain distinct from the two sheltered routes directly underneath.
    both(at(-15.71,13.6,16.3),at(-15.71,26.24,16.3));
    both(at(-15.71,22.92,16.3),at(-28.4,22.92,16.3));
    both(at(7.37,13.5,16.3),at(7.37,27.8,16.3));
    both(at(7.37,17.82,16.3),at(27.42,17.82,16.3));
  }
  for (const u of lanes) {
    assert.ok(hit(u,32.4,.36));
    let previous;
    for (let j=0; j<=210; j++) {
      const h=ground(u,32.76+j*.1);
      if (j) assert.ok(Math.abs(h-previous)<.01,'abrupt grade '+[j,u,h,previous]);
      previous=h;
    }
    for (const v of [32.76,33.51,35.5,36.85,40.2,48.3]) {
      citizen(...point(u,v));
      for (const low of [true,false]) probe(...point(u,v),low);
    }
    for (const low of [true,false]) {
      const [x,z]=point(u,33.33);
      const glass=ray(x,1.96,z,-s,0,-c,low);
      assert.ok(glass>.94 && glass<1.16,'missing lobby glazing '+glass);
    }
  }
  for (const [u,v] of [[-20.2,30.15],[12.6,30.15],[29.4,-20.15],[-29.4,9.85],
    [-17.58,23.84],[7.48,23.84]]) assert.ok(hit(u,v,ground(u,v)),'seat or post '+[u,v]);
  for (const u of [-25,-18,8.55,14.32,24.36]) {
    citizen(...point(u,29.16));
    for (const low of [true,false]) probe(...point(u,29.16),low);
  }
  for (const [u,v] of [[-15.91,21.53],[-27.33,23],[7.12,20.45],[24.42,18.73]]) {
    for (const low of [true,false]) probe(...point(u,v),low);
  }
  for (const [u,v] of [[-16.12,22.8],[8.1,20.65]]) {
    assert.ok(ground(u,v)<1.15);
    assert.ok(Math.abs(floor(...coords(u,v),e.y+16.3,.19)-e.y-16.3)<.001);
    citizen(...point(u,v));
  }
  for (const u of lanes) {
    const [x,z]=coords(u,33.7), head = new Vector3(x,e.y+1.96,z);
    for (const sign of [-1,1]) {
      const angle = .12, d = Math.cos(angle)*sign;
      const eye = head.clone().addScaledVector(new Vector3(s*d,Math.sin(angle),c*d),7);
      createWalkCamera(coll)(eye,head,1/30);
      const arm = eye.distanceTo(head);
      if (sign>0) assert.ok(arm>(doors.includes(u)?6.99:4.55));
      else assert.ok(arm>.6 && arm<1.51);
      const sight=eye.clone().sub(head).normalize();
      for (const low of [true,false]) assert.ok(ray(x-e.x,1.96,z-e.z,...sight.toArray(),low)>arm+.08);
    }
  }
  assert.ok(stats.peak<.036 && stats.clear>3.4 && stats.gap<.025,JSON.stringify(stats));
  console.log(id,y,stats);
}
lm.dispose();
await checkCameras({[id]:{
  baked:[0,0,yaw],
  doors:[...doors.map(u=>[u,32.2,0,1,.36]),
    [-14.72,22.82,-1,0,16.3],[6.32,17.74,1,0,16.3]],
  posts:[-29.4,-20.2,12.6,21,29.4].map(u=>[u,30.15,0,1,.36]),
}});
