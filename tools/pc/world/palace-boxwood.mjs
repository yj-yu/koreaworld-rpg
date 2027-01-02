// PC cook only. Use the original clipped boxwood transforms and colours.
// Fit a single skin to overlapping crowns before growing any outer leaves.
// Never use this surface for collision or alter the garden layout.
import * as T from 'three';

const step=.071;
const box=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5));

// Partition in garden metres. Empty paths between beds cost no voxels.
function beds(rows) {
  const out=[];
  for (const [matrix,colour] of rows) {
    const m=matrix.elements;
    if (![m[0],m[5],m[10]].every(v=>v>=.3 && v<2) ||
        [m[1],m[2],m[4],m[6],m[8],m[9]].some(v=>Math.abs(v)>1e-6))
      throw Error('Expected axis-aligned garden planting');
    const bounds=box.clone().applyMatrix4(matrix).expandByScalar(step);
    const parts=[{x:m[12],y:m[13],z:m[14],w:m[0],h:m[5],d:m[10],colour}];
    for (let i=out.length-1;i>=0;--i) {
      if (!bounds.intersectsBox(out[i].bounds)) continue;
      bounds.union(out[i].bounds);
      parts.push(...out[i].parts);
      out.splice(i,1);
    }
    out.push({bounds,parts});
  }
  return out;
}

const edges=[];
for (let i=0;i<8;++i) for (let j=1;j<=4;j*=2) if (!(i&j)) edges.push([i,i+j]);

// A surface net with one vertex per mixed cell. The same cell always
// owns the corner of each of its incident quads, including the underside.
function skin({parts,bounds},{pos,rgb,uv,indices}) {
  const {min,max}=bounds.expandByScalar(step*2);
  const count=v=>Math.ceil((max[v]-min[v])/step)+1;
  const nx=count('x'),ny=count('y'),nz=count('z'),plane=nx*ny,n=plane*nz;
  if (!Number.isSafeInteger(n) || n<=0 || n>4000000) throw Error('Unexpected garden extent');
  const value=new Float32Array(n).fill(-2),tint=new Uint32Array(n);
  const stride=[1,nx,plane],offset=[0,1,nx,nx+1,plane,plane+1,plane+nx,plane+nx+1];
  for (const b of parts) {
    const range=(key,size)=>[Math.floor((b[key]-min[key]-size*.5)/step)-1,
                             Math.ceil((b[key]-min[key]+size*.5)/step)+1];
    const [x0,x1]=range('x',b.w),[y0,y1]=range('y',b.h),[z0,z1]=range('z',b.d);
    for (let z=z0;z<=z1;++z) for (let y=y0;y<=y1;++y) {
      const qz=2*(min.z+z*step-b.z)/b.d,qy=2*(min.y+y*step-b.y)/b.h;
      const slice=1-qy**4-qz**4;
      for (let x=x0;x<=x1;++x) {
        const qx=2*(min.x+x*step-b.x)/b.w,i=z*plane+y*nx+x;
        // Take the union of the rounded, clipped crowns.
        const f=slice-qx**4;
        if (f>value[i]) { value[i]=f;tint[i]=b.colour; }
      }
    }
  }
  const id=new Int32Array(n).fill(-1),c=new T.Color(),samples=new Float32Array(8);
  for (let z=0;z<nz-1;++z) for (let y=0;y<ny-1;++y) for (let x=0;x<nx-1;++x) {
    const i=z*plane+y*nx+x;
    let mask=0,source=0;
    for (let k=0;k<8;++k) {
      const j=i+offset[k];
      samples[k]=value[j];
      if (samples[k]>0) {mask|=1<<k;source=tint[j];}
    }
    if (!mask || mask===255) continue;
    let u=0,v=0,w=0,cuts=0;
    for (const [a,b] of edges) {
      if ((samples[a]>0)===(samples[b]>0)) continue;
      const t=samples[a]/(samples[a]-samples[b]);
      u+=b-a===1?t:(a&1);
      v+=b-a===2?t:((a>>1)&1);
      w+=b-a===4?t:(a>>2);
      ++cuts;
    }
    // Avoid nearly collapsed corners after Nanite quantization.
    const q=d=>Math.min(.93,Math.max(.07,d/cuts));
    const start=id[i]=pos.length/3;
    pos.push(min.x+step*(x+q(u)),min.y+step*(y+q(v)),min.z+step*(z+q(w)));
    // Fixed in local space across tile reloads and camera changes.
    c.setHex(source).multiplyScalar(.48+.13*Math.sin(.71*x+2.81*y+.42*z));
    rgb.push(c.r,c.g,c.b);
    uv.push(0,-1);
    for (let k=0;k<3;++k) {
      if ((samples[0]>0)===(samples[1<<k]>0)) continue;
      const a=stride[(k+1)%3],b=stride[(k+2)%3];
      const left=id[i-a],far=id[i-a-b],right=id[i-b];
      if (!(left>=0 && far>=0 && right>=0)) throw Error('Open garden boundary');
      if (samples[0]>0) indices.push(start,left,right,left,far,right);
      else indices.push(start,right,left,left,right,far);
    }
  }
}

export function boxwood(rows) {
  if (!rows?.length || rows.length>1024) throw Error('Incorrect garden planting');
  const pos=[],rgb=[],uv=[],indices=[];
  for (const bed of beds(rows)) skin(bed,{pos,rgb,uv,indices});
  // Only roots on exposed skin are eligible, never the interior faces
  // between overlapping shrubs. Use a split blade with a raised midrib.
  const surface=new T.BufferGeometry();
  surface.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  const {position,normal}=surface.attributes;
  const p=new T.Vector3(),n=new T.Vector3(),t=new T.Vector3(),w=new T.Vector3(),end=new T.Vector3(),v=new T.Vector3();
  const c=new T.Color();
  let seed=137;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function leaf(at,x,y,intensity) {
    pos.push(at.x,at.y,at.z);
    uv.push(x,y);
    rgb.push(c.r*intensity,c.g*intensity,c.b*intensity);
  }
  const core=position.count;
  if (!core || core>230000) throw Error('Incorrect hedge density');
  for (let i=0;i<core;++i) {
    n.fromBufferAttribute(normal,i);
    if (n.y<-.65) continue;
    p.fromBufferAttribute(position,i).addScaledVector(n,-.008);
    const angle=random()*Math.PI*2;
    t.set(Math.cos(angle),random()-.32,Math.sin(angle));
    w.crossVectors(n,t);
    if (w.lengthSq()<.0001) continue;
    w.normalize();
    t.crossVectors(w,n);
    const length=.04+random()*.031,span=length*(.26+.12*random());
    t.multiplyScalar(.83).addScaledVector(n,.55+random()*.61).normalize();
    const a=pos.length/3;
    c.fromArray(rgb,i*3).multiplyScalar(1.67+.9*random());
    end.copy(p).addScaledVector(t,length);
    leaf(p,0,0,.64);
    v.lerpVectors(p,end,.55).addScaledVector(n,.005);
    leaf(v,0,.55,1.24);
    leaf(end,0,1,1.16);
    v.lerpVectors(p,end,.49).addScaledVector(w,span);
    leaf(v,1,.49,1);
    v.addScaledVector(w,-2*span);
    leaf(v,-1,.49,1);
    indices.push(a,a+1,a+3,a+3,a+1,a+2,a+1,a,a+4,a+1,a+4,a+2);
  }
  surface.dispose();
  const g=new T.BufferGeometry();
  for (const [key,attr,stride] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(attr,stride));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
