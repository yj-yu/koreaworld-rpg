// Mallidong Plaza. Bake the stone apron into the west end of the existing
// walkway. Keep the art, the small occupied parcel and the road tiles clear.
import assert from 'node:assert/strict';
import { ShapeUtils, Vector2 } from 'three';
import { heightAt } from '../bake-props.mjs';

// Inset from OSM 631259840 to retain the game kerbs. x,z in city metres.
const rim = [
  [-897.4,1259.9],[-875.1,1246.3],[-857.2,1239.5],[-841.4,1235.9],
  [-823.5,1234.6],[-814.2,1233.0],[-810.2,1229.1],[-809.7,1203.5],
  [-811.5,1190.0],[-811.1,1164.0],[-810.3,1149.2],[-811.8,1101.1],
  [-835.8,1101.0],[-832.9,1134.6],[-834.9,1151.8],[-848.8,1177.4],
  [-858.6,1194.8],[-876.7,1218.8],[-894.1,1245.2],
];
const kiosk = [[-844.56,1224.65],[-841.64,1220.95],[-843.51,1219.59],[-844.02,1220],[-848.78,1217.26],[-850.43,1219.85]];
const lens = Array.from({ length:24 }, (_,i) => {
  const a = Math.PI * i / 12;
  return [-832.82 + 19.02 * Math.cos(a), 1203.62 + 19.02 * Math.sin(a)];
});

// Cut at each 10 m terrain grid line and along each NE to SW diagonal.
// Clip in world space so neighbouring cells keep exactly the same seam.
function half(poly,axis,limit,sign) {
  const out = [];
  const dist = ([x,z]) => (limit - x*axis[0] - z*axis[1])*sign;
  for (let i=0;i<poly.length;i++) {
    const a=poly[i], b=poly[(i+1)%poly.length], u=dist(a), v=dist(b);
    if (u>=-1e-7) out.push(a);
    if (u*v<0 && Math.min(Math.abs(u),Math.abs(v))>1e-7) {
      const k=u/(u-v);
      out.push([a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k]);
    }
  }
  return out;
}
const first = xs => Math.floor(Math.min(...xs)/10)*10;
function apron() {
  const vertices = ring => ring.map(([x,z]) => new Vector2(x,z));
  const data = [...rim,...lens,...kiosk];
  const shapes = ShapeUtils.triangulateShape(vertices(rim), [vertices(lens), vertices(kiosk)]);
  const polys = [];
  let area=0;
  for (const face of shapes) {
    const q = face.map(i=>data[i]);
    const xs = q.map(a=>a[0]), zs = q.map(a=>a[1]);
    for (let x=first(xs); x<Math.max(...xs); x+=10)
      for (let z=first(zs); z<Math.max(...zs); z+=10) {
        const col = half(half(q,[1,0],x,-1),[1,0],x+10,1);
        const box = half(half(col,[0,1],z,-1),[0,1],z+10,1);
        for (const sign of [-1,1]) {
          const tile = half(box,[1,1],x+z+10,sign);
          if (tile.length<3) continue;
          const weight = ShapeUtils.area(vertices(tile));
          if (Math.abs(weight)<.003) continue;
          if (weight>0) tile.reverse();
          area += Math.abs(weight);
          polys.push(tile.map(([u,v])=>[u,heightAt(u,v)+.034,v]));
        }
      }
  }
  const size = q=>Math.abs(ShapeUtils.area(vertices(q)));
  assert.ok(Math.abs(area - size(rim)+size(lens)+size(kiosk)) < .06);
  return polys;
}

const trees = [];
// Young columnar trees in loose ranks towards the road. Keep the centre
// open for the west stair, the accessible path and views over the louvres.
for (const [x,z,n] of [[-813.9,1144,9],[-818.8,1154,6],[-823.7,1164,4],[-828.6,1174,2]]) {
  for (let i=0;i<n;i++) trees.push([x,z+5*i]);
}
for (const x of [-816,-823,-830,-837]) trees.push([x,1228.7]);
const lights = [[-813,1151],[-813.3,1176.5],[-812.6,1197.5],[-812.5,1223],[-833.2,1231.6]];
const benches = [[-825,1182,0],[-816,1160,0],[-844.5,1230.4,-1.57]];
function plant([x,z,yaw=0]) {
  return [x,heightAt(x,z)+.034,z,yaw];
}
process.stdout.write(JSON.stringify({
  stone:apron(), trees:trees.map(plant), lights:lights.map(plant), benches:benches.map(plant),
}));
