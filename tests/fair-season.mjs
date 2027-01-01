import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarRegions,calendarCounts} from '../public/journey/culture-calendar-core.js';
import {empty,seedOf,tents,theme,decode,begin,finish,ledger,total,progress} from '../public/journey/fair/season.js';

const raw=JSON.parse(readFileSync(new URL('../public/journey/culture-months.json',import.meta.url)));
const {districts}=calendarRegions(raw,[],{x:0,z:0});
const [first,second]=[...districts.keys()];
const roundTrip=s=>decode(JSON.stringify(s),districts);
const complete=(state,score)=>tents.reduce((s,key)=>finish(s,key,score),state);
let towns=0,dates=0;
for (const [name,record] of districts) {
  const [f,p]=calendarCounts(record);
  const seeds=new Set();
  for (let month=1;month<=12;month++) {
    if (!(f[month-1] || p[month-1])) continue;
    dates++;
    for (const level of [1,2,3]) {
      const start=begin(empty(),name,month,level);
      assert.deepEqual(roundTrip(start),start);
      assert.notEqual(theme(month,true),theme(month,false));
      for (const tent of tents) {
        const seed=seedOf(start.active,tent);
        assert.equal(seed,seedOf(roundTrip(start).active,tent));
        assert.ok(!seeds.has(seed));
        seeds.add(seed);
      }
      const end=complete(start,level);
      assert.deepEqual(roundTrip(end),end);
      assert.equal(total(end.book[0]),4*level);
    }
  }
  towns++;
}
assert.ok(towns>=190 && dates>towns);
const start=begin(empty(),first,3,1);
assert.throws(()=>begin(start,second,3,1));
assert.throws(()=>finish(start,'crew',3));
assert.throws(()=>finish(start,'constructor',2));
for (const score of [-1,0,4,2.2,NaN,'2',null]) assert.throws(()=>finish(start,'stage',score));
const partial=finish(start,'parade',1);
assert.throws(()=>finish(partial,'parade',3));
assert.deepEqual(start.active.results,[]);
const low=complete(start,1);
const high=complete(begin(low,first,3,1),3);
const lower=complete(begin(high,first,3,1),2);
assert.deepEqual(lower.book,high.book);
assert.equal(total(lower.book[0]),12);
assert.notEqual(seedOf(low.book[0],'crew'),seedOf(high.book[0],'crew'));
const both=complete(begin(lower,second,3,1),2);
assert.deepEqual(progress(both.book),{places:2,perfect:1,months:1,stars:20});
const other=complete(begin(both,second,3,2),3);
assert.equal(other.book.length,3);
const differentMonth=complete(begin(other,second,4,2),3);
assert.equal(progress(differentMonth.book).months,2);
let state=empty();
for (const name of districts.keys()) state=complete(begin(state,name,2,2),3);
assert.equal(state.book.length,120);
assert.deepEqual(roundTrip(state),state);
assert.ok(!state.book.some(item=>item.district===first));
for (const bad of [
  null,{},[],{...low,round:-1},{...low,book:[...low.book,...low.book]},
  {...low,active:low.book[0]},{...start,active:{...start.active,month:0}},
  {...start,active:{...start.active,district:'unknown'}},
  {...start,active:{...start.active,level:4}},
  {...start,active:{...start.active,results:[{tent:'crew',stars:2}]}},
  {...partial,active:{...partial.active,results:Array(2).fill({tent:'parade',stars:3})}},
]) assert.throws(()=>roundTrip(bad));
let value=null;
const storage={getItem:()=>value,setItem:(_,v)=>{value=v;}};
const a=ledger(storage,districts),b=ledger(storage,districts);
a.commit(partial);
assert.equal(a.offline,false);
b.commit(low);
assert.equal(b.offline,true);
assert.deepEqual(b.data,low);
assert.deepEqual(ledger(storage,districts).data,partial);
const blocked=ledger(undefined,districts);
blocked.commit(high);
assert.equal(blocked.offline,true);
assert.deepEqual(blocked.data,high);
value='{';
const corrupt=ledger(storage,districts);
corrupt.commit(high);
assert.equal(corrupt.offline,true);
assert.equal(value,'{');
value=JSON.stringify(low);
const full=ledger({...storage,setItem(){throw Error('Quota');}},districts);
full.commit(high);
assert.equal(full.offline,true);
assert.deepEqual(ledger(storage,districts).data,low);
console.log({towns,dates,levels:3,album:state.book.length});

const {recordEncore,workshops}=await import('../public/journey/fair/season.js');
let extra=both;
const historic=both.book[0];
for (const [i,key] of workshops.entries()) {
  extra=roundTrip(recordEncore(extra,historic,key,3));
  extra=recordEncore(extra,historic,key,1);
  assert.equal(extra.book[0].encore[i],3);
  assert.equal(total(extra.book[0]),total(historic));
}
assert.deepEqual(historic.encore,[0,0,0]);
const replay=complete(begin(extra,second,3,1),3);
assert.deepEqual(replay.book[0].encore,[3,3,3]);
assert.throws(()=>recordEncore(replay,historic,'garden',1));
assert.throws(()=>recordEncore(extra,historic,'stage',2));
assert.throws(()=>recordEncore(extra,historic,'garden',0));
assert.throws(()=>roundTrip({...extra,book:[{...historic,encore:[1,2,4]}]}));
