// The original UECO mesh already carries its own angle. Shared dimensions
// feed Blender, the platform slopes and the rotated safety barriers.
import {readFileSync, writeFileSync} from 'node:fs';

const id = 'civic-ulsan-ueco';
export const U = [.8713,.4908];
const [c,s] = U, scale = Math.hypot(c,s);
// B1 is the lowest floor. Use the slab under its windows as the GLB
// base. The game terrain drops about 24 m at the west
// corner. Only the retaining wall continues below this floor.
// Heights in the builder are in the original hall frame.
export const lowerFloor = -6.5;
const hallOffset = -.65;
export const deck = 2.42;
export const stair = {u:-9.39, v:-72.72, angle:8, half:2, run:.34, rise:.17, count:11, landing:1.18};
export const walk = {left:14,right:22,start:-76.4,end:-68,drop:.188};
export const columns = [-98,-86,-74,-62,-50,-38,23,35,47,59,71];
const round = q => +q.toFixed(8);
const world = ([u,v]) => [round(c*u-s*v),round(s*u+c*v)];
const phi = stair.angle*Math.PI/180, a = Math.cos(phi), b = Math.sin(phi);
export const stepPoint = (t,w) => [stair.u+t*a-w*b,stair.v+t*b+w*a];
const first = stair.run*stair.count, second = first+stair.landing, length = first+second;
const outer = stepPoint(length,-stair.half), inner = stepPoint(length,stair.half);
export const landing = [outer,[3.8,outer[1]],[3.8,-68],[inner[0],-68],inner];
export const edges = [
  [[-105.1,-54.4],[-112,-68]], [[-112,-68],[inner[0],-68]],
  [[3.8,-68],[walk.left,-68]], [[walk.right,-68],[84,-68]], [[84,-68],[84,-54.4]],
  [[84,-54.4],[80.1,-54.4]], [outer,landing[1]], [landing[1],landing[2]], [landing[3],inner],
];
const planting = [[-11,-69.46],[-2,-68.476],[-2,-68],[-11,-68]];
const lip = {end:-11.1, front:-68.4, bottom:.41, top:.11};
export const uecoLayout = {lowerFloor, deck, lip, stair, walk, landing, columns, edges, planting};

const box = (l,r,f,k) => [[l,f],[r,f],[r,k],[l,k]];
const strip = (t,v) => [stepPoint(t,-2),stepPoint(v,-2),stepPoint(v,2),stepPoint(t,2)];
// Slopes in game order [height,dz,offsetZ,dx,offsetX,optional stair rise].
function slope(h,origin,axis,m) {
  const [x,z] = world(origin), [dx,dz] = world(axis);
  return [h,round(m*dz/scale**2),-z,round(m*dx/scale**2),-x];
}

export function uecoWalk(site) {
  const yOff = round(hallOffset+lowerFloor);
  if (site.id!==id || site.ry!==0 || ![hallOffset,yOff].includes(site.yOff)) throw Error('Review UECO placement');
  const h = round(deck+hallOffset), m = stair.rise/stair.run;
  const flat = [h,0,0], plat = [];
  const floor = (points,slope) => plat.push({pts:points.map(world),slope});
  floor([[-112,-68],[84,-68],[84,-54.4],[-105.1,-54.4]], flat);
  floor(landing,flat);
  floor(box(walk.left,walk.right,walk.start,walk.end),
    slope(round(h-walk.drop),[0,walk.start],[0,1],walk.drop/(walk.end-walk.start)));
  for (const [start,flights] of [[0,2],[second,1]]) {
    const y = round(h-flights*stair.rise*stair.count);
    floor(strip(start,start+first),[...slope(y,stepPoint(start,0),[a,b],m),stair.rise]);
  }
  floor(strip(first,second),[round(h-stair.rise*stair.count),0,0]);
  // Retain the main walls and the closed lobby. A pedestrian on the raised
  // slabs clears their sides. A pedestrian below cannot enter the basement.
  // The door frames project 31 cm beyond the glass. Keep the two
  // returns and the ceiling in the same rotated frame as the door.
  const coll = [site.coll[0], {pts:box(-30,14,-60.91,-54.4).map(world),h:5.7}];
  const viewColl = [0,1];
  for (const p of plat.slice(0,3)) coll.push({pts:p.pts,h:round(h-.25)});
  const barrier = ([u,v],[x,z],height=h+1.1,w=.07) => {
    const q = w/Math.hypot(x-u,z-v), du = (z-v)*q, dv = (u-x)*q;
    const pts = [[u-du,v-dv],[u+du,v+dv],[x+du,z+dv],[x-du,z-dv]];
    coll.push({pts:pts.map(world),h:round(height)});
  };
  coll.push({pts:planting.map(world),h});
  // Below the west rail the retaining wall blocks the camera. Stop its
  // camera face at the end of the stone lip, before the stair landing.
  const [corner,front,...rest] = edges, end = [lip.end,walk.end];
  viewColl.push(coll.length);
  barrier(...corner);
  viewColl.push(coll.length);
  barrier(front[0],end);
  barrier(end,front[1]);
  for (const [p,q] of rest) barrier(p,q);
  // Only the 30 cm fascia projects 40 cm over the lower approach.
  viewColl.push(coll.length);
  coll.push({pts:box(front[0][0],lip.end,lip.front,walk.end).map(world),low:round(h-lip.bottom),h:round(h-lip.top)});
  for (const side of [-2,2]) barrier(stepPoint(0,side),stepPoint(length,side));
  for (const u of [walk.left,walk.right]) barrier([u,walk.start],[u,walk.end]);
  for (const u of columns) {
    viewColl.push(coll.length);
    barrier([u,-58.48],[u,-58.02],6.6,.23);
  }
  // The baked rotation cannot be expressed with an axis-aligned viewWall.
  // Include the underside of the lights (heights relative to the game anchor).
  viewColl.push(coll.length);
  coll.push({pts:box(-31.5,15.5,-64.45,-58.04).map(world),h:6.94,low:6.055});
  // The ramp heel, unlike the middle of the hall, stays level with the
  // arriving road on both the overview and the detailed terrain.
  return {...site,yOff,coll,plat,viewColl,walkSlope:true,groundOffset:[56.6828086,-60.45,1.641688]};
}

export function writeUecoWalk(file = new URL('../../../public/data/landmarks-meta.json',import.meta.url)) {
  const before = readFileSync(file,'utf8');
  const rows = JSON.parse(before).meta.filter(s => s.id===id);
  if (rows.length!==1) throw Error('Expected one Ulsan Exhibition and Convention Center');
  const old = JSON.stringify(rows[0]), next = JSON.stringify(uecoWalk(rows[0]));
  if (!before.includes(old)) throw Error('Review landmark catalog format');
  if (old!==next) writeFileSync(file,before.replace(old,next));
}
