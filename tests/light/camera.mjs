import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pinhole,lens,exposure,bench,measure,turn,loadBench,snapshot,rewind,guidance,legal
} from '../../public/journey/light/camera/bench.js';
import {
  examples,rigCopy,sweep,aperture,encode,decode,alter,inspect,validRig
} from '../../public/journey/light/camera/train.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);

test('pinhole inverts offset, top and bottom as well as size',()=>{
  const p={distance:30,depth:10,offset:3};
  const image=pinhole(p,12);
  close(image.top,-3);
  close(image.bottom,1);
  close(image.center,-1);
  close(image.height,-4);
  close(pinhole({...p,distance:60},12).height,-2);
  close(pinhole({...p,depth:20},12).height,-8);
});

test('a card partly outside the box is clipped even when its centre fits',()=>{
  const b=bench(0,3);
  const {fits,center,won}=measure(b,{distance:12,depth:24,offset:1});
  assert.ok(Math.abs(center)<b.frame/2);
  assert.equal(fits,false);
  assert.equal(won,false);
});

test('object at F has no image distance and a virtual image cannot win',()=>{
  const p={focal:10,screen:25,distance:10};
  const parallel=lens(p,3);
  assert.equal(parallel.parallel,true);
  assert.equal(parallel.image,Infinity);
  assert.equal(parallel.height,null);
  assert.equal(parallel.focused,false);
  const v=lens({...p,distance:5},3);
  close(v.image,-10);
  close(v.height,6);
  assert.ok(v.virtual&&!v.focused);
});

test('a real image obeys the lens equation and a forward displacement breaks focus',()=>{
  const p={focal:12,distance:18,screen:36};
  const r=lens(p,2);
  close(r.height,-4);
  close(r.marginal,r.chief);
  close(r.image,36);
  close(1/r.image+1/p.distance,1/p.focal);
  assert.equal(r.focused,true);
  assert.equal(lens({...p,screen:35},2).focused,false);
});

test('exposure compensation changes motion blur without pretending that gain collects light',()=>{
  const b=bench(2,3);
  const start={iris:0,time:1,iso:0};
  const base=exposure(start,b);
  const fast=exposure({...start,time:3,iso:2},b);
  assert.equal(base.brightness,fast.brightness);
  assert.ok(base.smear>1&&fast.smear<=1);
  assert.equal(measure(b,start).won,false);
  assert.equal(measure(b,{iris:0,time:3,iso:2}).won,true);
});

test('a mechanically valid exposure must satisfy the requested depth of field',()=>{
  const b=bench(2,5);
  const p={iris:3,time:2,iso:0};
  const r=measure(b,p);
  assert.ok(r.fast&&!r.depth);
  assert.equal(r.stops,0);
  assert.equal(r.won,false);
});

for (const [mode,name] of ['pinhole','focus','exposure'].entries()) {
  test(name+' settings reach all eight targets with a reload after every adjustment',()=>{
    for(let level=0;level<8;level++) {
      const b=bench(mode,level);
      let state=loadBench(b,null);
      assert.equal(measure(b,state.p).won,false);
      for(let n=0;n<4 && !measure(b,state.p).won;n++) {
        const plan=guidance(b,state.p);
        assert.ok(legal(b,plan));
        const key=Object.keys(plan).find(k=>state.p[k]!==plan[k]);
        const step=turn(b,state,key,plan[key]);
        assert.deepEqual(rewind(step),state);
        const draft=JSON.parse(JSON.stringify(snapshot(b,step)));
        state=loadBench(b,draft);
        assert.deepEqual(state,step);
      }
      const r=measure(b,state.p);
      assert.equal(r.won,true,'level '+level);
      if(mode===2) {
        assert.ok(r.smear<=1);
        assert.ok(state.p.iso<=b.grain);
      }
      if(mode===1) close(r.image,state.p.screen);
      if(mode===0) close(r.center,b.target.center);
    }
  });
}

test('bad knobs and edited saves leave the initial camera unchanged',()=>{
  const b=bench(1,6);
  const state=loadBench(b,null);
  for(const [key,value] of [['focal',0],['screen',null],['__proto__',3],['distance',10]]) {
    assert.equal(turn(b,state,key,value),state);
  }
  const draft=snapshot(b,turn(b,state,'focal',9));
  for(const bad of [{p:{}},{past:[{}]},{moves:-1},{level:3},{mode:0},{format:2}]) {
    assert.deepEqual(loadBench(b,{...draft,...bad}),state);
  }
  assert.throws(()=>bench(0,8));
  assert.throws(()=>bench(3,1));
});

test('camera undo retains exactly the last forty adjustments',()=>{
  const b=bench(0,0);
  let state=loadBench(b,null);
  for(let i=0;i<55;i++) state=turn(b,state,'depth',i%2===0?12:6);
  assert.equal(state.past.length,40);
  assert.equal(state.moves,55);
  for(let i=0;i<40;i++) state=rewind(state);
  assert.equal(state.moves,15);
  assert.equal(rewind(state),state);
});

test('one positive lens at twice its focal length inverts at equal size',()=>{
  const rig=examples[0];
  const result=inspect(rig);
  assert.equal(result.kind,'focused');
  close(result.h,-rig.height);
  close(result.x,rig.screen);
  close(result.spot,0);
  for(const ray of result.rays) {
    assert.equal(ray.blocked,null);
    close(ray.points.at(-1).h,-rig.height);
  }
});

test('two relays invert twice and return to upright',()=>{
  const rig=examples[1];
  const result=inspect(rig);
  assert.equal(result.kind,'focused');
  close(result.h,rig.height);
  close(result.x,80);
});

test('a collimator and a diverging lens give different kinds of results',()=>{
  const parallel=inspect(examples[2]);
  assert.equal(parallel.kind,'parallel');
  assert.ok(parallel.spot>0);
  const diverging=inspect(examples[3]);
  assert.equal(diverging.kind,'virtual');
  assert.ok(diverging.x<examples[3].glass[0].at && diverging.h>0);
});

test('slope interval matches geometric clipping for every example',()=>{
  for(const rig of examples) {
    const range=aperture(rig,rig.height);
    for(let i=-500;i<=500;i++) {
      const slope=i/1000;
      const ray=sweep(rig,rig.height,slope);
      const passes=!!range&&slope>=range.low-1e-9&&slope<=range.high+1e-9;
      assert.equal(ray.blocked===null,passes);
    }
  }
});

test('a second iris at the image plane can obscure the entire off-axis bundle',()=>{
  const rig={height:5,screen:75,glass:[{at:30,f:15,r:6},{at:60,f:20,r:2}]};
  assert.equal(aperture(rig,5),null);
  assert.equal(inspect(rig).kind,'blocked');
  const wider=alter(rig,{key:'r',i:1,value:6});
  assert.notEqual(inspect(wider).kind,'blocked');
});

test('lens plans exchange geometry without sharing history, extra data or control state',()=>{
  for(const rig of examples) {
    const code=encode(rig);
    assert.deepEqual(decode(code.toLowerCase()),rigCopy(rig));
    assert.equal(decode(code+'A'),null);
    assert.equal(decode(code.slice(0,-1)+'Z'),null);
    assert.equal(decode('FX2'+code.slice(3)),null);
  }
  assert.equal(decode(null),null);
  assert.equal(decode('FX1-'+'A'.repeat(4000)),null);
});

test('a lens cannot move through another lens, the screen or the source',()=>{
  const rig=examples[1];
  for(const at of [-1,0,60,75,80,1.25]) {
    assert.equal(alter(rig,{key:'at',i:0,value:at}),rig);
  }
  assert.equal(alter(rig,{key:'screen',value:60}),rig);
  assert.equal(alter(rig,{key:'f',i:0,value:0}),rig);
  assert.equal(alter(rig,{key:'r',i:0,value:0}),rig);
  const removed=alter(rig,{key:'remove',i:0});
  assert.equal(removed.glass.length,1);
  assert.equal(rig.glass.length,2);
  assert.equal(inspect(alter(removed,{key:'remove',i:0})).kind,'empty');
});

test('the rail stays ordered and bounds the number of elements',()=>{
  let rig=rigCopy(examples[0]);
  for(let i=0;i<4;i++) rig=alter(rig,{key:'add'});
  assert.equal(rig.glass.length,4);
  assert.equal(alter(rig,{key:'add'}),rig);
  assert.ok(validRig(rig));
  assert.deepEqual(decode(encode(rig)),rig);
  assert.throws(()=>inspect({...rig,glass:[null]}));
  assert.throws(()=>encode({...rig,glass:new Array(3)}));
});
