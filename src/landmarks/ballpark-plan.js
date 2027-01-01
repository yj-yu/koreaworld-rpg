// Metres in a park frame. First base is on the right. Home is (0,52)
// and centre field is along -Z. The same section lines drive the steps,
// shell geometry, seats and collision. All heights are relative to the grass.
import { home, run, front, frame, entryPlan } from './ballpark-entry.js';
export { home, run, front, frame } from './ballpark-entry.js';
export const rise = .356;
export const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
export const span = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
export const inset = (a,b,d) => mix(a,b,d / span(a,b));
export const gate = 4.6;

// Distances along the foul lines, alleys and centre, interpolated between marks.
// In the straight-sided parks the interpolation is between the actual vertices.
function fence(site,side) {
  const [left,lc,mid,rc,right] = site.fence;
  const pole = side<0 ? left : right, alley = side<0 ? lc : rc;
  const pts = [];
  for (let i=0;i<=12;i++) {
    const t=i/12, a=(1-t)*Math.PI/4;
    const r=pole+(mid-pole)*Math.sin(t*Math.PI/2)+
      (alley-pole-(mid-pole)*Math.SQRT1_2)*Math.sin(t*Math.PI);
    pts.push([side*Math.sin(a)*r,home-Math.cos(a)*r]);
  }
  if (site.facets) for (const [l,r] of site.facets) {
    for(let j=l+1;j<r;j++) pts[j]=mix(pts[l],pts[r],(j-l)/(r-l));
  }
  return pts;
}

export function planPark(site) {
  const sections=[], rows=[], stairs=[], walls=[], fences=[];
  let total=0;
  const [lower,upper,outer] = site.rows;
  const entry=entryPlan(site);
  const {club,back,door}=entry;
  const topY = lower*rise + 5.35;
  const wall = (a,b,c,d,h,low) => walls.push({pts:[a,b,c,d],h,low});
  for(const side of [-1,1]) {
    const arc = fence(site,side);
    fences.push(arc);
    const foul = arc[0], stop = home + site.stop;
    const p = site.bowl.map(([x,z])=>[side*x,z]);
    const line = [[0,stop],[side*gate,stop],[side*14,stop],...p,
      [foul[0]+side*5.5,foul[1]+8],[foul[0]+side*4.5,foul[1]]];
    const corner = line.length-1;
    const border = line.slice();
    for(let j=1;j<=12;j++){
      const [x,z]=arc[j],r=Math.hypot(x,home-z);
      border.push([x+x*2.1/r,z+(z-home)*2.1/r]);
    }
    // A broad, straight approach across the first three spans. Follow
    // the plan at the corners without pinching the aisles at their ends.
    const rays=border.map(([x,z],j)=>{
      if(j<=2)return [0,1];
      if(j===border.length-1)return [0,-1];
      const [ax,az]=border[j-1], [bx,bz]=border[j+1];
      const n=span(border[j-1],border[j+1]);
      return [(az-bz)*side/n,(bx-ax)*side/n];
    });
    const at=(i,d)=>[border[i][0]+rays[i][0]*d,border[i][1]+rays[i][1]*d];
    for(let i=0;i<border.length-1;i++){
      const a=d=>at(i,d), b=d=>at(i+1,d);
      const out=i>=corner, index=i-corner;
      const opening=i===0;
      const field=out ? arc[index] : a(0);
      const end=out ? arc[index+1] : b(0);
      const eye=out && index>=10;
      const picnic=out && !eye && site.terrace?.includes(side*(index+1));
      const railHeight=out ? site.wall + (site.monster && side===1 && index<4 ? 8-site.wall : 0) : 0;
      const qty=out ? (eye ? 0 : picnic ? 3 : outer) : lower;
      const start=out ? 0 : front;
      const band=start+qty*run;
      const high= !out && i<corner-site.trim;
      const rear=out ? outer*run + 4.6 : high ? back : club+3;
      const section={a,b,side,i,out,opening,high,eye,picnic,qty,railHeight,
        field,end,band,back:rear,index,corner,club,topY,tiers:[]};
      sections.push(section);
      function tier(base,y,count,dy,level) {
        const gap = opening ? 0 : .87;
        const lip = start;
        const first = opening && level===0 ? 13 : 0;
        const left=d=>inset(a(d),b(d),gap);
        const right=d=>inset(b(d),a(d),i===0 ? 0 : .87);
        const tier={base,y,count,dy,level,first,rows:[],left,right};
        section.tiers.push(tier);
        for(let row=first;row<count;row++) {
          const depth=base+row*run, mid=depth+run*.52;
          const l=left(mid),r=right(mid);
          const length=span(l,r)-.14;
          const h=y+dy*(row+1);
          const strip={l,r,length,row,h,depth,level,side,i};
          total+=length;
          rows.push(strip);
          tier.rows.push(strip);
        }
        if (level!==0 || out || opening) return;
        // Aisles run from the front promenade to the last lower row.
        const stop=base+count*run;
        const e=a(base), f=a(stop);
        if(i>=2) stairs.push({e,f,n:2*count,dy:dy/2,side,i});
        wall(left(lip),right(lip),right(stop),left(stop),topY+upper*.45+2);
        wall(a(stop),b(stop),b(rear),a(rear),topY+upper*.45+2);
      }
      if(qty) tier(start,railHeight,qty,out ? .32 : rise,0);
      if(high)tier(club,topY,upper,.452,1);
      if(out)wall(field,end,b(rear),a(rear),railHeight+outer*.32+2);
      if(opening)wall(a(front+13*run),b(front+13*run),b(rear),a(rear),topY+upper*.45+2,4.32);
    }
  }
  // Apportion the total by usable bench length. The running remainder
  // avoids biased sector rounding and leaves every aisle unoccupied.
  let used=0,placed=0;
  for(const row of rows) {
    used+=row.length;
    row.count=Math.round(site.capacity*used/total)-placed;
    row.pitch=row.length/row.count;
    placed+=row.count;
  }
  const inside=sections.filter(p=>p.side===1).map(p=>p.field);
  inside.push(...sections.filter(p=>p.side===-1).reverse().map(p=>p.end));
  // Leave a clear home tunnel, and allow access to the maintenance strip
  // in front of the dugouts on both sides.
  for(const side of [-1,1]){
    const x=side*gate;
    wall([x,home+site.stop],[x+side*.2,home+site.stop],[x+side*.2,door],[x,door],5);
    const post=[side*18,home+5];
    const far=[side*36,home-13];
    wall(post,far,[far[0]+side*3,far[1]+3],[post[0]+side*3,post[1]+3],2.9);
  }
  const walk=sections.filter(p=>p.side===1).map(p=>p.out?p.field:p.a(front));
  walk.push(...sections.filter(p=>p.side===-1).reverse().map(p=>p.out?p.end:p.b(front)));
  return {sections,rows,stairs,walls,fences,inside,walk,topY,...entry};
}

function inside(poly,x,z) {
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i], b=poly[j];
    if((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;
  }
  return hit;
}

// Local coordinates with the street below the field. Occupied rows are
// physical walls, so no step can put a player inside a chair.
export function surfaceAt(plan,u,v,drop) {
  const {approach,steps}=plan;
  if (Math.abs(u)<=6 && v>=plan.door && v<=plan.door+approach) {
    return -drop*Math.floor((v-plan.door)/approach*steps)/steps;
  }
  if(Math.abs(u)<gate && v>=home && v<plan.door)return 0;
  for(const {e,f,n,dy} of plan.stairs){
    const dx=f[0]-e[0], dz=f[1]-e[1], x=u-e[0], z=v-e[1];
    const t=(x*dx+z*dz)/(dx*dx+dz*dz);
    if(t>=0 && t<1 && Math.hypot(x-dx*t,z-dz*t)<.94)return (1+Math.floor(t*n))*dy;
  }
  if(Math.abs(u)<3 && Math.abs(v-home+18.44)<3)
    return .251*Math.max(0,Math.min(1,(2.74-Math.hypot(u,v-home+18.44))/1.9));
  return inside(plan.walk,u,v)?0:-Infinity;
}

// Match day uses one sample per group of six people. Choose places well
// inside a row on both levels, interleaving the sectors as the crowd grows.
// The grounds module stores seat coordinates in decimetres and measures
// heading from +X. Its field axes start at the back tip of home plate.
export function matchLayout(site,plan) {
  const axes=frame(site);
  const [x,z]=axes.map(0,home);
  const seats=[],supporters=[];
  const rows=plan.rows.filter(r=>r.count>=8);
  const n=Math.min(260,rows.length);
  for(let i=0;i<n;i++){
    const r=rows[Math.floor(((i*137)%n+.5)*rows.length/n)];
    const [a,b]=axes.map(...mix(r.l,r.r,.5));
    seats.push(Math.round(a*10),Math.round(r.h*10),Math.round(b*10));
    // Same centre, spacing and direction as seatRows in ballpark.js.
    // Keep the older decimetre samples for other ground events.
    const length=span(r.l,r.r);
    const mid=.07+r.pitch*(Math.floor(r.count/2)+.5);
    const [u,v]=mix(r.l,r.r,mid/length);
    const yaw=Math.atan2((r.r[1]-r.l[1])*r.side,(r.l[0]-r.r[0])*r.side);
    supporters.push([u,r.h,v-home,yaw,r.pitch,r.count]);
  }
  // The game uses the same wall segments and heights as the mesh. The
  // spectator sits in an actual lower-bowl row beside the home tunnel.
  const diamond=([u,v])=>[home-v,u];
  const walls=plan.sections.filter(s=>s.out).map(s=>[diamond(s.field),diamond(s.end),s.railHeight]);
  const row=rows.find(r=>r.side===1&&r.i===2&&!r.level&&r.row===15) || rows[0];
  const eye=mix(row.l,row.r,(Math.floor(row.count/2)+.5)/row.count);
  return {at:[x,0,z],dir:site.bearing-90,seats,supporters,walls,seat:[...diamond(eye),row.h+1.22]};
}
