import test from 'node:test';
import assert from 'node:assert/strict';
import {situation} from '../../public/journey/thirty/people/session.js';
import {atSecond,journey,speeds} from '../../public/journey/thirty/people/journey.js';
import {
  challenge,observation,boundary,intervals,evaluate,experiment,differences
} from '../../public/journey/thirty/timing/window.js';

const expected = [
  [[16,18],[17,25]],
  [[0,18],[26,26]],
  [[25,25],[26,30]],
  [[23,37],[38,50]],
  [[16,20],[26,26]],
  [[9,20],[34,60]],
  [[19,28],[34,60]],
  [[1,1],[25,25]]
];

test('0 s and 30 s reproduce the original two departures at each walking speed',()=>{
  for (let i=0;i<8;i++) {
    const scene = situation(i);
    for (const pace of speeds) {
      for (let who=0;who<scene.people.length;who++) {
        assert.deepEqual(atSecond(scene,who,0,pace),journey(scene,who,false,pace));
        assert.deepEqual(atSecond(scene,who,30,pace),journey(scene,who,true,pace));
      }
    }
  }
});

test('the timing tool does not widen the boolean contract of narrative journeys',()=>{
  const scene = situation(0);
  assert.throws(()=>journey(scene,0,30),RangeError);
  for (const value of [NaN,true,-1,61,1.1,'2',null]) {
    assert.throws(()=>atSecond(scene,0,value),RangeError);
  }
  assert.throws(()=>atSecond(scene,-1,10),RangeError);
  assert.throws(()=>atSecond(scene,0,10,120),RangeError);
  assert.throws(()=>challenge(9,false),RangeError);
  assert.throws(()=>challenge(0,1),RangeError);
});

test('empty matches, isolated matches and separated stretches retain inclusive endpoints',()=>{
  assert.deepEqual(intervals([]),[]);
  assert.deepEqual(intervals([false,false]),[]);
  assert.deepEqual(intervals([true,false,true,true,false,true]),[
    {start:0,end:0},{start:2,end:3},{start:5,end:5}
  ]);
});

test('the shortest first connection is made exactly at departure, not one second later',()=>{
  const scene = situation(0);
  const now = atSecond(scene,1,15);
  const later = atSecond(scene,1,16);
  assert.equal(now.connection.ready,475);
  assert.equal(now.connection.leave,475);
  assert.equal(later.connection.ready,476);
  assert.equal(later.connection.leave,955);
  assert.equal(later.arrival-now.arrival,480);
});

test('early departures may be absorbed by a red light',()=>{
  const a = observation(situation(1),0,100);
  const b = observation(situation(1),18,100);
  const c = observation(situation(1),19,100);
  assert.equal(a.paths[1].alight,b.paths[1].alight);
  assert.equal(b.paths[1].alight,c.paths[1].alight);
  assert.deepEqual(differences(a,c,['met']),[]);
  assert.equal(differences(a,c,['red']).length,2);
});

test('identical outcomes in Chang can belong to two separate intervals',()=>{
  const first = challenge(5,false);
  const second = challenge(5,true);
  assert.deepEqual(first.spans,second.spans);
  assert.deepEqual(first.spans,[{start:9,end:20},{start:34,end:60}]);
  assert.equal(first.table[15].paths[0].missed,true);
  assert.equal(first.table[48].paths[0].missed,false);
  assert.equal(first.table[27].paths[0].met,true);
  assert.equal(evaluate(first,{start:9,end:60}).error,40);
});

for (const [i,pair] of expected.entries()) {
  test('evening '+(i+1)+' has exact witnesses, boundaries and a discoverable window',()=>{
    for (const hold of [false,true]) {
      const info = challenge(i,hold);
      const [start,end] = pair[Number(hold)];
      assert.deepEqual(info.target,{start,end});
      assert.ok(info.task.sample>=start && info.task.sample<=end);
      for (let n=start;n<=end;n++) assert.equal(info.checks[n].length,0);
      for (const side of ['start','end']) {
        const step = boundary(info,side);
        if (!step) {
          assert.equal(info.target[side],side==='start'?0:60);
          continue;
        }
        assert.equal(Math.abs(step.inside-step.outside),1);
        assert.ok(step.changes.length);
        for (const {field,before,after,who} of step.changes) {
          assert.ok(info.task.fields.includes(field));
          assert.notEqual(before,after);
          assert.equal(before,info.table[step.inside].values[who][field]);
          assert.equal(after,info.table[step.outside].values[who][field]);
        }
      }
      let saved;
      const restore = ()=>experiment(i,hold,saved,value=>{saved=value;});
      let game = restore();
      for (let n=0;n<65 && !game.result;n++) {
        assert.ok(game.apply());
        game = restore();
        assert.equal(game.locked,false);
      }
      assert.deepEqual(game.selection,{start,end});
      assert.equal(game.result.seconds,0);
      assert.ok(game.result.moves<=64);
    }
  });
}

test('checking the same answer repeatedly cannot accumulate extra errors',()=>{
  let draft;
  const game = experiment(0,false,null,value=>{draft=value;});
  assert.ok(game.verify());
  assert.equal(game.feedback.error,2);
  assert.equal(game.verify(),false);
  assert.equal(game.result,null);
  assert.equal(game.mark('end',16),false);
  assert.equal(game.mark('start',18),false);
  assert.equal(game.mark('unknown',0),false);
  assert.equal(game.probe(61),false);
  assert.ok(game.mark('end',18));
  assert.ok(game.verify());
  assert.deepEqual(game.feedback,{left:1,right:0,error:1,exact:false});
  assert.ok(game.mark('start',16));
  assert.ok(game.verify());
  assert.equal(game.result.seconds,3);
  assert.equal(game.state.attempts,3);
  assert.equal(game.mark('end',19),false);
  assert.equal(game.seek(-1),false);
  const resumed = experiment(0,false,draft,()=>{});
  assert.deepEqual(resumed.result,game.result);
  game.reset();
  assert.equal(game.feedback,null);
  assert.equal(game.state.total,0);
});

test('each error direction is independent and never cancels the other',()=>{
  const info = challenge(0,false);
  assert.deepEqual(evaluate(info,{start:15,end:17}),{left:-1,right:1,error:2,exact:false});
  assert.deepEqual(evaluate(info,{start:17,end:19}),{left:1,right:-1,error:2,exact:false});
  for (const s of [{start:0,end:0},{start:18,end:19},{start:1.5,end:18},{start:0,end:80}]) {
    assert.throws(()=>evaluate(info,s),RangeError);
  }
});

test('probes are retained when marks are undone or replaced',()=>{
  const game = experiment(0,false,null,()=>{});
  game.probe(18);
  game.probe(18);
  assert.deepEqual(game.state.seen,[17,18]);
  game.mark('start',10);
  game.mark('end',30);
  assert.ok(game.seek(-1));
  assert.deepEqual(game.selection,{start:10,end:17});
  assert.ok(game.seek(1));
  assert.equal(game.selection.end,30);
  game.seek(-1);
  game.mark('end',18);
  assert.equal(game.seek(1),false);
  assert.deepEqual(game.state.seen,[17,18]);
});

test('a large number of boundary changes retains a small usable draft',()=>{
  let draft;
  const game = experiment(0,false,null,d=>{draft=d;});
  for (let n=0;n<300;n++) game.mark('start',n%17);
  assert.equal(draft.history.length,80);
  assert.ok(JSON.stringify(draft).length<16384);
  const restored = experiment(0,false,draft,()=>{});
  assert.equal(restored.locked,false);
  assert.equal(restored.selection.start,299%17);
  assert.ok(restored.seek(-1));
});

test('foreign or invalid experiments cannot be submitted or saved',()=>{
  const valid = experiment(0,true,null,()=>{}).state;
  for (const delta of [
    {v:2},{cursor:-1},{seen:[1]},{seen:[22,22]},{level:1},{hold:false},
    {history:[null]},{history:[{start:25,end:30}]},{attempts:-1},{checked:true},
    {position:1},{total:1},{seen:[22,65]}
  ]) {
    const game = experiment(0,true,{...valid,...delta},()=>assert.fail('unsafe save'));
    assert.ok(game.locked);
    game.mark('start',17);
    game.mark('end',25);
    game.verify();
    assert.ok(game.feedback.exact);
    assert.equal(game.result,null);
  }
});
