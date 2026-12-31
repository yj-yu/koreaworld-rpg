// Keep the original two shapes, their pivot, vertex colours and the
// seasonal brush strokes together. Only the linked game places trees.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Document,NodeIO } from '@gltf-transform/core';
import * as THREE from 'three';
import { makeStem } from '../../../public/app-ext/north-belt-wood.js';
import { paintDocument } from './transport-paint.mjs';

export const seasons=Object.freeze(['spring','summer','autumn','bare']);
export const stands=Object.freeze(['windbreak-road','windbreak-field']);

async function paint(order) {
  const T=await import(new URL('three.module.js',document.baseURI).href);
  const {branchPaint}=await import(new URL('north-belt-sprays.js',document.baseURI).href);
  const {map,tint}=branchPaint(T);
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=1024;
  const ctx=sheet.getContext('2d');
  if (map.flipY || map.image.width!==512 || map.image.height!==320)
    throw Error('Review the windbreak texture layout');
  for (const [i,k] of order.entries()) {
    tint(k);
    ctx.drawImage(map.image,(i&1)*512,(i>>1)*512);
  }
  map.dispose();
  return sheet.toDataURL().split(',')[1];
}

export async function windbreakSheet() {
  const png=await paintDocument(add=>add('north-belt-sprays.js',
    readFileSync(new URL('../../../public/app-ext/north-belt-sprays.js',import.meta.url))),
    page=>page.evaluate(paint,seasons));
  return typeof png==='string' && png.length ? Buffer.from(png,'base64') : null;
}

export async function stemModel(slot,image) {
  if (!Number.isInteger(slot) || !stands[slot]) throw Error('Unknown windbreak stand');
  const g=makeStem(THREE,slot===0),name=stands[slot];
  const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene();
  doc.getRoot().setDefaultScene(scene);
  const map=doc.createTexture('north-belt').setMimeType('image/png').setImage(image);
  const mat=doc.createMaterial(name).setBaseColorTexture(map).setDoubleSided(true)
    .setAlphaMode('MASK').setAlphaCutoff(.386).setRoughnessFactor(.78).setMetallicFactor(0);
  const use=(type,a)=>doc.createAccessor().setType(type).setArray(a).setBuffer(buffer);
  const p=doc.createPrimitive().setMaterial(mat).setIndices(use('SCALAR',g.index.array));
  for (const [attr,key] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv'],['COLOR_0','color']]) {
    const {array,itemSize}=g.attributes[key];
    // Static mesh colours are normalised bytes. Keep the source's 1.25
    // highlights by reversing this scale only on the windbreak material.
    if (key==='color') for (let i=0;i<array.length;++i) {
      if (!(array[i]>=0 && array[i]<=1.25)) throw Error('Review the windbreak highlight range');
      array[i]*=.8;
    }
    p.setAttribute(attr,use('VEC'+itemSize,array));
  }
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
  g.dispose();
  return Buffer.from(await new NodeIO().writeBinary(doc));
}

export async function windbreakGroups(parts) {
  const image=await windbreakSheet();
  if (!image) return [];
  const groups=[];
  for (const [slot,name] of stands.entries()) {
    const src=await stemModel(slot,image),id='fixtures/'+name;
    const base=await parts(id,'base',{sha256:createHash('sha256').update(src).digest('hex'),
      credit:'KO-OP, public/app-ext/north-belt-wood.js and north-belt-sprays.js',license:'AGPL-3.0'},'prop',src);
    if (base.parts.length!==1 || base.parts[0].sourceNode!==name) throw Error('Invalid tree batch');
    base.parts[0].windbreak=true;
    groups.push({id,category:'prop',windbreakSlot:slot,variants:[base]});
  }
  return groups;
}
