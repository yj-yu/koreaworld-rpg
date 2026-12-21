// Apply after the Hwaseong wall pack, before bake-wall-walks. The
// original six short wall runs followed the perimeter of the tower.
// Replace only those runs with the authored bastion and landing.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
import {Vector3,Matrix4} from 'three';
import {markHeritageGlb} from '../lib/heritage-watermark.mjs';

export async function fitBastion(world,catalog,o){
  return fitWall(world,catalog,o,'kr-hwaseong-wall-1','suwon-seobuk-gongsimdon',6,
    ({x,z})=>x>=-5&&x<=7.9&&z>=-5&&z<=7.38);
}

export async function fitWall(world,catalog,o,id,anchor,count,inside){
  const meta=catalog.meta.find(m=>m.id===id);
  const wall=world.heroLandmarks.find(m=>m.id===id);
  const tower=world.heroLandmarks.find(m=>m.id===anchor);
  const dx=(wall.lon-tower.lon)*o.kx,dz=(tower.lat-wall.lat)*o.kz;
  const local=(x,z)=>new Vector3(x+dx,0,z+dz).applyAxisAngle(new Vector3(0,1,0),-catalog.meta.find(m=>m.id===anchor).ry);
  const keep=meta.coll.filter(q=>!q.pts.every(([x,z])=>inside(local(x,z))));
  const alreadyCut=keep.length===meta.coll.length;
  if(!alreadyCut&&meta.coll.length-keep.length!==count)throw Error('Check wall alignment '+id);
  await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
  const file='public/'+meta.glb,doc=await io.read(file);
  const node=doc.getRoot().listNodes().find(n=>n.getMesh());
  const m=new Matrix4().fromArray(node.getWorldMatrix());
  const p=node.getMesh().listPrimitives()[0],idx=p.getIndices(),pos=p.getAttribute('POSITION');
  const points=Array.from({length:pos.getCount()},(_,i)=>{
    const {x,z}=new Vector3().fromArray(pos.getElement(i,[])).applyMatrix4(m);
    return local(x,z);
  });
  const out=[];
  for(let i=0;i<idx.getCount();i+=3){
    const ids=[i,i+1,i+2].map(j=>idx.getScalar(j));
    if(!ids.every(j=>inside(points[j])))out.push(...ids);
  }
  if(alreadyCut&&out.length===idx.getCount())return;
  if(alreadyCut||out.length<idx.getCount()*.85||out.length===idx.getCount())throw Error('Unexpected wall extent');
  idx.setArray(new Uint16Array(out));
  await io.write(file,doc);
  markHeritageGlb(id,file);
  meta.coll=keep;
}
