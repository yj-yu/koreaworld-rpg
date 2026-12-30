import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createTerminalPlaces} from '../public/traffic-ext/bus-terminals.js';
import {decode,provincesFor,tagPlaces} from '../public/traffic-ext/bus-terminals-core.js';
import {createBusBoarding} from '../public/traffic-ext/bus-boarding.js';

const read=path=>JSON.parse(readFileSync(new URL('../public/'+path,import.meta.url)));
const page=file=>read('data/bus-terminals/'+file);
const index=page('index.json');
const destinations=read('bus/coach/index.json').s.map(([name,x,z])=>({name,x,z}));
const slugs=provincesFor(index,destinations);
const terminals=index.p.filter(([id])=>slugs.includes(id)).flatMap(([id,ko])=>decode(page(id+'.json'),ko));
const expected=tagPlaces(destinations,terminals);
const names=rows=>rows.map(t=>t.words);
const tagged=expected.filter(t=>t.words).length;
const tick=()=>new Promise(resolve=>setImmediate(resolve));
assert.ok(slugs.length>=15 && tagged>400);

// Advance real retry callbacks without waiting a second per failure.
// A deadline from an old visit must never survive into the next one.
const jobs = new Set();
async function advance(count) {
  assert.equal(jobs.size, count);
  for (const job of [...jobs]) {
    assert.equal(job.delay, 1000);
    jobs.delete(job);
    job.fn();
  }
  await tick();
}
const original = { setTimeout, clearTimeout };
try {
  globalThis.setTimeout = (fn, delay) => {
    const job = { fn, delay };
    jobs.add(job);
    return job;
  };
  globalThis.clearTimeout = job => jobs.delete(job);

  for(const failIndex of [true,false]){
    // A transient HTTP error at either level must not erase district aliases
    // for the whole session. One backoff per failed file, none after exit.
    const seen=new Map();
    const loader=createTerminalPlaces(async file=>{
      const count=(seen.get(file)||0)+1;
      seen.set(file,count);
      if(count===1 && (file==='index.json')===failIndex)return null;
      return page(file);
    });
    loader.prefetch(destinations);
    await tick();
    assert.equal(loader.loaded.length,0);
    assert.deepEqual(names(loader.tag(destinations)),names(destinations));
    await advance(failIndex ? 1 : slugs.length);
    assert.deepEqual(names(loader.tag(destinations)),names(expected));
    assert.equal(seen.get('index.json'),failIndex?2:1);
    for(const id of slugs)assert.equal(seen.get(id+'.json'),failIndex?1:2);
    const local=[destinations[0]];
    loader.prefetch(local);
    assert.deepEqual(loader.loaded,provincesFor(index,local));
    loader.release();
    assert.deepEqual(loader.loaded,[]);
  }

  {
    const calls=[];
    const loader=createTerminalPlaces((file,signal)=>new Promise(resolve=>calls.push({file,signal,resolve})));
    const one=[destinations.find(p=>provincesFor(index,[p]).length===1)];
    loader.prefetch(one);
    calls[0].resolve(index);
    await tick();
    assert.equal(calls.length,2);
    loader.release();
    assert.ok(calls[1].signal.aborted);
    loader.prefetch(one);
    assert.equal(calls[2].file,'index.json','a new visit reloads the released index');
    calls[2].resolve(index);
    await tick();
    assert.equal(calls[3].file,calls[1].file);
    calls[3].resolve(page(calls[3].file));
    await tick();
    const correct=loader.tag(one);
    assert.ok(correct[0].words);
    // A fetch that ignored AbortSignal must not replace the newer response.
    calls[1].resolve({t:[],c:[]});
    await tick();
    assert.deepEqual(loader.tag(one),correct);
    loader.release();
  }
  {
    let attempts=0;
    const loader=createTerminalPlaces(async()=>{attempts++;throw Error('offline');});
    for(let i=0;i<8;i++){loader.tag(destinations);await tick();}
    assert.equal(attempts,1,'reading the same menu does not bypass backoff');
    await advance(1);
    assert.equal(attempts,2);
    loader.release();
    loader.prefetch(destinations);
    await tick();
    assert.equal(attempts,3);
    loader.release();
  }

  assert.equal(jobs.size, 0);
} finally {
  Object.assign(globalThis, original);
}

// Reuse the very same graph and stop object. Walking away must cancel the
// visit even though the waiting bar never asks for destinations off-stop.
const old={fetch:globalThis.fetch,document:globalThis.document};
const element=()=>({style:{},append(){},setAttribute(){},addEventListener(){},remove(){},replaceChildren(){}});
globalThis.document={head:element(),body:element(),createElement:element};
try {
  const requests=[];
  globalThis.fetch=async(url,{signal})=>{
    if(url.pathname.endsWith('/index.json'))return {ok:true,json:async()=>index};
    requests.push(signal);
    return new Promise(resolve=>signal.addEventListener('abort',()=>resolve({ok:false})));
  };
  const routes=[], edge={b:true,L:30,stopS:15,w:9,sn:'강릉'};
  const st={mode:'walk',pos:{x:15,y:1,z:4}};
  let skips=0;
  const service={coach:true,due:()=>[{min:5,pass:{coach:true,no:'강릉'}}],skip:()=>skips++,places:()=>destinations.slice(0,3).map(p=>({...p,kind:'intercity',km:30}))};
  const boarding=createBusBoarding({
    st,fleet:()=>[],rider:()=>null,trip:()=>null,now:()=>0,night:()=>0,
    routes:()=>routes,service:()=>service,eachNear:(x,z,cb)=>cb(edge),
    sample:(e,m,o)=>Object.assign(o,[15,0,1,0]),uBusDoor:{value:new Float32Array(12)}
  });
  boarding.frame(.5);
  assert.equal(boarding.places.length,3);
  await import('../public/traffic-ext/bus-terminals.js');
  await tick();
  assert.ok(requests.length>0);
  boarding.frame(.75);
  assert.equal(boarding.skip(),true);
  st.pos.x=800;
  boarding.frame(.5);
  assert.equal(boarding.stop,null);
  assert.equal(boarding.skip(),false);
  assert.equal(skips,1);
  assert.ok(requests.every(s=>s.aborted));
  st.pos.x=15;
  boarding.frame(.5);
  assert.equal(boarding.places.length,3);
  assert.equal(boarding.skip(),false,'waiting again must not skip a stale departure');
  service.coach=false;
  assert.equal(boarding.places.length,0);
  service.coach=true;
  assert.equal(boarding.places.length,3);
  boarding.dispose();
  assert.ok(requests.every(s=>s.aborted));
}finally{
  globalThis.fetch=old.fetch;
  if(old.document===undefined)delete globalThis.document;
  else globalThis.document=old.document;
}
console.log('[PASS]',slugs.length,'provinces,',tagged,'labelled destinations, repeated boarding visits');
