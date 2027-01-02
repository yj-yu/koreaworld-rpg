// Skin and clothing are simplified separately in the street model. At
// the scale of an Unreal close-up a coarse cuff can show open air behind
// the wrist. Use the two real hems and their original joint weights.
import { Vector3 } from 'three';
import { surfaces } from './person-format.mjs';

function openings(mesh,index) {
  const p=mesh.position,vertices=new Map(),aliases=new Map(),edges=new Map();
  // Treat UV duplicates as one point for the boundary walk only. The
  // triangles retain their original material, normals and skin indices.
  function vertex(i) {
    if (vertices.has(i)) return vertices.get(i);
    const key=[mesh.finish[i],...p.slice(i*3,i*3+3).map(x=>Math.round(x*100000))].join(',');
    if (!aliases.has(key)) aliases.set(key,i);
    const id=aliases.get(key);
    vertices.set(i,id);
    return id;
  }
  for (let i=0;i<index.length;i+=3) {
    const kind=mesh.finish[index[i]];
    if (kind!==surfaces.skin && kind!==surfaces.fabric) continue;
    for (let j=0;j<3;j++) {
      const a=vertex(index[i+j]),b=vertex(index[i+(j+1)%3]);
      if (a===b) continue;
      const key=Math.min(a,b)*65536+Math.max(a,b);
      edges.set(key,edges.has(key)?null:[a,b]);
    }
  }
  // Ignore open chains, branches and the long edges of loose panels.
  const next=new Map(),out=[];
  for (const edge of edges.values()) if (edge) {
    const [a,b]=edge;
    next.set(a,next.has(a)?-1:b);
  }
  for (const first of next.keys()) {
    const ids=[],center=new Vector3();
    let v=first;
    while (next.has(v)) {
      ids.push(v);
      center.add(new Vector3().fromArray(p,v*3));
      const before=v;
      v=next.get(v);
      next.delete(before);
    }
    if (v!==first || ids.length<3 || ids.length>30) continue;
    center.multiplyScalar(1/ids.length);
    out.push({ids,center,kind:mesh.finish[first],joints:new Set(ids.map(i=>mesh.pair[i]>>8))});
  }
  return out;
}

// An estimated inner strip. Start with the closest pair and follow the
// opposite windings. Never add a point that moves independently of the
// original surfaces.
function joinEdges(p,index,a,b,limit) {
  const gap=(x,y)=>(p[x*3]-p[y*3])**2+(p[x*3+1]-p[y*3+1])**2+(p[x*3+2]-p[y*3+2])**2;
  let i=0,j=0,d=Infinity;
  for (let x=0;x<a.length;x++) for (let y=0;y<b.length;y++) {
    const v=gap(a[x],b[y]);
    if (v<d) {i=x;j=y;d=v;}
  }
  const n=a.length,m=b.length,A=x=>a[(i+x)%n],B=y=>b[(j+m-y)%m];
  // On mismatched cuffs a greedy walk can circle one ring, then reuse
  // the same diagonal four times. Minimise total squared length over
  // the two possible first steps. Leave the last step to the other ring
  // so only the initial edge can close the strip.
  const stride=m+1,size=(n+1)*stride,cost=new Float64Array(size),fromA=new Uint8Array(size);
  let best=Infinity,strip;
  for (const firstA of [true,false]) {
    cost.fill(Infinity);
    cost[0]=0;
    for (let x=0;x<=n;x++) for (let y=0;y<=m;y++) {
      if (firstA ? !x || y===m : !y || x===n) continue;
      if ((x===n && !y) || (y===m && !x)) continue;
      const k=x*stride+y,length=gap(A(x),B(y));
      if (length>limit**2) continue;
      const u=x?cost[k-stride]:Infinity,v=y?cost[k-1]:Infinity;
      fromA[k]=u<=v;
      cost[k]=Math.min(u,v)+length;
    }
    const total=cost[size-1-(firstA?1:stride)];
    if (total>=best) continue;
    best=total;
    strip=[];
    fromA[size-1]=!firstA;
    let x=n,y=m;
    while (x || y) {
      if (fromA[x*stride+y]) {
        strip.push(A(x),A(x-1),B(y));
        x--;
      } else {
        strip.push(B(y-1),B(y),A(x));
        y--;
      }
    }
  }
  if (strip) index.push(...strip);
}

export function joinGarmentEdges(mesh,index,bones) {
  const rings=openings(mesh,index);
  for (const [joint,name] of [[9,'Wrist.L'],[13,'Wrist.R'],[4,'Neck']]) {
    const bone=bones.find(b=>b.name===name);
    if (!bone) continue;
    const p=new Vector3(...bone.bindP),neck=joint===4;
    const near=rings.filter(r=>(r.joints.has(joint) || !neck && r.joints.has(joint-1)) &&
      r.center.distanceToSquared(p)<(neck?.15:.13)**2);
    const closest=(kind,target)=>near.filter(r=>r.kind===kind)
      .sort((a,b)=>target.distanceToSquared(a.center)-target.distanceToSquared(b.center))[0];
    const skin=closest(surfaces.skin,p);
    if (!skin) continue;
    const hem=closest(surfaces.fabric,skin.center);
    if (!hem || skin.center.distanceToSquared(hem.center)>.07**2) continue;
    joinEdges(mesh.position,index,skin.ids,hem.ids,neck?.18:.115);
  }
}
