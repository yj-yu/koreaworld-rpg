// Preserve the mapped outline and the width, depth and colour of the
// original stone. The bevels and the size of each dressed cap are estimates.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { make } from '../../../public/landmarks/shapes.js';
import { pointInLocalPoly } from '../../../src/landmarks/platforms.js';
import { palaceGarden } from './landmarks.mjs';
import { stoneBatch } from './palace-paving.mjs';

const key=([x,y,z])=>[x,y,z].map(v=>Math.round(v*1000)).join(',');
const face=points=>points.map(key).sort().join('/');

export function detachCoping(doc) {
  const {pool,ry,skirt,poolTop}=palaceGarden;
  const p=new T.Vector3(),buf=[],work=[];
  const corners=new Map(pool.map(([x,z],i)=>[key([x,poolTop,z]),i]));
  const widths=[];
  doc.getRoot().listScenes()[0].traverse(node=>{
    const m=new T.Matrix4().makeRotationY(-ry).multiply(new T.Matrix4().fromArray(node.getWorldMatrix()));
    for (const prim of node.getMesh()?.listPrimitives()??[]) {
      if (prim.getMaterial()?.getName()!=='stone') continue;
      const position=prim.getAttribute('POSITION'),indices=prim.getIndices();
      const raw=indices.getArray(),candidates=new Map();
      for (let i=0;i<raw.length;i+=3) {
        const tri=[];
        for (let k=0;k<3;++k) {
          p.fromArray(position.getElement(raw[i+k],buf)).applyMatrix4(m);
          if (Math.min(Math.abs(p.y-poolTop),Math.abs(p.y-skirt))>.0001) break;
          tri.push(p.toArray());
        }
        if (tri.length!==3) continue;
        candidates.set(i,face(tri));
        // One top triangle per run contains both inner corners. Its
        // third point gives the actual offset in the browser assembly.
        if (!tri.every(q=>Math.abs(q[1]-poolTop)<.0001)) continue;
        const ids=tri.map(q=>corners.get(key(q)));
        const edge=ids.filter(id=>id!==undefined);
        if (edge.length!==2) continue;
        const [a,b]=edge.map(j=>pool[j]);
        const [x,,z]=tri[ids.indexOf(undefined)];
        const u=b[0]-a[0],v=b[1]-a[1];
        widths.push(Math.abs((x-a[0])*v-(z-a[1])*u)/Math.hypot(u,v));
      }
      work.push({prim,indices,raw,candidates});
    }
  });
  const width=Math.round(widths[0]*1000)/1000;
  if (widths.length!==pool.length || !(width>.1) || widths.some(w=>Math.abs(w-width)>.0001))
    throw Error('Unmatched garden coping');

  // Replay the web rim on a recorder. Require the exact six triangles
  // of every run before replacing any indices in the survey copy.
  const faces=new Map();
  const stone={pushQuad(...q) {
    const [a,b,c,d]=[0,3,6,9].map(i=>q.slice(i,i+3));
    faces.set(face([a,b,c]),q[12]);
    faces.set(face([a,c,d]),q[12]);
  }};
  const {poolRim}=make({UV_METRIC:1,pointInLocalPoly});
  poolRim({b:{stone},rgb:i=>[i,0,0]},pool,skirt,poolTop,width,0,1,2);
  const removed=faces.size,colors=[];
  for (const row of work) {
    const {raw,prim,candidates}=row;
    row.keep=[];
    for (let i=0;i<raw.length;i+=3) {
      const id=candidates.get(i),layer=faces.get(id);
      if (layer===undefined) row.keep.push(raw[i],raw[i+1],raw[i+2]);
      else {
        faces.delete(id);
        colors[layer]??=prim.getAttribute('COLOR_0').getElement(raw[i],[]).slice(0,3);
      }
    }
  }
  if (faces.size || removed!==6*pool.length) throw Error('Incomplete garden coping');
  for (const {prim,indices,raw,keep} of work) if (keep.length!==raw.length) {
    if (!keep.length) throw Error('Missing palace stone');
    prim.setIndices(indices.clone().setArray(new raw.constructor(keep)));
  }
  return {removed,width,colors};
}

// Intersect adjacent offsets, including the re-entrant corners. A single
// backing ring closes every joint below the independently bevelled caps.
export function gardenCoping({coping:{width,colors},basin:{level}}) {
  const {pool,skirt,poolTop:top}=palaceGarden;
  const area=pool.reduce((s,[x,z],i)=>{
    const [u,v]=pool[(i+1)%pool.length];
    return s+x*v-z*u;
  },0);
  const loop=area>0 ? pool : [...pool].reverse();
  const runs=loop.map(([x,z],i)=>{
    const [a,b]=loop[(i+1)%loop.length];
    const length=Math.hypot(a-x,b-z);
    if (length<.12) throw Error('Short garden coping');
    return {length,nx:(b-z)/length,nz:(x-a)/length,count:Math.max(1,Math.round(length/.82))};
  });
  function offset(i,d) {
    const [x,z]=loop[i],a=runs[(i+loop.length-1)%loop.length],b=runs[i];
    const dot=1+a.nx*b.nx+a.nz*b.nz;
    if (dot<.25) throw Error('Sharp garden coping');
    return [x+d*(a.nx+b.nx)/dot,z+d*(a.nz+b.nz)/dot];
  }
  const pos=[],uv=[],rgb=[],idx=[];
  const caps=stoneBatch(runs.reduce((n,r)=>n+r.count,0),false);
  for (const [i,{length,count}] of runs.entries()) {
    const next=(i+1)%loop.length;
    function side(d,t,y) {
      const [x,z]=offset(i,d),[u,v]=offset(next,d);
      return [x+(u-x)*t,y,z+(v-z)*t];
    }
    // The original wall meets the water at d=0. Bury 3 mm behind it
    // to avoid light leaks when the water and rock LODs differ.
    function rail(d,y,e,h,tint,gain) {
      const start=pos.length/3;
      const span=Math.hypot(d-e,h-y);
      for (const [s,H,v] of [[d,y,0],[e,h,span]]) {
        for (const t of [0,1]) {
          pos.push(...side(s,t,H));
          uv.push(t*length,v);
          rgb.push(...tint.map(c=>c*gain));
        }
      }
      for (const j of [0,1,3,0,3,2]) idx.push(start+j);
    }
    rail(-.003,skirt,-.003,top-.024,colors[0],1);
    rail(-.003,top-.024,width,top-.024,colors[1],.46);
    rail(width,top-.024,width,skirt,colors[2],1);
    // Distribute 9 mm joints along the actual mitres. The ends of
    // neighbouring runs use the same bisector, including reflex joins.
    for (let j=0;j<count;++j) {
      const q=[];
      for (const [d,end] of [[-.018,0],[-.018,1],[width+.015,1],[width+.015,0]]) {
        const [x,z]=offset(i,d),[a,b]=offset(next,d);
        const distance=Math.hypot(a-x,b-z);
        if (distance<count*.12) throw Error('Narrow garden cap');
        const t=(j+end)/count+(end?-.0045:.0045)/distance;
        const [u,y,v]=side(d,t,top);
        q.push([u,y,v,u,v]);
      }
      const tint=colors[1].map(c=>c*(.93+.09*Math.sin(73*i+89*j)));
      caps.stone(q,tint,top-.103);
    }
  }
  const base=new T.BufferGeometry();
  for (const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])
    base.setAttribute(name,new T.Float32BufferAttribute(data,size));
  base.setIndex(idx);
  base.computeVertexNormals();
  const cap=caps.finish(),g=mergeGeometries([base,cap]);
  base.dispose();cap.dispose();
  const p=g.getAttribute('position');
  const damp=new T.BufferAttribute(new Float32Array(p.count*2),2);
  for (let i=0;i<p.count;++i) damp.setXY(i,p.getY(i)-level,.45);
  g.setAttribute('uv1',damp);
  return g;
}
