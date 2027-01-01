// Each garment has its own mesh. Keep a short top outside the waistband
// at both levels of detail. Work only when building an outfit.
import * as THREE from 'three';
const TOP=3,LEGS=4;

export function tuckWaist({position,classes,pair,index},sleeve=i=>(pair[i]>>8)>=4) {
  let hem=Infinity,belt=-Infinity;
  for (let i=0;i<classes.length;i++) {
    if (classes[i]===TOP && !sleeve(i)) hem=Math.min(hem,position[i*3+1]);
    if (classes[i]===LEGS) belt=Math.max(belt,position[i*3+1]);
  }
  if (!(hem>0 && hem<belt)) return false;
  const scale=hem/.9,low=hem-.033*scale,loops=[[],[]],points=new Map();
  const point=i=>{
    if (!points.has(i)) points.set(i,new THREE.Vector3().fromArray(position,i*3));
    return points.get(i);
  };
  for (let i=0;i<index.length;i+=3) {
    const a=index[i],b=index[i+1],c=index[i+2],kind=classes[a];
    if ((kind!==TOP && kind!==LEGS) || classes[b]!==kind || classes[c]!==kind) continue;
    if (kind===TOP && (sleeve(a) || sleeve(b) || sleeve(c))) continue; // sleeves
    const x=position[3*a+1],y=position[3*b+1],z=position[3*c+1];
    if (Math.min(x,y,z)>belt || Math.max(x,y,z)<hem) continue;
    const tri=[point(a),point(b),point(c)];
    loops[kind===TOP?0:1].push({tri,box:new THREE.Box3().setFromPoints(tri)});
  }
  const ray=new THREE.Ray(),hit=new THREE.Vector3();
  const cuts=(a,b)=>{
    for (let i=0;i<3;i++) {
      ray.origin.copy(a[i]);
      const length=ray.direction.subVectors(a[(i+1)%3],a[i]).length();
      ray.direction.normalize();
      if (ray.intersectTriangle(...b,false,hit) && hit.distanceTo(ray.origin)<length) return true;
    }
    return false;
  };
  // For a fitted sweater the band can contain thousands of triangles.
  // Index the stationary top once, then move only the trousers.
  const buckets=new Map(),cell=x=>Math.floor(x/Math.max(.01,.02*scale));
  for (const a of loops[0]) for (let x=cell(a.box.min.x);x<=cell(a.box.max.x);x++) {
    if (!buckets.has(x)) buckets.set(x,[]);
    buckets.get(x).push(a);
  }
  const crosses=()=>loops[1].some(b=>{
    b.box.setFromPoints(b.tri);
    for (let x=cell(b.box.min.x);x<=cell(b.box.max.x);x++) {
      const set=buckets.get(x);
      if (set) for (const a of set)
        if (a.box.intersectsBox(b.box) && (cuts(a.tri,b.tri) || cuts(b.tri,a.tri))) return true;
    }
    return false;
  });
  if (!crosses()) return false;
  const band=new THREE.Box3(),vertices=[];
  for (let i=0;i<classes.length;i++) if (classes[i]===LEGS && position[i*3+1]>low) {
    vertices.push(i);band.expandByPoint(point(i));
  }
  const mid=(band.max.z+band.min.z)*.5;
  // Ease towards the hem. Leave the original mesh if even the largest
  // correction fails. Never change the number of vertices or their joints.
  for (const inset of [.007,.014,.021,.024]) {
    for (const i of vertices) {
      const p=point(i).fromArray(position,i*3),dz=p.z-mid;
      const t=Math.min(1,(p.y-low)/(.05*scale));
      const k=t*t*(3-2*t)*inset*scale/Math.max(.04,Math.hypot(p.x,dz));
      p.x-=k*p.x;p.z-=k*dz;
    }
    if (!crosses()) {
      for (const i of vertices) point(i).toArray(position,i*3);
      return true;
    }
  }
  return false;
}

// Only the outer layer of a short, untucked outfit. Never move a skirt,
// a long coat, armour, or a tucked-in shirt.
export function fitWaist(h,body) {
  let top,legs;
  for (const part of body) if (part.name==='cloth') {
    const name=h.slots[h.kinds.cloth.slot[part.own[0]]].map?.replace(/-[fm]-c$/,'');
    if (/^(jeans(-skinny|-wide)?|slacks(-wide)?|chinos|joggers)$/.test(name)) legs=part;
    else if (/^(sweater(-v)?|sweatshirt|hoodie|tee|windbreaker|track-top|jacket-crop)$/.test(name)) top=part;
  }
  if (!legs || !top) return false;
  const split=legs.own.length,n=split+top.own.length;
  const position=new Float32Array(n*3),classes=new Uint8Array(n),index=new Uint32Array(legs.index.length+top.index.length);
  position.set(legs.position);position.set(top.position,split*3);
  classes.fill(LEGS,0,split);classes.fill(TOP,split);
  index.set(legs.index);
  for (let i=0;i<top.index.length;i++) index[legs.index.length+i]=top.index[i]+split;
  const arm=h.bones.map(b=>/Arm|Shoulder|Wrist/.test(b.name));
  if (!tuckWaist({position,classes,index},i=>arm[top.joints[top.own[i-split]*4]])) return false;
  legs.position.set(position.subarray(0,split*3));
  return true;
}
