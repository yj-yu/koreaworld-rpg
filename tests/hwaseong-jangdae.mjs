import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';

const catalog=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const world=JSON.parse(readFileSync('public/data/world-static.json'));
const standalone=readFileSync('scripts/palaces/standalone.txt','utf8').split('\n');
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
for(const west of [true,false]){
  const id='palace-kr-jangdae-'+(west?'seo':'dong');
  const meta=catalog.meta.find(e=>e.id===id);
  const hero=world.heroLandmarks.find(e=>e.id===id);
  assert.ok(standalone.includes(id));
  const file=readFileSync('public/'+meta.glb);
  const {issues}=await validateBytes(file);
  assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,2)));
  const stats=inspectGlb(file);
  assert.equal(stats.drawCalls,3);
  assert.ok(stats.tris<18000&&file.length<1024*1024);
  assert.ok(Math.abs(stats.max[1]-hero.h)<.06);
  assert.ok(Math.abs(stats.max[1]-meta.coll[0].h)<.02);
  const far=catalog.farShapes[id];
  assert.equal(far.filter(f=>f[0]==='f').length,west?2:1);
  assert.ok(Math.abs(Math.max(...far.map(f=>f[2]+f[f[0]==='f'?8:5]))-stats.max[1])<.02);
  const doc=await io.readBinary(file);
  const textures=doc.getRoot().listTextures();
  for(const label of ['Temple plaques','Marble wash','Tile courses','Stone grain'])
    assert.ok(textures.some(t=>t.getName()===label),label);
  assert.equal(doc.getRoot().listMaterials().filter(m=>m.getEmissiveTexture()).length,2);
  // The plaque faces the city from Paldalsan, and the drill ground in the east.
  const sign=doc.getRoot().listNodes().find(n=>n.getMesh()?.listPrimitives()[0].getMaterial().getBaseColorTexture()?.getName()==='Temple plaques');
  const pos=sign.getMesh().listPrimitives()[0].getAttribute('POSITION');
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]).map((v,k)=>v*sign.getScale()[k]+sign.getTranslation()[k]);
    assert.ok(west?x>1.9&&y>7:z>3.7&&y>4);
  }
}
console.log('[PASS] Hwaseong command posts, roof levels, tablet orientation and night materials');
