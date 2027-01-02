import test from 'node:test';
import assert from 'node:assert/strict';
import {projectile,strip,sample,sweep} from '../../public/journey/light/motion/physics.js';
import {table,correct,resume,update,next,valid} from '../../public/journey/light/motion/session.js';
import {edit,reel,ticket,unroll,validFilm,frames} from '../../public/journey/light/motion/drum.js';

test('a bounce is continuous at contact and loses vertical speed according to restitution',()=>{
  const b=projectile(1,3,0.7);
  assert.ok(b.impact>0 && b.end>b.impact);
  assert.ok(b.at(b.impact).y<1e-7);
  assert.ok(b.at(b.end).y<1e-7);
  assert.ok(Math.abs(b.at(b.impact).vy+0.7*b.at(b.impact-1e-8).vy)<1e-6);
  assert.equal(b.at(0).x,0);
  for(let i=0;i<=100;i++) {
    const point=b.at(i*b.end/100);
    assert.ok(point.y>=0 && point.y<=b.apex+1e-8);
  }
});

test('the ordered frame strips have equal time and horizontal spacing',()=>{
  for(let i=0;i<8;i++) {
    const s=strip(i);
    const ordered=s.solution.map(id=>s.frames[id]);
    assert.equal(ordered.length,new Set(s.solution).size);
    for(let j=1;j<ordered.length;j++) {
      const previous=ordered[j-1],current=ordered[j];
      assert.ok(current.x>previous.x);
      assert.ok(Math.abs(current.time-previous.time-s.flight.end/(s.count-1))<1e-8);
      assert.ok(Math.abs(current.x-previous.x-2*s.flight.end/(s.count-1))<1e-8);
    }
  }
});

test('spokes can appear stationary, appear reversed or have no unique direction',()=>{
  assert.equal(sample(6,100,10).apparent,0);
  assert.equal(sample(6,50,10).apparent,null);
  assert.ok(Math.abs(sample(6,90,10).apparent+10)<1e-7);
  assert.ok(Math.abs(sample(6,110,10).apparent-10)<1e-7);
  for(const count of [4,6,8,12]) for(const rpm of [15,35,70,110]) {
    const first=sample(count,rpm,10);
    const whole=sample(count,rpm+600/count,10);
    assert.ok(Math.abs(first.shift-whole.shift)<1e-7);
  }
});

test('the point source returns to the same place each cycle',()=>{
  for(let i=0;i<8;i++) {
    const {at}=sweep(i);
    for(const n of [0,0.5,3,8,9.25]) {
      assert.ok(Math.abs(at(n).x-at(n+24).x)<1e-8);
      assert.ok(Math.abs(at(n).y-at(n+24).y)<1e-8);
    }
  }
});

function solve(board,state) {
  for(let i=0;i<12&&!correct(board,state.p);i++) {
    const action=next(board,state.p);
    assert.ok(action);
    const changed=update(board,state,action);
    assert.notEqual(state,changed);
    assert.deepEqual(update(board,changed,{key:'undo'}),state);
    state=resume(board,JSON.parse(JSON.stringify({...changed,level:board.level,mode:board.mode,version:1})));
    assert.deepEqual(state,changed);
  }
  assert.ok(correct(board,state.p));
  assert.equal(next(board,state.p),null);
}

for(const [mode,name] of ['film','wheel','trail'].entries()) {
  test('every '+name+' scene can recover from an incorrect initial choice',()=>{
    for(let level=0;level<8;level++) {
      const b=table(mode,level);
      const state=resume(b,null);
      assert.equal(correct(b,state.p),false);
      if(mode===0) {
        const bad=update(b,state,{key:'pick',value:b.model.solution.at(-1)});
        assert.equal(next(b,bad.p).key,'cut');
        assert.equal(update(b,bad,{key:'pick',value:bad.p.frames[0]}),bad);
        solve(b,bad);
      } else if(mode===1) {
        for(const {fps,rpm} of b.model.table) solve(b,{...state,p:{fps,rpm}});
      } else {
        for(const open of [0,7,15,23]) for(const close of [open+1,24]) {
          solve(b,{...state,p:{open,close}});
        }
      }
    }
  });
}

test('invalid frame, motor and shutter combinations never resume',()=>{
  const cases=[[0,{frames:[1,1]}],[0,{frames:[-1]}],[1,{fps:0,rpm:100}],[2,{open:11,close:11}]];
  for(const [mode,p] of cases) {
    const b=table(mode,0);
    assert.equal(valid(b,p),false);
    const bad={version:1,level:0,mode,p,moves:0,history:[]};
    assert.deepEqual(resume(b,bad),resume(b,null));
    assert.deepEqual(resume(b,{...bad,p:b.start,moves:1,history:[p]}),resume(b,null));
  }
});

test('a drum design round trips through plain text with no active controls',()=>{
  for(let i=0;i<3;i++) {
    const film=reel(i);
    const code=ticket(film);
    assert.equal(validFilm(film),true);
    assert.deepEqual(unroll(code),film);
    assert.notEqual(unroll(code),film);
    assert.equal(unroll(code.replace('DR1','DR2')),null);
    assert.equal(unroll(code.slice(0,-2)),null);
    assert.equal(unroll(code.slice(0,4)+'zz'+code.slice(6)),null);
  }
  assert.equal(unroll({}),null);
  assert.equal(unroll('x'.repeat(1000)),null);
  assert.throws(()=>ticket(new Array(frames)));
});

test('fill crosses frame twelve while interpolating the short angle',()=>{
  const base=reel();
  base[10][0]={x:3,y:5,a:7};
  base[2][0]={x:11,y:1,a:1};
  const result=edit(base,10,0,{kind:'fill',end:2});
  assert.deepEqual(result[0][0],{x:7,y:3,a:0});
  assert.deepEqual(result[10],base[10]);
  assert.deepEqual(result[2],base[2]);
  assert.equal(result[0][1],base[0][1]);
  assert.equal(result[5],base[5]);
  assert.equal(edit(base,10,0,{kind:'fill',end:10}),base);
});

test('mirror and reverse are involutions and rotation closes in eight steps',()=>{
  const base=reel(2);
  for(const kind of ['mirror','reverse']) {
    const one=edit(base,0,2,{kind});
    assert.deepEqual(edit(one,0,2,{kind}),base);
  }
  let f=base;
  for(let i=0;i<8;i++) f=edit(f,0,0,{kind:'rotate'});
  assert.deepEqual(f,base);
});

test('a cutout can be copied across the seam but never outside the stage',()=>{
  const base=reel();
  assert.equal(edit(base,2,0,{kind:'place',x:12,y:2}),base);
  assert.equal(edit(base,2,3,{kind:'rotate'}),base);
  const changed=edit(base,11,1,{kind:'repeat'});
  assert.deepEqual(changed[0][1],base[11][1]);
  assert.equal(changed[1],base[1]);
});
