import assert from 'node:assert/strict';
import { createPass, reach } from '../public/journey/regional-pass/progress.js';
import { marketDate } from '../public/journey/regional-pass/delivery.js';
import { connect } from '../public/journey/regional-pass/index.js';

const ids = new Set();
let count = 0;
for (const key of ['bus','tourism','trails','delivery','ferry']) {
  const {routes} = await import('../public/journey/regional-pass/'+key+'.js');
  for (const r of routes) {
    assert(!ids.has(r.id));
    ids.add(r.id);
    const original = {label:'previous'};
    const m = {dest:original};
    const ctx = {saved:{},save(){},map:()=>m,toXZ:(lat,lon)=>[lon*88000,lat*111000],english:()=>false};
    const p = createPass(ctx);
    assert(p.start(key,r));
    assert(!p.step(NaN,0));
    assert(!p.step(m.dest.x+reach+1,m.dest.z));
    assert(p.step(m.dest.x,m.dest.z));
    const copy = JSON.parse(JSON.stringify(ctx.saved));
    const resumed = await connect({...ctx,saved:copy,map:()=>null});
    assert.equal(resumed.active.index,1);
    for (const stop of r.stops.slice(1)) {
      assert.equal(m.dest.label,stop[0]);
      assert(p.step(m.dest.x,m.dest.z));
      assert(resumed.step(...ctx.toXZ(stop[2],stop[3])));
    }
    assert.deepEqual(copy.passStamps,[r.id]);
    assert.equal(m.dest,original);
    assert(!p.step(0,0));
    p.start(key,r);
    m.dest = {label:'manual'};
    p.stop();
    assert.equal(m.dest.label,'manual');
    count += r.stops.length;
  }
}
assert.equal(marketDate(1,Date.parse('2026-12-31T15:00Z')),'2027-01-01');
assert.equal(marketDate(5,Date.parse('2026-02-27T15:00Z')),'2026-03-05');
console.log(ids.size,'routes,',count,'visits, resume and marker ownership OK');
assert.equal(marketDate(4, Date.parse('2026-02-25T03:00Z')), '2026-03-04');
assert.equal(marketDate(5, Date.parse('2028-02-26T03:00Z')), '2028-03-05');
assert.equal(marketDate(0), null);
assert.equal(marketDate(3, NaN), null);

// A travel save can outlive its route, or be interrupted while the pack is loading.
for (const passTrip of [
  { category:'unknown', id:'former-route', index:0 },
  { category:'delivery', id:'cargo-boseong', index:40 },
  { category:'bus', id:'removed-route', index:1 },
]) {
  const saved = { passTrip, cities:{ keep:123 } };
  const m = {dest:{label:'other activity'}};
  const pass = await connect({saved, save(){}, map:()=>m});
  assert.equal(pass.active, null);
  assert.deepEqual(saved, {cities:{keep:123}});
  assert.equal(m.dest.label,'other activity');
}

// A save import replaces the live pass without stopping the imported trip.
const {routes:busRoutes} = await import('../public/journey/regional-pass/bus.js');
const busTrip = {category:'bus',id:busRoutes[0].id,index:0};
function session(passTrip) {
  const controller = new AbortController();
  const map = {dest:null};
  const ctx = {
    controller,signal:controller.signal,saved:{passTrip:{...passTrip}},
    map:()=>map,toXZ:(lat,lon)=>[lon,lat],english:()=>true,
    writes:0,save:()=>ctx.writes++
  };
  return ctx;
}
for (const manual of [null,{label:'manual pin'}]) {
  const ctx = session(busTrip);
  const api = await connect(ctx);
  assert.ok(ctx.map().dest);
  if (manual) ctx.map().dest = manual;
  const replacement = ctx.saved.passTrip = {...busTrip,index:1};
  if (manual) ctx.controller.abort();
  else api.dispose();
  api.dispose();
  api.stop();
  api.open(); // An old callback cannot rebuild a detached dialog.
  assert.equal(api.step(0,0),false);
  assert.equal(api.active,null);
  assert.equal(ctx.map().dest,manual);
  assert.equal(ctx.saved.passTrip,replacement);
  assert.equal(ctx.writes,0);
}

// Imports may reuse the same object while either a valid or a retired ID is pending.
for (const id of [busTrip.id,'retired']) {
  const ctx = session({...busTrip,id});
  const pending = connect(ctx);
  Object.assign(ctx.saved.passTrip,busTrip,{index:1});
  const api = await pending;
  assert.equal(api.active,null);
  assert.equal(ctx.map().dest,null);
  assert.deepEqual(ctx.saved.passTrip,{...busTrip,index:1});
  assert.equal(ctx.writes,0);
}

// An aborted province request may still resolve if the response was already buffered.
const originalFetch = globalThis.fetch;
try {
  const ctx = session({category:'outings',id:'gw-old',index:0});
  let requestSignal, activeAtStart, stoppedWithSession;
  globalThis.fetch = async (url,{signal}) => {
    requestSignal = signal;
    activeAtStart = !signal.aborted;
    ctx.controller.abort();
    stoppedWithSession = signal.aborted;
    ctx.saved.passTrip = {...busTrip};
    return Response.json([['gw-old','local',[['Town','Town']],
      [['A','A',37,127],['B','B',37,128],['C','C',37,129]],'khs']]);
  };
  const api = await connect(ctx);
  // A request has its own timeout, but session cancellation must reach it
  // before the buffered response can install another destination.
  assert.ok(requestSignal instanceof AbortSignal);
  assert.notEqual(requestSignal,ctx.signal);
  assert.equal(activeAtStart,true);
  assert.equal(stoppedWithSession,true);
  assert.equal(api.active,null);
  assert.deepEqual(ctx.saved.passTrip,busTrip);
  assert.equal(ctx.map().dest,null);
  assert.equal(ctx.writes,0);
} finally {
  globalThis.fetch = originalFetch;
}

// Disposing the visible pass closes the modal and invalidates its callbacks.
const buttons = [];
let dialog;
class Element extends EventTarget {
  style = {};
  setAttribute() {}
  append() {}
  replaceChildren() {}
  cloneNode() { return document.createElement('button'); }
  showModal() { this.open = true; }
  close() { this.open = false; this.dispatchEvent(new Event('close')); }
  remove() { this.removed = true; }
}
globalThis.document = {
  body:new Element(),
  createElement(tag) {
    const element = new Element();
    if (tag==='dialog') dialog = element;
    if (tag==='button') buttons.push(element);
    return element;
  }
};
globalThis.window = {};
try {
  const ctx = session(busTrip);
  const api = await connect(ctx);
  api.open();
  assert.ok(dialog.open);
  const end = buttons.find(b=>b.textContent==='End journey');
  const imported = ctx.saved.passTrip = {...busTrip,index:1};
  api.dispose();
  assert.equal(dialog.open,false);
  assert.ok(dialog.removed);
  end.onclick();
  assert.equal(ctx.saved.passTrip,imported);
  assert.equal(ctx.writes,0);
} finally {
  delete globalThis.document;
  delete globalThis.window;
}
console.log('Regional journey import, cancellation and dialog disposal OK');
