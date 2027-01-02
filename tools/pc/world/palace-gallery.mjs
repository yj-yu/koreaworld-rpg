// Keep the west wing in its web footprint. Recover the original turned
// courses after the palace cut, in the same frame as the six square bases.
// Only the close stone mouldings and carving are artistic estimates.
import * as T from 'three';
import { palaceGarden } from './landmarks.mjs';
import { ringSurface } from './palace-bronze.mjs';

const tau=Math.PI*2;
const mm=v=>Math.round(v*1000)/1000;
const mean=(points,k)=>points.reduce((sum,v)=>sum+v[k],0)/points.length;

export function detachPortico(doc) {
  // The two easternmost points of the museum footprint enclose the porch.
  const [a,b]=palaceGarden.mus.slice().sort(([x],[y])=>y-x);
  const lo=Math.min(a[1],b[1]),hi=Math.max(a[1],b[1]);
  const back=b[0]-(hi-lo)/8;
  const work=[],cut=[];
  const p=new T.Vector3(),v=[];
  doc.getRoot().listScenes()[0].traverse(n=>{
    for (const prim of n.getMesh()?.listPrimitives()??[]) {
      if (prim.getMaterial()?.getName()!=='stone') continue;
      const pose=new T.Matrix4().makeRotationY(-palaceGarden.ry).multiply(new T.Matrix4().fromArray(n.getWorldMatrix()));
      const attr=prim.getAttribute('POSITION'),rgb=prim.getAttribute('COLOR_0');
      const indices=prim.getIndices(),raw=indices.getArray(),keep=[];
      for (let i=0;i<raw.length;i+=3) {
        const q=[];
        for (const k of raw.subarray(i,i+3)) {
          p.fromArray(attr.getElement(k,v)).applyMatrix4(pose);
          if (p.x<back || p.x>a[0] || p.z<lo || p.z>hi || p.y<0) break;
          q.push([p.x,mm(p.y),p.z,...rgb.getElement(k,[]).slice(0,3)]);
        }
        if (q.length===3) {
          const extent=k=>Math.max(...q.map(p=>p[k]))-Math.min(...q.map(p=>p[k]));
          const dx=extent(0),dz=extent(2);
          // A sloping side of a turned section. Keep the square plinth,
          // abacus, soffit, lamps, opening, and wall behind each shaft.
          if (extent(1)>.01 && Math.min(dx,dz)>.002 && Math.max(dx,dz)<.4) {
            cut.push(q);
            continue;
          }
        }
        keep.push(raw[i],raw[i+1],raw[i+2]);
      }
      if (keep.length!==raw.length) work.push({prim,indices,raw,keep});
    }
  });
  const runs=[];
  for (const pt of cut.flat().sort((a,b)=>a[2]-b[2])) {
    if (!runs.length || pt[2]-runs.at(-1).at(-1)[2]>.5) runs.push([]);
    runs.at(-1).push(pt);
  }
  if (runs.length!==6 || work.some(w=>!w.keep.length)) throw Error('Incomplete museum portico');
  const columns=runs.map(points=>{
    const x=mm(mean(points,0)),z=mm(mean(points,2));
    const levels=[...new Set(points.map(p=>p[1]))].sort((a,b)=>a-b);
    const radii=levels.map(y=>{
      const ring=points.filter(p=>p[1]===y);
      const r=mm(Math.hypot(ring[0][0]-x,ring[0][2]-z));
      if (!(r>.2 && r<1) || ring.some(v=>Math.abs(Math.hypot(v[0]-x,v[2]-z)-r)>.001) ||
          Math.abs(mean(ring,0)-x)>.001 || Math.abs(mean(ring,2)-z)>.001)
        throw Error('Irregular museum column');
      return r;
    });
    if (levels.length!==5 || points.length!==4*2*3*16 || levels[2]-levels[1]<5 ||
        !(levels[1]-levels[0]>.1 && levels[3]-levels[2]>.2 && levels[4]-levels[3]>.1))
      throw Error('Missing museum course');
    return {x,z,levels,radii,tint:[3,4,5].map(k=>mean(points,k))};
  });
  for (const {prim,indices,raw,keep} of work)
    prim.setIndices(indices.clone().setArray(new raw.constructor(keep)));
  return {removed:cut.length,columns};
}

// Profile from the square base to the underside of the cap. The beads
// are separate changes of radius within a single watertight surface.
function moulding({levels:[a,b,c,d,e],radii:[plinth,foot,neck,lip,cap]}) {
  const rows=[];
  function section(y0,y1,base,spec) {
    for (const [t,r,light=1] of spec) rows.push([y0+t*(y1-y0),r*base,light]);
  }
  section(a,b,plinth,[
    [-.04,.945,.67],[0,.988,.88],[.055,1],[.175,1],[.22,.99],[.25,.955,.88],
    [.27,.943,.72],[.33,.982],[.4,.99],[.48,.98],[.56,.944],[.58,.886,.8],
    [.61,.873,.74],[.64,.875,.78],[.73,.90],[.77,.894],[.8,.858,.84],[.85,.84,.76],
    [.90,.853],[.95,.852],[1,foot/plinth]
  ]);
  // Shallow entasis, a dressed face between the courses, and a narrow
  // darker return on both sides of each joint.
  const height=c-b,drums=Math.round(height/1.05);
  for (let j=0;j<drums;++j) {
    const t=(j+1)/drums,y=b+height*t;
    const r=foot+(neck-foot)*t+.016*Math.sin(Math.PI*t);
    if (j+1===drums) rows.push([y-.069,r],[y-.046,r,.83],[y-.037,r+.01],[y-.02,r+.011],[y,r]);
    else rows.push([y-.012,r],[y-.003,r-.003,.83],[y,r-.006,.62],
                   [y+.004,r-.003,.84],[y+.012,r]);
  }
  section(c,d,neck,[
    [.04,1.015],[.08,1.062],[.13,1.077],[.21,1.077],[.25,1.05],[.29,1.012,.74],
    [.33,1.01,.74],[.48,1.048,.76],[.7,1.105,.79],[1,lip/neck,.8]
  ]);
  section(d,e,cap,[
    [.29,.816,.76],[.55,.874,.82],[.68,.926,.87],[.72,.964],[.79,.971],
    [.83,.953,.83],[.88,.966],[.96,1],[1.04,1]
  ]);
  return rows;
}

// Two rows of overlapping acanthus leaves. Give each leaf a keel,
// two rolled margins, and a thicker tip that curls away from the bell.
function capital({levels:[,,low,,top],radii:[,,neck,,cap]},surface,vertex) {
  const rise=top-low,span=cap-neck;
  function radial(a,across,y,r,shade) {
    return vertex(Math.sin(a)*r+Math.cos(a)*across,y,Math.cos(a)*r-Math.sin(a)*across,shade);
  }
  for (let j=0;j<2;++j) for (let k=0;k<12;++k) {
    const a=tau*(k+.5*j)/12;
    surface(24,15,(angle,f,pole)=>{
      const t=pole?f:(1+15*f)/17,u=Math.sin(angle);
      const envelope=pole?0:Math.sqrt(Math.sin(t*Math.PI));
      const lobe=1-.13*Math.pow(Math.sin(4*Math.PI*t),4);
      const width=span*.49*lobe*envelope;
      const ridge=.56+.44*Math.cos(u*2*Math.PI);
      const depth=.017*envelope*Math.cos(angle);
      const mid=neck+span*(j ? .04 : -.075);
      const radius=mid+span*((j ? .79 : .66)*t*t+.10*t)+depth*(.7+ridge);
      const y=low+rise*((j ? .235 : .085)+(j ? .59 : .46)*t-.055*t**6);
      return radial(a,width*u,y,radius,.74+.21*ridge+.1*t);
    });
  }
  // Balanced scrolls at the corners, wound from broad root to eye.
  for (let k=0;k<4;++k) for (const side of [-1,1]) {
    const a=tau*(k+.5)/4+side*.125;
    surface(12,40,(angle,f,pole)=>{
      const t=pole?f:(1+40*f)/42,w=tau*(1.19*t-.26);
      const r=span*(.64-.53*t),dr=-span*.53/(tau*1.19);
      const dx=r*Math.sin(w)-dr*Math.cos(w),dy=r*Math.cos(w)+dr*Math.sin(w);
      const thick=pole?0:span*(.134-.078*t);
      const step=thick*Math.cos(angle)/Math.hypot(dx,dy);
      const radius=neck+span*.62-r*Math.cos(w)+dy*step;
      const y=low+.56*rise+r*Math.sin(w)-dx*step;
      return radial(a,1.45*thick*Math.sin(angle),y,radius,.97-.18*t);
    });
  }
}

export function porticoGeometry({columns}) {
  const pos=[],uv=[],rgb=[],indices=[];
  const surface=ringSurface(pos,indices);
  for (const column of columns) {
    const {x,z,tint}=column;
    function vertex(u,y,v,shade) {
      const id=pos.length/3;
      pos.push(x+u,y,z+v);
      uv.push(u+.36*v,y);
      for (const c of tint) rgb.push(c*shade*.91);
      return id;
    }
    const profile=moulding(column);
    surface(128,profile.length-1,(a,t,pole)=>{
      const [y,r,shade=1]=profile[Math.round(t*(profile.length-1))];
      return pole?vertex(0,y,0,shade):vertex(r*Math.sin(a),y,r*Math.cos(a),shade);
    });
    capital(column,surface,vertex);
  }
  const geo=new T.BufferGeometry();
  for (const [name,values,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(values,n));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
