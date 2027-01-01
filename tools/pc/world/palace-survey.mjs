// Reproduce the browser's completed transition in the same palace frame.
// The uncut model stays in base. A partial survey must never remove a roof.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { heritageSites,placeHeritage,finish } from '../../../src/landmarks/palace-detail.js';
import { swap } from '../../../public/palaces/delivery.js';
import { bind,installHall,releaseHall } from '../../../public/palaces/hall.js';
import { readModel } from '../gltf.mjs';

const host='palace-gyeongbokgung';
const id='models/heroes/'+host;
const survey='gyeonghoeru';
const upstream=new URL('../../../public/models/khs/gyeonghoeru.glb',import.meta.url);
const source='https://digital.khs.go.kr/heritage/catalogDetail.do?id=13984207324387057553&order=1&type=1';
const digest=b=>createHash('sha256').update(b).digest('hex');

function staticScene(doc) {
  const root=doc.getRoot(),scenes=root.listScenes();
  if (scenes.length!==1 || root.listAnimations().length || root.listSkins().length)
    throw Error('Expected a single static palace');
  return scenes[0];
}

// Feed the same quantized coordinates, transforms and indices to the
// original cut. No clipping boxes or per-building dimensions live here.
export function cutPalace(doc,slots) {
  const nearGroup=new T.Group(),work=[];
  staticScene(doc).traverse(node=>{
    for (const prim of node.getMesh()?.listPrimitives()??[]) {
      const p=prim.getAttribute('POSITION'),indices=prim.getIndices();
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
  if (!removed || !kept) throw Error('Unmatched palace footprint');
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
function dress(mat) {
  if (!mat?.getBaseColorTexture() || mat.getAlphaMode()!=='OPAQUE' ||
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

export function placeSurvey(doc,spec) {
  if (spec[0]!==survey) throw Error('Unknown palace survey');
  const model=new T.Group(),materials=new Map(),order=[];
  const obj=placeHeritage(T,model,spec);
  obj.updateMatrixWorld(true);
  frame(doc,model.matrixWorld);
  // The browser hall attaches light maps to the original paint and
  // treats door paper as translucent. No new door, trigger or ground.
  try {
    staticScene(doc).traverse(node=>{
      for (const prim of node.getMesh()?.listPrimitives()??[]) {
        const mat=prim.getMaterial();
        if (!materials.has(mat)) materials.set(mat,dress(mat));
        const mesh=new T.Mesh(undefined,materials.get(mat));
        model.add(mesh);
        order.push(mat);
      }
    });
    if (!order.length) throw Error('Empty survey');
    bind(T,null,null);
    installHall(survey,model);
    const finishes=new Map();
    for (const [mat,m] of materials) finishes.set(mat,apply(mat,m));
    return {obj,spec,finishes:order.map(mat=>finishes.get(mat))};
  } finally {
    releaseHall(obj);
    for (const mesh of model.children) if (mesh.isMesh) mesh.geometry.dispose();
    for (const m of materials.values()) m.dispose();
  }
}

function revision(ground,bytes,spec) {
  const key=createHash('sha256');
  key.update(JSON.stringify([ground.sourceHash,ground.images,spec]));
  key.update(bytes);
  for (const path of ['./palace-survey.mjs','../../../public/palaces/delivery.js',
      '../../../public/palaces/hall.js','../../../src/landmarks/palace-detail.js'])
    key.update(digest(readFileSync(new URL(path,import.meta.url))));
  return key.digest('hex');
}

export async function addSurvey(variants,readBase,parts,cache,readSurvey=()=>readFileSync(upstream)) {
  const base=variants.find(v=>v.tier==='base' && !v.package);
  if (!base || variants.some(v=>v.tier==='detail')) return;
  const spec=heritageSites[host]?.find(([name])=>name===survey);
  if (!spec) throw Error('No original survey slot');
  const bytes=readSurvey();
  const entry={
    sha256:revision(base,bytes,spec),
    credit:base.credit+'. Korea Heritage Service, Digital Heritage Service, Gyeonghoeru. Adapted for play. '+source,
    license:base.license+' and KOGL Type 1 https://www.kogl.or.kr/info/licenseType1.do'
  };
  let detail=cache.get(id,'detail',entry);
  if (!detail?.palaceSurvey) {
    const doc=await readModel(bytes);
    const slot=placeSurvey(doc,spec);
    const raw=readBase();
    if (digest(raw)!==base.sourceHash) throw Error('Stale palace host');
    const shell=await readModel(raw,id);
    const removed=cutPalace(shell,[slot]);
    const court=await parts(id,'detail',entry,'prop',null,shell);
    const hall=await parts(id,'detail',entry,'prop',null,doc);
    if (hall.parts.length!==slot.finishes.length) throw Error('Incomplete survey');
    hall.parts.forEach((p,i)=>{p.surveyPaint=slot.finishes[i];});
    detail={...court,parts:[...court.parts,...hall.parts],palaceSurvey:{
      name:survey,base:base.sourceHash,model:digest(bytes),removed,count:hall.parts.length
    }};
  }
  variants.splice(variants.indexOf(base),0,detail);
  return detail;
}
