// The same shop kit and pivots as the original street scene. Slot 3
// below is the reflected door in batch zero. Never read the motorbike
// batch as a door. Its dressing and gameplay have a different owner.
import { Document,NodeIO } from '@gltf-transform/core';
import * as THREE from 'three';
import { lin } from '../../../src/rooftop-props.js';
import { GOODS,make } from '../../../public/props/shop-fronts.js';
import { toGeometry } from '../../../public/props/shop-alley-kit.js';
import * as Shapes from '../../../public/props/shop-alley-shapes.js';

const labels=['box','shutter','table','door','produce','flowers','rail-a','rail-b','sale-a','sale-b',
  'snack','glass','salon','surround'];
export const shopIds=Object.freeze(labels.map(s=>'fixtures/shop-'+s));
const fronts=make({THREE,lin});

// The browser packs the shutter housing and the door together. A
// negative Z scale reveals the second half. Unfold exactly that range
// here so one positive transform can be used in an Unreal instance.
function section(g,door) {
  const cut=g.userData.pair;
  const rows=g.index.array;
  if (!cut || cut>=rows.length || cut%3) throw Error('Unknown paired door layout');
  const faces=door?rows.slice(cut):rows.slice(0,cut);
  let first=Infinity,last=-1;
  for (const i of faces) {first=Math.min(first,i);last=Math.max(last,i);}
  const to=new THREE.BufferGeometry();
  for (const key of ['position','normal','color']) {
    const data=g.attributes[key].array.slice(3*first,3*(last+1));
    if (door && key!=='color') for (let i=2;i<data.length;i+=3) data[i]*=-1;
    to.setAttribute(key,new THREE.BufferAttribute(data,3));
  }
  for (let i=0;i<faces.length;i++) faces[i]-=first;
  return to.setIndex(new THREE.BufferAttribute(faces,1));
}

// Extra petals and hems can change the extrema without moving the
// source pivot. Keep detailed exports inside the fixture kit's 2 mm
// replacement tolerance. Leave doors, hinges and matching axes intact.
function fit(g,reference) {
  g.computeBoundingBox();
  reference.computeBoundingBox();
  const a=g.boundingBox,b=reference.boundingBox;
  const ratio=new THREE.Vector3(1,1,1),shift=new THREE.Vector3();
  for (const d of ['x','y','z']) {
    const error=Math.max(Math.abs(a.min[d]-b.min[d]),Math.abs(a.max[d]-b.max[d]));
    if (error<=.00199) continue;
    const size=a.max[d]-a.min[d],target=b.max[d]-b.min[d];
    if (!(Math.min(size,target)>.01 && error<.025 && Math.abs(target/size-1)<.04))
      throw Error('Shop detail no longer fits the reference. Check its source dimensions');
    ratio[d]=target/size;
    shift[d]=b.min[d]-ratio[d]*a.min[d];
  }
  if (!ratio.equals(new THREE.Vector3(1,1,1)) || shift.lengthSq())
    g.scale(...ratio).translate(...shift);
  reference.dispose();
}

function source(k,level) {
  const names=['displayStand','flowerBuckets','clothesRail','clothesRail','bargainTable',
    'bargainTable','snackCounter','patchDoor','salonPole','shopSurround'];
  if (k<0 || GOODS.length!==names.length || GOODS.some(([f],i)=>Shapes[names[i]]!==f))
    throw Error('Review the shop fixture order against the original game');
  let g;
  if (k<4) {
    const pool=fronts.buildGeometries(level);
    g=k===0 || k===3 ? section(pool[0],k===3) : pool[k];
    for (const item of pool) if (item!==g) item.dispose();
  } else {
    const [build,options]=GOODS[k-4];
    g=toGeometry(THREE,Shapes.shape(build,level,options));
  }
  return g;
}

export async function shopModel(detail,id) {
  const k=shopIds.indexOf(id),g=source(k,detail?2:1);
  if (detail) fit(g,source(k,1));
  const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene();
  doc.getRoot().setDefaultScene(scene);
  const name='shop-'+labels[k],steel=k<2 || k===3 || k===11 || k===12;
  const mat=doc.createMaterial(name).setRoughnessFactor(steel ? .382 : .62).setMetallicFactor(steel ? .36 : 0);
  const use=(type,data)=>doc.createAccessor().setType(type).setArray(data).setBuffer(buffer);
  const p=doc.createPrimitive().setMaterial(mat).setIndices(use('SCALAR',g.index.array));
  for (const [attr,key] of [['POSITION','position'],['NORMAL','normal'],['COLOR_0','color']])
    p.setAttribute(attr,use('VEC3',g.attributes[key].array));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
  g.dispose();
  return Buffer.from(await new NodeIO().writeBinary(doc));
}
