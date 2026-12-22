import * as THREE from 'three';
import { setSeoulHeroLandmarks, setSeoulDistricts, setLandmarkDemY } from '/src/districts.js';
const world=await fetch('/data/world-static.json').then(r=>r.json());
setSeoulDistricts(world.districts);
setLandmarkDemY(world.landmarkDemY);
setSeoulHeroLandmarks(world.heroLandmarks);
const {LandmarkAssembler,SEOUL_TOP15_META,heroRegionFor}=await import('/src/landmarks/index.js');
export const meta=SEOUL_TOP15_META;
export async function make(id) {
  const load=heroRegionFor(id);
  const build=load&&(await load())[id];
  if(!build)throw Error('No procedural builder: '+id);
  const asm = new LandmarkAssembler();
  build(asm);
  const mats=Object.fromEntries(Object.keys(asm.b).map(key=>[key,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.76,metalness:.02})]));
  return asm.buildGroup(mats,id,false);
}
