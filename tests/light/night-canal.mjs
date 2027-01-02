import test from 'node:test';
import assert from 'node:assert/strict';
import { arrangement, observe, solutions } from '../../public/journey/light/night/canal/script.js';
import { stage, floor, passage, ceiling } from '../../public/journey/light/night/canal/passage.js';
import { watch, restoreWatch } from '../../public/journey/light/night/canal/watch.js';

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);

test('two horizontal water crossings restore the air angle for a level bottom mirror',()=>{
  const tide = arrangement(0,0).tides[0];
  for (let tilt=0;tilt<8;tilt++) {
    const ray = passage([4,tilt,0],tide,1.33);
    assert.ok(ray.dry && !ray.dry.reflected);
    near(ray.path[3].y,floor.y);
    near(Math.abs(ray.wet.theta),Math.abs(ray.dry.next));
    near(Math.abs(ray.dry.theta),Math.abs(ray.wet.next));
    near(Math.abs(ray.path[2].x-ray.path[3].x),Math.abs(ray.path[3].x-ray.path[4].x));
  }
});

test('the exit angle changes by twice the bed tilt inside the water',()=>{
  const board = arrangement(2,0);
  for (let pitch=-5;pitch<=5;pitch++) {
    const values = [4,4,pitch];
    const result = observe(board,values).reports[0];
    const {angle} = stage(values);
    near(result.dry.theta,-result.wet.next+2*angle*Math.PI/180);
  }
});

test('all sampled paths terminate within the frame with finite readings',()=>{
  const outcomes = new Set();
  const board = arrangement(3,0);
  for(let x=0;x<=10;x++) for(let a=0;a<=9;a++) for(let b=-5;b<=5;b++) {
    for(const report of observe(board,[x,a,b]).reports) {
      outcomes.add(report.reason);
      for(const p of report.path) {
        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
        assert.ok(p.x>=-1e-6 && p.x<=640.000001 && p.y>=ceiling-1e-6 && p.y<=410.000001);
      }
      if (report.reason==='trapped') {
        assert.equal(report.dry.reflected,true);
        assert.ok(Math.abs(report.dry.theta)>Math.asin(1/board.index));
      }
    }
  }
  assert.deepEqual([...outcomes].sort(),['edge','lantern','lit','miss','post','return','trapped']);
});

test('lighting one tide cannot launch a boat when the other tide misses',()=>{
  const board = arrangement(3,0);
  const justOne = solutions({...board,tides:[board.tides[0]]}).concat(
    solutions({...board,tides:[board.tides[1]]})).find(a=>!observe(board,a).complete);
  assert.ok(justOne);
  const game = watch(3,null,()=>{});
  for(let i=0;i<3;i++) {
    while(game.values[i]!==justOne[i]) assert.ok(game.act(1+2*i+Number(game.values[i]<justOne[i])));
  }
  assert.equal(game.report.reports.filter(r=>r.complete).length,1);
  assert.equal(game.act(7),false);
  assert.notEqual(game.hint(),7);
});

test('each motif in every scene solves after undo and reloading every operation',()=>{
  for(let level=0;level<4;level++) for(let motif=0;motif<2;motif++) {
    let draft=null;
    const save=data=>{draft=structuredClone(data);};
    let game = watch(level,null,save);
    assert.equal(game.act(7),false);
    assert.ok(game.act(0));
    assert.equal(game.board.motif,1);
    assert.ok(game.undo());
    assert.equal(game.board.motif,0);
    if(motif) game.act(0);
    assert.ok(solutions(game.board).length>0);
    assert.equal(game.report.complete,false);
    for(let n=0;n<80 && !game.sent;n++) {
      assert.ok(game.act(game.hint()));
      if (!game.sent) {
        assert.ok(draft && JSON.stringify(draft).length<16384);
        const loaded = watch(level,draft,save);
        assert.equal(loaded.protect,false);
        assert.deepEqual(loaded.values,game.values);
        assert.equal(loaded.board.motif,motif);
        game=loaded;
      }
    }
    assert.ok(game.report.complete && game.sent);
    assert.equal(game.hint(),null);
    assert.equal(game.act(7),false);
    assert.equal(game.restart(),false);
    assert.equal(draft,null);
  }
});

test('rolling checkpoints and undo stay bounded; invalid or future data stays protected',()=>{
  let draft;
  const game=watch(0,null,data=>{draft=data;});
  assert.equal(game.act(1),false);
  assert.equal(game.act(99),false);
  for(let i=0;i<127;i++) game.act(0);
  assert.equal(draft.steps.length,64);
  assert.ok(restoreWatch(0,draft));
  assert.ok(game.undo());
  assert.ok(restoreWatch(0,draft));
  for(const patch of [{v:4},{moves:-1},{level:2},{base:[0,9,2,0]},{extra:true},
    {steps:[3.5]},{steps:[1]},{steps:[7]},{steps:Array(65).fill(0)}]) {
    const bad={...draft,...patch};
    assert.equal(restoreWatch(0,bad),null);
    const session=watch(0,bad,()=>assert.fail('protected save replaced'));
    assert.ok(session.protect);
    session.act(0);
    session.restart();
  }
  game.restart();
  assert.equal(draft,null);
  assert.equal(game.moves,0);
});
