// Original KO-OP wall equipment. The browser mirrors the bars behind
// the cabinet and hides half its mesh per instance. Give each side one
// positive-scale prototype here so that shadow and depth passes agree.
import { Document,NodeIO } from '@gltf-transform/core';
import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { existsSync,readFileSync } from 'node:fs';
import { shape,unitBars } from '../../../public/props/shop-alley-shapes.js';
import { toGeometry } from '../../../public/props/shop-alley-kit.js';
import { pipeRun,hoseRun } from '../../../public/props/wall-units.js';
import { barsAsset,hoseAsset,pipesAsset,unitAsset } from './wall-units.mjs';
import { wornProp } from './wear-art.mjs';
import { inspect } from '../catalog.mjs';

export async function cabinetDetail(base,path=new URL('../../../public/models/wall-ac-unit-hi.glb',import.meta.url)) {
  if (!existsSync(path)) return wornProp(unitAsset,base);
  const high=readFileSync(path);
  const a=await inspect(base,unitAsset),b=await inspect(high,unitAsset);
  if (a.bounds.some((v,i)=>Math.abs(v-b.bounds[i])>.002))
    throw Error('Review wall unit brackets before swapping models');
  return wornProp(unitAsset,high);
}

export async function buildingFixtures(parts) {
  const output=[];
  for (const [id,draw] of [[barsAsset,unitBars],[pipesAsset,pipeRun],[hoseAsset,hoseRun]]) {
    const geo=toGeometry(THREE,shape(draw,2));
    const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene(id);
    doc.getRoot().setDefaultScene(scene);
    const attr=(type,a)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
    const primitive=doc.createPrimitive().setMaterial(doc.createMaterial(id).setDoubleSided(true)
      .setRoughnessFactor(id===barsAsset?.53:.79).setMetallicFactor(id===barsAsset?.34:0))
      .setAttribute('POSITION',attr('VEC3',geo.attributes.position.array))
      .setAttribute('NORMAL',attr('VEC3',geo.attributes.normal.array))
      .setAttribute('COLOR_0',attr('VEC3',geo.attributes.color.array))
      .setIndices(attr('SCALAR',geo.index.array));
    scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(primitive)));
    const bytes=Buffer.from(await new NodeIO().writeBinary(doc));
    geo.dispose();
    const entry={sha256:createHash('sha256').update(bytes).digest('hex'),license:'AGPL-3.0-or-later',
      credit:'KO-OP (yj-yu/koreaworld-rpg), wall-units and shop-alley-shapes'};
    const model=await parts(id,'base',entry,'prop',bytes);
    if(id!==barsAsset) for(const part of model.parts) part.fixtureTint=true;
    output.push({id,category:'prop',variants:[model]});
  }
  return output;
}
