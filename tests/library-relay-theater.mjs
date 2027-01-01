import assert from 'node:assert/strict';
import { cast,restoreStage,stage,shift,direction } from '../public/journey/library-relay/theater.js';
import { playbill } from '../public/journey/library-relay/playbill.js';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { localReader } from '../public/journey/library-relay/readers.js';
import { createJournal } from '../public/journey/library-relay/journal.js';
import { contribute } from '../public/journey/library-relay/editions.js';

const areas = new Set();
let data = null, full = false;
const open = ()=>createJournal(()=>data,next=>{
  if (full) return false;
  data = structuredClone(next);
});
const fresh = [0,0,0];
assert.equal(open().turn('unknown','123'),false);
for (const show of playbill) {
  let saved = {};
  const edition = id=>saved[id];
  assert.equal(restoreStage(show,edition,'345'),null);
  for (const [id,mode] of show.acts) {
    assert.ok(localReader(id,mode));
    assert.ok(!areas.has(id));
    areas.add(id);
    saved = contribute(saved,id,mode);
  }
  assert.deepEqual(cast(show,edition),[true,true,true]);
  for (const bad of ['0','1234','-10','801',null,{},[1,2,3],712]) {
    assert.deepEqual(restoreStage(show,edition,bad),fresh);
    assert.equal(open().turn(show.id,bad),false);
  }
  const solutions = [];
  for (let i=0;i<512;i++) {
    const offsets = [i%8,(i>>3)%8,i>>6];
    const counts = Array(8).fill(0);
    for (const [actor,act] of show.acts.entries()) {
      for (let slot=0;slot<8;slot++)
        if (act[2] & (1<<slot)) counts[(slot+offsets[actor])%8]++;
    }
    const exact = counts.every((n,j)=>show.target[j]===n);
    assert.equal(stage(show,offsets).complete,exact);
    if (exact) solutions.push(offsets);
    const next = direction(show,offsets);
    if (exact) assert.equal(next,null);
    else {
      const following = shift(offsets,next.actor,next.delta);
      assert.equal(direction(show,following)?.steps ?? 0,next.steps-1);
      assert.deepEqual(shift(following,next.actor,-next.delta),offsets);
    }
  }
  assert.equal(solutions.length,1);
  assert.notDeepEqual(solutions[0],fresh);
  const old = open();
  let offsets = fresh;
  while (!stage(show,offsets).complete) {
    const {actor,delta} = direction(show,offsets);
    offsets = shift(offsets,actor,delta);
    assert.ok(open().turn(show.id,offsets.join('')));
    assert.deepEqual(restoreStage(show,edition,open().stage(show.id)),offsets);
  }
  assert.equal(old.turn(show.id,'000'),false);
  full = true;
  assert.equal(open().turn(show.id,'000'),false);
  full = false;
  assert.equal(open().stage(show.id),solutions[0].join(''));
}
assert.deepEqual(areas,new Set(libraryAreas.map(row=>row[0])));
assert.equal(shift(fresh,3,1),null);
assert.equal(shift(fresh,0,2),null);
assert.equal(stage(playbill[0],Array(3)),null);
assert.deepEqual(shift(fresh,1,-1),[0,7,0]);
console.log('All theater settings and shortest hints passed',512*playbill.length);
