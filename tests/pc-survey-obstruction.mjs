// Camera-only fixtures, in the same KWM1 axes and KWT1 byte layout as the
// street survey. Exercise a non-uniform street tree across a tile boundary.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync,mkdirSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Vector3 } from 'three';
import { surveyObstruction } from '../tools/pc/world/survey-live.mjs';

const atlas=mkdtempSync(join(tmpdir(),'koop-survey-obstruction-'));
const tile=[7,-2],camera={fov:65,aspect:16/9};
const target=new Vector3(7001,2,-2001),eye=target.clone().add(new Vector3(0,0,6));
const opposite=target.clone().add(new Vector3(0,0,-6));
const hash=b=>createHash('sha256').update(b).digest('hex');
const tree={asset:'models/tree-ginkgo',location:[-200,100,0],scale:[1,1,4],yaw:90};
const mesh=Buffer.alloc(16+4*56+6*4);
mesh.write('KWM1');
mesh.writeUInt32LE(4,4);
mesh.writeUInt32LE(6,8);
mesh.writeUInt32LE(14,12);
for (let i=0;i<4;i++) {
  const at=16+i*56;
  mesh.writeFloatLE(i%2?80:-80,at);
  mesh.writeFloatLE(i>=2?100:0,at+8);
  mesh.writeFloatLE(i%2?.95:.05,at+6*4);
  mesh.writeFloatLE(.25,at+7*4);
  mesh.writeFloatLE(1,at+13*4);
}
[0,1,2,1,3,2].forEach((v,i)=>mesh.writeUInt32LE(v,16+4*56+4*i));
const panel={name:'Panel',hash:hash(mesh)};
function leaf(alpha) {
  const image=Buffer.alloc(32);
  image.write('KWT1');
  image.writeUInt32LE(2,4);
  image.writeUInt32LE(1,8);
  image[27]=alpha;
  image[31]=alpha;
  writeFileSync(join(atlas,'Textures','Leaves.kwt'),image);
  return {...panel,alpha:'Mask300000',maps:{albedo:{name:'Leaves',hash:hash(image),uv:0}}};
}
function reader(instance,part=panel,seasonal,geometry) {
  const region=Buffer.from(JSON.stringify({layout:{canopy:'summer',instances:[instance]}}));
  writeFileSync(join(atlas,'Visits','Regions',tile.join('_')+'.json'),region);
  const models=new Map();
  if (part) models.set(instance.asset,{parts:[part]});
  if (seasonal) models.set(instance.asset+'-summer',{parts:[seasonal]});
  return surveyObstruction(atlas,{tile,layout:hash(region),geometry},models,target);
}
try {
  for (const sub of ['Visits/Regions','Meshes','Textures']) mkdirSync(join(atlas,sub),{recursive:true});
  writeFileSync(join(atlas,'Meshes','Panel.kwm'),mesh);
  const snapshot=JSON.stringify([tree,target,eye,camera]);
  const sight=reader(tree);
  assert.ok(sight(eye,camera)>18 && Number.isFinite(sight(eye,camera)));
  // The opposite camera sees the same trunk behind the walker.
  assert.ok(sight(opposite,camera)>0 && sight(opposite,camera)<sight(eye,camera));
  assert.equal(sight(eye,camera),sight(eye,{verticalFov:65,aspect:camera.aspect}));
  assert.ok(reader({...tree,scale:[1,1,1]})(eye,camera)<sight(eye,camera));
  assert.equal(reader({...tree,location:[3100,100,0]})(eye,camera),0);
  assert.equal(reader({...tree,asset:'models/other'})(eye,camera),0);
  assert.equal(reader(tree,null)(eye,camera),0);
  assert.equal(reader(tree,{...panel,name:'NoOptionalMesh'})(eye,camera),0);
  assert.equal(reader(tree,panel,leaf(76))(eye,camera),0);
  assert.equal(reader(tree,panel,leaf(77))(eye,camera),sight(eye,camera));
  assert.equal(reader({...tree,asset:'models/tree-pine'},panel,leaf(0))(eye,camera),sight(eye,camera));
  const wall={...tree,asset:'models/heroes/porch',id:'porch'};
  assert.equal(reader(wall)(eye,camera),Infinity);
  // Canopy edge of a streamed platform between the eye and the actor.
  const deck=Buffer.alloc(24+mesh.length);
  deck.write('KWR1');
  deck.writeInt32LE(tile[0],4);deck.writeInt32LE(tile[1],8);
  deck.writeUInt32LE(1,12);deck.writeUInt32LE(7,16);deck.writeUInt32LE(mesh.length,20);
  mesh.copy(deck,24);
  for(let i=0;i<4;i++) {
    const offset=40+i*56;
    deck.writeFloatLE(-200,offset);
    deck.writeFloatLE(i%2?250:0,offset+4);
    deck.writeFloatLE(i>=2?400:0,offset+8);
  }
  writeFileSync(join(atlas,'Visits','Regions',tile.join('_')+'.kwr'),deck);
  const shield=reader(tree,null,null,hash(deck)),closer=eye.clone();
  assert.equal(shield(eye,camera),Infinity);
  shield.pullIn(closer);
  assert.ok(Math.abs(closer.distanceTo(target)-2.76)<1e-6);
  assert.equal(shield(closer,camera),0);
  // The middle ray is clear but a sheet fills the right of the lens.
  for(let i=0;i<4;i++) deck.writeFloatLE(i%2?600:112,44+i*56);
  writeFileSync(join(atlas,'Visits','Regions',tile.join('_')+'.kwr'),deck);
  const edge=reader(tree,null,null,hash(deck));
  assert.ok(Number.isFinite(edge(eye,camera)) && edge(eye,camera)>4);
  assert.equal(edge(opposite,camera),0);
  deck.writeUInt32LE(0,16);
  writeFileSync(join(atlas,'Visits','Regions',tile.join('_')+'.kwr'),deck);
  assert.equal(reader(tree,null,null,hash(deck))(eye,camera),0);
  assert.throws(()=>reader(tree,null,null,'bad'),/Changed inspection region/);
  const ahead=reader({...wall,location:[500,100,0]})(eye,camera);
  assert.ok(ahead>0 && ahead<sight(eye,camera));
  assert.throws(()=>reader(tree,{...panel,hash:'bad'}),/Changed/);
  assert.throws(()=>reader(tree,{...panel,name:'..\/escape'}),/Invalid/);
  assert.equal(JSON.stringify([tree,target,eye,camera]),snapshot);
  console.log('[PASS] Survey sightlines, seasonal leaf alpha, missing trees and the original landmark constraint');
} finally {rmSync(atlas,{recursive:true,force:true});}
