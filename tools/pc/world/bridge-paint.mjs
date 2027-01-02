// A shallow approach can dip under the terrain while the original car
// and pedestrian stand on max(terrain, road). Recover the visible finish
// on that plane. Leave the bridge, traffic, collision and DEM untouched.
import { ChunkCollider,decodeSurfaceTile,sampleTri } from '../../../src/streamer.js';
import { decodeChunk,quadFlip,REGIONAL_VIADUCT,RFLAG_BRIDGE } from '../../../src/chunk-decode.js';
import { gridIndex,pip,segD } from '../../../src/street-props.js';

const clearance=.002,depth=1.2,eps=1e-8;
const eligible=r=>r.f===(REGIONAL_VIADUCT|RFLAG_BRIDGE) && r.bridge && r.ys?.length===r.pts.length &&
  r.c<=4 && r.w>=5 && r.w<=40;
const level=(g,x,z)=>sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover);

// Only continuous deficits on the centreline count. A hillside that
// happens to touch an outside edge is not evidence for another stripe.
function buried(roads,g) {
  const out=[];
  for(const r of roads) {
    if(!eligible(r)) continue;
    let row=[],metres=0;
    const finish=()=>{
      if(row.length>=2 && metres>=4.5 && metres<=64) out.push(...row);
      row=[];metres=0;
    };
    for(let i=1;i<r.pts.length;i++) {
      const a=r.pts[i-1],b=r.pts[i],x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5;
      const tileX=x-g.tx*1000,tileZ=z-g.tz*1000;
      const y=(r.ys[i-1]+r.ys[i])*.5,h=level(g,x,z);
      if(Math.min(tileX,1000-tileX,tileZ,1000-tileZ)<r.w ||
         !(h-y>.025 && h-y<=depth) ||
         g.cover[Math.round((x-g.x0)/g.cell)+Math.round((z-g.z0)/g.cell)*g.n]!==0) {
        finish();continue;
      }
      row.push({x,z,y,h,r});
      metres+=Math.hypot(a[0]-b[0],a[1]-b[1]);
    }
    finish();
  }
  return out;
}

// Read only the already available neighbour chunks. Avoid painting across
// a crossing, underpass, path, cycle track, building or another bridge.
function clearanceTest(job,chunk,centres) {
  const coll=new ChunkCollider(),key=chunk.tx+','+chunk.tz;
  coll.setChunk(key,chunk.coll,chunk.bounds);
  coll.setRoad(key,chunk.road,chunk.roadSegs);
  const rows=[],huts=[],owners=new Set(centres.map(c=>c.r));
  const focus=centres.reduce(([x,z,X,Z],p)=>[Math.min(x,p.x-p.r.w-6),Math.min(z,p.z-p.r.w-6),
    Math.max(X,p.x+p.r.w+6),Math.max(Z,p.z+p.r.w+6)],[Infinity,Infinity,-Infinity,-Infinity]);
  const nearby=([x,z,X,Z])=>x<=focus[2] && X>=focus[0] && z<=focus[3] && Z>=focus[1];
  function add(x,z,u,v,w) {
    const r=w*.5+.4;
    const bounds=[Math.min(x,u)-r,Math.min(z,v)-r,Math.max(x,u)+r,Math.max(z,v)+r];
    if(nearby(bounds)) rows.push({x,z,u,v,r,bounds});
  }
  for(const r of chunk.roadSegs) if(!owners.has(r)) {
    for(let i=1;i<r.pts.length;i++) {
      const a=r.pts[i-1],b=r.pts[i];
      add(a[0],a[1],b[0],b[1],r.w);
    }
  }
  for(const raw of job.nbBufs??[]) {
    const q=decodeChunk(raw);
    for(const r of q.roads) {
      const p=r.pts;
      for(let i=2;i<p.length;i+=2) add(p[i-2],p[i-1],p[i],p[i+1],r.w);
    }
    for(const {pts} of q.buildings) {
      let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
      for(let i=0;i<pts.length;i+=2) {
        x=Math.min(x,pts[i]);z=Math.min(z,pts[i+1]);
        X=Math.max(X,pts[i]);Z=Math.max(Z,pts[i+1]);
      }
      if(nearby([x,z,X,Z])) huts.push(pts);
    }
  }
  const near=gridIndex(rows,r=>r.bounds);
  const clear=(x,z,y,h,radius)=>coll.kindAt(x,z)===1 && Math.abs(coll.roadAt(x,z)-y)<.03 &&
    coll.sidewalkAt(x,z,9.99)<=-1e8 && !coll.onTrack(x,z,.3) && !coll.hits({x,y:h+.5,z},radius) &&
    !near(x,z).some(a=>segD(x,z,a.x,a.z,a.u,a.v)<a.r) && !huts.some(p=>pip(x,z,p));
  return {clear,masks:()=>exclusions(chunk,focus,rows,huts)};
}

// A narrow walk can cross the inside of a large deck triangle without
// touching any of its vertices. Also check fitted geometry (including
// unmarked paths and widened kerbs), plus corridors in adjacent chunks
// for which only the original polyline is available. The clipping code
// below expects clockwise convex masks in east/south coordinates.
function exclusions(chunk,[left,top,right,bottom],rows,huts) {
  const masks=[];
  function box(x,z,u,v) {
    if(u>left && x<right && v>top && z<bottom && x<u && z<v)
      masks.push({points:[[x,z],[x,v],[u,v],[u,z]]});
  }
  for(const {x,z,u,v,r} of rows) {
    const len=Math.hypot(u-x,v-z);
    if(!len) {box(x-r,z-r,x+r,z+r);continue;}
    const a=(u-x)*r/len,b=(v-z)*r/len;
    masks.push({points:[[x-a-b,z-b+a],[u+a-b,v+b+a],[u+a+b,v+b-a],[x-a+b,z-b-a]]});
  }
  for(const p of huts) {
    let x=Infinity,z=Infinity,u=-Infinity,v=-Infinity;
    for(let i=0;i<p.length;i+=2) {
      x=Math.min(x,p[i]);z=Math.min(z,p[i+1]);u=Math.max(u,p[i]);v=Math.max(v,p[i+1]);
    }
    box(x,z,u,v);
  }
  for(const b of chunk.coll??[]) box(b.x0,b.z0,b.x1,b.z1);
  const {pos:p,idx,detail}=chunk.road;
  for(let j=0;j<idx.length;j+=3) {
    const d=detail[idx[j]];
    if(d<0 || (d>=10 && d%16===8)) continue; // bridge shell and its own deck
    const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3;
    const x=p[a],z=p[a+2],u=p[b],v=p[b+2],X=p[c],Z=p[c+2];
    if(Math.max(x,u,X)<=left || Math.min(x,u,X)>=right ||
       Math.max(z,v,Z)<=top || Math.min(z,v,Z)>=bottom) continue;
    const det=(u-x)*(Z-z)-(v-z)*(X-x);
    if(Math.abs(det)<=eps) continue;
    // triHitY admits a barycentric weight down to -.001 on each
    // edge. Enclose that margin when cutting out the fitted triangle.
    const A=[x+.001*(2*x-u-X),z+.001*(2*z-v-Z)];
    const B=[u+.001*(2*u-x-X),v+.001*(2*v-z-Z)];
    const C=[X+.001*(2*X-x-u),Z+.001*(2*Z-z-v)];
    masks.push({points:det<0?[A,B,C]:[A,C,B]});
  }
  return masks;
}

function clip(poly,f) {
  if(poly.length<3) return [];
  const out=[];
  let a=poly.at(-1),u=f(a);
  for(const b of poly) {
    const v=f(b);
    if((u>eps && v< -eps) || (u< -eps && v>eps)) {
      const t=u/(u-v);
      out.push(a.map((x,i)=>x+(b[i]-x)*t));
    }
    if(v>=-eps) out.push(b);
    a=b;u=v;
  }
  return out;
}
function area(poly) {
  if(poly.length<3) return 0;
  let s=0;
  const [x,z]=poly[0];
  for(let i=2;i<poly.length;i++) s+=(poly[i][0]-x)*(poly[i-1][1]-z)-(poly[i][1]-z)*(poly[i-1][0]-x);
  return Math.abs(s)*.5;
}

// Each vertex carries world X, Z, deck height and the two ribbon axes in
// metres. Split on all DEM cell edges and the actual sampleTri diagonal.
// On each piece the deck minus the terrain is affine, so zero is exact.
function project(poly,g,ink) {
  const {n,cell,x0,z0,heights,cover}=g;
  const range=(v,o)=>[Math.floor((Math.min(...v)-o)/cell),Math.floor((Math.max(...v)-o)/cell)];
  const [a,b]=range(poly.map(p=>p[0]),x0),[c,d]=range(poly.map(p=>p[1]),z0);
  for(let i=a;i<=b;i++) for(let j=c;j<=d;j++) {
    if(i<0 || j<0 || i+1>=n || j+1>=n) continue;
    const o=j*n+i,s=x0+i*cell,t=z0+j*cell;
    if([o,o+1,o+n,o+n+1].some(k=>cover[k]!==0)) continue;
    const q=clip(clip(clip(clip(poly,p=>p[0]-s),p=>s+cell-p[0]),p=>p[1]-t),p=>t+cell-p[1]);
    if(q.length<3) continue;
    const diag=quadFlip(heights,cover,o,n)?p=>p[0]-s-(p[1]-t):p=>p[0]-s+p[1]-t-cell;
    for(const sign of [1,-1]) {
      const piece=clip(q,p=>sign*diag(p)).map(p=>[...p,level(g,p[0],p[1])]);
      const hidden=clip(piece,p=>p[5]-p[2]);
      if(area(hidden)>eps && !hidden.some(p=>p[5]-p[2]>depth)) ink(hidden);
    }
  }
}

// Reference mode for comparison with existing packs. The former adapter
// recovered only the plain two-way bridge stripes from road.1.1.glsl.
function lines(poly,hw,emit) {
  const span=Math.max(2.2,hw-.5),count=Math.max(1,Math.floor(span/3.15+.35)),pitch=span/count;
  function band(c,w,dashed=false) {
    const q=clip(clip(poly,p=>p[3]-c+w),p=>c+w-p[3]);
    if(q.length<3) return;
    if(!dashed) return emit(q);
    const v=q.map(p=>p[4]);
    const start=Math.floor(Math.min(...v)/8),end=Math.floor(Math.max(...v)/8);
    for(let j=start;j<=end;j++) emit(clip(clip(q,p=>p[4]-8*j),p=>8*j+3-p[4]));
  }
  if(count<2 && hw>=3.2) band(0,.08);
  for(const sign of [-1,1]) {
    if(count>=2) band(sign*.145,.075);
    if(hw>=3) band(sign*(hw-.52),.085);
    for(let j=1;j<count;j++) band(sign*pitch*j,.075,true);
  }
}

// chunk-worker.ribbon places a transverse pair for each elevated
// station. Match both rows to consecutive source samples, never the
// extrapolated caps at either end of a joint, or HD and tapered paint.
function panel(road,index,centres) {
  const {pos,uv,detail,col,idx}=road,a=idx[index],d=detail[a];
  if(!(d>=10 && d%16===8)) return;
  const hw=Math.floor(d/16)*.1;
  const row=i=>uv[2*i]>0?i:i-1;
  const first=row(a),second=Math.max(row(idx[index+1]),row(idx[index+2]),first);
  const start=Math.min(first,row(idx[index+1]),row(idx[index+2]));
  if(second!==start+2) return;
  const pair=i=>{
    if(detail[i]!==d || detail[i+1]!==d || uv[2*i+1]!==uv[2*i+3] || pos[i*3+1]!==pos[i*3+4] ||
       Math.abs(uv[2*i]*5-hw)>.025 || Math.abs(uv[2*i+2]*5+hw)>.025 ||
       col[i*3]<0 || col[i*3+1]!==1 || Math.abs(col[i*3+2])>=.5 ||
       col[i*3+3]<0 || col[i*3+4]!==1 || Math.abs(col[i*3+5])>=.5) return;
    return [(pos[3*i]+pos[3*i+3])*.5,(pos[3*i+2]+pos[3*i+5])*.5,pos[3*i+1]];
  };
  const l=pair(start),r=pair(second);
  if(!l || !r || Math.abs(uv[start*2+1]-uv[second*2+1])>.7) return;
  const near=(p,s,j)=>Math.hypot(s.pts[j][0]-p[0],s.pts[j][1]-p[1])<.04 && Math.abs(p[2]-s.ys[j])<.002;
  if(!centres.some(({x,z,r:s})=>Math.abs(s.w*.5-hw)<.025 && Math.hypot(x-l[0],z-l[1])<hw+2 &&
     s.pts.some((_,j)=>j>0 && near(l,s,j-1) && near(r,s,j)))) return;
  const point=i=>[pos[3*i],pos[3*i+2],pos[3*i+1],uv[2*i]*5,uv[2*i+1]*5];
  return {poly:[a,idx[index+1],idx[index+2]].map(point),hw,d,a};
}

// Two adjacent ribbons can face slightly different directions. Even
// after dropping end caps, their outside corners can overlap by a few
// millimetres. Keep each patch of paint only once, retaining its own UV.
function separate(points,rows,overlap,margin=.00012) {
  const bounds=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),
    Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
  const [x,z,X,Z]=bounds(points);
  let pieces=[points];
  for(const row of rows) {
    const [u,v,U,V]=row.bounds??=bounds(row.points);
    if(u>=X || v>=Z || U<=x || V<=z) continue;
    const q=row.points;
    const side=q.map(([a,b],i)=>{
      const [c,d]=q[(i+1)%q.length];
      const n=Math.hypot(d-b,c-a);
      return p=>((p[0]-a)*(d-b)-(p[1]-b)*(c-a))/(n||1);
    });
    const next=[];
    for(const part of pieces) {
      let rest=part;
      const outside=[];
      for(const f of side) {
        // A tenth of a millimetre leaves room for tile-local Float32
        // rounding, and applies only at the cut through an overlap.
        const strip=clip(rest,p=>-f(p)-margin);
        if(area(strip)>eps) outside.push(strip);
        rest=clip(rest,f);
        if(area(rest)<eps) break;
      }
      if(area(rest)<eps) next.push(part);
      else {overlap?.(rest,row);next.push(...outside);}
    }
    pieces=next;
    if(!pieces.length) break;
  }
  return pieces;
}

// Two adjoining ramps can reset their lane coordinate at slightly
// different angles. Where the second line actually extended beyond the
// first, retain that tiny tip with its own UV instead of overwriting it
// with asphalt. Cut the tip out of the first surface at the same height.
function laneTips(overlap,owner,face,tips) {
  const painted=[];
  lines(owner.points,Math.floor(owner.d/16)*.1,points=>{
    if(area(points)>1e-7) painted.push({points});
  });
  lines(overlap,face.hw,q=>{
    if(area(q)<=1e-7) return;
    for(const points of separate(q,[...painted,...tips]))
      if(area(points)>eps) tips.push({points,d:face.d,a:face.a});
  });
}

function append(part,local,base,rows,stats) {
  const extra={pos:[],norm:[],uv:[],col:[],detail:[],idx:[]};
  const ox=base.pos[0]-local[0],oz=base.pos[2]-local[2];
  for(const {points,d,a} of rows) {
    const start=part.detail.length+extra.detail.length;
    const offset=extra.pos.length;
    for(const [x,z,,u,v,h] of points) {
      extra.pos.push(Math.fround(x-ox),Math.fround(h+clearance),Math.fround(z-oz));
      extra.col.push(base.col[3*a],base.col[3*a+1],base.col[3*a+2]);
      extra.norm.push(0,1,0);
      extra.uv.push(u*.2,v*.2);
      extra.detail.push(d);
    }
    const p=extra.pos;
    for(let j=2;j<points.length;j++) {
      const b=offset+3*(j-1),c=b+3;
      const cross=(p[b+2]-p[offset+2])*(p[c]-p[offset])-(p[b]-p[offset])*(p[c+2]-p[offset+2]);
      if(Math.abs(cross)>eps) extra.idx.push(start,start+j-(cross>0?1:0),start+j-(cross>0?0:1));
    }
  }
  if(!extra.idx.length) return part;
  const out={...part};
  for(const key of Object.keys(extra)) {
    const src=key==='pos'?local:part[key],Type=key==='idx'?Uint32Array:Float32Array;
    out[key]=new Type(src.length+extra[key].length);
    out[key].set(src);out[key].set(extra[key],src.length);
  }
  if(stats) Object.assign(stats,{vertices:extra.detail.length,triangles:extra.idx.length/3});
  return out;
}

export function bridgePaint(job,chunk,stats,clearings,mode='surface') {
  if(mode!=='surface' && mode!=='lines') throw Error('Unknown bridge approach finish');
  const road=chunk.road;
  if(job.lod!=='near' || !job.demBuf || !road?.detail || !chunk.roadSegs?.some(eligible)) return;
  const g=decodeSurfaceTile(job.demBuf);
  const candidates=buried(chunk.roadSegs,g);
  if(!candidates.length) return;
  const {clear,masks}=clearanceTest(job,chunk,candidates);
  const centres=candidates.filter(p=>clear(p.x,p.z,p.y,p.h,1.6));
  if(centres.length<2) return;
  const rows=[],tips=[],excluded=mode==='surface' ? masks() : null;
  for(let j=0;j<road.idx.length;j+=3) {
    const face=panel(road,j,centres);
    if(!face) continue;
    const {poly,hw,d,a}=face;
    if(poly.some(([x,z])=>Math.floor(x/1000)!==g.tx || Math.floor(z/1000)!==g.tz)) continue;
    project(poly,g,q=>{
      if(excluded) {
        // Retain both original metre coordinates and the full lane tag.
        // The same road shader paints the lines exactly once on this
        // surface, at the previous stripe clearance. Do not add a
        // second sheet below the earlier projection.
        for(const p of separate(q,excluded)) {
          if(!p.every(([x,z,y,,,h])=>clear(x,z,y,h,.35))) continue;
          for(const points of separate(p,rows,(overlap,owner)=>laneTips(overlap,owner,face,tips))) {
            rows.push({points,d,a});
            clearings?.push(points.map(([x,z])=>[x,z]));
          }
        }
        return;
      }
      const before=rows.length;
      lines(q,hw,points=>{
        if(area(points)<1e-7 || !points.every(([x,z,y,,,h])=>clear(x,z,y,h,.35))) return;
        for(const piece of separate(points,rows)) rows.push({points:piece,d,a});
      });
      if(rows.length!==before) clearings?.push(q.map(([x,z])=>[x,z]));
    });
  }
  if(rows.length) {
    const finish=tips.length ? rows.flatMap(({points,d,a})=>
      separate(points,tips,null,0).map(p=>({points:p,d,a}))).concat(tips) : rows;
    return (part,local)=>append(part,local,road,finish,stats);
  }
}

// Test only the exact buried ground from the owner road. The procedural
// yard layout is evaluated unchanged, including every other space under
// a bridge. A rotated bed can reach the lane even when its centre cannot.
export function approachOverlap(clearings) {
  if(!clearings?.length) return;
  const patches=clearings.map(p=>({p,x:Math.min(...p.map(v=>v[0])),z:Math.min(...p.map(v=>v[1])),
    X:Math.max(...p.map(v=>v[0])),Z:Math.max(...p.map(v=>v[1]))}));
  return ({x,z,yaw=0,s,tree})=>{
    const w=tree ? .25 : s[0]*.5,d=tree ? .25 : s[2]*.5;
    const r=w+d;
    for(const row of patches) {
      if(row.X<x-r || row.Z<z-r || row.x>x+r || row.z>z+r) continue;
      const a=Math.cos(yaw),b=Math.sin(yaw);
      const u=p=>a*(p[0]-x)-b*(p[1]-z),v=p=>b*(p[0]-x)+a*(p[1]-z);
      const hit=clip(clip(clip(clip(row.p,p=>u(p)+w),p=>w-u(p)),p=>v(p)+d),p=>d-v(p));
      if(area(hit)>eps) return true;
    }
    return false;
  };
}


