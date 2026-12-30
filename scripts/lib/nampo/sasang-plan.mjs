// Existing Sasang footprint. x east, z south, no placement yaw.
// The operator plan puts the entrance in the north-east and the coach
// stands to the west and north. Dimensions within that plan are estimates.
import {edge} from '../leveled-kit.mjs';
import {offsetRing} from './common.mjs';

export const id='terminal-busan-sasang';
export const PLAN = [[5.5, -36], [33.6, -13.4], [31.6, -4.6], [34.6, -4.3], [31.3, 15.4], [28.1, 15.4], [27.8, 23.3], [-6.1, 36.2], [-33.7, 12.5], [-27.8, -24.2], [-23.8, -25.5]];
const round=x=>+x.toFixed(3);
export const wall=i=>edge(PLAN[i],PLAN[(i+1)%PLAN.length]);
export const at=(i,t,d)=>{const [x,,z]=wall(i).p(t,0,d);return [x,z]};
export const rim=2.35, walkTop=.09, crossfall=.02;
export const grade=x=>walkTop+x*crossfall;
export const portal=23.4;
export const front={i:0,a:2,b:28.7,w:7.28,posts:[3.4,10.4,17.4],d:4.6,
  roof:[1.7,19.1,1.7,7.25,5.19,4.46]};
export const gates=[8,10].map((i,k)=>{
  const n=k?7:8, a=.42, b=wall(i).len-(k?3.62:.42);
  const posts=Array.from({length:n+1},(_,j)=>a+.28+j*(b-a-.56)/n);
  return {i,a,b,w:5.86,posts,d:5.18,roof:[a,b,.04,7.9,5.07,4.31]};
});
export const wings=[front,...gates];
export const curb=offsetRing(PLAN,rim);
export const bench=[6.6,9.55,6.1,6.65,1.34];
const toPoly=pts=>pts.map(p=>p.map(round));
export function pavement(){
  // The inside edge is already closed by the hall. Slight overlap between
  // polygons avoids losing the walking plane over a quantized seam.
  const plate=pts=>({pts:toPoly(pts),slope:[walkTop,0,0,crossfall]});
  return [plate(curb),...wings.map(({i,a,b,w})=>plate([
    at(i,a,rim-.05),at(i,b,rim-.05),at(i,b,w),at(i,a,w)]))];
}
function rect(i,[a,b,c,d,h,low]){
  const {dx,dz}=wall(i),[x,z]=PLAN[i],s=x*dx+z*dz,u=-x*dz+z*dx;
  const q=[s+a,s+b,u-d,u-c,h].map(round);
  q.push(+(-Math.atan2(dz,dx)).toFixed(6));
  if(low!=null)q.push(low);
  return q;
}
export function walls(){
  const coll=[{pts:PLAN,h:23.6},...wings.map(g=>rect(g.i,g.roof))];
  for(const g of wings) for(const s of g.posts){
    const r=g.i===0 ? .205 : .345;
    coll.push(rect(g.i,[s-r,s+r,g.d-r,g.d+r,g.roof[5]+.36]));
  }
  coll.push(rect(0,bench));
  return coll;
}
export function terraces(){
  // The full walk, including the corners, uses the same crossfall on
  // both terrains. Anchor (176870,266640) is inside the terminal.
  const q=89+66*105, cells=[], shoulder=[];
  const row=(x,a,b,h=2*x)=>{
    for(let z=a;z<=b;z++){
      cells.push([x+105*z,h]);
      if(h!==2*x)shoulder.push([x+105*(z-1),2*x]);
    }
  };
  // Limit the core to cells supporting the polygonal paving.
  row(-4,-3,2); row(-3,-4,3); row(-2,-4,4); row(-1,-4,4);
  for(let x=0;x<=2;x++)row(x,-4,4);
  row(3,-4,4); row(4,-3,3); row(5,-1,0);
  // Feather the overview at the two outer kerbs. The detailed tile
  // has much gentler slopes. Restore its 2% shoulders from the next
  // cell inside the hall (also on the centre line) once it arrives.
  row(-5,-3,2,-21); row(-4,-4,-4,-16); row(-4,3,3,-16);
  row(4,-4,-4,16); row(4,4,4,16);
  row(5,-3,-2,20); row(5,1,3,20); row(6,-1,0,27);
  return [[176,266,q,cells,0,[],[],null],[176,266,q+105,shoulder,1,[],[],null]];
}
export function entry(){
  const coll=walls();
  return {coll,viewColl:coll.map((_,i)=>i),plat:pavement(),walkSlope:true};
}
