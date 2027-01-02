// One complete source object per major league park. KST2 adds only the
// numbered, instanced chair. The field, stairs and signs belong to base.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Document } from '@gltf-transform/core';
import { Group,Mesh,MeshStandardMaterial,DoubleSide,RepeatWrapping,ClampToEdgeWrapping,
  Vector3,Matrix4 } from 'three';
import { parkFiles } from './park-sites.mjs';
import { assemblePark,fitStairs } from './park-ground.mjs';
import { paintParks } from './park-paint.mjs';
import { canPaint } from './transport-paint.mjs';
import { scanSeats } from './landmark-sangam.mjs';
import { append,plan } from './landmark-stands.mjs';
import { pitchLights } from './pitch-lights.mjs';

const root=new URL('../../../',import.meta.url);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const inputs=['ballpark','ballpark-entry','ballpark-paint','ballpark-plan','grandstand']
  .map(name=>'src/landmarks/'+name+'.js');
const rules=['park-sites','park-ground','park-paint','landmark-parks','landmark-sangam',
  'landmark-stands','transport-paint','pitch-lights'].map(name=>'tools/pc/world/'+name+'.mjs');

// Measure the same ground the live tile will read. Moving an approach
// over a seam must recook that flight, not the other seven parks.
export async function parkEntries(locations,paint=canPaint()) {
  const entries=new Map(),list=locations.filter(p=>p.site.park);
  if (!list.length) return entries;
  const hash=path=>sha(readFileSync(new URL(path,root)));
  const common=[...inputs,...rules].map(hash);
  const {openMap}=await import('./terrain.mjs');
  const map=await openMap();
  try {
    for (const {row,site} of list) {
      const bed=(await map.mesh(...row.tile)).parkBeds?.get(row.id);
      if (!bed) throw Error('Unresolved field '+row.id);
      const parkCook=sha(JSON.stringify([common,hash(parkFiles.get(row.id)),paint,row,bed]));
      // Authored packs for an existing shell retain their original contract.
      // Also check the active visitor on every incremental build.
      const sha256=site.previousGlb ? hash('public/'+site.previousGlb) : parkCook;
      const entry={sha256,parkCook,license:'CC-BY-SA-4.0',
        credit:'KO-OP (yj-yu/koreaworld-rpg), '+site.name+', estimated stand layout'};
      entries.set(row.asset,{entry,row,park:site.park,bed});
    }
  } finally { map.restore(); }
  return entries;
}

const prints=new Map([['Stadium shell','concrete'],['Approach','concrete'],['Terraces','concrete'],
  ['Grass and infield','grass'],['Signs','signs'],['Backstop','net']]);

function fixed(doc,scene,mesh,paint,ramp) {
  const m=mesh.material;
  const proxy=new Mesh(mesh.geometry,new MeshStandardMaterial());
  proxy.name=mesh.name;
  proxy.applyMatrix4(mesh.matrixWorld);
  const node=append(doc,scene,proxy);
  const prim=node.getMesh().listPrimitives()[0],mat=prim.getMaterial();
  const sign=mesh.name==='Signs',lamp=mesh.name==='Floodlights';
  mat.setDoubleSided(m.side===DoubleSide).setRoughnessFactor(m.roughness??.54).setMetallicFactor(m.metalness??0);
  if (m.transparent) mat.setAlphaMode('BLEND').setBaseColorFactor([...m.color.toArray(),m.opacity]);
  if (sign || lamp || m.emissive) {
    mat.setEmissiveFactor(m.emissive?.toArray()??[1,1,1]);
    mat.setExtras({lampRamp:ramp,...(lamp?{vertexLight:'always'}:{})});
  }
  if (!m.map) return;
  const key=prints.get(mesh.name);
  if (!key) throw Error('Unregistered ballpark painting '+mesh.name);
  if (!paint) {
    // No canvas available for this local bake. Keep the source diagram
    // and geometry without hanging a solid panel in place of the net.
    if (key==='net') mat.setBaseColorFactor([0,0,0,0]);
    if (key==='grass') mat.setBaseColorFactor([.035,.16,.047,1]).setEmissiveFactor([.035,.16,.047]);
    return;
  }
  const {bytes,wrapS,wrapT}=paint[key];
  const wrap=value=>{
    if (value===RepeatWrapping) return 10497;
    if (value===ClampToEdgeWrapping) return 33071;
    throw Error('Unknown park wrapping');
  };
  const map=doc.createTexture().setMimeType('image/png').setImage(bytes);
  const apply=info=>info.setWrapS(wrap(wrapS)).setWrapT(wrap(wrapT));
  const uv=prim.getAttribute('TEXCOORD_0');
  if (!uv) throw Error('Missing painted UVs '+mesh.name);
  const coords=uv.getArray();
  for (let i=1;i<coords.length;i+=2) coords[i]=1-coords[i];
  mat.setBaseColorTexture(map);
  apply(mat.getBaseColorTextureInfo());
  if (key==='grass' || sign) {
    mat.setEmissiveTexture(map);
    apply(mat.getEmissiveTextureInfo());
  }
}

export function parkModel({park,row,bed},paint) {
  const visitor=assemblePark(park),{group}=visitor,parent=new Group();
  try {
    fitStairs(visitor,row,bed);
    parent.add(group);
    parent.updateMatrixWorld(true);
    const surfaces=group.children.slice(),powers=surfaces.map(()=>[]),eye=new Vector3(0,200,0);
    const chairs=[];
    for (const light of row.light.ramp) {
      visitor.update(parent,eye,light,true);
      surfaces.forEach((m,i)=>powers[i].push(m.material.emissiveIntensity??m.material.color.r));
      chairs.push(group.children.find(m=>m.isInstancedMesh).material.emissiveIntensity);
    }
    const doc=new Document(),scene=doc.createScene(park.id);
    surfaces.forEach((mesh,i)=>fixed(doc,scene,mesh,paint,powers[i]));
    const visit=(p,light=0)=>visitor.update(parent,p.clone().applyMatrix4(group.matrixWorld),light,true);
    const detail=scanSeats(visit,()=>group,()=>{});
    // The source visitor rotates the whole stand at once. KST2 stores
    // transforms relative to the placement, with just one unrotated mould.
    const pose=new Matrix4();
    for (let i=0;i<detail.poses.length;i+=16)
      pose.fromArray(detail.poses,i).premultiply(group.matrixWorld).toArray(detail.poses,i);
    const bytes=plan(detail);
    detail.seats.name='park-chair';
    const chair=append(doc,scene,detail.seats);
    const material=chair.getMesh().listPrimitives()[0].getMaterial();
    material.setEmissiveFactor(detail.seats.material.emissive.toArray());
    material.setExtras({lampRamp:chairs});
    return {doc,bytes,count:detail.count,banks:pitchLights(group)};
  } finally { visitor.dispose(); }
}

// One paint page for all misses. A warm bake needs neither canvas nor
// plate lookup, even when an unrelated park has just been added.
export async function cookParks(sites,parts,cache,writePlan) {
  const paint=canPaint(),entries=await parkEntries(sites,paint);
  const groups=new Map(),missing=[];
  for (const [id,record] of entries) {
    const base=cache.get(id,'base',record.entry),detail=base && cache.frames(id,base);
    if (detail) groups.set(id,{base,detail,reused:detail.parts});
    else missing.push(record);
  }
  const sheets=paint ? await paintParks(missing.map(r=>r.park)) : new Map();
  for (const record of missing) {
    const {row,entry}=record,id=row.asset;
    const {doc,bytes,count,banks}=parkModel(record,sheets.get(row.id));
    const base=await parts(id,'base',entry,'prop',null,doc);
    const chair=base.parts.pop();
    if (chair.sourceNode!=='park-chair' || count!==bytes.readUInt32LE(4))
      throw Error('Missing park seating '+row.id);
    base.parkSeats=count;
    chair.nanite=false;
    chair.seatPlan=sha(bytes);
    writePlan(chair.seatPlan,bytes);
    const sourceHash=sha([base.sourceHash,base.parkCook,chair.hash,chair.seatPlan].join('/'));
    const detail={...base,tier:'detail',sourceHash,baseHash:base.sourceHash,parts:[...base.parts,chair]};
    if (banks.length) detail.pitchLights=banks;
    groups.set(id,{base,detail,reused:[]});
  }
  return groups;
}
