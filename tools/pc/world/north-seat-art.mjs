// The same two solid meshes and one canvas as north-world. Paint once per
// cook in the isolated local page, never in the worker or the web game.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {Document,NodeIO} from '@gltf-transform/core';
import {paintDocument} from './transport-paint.mjs';
import {northSeatModels} from './north-seats.mjs';

async function stoneAndEnamel(rows) {
  const [sheet]=await paintDocument(add=>{
    add('north-seats.js',readFileSync(new URL('../../../public/app-ext/north-seats.js',import.meta.url)));
  },page=>page.evaluate(async rows=>{
    const [T,{createScenery}]=await Promise.all([import('./three.module.js'),import('./north-seats.js')]);
    const scene=new T.Scene(),source=createScenery({T,scene,rows});
    try {
      source.rebuild(rows[0][0]/100,rows[0][1]/100);
      const map=scene.getObjectByName('KP granite benches').material.map;
      if(!map.isCanvasTexture || !map.flipY || map.colorSpace!==T.SRGBColorSpace ||
          map.image.width!==256 || map.image.height!==256)
        throw Error('Review the northern park texture');
      return [map.image.toDataURL('image/png').split(',')[1]];
    }finally{source.dispose();}
  },rows));
  return sheet && Buffer.from(sheet,'base64');
}

export async function northSeatArt(parts,{paint=true}={}) {
  const models=await northSeatModels(),output=[];
  if(!models.length)return output;
  try {
    const image=paint && await stoneAndEnamel(models.map(m=>m.sample));
    for(const {id,geometry} of models) {
      const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene(id);
      doc.getRoot().setDefaultScene(scene);
      const attr=(type,a)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
      const {position,normal,color,uv}=geometry.attributes;
      if(!color.normalized || !(color.array instanceof Uint8Array) ||
         !uv.normalized || !(uv.array instanceof Uint16Array))
        throw Error('Review the northern park vertex format');
      // Matte, nonmetal approximation of the original Lambert material.
      const mat=doc.createMaterial(id).setRoughnessFactor(1).setMetallicFactor(0);
      const primitive=doc.createPrimitive().setMaterial(mat)
        .setAttribute('POSITION',attr('VEC3',position.array))
        .setAttribute('NORMAL',attr('VEC3',normal.array))
        .setAttribute('COLOR_0',attr('VEC3',color.array).setNormalized(true))
        .setIndices(attr('SCALAR',geometry.index.array));
      if(image) {
        // CanvasTexture flips Y on upload. glTF and the UE cooker do not.
        const coords=uv.array.slice();
        for(let i=1;i<coords.length;i+=2)coords[i]=65535-coords[i];
        primitive.setAttribute('TEXCOORD_0',attr('VEC2',coords).setNormalized(true));
        mat.setBaseColorTexture(doc.createTexture('stone-enamel').setMimeType('image/png').setImage(image));
        mat.getBaseColorTextureInfo().setWrapS(33071).setWrapT(33071);
      }
      scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(primitive)));
      const bytes=Buffer.from(await new NodeIO().writeBinary(doc));
      const entry={sha256:createHash('sha256').update(bytes).digest('hex'),license:'AGPL-3.0-or-later',
        credit:'KO-OP (yj-yu/koreaworld-rpg), public/app-ext/north-seats.js'};
      const model=await parts(id,'base',entry,'prop',bytes);
      for(const part of model.parts)part.fixtureTint=true;
      output.push({id,category:'prop',variants:[model]});
    }
    return output;
  }finally{for(const {geometry} of models)geometry.dispose();}
}
