// The same on-approach builders, materials and glass panels as the game.
// Convert in memory. No second catalogue of structures or published GLBs.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Document,NodeIO } from '@gltf-transform/core';
import { WORLD_STATIC } from '../../../scripts/lib/world-static.mjs';
import { localAsset } from './terrain.mjs';
import { paintDocument,canPaint } from './transport-paint.mjs';
import { yards } from './yard-sites.mjs';

async function framework() {
  const previous=globalThis.fetch;
  globalThis.fetch=localAsset;
  try { return await import('../../../src/landmarks/index.js'); }
  finally { globalThis.fetch=previous; }
}

async function glassPanels() {
  const png=await paintDocument(add=>{
    // The shared painter also creates browser textures through this namespace.
    add('src/three-ns.js',readFileSync(new URL('../../../src/three-ns.js',import.meta.url),'utf8')
      .replaceAll("from 'three'","from '/three.module.js'"));
    add('src/landmarks/glass-paint.js',readFileSync(new URL('../../../src/landmarks/glass-paint.js',import.meta.url)));
  },page=>page.evaluate(async()=>{
    const {paintGlass}=await import('../../../src/landmarks/glass-paint.js');
    return paintGlass().map(canvas=>canvas.toDataURL('image/png').split(',')[1]);
  }));
  return png.map(b64=>Buffer.from(b64,'base64'));
}

// Share one set of painted windows for the entire bake. Without Chromium
// keep the geometry and vertex tint and leave the glass unlit.
export async function proceduralModels({paint=canPaint()}={}) {
  const {LandmarkAssembler,heroRegionFor,createSharedMaterials,landmarkFinishes}=await framework();
  const mats=createSharedMaterials([null,null]);
  const [heritageFor,lightFinishes,bellPaint]=landmarkFinishes(mats,()=>mats.heritage.clone());
  const panes=paint ? await glassPanels() : [];
  const phases=['noon','sunset','night'].map(name=>WORLD_STATIC.todPresets.find(p=>p.id===name));
  const io=new NodeIO();
  return async id=>{
    if (yards.some(s=>s.id===id)) return (await import('./landmark-yards.mjs')).yardModel(id,paint);
    const load=heroRegionFor(id);
    if (typeof load!=='function' || !/^[\w-]+$/.test(id)) throw Error('Missing landmark builder '+id);
    const assembler=new LandmarkAssembler();
    (await load())[id](assembler);
    const palette={...mats,heritage:heritageFor(id)};
    const group=assembler.buildGroup(palette,id);
    if (!group.children.length) throw Error('Empty landmark '+id);
    const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene(id);
    const channel=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    const image=png=>doc.createTexture().setMimeType('image/png').setImage(png);
    for (const {geometry:g,material:m} of group.children) {
      const [key]=Object.entries(palette).find(([,value])=>value===m);
      const mat=doc.createMaterial(key).setMetallicFactor(m.metalness).setRoughnessFactor(m.roughness);
      if (m===mats.glass && panes.length)
        mat.setBaseColorTexture(image(panes[0])).setEmissiveTexture(image(panes[1]));
      const tint=m.emissive.toArray();
      if (tint.some(Boolean) && (m!==mats.glass || panes.length)) {
        // Material buckets have individual light levels, whereas each
        // authored GLB uses one schedule for the whole placement.
        const lampRamp=phases.map((preset,i)=>{
          lightFinishes(preset,(night,sunset,day=0)=>[day,sunset,night][i]);
          return m.emissiveIntensity;
        });
        const vertexLight=m===bellPaint ? 'always' : m===mats.glow ? 'night' : undefined;
        mat.setEmissiveFactor(tint).setExtras({lampRamp,vertexLight});
      }
      const {position,normal,uv,color}=g.attributes;
      if (g.index || position.count%3 || ![position,normal,uv,color].every(a=>a.count===position.count &&
          a.array.every(Number.isFinite))) throw Error('Invalid builder mesh '+id);
      const part=doc.createPrimitive().setMaterial(mat)
        .setAttribute('POSITION',channel('VEC3',position.array))
        .setAttribute('NORMAL',channel('VEC3',normal.array))
        .setAttribute('COLOR_0',channel('VEC3',color.array))
        .setAttribute('TEXCOORD_0',channel('VEC2',uv.array.map((x,i)=>i%2?1-x:x)));
      scene.addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(part)));
      g.dispose();
    }
    const glb=await io.writeBinary(doc);
    return {glb,entry:{sha256:createHash('sha256').update(glb).digest('hex'),license:'CC-BY-SA-4.0',
      credit:'KO-OP (yj-yu/koreaworld-rpg), public/landmarks/'+id+'.js'}};
  };
}
