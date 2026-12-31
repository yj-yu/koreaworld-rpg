import assert from 'node:assert/strict';
import { pressOrder, pressChange } from '../public/journey/library-relay/press.js';
import { TURN_LIMIT } from '../public/journey/library-relay/signatures.js';
import { createJournal } from '../public/journey/library-relay/journal.js';
import { chapters } from '../public/journey/library-relay/editions.js';

const region = '대전';
for (const mode of chapters) {
  const job = pressOrder(region,mode);
  assert.equal(job.review('0'),null);
  assert.equal(job.review('1'.repeat(TURN_LIMIT+1)),null);
  let solution = '';
  while (!job.inspect(solution).done) solution += job.hint(solution).depth;
  assert.equal(job.review(solution).firstMiss,-1);
  assert.equal(pressChange(job,{log:solution},'retry'),null);

  // An extra round trip after the first choice preserves its progress.
  const detour = solution[0] + '11' + solution.slice(1);
  const replay = job.review(detour);
  assert.equal(replay.turns.reduce((n,t)=>n+t.extra,0),2);
  assert.equal(replay.minimum,solution.length);
  const row = {log:detour,best:solution};
  const next = pressChange(job,row,'retry');
  assert.deepEqual(next,{log:detour.slice(0,replay.firstMiss),best:solution});
  assert.ok(next.log.length >= 1);
  assert.equal(job.review(next.log).firstMiss,-1);
  assert.equal(pressChange(job,next,'retry'),null);
  assert.equal(row.log,detour);

  // Check the first recoverable prefix against independent forward hints.
  for (const length of [TURN_LIMIT-1,TURN_LIMIT]) {
    const log = '1'.repeat(length);
    const resume = pressChange(job,{log,best:solution},'recover');
    assert.ok(log.startsWith(resume.log));
    assert.equal(resume.best,solution);
    assert.equal(job.review(log).undo,length-resume.log.length);
    assert.equal(pressChange(job,resume,'recover'),null);
    for (let i=length; i>=resume.log.length; i--) {
      assert.equal(i+job.hint(log.slice(0,i)).remaining<=TURN_LIMIT,i===resume.log.length);
    }
  }
}

// Recover in a single write. A quota failure or stale tab cannot partially
// rewind the live stack. Preserve a finished book when starting a retry.
let data = {v:1,editions:{[region]:{found:1,edited:0}}};
let full = false;
const open = ()=>createJournal(()=>data,next=>{
  if (full) return false;
  data = next;
});
const mode = 'exchange', job = pressOrder(region,mode);
const book = open();
for (let i=0;i<TURN_LIMIT;i++) assert.ok(book.bind(region,mode,1));
const stale = open(), before = structuredClone(data);
full = true;
assert.equal(book.bind(region,mode,'recover'),false);
assert.deepEqual(data,before);
full = false;
assert.ok(book.bind(region,mode,'recover'));
assert.equal(stale.bind(region,mode,'recover'),false);
const resumed = open();
let hint;
while ((hint=job.hint(resumed.binding(region,mode).log))) assert.ok(resumed.bind(region,mode,hint.depth));
const {best} = resumed.binding(region,mode);
assert.equal(best.length,TURN_LIMIT);
assert.ok(resumed.bind(region,mode,'retry'));
assert.deepEqual(open().binding(region,mode),{log:'1',best});
console.log('Bookbinding replay, turn-limit recovery and retry passed');
