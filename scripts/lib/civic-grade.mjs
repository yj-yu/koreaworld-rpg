// A rectangular patch of local paving and the matching walking surface.
// Coordinates run from (x0,z0) to (x1,z0), (x1,z1), (x0,z1). Use the
// diagonal from the first to the third corner, even when a steep verge
// meets a shallow ramp. platformAt takes slopes in the world axes.
import {outward,rect,toWorld} from './modern-kit.mjs';

export function civicGrade(b,yaw){
  const plat=[];
  const project=P=>P.map(p=>toWorld(...p,yaw).map(n=>+n.toFixed(4)));
  function plane(P,a,du=0,dv=0){
    const [dx,dz]=toWorld(du,dv,yaw);
    plat.push({pts:project(outward(P)),slope:[a,dz,0,dx]});
  }
  function grade(u,d,v,w,levels,c){
    const [p,q,r,t]=typeof levels==='number'?[levels,levels,levels,levels]:levels;
    if(!(u<d&&v<w&&[u,d,v,w,p,q,r,t].every(Number.isFinite)))
      throw Error('Invalid paving patch '+[u,d,v,w,p,q,r,t]);
    const P=rect(u,d,v,w);
    const a=(q-p)/(d-u),b1=(r-q)/(w-v);
    const m=(r-t)/(d-u),n=(t-p)/(w-v);
    if(Math.abs(a-m)<1e-8)plane(P,p-a*u-b1*v,a,b1);
    else{
      plane(P.slice(0,3),p-a*u-b1*v,a,b1);
      plane([P[0],P[2],P[3]],p-m*u-n*v,m,n);
    }
    const A=[u,p,v],B=[d,q,v],C=[d,r,w],D=[u,t,w];
    // A textured course may need smaller panels. Keep their diagonal
    // aligned with the two planes just registered for walking.
    if(typeof c==='function')return c(A,D,C,B);
    b.pushTri(0,A,C,B,c);
    b.pushTri(0,A,D,C,c);
  }
  // A return between two descending verges. Only the triangle lies
  // inside the corner of the site. Keep its face pointing upwards
  // whichever way the two arms run.
  function cornerGrade([u,v,h],[d,hd],[w,hw],c){
    const du=(hd-h)/(d-u),dv=(hw-h)/(w-v);
    const base=h-du*u-dv*v;
    if(![u,v,h,d,hd,w,hw,du,dv,base].every(Number.isFinite))
      throw Error('Invalid paving corner');
    const A=[u,h,v],B=[d,hd,v],C=[u,hw,w];
    const drawn=(d-u)*(w-v)>0?b.pushTri(0,A,C,B,c):b.pushTri(0,A,B,C,c);
    if(!drawn)throw Error('Invalid paving corner');
    plane([[u,v],[d,v],[u,w]],base,du,dv);
  }
  return {plat,project,plane,grade,cornerGrade};
}
