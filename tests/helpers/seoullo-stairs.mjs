// Ground-to-deck round trips on the two real Near tiles. Coordinates are
// independent of the Blender recipes, including the last step onto pavement.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { heightAt } from '../../scripts/bake-props.mjs';
import { createWalking } from '../../src/walking.js';

const spiral = Array.from({ length: 33 }, (_, i) => {
  const a = i * Math.PI / 16;
  return [-558.9 + 4.29 * Math.sin(a), 1079.97 + 4.29 * Math.cos(a)];
});
const stairs = [
  ['Hoehyeon', 55.76, 50.30, [[-275.1,1067.3], [-276.42,1064.64], [-283.45,1050.8], [-270.05,1044.96]]],
  ['Clock plaza', 53.44, 40.94, [[-377,1106.4], [-376.50,1112.53], [-376.12,1113.84], [-407.60,1114.68]]],
  ['Station tower', 46.77, 30.53, [[-558.9,1090], [-558.75,1084.93], ...spiral, [-558.9,1085.56]]],
  ['Malli', 42.04, 30.71, [[-812.9,1124.5], [-816.52,1121.94], [-835.71,1111.80]]],
  ['North', 39.39, 31.97, [[-803.7,1030.4], [-805.16,1031.86], [-820.29,1028.47]]],
  ['Median', 39.55, 30.61, [[-792.7,1174.4], [-791.81,1186.66], [-792.61,1227.70]]],
];

// Walk down the middle and run on both sides of a bend. A pole halfway
// through the spiral used to hit a shoulder while leaving the centre clear.
function offset(path, d) {
  const normals = path.slice(1).map(([x,z], i) => {
    const dx = x-path[i][0], dz = z-path[i][1], len = Math.hypot(dx,dz);
    return [-dz/len, dx/len];
  });
  return path.map(([x,z], i) => {
    const [a,b] = normals[i-1] ?? normals[i];
    const [c,e] = normals[i] ?? normals[i-1];
    const k = d / (1+a*c+b*e);
    return [x+k*(a+c), z+k*(b+e)];
  });
}

export function checkStairs(lm, coll) {
  const surface = (x,z,y,step) => Math.max(heightAt(x,z), lm.platformAt(x,z,y,step));
  let frames = 0, largestStep = 0;
  for (const [name, top, base, path] of stairs) {
    for (const side of [0,-.25,.25]) for (const up of [false,true]) {
      const points = offset(path, side);
      if (up) points.reverse();
      const [x,z] = points[0], speed = side === 0 ? 1.4 : 5, fps = side === 0 ? 30 : 60;
      const label = [name, up ? 'up' : 'down', side].join(' ');
      const pos = new Vector3(x, up ? base : top, z);
      const st = { pos, vy:0, onGround:true, yaw:0, walkPhase:0 };
      const keys = new Set(['KeyW']);
      if (side) keys.add('ShiftLeft');
      const person = {position:pos.clone(), rotation:{set(){}}, userData:
        Object.fromEntries(['la','ra','ll','rl'].map(k => [k,{rotation:{}}]))};
      const { updateWalk } = createWalking([coll,st,{},{},keys,new Vector3()],
        [heightAt,surface,()=>{},()=>person], {});
      for (let i = 1; i < points.length; i++) {
        const [px,pz] = points[i-1], [qx,qz] = points[i];
        const dx = qx-px, dz = qz-pz;
        const duration = Math.hypot(dx,dz)/speed, n = Math.ceil(duration*fps);
        st.camYaw = Math.atan2(dx,dz)-Math.PI;
        for (let j = 1; j <= n; j++) {
          const oldY = pos.y;
          updateWalk(duration/n);
          const step = Math.abs(pos.y-oldY);
          largestStep = Math.max(largestStep, step);
          frames++;
          const drift = Math.hypot(pos.x-px-dx*j/n, pos.z-pz-dz*j/n);
          if (!(st.onGround && step <= .201 && drift <= .02)) {
            const where = [pos.x,pos.y,pos.z].map(v => v.toFixed(2));
            assert.fail(label+' near '+where+' grounded '+st.onGround+' step '+step+' drift '+drift);
          }
        }
      }
      assert.ok(Math.abs(pos.y - (up ? top : base)) <= .201, label+' wrong level');
      const [bx,bz] = up ? points[0] : points.at(-1);
      assert.ok(!coll.inTrafficLane(bx,bz,heightAt(bx,bz)), label+' ends in a traffic lane');
    }
  }
  console.log('Seoullo stairs', frames, 'frames, largest vertical step', Math.ceil(largestStep*100), 'cm');
}
