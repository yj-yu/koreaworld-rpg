// The umbrella of every citizen: the shaft goes through the point their hand is sent to (people/habits.js), on the side of the free
// hand, within the reach of the arm, in the snow and the rain, through the whole stride and while it is folded and lowered.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import { create as places } from '../public/npc/npc-places.js';
import { lookFor, NOBODY } from '../public/npc/citizen-avatar.js';
import { hashString, pickCitizenArchetype, realHs, setNpcTemplates, fitLook } from '../public/npc/core.js';

const read = f => JSON.parse(fs.readFileSync('public/'+f));
const pack = read('models/citizens/manifest.json'), citizens = read('data/npc/seoul-citizens.json').citizens;
setNpcTemplates(read('data/npc/templates.json'));
const scene = new T.Scene(), matrix = new T.Matrix4();
let wx = 'rain';
const props = await places({getJ:async p=>read(p), toX:x=>x, toZ:x=>x, ok:()=>true, scene, THREE:T, ar:{}, wx:()=>wx});
const held = () => { scene.children[0].getMatrixAt(0,matrix); return new T.Vector3(0,-.77,0).applyMatrix4(matrix); };
// Where a grip is (its y is that of the canopy, .77 above the hand) in the walker's own axes, in metres: across to the left, up from the feet, ahead.
const own = (a,g) => { const x = g.x-a.x, z = g.z-a.z, s = Math.sin(a.yaw), c = Math.cos(a.yaw); return [c*x-s*z, g.y-.77-a._gy, s*x+c*z]; };
// From the shoulder to the grip against the height. Shoulders at .82 of the height and .10 to the side, an arm with a closed hand of .38 (estimates).
const reachOf = (a,p,side) => Math.hypot(p[0]-side*.1*a.hM*a.wf, p[1]-.82*a.hM, p[2])/a.hM;
const off = g => held().distanceTo(new T.Vector3(g.x,g.y-.77,g.z));
const hands = new Set();
let count = 0, folded = 0, worst = 0, reach = 0, foldedReach = 0;
for (const {id:arch,heightM:h} of pack.archetypes) {
  let cast = citizens.filter(n=>pickCitizenArchetype(n)===arch);
  if (!cast.length) cast = citizens.slice(0,20).map((p,k)=>fitLook(arch,p,citizens,k,()=>true)[1]);
  const sizes = cast.map(npc=>{
    const seed=hashString(npc.uuid), hs=realHs(npc,seed,h), hM=h*hs;
    return {npc,hs,hM,...lookFor(npc,arch,seed,hM)};
  }).sort((a,b)=>a.hs*a.wf-b.hs*b.wf);
  for (const actor of new Set([sizes[0],sizes[sizes.length>>1],sizes.at(-1)])) for (const side of actor.carry || actor.bagHand ? [1] : [1,-1]) {
    const a = {...actor,arch,x:-123.87,z:-566.03,y:38.11,_gy:38.11,yaw:-1.57,p:.35};
    const at = () => own(a,a.soloCanopy);
    wx = 'snow';
    for (let k=0;k<250;k++) {
      a._cid = 'snow'+k; props.props([a],false,k);
      if (a.soloCanopy && Math.sign(at()[0])===side) break;
    }
    assert.ok(a.soloCanopy && Math.sign(at()[0])===side,'snow hand');
    hands.add(side); wx = 'rain';
    let sec = 0;
    for (const mode of [0,1,2,-2]) for (let j=0;j<16;j++) {
      a.sit = mode===-2; a.gaitMode = mode; a.p = j/16; a.yaw = j*.49-1.57;
      a.st = a.sit ? {seatHeight:.45*a.hs} : null;
      sec += 3; // allow the previous dry pose to finish before this stride
      props.props([a],true,sec);
      const p = at(); assert.equal(Math.sign(p[0]),side,arch+' keep luggage in the other hand');
      worst = Math.max(worst,off(a.soloCanopy)); count++;
      if (a.sit) continue;
      reach = Math.max(reach,reachOf(a,p,side));
      const onset = sec-a.coverPhase;
      for (const elapsed of [1,1.38]) {
        props.props([a],false,onset+elapsed);
        const q = at(); assert.equal(Math.sign(q[0]),side,arch+' changed hands on fold');
        worst = Math.max(worst,off(a.soloCanopy)); foldedReach = Math.max(foldedReach,reachOf(a,q,side));
        if (elapsed>1.3) assert.ok(matrix.elements[5]<-.5,'carry the folded tip downwards');
        folded++;
      }
    }
    // No umbrella without the person who holds it, and none beside the one a body has in its hand.
    for (const bits of [NOBODY,1]) { a._held = bits; props.props([a],true,sec+=3); assert.equal(scene.children[0].count,0); assert.ok(!scene.children[0].visible); }
  }
}

// Select the fallback after the current poses, including a near to far
// handoff. A hidden slot still costs a draw and displaces a real owner.
{
  const walkers = Array.from({ length: 96 }, (_,i)=>({
    x:i*2, y:0, _gy:0, z:0, yaw:.4, hM:1.7, p:.2, npc:{uuid:'grip-'+i}
  }));
  Object.assign(walkers[0], {activity:'dog_walk'});
  walkers[1].strl = true;
  walkers[2].trl = true;
  Object.assign(walkers[3], {sbg:1, sbH:{x:6,y:.5,z:0}});
  const [u,d,,,,,,st,tl,sb] = scene.children;
  const at = (time, held, rain = true) => {
    const finish = props.prepareProps(walkers, rain, time);
    walkers.forEach((a,i)=>{ a._held = held(i); });
    finish();
    assert.equal(u.count, walkers.filter(a=>a.soloCanopy && !(a._held & 1)).length);
  };
  wx = 'rain';
  const old = u.instanceMatrix.version;
  at(2000, ()=>NOBODY);
  assert.equal(u.instanceMatrix.version, old);
  assert.ok([u,d,st,tl,sb].every(m=>!m.visible && !m.count));
  for (let i=0;i<4;i++) {
    at(2001+i, j=>j%4===i ? 0 : 31);
    assert.equal(u.count,24);
    assert.deepEqual([d,st,tl,sb].map(m=>m.count),[0,1,2,3].map(n=>+(n===i)));
    assert.deepEqual(u.instanceMatrix.updateRanges,[{start:0,count:24*16}]);
    for (let n=0;n<24;n++) {
      const owner = walkers[n*4+i], g = owner.soloCanopy, colour = new T.Color();
      u.getMatrixAt(n,matrix); u.getColorAt(n,colour);
      assert.ok(Math.hypot(matrix.elements[12]-g.x,matrix.elements[13]-g.y,matrix.elements[14]-g.z)<.0001);
      assert.equal(colour.getHex(),owner._umb);
    }
  }
  const target = {morphTargetInfluences:[0,0,0,0]};
  at(2004.94, i=>i%2, false);
  u.getMorphAt(0,target);
  assert.ok(target.morphTargetInfluences.some(v=>v>0));
  at(2006, ()=>0, false);
  assert.equal(u.count,0);
  // Two shared canopies arrive at a full stop. They should not evict
  // each other while two solo places are still available.
  const owners = walkers.concat([96,97].map(i=>({
    x:i*2,y:0,z:0,yaw:.4,hM:1.7,p:.2,npc:{uuid:'shared-'+i},
    sharedCanopy:{x:i*2,y:2,z:.4,weight:1}
  })));
  props.props(owners,true,2010);
  assert.equal(u.count,96);
  assert.equal(owners.filter(a=>a.soloCanopy).length,94);
  assert.ok(owners.slice(-2).every(a=>a.passGrip));
  u.getMorphAt(0,target);
  assert.ok(target.morphTargetInfluences.every(v=>!v));
}
// The rain can start while this pedestrian has the other hand full.
// The shop bag stays visible until their detailed hand takes it.
{
  const a = { x:1, y:0, z:0, _gy:0, yaw:.3, hM:1.66, p:.5, _av:1, npc:{uuid:'lift'},
    sbg:1, sbH:{x:1.2,y:.5,z:0} };
  const bag = scene.children[9], breath = scene.getObjectByName('npc-breath');
  wx = 'clear';
  props.props([a],false,2020);
  assert.equal(bag.count,1);
  wx = 'rain';
  props.props([a],true,2021);
  assert.ok(a.liftGrip);
  assert.equal(bag.count,1, 'a free hand keeps the bag while reaching for the umbrella');
  const courier = { ...a, x:4, _cid:'dl:4', pts:[2,3,4,5], liftGrip:null, sbH:null, sbg:0 };
  const scooter = scene.getObjectByName('npc-parked-scooter'), kit = scene.children[4];
  a.smP = .3;
  for (const h of [NOBODY, 0]) {
    const finish = props.prepareProps([a,courier],true,2022);
    a._held = courier._held = h;
    finish();
    assert.equal(breath.count, h ? 0 : 1, 'no puff without the person');
    assert.equal(kit.count, h ? 0 : 1, 'no delivery kit without the rider');
    assert.equal(scooter.count,1, 'parking does not depend on the rider being drawn');
  }
}
props.dispose();
console.log('umbrella grips, handle (mm), reach',count,Math.ceil(worst*1000),reach.toFixed(3),'folding',folded,foldedReach.toFixed(3));
assert.ok(count>=2000 && folded>=3000 && hands.size===2,'cover both hands across poses and builds');
assert.ok(worst<.009,'the shaft must stay in the hand');
assert.ok(reach<.38 && foldedReach<.38,'avoid stretching the arm');
