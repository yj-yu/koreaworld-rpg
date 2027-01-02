import test from 'node:test';
import assert from 'node:assert/strict';
import { bench, fresh, replay, restoreLog, update, windowSize } from '../../public/journey/light/color/bench.js';
import { displayLevel, paint } from '../../public/journey/light/color/spectra.js';
import { glasses, transmit } from '../../public/journey/light/color/filters.js';
import { layout } from '../../public/journey/light/color/filter-view.js';
import { rotate, expose } from '../../public/journey/light/color/projector.js';

function run(game,start) {
  const keys=game.solve(start);
  assert.ok(keys.length<=80);
  let current=start;
  for (const key of keys) {
    assert.equal(game.won(current),false);
    const old=current.slice();
    const next=game.move(current,key);
    assert.deepEqual(old,current);
    assert.equal(game.valid(next),true);
    assert.notDeepEqual(old,next);
    current=next;
  }
  assert.equal(game.won(current),true);
  assert.deepEqual(game.output(current),game.stage.goal);
  assert.deepEqual(game.solve(current),[]);
  return keys;
}

for (let mode=0;mode<3;mode++) {
  test(['mix','filters','slides'][mode]+' solve all cues including off-path moves and draft replay',()=>{
    for(let level=0;level<8;level++) {
      const game=bench(mode,level);
      const start=game.stage.initial;
      assert.ok(game.valid(start));
      assert.equal(game.won(start),false);
      const route=run(game,start);
      assert.ok(route.length>=2);
      let log=fresh(game);
      for(const key of route) {
        const copy=JSON.parse(JSON.stringify(log));
        assert.deepEqual(restoreLog(game,copy),log);
        const next=update(game,log,key);
        assert.deepEqual(replay(game,update(game,next,'undo')),replay(game,log));
        log=next;
      }
      assert.equal(restoreLog(game,log),null);
      const options=mode===1?['01','02','12']:start.flatMap((_,i)=>[i+'+',i+'-']);
      for(const key of options) {
        const state=game.move(start,key);
        if (state) run(game,state);
      }
      for(const key of [null,undefined,1,['0+'],'+0','99','0+\n','00','10','9-','1x']) {
        assert.equal(game.move(start,key),null);
      }
      for(const invalid of [null,[],Array(start.length),[...start,1],['1',...start.slice(1)]]) {
        assert.equal(game.valid(invalid),false);
      }
    }
  });
}

test('linear channels stay additive before monitor transfer and obey available power',()=>{
  assert.equal(displayLevel(.5),188);
  assert.equal(paint([-1,2,4],4),'rgb(0,188,255)');
  const game=bench(0,4);
  const state=game.stage.initial;
  assert.deepEqual(game.output(state),[2,4,4]);
  assert.equal(game.move(state,'0+'),null);
  assert.deepEqual(game.output(game.move(game.move(state,'2-'),'0+')),[4,5,3]);
  assert.equal(game.move([0,0,0,0],'0-'),null);
});

test('filters multiply transmission, commute in series, preserve black and expose readable paths',()=>{
  for(const f of glasses) for(const g of glasses) {
    const rgb=[8,4,0];
    const a=transmit(transmit(rgb,f),g);
    assert.deepEqual(a,transmit(transmit(rgb,g),f));
    assert.ok(a.every((v,i)=>v>=0 && v<=rgb[i]));
  }
  assert.deepEqual(transmit(transmit([8,8,8],glasses[3]),glasses[6]),[2,4,4]);
  for(let level=0;level<8;level++) {
    const {stage}=bench(1,level);
    const points=layout(stage);
    points.forEach(({x,y},i)=>{
      assert.ok(Number.isFinite(x)&&Number.isFinite(y));
      if(stage.parents[i]>=0) assert.ok(x>points[stage.parents[i]].x);
      for(const p of points.slice(0,i)) assert.ok(x!==p.x||Math.abs(y-p.y)>=25);
    });
  }
});

test('rotation precedes translation, crop discards rather than wraps, shared rails move in lockstep',()=>{
  assert.deepEqual(rotate(1,2,-1),[2,-1]);
  assert.deepEqual(rotate(3,1,4),[3,1]);
  assert.deepEqual(expose([[1,0],[0,-3]],[1,2,-1]),[26]);
  const game=bench(2,7);
  const next=game.move(game.stage.initial,'7+');
  assert.deepEqual([next[1],next[4],next[7]],[-1,-1,-1]);
  next[4]=1;
  assert.equal(game.valid(next),false);
  const first=bench(2,0);
  assert.equal(first.move(first.stage.initial,'3+'),null);
});

test('redo validation and bounded journal after long exploration',()=>{
  const game=bench(0,0);
  let log=fresh(game);
  for(let i=0;i<555;i++) log=update(game,log,i%2?'0+':'0-');
  assert.ok(log.steps.length<=windowSize);
  assert.equal(log.offset+log.cursor,555);
  assert.deepEqual(replay(game,restoreLog(game,log)),[2,0,1]);
  const prev=update(game,log,'undo');
  assert.deepEqual(update(game,prev,'redo'),log);
  const fork=update(game,prev,'2+');
  assert.equal(update(game,fork,'redo'),fork);
  const broken={...prev,steps:[...prev.steps.slice(0,-1),'9-']};
  assert.equal(restoreLog(game,broken),null);
  for(const bad of [{v:2},{mode:2},{offset:-1},{cursor:555},{steps:Array(129).fill('0-')},{base:[0,0,0]}]) {
    assert.equal(restoreLog(game,{...fresh(game),...bad}),null);
  }
  assert.throws(()=>bench(3,0),RangeError);
  assert.throws(()=>bench(0,8),RangeError);
});
