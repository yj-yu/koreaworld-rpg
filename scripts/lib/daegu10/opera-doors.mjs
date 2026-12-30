// Site coordinates from the existing OSM plan. u follows the long side
// east-southeast and v runs out to the main road. All lengths in metres.
import { readFileSync, writeFileSync } from 'node:fs';
import { even, spline } from './util.mjs';

export const id = 'daegu-opera-house';
export const ANGLE = Math.atan2(24, 82.5);
const c = Math.cos(ANGLE), s = Math.sin(ANGLE), q = n => +n.toFixed(5);
export const world = (u,v) => [q(u*c-v*s), q(u*s+v*c)];
export const plan = even(spline([[9,32.2],[18,31],[26.5,26.8],[33,18],[36.6,7],[36.8,-6],[34.6,-21]],6),30);
export const rim = even(spline([[7.2,32.4],[8,34.4],[18.5,33.6],[28,29],[35.2,19.2],[39,7.6],[39.2,-6.5],[36.8,-22]],5),34);
export const posts = [-11.85,-4.85,2.15,9.15];
export const anchor = world(21,22);

// The plaza vestibule replaces bays 17..20. A pair of smaller doors fits
// between the middle two street posts. Depths and grades are estimates.
// Each apron falls away in three directions, into the active terrain.
// Keep both sills exposed on the 10 m grid and on the offline overview.
function opening(a,b,leaves,h,wing,fall) {
  const du=b[0]-a[0], dv=b[1]-a[1], w=Math.hypot(du,dv)/2;
  const tx=du/(2*w), tz=dv/(2*w), u=(a[0]+b[0])/2, v=(a[1]+b[1])/2;
  return {u,v,tx,tz,w,leaves,h,wing,fall,back:-.41,lip:1.04,edge:7.18,taper:.081};
}
export const plaza = opening(plan[17],plan[21],4,.246,4.75,.063);
export const street = opening([-3.99,28],[1.29,28],2,.153,6.14,.078);
export const doors = [plaza,street];
const point = (d,t,o) => [d.u+d.tx*t-d.tz*o,d.v+d.tz*t+d.tx*o];
export const front = (d,t,o) => world(...point(d,t,o));
export function local(d,x,z) {
  const a=x*c+z*s-d.u, b=z*c-x*s-d.v;
  return [a*d.tx+b*d.tz,b*d.tx-a*d.tz];
}
export function landing(d,t,o) {
  return d.h-.017*o-(d.fall-.017)*Math.max(0,o-d.lip)-d.taper*Math.max(0,Math.abs(t)-d.w);
}
const rect = (t,T,o,O) => [[t,o],[T,o],[T,O],[t,O]];
function platforms(d) {
  const [x,z]=front(d,0,0), a=c*d.tx-s*d.tz, b=s*d.tx+c*d.tz;
  const out=[];
  for (const side of [0,-1,1]) {
    const half=side ? d.wing/2 : d.w, t=side*(d.w+half);
    for (const [start,end,fall] of [[side?-1.12:d.back,d.lip,.017],[d.lip,d.edge,d.fall]]) {
      const dx=fall*b-side*d.taper*a, dz=-fall*a-side*d.taper*b;
      const h=landing(d,t,start)+fall*start+side*d.taper*t-dx*x-dz*z;
      out.push({pts:rect(t-half,t+half,start,end).map(p=>front(d,...p)),slope:[q(h),q(dz),0,q(dx)]});
    }
  }
  return out;
}
export function operaSite(prev) {
  if (prev.id!==id || prev.ry!==0 || prev.yOff!==0 || prev.r!==60) throw Error('Review opera house placement');
  const piece = (pts,h,low) => ({pts:pts.map(p=>world(...p)),h,...(low==null?{}:{low})});
  const box = (d,t,T,o,O,h,low) => piece(rect(t,T,o,O).map(p=>point(d,...p)),h,low);
  const openingEdge = d => [[-d.w,0],[-d.w,d.back+.104],[d.w,d.back+.104],[d.w,0]].map(p=>point(d,...p));
  const hall = [[-39,33.6],[-14,33.6],[-14,28],...openingEdge(street),[9,28],
    ...plan.slice(0,17),...openingEdge(plaza),...plan.slice(22),
    [34.6,-23.12],[21,-23.12],[21,-26.5],[-16.6,-26.5],[-16.6,-24],[-38,-24],
    [-38,-9],[-35,-9],[-35,21.5],[-39,21.5]];
  const coll = [piece(hall,14.2), piece(rect(22,40.12,-23.12,-22.97),17.5),
    piece(rect(-35,19.5,-9,22),32,14.2)];
  for(const d of doors) {
    const w=d.w;
    coll.push(box(d,-w-.18,w+.18,d.back,d===plaza?1.56:.43,3.27,2.90));
    coll.push(piece([[ -w,d.back],[w,d.back]].map(p=>point(d,...p)).concat(
      d===plaza ? plan.slice(17,22).reverse() : [[1.29,28],[-3.99,28]]),13.75,3.27));
    for (let i=0;i<=d.leaves;i++) {
      const t=w*(2*i/d.leaves-1);
      coll.push(box(d,t-.072,t+.072,d.back,.05,2.995));
    }
  }
  for (const u of posts) coll.push(piece(rect(u-.21,u+.21,33.14,33.56),8.75));
  return {...prev,coll,viewColl:coll.map((_,i)=>i),plat:doors.flatMap(platforms),walkSlope:1,
    groundOffset:[...anchor,0],emissiveNight:1.05};
}

export function writeWalk() {
  const path = new URL('../../../public/data/landmarks-meta.json',import.meta.url);
  const text = readFileSync(path,'utf8'), rows = JSON.parse(text).meta.filter(r=>r.id===id);
  if (rows.length!==1) throw Error('Expected one Daegu Opera House');
  const before=JSON.stringify(rows[0]), after=JSON.stringify(operaSite(rows[0]));
  if (!text.includes(before)) throw Error('Unexpected landmark catalogue format');
  if (before!==after) writeFileSync(path,text.replace(before,()=>after));
}
