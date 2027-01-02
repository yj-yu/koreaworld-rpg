// Reproduce the browser's completed transition in the same palace frame.
// The uncut model stays in base. A partial survey must never remove a roof.
import { createHash } from 'node:crypto';
import { readFileSync } from './build-inputs.mjs';
import * as T from 'three';
import { heritageSites,placeHeritage,finish } from '../../../src/landmarks/palace-detail.js';
import { swap } from '../../../public/palaces/delivery.js';
import { bind,installHall,releaseHall } from '../../../public/palaces/hall.js';
import { mountEntrance,cutEntrance,entranceText } from './palace-entry.mjs';
import { bindImages,readModel } from '../gltf.mjs';

// One source slot per host. The web plan supplies the actual placement
// and cut. The catalogue keys below are the credits in SEOUL-PALACE-WALKS.
const sources=new Map([
  ['seokjojeon',['seokjojeon','Seokjojeon, Deoksugung','13999891579367004088']],
  ['palace-gate-daehanmun',['daehanmun','Daehanmun, Deoksugung','13999891580557004973','daehanmun']],
  ['palace-gate-donhwamun',['donhwamun','Donhwamun, Changdeokgung','13999891678090078436','changdeokgung-donhwamun']],
  ['palace-gyeongbokgung',['gyeonghoeru','Gyeonghoeru','13984207324387057553']],
  ['palace-changdeokgung',['changdeok-bridge','Geumcheongyo, Changdeokgung','13999891666075069077']],
  ['changgyeonggung',['okcheongyo','Okcheongyo, Changgyeonggung','13999891610969029048']],
  ['palace-deoksugung',['deoksu-bridge','Geumcheongyo, Deoksugung','13999891581027005252']]
]);
const digest=b=>createHash('sha256').update(b).digest('hex');

// Only the existing KHS material pages may leave their GLB. The image
// digest belongs to this tier, independently of the lighter gate atlas.
const pages=new Map([
  ['donhwamun',[7,[12,13,14,15,19,20,21,22,23,24,25,26,27,28,30,31,32,33,34,35,
    37,38,39,40,41,42,43,44,45,46,47,48,49]]]
]);
function sourceImages(bytes,survey,read) {
  const registry=pages.get(survey);
  const images=new Set(registry?registry[1].map(n=>'pbr-'+registry[0]+'-'+n+'.webp'):[]);
  const hashes=[];
  const decode=bindImages(bytes,survey,uri=>{
    if (!images.has(uri)) throw Error('Unregistered KHS texture on '+survey);
    const data=read(new URL('../../../public/models/khs/'+uri,import.meta.url));
    hashes.push([uri,digest(data)]);
    return data;
  });
  return {decode,hashes};
}

function staticScene(doc) {
  const root=doc.getRoot(),scenes=root.listScenes();
  if (scenes.length!==1 || root.listAnimations().length || root.listSkins().length)
    throw Error('Expected a single static palace');
  return scenes[0];
}

// Feed the same quantized coordinates, transforms and indices to the
// original cut. No clipping boxes or per-building dimensions live here.
export function cutPalace(doc,slots,host,whole=false) {
  const nearGroup=new T.Group(),work=[];
  staticScene(doc).traverse(node=>{
    for (const prim of node.getMesh()?.listPrimitives()??[]) {
      const p=prim.getAttribute('POSITION');
      let indices=prim.getIndices();
      // The web assembler emits unindexed triangles for Seokjojeon.
      // Only its disposable copy needs indices for the common cut.
      if (!indices && p && host==='seokjojeon' && p.getCount()<=4000000) {
        const order=new Uint32Array(p.getCount());
        for (let i=0;i<order.length;++i) order[i]=i;
        indices=doc.createAccessor().setType('SCALAR').setArray(order);
        prim.setIndices(indices);
      }
      if (!p || prim.getMode()!==4 || !indices || indices.getCount()%3) throw Error('Unexpected palace topology');
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(p.getArray(),3,p.getNormalized()));
      geometry.setIndex(new T.BufferAttribute(indices.getArray(),1));
      const mesh=new T.Mesh(geometry,null);
      mesh.applyMatrix4(new T.Matrix4().fromArray(node.getWorldMatrix()));
      nearGroup.add(mesh);
      work.push({node,prim,geometry,indices});
    }
  });
  swap(T,{id:host,nearGroup,khs:slots});
  let removed=0,kept=0;
  for (const {node,prim,geometry,indices} of work) {
    const {start,count}=geometry.drawRange;
    if (start || !Number.isInteger(count) || count<0 || count%3 || count>indices.getCount())
      throw Error('Unexpected palace cut');
    kept+=count;
    removed+=indices.getCount()-count;
    if (!count) node.getMesh().removePrimitive(prim);
    else if (count!==indices.getCount())
      prim.setIndices(indices.clone().setArray(geometry.index.array.slice(0,count)));
    geometry.dispose();
  }
  // The Deoksugung bridge is an insertion. The original swap keeps
  // the court beneath it. Other replacements need a real opening.
  const insert=slots.length===1 && slots[0].spec[0]==='deoksu-bridge';
  if ((whole ? kept!==0 : !kept) || (insert ? removed!==0 : !removed)) throw Error('Unmatched palace footprint');
  return removed/3;
}

function frame(doc,pose) {
  const scene=staticScene(doc);
  const pivot=doc.createNode().setMatrix(pose.elements);
  for (const n of scene.listChildren()) {
    scene.removeChild(n);
    pivot.addChild(n);
  }
  scene.addChild(pivot);
}

// Preserve the original vertex contact shading. Several daylight tints
// exceed one in linear light and would clip in an 8-bit vertex colour.
function dress(mat,survey) {
  const lamp=survey==='seokjojeon' && mat?.getName()==='MI_SJJ_Lamp01a';
  if (!mat?.getBaseColorTexture() || (lamp ? mat.getAlphaMode()!=='MASK' || Math.abs(mat.getAlphaCutoff()-.46)>1e-6 :
      mat.getAlphaMode()!=='OPAQUE') ||
      mat.getExtension('KHR_materials_unlit')) throw Error('Missing survey paint');
  const m=new T.MeshStandardMaterial();
  m.name=mat.getName();
  m.color.fromArray(mat.getBaseColorFactor());
  m.emissive.fromArray(mat.getEmissiveFactor());
  m.map=mat.getBaseColorTexture();
  m.normalMap=mat.getNormalTexture();
  m.normalScale.setScalar(mat.getNormalScale());
  m.aoMap=mat.getOcclusionTexture();
  m.aoMapIntensity=mat.getOcclusionStrength();
  m.roughness=mat.getRoughnessFactor();
  m.metalness=mat.getMetallicFactor();
  finish(survey,m);
  return m;
}

function apply(mat,m) {
  const tint=m.color.toArray();
  if (!tint.every(v=>Number.isFinite(v) && v>=0 && v<=4) || m.normalScale.x!==m.normalScale.y)
    throw Error('Unsupported survey correction');
  if (m.normalMap) mat.setNormalScale(m.normalScale.x);
  if (m.aoMap) mat.setOcclusionStrength(m.aoMapIntensity);
  mat.setBaseColorFactor([1,1,1,m.opacity]);
  if (m.transparent) mat.setAlphaMode('BLEND').setDoubleSided(true);
  if (m.emissiveMap) {
    if (m.emissiveMap!==m.map) throw Error('Unexpected palace emission');
    mat.setEmissiveFactor(m.emissive.toArray()).setEmissiveTexture(mat.getBaseColorTexture());
    mat.getEmissiveTextureInfo().copy(mat.getBaseColorTextureInfo());
  }
  return {name:m.name,tint};
}

function placeSurvey(doc,{spec,model,obj,gate}) {
  const survey=spec[0],materials=new Map(),order=[];
  const mounted=survey==='seokjojeon'?new Map():null;
  // Keep the survey in model space until the original door cut finishes.
  try {
    staticScene(doc).traverse(node=>{
      for (const prim of node.getMesh()?.listPrimitives()??[]) {
        const mat=prim.getMaterial();
        if (!materials.has(mat)) materials.set(mat,dress(mat,survey));
        const mesh=mounted ? mountEntrance(node,prim,materials.get(mat)) : new T.Mesh(undefined,materials.get(mat));
        if (mounted) mounted.set(mesh,{prim,index:mesh.geometry.index});
        model.add(mesh);
        order.push(mat);
      }
    });
    if (!order.length) throw Error('Empty survey');
    if (mounted || survey==='gyeonghoeru') bind(T,null,null);
    if (survey==='gyeonghoeru') installHall(survey,model);
    const entry=mounted ? cutEntrance(doc,model,mounted,order) : null;
    frame(doc,model.matrixWorld);
    const finishes=new Map();
    for (const [mat,m] of materials) {
      const paint=apply(mat,m);
      if (survey==='seokjojeon') paint.hall=survey;
      else if (gate) paint.gate=survey;
      else if (survey!=='gyeonghoeru') paint.bridge=survey;
      finishes.set(mat,paint);
    }
    return {obj,spec,entry,finishes:order.map(mat=>finishes.get(mat))};
  } finally {
    if (mounted || survey==='gyeonghoeru') releaseHall(obj);
    model.traverse(mesh=>{if(mesh.isMesh)mesh.geometry.dispose();});
    for (const m of materials.values()) m.dispose();
  }
}

function revision(ground,bytes,spec,approach,hashes) {
  const key=createHash('sha256');
  key.update(JSON.stringify([ground.sourceHash,ground.images,spec,hashes]));
  key.update(bytes);
  if (approach) key.update(approach.key);
  if (spec[0]==='seokjojeon') key.update(readFileSync(new URL('./palace-entry.mjs',import.meta.url)));
  for (const path of ['./palace-survey.mjs','../../../public/palaces/delivery.js',
      '../../../public/palaces/hall.js','../../../src/landmarks/palace-detail.js'])
    key.update(digest(readFileSync(new URL(path,import.meta.url))));
  return key.digest('hex');
}

export async function addSurvey(id,variants,readBase,parts,cache,readSurvey=readFileSync) {
  const procedural=id==='models/procedural/seokjojeon';
  const host=procedural?'seokjojeon':id.slice('models/heroes/'.length),source=sources.get(host);
  if (!source || (!procedural && (id!=='models/heroes/'+host || host==='seokjojeon'))) return;
  const base=variants.find(v=>v.tier==='base' && !v.package);
  if (!base || variants.some(v=>v.tier==='detail')) return;
  // The browser addresses stand-alone gates by the visit ID. Their
  // light copies have different filenames and the same placement.
  const [survey,title,record,gate]=source;
  const spec=heritageSites[gate??host]?.find(([name])=>name===survey);
  if (!spec) throw Error('No original survey slot');
  const bytes=readSurvey(new URL('../../../public/models/khs/'+survey+'.glb',import.meta.url));
  const {decode,hashes}=sourceImages(bytes,survey,readSurvey);
  const captions=procedural ? entranceText(survey) : null;
  const model=new T.Group(),obj=placeHeritage(T,model,spec);
  let approach;
  if (survey!=='gyeonghoeru') {
    const {fitApproach}=await import('./palace-approach.mjs');
    approach=await fitApproach(id,obj,survey);
  }
  obj.updateMatrixWorld(true);
  const entry={
    sha256:revision(base,bytes,spec,approach,captions ? {hashes,captions} : hashes),
    credit:base.credit+'. Korea Heritage Service, Digital Heritage Service, '+title+'. Adapted for play. '+
      'https://digital.khs.go.kr/heritage/catalogDetail.do?id='+record+'&order=1&type=1',
    license:base.license+' and KOGL Type 1 https://www.kogl.or.kr/info/licenseType1.do'
  };
  let detail=cache.get(id,'detail',entry);
  if (detail?.palaceSurvey?.name!==survey || detail.palaceSurvey.base!==base.sourceHash) {
    const doc=await (decode?decode():readModel(bytes));
    const slot=placeSurvey(doc,{spec,model,obj,gate});
    const raw=readBase();
    if (digest(raw)!==base.sourceHash) throw Error('Stale palace host');
    const shell=await readModel(raw,id);
    const removed=cutPalace(shell,[slot],gate??host,!!gate)+(await approach?.refine(shell,doc)??0);
    if (procedural) {
      // The web assembler supplied one vertex per index. Retire the
      // unreferenced attributes left by the original draw-range cut.
      // Never weld across normal, colour or atlas seams.
      const {compactPrimitive}=await import('@gltf-transform/functions');
      staticScene(shell).traverse(n=>{
        for (const p of n.getMesh()?.listPrimitives()??[])
          if (p.getIndices().getCount()<p.getAttribute('POSITION').getCount()) compactPrimitive(p);
      });
    }
    const grounds=await approach?.appendTo(shell,doc);
    const entrance=await slot.entry?.(shell);
    if (entrance && captions) entrance.captions=captions;
    const court=await parts(id,'detail',entry,'prop',null,shell);
    if (grounds?.cut) {
      for (const field of ['stream','lining']) {
        const part=court.parts.find(p=>p.sourceNode==='palace-'+field+'-'+survey);
        if (!part) throw Error('Missing channel '+field);
        part.bridgeSurface=field;
      }
    }
    const art=await parts(id,'detail',entry,'prop',null,doc);
    if (art.parts.length!==slot.finishes.length) throw Error('Incomplete survey');
    art.parts.forEach((p,i)=>{
      p.surveyPaint=slot.finishes[i];
      // Leave the cut edge and two small moving leaves at full precision.
      // Even a 1/64 cm grid collapses slivers along the original reveal.
      if (entrance && p.sourceNode.startsWith('palace-door-')) p.nanite=false;
    });
    // A stand-alone survey is a complete replacement. Never publish a
    // blank shell or keep both copies when part conversion fails.
    detail={...court,parts:[...court.parts,...art.parts],palaceSurvey:{
      name:survey,base:base.sourceHash,model:digest(bytes),removed,count:art.parts.length,
      ...(grounds?{grounds}:{}),...(entrance?{entrance}:{})
    }};
  }
  variants.splice(variants.indexOf(base),0,detail);
  return detail;
}
