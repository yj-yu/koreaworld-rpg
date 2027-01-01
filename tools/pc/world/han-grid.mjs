import { ROAD_UV } from '../../../public/app-ext/mapo-bridge.js';

// Evaluate the original deckMat / accentMat vertex projections *before*
// a triangle is cut. Its plane, paint class or lane can change at an
// interpolated vertex. The fragment shader sees four interpolants in the
// two full-precision UV channels. Keep metric coordinates across rebases.
function project(name,row,level) {
  const [x,y,z,nx,ny,nz,,,,u,v]=row;
  if (name==='han-water') return row.concat(x,z);
  if (name==='han-bridge-steel') {
    row[9]=x; row[10]=y;
    return row.concat(z,level);
  }
  const plan=Math.abs(ny)>.7;
  let s=u<0?-u:plan?x:z*nx-x*nz,t=plan?z:y;
  let kind=u>0?0:1+v+(plan?8:0);
  if (u>ROAD_UV/2) {
    kind=-Math.floor(u/ROAD_UV+.5);
    s=u+kind*ROAD_UV;
    t=v;
  } else if (u<0 && v<0) {
    t=y;
    kind=-v;
  }
  row[9]=s; row[10]=t;
  return row.concat(kind,level);
}

// Slice the original Han meshes on the same 1 km grid as the native
// terrain. A span can be longer than a cell. Sorting the edge endpoints
// before the cut gives neighbours the very same point and interpolants.
const side=1000;
const tile=x=>Math.floor(x/side);
function cut(poly,axis,value,sign) {
  const out=[];
  let a=poly.at(-1);
  for (const b of poly) {
    if ((a[axis]-value)*(b[axis]-value)<0) {
      const [p,q]=a[axis]<b[axis]?[a,b]:[b,a];
      const t=(value-p[axis])/(q[axis]-p[axis]);
      const v=p.map((x,i)=>x+(q[i]-x)*t);
      v[axis]=value;
      out.push(v);
    }
    if ((b[axis]-value)*sign>=0) out.push(b);
    a=b;
  }
  return out;
}

class Span {
  constructor(tx,tz,name) {
    this.tx=tx; this.tz=tz; this.name=name;
    this.xyz=[]; this.normals=[]; this.colors=[]; this.uv=[]; this.tags=[]; this.indices=[];
  }
  vertex(p) {
    if (p.owner===this) return p.row;
    const i=this.xyz.length/3;
    this.xyz.push(p[0]-(this.tx+.5)*side,p[1],p[2]-(this.tz+.5)*side);
    this.normals.push(p[3],p[4],p[5]);
    this.colors.push(p[6],p[7],p[8]);
    this.uv.push(p[9],p[10]);
    this.tags.push(p[11],p[12]);
    p.owner=this; p.row=i;
    return i;
  }
  add(list) {
    const i=this.vertex(list[0]);
    let j=this.vertex(list[1]);
    for (let v=2;v<list.length;v++) {
      const k=this.vertex(list[v]);
      this.indices.push(i,j,k);
      j=k;
    }
  }
  close() {
    const {tx,tz,name}=this;
    return {tx,tz,name,xyz:Float32Array.from(this.xyz),normals:Float32Array.from(this.normals),
      colors:Float32Array.from(this.colors),uv:Float32Array.from(this.uv),
      tags:Float32Array.from(this.tags),indices:Uint32Array.from(this.indices)};
  }
}

// Each group owns local positions in metres. Keep the grid origin in
// double precision until the last step. No per-frame geometry extraction.
export class RiverGrid {
  constructor(tiles,level) {
    this.level=level;
    this.tiles=tiles;
    this.cells=new Map();
  }
  triangle(name,a,b,c) {
    const x0=tile(Math.min(a[0],b[0],c[0])),z0=tile(Math.min(a[2],b[2],c[2]));
    const x1=Math.max(x0,Math.ceil(Math.max(a[0],b[0],c[0])/side)-1);
    const z1=Math.max(z0,Math.ceil(Math.max(a[2],b[2],c[2])/side)-1);
    if (![x0,z0,x1,z1].every(Number.isSafeInteger) || x1-x0>8 || z1-z0>8) throw Error('Invalid Han extent');
    for (let x=x0;x<=x1;x++) for (let z=z0;z<=z1;z++) {
      const key=x+'_'+z;
      if (this.tiles && !this.tiles.has(key)) continue;
      let list=[a,b,c];
      if (x>x0) list=cut(list,0,x*side,1);
      if (x<x1) list=cut(list,0,(x+1)*side,-1);
      if (z>z0) list=cut(list,2,z*side,1);
      if (z<z1) list=cut(list,2,(z+1)*side,-1);
      if (list.length<3) continue;
      let cell=this.cells.get(key);
      if (!cell) this.cells.set(key,cell=new Map());
      let mesh=cell.get(name);
      if (!mesh) cell.set(name,mesh=new Span(x,z,name));
      mesh.add(list);
    }
  }
  collect(name,geometry,include) {
    const {position:p,normal:n,color:c,uv}=geometry.attributes;
    const indices=geometry.index;
    if (!p || p.itemSize!==3 || !indices || indices.count%3 ||
        (name!=='han-water' && (!n || !c)) || (name!=='han-bridge-steel' && !uv))
      throw Error('Invalid river channels '+name);
    const rows=[];
    const read=i=>rows[i]??=project(name,[p.getX(i),p.getY(i),p.getZ(i),
      n?.getX(i)??0,n?.getY(i)??1,n?.getZ(i)??0,
      c?.getX(i)??1,c?.getY(i)??1,c?.getZ(i)??1,uv?.getX(i)??0,uv?.getY(i)??0],this.level);
    for (let k=0;k<indices.count;k+=3) {
      if (include && !include(k)) continue;
      this.triangle(name,read(indices.getX(k)),read(indices.getX(k+1)),read(indices.getX(k+2)));
    }
  }
  close() {
    const cells=[];
    for (const cell of this.cells.values()) {
      const meshes=Array.from(cell.values(),p=>p.close());
      const {tx,tz}=meshes[0];
      cells.push({tx,tz,meshes});
      cell.clear();
    }
    this.cells.clear();
    return cells.sort((a,b)=>a.tx-b.tx || a.tz-b.tz);
  }
}
