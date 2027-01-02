// Route the browser pool and both dishes into the existing palace water
// pass. Glass used by other parts of the museum keeps its original maps.
import * as T from 'three';
import { palaceGarden } from './landmarks.mjs';

// Recover the original triangulation and waterline from the assembled
// glass, never from a copied offset or an approximate particle drop.
export function detachBasin(doc) {
  const {pool,ry,poolTri}=palaceGarden;
  const c=Math.cos(ry),s=Math.sin(ry);
  const outline=pool.map(([x,z])=>[x*c+z*s,z*c-x*s]);
  const p=new T.Vector3(),faces=[],parts=[];
  const expected=new Set();
  const key=ids=>[...ids].sort((a,b)=>a-b).join('/');
  for (let i=0;i<poolTri.length;i+=3)
    expected.add(key([0,1,2].map(k=>poolTri.charCodeAt(i+k)-48)));
  let level;
  doc.getRoot().listScenes()[0].traverse(node=>{
    for (const prim of node.getMesh()?.listPrimitives()??[]) {
      if (prim.getMaterial()?.getName()!=='glass') continue;
      const points=prim.getAttribute('POSITION'),index=prim.getIndices(),raw=index.getArray();
      const m=new T.Matrix4().fromArray(node.getWorldMatrix());
      const buf=[],keep=[];
      for (let i=0;i<raw.length;i+=3) {
        const tri=[],height=[];
        for (let k=0;k<3;++k) {
          p.fromArray(points.getElement(raw[i+k],buf)).applyMatrix4(m);
          tri.push(outline.findIndex(([x,z])=>Math.hypot(x-p.x,z-p.z)<.001));
          height.push(p.y);
        }
        if (!expected.delete(key(tri))) {
          keep.push(raw[i],raw[i+1],raw[i+2]);
          continue;
        }
        level??=height[0];
        if (!height.every(y=>Math.abs(level-y)<.001)) throw Error('Non-planar garden water');
        faces.push(tri);
      }
      if (keep.length!==raw.length) parts.push({node,prim,index,keep});
    }
  });
  if (expected.size || faces.length*3!==poolTri.length || !Number.isFinite(level))
    throw Error('Missing garden plane');
  for (const {node,prim,index,keep} of parts) {
    if (!keep.length) node.getMesh().removePrimitive(prim);
    else prim.setIndices(index.clone().setArray(index.getArray().constructor.from(keep)));
  }
  return {level,faces};
}

export function basinGeometry({basin:{level,faces},bowl:{tiers,base}}) {
  const {pool,poolC:[u,v],ry}=palaceGarden,cs=Math.cos(ry),sn=Math.sin(ry);
  const pos=[],indices=[],depth=[],flow=[];
  function vertex(x,y,z,d,speed) {
    const i=pos.length/3;
    pos.push(x,y,z);
    depth.push(d,0);
    // Project the radial drift onto the same east/south axes as the
    // palace streams. The shader keeps motion continuous over a rebase.
    const r=Math.max(.05,Math.hypot(x-u,z-v));
    flow.push(speed*((x-u)*cs+(z-v)*sn)/r,speed*((z-v)*cs-(x-u)*sn)/r);
    return i;
  }
  function face(a,b,c) {
    const x=pos[3*a],z=pos[3*a+2];
    const normal=(pos[3*b+2]-z)*(pos[3*c]-x)-(pos[3*b]-x)*(pos[3*c+2]-z);
    if (Math.abs(normal)<.000001) throw Error('Collapsed fountain pool');
    if (normal>0) indices.push(a,b,c);
    else indices.push(a,c,b);
  }
  // One shared midpoint per edge. On the original perimeter keep a
  // quieter, shallower band next to the stone.
  const mid=new Map();
  for (const [x,z] of pool) vertex(x,level,z,.125,.014);
  function midpoint(i,j) {
    const key=Math.min(i,j)*pool.length+Math.max(i,j);
    if (mid.has(key)) return mid.get(key);
    const x=(pool[i][0]+pool[j][0])*.5,z=(pool[i][1]+pool[j][1])*.5;
    const edge=Math.abs(i-j)===1 || Math.abs(i-j)===pool.length-1;
    const r=Math.hypot(x-u,z-v);
    const id=vertex(x,level,z,edge ? .125 : .24,edge ? .014 : .16*Math.exp(-.07*r*r));
    mid.set(key,id);
    return id;
  }
  for (const [a,b,c] of faces) {
    const x=midpoint(a,b),y=midpoint(b,c),z=midpoint(c,a);
    face(a,x,z);face(x,b,y);face(y,c,z);face(x,y,z);
  }
  // Stop just inside each rolled lip. The shaft and vertical nozzles
  // pass through the water, so there are no competing horizontal caps.
  for (const [,dy,,r,h] of [tiers[1],tiers[3]]) {
    const y=base+dy+h-.026,R=r-.053,n=160;
    const centre=vertex(u,y,v,.046,0);
    for (let i=0;i<n;++i) {
      const a=2*Math.PI*i/n;
      vertex(u+Math.sin(a)*R,y,v+Math.cos(a)*R,.017,.21);
    }
    for (let i=0;i<n;++i) face(centre,centre+i+1,centre+(i+1)%n+1);
  }
  const g=new T.BufferGeometry();
  for (const [name,values,size] of [['position',pos,3],['uv',depth,2],['uv1',flow,2]])
    g.setAttribute(name,new T.Float32BufferAttribute(values,size));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
