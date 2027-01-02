import test from 'node:test';
import assert from 'node:assert/strict';
import { installation, light, matches, picture } from '../../public/journey/light/night/screen/installation.js';
import { lamp, pack, socket, swapKey, switchBrief, welcome } from '../../public/journey/light/night/screen/workshop.js';
import { replay, update } from '../../public/journey/light/color/journal.js';

function actions(stage) {
  const options=stage.motifs.flatMap((_,i)=>['t'+i+'-','t'+i+'+']);
  for(let a=0;a<stage.bulbs.length;a++) for(let b=a+1;b<stage.bulbs.length;b++) {
    if(Math.floor(a/2)!==Math.floor(b/2)) options.push(swapKey(a,b));
  }
  return options;
}

function solved(game,start) {
  const keys=game.solve(start);
  assert.ok(keys && keys.length<=30);
  let current=start;
  for(const key of keys) {
    assert.ok(!game.won(current));
    const snapshot=current.slice();
    const next=game.move(current,key);
    assert.ok(game.valid(next));
    assert.deepEqual(current,snapshot);
    current=next;
  }
  assert.ok(game.won(current));
  const {stage}=game;
  for(const lens of [null,...stage.views]) {
    assert.ok(matches(picture(stage,current,lens),stage.targets[lens]));
  }
  return current;
}

test('every commission is independent and guides solve through either lens and checkpoint state',()=>{
  for(let level=0;level<4;level++) {
    const left=installation(level,0),right=installation(level,1);
    assert.notDeepEqual(left.stage.targets,right.stage.targets);
    for(const game of [left,right]) {
      const {stage}=game;
      const {log}=switchBrief(level,game.mode);
      let journal=log;
      const keys=game.solve(stage.initial);
      assert.ok(keys.length>=2);
      for(let i=0;i<keys.length;i++) {
        const lens=[null,...stage.views][i%(1+stage.views.length)];
        const draft=pack(game,journal,lens);
        const resumed=welcome(level,JSON.parse(JSON.stringify(draft)));
        assert.equal(resumed.lens,lens);
        const state=replay(resumed.game,resumed.log);
        const path=game.solve(state);
        assert.equal(path.length,keys.length-i);
        const next=update(game,resumed.log,path[0]);
        assert.deepEqual(replay(game,update(game,next,'undo')),state);
        journal=next;
      }
      assert.ok(game.won(replay(game,journal)));
      assert.equal(welcome(level,pack(game,journal,0)),null);
      const expected=solved(game,stage.initial);
      assert.equal((game===left?right:left).won(expected),false);
      for(const key of actions(stage)) solved(game,game.move(stage.initial,key));
    }
  }
});

test('orthogonal lenses recover the full additive image, while a tilted lens disambiguates diagonals',()=>{
  for(let turn=0;turn<4;turn++) for(const name of ['R','G','B','Y','M','C','W']) {
    const bulb=[name,3];
    const clear=light(bulb,turn,null);
    for(const lens of [0,1]) {
      const a=light(bulb,turn,lens);
      const b=light(bulb,turn,lens+2);
      assert.deepEqual(a.map((n,i)=>n+b[i]),clear);
    }
  }
  assert.deepEqual(light(['W',1],0,0),[1,1,1]);
  assert.deepEqual(light(['W',3],0,0),[1,1,1]);
  assert.deepEqual(light(['W',1],0,1),[2,2,2]);
  assert.deepEqual(light(['W',3],0,1),[0,0,0]);
});

test('the same bulb takes the angle of its new frame without altering the other bulbs',()=>{
  const game=installation(0,0);
  const {stage}=game;
  const moved=game.move(stage.initial,swapKey(2,0));
  assert.equal(socket(2),'B1');
  assert.equal(lamp(stage,stage.initial,0,0).angle,0);
  assert.equal(lamp(stage,moved,2,0).name,'R');
  assert.equal(lamp(stage,moved,2,0).angle,2);
  assert.deepEqual(lamp(stage,moved,2,0).seen,[0,0,0]);
  assert.deepEqual(lamp(stage,moved,1,2),lamp(stage,stage.initial,1,2));
  assert.deepEqual(game.move(game.move(moved,'t1-'),'t1+'),moved);
});

test('guide length equals independent breadth-first distance on every two-panel setting',()=>{
  const game=installation(0,1);
  const keys=actions(game.stage);
  const queue=[game.stage.initial];
  const known=new Map([[queue[0].join(''),queue[0]]]);
  const solutions=[];
  for(const state of queue) {
    if(game.won(state)) solutions.push(state);
    for(const key of keys) {
      const next=game.move(state,key);
      const id=next.join('');
      if(!known.has(id)) {
        known.set(id,next);
        queue.push(next);
      }
    }
  }
  assert.equal(known.size,384);
  const distances=new Map(solutions.map(state=>[state.join(''),0]));
  for(const state of solutions) {
    const distance=distances.get(state.join(''));
    assert.equal(game.solve(state).length,distance);
    for(const key of keys) {
      const next=game.move(state,key);
      const id=next.join('');
      if(!distances.has(id)) {
        distances.set(id,distance+1);
        solutions.push(next);
      }
    }
  }
  assert.equal(distances.size,known.size);
});

test('defensive restore rejects crossed orders, forged redo and missing bulbs',()=>{
  const {game,log}=welcome(0,null);
  const draft=pack(game,log,0);
  for(const bad of [{v:2},{lens:1},{lens:42},{brief:1},{log:null},{log:{...log,steps:['s01']}}]) {
    assert.equal(welcome(0,{...draft,...bad}),null);
  }
  assert.equal(welcome(1,draft),null);
  assert.throws(()=>installation(0,3),RangeError);
  assert.throws(()=>installation(4,0),RangeError);
  for(const invalid of [null,[],Array(6),[0,0,2,3,0,1],[0,1,2,5,0,1],[0,1,2,3,4,5]]) {
    assert.equal(game.valid(invalid),false);
  }
  for(const bad of [null,['s02'],'s00','s01','s20','s47','t3+','t1','t0+\n']) {
    assert.equal(game.move(game.stage.initial,bad),null);
  }
});
