// A058_L 012-001 white junction guides and 014 keep-clear boundaries.
// The coordinates are surveyed. Width, dash length and spacing are estimates.
// Work on the same triangle grid as the national road markings.
import {corners,noses} from './traffic-islands.js';
import {streetLines} from './street-lines.js';
import {guideCurves,lineNormal} from './guide-curves.js';
import {paintCaps} from './turn-caps.js';
const {abs, floor, hypot, max, min}=Math;

function edge([x,z,X,Z]) {
  const length=hypot(X-x,Z-z);
  return {x:(x+X)/2,z:(z+Z)/2,u:(X-x)/length,v:(Z-z)/length,h:length/2};
}
function near(a,b,d,pad) {
  const x=b.x-a.x,z=b.z-a.z;
  return abs(x*a.v-z*a.u)<d && abs(x*a.u+z*a.v)<a.h+pad;
}

// A city line may cross a pack boundary and arrive in any order. Require a
// closed convex loop with the original winding and two verified approaches.
// An isolated line can help match a stop, but cannot stand in for a box.
function boxes(rows,verified,emit) {
  const edges=rows.filter(r=>r[4]===14);
  if(edges.length<4 || verified.size<2)return;
  const used=new Set(),touch=(a,b)=>hypot(a[2]-b[0],a[3]-b[1])<.6;
  for(const first of edges) {
    if(used.has(first) || !verified.has(first))continue;
    const ring=[first];
    used.add(first);
    while(ring.length<4) {
      const next=edges.find(b=>!used.has(b) && touch(ring.at(-1),b));
      if(!next)break;
      ring.push(next);
      used.add(next);
    }
    if(ring.length!==4 || !touch(ring[3],first) || !(verified.has(ring[1]) || verified.has(ring[3])))continue;
    const sides=ring.map((r,i)=>edge([r[0],r[1],ring[i+1&3][0],ring[i+1&3][1]]));
    const inward=Math.sign(sides[0].u*sides[1].v-sides[0].v*sides[1].u);
    const inner=[];
    for(let i=0;i<4;i++) {
      const a=sides[i+3&3],b=sides[i];
      if(b.h<4 || (a.u*b.v-a.v*b.u)*inward<.7)break;
      // One shared mitre at each corner. The 0.8 m inset and 1 m
      // repetition are a visual estimate within marking 524's dimensions.
      const w=inward*.8/(1+a.u*b.u+a.v*b.v);
      inner.push([ring[i][0]-(a.v+b.v)*w,ring[i][1]+(a.u+b.u)*w]);
    }
    if(inner.length===4)emit(ring,inner,sides,inward);
  }
}

export function junctionPaint(hd,{pos:p,detail,uv,col},out,{grid,cell,deckStart,bridges,pads,remove,stats,limit,unplaced,clearPads,bands,fitted}) {
  const guides=hd.guides||[];
  const stops=(hd.stops || []).filter(Boolean).map(edge);
  const boundaries=[],verified=new Set();
  // Two opposed stop bars can bound a B3 524 even without a third
  // transverse stop. Require the fitted A2 approaches and the original
  // municipal perimeter in both cells. Just one cell owns the marking.
  const [owner,...zone]=hd.station?.keepClear||[];
  const loop=zone.length===4 && zone.map((p,i)=>[...p,...zone[(i+1)%4],14]);
  const inside=loop ? loop.map(edge) : null;
  for(const row of guides)if(row[4]===14) {
    const a=edge(row);
    if(a.h<4)continue;
    // The older municipal outline alone cannot retire a crossing. Require
    // an independently surveyed stop on this edge and a second approach.
    if(stops.some(b=>b.h>=2 && abs(a.u*b.u+a.v*b.v)>.96 && near(a,b,9,1)) &&
       stops.some(b=>abs(a.u*b.u+a.v*b.v)<.55 && near(a,b,36,12))) {
      verified.add(row);
      boundaries.push(a);
    }
  }
  for(const pad of pads) {
    const {i,end,x,z,dx,dz,hw,len}=pad;
    // City SXWK crossings are always 3.6 m long. Only the worker's longer
    // extrapolated approach pads can be contradicted by this survey.
    if(len<=4 || remove.has(i) || hw<5)continue;
    const m={x:x+1.8*dx,z:z+1.8*dz};
    // A registered SXWK pad is always 3.6 m deep. Only compare an
    // extrapolation with the entire B3 perimeter. On the fitted north
    // exit, widening road 56 from 9.4 to 19.6 m extends the same pad
    // across the eastern boundary. Test the original four corners on
    // that keyed exit only. A changed road or city loop clears station.
    const matched=hd.station?.approach && abs(hw-9.8)<.01 && hypot(m.x+473.43,m.z-3609.75)<.05;
    const w=matched?4.7:hw;
    if(!boundaries.some(a=>abs(a.u*dz-a.v*dx)>.96 && near(a,m,10,hw*.6)) &&
       !inside?.every(a=>(m.z-a.z)*a.u-(m.x-a.x)*a.v>
         1.8*abs(a.u*dz-a.v*dx)+w*abs(a.u*dx+a.v*dz)))continue;
    if(hd.crossings?.some(b=>b && hypot(m.x-b[0],m.z-b[1])<hw+b[4]+4))continue;
    for(let j=i;j<=end;j++)remove.add(j);
    // The kerb module appends its two wings immediately after their pad.
    // A fresh pad always begins at V=0, the wings start at V=.001.
    for(let j=end+1;detail[j]===2 && uv[2*j+1]!==0;j++)remove.add(j);
    stats.replaced++;
  }
  const avoid=[];
  for(const pad of pads)if(!remove.has(pad.i))avoid.push([pad.x+1.8*pad.dx,pad.z+1.8*pad.dz,pad.dx,pad.dz,pad.hw,1.8]);
  for(const row of hd.crossings||[])if(row)avoid.push(row);
  if(hd.station?.walks)for(const a of bands)avoid.push([a.x,a.z,a.u,a.v,a.w,a.h]);
  for(const a of stops)avoid.push([a.x,a.z,-a.v,a.u,a.h,.25,'stop']);

  // Sample the top of overlapping ground ribbons. Unlike a clipped long
  // stripe, an individual dash can cross several arms of the junction.
  // Reject the sample if there is also a deck, or no supporting triangle.
  function surface(x,z,allowHighway=false,ground=false,street,hidden=false,along=false) {
    // Han bridges are separate meshes and their ramps can be within
    // centimetres of the land. The triangle grid cannot disambiguate them.
    if(ground && nearDeck(x,z,.25))return null;
    const tris=grid.get(cell(floor(x/16),floor(z/16)));
    if(!tris)return;
    let y=-Infinity,deck=Infinity,visible=false,phase;
    for(const t of tris) {
      if(!t.code || x<t.x0 || x>t.x1 || z<t.z0 || z>t.z1)continue;
      const i=3*t.a,j=3*t.b,k=3*t.f;
      const dx=x-p[i],dz=z-p[i+2],bx=p[j]-p[i],bz=p[j+2]-p[i+2];
      const fx=p[k]-p[i],fz=p[k+2]-p[i+2],det=bx*fz-bz*fx;
      if(abs(det)<1e-6)continue;
      const u=(dx*fz-dz*fx)/det,v=(bx*dz-bz*dx)/det;
      if(u<0 || v<0 || u+v>1)continue;
      // Only height-checked B2 ground paths can pass below a deck, and
      // only where the actual mesh independently confirms headroom.
      const h=p[i+1]*(1-u-v)+p[j+1]*u+p[k+1]*v;
      if((t.source?.a??t.a)>=deckStart || !allowHighway && t.code&8) {
        if(!ground)return null;
        deck=min(deck,h);
        continue;
      }
      if(street) {
        const i=t.source?.a??t.a;
        if((i<street.start || i>=street.end) && !street.support?.some(([a,b])=>i>=a && i<b))continue;
      }
      if(hidden && h>y)visible=24*(col[i+1]*(1-u-v)+col[j+1]*u+col[k+1]*v)-6>4.3;
      if(along && h>y)phase=5*(uv[2*t.a+1]*(1-u-v)+uv[2*t.b+1]*u+uv[2*t.f+1]*v);
      y=max(y,h);
    }
    if(y>-Infinity && !visible && deck-y>4.5)return along?phase:y+.022;
  }
  const nearDeck=(x,z,r)=>bridges.some(d=>x>d.x0-r && x<d.x1b+r && z>d.z0-r && z<d.z1b+r);
  function occupied(x,z,m) {
    for(const [u,v,dx,dz,w,h] of avoid)
      if(abs((x-u)*dx+(z-v)*dz)<h+m && abs((x-u)*dz-(z-v)*dx)<w+m)return true;
    return false;
  }
  if(hd.gores?.length)noses(hd.gores,{out,base:detail.length,limit,surface,nearDeck,occupied});
  // An overlapping pair of ground ribbons can exceed the area test of
  // the ordinary polygon projection. Recover a surveyed stop only when
  // every sample is supported on a single level next to a verified box.
  for(const row of unplaced) {
    const {x,z,u,v,h}=edge(row),n=Math.ceil(2*h/1.5);
    if(h>24 || nearDeck(x,z,h) || out.detail.length+2*n+2>limit ||
       !boundaries.some(a=>abs(u*a.u+v*a.v)>.96 && near(a,{x,z},9,1)))continue;
    const points=[];
    for(let k=0;k<=n;k++) {
      const s=h*(2*k/n-1),X=x+u*s,Z=z+v*s;
      const y=surface(X,Z),lo=surface(X-.225*v,Z+.225*u),hi=surface(X+.225*v,Z-.225*u);
      if(y==null || lo==null || hi==null ||
          !(abs(y-lo)<.08 && abs(y-hi)<.08 && (!k || abs(y-points[k-1][2])<.2)))break;
      points.push([X,Z,y,lo,hi]);
    }
    if(points.length!==n+1)continue;
    for(const [X,Z,y,lo,hi] of points) {
      const i=detail.length+out.detail.length;
      out.pos.push(X-.225*v,lo,Z+.225*u,X+.225*v,hi,Z-.225*u);
      out.col.push(.67,.66,.62,.67,.66,.62);
      out.norm.push(0,1,0,0,1,0);
      out.detail.push(3,3);
      out.uv.push(0,0,0,.45);
      if(points[0][0]!==X || points[0][1]!==Z)out.idx.push(i-2,i,i-1,i-1,i,i+1);
    }
    clearPads(x,z,-v,u,h);
    stats.stops++;
  }
  // Only complete outlines supported by the road at every station. Use
  // the material for the short inward strokes, not a quad per stroke.
  if(owner)for(const row of loop)verified.add(row);
  boxes(owner ? guides.concat(loop) : guides,verified,(ring,inner,sides,inward)=>{
    const verts=[],ids=[];
    // Across a cell boundary the owning apron can be 2.7 cm lower
    // than the neighbouring asphalt. Bring the total lift to 4 cm.
    const lift=owner && loop.includes(ring[0]) ? .018 : 0;
    for(let i=0;i<4;i++) {
      const j=i+1&3,n=Math.ceil(sides[i].h*2/1.5),len=Math.round(2*sides[i].h);
      if(out.detail.length+verts.length/5+2*n+2>limit)return;
      let prev;
      for(let k=0;k<=n;k++) {
        const t=k/n,index=detail.length+out.detail.length+verts.length/5;
        for(const points of [ring,inner]) {
          const x=points[i][0]*(1-t)+points[j][0]*t,z=points[i][1]*(1-t)+points[j][1]*t;
          const y=surface(x,z);
          if(y==null || nearDeck(x,z,1) || occupied(x,z,.8) || prev!=null && abs(prev-y)>.28)return;
          verts.push(x,y+lift,z,points===ring?0:.8,len*t);
          prev=y;
        }
        if(k) {
          if(inward>0)ids.push(index-2,index-1,index,index-1,index+1,index);
          else ids.push(index-2,index,index-1,index-1,index,index+1);
        }
      }
    }
    for(let i=0;i<verts.length;i+=5) {
      out.pos.push(verts[i],verts[i+1],verts[i+2]);
      out.uv.push(verts[i+3],verts[i+4]);
      out.norm.push(0,1,0);
      out.col.push(.74,.43,.045);
      out.detail.push(6);
    }
    out.idx.push(...ids);
    corners(hd,ring,sides,inward,{out,base:detail.length,limit,surface,nearDeck,occupied});
  });
  if(hd.caps)paintCaps(hd.caps,{out,base:detail.length,limit,surface,occupied});
  const claimed=hd.survey?.paths?.length && guideCurves(hd,out,detail.length,limit,surface,occupied,
    boundaries.length && hd.station?.bus);
  // A missing national pack must not lose a complete city guide network.
  // A closed municipal loop may support its own interior dots, never
  // a new yellow boundary, island, stop or removal of a pedestrian pad.
  const loops=[];
  if(!stops.length)boxes(guides,new Set(guides),(ring,inner,sides,inward)=>{
    loops.push((x,z)=>sides.every(a=>inward*((z-a.z)*a.u-(x-a.x)*a.v)>=-.1));
  });
  for(const row of guides) {
    const [x,z,X,Z,code]=row;
    // 52 is the separately checked A058_L 017/002 median bus guide.
    const bus=code===52;
    if(code<32 || code>52 || bus && !boundaries.length)continue;
    const length=hypot(X-x,Z-z),ux=(X-x)/length,uz=(Z-z)/length;
    if(!(length>.2 && length<41))continue;
    const span=edge(row);
    const anchored=boundaries.some(a=>near(a,span,36,20)) || stops.some(a=>near(a,span,26,18));
    if(!anchored && !loops.length)continue;
    for(let t=bus?0:-(code-32)/10;t<length;t+=2) {
      const a=max(t,0),b=min(t+1,length);
      if(b-a<.12)continue;
      if(out.detail.length+4>limit)return;
      const mx=x+(a+b)*.5*ux,mz=z+(a+b)*.5*uz;
      if(claimed && claimed(mx,mz,ux,uz,bus))continue;
      if(!anchored && !loops.some(inside=>inside(mx,mz)))continue;
      if(nearDeck(mx,mz,1))continue;
      if(occupied(mx,mz,.75))continue;
      const x0=x+a*ux,z0=z+a*uz,x1=x+b*ux,z1=z+b*uz;
      const y0=surface(x0,z0),y1=surface(x1,z1),y=surface(mx,mz);
      if(y==null || y0==null || y1==null || !(abs(y1-y0)<.16*(b-a)+.02 && abs(y-(y0+y1)/2)<.016))continue;
      // Estimate a 20 cm white stroke on the measured guide axis.
      const i=detail.length+out.detail.length,dx=.10*uz,dz=-.10*ux;
      out.pos.push(x0-dx,y0,z0-dz,x0+dx,y0,z0+dz,x1-dx,y1,z1-dz,x1+dx,y1,z1+dz);
      for(let j=0;j<4;j++) {
        if(bus)out.col.push(.055,.28,.65);
        else out.col.push(.67,.66,.62);
        out.norm.push(...lineNormal(uz,-ux,j%2?.1:-.1));
        out.detail.push(3);
        out.uv.push(j%2,j>>1);
      }
      out.idx.push(i,i+2,i+1,i+1,i+2,i+3);
    }
  }
  // Every arm must be supported by its own road mesh. If one is
  // missing, preserve its original paint without losing the others.
  if(fitted?.length) {
    const seen=new Set(),covered=[];
    for(const arm of fitted) {
      const phaseAt=arm.cut && ((x,z)=>surface(x,z,false,false,arm,false,true));
      if(!streetLines(hd,arm,detail,col,out,limit,
        (x,z)=>surface(x,z,false,false,arm),avoid,bands,seen,p,phaseAt))continue;
      if(arm.replace)for(const [start,end] of arm.replace)covered.push({start,end});
      else covered.push(arm);
    }
    return {seen,covered};
  }
}
