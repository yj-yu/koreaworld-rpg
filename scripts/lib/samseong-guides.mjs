// The 2020 525 curves terminate on the same four approaches as the
// registered crossings. The later detour ends north and west of them.
// Use endpoints in the original survey frame to separate the two sets.
import assert from 'node:assert/strict';
const {abs,hypot,round,max,min,ceil,sin,cos,PI,sign}=Math;

export function samseongGuides(paths,offset,site) {
  const output=[];
  let newer=0;
  // The carriageways in this game straddle a wider construction site.
  // Move each endpoint transverse to its approach. Keep the ordering
  // of measured movements within a lane group.
  function end([x,z]) {
    if(abs(x)>21)return [sign(x)*30,z+13,true];
    const west=z<0?x<3:x< -5;
    return [x+(west?(z<0?-11.8:-11):12),z+(z>0?12:0),false];
  }
  for(const path of paths) {
    const line=[];
    for(let i=1;i<path.length;i+=2)line.push(offset(path[i],path[i+1]));
    const a=line[0],b=line.at(-1);
    if(hypot(a[0]+b[0],a[1]+b[1])>94)continue;
    if([a,b].some(([x,z])=>abs(x)>25 || abs(z)>22)){newer++;continue;}
    const [x,z,h]=end(a),[X,Z,H]=end(b);
    const row=[path[0]],point=(p,q)=>row.push(...site(p,q).map(n=>round(n*100)/100));
    if(h===H) {
      // Preserve through bends and their measured lateral drift.
      for(const [p,q] of line) {
        const t=h?(p-a[0])/(b[0]-a[0]):(q-a[1])/(b[1]-a[1]);
        point(p+(x-a[0])*(1-t)+(X-b[0])*t,q+(z-a[1])*(1-t)+(Z-b[1])*t);
      }
    } else {
      // Estimate radius from distance to the intersection of the two
      // measured tangents. Retain straight entries. Shorten the fillet
      // where the wider construction island would cut the turning path.
      const corner=h?[b[0],a[1]]:[a[0],b[1]];
      const d=min(...line.map(([p,q])=>hypot(p-corner[0],q-corner[1])));
      const dx=X-x,dz=Z-z,L=abs(dx),M=abs(dz);
      const u=h?sign(dx):0,v=h?0:sign(dz),U=h?0:sign(dx),V=h?sign(dz):0;
      const s=h?X:x,t=h?z:Z;
      let r=min(L-.2,M-.2,max(8,d/(Math.SQRT2-1)));
      assert.ok(r>2);
      const turn=angle=>[s+r*(u*(sin(angle)-1)+U*(1-cos(angle))),
        t+r*(v*(sin(angle)-1)+V*(1-cos(angle)))];
      for(let i=0;i<12;i++) {
        const [p,q]=turn(PI*(i+.5)/24);
        if(q< -4 && abs(p)<11)r*=.86;
      }
      point(x,z);
      const count=ceil(PI*r/2/2.5);
      for(let i=0;i<=count;i++)point(...turn(PI*i/(count*2)));
      point(X,Z);
    }
    assert.ok(row.every(Number.isFinite));
    output.push(row);
  }
  assert.equal(newer,17,'review Samseong detour');
  assert.equal(output.length,20,'review Samseong approach match');
  return output;
}
