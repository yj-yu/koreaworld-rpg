import assert from 'node:assert/strict';
import test from 'node:test';
import { checkAbort } from '../public/app-ext/regional/abort.js';
import { loadPage, lookup, readBytes } from '../public/app-ext/regional/lookup.js';
import { openDirectory } from '../public/app-ext/regional/district/directory.js';
import { nearbyPlaces } from '../public/app-ext/regional/nearby.js';

function legacy() {
  const control = new AbortController();
  Object.defineProperty(control.signal, 'throwIfAborted', {value: undefined});
  return control;
}

const index = {
  sources:{ school:'koies' },
  nearby:{ school:[[0,0,1,1,'a'],[2,0,3,1,'b']] },
  areas:[], districts:[]
};
const options = { kind:'school', pos:{x:0,z:0}, query:'' };
const row = ['은하초등학교',1,0,'school',1];

test('district chooser and school pages work without a native abort method', async () => {
  const {signal} = legacy();
  const region = await openDirectory('district:open', {...options,signal}, {loadIndex:async()=>index});
  assert.deepEqual(region.index.districts, []);
  const result = await lookup(index, {...options,signal}, async id => id==='a'?[row]:[]);
  assert.deepEqual(result.rows,[row]);
  assert.equal(result.count,2);
});

test('aborting while a school page is in flight prevents the next read', async () => {
  for (const control of [legacy(), new AbortController()]) {
    const reason = new Error('left district');
    const reads = [];
    await assert.rejects(lookup(index, {...options,signal:control.signal}, async id => {
      reads.push(id);
      control.abort(reason);
      return [row];
    }), err => err===reason);
    assert.deepEqual(reads,['a']);
  }
});

test('an already closed nearby search does not load a directory', async t => {
  const control = legacy();
  control.abort();
  const fetch = t.mock.method(globalThis,'fetch',async()=>Response.json({}));
  await assert.rejects(nearbyPlaces('park',options.pos,()=>false,control.signal),
    {name:'AbortError'});
  assert.equal(fetch.mock.callCount(),0);
});

test('a cancelled return to a cached page cannot consume the next search budget', async t => {
  const control = legacy();
  const hash = 'a'.repeat(20);
  const key = hash + ':korea/regional-pages/' + hash + '.json';
  const previous = new Map([[key,new TextEncoder().encode(JSON.stringify([row]))]]);
  const current = new Map(), budget = {remaining:2048};
  const fetch = t.mock.method(globalThis,'fetch',async()=>Response.json([]));
  control.abort();
  await assert.rejects(loadPage(hash,control.signal,p=>p,previous,current,budget),{name:'AbortError'});
  await assert.rejects(readBytes('school',control.signal,256),{name:'AbortError'});
  assert.equal(fetch.mock.callCount(),0);
  assert.equal(current.size,0);
  assert.equal(budget.remaining,2048);
  assert.deepEqual(await loadPage(hash,legacy().signal,p=>p,previous,current,budget),[row]);
  assert.equal(fetch.mock.callCount(),0);
  assert.equal(current.size,1);
  assert.equal(budget.remaining,2048-previous.get(key).byteLength);
});

test('split response bodies retain the byte limit in older WebViews', async t => {
  const {signal} = legacy();
  t.mock.method(globalThis,'fetch',async (_,init)=>{
    assert.equal(init.signal,signal);
    return new Response(new ReadableStream({start(c) {
      c.enqueue(Uint8Array.of(1,2));
      c.enqueue(Uint8Array.of(3,4));
      c.close();
    }}));
  });
  assert.deepEqual([...await readBytes('school',signal,4)],[1,2,3,4]);
  await assert.rejects(readBytes('school',signal,3),/Oversize/);
});

test('late stream replies cancel the reader even without a native reason', async t => {
  let released = 0;
  const signal = {aborted:false};
  t.mock.method(globalThis,'fetch',async()=>new Response(new ReadableStream({
    start(c){ c.enqueue(Uint8Array.of(1));signal.aborted=true; },
    cancel(){released++;}
  })));
  await assert.rejects(readBytes('bus',signal,4),{name:'AbortError'});
  assert.equal(released,1);
});

test('preserve the exact abort reason, including null, and native receivers', () => {
  checkAbort(undefined);
  checkAbort(Object.freeze({aborted:false}));
  assert.throws(()=>checkAbort({aborted:true}),{name:'AbortError'});
  const signal = Object.freeze({aborted:true,reason:null});
  assert.throws(()=>checkAbort(signal),e=>e===null);
  const live = Object.freeze({throwIfAborted(){assert.equal(this,live);}});
  checkAbort(live);
});
