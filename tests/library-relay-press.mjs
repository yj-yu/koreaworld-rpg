import assert from 'node:assert/strict';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { chapters } from '../public/journey/library-relay/editions.js';
import { createJournal } from '../public/journey/library-relay/journal.js';
import { pressOrder } from '../public/journey/library-relay/press.js';
import { pressJob } from '../public/journey/library-relay/signatures.js';

// Independent array model. Check all legal stacks, not just those generated
// by a hint sequence. Packing bugs can preserve a particular shortest path.
function flip(sheets,k) {
  return [...sheets.slice(0,k).reverse().map(x=>-x),...sheets.slice(k)];
}
function bfs(n) {
  const goal = Array.from({length:n},(_,i)=>i+1);
  const steps = new Map([[String(goal),0]]);
  for (const [key,d] of steps) {
    const sheets = key.split(',').map(Number);
    for (let k=1;k<=n;k++) {
      const next = String(flip(sheets,k));
      if (!steps.has(next)) steps.set(next,d+1);
    }
  }
  return steps;
}
const starts = new Set();
let examined = 0;
for (const [index,mode] of chapters.entries()) {
  const size = index+3;
  const distances = bfs(size);
  assert.equal(distances.size,[48,384,3840,46080][index]);
  for (const [region] of libraryAreas) {
    const job = pressOrder(region,mode);
    assert.equal(job.size,size);
    let log = '';
    let {sheets} = job.inspect('');
    assert.ok(!starts.has(String(sheets)));
    starts.add(String(sheets));
    const length = distances.get(String(sheets));
    assert.ok(index ? length===size*2-3 : length===3 || length===4);
    for (let d=length;d>0;d--) {
      const hint = job.hint(log);
      assert.equal(hint.remaining,d);
      sheets = flip(sheets,hint.depth);
      assert.deepEqual(hint.preview,sheets);
      log += hint.depth;
      assert.deepEqual(job.inspect(log).sheets,sheets);
      assert.equal(distances.get(String(sheets)),d-1);
    }
    assert.equal(job.inspect(log).fixed,size);
    assert.equal(job.inspect(log).done,true);
    assert.equal(job.hint(log),null);
    assert.equal(job.inspect(log+'1'),null);
  }
  const sample = pressOrder('대전',mode);
  const queue = new Map([[String(sample.inspect('').sheets),'']]);
  for (const [key,log] of queue) {
    const sheets = key.split(',').map(Number);
    const state = sample.inspect(log);
    assert.deepEqual(state.sheets,sheets);
    if (state.done) continue;
    const {remaining,depth} = sample.hint(log);
    assert.equal(remaining,distances.get(key));
    assert.equal(distances.get(String(flip(sheets,depth))),remaining-1);
    for (let k=1;k<=size;k++) {
      const next = String(flip(sheets,k));
      if (!queue.has(next)) queue.set(next,log+k);
    }
  }
  assert.equal(queue.size,distances.size);
  examined += queue.size;
}

for (const bad of [null,{},'','111','1237','4144144'.repeat(5)]) assert.equal(pressJob(bad),null);
assert.equal(pressOrder('constructor','exchange'),null);
assert.equal(pressOrder('강원','prototype'),null);
const region = '대전', mode = 'exchange';
const job = pressOrder(region,mode);
for (const log of [null,{},[],3,'0','4','1 '.repeat(3),'1'.repeat(33)]) assert.equal(job.inspect(log),null);
let slot = {v:1,editions:{[region]:{found:1,edited:0}}};
let fail = false;
const open = ()=>createJournal(()=>slot,data=>{
  if (fail) return false;
  slot = data;
});
let book = open();
const stale = open();
assert.equal(book.bind('강원',mode,1),false);
assert.equal(book.bind(region,'circuit',1),false);
for (const bad of [null,0,4,1.5,'1','undo','reset']) assert.equal(book.bind(region,mode,bad),false);
assert.ok(book.bind(region,mode,1));
assert.equal(stale.bind(region,mode,2),false);
book = open();
assert.equal(book.binding(region,mode).log,'1');
fail = true;
assert.equal(book.bind(region,mode,'undo'),false);
assert.equal(book.binding(region,mode).log,'1');
fail = false;
assert.ok(book.bind(region,mode,'undo'));
for (let i=0;i<32;i++) assert.ok(book.bind(region,mode,1));
assert.equal(book.bind(region,mode,2),false);
assert.ok(book.bind(region,mode,'reset'));
for (const prefix of ['11','','22']) {
  for (const k of prefix) assert.ok(book.bind(region,mode,Number(k)));
  let hint;
  while ((hint=job.hint(book.binding(region,mode).log))) assert.ok(book.bind(region,mode,hint.depth));
  assert.equal(book.bind(region,mode,'undo'),false);
  assert.equal(book.bind(region,mode,1),false);
  assert.ok(book.bind(region,mode,'reset'));
  book = open();
  assert.equal(book.binding(region,mode).best.length,prefix==='11' ? 6 : 4);
}
slot.bindings.books[region][mode].log = '666';
assert.equal(open().binding(region,mode).log,'');
assert.equal(open().binding(region,mode).best.length,4);
// An older tab may not know a new show or a studio annotation. Replaying
// a familiar puzzle must not erase those fields from the shared journal.
slot.stages = { sky:'123', lantern:'456' };
slot.bindings.index = { district:region };
slot.bindings.books[region][mode].notes = ['page 2'];
book = open();
assert.equal(book.stage('lantern'),undefined);
assert.ok(book.bind(region,mode,1));
assert.deepEqual(slot.stages,{ sky:'123', lantern:'456' });
assert.ok(open().turn('sky','321'));
assert.deepEqual(slot.stages,{ sky:'321', lantern:'456' });
assert.deepEqual(slot.bindings.index,{ district:region });
assert.deepEqual(slot.bindings.books[region][mode].notes,['page 2']);
assert.equal(open().binding(region,mode).log,'1');
assert.equal(open().binding(region,mode).best.length,4);
slot.bindings.v = 2;
assert.equal(open().bind(region,mode,1),false);
assert.equal(slot.bindings.v,2);
console.log('Bookbinding orders, flips, optimal hints, record recovery passed',starts.size,examined);
