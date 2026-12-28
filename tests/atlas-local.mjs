import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {localDirectory,visibleSheets} from '../public/ui/atlas-local.js';
import {createRegionalLabels,drawRegionalLabels} from '../public/ui/regional-labels.js';

const box={x0:-62000,z0:88000,x1:-58000,z1:92000};
const far={x0:-1000000,z0:-1000000,x1:-990000,z1:-990000};
assert.deepEqual(visibleSheets(box),['-2_2']);
assert.deepEqual(visibleSheets(far),[]);
assert.equal(visibleSheets({x0:-200000,z0:0,x1:300000,z1:440000}).length,4);

// A finger can move the right edge across a sheet boundary repeatedly
// while the rest of the screen stays on the same sheet near Taean.
{
  const {mock}=await import('node:test');
  mock.timers.enable({apis:['setTimeout']});
  const sent=[];
  const tiles=localDirectory((url,{signal})=>{
    sent.push({url,signal});
    return Promise.resolve({ok:false});
  });
  const across={...box,x1:-31999};
  const near={...box,x1:-32001};
  const panTo=b=>tiles.visit(b,()=>{},()=>{});
  try {
    panTo(near);
    mock.timers.tick(60);
    panTo(across);
    mock.timers.tick(60);
    panTo(near);
    mock.timers.tick(29);
    assert.equal(sent.length,0);
    mock.timers.tick(1);
    assert.deepEqual(sent.map(j=>j.url),['data/atlas-poi/-2_2.json'],
      'a continuously visible sheet keeps its original deadline');
    panTo(across);
    mock.timers.tick(149);
    assert.equal(sent.length,1,'the returning neighbour must settle again');
    mock.timers.tick(1);
    assert.equal(sent[1].url,'data/atlas-poi/-1_2.json');
    panTo(near);
    assert.equal(sent[0].signal.aborted,false);
    assert.equal(sent[1].signal.aborted,true);
  } finally {
    tiles.stop();
    mock.timers.reset();
  }
  assert.ok(sent.every(j=>j.signal.aborted));
}

const point=['태안동학농민혁명기념관','museum',-60249,89444];
const jobs=[];
const request=(url,{signal,priority})=>new Promise(resolve=>jobs.push({url,signal,priority,resolve}));
let paints=0;
const invalidate=()=>paints++;
const directory=localDirectory(request,0);
function read(b=box) {
  const result=[];
  directory.visit(b,invalidate,r=>result.push(r));
  return result;
}
const response=rows=>({ok:true,json:async()=>rows});
read(far);
read();
directory.stop();
await wait(5);
assert.equal(jobs.length,0,'closing before settling cancels scheduled requests');
for(let i=0;i<10;i++) read();
await wait(5);
assert.equal(jobs.length,1);
assert.equal(jobs[0].url,'data/atlas-poi/-2_2.json');
assert.equal(jobs[0].priority,'low');
read(far);
assert.ok(jobs[0].signal.aborted);
read();
await wait(5);
jobs[0].resolve(response([point]));
await wait(0);
assert.equal(paints,0);
assert.deepEqual(read(),[]);
jobs[1].resolve(response([point,['outside','school',-63000,89000],
  ['tree','village',-63100,88200],['monument','heritage',-63200,88300]]));
await wait(0);
assert.equal(paints,1);
assert.deepEqual(read(),[point]);
const held=read()[0];
assert.equal(held,read()[0],'stable identity for cached translations');
// Same sheet, different clip. Reusing tile keys must never freeze label visibility.
const pan={x0:-63100,x1:-62900,z0:88900,z1:89100};
assert.deepEqual(read(pan).map(row=>row[0]),['outside']);
assert.deepEqual(held,point,'panning never mutates a previously emitted row');
assert.deepEqual(read({x0:-63300,x1:-63050,z0:88000,z1:88500}).map(row=>row[1]),['village','heritage']);
pan.x0=-60500;
pan.x1=-60000;
pan.z0=89000;
pan.z1=89800;
assert.deepEqual(read(pan),[point]);
assert.equal(jobs.length,2);
directory.stop();

for(const bad of [{ok:false},response([['wrong tile','park',0,0]]),
  response([['unexpected','other',-60000,89000]]),response(Array(129).fill(point))]) {
  read();
  await wait(5);
  const count=jobs.length;
  jobs.at(-1).resolve(bad);
  await wait(0);
  assert.deepEqual(read(),[]);
  await wait(5);
  assert.equal(jobs.length,count,'no repaint retry loop');
  directory.stop();
}
assert.equal(paints,1);

const g={
  measureText:t=>({width:t.length*10}),
  beginPath(){},arc(){},fill(){},stroke(){},strokeText(){},fillText(){}
};
const context={regions:[],heroes:[],places:[],font:'px sans-serif',translate:t=>t};
const dm={w:400,h:400,s:.1,scale:1,b:box};
const X=x=>(x-box.x0)*dm.s, Z=z=>(z-box.z0)*dm.s;
const visible=(x,z)=>X(x)>=0 && X(x)<400 && Z(z)>=0 && Z(z)<400;
const draw=(base,extra)=>drawRegionalLabels(g,dm,context,X,Z,visible,{names:base},[],extra);
const hit=draw([],emit=>emit(point));
assert.equal(hit.length,2);
for(const mark of hit) {
  assert.equal(mark.label,point[0]);
  assert.equal(mark.tx ?? mark.x,X(point[2]));
  assert.equal(mark.ty ?? mark.y,Z(point[3]));
}
const station=[['Station','rail',point[2],point[3]]];
assert.deepEqual(draw(station,emit=>emit(point)),draw(station),'existing station wins');

let translations=0;
const en={...context,translatePin:()=>{translations++;return 'Taean';},
  translate:()=>{throw Error('Local name leaked into persistent map cache');}};
const english=row=>drawRegionalLabels(g,dm,en,X,Z,visible,{names:[]},[],emit=>emit(row));
assert.equal(english(point)[0].label,'Taean');
assert.equal(english(point)[0].label,'Taean');
assert.equal(translations,1);
assert.equal(draw([],emit=>emit(point))[0].label,point[0],'Korean ignores an English entry');
assert.equal(english([...point])[0].label,'Taean');
assert.equal(translations,2,'a new sheet gets independent translations');

const saved=globalThis.fetch;
try {
  const paint=createRegionalLabels();
  let requests=0;
  globalThis.fetch=async()=>{ requests++; return response([point]); };
  function frame(s) {
    return paint(g,{...dm,s},context,X,Z,visible,{names:[]},[],invalidate);
  }
  frame(.001);
  frame(.1);
  paint.stop();
  await wait(180);
  assert.equal(requests,0);
  frame(.1);
  await wait(200);
  assert.deepEqual(frame(.1),hit);
  frame(.01);
  assert.deepEqual(frame(.1),[]);
  paint.stop();
  assert.equal(requests,1);
} finally {
  globalThis.fetch=saved;
}
console.log('[PASS] Local atlas request limits, stale loads, fallback, label priority and hit coordinates');
