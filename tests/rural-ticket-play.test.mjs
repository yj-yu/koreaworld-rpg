import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ruralGuide } from '../public/app-ext/regional/district/rural-guide.js';
import { routes } from '../public/app-ext/regional/district/ticket-routes.js';
import { loadTickets, saveTickets } from '../public/app-ext/regional/district/ticket-player.js';

function play(t) {
  const st = {mode:'walk',onGround:true,pos:{x:0,z:0}};
  const traffic = {riding:false};
  const saved = new Map();
  const stats = {reads:0,writes:0,blocked:false};
  const storage = {
    getItem:key=>saved.get(key) ?? null,
    setItem(key,value) {
      if (stats.blocked) throw new Error('Storage full');
      saved.set(key,String(value));
      stats.writes++;
    }
  };
  for (const [key,value] of [['__game',{st,traffic,weekday:2}],['localStorage',storage]]) {
    const old = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>{
      if (old) Object.defineProperty(globalThis,key,old);
      else delete globalThis[key];
    });
  }
  const read = (url,signal,limit)=>{
    signal.throwIfAborted();
    const data = readFileSync(url);
    assert.ok(data.length<=limit);
    stats.reads++;
    return JSON.parse(data);
  };
  // Follow the actual phone links. Reopening starts with no previous view.
  function click(previous,key) {
    const action = 'ticket'+key;
    assert.ok(previous.head.includes('data-region="district:rural:'+action+'"'),action);
    return ruralGuide(action,{previous,signal:new AbortController().signal},read);
  }
  async function reopen() {
    const page = await ruralGuide('open',{signal:new AbortController().signal},read);
    return click(page,'book');
  }
  function walkTo(page,point) {
    const [name,,kind,x,z] = page.rows[0];
    assert.equal(kind,'p');
    assert.deepEqual([name,x,z],page.ticket.trip[point]);
    st.pos = {x,z};
  }
  return {stats,traffic,click,reopen,walkTo};
}

test('a fresh guide resumes each stage and awards one souvenir per station',async t=>{
  const {click,reopen,walkTo,stats} = play(t);
  const earned = [];
  const stations = [...new Set(routes.map(r=>r.station))];
  assert.equal(stations.length,4);
  for (const station of stations) {
    const book = await reopen();
    assert.equal(stats.reads,earned.length);
    const i = routes.findIndex(r=>r.station===station);
    const preview = await click(book,'route'+i);
    assert.equal(preview.ticket.trip.station[0],station);
    walkTo(preview,'station');
    await click(preview,'start');
    const outbound = await reopen();
    assert.equal(outbound.ticket.step,'village');
    assert.deepEqual(outbound.ticket.trip,preview.ticket.trip);
    walkTo(outbound,'village');
    await click(outbound,'stamp');
    assert.equal((await click(outbound,'stamp')).ticket.step,'return');
    const returning = await reopen();
    assert.equal(returning.ticket.step,'return');
    assert.deepEqual(returning.ticket.trip,preview.ticket.trip);
    walkTo(returning,'back');
    await click(returning,'finish');
    assert.equal((await click(returning,'finish')).ticket.trip,undefined);
    earned.push(station);
    assert.deepEqual(loadTickets(),{active:null,earned});
    const collection = await reopen();
    assert.ok(collection.head.includes(earned.length+'/4'));
    for (const [id,route] of routes.entries()) {
      const offered = collection.head.includes('ticketroute'+id+'"');
      assert.equal(offered,!earned.includes(route.station));
    }
    assert.equal(stats.writes,3*earned.length);
    assert.equal(stats.reads,earned.length);
  }
  assert.match((await reopen()).head,/모든 역의 기념 승차권을 모았습니다/);
});

test('cancel requires confirmation and a stale prompt cannot cancel another trip',async t=>{
  const {click,reopen,walkTo,stats} = play(t);
  const preview = await click(await reopen(),'route0');
  walkTo(preview,'station');
  const active = await click(preview,'start');
  const prompt = await click(active,'cancel');
  assert.equal(prompt.ticket.confirm,true);
  const kept = await click(prompt,'keep');
  assert.equal(kept.ticket.step,'village');
  assert.equal(stats.writes,1);
  const cancel = await click(kept,'cancel');
  await click(cancel,'confirm');
  assert.deepEqual(loadTickets(),{active:null,earned:[]});
  const another = await click(await reopen(),'route1');
  walkTo(another,'station');
  await click(another,'start');
  assert.deepEqual((await click(cancel,'confirm')).ticket.trip,another.ticket.trip);
  assert.deepEqual((await reopen()).ticket.trip,another.ticket.trip);
  assert.equal(stats.writes,3);
});

test('a stale tab cannot stamp or cancel a restart of the identical course',async t=>{
  const {click,reopen,walkTo,stats} = play(t);
  const preview = await click(await reopen(),'route0');
  walkTo(preview,'station');
  const first = await click(preview,'start');
  const prompt = await click(first,'cancel');
  await click(await click(await reopen(),'cancel'),'confirm');
  const fresh = await click(await click(await reopen(),'route0'),'start');
  walkTo(fresh,'village');
  assert.equal((await click(prompt,'confirm')).ticket.step,'village');
  assert.equal((await click(first,'stamp')).ticket.step,'village');
  assert.equal(stats.writes,3);
  assert.equal((await click(fresh,'stamp')).ticket.step,'return');
});

test('a matching run cannot cancel a changed stop or route',async t=>{
  const {click,reopen,walkTo,stats} = play(t);
  const preview = await click(await reopen(),'route0');
  walkTo(preview,'station');
  const prompt = await click(await click(preview,'start'),'cancel');
  const saved = loadTickets();
  for (const key of Object.keys(prompt.ticket.trip)) {
    const stale = structuredClone(prompt);
    const trip = stale.ticket.trip;
    if (Array.isArray(trip[key])) trip[key][1]++;
    else trip[key] += '!';
    await click(stale,'confirm');
    assert.deepEqual(loadTickets(),saved,key);
  }
  assert.equal(stats.writes,1);
});

test('a saved trip from before run IDs can still be stamped and completed',async t=>{
  const {click,reopen,walkTo} = play(t);
  const {ticket:{trip}} = await click(await reopen(),'route0');
  assert.ok(saveTickets({active:{trip,step:'village'},earned:[]}));
  const active = await reopen();
  walkTo(active,'village');
  const returning = await click(active,'stamp');
  walkTo(returning,'back');
  await click(returning,'finish');
  assert.deepEqual(loadTickets(),{active:null,earned:[trip.station[0]]});
});

test('a second tab advancing during cancellation keeps its newer stamp',async t=>{
  const {click,reopen,walkTo,stats} = play(t);
  const preview = await click(await reopen(),'route0');
  walkTo(preview,'station');
  const active = await click(preview,'start');
  const prompt = await click(active,'cancel');
  const newer = loadTickets();
  newer.active.step = 'return';
  // Simulate the other tab committing just after this tab took its snapshot.
  const read = localStorage.getItem;
  localStorage.getItem = key=>{
    const old = read(key);
    localStorage.getItem = read;
    assert.ok(saveTickets(newer));
    return old;
  };
  const result = await click(prompt,'confirm');
  assert.deepEqual(loadTickets(),newer);
  assert.equal(stats.writes,2);
  assert.doesNotMatch(result.head,/진행 중인 여행을 취소했습니다/);
});

test('a failed read at departure cannot erase previously earned tickets',async t=>{
  const {click,reopen,walkTo,stats} = play(t);
  const original = {active:null,earned:['강촌역']};
  assert.ok(saveTickets(original));
  const preview = await click(await reopen(),'route0');
  walkTo(preview,'station');
  const read = localStorage.getItem;
  localStorage.getItem = ()=>{ throw Error('unavailable'); };
  const result = await click(preview,'start');
  localStorage.getItem = read;
  assert.deepEqual(loadTickets(),original);
  assert.equal(stats.writes,1);
  assert.match(result.head,/저장하지 못했습니다/);
});

test('boarding a vehicle, distance and failed storage never advance the saved step',async t=>{
  const {click,reopen,walkTo,traffic,stats} = play(t);
  const preview = await click(await reopen(),'route0');
  assert.equal(preview.rows[0][1],'★ 출발역');
  walkTo(preview,'station');
  traffic.riding = true;
  const riding = await click(preview,'start');
  assert.equal(stats.writes,0);
  traffic.riding = false;
  const active = await click(riding,'start');
  const far = await click(active,'stamp');
  assert.equal(far.ticket.step,'village');
  const [target,role,,x,z] = far.rows[0];
  const [,sx,sz] = preview.ticket.trip.station;
  assert.equal(role,'★ 마을 도착');
  assert.ok(far.head.includes(role+' '+target+' ('+Math.ceil(Math.hypot(x-sx,z-sz))+' m)'));
  assert.equal(far.rows[1][1],'승차 정류장');
  assert.equal(stats.writes,1);
  walkTo(far,'village');
  stats.blocked = true;
  const failed = await click(far,'stamp');
  assert.match(failed.head,/저장하지 못했습니다/);
  assert.equal(failed.ticket.step,'village');
  assert.equal((await reopen()).ticket.step,'village');
  stats.blocked = false;
  const retry = await click(failed,'stamp');
  assert.equal(retry.ticket.step,'return');
  assert.equal(retry.rows[0][1],'★ 귀환 정류장');
  assert.equal(stats.writes,2);
});

test('returning from a station pin offers the last route without starting it',async t=>{
  const storage = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{
    setItem:(key,value)=>storage.set(key,value),
    getItem:key=>storage.get(key),
    removeItem:key=>storage.delete(key)
  }});
  t.after(()=>{
    if (original) Object.defineProperty(globalThis,'sessionStorage',original);
    else delete globalThis.sessionStorage;
  });
  const {click,reopen,walkTo,stats} = play(t);
  const preview = await click(await reopen(),'route2');
  const menu = await reopen();
  assert.match(menu.head,/최근 본 코스/);
  assert.equal(stats.writes,0);
  assert.equal(stats.reads,1);
  const resumed = await click(menu,'route2');
  assert.deepEqual(resumed.ticket.trip,preview.ticket.trip);
  walkTo(resumed,'station');
  await click(resumed,'start');
  assert.equal(storage.size,0);
  assert.equal(stats.writes,1);
});