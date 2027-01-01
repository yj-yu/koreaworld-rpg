import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initial, validTank, vectorAt, raster, heightAt, strength, adjust, place,
  push, restoreTank, limit
} from '../../public/journey/light/waves/tank.js';

test('a single circular source radiates outwards with equal height after a full period',()=>{
  const state=adjust(initial(),1,'remove');
  const [x,y]=state.sources[0];
  const a=vectorAt(state,x,y),b=vectorAt(state,x+state.wave/4,y);
  assert.equal(heightAt(a,0),1);
  assert.ok(Math.abs(heightAt(b,.25)-1)<1e-10);
  assert.ok(Math.abs(heightAt(a,.1)-heightAt(a,1.1))<1e-10);
  assert.equal(strength(b),1);
});

test('the central axis cancels with opposite phases and restores with equal phases',()=>{
  const state=initial(1);
  for(let y=-8;y<=8;y++) assert.ok(strength(vectorAt(state,0,y))<1e-20);
  const aligned=initial(0);
  for(let x=-12;x<=12;x++) assert.ok(strength(vectorAt(aligned,x,0))>.999999);
});

test('the display raster agrees with point samples and all source layouts stay normalized',()=>{
  for(let i=0;i<4;i++) {
    const state=initial(i);
    const {real,imag}=raster(state,24,16);
    for(let j=0;j<real.length;j++) {
      const point=vectorAt(state,j%24-11.5,Math.floor(j/24)-7.5);
      assert.ok(Math.abs(point[0]-real[j])<1e-6);
      assert.ok(Math.abs(point[1]-imag[j])<1e-6);
      assert.ok(Math.hypot(...point)<=1.0000001);
    }
  }
});

test('movement is bounded, probe and source are independent, phase wraps in eight steps',()=>{
  const start=initial();
  const corner=place(start,-1,12,8);
  assert.deepEqual(corner.probe,[12,8]);
  assert.deepEqual(start.sources,corner.sources);
  assert.equal(place(start,0,13,8),start);
  assert.equal(adjust(corner,-1,'x+'),corner);
  assert.equal(adjust(corner,-1,'phase+'),corner);
  assert.equal(adjust(start,0,'phase-').sources[0][3],7);
  assert.equal(adjust(start,0,'add').sources.length,3);
  const single=adjust(start,0,'remove');
  assert.equal(adjust(single,0,'remove'),single);
  assert.equal(adjust(start,0,'unknown'),start);
});

test('journal checks hidden redo frames, rejects sparse arrays and stays bounded after branching',()=>{
  let log=restoreTank(null);
  assert.equal(push(log,initial()),log);
  for(let i=0;i<3*limit;i++) log=push(log,initial((i+1)%4));
  assert.equal(log.frames.length,limit);
  const text=JSON.stringify(log);
  assert.ok(Buffer.byteLength(text)<16384);
  assert.deepEqual(restoreTank(JSON.parse(text)),log);
  assert.equal(push({...log,cursor:0},initial(2)).frames.length,2);
  for(const bad of [{wave:2},{sources:[]},{sources:Array(3)},{probe:[1,NaN]},{sources:[[1,1,1,8]]}]) {
    const broken={...initial(),...bad};
    assert.equal(validTank(broken),false);
    assert.equal(restoreTank({v:1,frames:[initial(),broken],cursor:0}),null);
  }
});
