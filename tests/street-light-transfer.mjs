import { strict as assert } from 'node:assert';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import * as T from 'three';
import { readFileSync } from 'node:fs';
import { streetLight, streetIrradiance } from '../src/surface-highlights.js';

const pass = { ...T.ShaderLib.standard, uniforms:{} };
streetLight(pass);
assert.equal(pass.uniforms.uStreetLight, streetIrradiance);
assert.ok(pass.fragmentShader.includes('textureSize(uStreetLight,0).x > 1'));
assert.ok(pass.fragmentShader.indexOf('indirectDiffuse *=') > pass.fragmentShader.indexOf('#include <aomap_fragment>'));
const {info,data} = await sharp('public/textures/gangnam_irradiance.webp').raw().toBuffer({resolveWithObject:true});
assert.deepEqual([info.width,info.height,info.channels],[192,192,3]);
const energy = [0,0,0];
for (let i=0; i<data.length; i++) energy[i%3] += data[i];
assert.ok(energy[0]<energy[1] && energy[1]<energy[2]);
assert.ok(data[(96*192+96)*3]>data[(52*192+96)*3], 'intersection sees more sky than the avenue');

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder':MeshoptDecoder});
const doc = await io.read('public/models/heroes/gangnam-street.glb');
const poles = JSON.parse(readFileSync('public/data/landmarks-meta.json')).meta.find(m=>m.id==='gangnam-street').coll;
assert.equal(poles.length,18);
// The boxes stand where the table in data/gwanghwamun/streets.json puts the poles, as the model does (checked below).
const places = JSON.parse(readFileSync('data/gwanghwamun/streets.json')).gangnam.poles;
poles.forEach(([l,r,a,b,top],i)=>assert.ok(Math.abs((l+r)/2-places[i][0])<.011 && Math.abs((a+b)/2-places[i][1])<.011 && top===places[i][2],'pole '+i));
const displays = new Map(), bases = new Set();
for (const node of doc.getRoot().listNodes()) for (const part of node.getMesh()?.listPrimitives() || []) {
  const emissive = part.getMaterial().getName()==='Street_Glow_Emissive';
  const uv = part.getAttribute('TEXCOORD_0'), pos = part.getAttribute('POSITION');
  const matrix = new T.Matrix4().fromArray(node.getWorldMatrix());
  const coord = new T.Vector3();
  for (let i=0; i<pos.getCount(); i++) {
    coord.fromArray(pos.getElement(i,[])).applyMatrix4(matrix);
    const {x,y,z} = coord;
    const k = poles.findIndex(([l,r,a,b])=>Math.hypot(x-(l+r)/2,z-(a+b)/2)<1.15);
    assert.notEqual(k,-1);
    const h = y-poles[k][4]+9;
    assert.ok(h > -.35 && h < 9.02);
    if (!emissive && h < 0) bases.add(k);
    if (!emissive) continue;
    const [u,v] = uv.getElement(i,[]);
    assert.ok((u===0 || u===1) && (v===0 || v===1));
    const tile = k+':'+(h>2?'led':h>.7&&h<1.7?'map':'strip');
    if (!displays.has(tile)) displays.set(tile,[0,0,0,0]);
    displays.get(tile)[2*v+u]++;
  }
}
assert.equal(bases.size,18);
for(let i=0;i<18;i++){
  assert.deepEqual(displays.get(i+':led'),[3,3,3,3]);
  assert.deepEqual(displays.get(i+':map'),[1,1,1,1]);
  assert.deepEqual(displays.get(i+':strip'),[2,2,2,2]);
}
console.log('[PASS] Street daylight, 18 media poles, 54 LED faces and 18 map screens');
