// The browser's detailed street trees (public/props-ext/tree-grow.js) as an
// optional tier over the three card trees. Same ids, same unit height, same
// placement. Every tree of a kind is one shape, turned and scaled.
// Leaves follow the date in Seoul on which the pack is made: Unreal has no
// season of its own yet, so `pc:sync` rebuilds them when the season turns.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Document,NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';
import { treeSeason } from '../../../src/season.js';
import { readTrees,growTree,LEVELS,BARE } from '../../../public/props-ext/tree-grow.js';
import { paintLeaves,fillClear } from '../../../public/props-ext/street-tree-work.js';
import { sprayUv,leafColor,woodColor,times,BARE_TWIG,BARE_WOOD } from '../../../public/props-ext/street-trees.js';

export const treeKinds={'models/tree-pine':'pine','models/tree-zelkova':'zelk','models/tree-ginkgo':'gink'};
const CUTOFF=.3; // the thin twigs melt away in small mips above this, by eye
const file=name=>readFileSync(new URL('../../../public/'+name,import.meta.url));

// Autumn deepens over three weeks. Three steps are enough and keep the pack
// from being made again every day.
export function packSeason(now=Date.now()) {
  const {k,a}=treeSeason(now);
  return {k,a:k==='autumn'?Math.max(1,Math.ceil(a*3))/3:0};
}

const flipped=uv=>uv.map((v,i)=>i%2?1-v:v); // glTF counts from the top row
const unit=(normal)=>{
  const out=new Float32Array(normal.length/4*3);
  for (let i=0,j=0;i<normal.length;i+=4,j+=3) {
    const l=Math.hypot(normal[i],normal[i+1],normal[i+2])||1;
    for (let k=0;k<3;k++) out[j+k]=normal[i+k]/l;
  }
  return out;
};

let pictures;
async function sheet(season) {
  const {data,info}=await sharp(file('textures/street_twigs.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if (season.k!=='bare') paintLeaves(data,info.width,season);
  fillClear(data,info.width);
  return sharp(data,{raw:info}).png().toBuffer();
}

export async function treeModel(id,season=packSeason()) {
  const kind=treeKinds[id];
  if (!kind) throw Error('Unknown tree '+id);
  const key=season.k+season.a;
  if (pictures?.key!==key) pictures={key,twigs:await sheet(season),trees:readTrees(file('models/street-trees.bin'))};
  const {trees,twigs}=pictures,head=trees.heads.find(h=>h.name===kind);
  const bare=season.k==='bare' && kind!=='pine';
  const {wood,sprays}=growTree(trees,head,(bare?BARE:LEVELS).avenue);
  const doc=new Document(),buffer=doc.createBuffer(),mesh=doc.createMesh(kind);
  const picture=async(name,image)=>doc.createTexture(name).setMimeType('image/png').setImage(image??await sharp(file('textures/'+name+'.webp')).png().toBuffer());
  const bark=doc.createMaterial('bark').setRoughnessFactor(.9).setMetallicFactor(0)
    .setBaseColorTexture(await picture('bark_'+kind)).setNormalTexture(await picture('bark_'+kind+'_n'));
  const leaves=doc.createMaterial('leaves').setRoughnessFactor(.85).setMetallicFactor(0)
    .setAlphaMode('MASK').setAlphaCutoff(CUTOFF).setBaseColorTexture(await picture('street_twigs',twigs));
  const add=(part,uv,color,material,index=part.index)=>{
    const set=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    mesh.addPrimitive(doc.createPrimitive().setMaterial(material)
      .setAttribute('POSITION',set('VEC3',Float32Array.from(part.position,v=>v/head.high)))
      .setAttribute('NORMAL',set('VEC3',unit(part.normal)))
      .setAttribute('TEXCOORD_0',set('VEC2',flipped(uv)))
      .setAttribute('COLOR_0',set('VEC3',color))
      .setIndices(set('SCALAR',Uint32Array.from(index))));
  };
  const plain=[1,1,1];
  add(wood,Float32Array.from(wood.uv),woodColor(wood,head.high,kind,times(plain,bare && BARE_WOOD[kind])),bark);
  // A leaf card is lit by the round of the crown, whichever side is seen. A
  // two-sided surface would turn that light around on its back and blacken
  // half of the crown, so every card gets a second face of its own instead.
  const faces=[...sprays.index];
  for (let i=0;i<sprays.index.length;i+=3) faces.push(sprays.index[i],sprays.index[i+2],sprays.index[i+1]);
  add(sprays,sprayUv(sprays,season,kind),leafColor(sprays,kind,bare?times(plain,BARE_TWIG):plain),leaves,faces);
  doc.createScene().addChild(doc.createNode(kind).setMesh(mesh));
  const glb=await new NodeIO().writeBinary(doc);
  return {glb,entry:{sha256:createHash('sha256').update(glb).digest('hex'),license:'CC-BY-SA-4.0',
    credit:'KO-OP street trees (scripts/pack-street-trees.mjs, scripts/textures/build-street-trees.mjs)'}};
}
