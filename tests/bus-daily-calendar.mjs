import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { attachDaily,dailyRows,dailyWindow,serviceDays } from '../scripts/bus/daily-calendar.mjs';
import { dailyLookup,useDaily } from '../scripts/bus/apply-daily.mjs';
import { calendar,scheduledDay } from '../public/phone/transit/calendar.js';

const row = (day,first='23:00',last='00:15',count='3')=>({
  '노선 아이디':'101', '요일':day, '기점첫차출발시각':first,
  '기점막차출발시각':last, '일일운행횟수':count,
  '종점첫차출발시각':'08:00', '종점막차출발시각':'23:50'
});
const ordinary = row('매일');
const weekend = row('토요일','07:40','07:40','1');
const holiday = row('공휴일','10:05','12:05','2');
const base = ['23:00','24:15',3];
const saturday = ['07:40','07:40',1];
const sunday = ['10:05','12:05',2];
for (const invalid of [
  ['08:00','07:59','2'],['06:50','06:50','2'],['05:00','05:01','3'],
  ['08:60','11:30','4'],['30:00','30:00','1'],['10:00','11:00','1'],
  ['05:50','22:00','0'],['05:50','22:00','601'],['05:00','06:45','2.5']
]) assert.equal(dailyWindow(...invalid),undefined);

const read = (...rows)=>dailyRows(rows).get('101');
assert.deepEqual(read(ordinary,ordinary),{daily:base});
assert.equal(read(ordinary,row('매일','20:00')),undefined);
assert.equal(read(ordinary,holiday,row('일요일')),undefined);
assert.equal(read(ordinary,row('평일','')),undefined);
assert.equal(read(ordinary,row('방학')),undefined);
assert.deepEqual(serviceDays(read(weekend,ordinary)),{wd:base,sat:saturday,sun:base});
assert.deepEqual(serviceDays(read(holiday,ordinary,weekend)),{wd:base,sat:saturday,sun:sunday});
assert.deepEqual(serviceDays(read(ordinary,row('평일','07:40','07:40','1'))),{wd:saturday,sat:base});
const columns = ['101','11','군','L','R','A','B','','07:40 07:40 1',''];
const exceptions = dailyRows([ordinary,weekend]);
assert.deepEqual(attachDaily([columns],exceptions),[[...columns,base.join(' ')]]);
assert.deepEqual(attachDaily([columns],dailyRows([ordinary])),[columns]);
assert.throws(()=>attachDaily([columns,columns],exceptions),/Unexpected route/);

const source = {id:'101',city:'군',no:'11',fromId:'L',toId:'R',from:'A',to:'B',daily:base,sat:saturday,sun:sunday};
const stops = [{id:'L',name:'A',lat:35,lon:127},{id:'R',name:'B',lat:35,lon:128}];
const line = {id:'r1',no:'11',from:'A',to:'B',stops:[0,1],wd:['08:30'],est:['stops','hours','runs']};
const city = {city:'도 군',routes:[line],stops:stops.map(s=>[s.id,s.name,s.lat,s.lon])};
const lookup = dailyLookup([source],stops);
assert.equal(lookup(city).get('r1'),source);
assert.throws(()=>lookup({...city,routes:[line,{...line,no:'12'}]}),/Duplicate local/);
assert.throws(()=>dailyLookup([source,source],stops),/Duplicate national/);
assert.throws(()=>dailyLookup([source],[...stops,stops[0]]),/Duplicate national/);
assert.equal(dailyLookup([source,{...source,id:'102',no:'11-1'}],stops)(city).size,0);
assert.equal(lookup({...city,routes:[line,{...line,id:'r2'}]}).size,0);
assert.equal(lookup({...city,stops:[['L','A',35.01,127],city.stops[1]]}).size,0);
for (const patch of [
  {from:'C'},{stops:[1,0]},{turn:1},{sat:['09:15']},{no:'11-1'},{est:['stops','runs']},{id:'x123456789'}
]) assert.equal(lookup({...city,routes:[{...line,...patch}]}).size,0);
assert.throws(()=>lookup({...city,routes:[{...line,dailyId:'102'}]}),/Review unmatched/);
const service = useDaily(line,source);
assert.deepEqual(service.est,['stops']);
assert.deepEqual(service.sat,['07:40']);
assert.deepEqual(service.sun,['10:05','12:05']);
assert.deepEqual(scheduledDay(service,calendar('2026-05-05',null).today),{departures:[605,725],estimated:false});
assert.deepEqual(scheduledDay(service,calendar('2026-05-04',null).today),{departures:[1380,1418,1455],estimated:true});
const output = execFileSync(process.execPath,['scripts/bus/find.mjs','--routes','해남군'],{encoding:'utf8'});
assert.ok(output.includes('155\t초송 ~ 해남종합버스터미널\t평일 10:30 10:30 1\t토 10:30 10:30 1\t일 10:30 10:30 1'));
console.log('Daily service ingestion, CLI, calendar and ambiguity checks passed');
