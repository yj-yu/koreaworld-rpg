// A few reusable profiles. Work in metres and keep positions relative to
// the source marker before reducing to float. No new gameplay colliders.
import { BufferGeometry,Float32BufferAttribute,Vector3,Color } from 'three';

const tau=Math.PI*2;
const colors=new Map();
function color(tint) {
  if (!colors.has(tint)) colors.set(tint,new Color(tint));
  return colors.get(tint);
}

export function finish(doc,scene,offset,name,roughness,metal=0) {
  const pos=[],tint=[],indices=[];
  function vertex(p,c,gain=1) {
    if (pos.length>=4800000) throw Error('Review near detail budget '+name);
    const q=color(c);
    tint.push(q.r*gain,q.g*gain,q.b*gain);
    pos.push(p.x+offset.x,p.y+offset.y,p.z+offset.z);
    return pos.length/3-1;
  }
  function join(a,b,flip=false,loop=false) {
    const n=a.length;
    for (let i=0;i<n-(loop?0:1);i++) {
      const j=(i+1)%n;
      if (flip) indices.push(a[i],b[i],a[j],a[j],b[i],b[j]);
      else indices.push(a[i],a[j],b[i],a[j],b[j],b[i]);
    }
  }
  // A turned profile. Positive depths run out of the support. Varying
  // the radius along the rim embosses the petals on a tile end.
  function turn(origin,axis,side,steps,profile,gain=1) {
    const up=new Vector3().crossVectors(axis,side).normalize();
    const a=new Vector3().crossVectors(up,axis);
    const directions=Array.from({length:steps},(_,i)=>{
      const angle=i*tau/steps;
      return a.clone().multiplyScalar(Math.cos(angle)).addScaledVector(up,Math.sin(angle));
    });
    let previous;
    for (const [r,d,c,petals=0] of profile) {
      const hub=origin.clone().addScaledVector(axis,d);
      if (!r) {
        const mid=vertex(hub,c,gain);
        for (let i=0;i<steps;i++) indices.push(previous[i],previous[(i+1)%steps],mid);
        break;
      }
      const row=directions.map((ray,i)=>vertex(hub.clone().addScaledVector(ray,
        r*(1+petals*Math.cos(i*6*tau/steps))),c,gain));
      if (previous) join(previous,row,false,true);
      previous=row;
    }
  }
  function emit() {
    if (!indices.length) return 0;
    if (indices.length>6000000) throw Error('Review near detail budget '+name);
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(pos,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const normal=g.getAttribute('normal').array;
    for (let i=0;i<normal.length;i+=3) {
      const x=normal[i],y=normal[i+1],z=normal[i+2];
      if (!(x*x+y*y+z*z>.99)) throw Error('Degenerate detail on '+name);
    }
    const attr=array=>doc.createAccessor().setType('VEC3').setArray(array);
    const mat=doc.createMaterial(name).setRoughnessFactor(roughness).setMetallicFactor(metal);
    const prim=doc.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION',attr(g.getAttribute('position').array))
      .setAttribute('NORMAL',attr(normal)).setAttribute('COLOR_0',attr(Float32Array.from(tint)))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(g.index.array));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
    const faces=indices.length/3;
    g.dispose();
    pos.length=tint.length=indices.length=0;
    return faces;
  }
  function seal(ids,hub,flip) {
    for (let i=0;i<ids.length;i++) {
      const a=ids[i],b=ids[(i+1)%ids.length];
      if (flip) indices.push(b,a,hub);
      else indices.push(a,b,hub);
    }
  }
  return {vertex,join,turn,seal,emit};
}
