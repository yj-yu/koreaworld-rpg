import { savedKey,setGameDay } from '../public/lib/game-day.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { parkBuses } from '../public/app-ext/regional/district/park-bus-index.js';
import { checkPack, change, parkList } from '../public/app-ext/regional/district/park-bus-core.js';
import { parkBusGuide } from '../public/app-ext/regional/district/park-bus-guide.js';

const sample = JSON.parse(readFileSync(parkBuses[121]));
function session(id=121) {
  const controller = new AbortController();
  const source = {parkDistrict:id,district:{index:{areas:{[id]:'경기 양평군'}}}};
  const options = {signal:controller.signal,previous:source,pos:{x:45446,z:8929}};
  const calls = [];
  const select = async action=>{
    const next = await parkBusGuide(action,options,async(url,signal,limit)=>{
      calls.push(url);
      assert.equal(signal,controller.signal);
      assert.ok(limit<=55000);
      return sample;
    });
    options.previous = next;
    return next;
  };
  return {source,options,controller,calls,select};
}

test('Keep one pack until returning to the same district results',async()=>{
  const {source,calls,select} = session();
  await select('open');
  const day = await select('day1');
  const nearest = parkList(day.parkBus)[0];
  assert.equal(nearest.distance,0);
  const detail = await select('pick'+nearest.id);
  assert.equal(detail.rows.length,4);
  assert.equal(detail.rows[3][0],'갈산공원');
  assert.equal(detail.rows[2][0],'양평읍사무소');
  assert.notEqual((await select('later')).head,detail.head);
  assert.equal((await select('earlier')).head,detail.head);
  const reverse = await select('back');
  assert.equal(reverse.rows[0][0],'갈산공원');
  assert.match(reverse.rows[1][1],/승차 정류장/);
  await select('strict');
  const list = await select('list');
  assert.equal(list.parkBus.source,source);
  assert.equal(list.parkBus.back,1);
  assert.equal(list.parkBus.strict,true);
  assert.equal(await select('return'),source);
  assert.deepEqual(calls,[parkBuses[121]]);
});

test('No lookup on unsupported districts or publishing a stale response',async()=>{
  const absent = session(10000);
  assert.match((await absent.select('open')).head,/없습니다/);
  assert.equal(absent.calls.length,0);
  assert.equal(await absent.select('return'),absent.source);
  const {options,controller} = session();
  await assert.rejects(parkBusGuide('open',options,async()=>{
    controller.abort();
    return sample;
  }),{name:'AbortError'});
  await assert.rejects(parkBusGuide('open',options,async()=>assert.fail('after close')),{name:'AbortError'});
});

test('Invalid metadata or unsafe labels never render',async()=>{
  const {select} = session();
  const {parkBus} = await select('open');
  for (const token of ['pick999','pick-1','pick2:later','prev','later','day3']) {
    assert.throws(()=>change(parkBus,token));
  }
  for (const invalid of [
    p=>p.district++, p=>p.parks[0][5]++, p=>p.stops[0][0]='<script>',
    p=>p.parks[0][4]='2024-01-01', p=>p.lines[0][2]=1,
    p=>p.legs[0][5]=-1, p=>p.legs[0][6]=499,
  ]) {
    const values = structuredClone(sample);
    invalid(values);
    assert.throws(()=>checkPack(values,121,sample.area));
  }
});

test('open on the game service day including holidays and keep manual filters',async t=>{
  const previous = globalThis.__game;
  const saved = savedKey();
  t.mock.method(Date,'now',()=>Date.parse('2026-12-24T12:00:00+09:00'));
  try {
    globalThis.__game = {};
    setGameDay(null,true);
    const open = async()=> (await session().select('open')).parkBus.day;
    assert.equal(await open(),1);
    setGameDay('2026-12-25',true);
    const holiday = session();
    assert.equal((await holiday.select('open')).parkBus.day,4,'Christmas falls on a Friday');
    assert.equal((await holiday.select('day1')).parkBus.day,1);
    assert.equal((await holiday.select('back')).parkBus.day,1);
    setGameDay('2026-12-26',true);
    assert.equal(await open(),2);
    globalThis.__game.weekday = 0;
    assert.equal(await open(),4);
    globalThis.__game = {online:{hour:12}};
    assert.equal(await open(),1);
  } finally {
    if (previous === undefined) delete globalThis.__game;
    else globalThis.__game = previous;
    t.mock.restoreAll();
    setGameDay(saved,true);
  }
});
