// Share a continuous normal field across the freely rotating head and
// the original skinned neckline. Geometry, draw calls and weights are
// unchanged. Work in millimetres from the source eye anchor for all sizes.
import { Matrix3,Vector3 } from 'three';

function ease(x) {
  x=Math.min(1,Math.max(0,x));
  return x*x*(3-2*x);
}

export function neckline(geometry,anchor) {
  const local=anchor?.matrixWorld.clone().invert();
  const world=local && new Matrix3().getNormalMatrix(anchor.matrixWorld);
  const {position,normal}=geometry.attributes;
  const p=new Vector3(),n=new Vector3(),field=new Vector3();
  for(let i=0;i<position.count;i++) {
    p.fromBufferAttribute(position,i);
    if (local) p.applyMatrix4(local);
    const x=p.x*1000,y=p.y*1000,z=p.z*1000;
    if (y> -121 || y< -204 || Math.abs(x)>72) continue;
    const flare=ease((-y-129)/61),depth=z+98-5.3*flare;
    const radial=Math.hypot(x,depth);
    const mix=ease((-y-121)/21)*ease((y+204)/26)*ease((73-radial)/26)*ease((radial-16)/16);
    if (!(mix>0)) continue;
    field.set(x/radial,.035+.81*flare+.08*Math.abs(x)/radial,depth/radial).normalize();
    if (world) field.applyNormalMatrix(world);
    n.fromBufferAttribute(normal,i);
    if (field.dot(n)<0) field.negate();
    n.lerp(field,mix).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
  }
}

// A slot can supply separate skinned meshes. The same numeric indices
// only refer to the same joints when the bind spaces also agree.
function sameRig(a,b) {
  if (a===b) return true;
  const ar=a.skeleton,br=b.skeleton;
  return ar && br && a.matrixWorld.equals(b.matrixWorld) &&
    a.bindMatrix.equals(b.bindMatrix) && a.bindMatrixInverse.equals(b.bindMatrixInverse) &&
    ar.bones.length===br.bones.length && ar.bones.every((bone,i)=>
      bone===br.bones[i] && ar.boneInverses[i].equals(br.boneInverses[i]));
}

// A rounded fabric edge follows the shirt, including shoulder motion.
// Only refine a complete skin/cloth loop with matching rig weights. Seams
// on zippers, scarves, bags and open lapels stay in the source mesh.
export function finishCollar(layers,anchor,level) {
  if (!anchor || !['full','ultra'].includes(level)) return;
  const inverse=anchor.matrixWorld.clone().invert();
  const byKey=new Map();
  for(const layer of layers) if(layer.collar && layer.border) {
    const {mesh,vertices}=layer;
    for(const {a,b,ka,kb,middle} of layer.border) {
      if (!byKey.has(ka)) {
        const p=mesh.getVertexPosition(vertices[a],new Vector3()).applyMatrix4(mesh.matrixWorld)
          .applyMatrix4(inverse).multiplyScalar(1000);
        byKey.set(ka,{layer,point:p,skin:a,near:new Map()});
      }
      if (!byKey.has(kb)) {
        const p=mesh.getVertexPosition(vertices[b],new Vector3()).applyMatrix4(mesh.matrixWorld)
          .applyMatrix4(inverse).multiplyScalar(1000);
        byKey.set(kb,{layer,point:p,skin:b,near:new Map()});
      }
      byKey.get(ka).near.set(kb,middle);
      byKey.get(kb).near.set(ka,middle);
    }
  }
  const angle=p=>Math.atan2(p.x,p.z+98);
  for(const cloth of layers) if(!cloth.collar && cloth.border) {
    const match=new Map();
    for(const {a,b,ka,kb,middle} of cloth.border) {
      const x=byKey.get(ka),y=byKey.get(kb);
      if (!x?.near.has(kb) || x.layer!==y?.layer) continue;
      const fits=p=>p.y< -131 && p.y> -215 && Math.hypot(p.x,p.z+98)<99;
      if (!fits(x.point) || !fits(y.point)) continue;
      for(const [key,i,next] of [[ka,a,kb],[kb,b,ka]]) {
        const data=byKey.get(key);
        if (!match.has(key)) match.set(key,{...data,key,i,cloth:new Map()});
        match.get(key).cloth.set(next,middle);
      }
    }
    const ring=Array.from(match.values()).sort((a,b)=>angle(a.point)-angle(b.point)),n=ring.length;
    if(n<8 || n>64) continue;
    if(!ring.every((r,i)=>{
      const next=ring[(i+1)%n];
      const step=angle(next.point)-angle(r.point)+(i===n-1?Math.PI*2:0);
      return r.cloth.size===2 && r.cloth.has(next.key) && step>0 && step<1.35;
    })) continue;
    if (!sameRig(ring[0].layer.mesh,cloth.mesh)) continue;
    const loop=key=>ring.flatMap((row,i)=>{
      const next=ring[(i+1)%n].key;
      return key==='skin'?[row.skin,row.near.get(next)]:[row.i,row.cloth.get(next)];
    });
    sew(ring[0].layer,loop('skin'),anchor,0);
    sew(cloth,loop('cloth'),anchor,level==='ultra'?12:8);
    return;
  }
}

function sew(layer,loop,anchor,sides) {
  const {smooth,colours,index}=layer,base=colours.length/3,n=loop.length;
  const surrounding=(i,j)=>base+(i%n)*sides+j%sides;
  for(let i=0;i<n;i++) for(let j=0;j<sides;j++) {
    const a=surrounding(i,j),b=surrounding(i+1,j);
    const c=surrounding(i,j+1),d=surrounding(i+1,j+1);
    index.push(a,b,c,c,b,d);
    const gain=.84+.19*Math.sin(2*Math.PI*j/sides);
    for(let k=0;k<3;k++) colours.push(Math.min(1,colours[loop[i]*3+k]*gain));
  }
  layer.trim={loop,sides,base};
  layer.smooth=raw=>{
    const p=smooth(raw);
    const result=sides?new Float32Array(colours.length):p;
    if(sides) result.set(p);
    const up=new Vector3().setFromMatrixColumn(anchor.matrixWorld,1);
    const scale=up.length();
    up.normalize();
    const row=loop.map(id=>new Vector3().fromArray(p,3*id));
    const points=row.map((v,i)=>{
      const delta=new Vector3();
      const even=!(i%2),d=even?2:3;
      delta.add(row[(i+n-d)%n]).add(row[(i+d)%n]).addScaledVector(v,-2)
        .multiplyScalar(even?1/6:1/48).clampLength(0,.0026*scale);
      const point=v.clone().add(delta);
      point.toArray(result,3*loop[i]);
      return point;
    });
    if(!sides) return result;
    const t=new Vector3(),out=new Vector3(),high=new Vector3(),v=new Vector3();
    for(let i=0;i<n;i++) {
      t.subVectors(points[(i+1)%n],points[(i+n-1)%n]).normalize();
      out.crossVectors(t,up).normalize();
      high.crossVectors(out,t).normalize();
      for(let j=0;j<sides;j++) {
        const a=2*Math.PI*j/sides;
        v.copy(points[i]).addScaledVector(out,(.00048+.00188*Math.cos(a))*scale)
          .addScaledVector(high,(.0007+.00145*Math.sin(a))*scale).toArray(result,3*surrounding(i,j));
      }
    }
    return result;
  };
}
