import { give } from '../lib/aside.js';

// Geometry shared by the park and the off-thread grid builder. No scene,
// DOM or terrain cache is held by this module.
const TAU=Math.PI*2;

export function surfaceData(paint, withUV=true) {
  const positions=[], colors=[], uv=[], indices=[];
  // Shared vertices give smooth silhouettes and normals on limbs and crowns.
  function rings(rows,hex,tag) {
    const n=rows[0].length;
    const color=paint(hex);
    for(let j=0;j<rows.length;j++) {
      const row=rows[j],base=positions.length/3;
      for(let i=0;i<n;i++) {
        const [x,y,z]=row[i];
        positions.push(x,y,z);
        colors.push(color.r,color.g,color.b);
        if(withUV) uv.push(tag[0],tag[1]);
        if(!j) continue;
        const a=base+i,b=base+(i+1)%n;
        if(j!==1 || rows[0][0].some((v,k)=>v!==rows[0][1][k])) indices.push(a-n,b,b-n);
        if(j!==rows.length-1 || row[0].some((v,k)=>v!==row[1][k])) indices.push(a-n,a,b);
      }
    }
  }
  function face(points, hex, coords, project) {
    const base=positions.length/3, c=paint(hex);
    for (let i=0; i<points.length; i++) {
      const p = project ? project(points[i]) : points[i];
      positions.push(p[0],p[1],p[2]);
      colors.push(c.r,c.g,c.b);
      if (withUV && coords) uv.push(...coords[i]);
      if (i>=2) indices.push(base,base+i,base+i-1);
    }
  }
  return {face,rings,positions,colors,indices,uv};
}

export function shapes(g) {
  function ring(x,y,z,rx,rz,n) {
    return Array.from({length:n},(_,i)=>{
      const a=i*2*Math.PI/n;
      return [x+rx*Math.cos(a),y,z+rz*Math.sin(a)];
    });
  }
  const still=[0,0];
  function limb(a,b,r,s,col,tag=still) {
    g.rings([ring(...a,r,r,6),ring(...b,s,s,6)],col,tag);
  }
  function oval([x,y,z],w,h,d,col,tag=still,n=6) {
    const rows=[];
    for(let i=0;i<=4;i++) {
      const a=i*Math.PI/4,k=Math.sin(a);
      const row=ring(x,y-h*Math.cos(a),z,w*k,d*k,n);
      rows.push(row);
    }
    g.rings(rows,col,tag);
  }
  return {limb,oval};
}

export function tube(g,a,b,ra,rb,col,tag=[0,0],n=7) {
  const [x,y,z]=b.map((v,i)=>v-a[i]), len=Math.hypot(x,y,z);
  if(len<1e-6) return;
  const h=Math.hypot(x,z),u=h>1e-6?[z/h,0,-x/h]:[1,0,0];
  const v=[-y*u[2]/len,(x*u[2]-z*u[0])/len,y*u[0]/len];
  const loop=(p,r)=>Array.from({length:n},(_,j)=>{
    const t=j*TAU/n;
    return p.map((q,i)=>q+r*(Math.cos(t)*u[i]+Math.sin(t)*v[i]));
  });
  g.rings([loop(a,ra),loop(b,rb)],col,tag);
}

export function block(g,x,y,z,w,h,d,color,p=(...v)=>v) {
  const corners=[];
  for(const j of [-1,1])for(const k of [-1,1])for(const i of [-1,1])
    corners.push(p(x+i*w/2,y+j*h/2,z+k*d/2));
  for(const f of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])
    g.face(f.map(i=>corners[i]),color);
}

// Linear vertex colours in normalized bytes. Retain float positions so
// the rendered ground agrees with the height sampler along all tile edges.
const palette=new Map();
export function paint(hex){
  let c=palette.get(hex);
  if(!c){
    const byte=x=>{
      const n=(x&255)/255;
      return Math.round(255*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4));
    };
    palette.set(hex,c={r:byte(hex>>16),g:byte(hex>>8),b:byte(hex)});
  }
  return c;
}

// Different surfaces often share a corner, but the two sides of a step
// must not share its normal. Merge only exact matches, after shading.
// Reuse the normal scratch space as the remap plus a bounded lookup.
function compact(p, normal, c, ix, scratch) {
  const n = p.length / 3;
  const rows = new Uint32Array(scratch.buffer, 0, n);
  const mask = (1 << Math.min(16, 31 - Math.clz32(2 * n))) - 1;
  const table = new Uint32Array(scratch.buffer, 4 * n, mask + 1);
  const bits = new Uint32Array(p.buffer);
  table.fill(0);
  let count = 0;
  for (let i = 0, k = 0; i < n; i++, k += 3) {
    // Metre-aligned coordinates often share the entire low half.
    const hash = Math.imul(bits[k], 997) ^ Math.imul(bits[k+2], 7937) ^ bits[k+1];
    const key = (hash ^ hash>>>16) & mask;
    const j = table[key] - 1, a = j * 3;
    if (j >= 0 && bits[a] === bits[k] && bits[a+1] === bits[k+1] && bits[a+2] === bits[k+2] &&
        normal[a] === normal[k] && normal[a+1] === normal[k+1] && normal[a+2] === normal[k+2] &&
        c[a] === c[k] && c[a+1] === c[k+1] && c[a+2] === c[k+2]) {
      rows[i] = j;
      continue;
    }
    if (count < i) for (let v = 0; v < 3; v++) {
      const to = count * 3 + v;
      bits[to] = bits[k+v];
      normal[to] = normal[k+v];
      c[to] = c[k+v];
    }
    rows[i] = count;
    table[key] = ++count;
  }
  const idx = count < 65535 && ix.BYTES_PER_ELEMENT === 4 ? new Uint16Array(ix.length) : ix;
  // Two survey points can collapse to the same Float32 position.
  // Preserve seams in colour or normal, but omit zero-width faces.
  const same = (a, b) => p[a] === p[b] && p[a+1] === p[b+1] && p[a+2] === p[b+2];
  let used = 0;
  for (let k = 0; k < ix.length; k += 3) {
    const a = rows[ix[k]], b = rows[ix[k+1]], d = rows[ix[k+2]];
    if (same(3*a, 3*b) || same(3*a, 3*d) || same(3*b, 3*d)) continue;
    idx[used++] = a;
    idx[used++] = b;
    idx[used++] = d;
  }
  const trim = a => count === n ? a : a.slice(0, 3 * count);
  return { p: trim(p), ix: used === idx.length ? idx : idx.slice(0, used), normal: trim(normal), c: trim(c) };
}

export function pack(g, merge=false){
  const p=new Float32Array(g.positions),c=new Uint8Array(g.colors);
  const ix=p.length/3>=65535 ? new Uint32Array(g.indices) : new Uint16Array(g.indices);
  // Equivalent to indexed BufferGeometry.computeVertexNormals. Keep the
  // shared rings smooth, but preserve each step, kerb and paving face.
  const temp=new Float32Array(p.length),normal=new Int8Array(p.length);
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,d=ix[i+2]*3;
    const x=p[d]-p[b],y=p[d+1]-p[b+1],z=p[d+2]-p[b+2];
    const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    for(let j=i;j<i+3;j++){
      const k=ix[j]*3;
      temp[k]+=nx;temp[k+1]+=ny;temp[k+2]+=nz;
    }
  }
  for(let i=0;i<p.length;i+=3){
    const a=temp[i],b=temp[i+1],d=temp[i+2],len=Math.sqrt(a*a+b*b+d*d);
    const scale=len ? 127/len : 0;
    normal[i]=Math.round(a*scale);normal[i+1]=Math.round(b*scale);normal[i+2]=Math.round(d*scale);
  }
  const data = merge && p.length ? compact(p, normal, c, ix, temp) : {p,ix,normal,c};
  return give(data, [data.p.buffer, data.ix.buffer, data.normal.buffer, data.c.buffer]);
}

export function packedMesh(T,scene,name,data,roughness=.73) {
  const geo=new T.BufferGeometry(), {p,normal,c,ix}=data;
  geo.setAttribute('position',new T.BufferAttribute(p,3));
  geo.setAttribute('normal',new T.BufferAttribute(normal,3,true));
  geo.setAttribute('color',new T.BufferAttribute(c,3,true));
  geo.setIndex(new T.BufferAttribute(ix,1));
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness}));
  m.name='yeouido-'+name;
  scene.add(m);
  return m;
}
