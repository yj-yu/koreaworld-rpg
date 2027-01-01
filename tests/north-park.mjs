// A parked portrait uses the same ground heights as the promenade and
// shelf. No KR character, social record or permanent blocker is created.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { restoreFigure } from '../public/app-ext/north-world.js';
import { figures, posing, portrait } from '../public/app-ext/north-park.js';
import { compileParty, packFigureRow } from '../scripts/north/park-portrait.mjs';

// A tiny record with falling indices and signed coordinate differences
// larger than 32767 must survive the same in-place unpack as a full group.
const fixture=Buffer.alloc(8+6*2+3*39);
fixture.write('KPW1');
fixture.writeUInt16LE(3,4);
fixture.writeUInt16LE(2,6);
const values=[0,1,2,2,1,0, -32000,9,0, 32600,-30000,-9, -32220,30000,127];
for(let i=0;i<values.length;i++)fixture.writeInt16LE(values[i],8+i*2);
const packed=Buffer.from(fixture);
packed.write('KPW2');
packFigureRow(packed,8,3,6);
const record=packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.byteLength);
assert.throws(()=>restoreFigure(record.slice(0,30)),/Incomplete/);
assert.equal(restoreFigure(record),record);
assert.deepEqual(Buffer.from(record),fixture);
assert.equal(restoreFigure(record),record);
assert.deepEqual(Buffer.from(record),fixture);

const unpack=name=>inflateRawSync(readFileSync(new URL('../public/north/'+name+'.bin',import.meta.url)));
const file=readFileSync(new URL('../public/north/park-portrait.bin',import.meta.url));
assert(file.length<50000);
const data=inflateRawSync(file),bytes=restoreFigure(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
assert.equal(data.toString('ascii',0,4),'KPW2');
assert.equal(Buffer.from(bytes).toString('ascii',0,4),'KPW1');
assert.deepEqual(inflateRawSync(compileParty()),data);
assert.throws(()=>figures(T,bytes.slice(0,-1)),/Incomplete/);
const mesh=figures(T,bytes),g=mesh.geometry,points=g.attributes.position;
assert(g.index.count/3<12000);
assert(g.index.array.every(i=>i<points.count));
assert.equal(g.morphAttributes.normal.length,3);
assert.equal(g.morphAttributes.position.length,3);
const soles=new Set();
let arms=0;
for(let i=0;i<points.count;i++){
  const p=new T.Vector3().fromBufferAttribute(points,i);
  const person=p.x<-2000?0:p.z<-505?1:p.z<322?2:3;
  const base=person===0?-450:0;
  assert(p.y>=base-1 && p.y<=base+1800);
  if(p.y<base+8)soles.add(person);
  for(const d of g.morphAttributes.position){
    assert.equal(d.count,points.count);
    const q=new T.Vector3().fromBufferAttribute(d,i);
    if(p.y<base+8)assert.equal(q.lengthSq(),0,'Foot moved');
    if(person===0 && q.y<-250)arms++;
    assert(g.boundingSphere.containsPoint(q.add(p)),'Pose outside culling volume');
  }
}
assert.equal(soles.size,4);
assert(arms>75);
posing(mesh,7.6,false);
assert(mesh.morphTargetInfluences[0]>.9 && mesh.morphTargetInfluences[2]>.85);
posing(mesh,7.6,true);
assert(mesh.morphTargetInfluences.every(w=>!w));
const site=JSON.parse(unpack('atlas')).sites.find(p=>p.key==='mansuFountainPark');
assert.equal(site.id,'w594304308');
const origin=JSON.parse(readFileSync(new URL('../public/chunks/manifest.json',import.meta.url))).origin;
const x=(site.lon-origin.lon)*origin.kx,z=(origin.lat-site.lat)*origin.kz;
const approach={x:(site.view[1]-origin.lon)*origin.kx,z:(origin.lat-site.view[0])*origin.kz};
const scene=new T.Scene(),active=new Set();
const collider={
  addExtra(list){assert(!active.size);active.add(list);},
  removeExtra(list){assert(active.delete(list));}
};
const visitor=portrait({T,scene,collider,bytes,site:{...site,x,z}});
visitor.update(approach,21);
assert.equal(scene.children.length,0);
visitor.update(approach,12);
const photo=scene.getObjectByName('KP park photograph');
assert(photo?.visible && active.size===1);
assert.equal(photo.position.y,site.y+.58);
const obstacle=[...active][0][0],camera={x:(obstacle.x0+obstacle.x1)/2,z:(obstacle.z0+obstacle.z1)/2};
assert(Math.hypot(camera.x-approach.x,camera.z-approach.z)>4);
visitor.update(approach,18);
assert(!photo.visible && !active.size);
visitor.update(camera,12);
assert(!photo.visible && !active.size,'Do not spawn a photographer on the player');
visitor.update(approach,12);
visitor.update({x:x+500,z},12);
assert(!photo.visible && !active.size);
visitor.update(approach,12);
let disposed=0;
for(const t of [photo.material,photo.geometry])t.addEventListener('dispose',()=>disposed++);
visitor.dispose();
visitor.dispose();
assert(!active.size && !scene.children.length);
assert.equal(disposed,2);
console.log('[PASS] Mansudae park, party of four, arm poses, light and collider release');
