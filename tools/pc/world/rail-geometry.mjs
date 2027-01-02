// KWR1 prop sections. Keep source colour, normal and metre-valued aR in
// UV0. The masked fence cannot share the ballast's opaque draw call.
import { Matrix4,Vector3 } from 'three';
import { siteFinish } from './site-surfaces.mjs';
import { platformPassages } from './rail-platforms.mjs';
const width=1000;
const layouts={pos:3,norm:3,col:3,uv:2,finish:2};

function grow(a,n) {
  const b=new a.constructor(n);
  b.set(a);
  return b;
}
class Section {
  constructor(kind) {
    this.kind=kind;
    this.n=this.used=0;
    this.data={idx:new Uint32Array(1536)};
    for(const [k,m] of Object.entries(layouts)) this.data[k]=new Float32Array(1024*m);
  }
  vertex(v) {
    const a=this.data,i=this.n++;
    if(i*3>=a.pos.length)
      for(const k of Object.keys(layouts)) a[k]=grow(a[k],a[k].length*2);
    a.pos[3*i]=v[0];a.pos[3*i+1]=v[1];a.pos[3*i+2]=v[2];
    const l=Math.hypot(v[3],v[4],v[5])||1;
    a.norm[3*i]=v[3]/l;a.norm[3*i+1]=v[4]/l;a.norm[3*i+2]=v[5]/l;
    a.col[3*i]=v[6];a.col[3*i+1]=v[7];a.col[3*i+2]=v[8];
    a.uv[2*i]=v[9];a.uv[2*i+1]=v[10];a.finish[2*i]=this.kind;
    return i;
  }
  triangle(i,j,k) {
    const {pos:p,norm:n}=this.data,a=i*3,b=j*3,c=k*3;
    const dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2];
    const ex=p[c]-p[a],ey=p[c+1]-p[a+1],ez=p[c+2]-p[a+2];
    const x=dy*ez-dz*ey,y=dz*ex-dx*ez,z=dx*ey-dy*ex;
    // A repeated corner of an original quad, or a clip through its tip,
    // can make one of its triangles collapse. Keep the other half.
    if(x===0&&y===0&&z===0) {this.compact=true;return;}
    if(!(n[a]||n[a+1]||n[a+2]) || !(n[b]||n[b+1]||n[b+2]) || !(n[c]||n[c+1]||n[c+2])) {
      const len=Math.hypot(x,y,z);
      for(const t of [a,b,c]) if(!(n[t]||n[t+1]||n[t+2])) {
        n[t]=x/len;n[t+1]=y/len;n[t+2]=z/len;
      }
    }
    if(this.used>=this.data.idx.length) this.data.idx=grow(this.data.idx,this.data.idx.length*2);
    const indices=this.data.idx;
    indices[this.used++]=i;indices[this.used++]=j;indices[this.used++]=k;
  }
  finish(key,utc) {
    const part={idx:this.data.idx.slice(0,this.used)};
    if(this.compact) {
      const remap=new Uint32Array(this.n);
      let count=0;
      for(const i of part.idx) if(!remap[i]) remap[i]=++count;
      for(let i=0;i<this.used;i++) part.idx[i]=remap[part.idx[i]]-1;
      for(const [k,m] of Object.entries(layouts)) {
        const dst=part[k]=new Float32Array(count*m),src=this.data[k];
        for(let i=0;i<this.n;i++) if(remap[i])
          for(let j=0;j<m;j++) dst[(remap[i]-1)*m+j]=src[i*m+j];
      }
    } else for(const [k,m] of Object.entries(layouts)) part[k]=this.data[k].slice(0,this.n*m);
    return {key,part:siteFinish(part,utc)};
  }
}

// Clip with a half-open ownership rule for faces coincident with a tile
// edge. Sort intersection endpoints by coordinate so neighbouring builds
// make the same cut, even when the triangle winding is reversed.
function cut(p,axis,bound,sign) {
  const out=[];
  let a=p.at(-1);
  for(const b of p) {
    const da=(a[axis]-bound)*sign,db=(b[axis]-bound)*sign;
    if(da*db<0) {
      const [u,v]=a[axis]<b[axis]?[a,b]:[b,a];
      const f=(bound-u[axis])/(v[axis]-u[axis]);
      const q=u.map((x,i)=>x+(v[i]-x)*f);
      q[axis]=bound;
      out.push(q);
    }
    if(db>=0) out.push(b);
    a=b;
  }
  return out;
}
function poly(section,p) {
  if(p.length<3) return;
  const i=section.vertex(p[0]);
  let j=section.vertex(p[1]);
  for(let k=2;k<p.length;k++) {
    const t=section.vertex(p[k]);
    section.triangle(i,j,t);
    j=t;
  }
}
function tracks(mesh,x,z,plain,fence,passages) {
  const {position:p,normal:n,color:c,aR:r}=mesh.geometry.attributes;
  const indices=mesh.geometry.index.array,opaqueIds=new Uint32Array(p.count),maskIds=new Uint32Array(p.count);
  const vertex=i=>[p.getX(i)-x,p.getY(i),p.getZ(i)-z,n.getX(i),n.getY(i),n.getZ(i),
    c.getX(i),c.getY(i),c.getZ(i),r.getX(i),r.getY(i)];
  const lookup=(section,i)=>{
    const seen=section===plain?opaqueIds:maskIds;
    if(!seen[i]) seen[i]=1+section.vertex(vertex(i));
    return seen[i]-1;
  };
  const masked=i=>r.getY(i)>5.1 && r.getY(i)<8.9;
  for(let t=0;t<indices.length;t+=3) {
    const a=indices[t],b=indices[t+1],d=indices[t+2];
    const ax=p.getX(a)-x,bx=p.getX(b)-x,dx=p.getX(d)-x;
    const az=p.getZ(a)-z,bz=p.getZ(b)-z,dz=p.getZ(d)-z;
    const x0=Math.min(ax,bx,dx),x1=Math.max(ax,bx,dx),z0=Math.min(az,bz,dz),z1=Math.max(az,bz,dz);
    if(x0>=width||x1<0||z0>=width||z1<0) continue;
    // Only an entire fence face is masked. Some hall UV bands cross the
    // same interval on their way from a lower to a higher material tag.
    const mask=masked(a)&&masked(b)&&masked(d);
    const section=mask?fence:plain;
    const opened=passages?.(a,x0,x1,z0,z1,p.getY(a),p.getY(b),p.getY(d),
      ()=>[vertex(a),vertex(b),vertex(d)]);
    if(opened) {
      for(let q of opened) {
        if(x0<0) q=cut(q,0,0,1);
        if(x1>width) q=cut(q,0,width,-1);
        if(z0<0) q=cut(q,2,0,1);
        if(z1>width) q=cut(q,2,width,-1);
        poly(section,q);
      }
      continue;
    }
    if(x0>=0 && x1<=width && z0>=0 && z1<=width) {
      section.triangle(lookup(section,a),lookup(section,b),lookup(section,d));
      continue;
    }
    let q=[vertex(a),vertex(b),vertex(d)];
    if(x0<0) q=cut(q,0,0,1);
    if(x1>width) q=cut(q,0,width,-1);
    if(z0<0) q=cut(q,2,0,1);
    if(z1>width) q=cut(q,2,width,-1);
    poly(section,q);
  }
}
function masts(mesh,x,z,plain) {
  const {position:p,normal:n,color:c}=mesh.geometry.attributes;
  const indices=mesh.geometry.index?.array??Uint32Array.from({length:p.count},(_,i)=>i),m=new Matrix4(),q=new Vector3(),d=new Vector3();
  let count=0;
  for(let j=0;j<mesh.count;j++) {
    mesh.getMatrixAt(j,m);
    m.elements[12]-=x;m.elements[14]-=z;
    // Keep a mast together in the cell of the original ground anchor.
    if(m.elements[12]<0||m.elements[12]>=width||m.elements[14]<0||m.elements[14]>=width) continue;
    const start=plain.n;
    count++;
    for(let i=0;i<p.count;i++) {
      q.fromBufferAttribute(p,i).applyMatrix4(m);
      d.fromBufferAttribute(n,i).transformDirection(m);
      plain.vertex([q.x,q.y,q.z,d.x,d.y,d.z,c.getX(i),c.getY(i),c.getZ(i),0,9]);
    }
    for(let i=0;i<indices.length;i+=3) plain.triangle(start+indices[i],start+indices[i+1],start+indices[i+2]);
  }
  return count;
}

// The web layer uses LineSegments and thinLine(.02). KWR1 carries
// triangles, so put two orthogonal two-sided ribbons on that same axis.
function wires(mesh,x,z,plain) {
  const p=mesh.geometry.attributes.position,c=mesh.material.color;
  let count=0;
  const a=new Vector3(),b=new Vector3(),dir=new Vector3(),u=new Vector3(),v=new Vector3();
  for(let i=0;i<p.count;i+=2) {
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);
    a.x-=x;a.z-=z;b.x-=x;b.z-=z;
    if(Math.min(a.x,b.x)>=width+.01||Math.max(a.x,b.x)<-.01||
       Math.min(a.z,b.z)>=width+.01||Math.max(a.z,b.z)<-.01) continue;
    dir.subVectors(b,a);
    if(!dir.lengthSq()) continue;
    dir.normalize();
    u.set(-dir.z,0,dir.x);
    if(!u.lengthSq()) u.set(1,0,0);
    u.normalize();
    v.crossVectors(dir,u);
    const point=(q,d,n,s)=>[q.x+s*.01*d.x,q.y+s*.01*d.y,q.z+s*.01*d.z,
      n.x,n.y,n.z,c.r,c.g,c.b,0,9];
    for(const [d,n] of [[u,v],[v,u]]) {
      const s=d===u?1:-1;
      let q=[point(a,d,n,s),point(a,d,n,-s),point(b,d,n,-s),point(b,d,n,s)];
      if(Math.min(a.x,b.x)<.01) q=cut(q,0,0,1);
      if(Math.max(a.x,b.x)>width-.01) q=cut(q,0,width,-1);
      if(Math.min(a.z,b.z)<.01) q=cut(q,2,0,1);
      if(Math.max(a.z,b.z)>width-.01) q=cut(q,2,width,-1);
      poly(plain,q);
    }
    count++;
  }
  return count;
}
export function railGeometry(scene,tx,tz,utc,stats,banks=[]) {
  const x=tx*width,z=tz*width,plain=new Section(27),fence=new Section(28);
  const openings=platformPassages(scene.userData.offline?.platforms,x,z,banks,stats);
  for(const o of scene.children) {
    if(o.name==='railways') tracks(o,x,z,plain,fence,openings);
    if(o.name==='railway-masts') stats.masts=masts(o,x,z,plain);
    if(o.name==='railway-wires') stats.wires=wires(o,x,z,plain);
  }
  const parts=[];
  if(plain.used) parts.push(plain.finish('railways',utc));
  if(fence.used) parts.push(fence.finish('railway-fence',utc));
  return parts;
}
