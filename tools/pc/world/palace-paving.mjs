// Close palace paving is cut from the web quads, after their terrain fit.
// Keep one batch, the exact top diagonal and the player's original floors.
// Only shoulders, skirts, colour variation and shadowed joints are estimates.
import * as T from 'three';

const segments=3, perimeter=segments*4;
const corners=[[0,0],[0,1],[1,1],[1,0]];

// Both the path builder and the woldae use triangles ABC and ACD.
// Interpolating along that diagonal preserves sloping approach stones.
function point([a,b,c,d],u,v) {
  const mid=Math.min(u,v),first=1-Math.max(u,v),last=Math.abs(v-u);
  const edge=u>v?d:b;
  return a.map((x,k)=>first*x+mid*c[k]+last*edge[k]);
}

export function stoneBatch(count,bed) {
  const vertices=count*(1+perimeter+16*(segments+1)+(bed?4:0));
  const indices=new Uint32Array(count*(7*perimeter+(bed?2:0))*3);
  const xyz=new Float32Array(vertices*3),rgb=new Float32Array(vertices*3);
  const uv=new Float32Array(vertices*2);
  let cursor=0,next=0;
  function write([x,y,z,u,v],tint,gain) {
    const j=cursor++;
    xyz[3*j]=x;xyz[3*j+1]=y;xyz[3*j+2]=z;
    uv[2*j]=u;uv[2*j+1]=v;
    for (let i=0;i<3;++i) rgb[3*j+i]=tint[i]*gain;
    return j;
  }
  function tri(i,j,k) {
    indices[next++]=i;indices[next++]=j;indices[next++]=k;
  }
  function stone(q,tint,bottom,mortar) {
    // Vary individual dressed edges without advancing the browser RNG.
    let seed=cursor+1531;
    function rnd() {
      seed=Math.imul(seed,1664525)+1013904223>>>0;
      return seed/4294967296;
    }
    const side=i=>Math.hypot(q[i][0]-q[0][0],q[i][2]-q[0][2]);
    const du=side(3),dv=side(1);
    if (Math.min(du,dv)<.03 || bottom!=null && q[0][1]-bottom<.02)
      throw Error('Invalid palace stone');
    // Gaps in the painted path shorten the sides by a few millimetres.
    // Measure heights on the full walking triangle even inside that gap.
    function surface(u,v,corner=false) {
      const sample=point(q,u,v);
      if (!mortar) return sample;
      const [a,,c]=mortar;
      let x=(sample[0]-a[0])/(c[0]-a[0]),z=(sample[2]-a[2])/(c[2]-a[2]);
      if (corner) x=z=x<.5?Math.max(x,z):Math.min(x,z);
      const full=point(mortar,x,z);
      full[1]+=.024;
      return full;
    }
    // Each of the 12 samples describes the top, a fine lip, a worn edge
    // and its return to the bedding. The outside corners stay put.
    const ring=[];
    for (let i=0;i<4;++i) {
      const a=corners[i],b=corners[(i+1)%4];
      for (let j=0;j<segments;++j) {
        const t=j?(j+.45*(rnd()-.5))/segments:0;
        const u=a[0]+(b[0]-a[0])*t,v=a[1]+(b[1]-a[1])*t;
        const chip=rnd()>.82?rnd():0;
        const wear=.005+.003*rnd()+chip*.007,drop=.007+.003*rnd()+chip*.004;
        const iu=Math.min(.085,wear/du),iv=Math.min(.085,wear/dv);
        // Keep opposite corners and the fan centre on A-C. No facet
        // may straddle both halves of a sloping paving stone.
        const ix=(.5-u)*2*iu,iz=(.5-v)*2*iv;
        const top=surface(u+ix,v+iz,u===v),lip=surface(u+.36*ix,v+.36*iz);
        const edge=surface(u,v),base=[...edge];
        lip[1]-=drop*.24;
        edge[1]-=drop;
        base[1]=bottom??(base[1]-.034);
        ring.push({top,lip,edge,base,t,drop});
      }
    }
    const centre=write(surface(.5,.5,true),tint,1);
    for (const {top} of ring) write(top,tint,1);
    for (let j=0;j<perimeter;++j)
      tri(centre,centre+1+j,centre+1+(j+1)%perimeter);

    // Split normals at the four corners. The two chamfers and the wall
    // share a profile. Keep side UVs nondegenerate for tangent generation.
    for (let i=0;i<4;++i) {
      const start=cursor;
      for (let j=0;j<=segments;++j) {
        const {top,lip,edge,base,t,drop}=ring[(i*segments+j)%perimeter];
        const s=(i%2?du:dv)*(j===segments?1:t);
        const strip=([x,y,z],depth,light)=>write([x,y,z,s,depth],tint,light);
        strip(top,0,1);
        strip(lip,drop*.55,.985);
        strip(edge,drop,.86);
        strip(base,drop+edge[1]-base[1],bottom==null ? .39 : .69);
        if (!j) continue;
        for (let k=0;k<3;++k) {
          const a=start+(j-1)*4+k;
          tri(a,a+1,a+5);
          tri(a,a+5,a+4);
        }
      }
    }
    if (mortar) {
      const start=cursor;
      for (const p of mortar) write(p,tint,.44);
      tri(start,start+1,start+2);
      tri(start,start+2,start+3);
    }
  }
  return {stone,finish() {
    if (cursor!==vertices || next!==indices.length) throw Error('Incomplete stone batch');
    const g=new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(indices,1));
    g.setAttribute('position',new T.BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    g.computeVertexNormals();
    return g;
  }};
}

// The browser's terrace builder emits the top and four open-bottom sides
// of each block. Keep its actual kerb, step and backing depths.
export function dressTerrace(geometry) {
  const {position:p,color,uv}=geometry.attributes;
  if (!p.count || p.count>20*24000 || p.count%20 || geometry.index.count!==p.count*1.5) throw Error('Unexpected terrace layout');
  const batch=stoneBatch(p.count/20,false);
  for (let i=0;i<p.count;i+=20) {
    const top=corners.map((_,j)=>[p.getX(i+j),p.getY(i+j),p.getZ(i+j),uv.getX(i+j),uv.getY(i+j)]);
    batch.stone(top,[color.getX(i),color.getY(i),color.getZ(i)],p.getY(i+4));
  }
  return batch.finish();
}

// The drawing has gaps. Its walking tables describe full slab extents,
// so that mortar can continue under the gap without moving either slab.
export function dressPath({pos,uv,colors,indices,patch}) {
  const count=pos.length/12;
  if (!count || !Number.isInteger(count) || indices.length!==count*6 || count>24000)
    throw Error('Unexpected paving layout');
  const batch=stoneBatch(count,true);
  let n=0;
  for (const {du,dv,x0,z0,nx,nz} of patch.paving) {
    for (let i=0;i<nx;++i) for (let j=0;j<nz;++j,++n) {
      const q=corners.map((_,k)=>{
        const a=4*n+k;
        return [pos[3*a],pos[3*a+1],pos[3*a+2],uv[2*a],uv[2*a+1]];
      });
      const bed=corners.map(([u,v],k)=>{
        const x=x0+(u+i)*du,z=z0+(v+j)*dv;
        if (Math.hypot(x-q[k][0],z-q[k][2])>.035) throw Error('Paving and walking surfaces diverged');
        return [x,q[k][1]-.024,z,x*.52,z*.52];
      });
      batch.stone(q,colors.slice(n*12,n*12+3),null,bed);
    }
  }
  return batch.finish();
}
