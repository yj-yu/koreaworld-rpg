// Conform the original regional paving to the actual chunk meshes. This
// is a paint layer. It must not create steps, duplicate floors or affect
// traffic, nav, physics or authored entrances.
import { ShapeUtils,Vector2 } from 'three';
import { gridIndex,isBldg } from '../../../src/street-props.js';
import { quadFlip } from '../../../src/chunk-decode.js';
import { siteStreams } from './site-geometry.mjs';

const eps=1e-8;
function cross(a,b,c) {
  return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
}
function bounds(p,pad=0) {
  let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
  for(const [u,v] of p) {
    x=Math.min(x,u);z=Math.min(z,v);X=Math.max(X,u);Z=Math.max(Z,v);
  }
  return [x-pad,z-pad,X+pad,Z+pad];
}
function overlaps(a,b) {
  return a[0]<b[2] && a[2]>b[0] && a[1]<b[3] && a[3]>b[1];
}
function clip(poly,side,dir=1) {
  if(poly.length<3) return [];
  const out=[];
  let a=poly.at(-1),x=side(a)*dir;
  for(const b of poly) {
    const y=side(b)*dir;
    if((x>eps && y<-eps) || (x<-eps && y>eps)) {
      const t=x/(x-y);
      out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
    }
    if(y>=-eps) out.push(b);
    a=b;x=y;
  }
  return out.length>=3?out:[];
}

// A convex cutter takes one polygon out of another. Keep disjoint convex
// pieces so that a set of overlapping strips cannot flicker at grazing angles.
function partition(poly,cutter,out) {
  let a=cutter.at(-1);
  for(const b of cutter) {
    if(!poly.length) break;
    if(Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])>eps) {
      const side=p=>cross(a,b,p);
      if(out) {
        const rest=clip(poly,side,-1);
        if(rest.length) out.push(rest);
      }
      poly=clip(poly,side);
    }
    a=b;
  }
  return poly;
}
function subtract(list,cutter) {
  if(cutter.length<3 || !list.length) return list;
  const out=[];
  for(const p of list) {
    // A missed corner must not split an unrelated slab into thin strips.
    if(partition(p,cutter).length) partition(p,cutter,out);
    else out.push(p);
  }
  return out;
}
export function footprint({x,z,yaw,s}) {
  const u=Math.sin(yaw),v=Math.cos(yaw),w=s[0]/2,d=s[2]/2;
  const at=(a,b)=>[x+v*a+u*b,z-u*a+v*b];
  return [at(-w,-d),at(w,-d),at(w,d),at(-w,d)];
}
function face(p,ha,hb,hc) {
  const [a,b,c]=p,m=cross(a,b,c);
  if(Math.abs(m)<eps) return null;
  const x=((hb-ha)*(c[1]-a[1])-(hc-ha)*(b[1]-a[1]))/m;
  const z=((hc-ha)*(b[0]-a[0])-(hb-ha)*(c[0]-a[0]))/m;
  if(m<0) p.reverse();
  return {p,x,z,y:q=>ha+x*(q[0]-a[0])+z*(q[1]-a[1])};
}

// Use the real DEM diagonal, including the coastal exception, and the
// owner of each cell. A missing adjacent DEM propagates to sampleSites.
function terrain(ctx,area) {
  const [x,z,X,Z]=area,cell=ctx.surfaceAt(x,z).cell,rows=[];
  for(let u=Math.floor(x/cell)*cell;u<X;u+=cell) for(let v=Math.floor(z/cell)*cell;v<Z;v+=cell) {
    const {n,x0,z0,heights:h,cover}=ctx.surfaceAt(u+.5*cell,v+.5*cell);
    const i=(v-z0)/cell*n+(u-x0)/cell;
    const a=[u,v],b=[u+cell,v],c=[u,v+cell],d=[u+cell,v+cell];
    if(quadFlip(h,cover,i,n))
      rows.push(face([a,b,d],h[i],h[i+1],h[i+n+1]),face([a,d,c],h[i],h[i+n+1],h[i+n]));
    else rows.push(face([a,b,c],h[i],h[i+1],h[i+n]),face([d,c,b],h[i+n+1],h[i+n],h[i+1]));
  }
  return rows;
}

// Public ChunkCollider.hasRoad retains the worker's original metre vertices.
// Read just the 3x3 owners requested by the source and trim to the street.
function roadFaces(ctx,chunks,area,pad) {
  const rows=[];
  for(const [cx,cz] of chunks) {
    const mesh=ctx.centreCollider?.hasRoad(cx,cz)??ctx.coll.hasRoad(cx,cz);
    if(!mesh?.idx?.length) continue;
    const {pos:p,idx,detail,uv,norm}=mesh;
    for(let i=0;i<idx.length;i+=3) {
      const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
      if(Math.max(p[a],p[b],p[c])<area[0] || Math.min(p[a],p[b],p[c])>area[2] ||
         Math.max(p[a+2],p[b+2],p[c+2])<area[1] || Math.min(p[a+2],p[b+2],p[c+2])>area[3]) continue;
      const kind=detail?.[idx[i]]??0;
      if(kind<0 || (norm && norm[a+1]+norm[b+1]+norm[c+1]<1.35)) continue;
      const tri=face([[p[a],p[a+2]],[p[b],p[b+2]],[p[c],p[c+2]]],p[a+1],p[b+1],p[c+1]);
      if(!tri || Math.hypot(tri.x,tri.z)>1) continue;
      // Ribbon V is constant across the road. The transverse vector
      // identifies a crossing even when both streets have the same width.
      if(uv) for(let j=0;j<3;j++) {
        const l=idx[i+j],r=idx[i+(j+1)%3];
        if(uv[2*l+1]!==uv[2*r+1]) continue;
        const dx=p[3*r]-p[3*l],dz=p[3*r+2]-p[3*l+2],h=Math.hypot(dx,dz);
        if(h>.01) {tri.width=[dx/h,dz/h];break;}
      }
      // triHitY accepts barycentric coordinates down to -0.001. Do
      // not paint a lower floor in the millimetre-wide physics margin
      // of a higher curb. Retain the exact unexpanded visible road.
      const centre=tri.p.reduce(([x,z],q)=>[x+q[0]/3,z+q[1]/3],[0,0]);
      tri.margin=tri.p.map(q=>[q[0]+.0031*(q[0]-centre[0]),q[1]+.0031*(q[1]-centre[1])]);
      tri.kind=kind;
      rows.push(tri);
    }
  }
  return gridIndex(rows,r=>bounds(r.p,pad));
}

function buildings(ctx,area,pad) {
  const cut=[];
  for(const list of ctx.coll.byChunk.values()) for(const b of list) {
    if(!isBldg(b) || b.x0>area[2] || b.x1<area[0] || b.z0>area[3] || b.z1<area[1]) continue;
    for(const q of ctx.coll.quads(b)) {
      const v=[];
      for(let i=0;i<q.pts.length;i+=2) v.push(new Vector2(q.pts[i],q.pts[i+1]));
      for(const indices of ShapeUtils.triangulateShape(v,[])) {
        const p=indices.map(i=>v[i].toArray());
        if(cross(...p)<0) p.reverse();
        cut.push(p);
      }
    }
  }
  return gridIndex(cut,p=>bounds(p,pad));
}

// Each part of the original slab has one owner. Paint only the upper
// envelope of its permitted support. Keep the raised curb, crossing road
// and zebra paint intact. Never connect a sidewalk top to the road below.
function surface(ctx,slab,roads,walls,conflicts) {
  const {it,c,rect}=slab,{x,z,yaw}=it;
  const area=bounds(rect),surfaces=[],blocked=conflicts.slice();
  const u=Math.sin(yaw),v=Math.cos(yaw);
  for(const wall of walls(x,z)) if(overlaps(area,bounds(wall))) blocked.push(wall);
  for(const tri of roads(x,z)) {
    const margin=partition(tri.margin,rect);
    if(!margin.length) continue;
    const p=partition(tri.p,rect),kind=tri.kind,ref=tri.y(margin[0])-ctx.heightAt(...margin[0]);
    if(ref>1.4 || ref<-.5) continue;
    const crosses=tri.width && Math.abs(u*tri.width[0]+v*tri.width[1])>.58;
    if((kind>=3 && kind<=5) || (kind>=10 && (crosses || c>5)) ||
       (kind===1 && (c<=5 || ref>.17))) blocked.push(margin);
    else surfaces.push({...tri,p,margin});
  }
  for(const tri of terrain(ctx,area)) {
    const p=partition(tri.p,rect);
    if(p.length) surfaces.push({...tri,p});
  }
  const visible=[];
  for(const [j,a] of surfaces.entries()) {
    if(!a.p.length) continue;
    let list=[a.p];
    for(const [k,b] of surfaces.entries()) {
      if(j===k || !list.length || !overlaps(bounds(a.p),bounds(b.margin??b.p))) continue;
      const gap=q=>b.y(q)-a.y(q);
      if(b.margin) list=subtract(list,clip(b.margin,q=>gap(q)-.001));
      const cut=b.p.every(q=>Math.abs(gap(q))<eps)?(k<j?b.p:[]):clip(b.p,gap);
      list=subtract(list,cut);
    }
    for(const mask of blocked) list=subtract(list,mask);
    for(const poly of list) visible.push({poly,f:a});
  }
  return visible;
}

function paint(output,visible,slab) {
  const strips=slab.strips.map(s=>({s,rect:footprint(s)}));
  for(const {poly,f} of visible) {
    let pending=[poly];
    // Cut the tinted bands out of the base. They never share a pixel of
    // area, even when several high-detail roads are stacked at a crossing.
    for(const {s,rect} of strips) {
      const rest=[];
      for(const p of pending) {
        const inside=partition(p,rect);
        if(inside.length) {
          output.push({s,p:inside,f,paint:2});
          partition(p,rect,rest);
        } else rest.push(p);
      }
      pending=rest;
    }
    for(const p of pending) output.push({s:slab.it,p,f,paint:1});
  }
}

function mesh(rows,ox,oz) {
  const count=rows.reduce((n,row)=>n+row.p.length,0);
  if(!count) return;
  const part=siteStreams(count,count-rows.length*2);
  let start=0,out=0;
  for(const {p,f,s,paint} of rows) {
    const u=Math.sin(s.yaw),v=Math.cos(s.yaw),sp=Math.sin(s.p||0),cp=Math.cos(s.p||0);
    const v0=((s.x*u+s.z*v)*cp-s.y*sp)%512;
    const scale=Math.hypot(1,s.bank||0),n=Math.hypot(1,f.x,f.z);
    for(let j=0;j<p.length;j++) {
      const i=start+j,[x,z]=p[j],dx=x-s.x,dz=z-s.z;
      // Subtract the kilometre origin before float rounding. A thin
      // clearance replaces the web polygon offset, leaving gameplay Y.
      part.pos.set([x-ox,f.y(p[j])+.012,z-oz],3*i);
      part.norm.set([-f.x/n,1/n,-f.z/n],3*i);
      part.col.set(s.col,3*i);
      part.uv.set([64+(dx*v-dz*u)*scale,(v0<0?v0+512:v0)+(dx*u+dz*v)/cp],2*i);
      part.finish.set([31,paint],2*i);
      if(j<2) continue;
      const a=3*start,b=3*(i-1),c=3*i,P=part.pos;
      const area=(P[b]-P[a])*(P[c+2]-P[a+2])-(P[b+2]-P[a+2])*(P[c]-P[a]);
      // A cut exactly through a corner can leave a sliver thinner
      // than two float32 steps at the far edge of the kilometre.
      const length=(a,b)=>Math.hypot(P[b]-P[a],P[b+2]-P[a+2]);
      if(area<=.000125*Math.max(length(a,b),length(a,c),length(b,c))) continue;
      part.idx[out++]=start;part.idx[out++]=i;part.idx[out++]=i-1;
    }
    start+=p.length;
  }
  if(!out) return;
  if(out<part.idx.length) part.idx=part.idx.slice(0,out);
  return {key:'ped-paving',part};
}

export function paving(ctx,slabs,owners,chunks) {
  if(!slabs.length) return;
  const area=bounds(slabs.flatMap(s=>s.rect)),pad=Math.max(...slabs.map(s=>Math.hypot(s.it.s[0],s.it.s[2])))/2+.01;
  const roads=roadFaces(ctx,chunks,area,pad),walls=buildings(ctx,area,pad);
  const nearby=gridIndex(owners,r=>bounds(r.rect,pad)),result=[];
  for(const slab of slabs) {
    const conflicts=[];
    for(const row of nearby(slab.it.x,slab.it.z)) {
      if(row.index<slab.index && overlaps(bounds(row.rect),bounds(slab.rect))) conflicts.push(row.rect);
    }
    paint(result,surface(ctx,slab,roads,walls,conflicts),slab);
  }
  return mesh(result,ctx.tx*1000,ctx.tz*1000);
}

