import assert from 'node:assert/strict';
import { company, audition, fits, orderOf } from '../public/journey/fair/stage/company.js';
import { rainPlan, inspectRain, shelterHint } from '../public/journey/fair/stage/rain.js';
import { cueSheet, inspectCues } from '../public/journey/fair/stage/cues.js';
import { trace, lightPlan, lightHint } from '../public/journey/fair/stage/lights.js';
import { produce } from '../public/journey/fair/stage/play.js';

for (const lang of ['ko','en','storyKo','storyEn']) {
  const texts = company.map(c => c[lang]);
  assert.equal(texts.length,new Set(texts).size);
  for (const text of texts) assert.equal(/[가-힣]/.test(text),['ko','storyKo'].includes(lang));
}

function bookingOracle(plan) {
  const answers = [];
  for (let mask=0;mask<2**plan.pool.length;mask++) {
    const cast = plan.pool.filter((_,i) => mask & (1<<i));
    if (cast.length !== plan.count) continue;
    const people = cast.reduce((sum,id) => sum + company[id].people,0);
    const mins = cast.reduce((sum,id) => sum + company[id].minutes,0);
    if (people === plan.people && mins === plan.minutes) answers.push(cast.join());
  }
  assert.deepEqual(plan.solutions.map(line => line.join()).sort(),answers.sort());
  assert.ok(answers.length);
  assert.equal(fits(plan,Array(plan.count).fill(plan.pool[0])),false);
  for (const ids of plan.solutions) assert.ok(fits(plan,ids.slice().reverse()));
}

function roofOracle(plan) {
  const solutions = [];
  const {lanes,size,vents,bays} = plan;
  function valid(layout) {
    const coverage = new Set();
    for (const [i,start] of layout.entries()) {
      const {vertical,line,span} = lanes[i];
      for (let p=start;p<start+span;p++) {
        const cell = vertical ? p*size+line : line*size+p;
        if (vents.includes(cell) || coverage.has(cell)) return false;
        coverage.add(cell);
      }
    }
    return bays.every(b => coverage.has(b.cell));
  }
  function walk(layout) {
    if (layout.length !== lanes.length) {
      for (let i=0;i+lanes[layout.length].span<=size;i++) walk([...layout,i]);
      return;
    }
    const solved = valid(layout);
    if (solved) solutions.push(layout.join());
    const before = inspectRain(plan,layout);
    assert.equal(before.clear,solved);
    if (!solved) {
      const hint = shelterHint(plan,layout);
      const after = layout.slice();
      after[hint.lane] = hint.offset;
      const distance = state => Math.min(...plan.solutions.map(line =>
        line.reduce((n,pos,j) => n+Number(pos !== state[j]),0)));
      assert.equal(distance(after)+1,distance(layout));
    }
  }
  walk([]);
  assert.deepEqual(plan.solutions.map(line => line.join()).sort(),solutions.sort());
  assert.ok(solutions.length);
  assert.equal(inspectRain(plan,plan.initial).clear,false);
  assert.equal(inspectRain(plan,[NaN,...plan.initial.slice(1)]),null);
  assert.equal(inspectRain(plan,[size,...plan.initial.slice(1)]),null);
}

function cuesOracle(ids,plan) {
  const solutions = [];
  function arrange(queue,left,minutes) {
    if (!left.length) {
      const ordered = !plan.linked || queue.indexOf(plan.first)<queue.indexOf(plan.last);
      assert.equal(inspectCues(plan,queue).clear,ordered && minutes <= plan.deadline);
      if (ordered) solutions.push({queue,minutes});
      return;
    }
    for (const id of left) {
      const previous = company[queue.at(-1)], act = company[id];
      const reset = !previous ? 0 : Number(act.wing === previous.wing) + 2*Number(act.prop !== previous.prop);
      arrange([...queue,id],left.filter(v => v !== id),minutes+reset+act.minutes);
    }
  }
  arrange([],ids,0);
  assert.equal(Math.min(...solutions.map(s => s.minutes)),plan.deadline);
  const paths = solutions.filter(s => s.minutes === plan.deadline).map(s => s.queue.join());
  assert.deepEqual(plan.fastest.map(seq => seq.join()).sort(),paths.sort());
  assert.equal(inspectCues(plan,[ids[0],ids[0]]),null);
  assert.equal(inspectCues(plan,[-1]),null);
}

function boardOracle(plan) {
  const {size,start,flags,mirrors} = plan;
  const cells = flags.map(f => f.cell).concat(mirrors);
  assert.equal(new Set(cells).size,cells.length);
  assert.ok(cells.every(i => i >= 0 && i < size*size));
  const answers = [];
  for (let mask=0;mask<2**mirrors.length;mask++) {
    const tilts = mirrors.map((_,i) => !!(mask & (1<<i)));
    let x=0, y=start, dx=1, dy=0, limit=4*size*size;
    const visited = [];
    while (x>=0 && y>=0 && x<size && y<size && --limit>0) {
      const cell = y*size+x;
      const flag = flags.find(f => f.cell === cell);
      if (flag) visited.push(flag.id);
      const mirror = mirrors.indexOf(cell);
      if (mirror >= 0) [dx,dy] = tilts[mirror] ? [dy,dx] : [-dy,-dx];
      x+=dx;
      y+=dy;
    }
    assert.ok(limit>0);
    const clear = x === plan.goal && y === size && visited.join() === flags.map(f => f.id).join();
    if (clear) answers.push(mask);
    assert.equal(trace(plan,tilts).clear,clear);
  }
  assert.ok(answers.length);
  assert.equal(trace(plan,plan.initial).clear,false);
  assert.equal(trace(plan,[null,...plan.initial.slice(1)]),null);
  const state = plan.initial.slice();
  for (let n=0;n<mirrors.length;n++) {
    const hint = lightHint(plan,state);
    if (!hint) break;
    assert.ok(trace(plan,state).route.some(p => p.index === hint.index));
    state[hint.index] = !state[hint.index];
  }
  assert.equal(trace(plan,state).clear,true);
}

let productions=0;
for (let level=1;level<=3;level++) for (let n=0;n<65;n++) {
  const seed = n===64 ? 0xffffffff : Math.imul(n,2654435769)>>>0;
  const plan = audition(seed,level);
  assert.deepEqual(audition(seed,level),plan);
  if (n<10) bookingOracle(plan);
  for (const ids of plan.solutions) {
    const lineup = ids.slice().sort((a,b) => a-b);
    const roof = rainPlan(lineup,seed,level);
    const cue = cueSheet(lineup,seed,level);
    const board = lightPlan(cue.fastest[0],seed,level);
    if (n<6) {
      roofOracle(roof);
      cuesOracle(lineup,cue);
      boardOracle(board);
    }
    const g = produce(seed,level);
    assert.equal(g.move('0'),false);
    assert.equal(g.advance(),false);
    assert.equal(g.move(-1),false);
    for (const id of orderOf(ids,seed)) assert.ok(g.move(id));
    assert.ok(g.advance());
    assert.deepEqual(g.view().plan,roof);
    assert.equal(g.undo(),false);
    assert.equal(g.move(0,Infinity),false);
    for (const [i,at] of roof.solutions[0].entries()) {
      if (g.view().data[i] !== at) assert.ok(g.move(i,at));
    }
    assert.ok(g.advance());
    assert.deepEqual(g.view().plan,cue);
    for (const id of cue.fastest[0]) assert.ok(g.move(id));
    assert.ok(g.advance());
    assert.deepEqual(g.view().plan.flags.map(f => f.id),cue.fastest[0]);
    let remaining = 8;
    while (!g.advance()) {
      assert.ok(--remaining >= 0);
      assert.ok(g.move(g.hint().index));
    }
    assert.equal(g.view().stars,3);
    assert.equal(g.advance(),false);
    assert.equal(g.move(0),false);
    assert.equal(g.undo(),false);
    assert.equal(g.reset(),false);
    productions++;
  }
}

assert.throws(() => produce(123,0),RangeError);
console.log('Four-stage productions and independent puzzle oracles',productions);
