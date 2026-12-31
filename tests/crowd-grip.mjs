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
    for (const hold of [1,0]) {
      const done = props.props([a],true,sec+=3,true);
      a._held = hold;
      done();
      scene.children[0].getMatrixAt(0,matrix);
      assert.equal(matrix.elements[5]===0,!!hold,'same frame umbrella handoff');
    }
    for (const bits of [NOBODY,1]) { a._held = bits; props.props([a],true,sec+=3); scene.children[0].getMatrixAt(0,matrix); assert.equal(matrix.elements[0],0); }
  }
}
// On a near/far switch a prop appears or disappears after the grip
// positions have already been set. The same frame has exactly one owner.
wx = 'clear';
const object = { npc:{uuid:'buyer'}, x:1, y:0, z:4, yaw:0, _held:0, sbg:5,
  sbH:{x:1.2,y:.92,z:4} };
const bag = scene.getObjectByName('npc-bags');
const future = () => props.props([object],false,10,true);
let done = future();
object._held = 8;
done();
assert.ok(bag && bag.count===0 && !bag.visible,'no second cup on entry');
done = future();
object._held = 0;
done();
assert.equal(bag.count,1,'fallback on the same frame the hands let go');
assert.ok(bag.visible);
done = future();
object._held = NOBODY;
done();
assert.equal(bag.count,0);
// Independent wheels and a dog on the same pavement.
const wheels = ['npc-strollers','npc-trolleys'].map(name => scene.getObjectByName(name));
const pet = scene.getObjectByName('npc-dogs');
const walkers = [{strl:1},{trl:1},{activity:'dog_walk'}].map((job,i) => ({
  x:i*3+1,y:0,z:0,yaw:.3,npc:{uuid:'walker'+i},_held:0,...job
}));
for (const bits of [[2,4,16],[0,0,0],[2,0,0]]) {
  const done = props.props(walkers,false,15,true);
  walkers.forEach((a,i) => { a._held = bits[i]; });
  done();
  assert.deepEqual([...wheels,pet].map(m => m.count),bits.map(b => b ? 0 : 1));
}
props.dispose();
console.log('umbrella grips, handle (mm), reach',count,Math.ceil(worst*1000),reach.toFixed(3),'folding',folded,foldedReach.toFixed(3));
assert.ok(count>=2000 && folded>=3000 && hands.size===2,'cover both hands across poses and builds');
assert.ok(worst<.009,'the shaft must stay in the hand');
assert.ok(reach<.38 && foldedReach<.38,'avoid stretching the arm');
