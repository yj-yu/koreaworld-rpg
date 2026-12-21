// Measure the original fringe in the fitted head's coordinate frame once.
// The appearance editor keeps only one compact curve per haircut. Input in
// metres, facial landmarks in millimetres. Skinning is evaluated at rest.
import { Vector3 } from 'three';

export function fringeDepth(mesh,head,eye) {
  const g=mesh.geometry,attr=g.attributes.position;
  if (!attr || attr.count>64000) return;
  const local=head.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const focus=new Vector3().fromArray(eye);
  const points=Array.from({length:attr.count},(_,i)=>{
    const p=mesh.getVertexPosition(i,new Vector3());
    return p.applyMatrix4(local).sub(focus).multiplyScalar(1000);
  });
  const index=g.index;
  const point=i=>points[index?index.getX(i):i];
  // Cover the temple span at two mm and sample height at one mm. Record
  // the most forward point at each sample to handle layered locks.
  const depth=new Float32Array(67*76).fill(-Infinity);
  for (let i=0,n=index?.count??points.length;i<n;i+=3) {
    const a=point(i),b=point(i+1),c=point(i+2);
    if (Math.max(a.z,b.z,c.z)<-90 || Math.min(a.z,b.z,c.z)>110) continue;
    const low=Math.max(26,Math.ceil(Math.min(a.y,b.y,c.y)));
    const high=Math.min(101,Math.floor(Math.max(a.y,b.y,c.y)));
    if (low>high) continue;
    const left=Math.max(-33,Math.ceil(Math.min(a.x,b.x,c.x)/2));
    const right=Math.min(33,Math.floor(Math.max(a.x,b.x,c.x)/2));
    const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
    const den=dx*ey-dy*ex;
    if (Math.abs(den)<1e-7) continue;
    for (let j=left;j<=right;j++) for (let y=low;y<=high;y++) {
      const u=((j*2-a.x)*ey-(y-a.y)*ex)/den;
      const v=((y-a.y)*dx-(j*2-a.x)*dy)/den;
      if (u<0 || v<0 || u+v>1) continue;
      const k=(j+33)*76+y-26;
      depth[k]=Math.max(depth[k],a.z+u*(b.z-a.z)+v*(c.z-a.z));
    }
  }
  return depth;
}

// A lifted fringe can overhang the hairline. A lock close to the skin
// should hide the roots exactly where it enters the forehead. Follow the
// observed boundary on both sides and smooth only the small notches.
export function hairline(depth,section) {
  if (!depth) return;
  const dims=Array.from({length:76},(_,i)=>section(i+26));
  const y=[];
  let found=0;
  for (let i=0;i<67;i++) {
    const x=2*i-66;
    const natural=78-41*(x/66)**2-3*Math.exp(-((x/12)**2));
    let line;
    for (let j=0;j<76;j++) {
      const [w,f,m]=dims[j],z=depth[76*i+j];
      if (!(Math.abs(x)<w) || z===-Infinity) continue;
      const delta=z-(m+(f-m)*Math.pow(1-(x/w)**2,.36));
      if (delta<-.43) continue;
      found++;
      line=Math.min(natural+Math.min(5,delta*.13),j+24);
      break;
    }
    y.push(line??natural);
  }
  if (found<45) return;
  return y.map((v,i)=>{
    const at=k=>y[Math.min(66,Math.max(0,k))];
    const smooth=(at(i-2)+2*at(i-1)+3*v+2*at(i+1)+at(i+2))/9;
    return Math.round(Math.max(25,Math.min(v+.9,smooth))*10)/10;
  });
}
