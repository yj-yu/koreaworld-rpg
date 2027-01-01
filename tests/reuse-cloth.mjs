import assert from 'node:assert/strict';
import {complete,place,plan,request,turn} from '../public/journey/fair/reuse/cloth/pattern.js';
import {distance,seams,stitch,tailor,threaded} from '../public/journey/fair/reuse/cloth/thread.js';

function fill(board,pieces) {
  const steps = plan(board,pieces);
  assert.equal(steps.length,pieces.length);
  for (const {id,rotated,cell} of steps) {
    const before = board.cells.slice();
    const next = place(board,pieces,id,rotated,cell);
    assert.ok(next);
    assert.deepEqual(board.cells,before);
    assert.equal(place(next,pieces,id,rotated,cell),null);
    assert.equal(place(board,pieces,id,false,-1),null);
    const {w,h} = rotated?turn(pieces[id]):pieces[id];
    const changed = next.cells.flatMap((n,i)=>n!==before[i]?[i]:[]);
    assert.equal(changed.length,w*h);
    for (const index of changed) {
      assert.equal(before[index],-1);
      assert.equal(next.cells[index],id);
      assert.ok(index%board.width>=cell%board.width && index%board.width<cell%board.width+w);
      assert.ok(index>=cell && index<cell+h*board.width);
    }
    board=next;
  }
  assert.ok(complete(board));
  assert.deepEqual(plan(board,pieces),[]);
  for (const [index,id] of Object.entries(board.pins)) assert.equal(board.cells[index],id);
  return board;
}

// Count broken borders independently of the straight-line grouping.
function borders({width,cells}) {
  let sum=0;
  for (const [i,value] of cells.entries()) {
    if (i%width && cells[i-1]!==value) sum++;
    if (i>=width && cells[i-width]!==value) sum++;
  }
  return sum;
}

function brute(tip,remaining) {
  if (!remaining.length) return 0;
  let best=Infinity;
  for (const [id,[p,q]] of remaining.entries()) {
    const rest=remaining.filter((_,i)=>i!==id);
    best=Math.min(best,
      distance(tip,p)+brute(q,rest),
      distance(tip,q)+brute(p,rest));
  }
  return best;
}

function sew(layout,start,checkBest) {
  const strips=seams(layout);
  const route=tailor(strips);
  let thread=threaded(start);
  const total=route(thread).cost;
  if (checkBest) assert.equal(total,brute(start,strips));
  assert.equal(stitch(strips,thread,0,2),null);
  assert.equal(stitch(strips,thread,-1,0),null);
  while (thread.path.length<strips.length) {
    const {cost,id,side}=route(thread);
    assert.equal(thread.waste+cost,total);
    const joined=stitch(strips,thread,id,side);
    assert.equal(stitch(strips,joined,id,1-side),null);
    assert.equal(joined.path.length,thread.path.length+1);
    thread=joined;
  }
  assert.equal(thread.stitches,borders(layout));
  assert.equal(thread.waste,total);
  assert.deepEqual(route(thread),{cost:0});
}

const open={width:3,height:2,cells:Array(6).fill(-1),pins:{}};
const pieces=[{w:2,h:1},{w:2,h:2}];
assert.equal(place(open,pieces,0,false,2),null);
assert.equal(place(open,pieces,1,false,3),null);
assert.equal(place({...open,pins:{4:0}},pieces,1,false,0),null);
assert.equal(place({...open,pins:{4:0}},pieces,0,false,0),null);
assert.equal(plan(place(open,pieces,0,false,0),pieces),null);
assert.ok(plan(place(open,pieces,0,true,0),pieces));
assert.equal(plan({...open,cells:[-2,-1,-1,-1,-1,-1]},pieces),null);

let runs=0;
for (const seed of [0,1,256,0xFFFFFFFF]) {
  for(let month=1; month<=12; month++) {
    for(let level=1; level<=3; level++) {
      for(let kind=0; kind<3; kind++) {
        const job=request(seed,month,level,kind);
        const {blank,sheet,pieces,start}=job;
        assert.deepEqual(job,request(seed,month,level,kind));
        assert.equal(sheet.cells.filter(x=>x===-1).length,blank.cells.length);
        assert.ok(sheet.cells.includes(-2));
        assert.equal(Object.keys(blank.pins).length,level===1?1:2);
        fill(sheet,pieces);
        sew(fill(blank,pieces),start,seed===0 && month===1);
        runs++;
      }
    }
  }
}
console.log('Cloth patterns fitted and stitched',runs);
