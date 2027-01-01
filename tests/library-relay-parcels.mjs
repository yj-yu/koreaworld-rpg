import assert from 'node:assert/strict';
import { investigations,lastCar,dossier,clueText } from '../public/journey/library-relay/parcels.js';
import { validDraft,place,examine,possibilities,deductions } from '../public/journey/library-relay/parcel-logic.js';
import { createJournal } from '../public/journey/library-relay/journal.js';
import { chapters } from '../public/journey/library-relay/editions.js';
import { pressOrder } from '../public/journey/library-relay/press.js';
import { postcards } from '../public/journey/library-relay/postcards.js';
import { stage,shift,direction } from '../public/journey/library-relay/theater.js';
import { dispatch } from '../public/journey/library-relay/dispatch.js';
import { startRun } from '../public/journey/library-relay/run.js';

function permutations(items) {
  if (!items.length) return [''];
  return items.flatMap(ch=>permutations(items.filter(v=>v!==ch)).map(rest=>ch+rest));
}

// Pair sender and contents by row and check every relation without using
// the game's lookup, the game's pruning, or any stored answer.
function verify(n,row,[kind,a,b]) {
  const order = [];
  for (let i=0;i<n;i++) {
    order[+row[i]] = i;
    order[n+Number(row[n+i])] = i;
  }
  const delta = order[b]-order[a];
  if (kind==='beside') return delta===1 || delta===-1;
  if (kind==='gap') return delta===2 || delta===-2;
  if (kind==='next') return delta===1;
  if (kind==='before') return delta>0;
  if (kind==='away') return order[a]!==b;
  if (kind==='apart') return delta!==0;
  throw Error(kind);
}

const answers = new Map();
let alternatives = 0;
for (const chapter of [...investigations,lastCar]) {
  const n = chapter.readers.length;
  const blank = '.'.repeat(2*n);
  const columns = permutations([...Array(n).keys()]);
  const all = columns.flatMap(a=>columns.map(b=>a+b));
  alternatives += all.length;
  const {clues} = chapter;
  assert.equal(new Set(chapter.objects.map(x=>x[0])).size,n);
  for (const clue of clues) {
    assert.match(clueText(chapter,clue,false),/[가-힣]/);
    assert.doesNotMatch(clueText(chapter,clue,true),/[가-힣]/);
    assert.equal(examine(n,blank,clue),null);
  }
  const valid = all.filter(row=>clues.every(c=>verify(n,row,c)));
  assert.equal(valid.length,1);
  answers.set(chapter.id,valid[0]);
  assert.deepEqual(possibilities(n,blank,clues),valid);
  for (let i=0;i<clues.length;i++) {
    const partial = clues.filter((_,j)=>j!==i);
    const eligible = all.filter(row=>partial.every(c=>verify(n,row,c)));
    assert.ok(eligible.length>1,'every clue must carry information');
    assert.deepEqual(possibilities(n,blank,partial),eligible);
    const result = deductions(n,blank,partial);
    assert.equal(result.count,eligible.length);
    for (let slot=0;slot<blank.length;slot++) {
      const common = new Set(eligible.map(s=>s[slot]));
      const inferred = result.forced.find(entry=>entry.slot===slot);
      assert.equal(!!inferred,common.size===1);
      if (inferred) assert.ok(common.has(String(inferred.value)));
    }
  }
  for (const draft of all) {
    assert.ok(validDraft(n,draft));
    for (const rule of clues) assert.equal(examine(n,draft,rule),verify(n,draft,rule));
  }
  const wrong = place(n,valid[0],0,Number(valid[0][1]));
  assert.equal(place(n,wrong,1,Number(valid[0][1])),valid[0]);
  const conflict = deductions(n,wrong,clues);
  assert.equal(conflict.count,0);
  assert.equal(conflict.conflict.length,1);
  assert.ok(conflict.conflict[0]<2);
  const subset = all.filter((_,i)=>i%Math.ceil(all.length/8)===0);
  for (const row of subset) {
    const partial = row.slice(0,n)+'.'.repeat(n);
    for (const [slot,value] of [...row].entries()) {
      const moved = place(n,partial,slot,Number(value));
      assert.ok(validDraft(n,moved));
      assert.equal(moved[slot],value);
    }
  }
}
for (const value of ['.',true,{},null,'0120123','...111','333...','00.210','0 1...'])
  assert.equal(validDraft(3,value),false);
assert.equal(place(3,'......',-1,1),null);
assert.equal(place(3,'......',6,2),null);
assert.equal(place(3,'......',1,3),null);
assert.equal(place(3,'1..1..',0,-1),'...1..');
assert.equal(deductions(3,'......',[]).forced.length,0);
assert.equal(deductions(3,'......',[]).count,36);

let data = null;
let fail = false;
const reload = ()=>createJournal(()=>data,value=>{
  if (fail) return false;
  data=value;
});
let journal = reload();
assert.ok(dossier(journal).every(file=>!file.ready && !file.known.length));
assert.equal(journal.fileManifest('other','......'),false);
assert.equal(journal.fileManifest('sky','.....0....'),false);
assert.equal(journal.fileManifest('final','012012'),false);
assert.equal(journal.manifest('constructor'),null);
const sleeping = reload();
assert.ok(journal.fileManifest('sky','1.....'));
assert.equal(sleeping.fileManifest('sky','2.....'),false);
fail=true;
assert.equal(journal.fileManifest('sky','0.....'),false);
assert.equal(journal.manifest('sky'),'1.....');
fail=false;
for (const [id,row] of answers) assert.ok(journal.fileManifest(id,row));
assert.ok(dossier(journal).every(file=>!file.solved),'guessed registers cannot unlock chapters');

// Build real prerequisite records using the existing journal operations.
const rows = [{name:'A',x:20,z:5},{name:'B',x:400,z:23}];
const route = dispatch(rows,rows[0],'exchange');
assert.ok(journal.save('대전',route,startRun()));
const active = journal.active();
let collected = 0;
for (const chapter of investigations) {
  const file = ()=>dossier(journal).find(f=>f.chapter===chapter);
  const {show} = chapter;
  for (const [region,mode] of show.acts) {
    data.editions[region] = {found:1<<chapters.indexOf(mode),edited:0};
    journal=reload();
  }
  assert.equal(file().known.length,3);
  const [region,mode] = show.acts[0];
  const press = pressOrder(region,mode);
  let hint;
  while ((hint=press.hint(journal.binding(region,mode).log)))
    assert.ok(journal.bind(region,mode,hint.depth));
  assert.equal(file().tasks[3].kind,'card');
  const puzzle = postcards[region][0].puzzle;
  let board=puzzle.blank;
  while (!puzzle.inspect(board).done) board=puzzle.apply(board);
  assert.ok(journal.stamp(region,0,board));
  assert.equal(file().known.length,4);
  let pos=[0,0,0];
  while (!stage(show,pos).complete) {
    const {actor,delta}=direction(show,pos);
    pos=shift(pos,actor,delta);
  }
  assert.ok(journal.turn(chapter.id,pos.join('')));
  journal=reload();
  assert.equal(file().solved,true);
  collected++;
  assert.equal(dossier(journal).at(-1).known.length,collected*2);
  assert.deepEqual(journal.active(),active);
}
assert.ok(dossier(journal).every(file=>file.solved));
assert.ok(journal.discard());
assert.ok(dossier(reload()).at(-1).solved);
data.mail.drafts.sky='000111';
assert.equal(reload().manifest('sky'),null);
assert.equal(dossier(reload()).at(-1).solved,false);
data.mail.drafts.future='.....';
assert.equal(reload().fileManifest('sky','......'),false);
delete data.mail.drafts.future;
data.mail.v=2;
assert.equal(reload().fileManifest('sky','......'),false);
console.log('Parcel register uniqueness, clue necessity, saved progress and finale passed',alternatives);
