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
