import assert from 'node:assert/strict';
import { playbill, repertory } from '../public/journey/fair/backstage/scripts.js';
import { compare, floorPlan, setStatus, swap, propHint } from '../public/journey/fair/backstage/set.js';
import { attempt, crossing, partner, pathFrom, nextMove } from '../public/journey/fair/backstage/blocking.js';
import { evidence, verdict } from '../public/journey/fair/backstage/testimony.js';
import { direct } from '../public/journey/fair/backstage/direct.js';

for (const {id} of repertory) for (const en of [false,true]) {
  const bill = playbill(id,en);
  assert.equal(bill.id,id);
  for (const text of [bill.title,bill.opening,bill.item,bill.motive,...bill.options,...bill.ends,...bill.props]) {
    assert.ok(text.length);
    assert.equal(/[가-힣]/.test(text),!en);
  }
  assert.equal(new Set(bill.props).size,6);
  assert.equal(new Set(bill.ends).size,2);
  assert.equal(new Set(bill.options).size,2);
}

// Exhaust the stage plots, also proving each displayed note is necessary.
function sets(plan) {
  const notes = plan.clues;
  const failedAlone = new Set();
  const solutions = [];
  function tryPlot(plot) {
    if (plot.length < plan.pieces.length) {
      for (const piece of plan.pieces) if (!plot.includes(piece)) tryPlot([...plot,piece]);
      return;
    }
    const mistakes = notes.filter(rule => !compare(rule,plot,plan.width));
    if (mistakes.length === 1) failedAlone.add(mistakes[0]);
    if (!mistakes.length) solutions.push(plot);
  }
  tryPlot([]);
  assert.deepEqual(solutions,[plan.target]);
  assert.equal(failedAlone.size,notes.length);
  assert.equal(setStatus(plan,[]),null);
  assert.equal(setStatus(plan,plan.start).complete,false);
  let plot=plan.start, turns=0;
  while (!setStatus(plan,plot).complete) {
    const [a,b] = propHint(plan,plot);
    assert.notEqual(a,b);
    const next = swap(plot,a,b);
    assert.deepEqual(swap(next,b,a),plot);
    assert.equal(swap(next,a,a),null);
    plot=next;
    assert.ok(++turns<plot.length);
  }
  assert.equal(propHint(plan,plot),null);
}

// Independent wavefront by absolute beat, without the periodic reduction
// in the game's solver. Test crossing edges as well as occupied squares.
function shortest(plan) {
  const w = plan.width;
  const goals = plan.marks;
  let current = new Set([plan.start.at]);
  const cells = w*5;
  const hazards = new Set();
  for (let time=0;time<=plan.limit;time++) {
    const future = new Set();
    const now = partner(plan,time), next = partner(plan,time+1);
    assert.equal(Math.abs(next-now),1);
    for (const code of current) {
      const cell = code%cells;
      const index = Math.floor(code/cells);
      if (index === goals.length) return {time,hazards};
      const state = {index,at:cell,beat:time};
      const adjacent = {up:cell-w,down:cell+w,right:cell+1,left:cell-1,hold:cell};
      for (const [move,target] of Object.entries(adjacent)) {
        let risk;
        if (target<0 || target>=cells || Math.abs(target%w-cell%w)>1) risk='edge';
        else if (plan.blocks.includes(target)) risk='prop';
        else if (target===next) risk='collision';
        else if (target===now && cell===next) risk='cross';
        const step = attempt(plan,state,move);
        if (risk) {
          hazards.add(risk);
          assert.equal(step.error,risk);
          continue;
        }
        const passed = index+Number(target===goals[index]);
        assert.deepEqual(step,{index:passed,at:target,beat:time+1});
        future.add(target+passed*cells);
      }
    }
    current=future;
  }
  assert.fail('No route through the theatre');
}

function playback(plan) {
  let state=plan.start;
  assert.ok(plan.ideal.length<=plan.limit);
  for (const move of plan.ideal) {
    const next=attempt(plan,state,move);
    assert.equal(next.error,undefined);
    state=next;
  }
  assert.equal(state.index,plan.marks.length);
  assert.deepEqual(pathFrom(plan,state),[]);
  assert.equal(attempt(plan,state,'hold').error,'finished');
  assert.equal(nextMove(plan,{...plan.start,beat:plan.limit}),'undo');
}

function tryWitnesses(notes) {
  const pairs=[];
  assert.equal(new Set(notes.people.map(p=>p.look.join())).size,notes.people.length);
  for (const person of notes.people) {
    const errors = [];
    notes.said.forEach((bit,i) => {
      if (person.look[i]!==bit) errors.push(i);
    });
    for (const i of notes.said.keys()) {
      const answer=verdict(notes,person.role,i);
      assert.deepEqual(answer.mismatch,errors);
      assert.equal(answer.correct,errors.length===1 && errors.includes(i));
      if (answer.correct) pairs.push([person.role,i]);
    }
  }
  assert.deepEqual(pairs,[[notes.answer,notes.mistaken]]);
  assert.equal(verdict(notes,-1,0),null);
  assert.equal(verdict(notes,notes.answer,notes.said.length),null);
}

const risks = new Set();
let exercised=0;
for (let n=0;n<24;n++) for (const level of [1,2,3]) for (const side of [0,1]) {
  const seed=Math.imul(n,0x49b19b3)>>>0;
  const plan=floorPlan(seed,level,side);
  assert.deepEqual(floorPlan(seed,level,side),plan);
  sets(plan);
  const route=crossing(seed,level,side,plan.target);
  if (n<3) {
    const oracle=shortest(route);
    assert.equal(oracle.time,route.ideal.length);
    for (const risk of oracle.hazards) risks.add(risk);
  }
  playback(route);
  const book=evidence(seed,level,side,route.choices);
  tryWitnesses(book);
  exercised++;
}
assert.deepEqual([...risks].sort(),['collision','cross','edge','prop']);

// A stalled session can recover from exhaustion with an undo hint,
// then replay the evidence and select either ending before closing.
for (const side of [0,1]) for (const level of [1,2,3]) {
  const game=direct(193,level);
  assert.equal(game.command('next'),false);
  assert.equal(game.command('perspective',-1),false);
  assert.equal(game.command('perspective',side),true);
  assert.ok(game.command('next'));
  assert.equal(game.command('place',99),false);
  while (!game.view().ready) assert.ok(game.command('apply'));
  assert.ok(game.command('next'));
  assert.equal(game.command('walk','jump'),false);
  const {route}=game.view();
  for(let n=0;n<route.limit;n++) assert.ok(game.command('walk','hold'));
  assert.equal(game.command('walk','hold'),false);
  assert.equal(game.hint().move,'undo');
  assert.ok(game.command('apply'));
  assert.equal(game.view().marks.beat,route.limit-1);
  assert.ok(game.command('reset'));
  for(const move of route.ideal) assert.ok(game.command('walk',move));
  assert.ok(game.command('next'));
  const {notes} = game.view();
  assert.ok(game.command('role',notes.answer));
  assert.ok(game.command('witness',(notes.mistaken+1)%notes.said.length));
  assert.ok(game.command('check'));
  assert.equal(game.command('next'),false);
  assert.ok(game.command('witness',notes.mistaken));
  assert.ok(game.command('check'));
  assert.ok(game.command('next'));
  assert.equal(game.command('next'),false);
  for(const option of [1,0]) assert.ok(game.command('ending',option));
  assert.equal(game.view().stars,2);
  assert.ok(game.command('next'));
  assert.equal(game.command('next'),false);
  assert.equal(game.command('apply'),false);
}
console.log('Community theatre plots, blocking and witness cases',exercised);
