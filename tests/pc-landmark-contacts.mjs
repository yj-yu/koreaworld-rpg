// Local game physics only. No optional art, saved game, network or renderer.
import assert from 'node:assert/strict';
import { ChunkCollider } from '../src/streamer.js';
import { locations } from '../tools/pc/world/landmarks.mjs';
import { landmarkContacts } from '../tools/pc/world/landmark-contacts.mjs';
import { openGround } from '../tools/pc/world/ground.mjs';
import { openPhysics } from '../tools/pc/world/physics.mjs';
import { origin } from '../tools/pc/world/player.mjs';

const find=id=>locations.find(e=>e.row.id===id).row;
const stop=()=>assert.fail('unexpected call'),ok=()=>{};
const g=await openGround(),prior=Object.getOwnPropertyDescriptor(globalThis,'document');
try {
  const hall=find('yeosu-jinnamgwan'),bell=find('bosingak'),station=find('yongsan-station');
  const c=new ChunkCollider(),existing=[{}],other={};
  c.viewWalls=existing;c.addExtra([other]);
  let level=20;
  const sites=landmarkContacts(c,()=>level,()=>true);
  const load=(...rows)=>sites.load(new Set(rows.map(r=>r.tile.join(','))),ok);
  await load(hall);
  assert.equal(c.extra[0],other);
  const ferry=locations.find(e=>e.row.id==='ferry-yeosu-coastal');
  assert.deepEqual(ferry.row.tile,hall.tile);
  const {viewColl,viewWalls}=ferry.site;
  assert.ok(viewColl.length && viewWalls.length);
  assert.equal(c.viewWalls.length,existing.length+viewColl.length+viewWalls.length);
  assert.equal(c.viewWalls[0],existing[0]);
  for (const wall of c.viewWalls.slice(existing.length,existing.length+viewColl.length))
    assert.ok(c.extra.includes(wall),'sight faces must reuse the original collision objects');
  const compiled=c.extra.slice();
  assert.ok(compiled.length>1);
  await load(hall,hall);
  assert.ok(compiled.every((p,i)=>p===c.extra[i]));
  assert.equal(c.extra.length,compiled.length);
  const hit=()=> {
    const p={x:hall.x,y:level,z:hall.z+1};
    const h=c.push(p,.35,p.y+.5);
    assert.ok(h && h.b.top===level+14);
    assert.ok(Math.abs(p.z-hall.z)>7.5);
    return [p.x,p.z];
  };
  const expected=hit();
  await assert.rejects(sites.load([station.tile.join(',')],()=>{throw Error('closed');}),/closed/);
  assert.deepEqual(hit(),expected);
  await load(station);
  assert.ok(c.viewWalls.length>1 && c.viewWalls.includes(existing[0]));
  await load(bell);
  const {BOSINGAK_SPEC:s,SEOUL_TOP15_META:original}=await import('../src/landmarks/index.js');
  const {SEOUL_TOP15_META:privateList}=await import('../src/landmarks/index.js?pc-contacts');
  assert.notEqual(original,privateList);
  assert.deepEqual(privateList.map(r=>r.id),original.map(r=>r.id));
  function steps() {
    const [,run,count,rise]=s.steps;
    for (let i=0;i<count;i++) {
      const v=s.baseD/2+.2+run*(i+.5);
      const x=bell.x+Math.sin(s.ry)*v,z=bell.z+Math.cos(s.ry)*v;
      const y=level+s.D-i*rise;
      assert.ok(Math.abs(sites.platformAt(x,z,level,3)-y)<.001,'tread '+i);
      assert.ok(sites.platformAt(x,z,level-5,1)<y);
    }
  }
  steps();
  level=22.375;
  await load(bell);
  steps();
  await load(hall);
  assert.deepEqual(hit(),expected);
  assert.equal(sites.platformAt(bell.x,bell.z,100,3),-Infinity);
  await sites.load([],stop);
  sites.clear();
  assert.deepEqual(c.extra,[other]);
  assert.equal(c.viewWalls,existing);
  assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis,'document'),prior);
  const once=async row=>{
    await g.load(row.x,row.z);
    return g.collider.extra.map(p=>[p.x0,p.z0,p.low,p.top]);
  };
  const snapshot=await once(hall);
  const sight=()=>g.collider.viewWalls.map(p=>[p.x0,p.z0,p.low,p.top]);
  const walls=sight();
  assert.ok(snapshot.length && walls.length>=viewColl.length+viewWalls.length);
  // After the first region opens, city.mjs installs its non-Canvas DOM.
  // Loading a new landmark must not borrow it for glass textures.
  const city={body:{},createElement:()=>({})};
  try {
    Object.defineProperty(globalThis,'document',{configurable:true,value:city});
    await once(station);
    assert.equal(globalThis.document,city);
    assert.ok(g.collider.viewWalls.length);
    assert.deepEqual(await once(hall),snapshot);
    assert.equal(globalThis.document,city);
  } finally {
    if (prior) Object.defineProperty(globalThis,'document',prior);
    else delete globalThis.document;
  }
  assert.deepEqual(sight(),walls);
  // A procedural park can replace a previous landmark shell, while places
  // such as the adjacent outdoor yard never enter the landmark ID list.
  const field=locations.find(e=>e.site.park && e.row.id==='daejeon-d-daejeon-hanwha-life-ballpark');
  await once(find('bongeunsa-yard'));
  const fieldWall=await once(field.row);
  const {assemblePark}=await import('../tools/pc/world/park-ground.mjs');
  const visit=assemblePark(field.site.park);
  try {
    const {x,z}=field.row;
    const y=visit.elevation(x,z,g.heightAt);
    assert.ok(Math.abs(g.surfaceAt(x,z)-y-visit.floor(0,0))<1e-5);
    assert.ok(fieldWall.length>=visit.walls.length && visit.walls.length>0);
  } finally { visit.dispose(); }
  assert.deepEqual(await once(hall),snapshot);
  assert.deepEqual(await once(field.row),fieldWall);
} finally { g.close(); }
assert.equal(g.collider.extra.length,0);
assert.equal(g.collider.viewWalls,undefined);
const start={...origin({place:'jeonnam'}),utcMs:Date.UTC(2026,8,12,5)};
async function replay(quality) {
  const game=await openPhysics({...start,quality});
  try {
    const {pos}=game.st;
    const surface=game.ground.surfaceAt(pos.x,pos.z,game.ground.heightAt(pos.x,pos.z));
    assert.equal(pos.y,surface);
    assert.ok(!game.ground.collider.push(pos.clone(),.35,pos.y+.5));
    assert.ok(Math.abs(pos.z-find('yeosu-jinnamgwan').z)>=7.5);
    const before=pos.toArray();
    game.keys.add('KeyW');
    const after=(await game.step(30)).player.position;
    return [before,after];
  } finally { game.close(); }
}
assert.deepEqual(await replay('shared'),await replay('full'));
assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis,'document'),prior);
console.log('[PASS] Yeosu collision and ground, Jonggak steps, Yongsan walls, streaming and replay');
