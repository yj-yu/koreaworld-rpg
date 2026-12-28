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
