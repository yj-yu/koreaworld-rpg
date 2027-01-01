import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { fruit, planYear, date, weather } from '../public/journey/orchard/years.js';
import { initial, choices, tend, nextVigour, jobs } from '../public/journey/orchard/work.js';
import { lot, gradeShipment, suggestion, retryAt, compareDates } from '../public/journey/orchard/packing.js';
import { begin, advance, readLedger, restore, writeLedger, score } from '../public/journey/orchard/ledger.js';
import { PICKED, YEAR, treePickingDay } from '../public/grounds/orchards/year.js';
import { PRODUCE } from '../public/journey/market-directory-core.js';

const data = JSON.parse(readFileSync('public/data/market-directory.json'));
const en = JSON.parse(readFileSync('public/i18n/en.json'));
const digits = new Set(data.rows.filter(row=>row[6]&PRODUCE).map(row=>row[5]));

test('day numbers come from the tree calendar and preserve the five-day cycle across months',()=>{
  assert.equal(digits.size,5);
  assert.equal(new Set(fruit.map(f=>f.id)).size,fruit.length);
  for (const f of fruit) {
    assert.ok(en[f.title] && en[f.brief]);
    const from = treePickingDay(f.id,f.look);
    assert.ok(from >= YEAR[f.id].pick[0]);
    assert.ok(from + PICKED <= YEAR[f.id].pick[1]);
    const all = [];
    for (const digit of digits) {
      const plan = planYear(f,0,digit);
      assert.equal(plan.from,from);
      assert.ok(plan.dates.length >= 2);
      for (const day of plan.dates) {
        const n = Number(date(day).slice(-2));
        assert.ok(n%10 === digit || n%10 === (digit+5)%10);
        all.push(day);
      }
    }
    assert.deepEqual(all.sort((a,b)=>a-b),Array.from({length:PICKED},(_,i)=>from+i));
  }
  assert.ok(treePickingDay('apple',3)<treePickingDay('apple',4));
  for (const name of Object.values(weather)) assert.ok(en[name]);
  for (const {name,effect} of Object.values(jobs)) assert.ok(en[name] && en[effect]);
});

function witness(orchard,digit) {
  let game = begin(orchard,digit);
  function move(command) {
    const old = JSON.stringify(game);
    const next = advance(game,command);
    assert.equal(JSON.stringify(game),old);
    assert.ok(next,orchard.id + ' / ' + digit + ' / ' + command);
    assert.deepEqual(restore(orchard,digit,next.moves),next);
    assert.deepEqual(restore(orchard,digit,next.moves.slice(0,-1)),game);
    if (next.phase !== 'done') {
      const raw = JSON.parse(JSON.stringify(writeLedger(null,next)));
      assert.deepEqual(readLedger(raw,digit).current,next);
    }
    game = next;
  }
  for (let year=0;year<3;year++) {
    for (let i=0;i<4;i++) move(['work',choices(game.plan,i)[0]]);
    const day = game.plan.dates.find(d=>d-game.plan.from>=6);
    move(['pick',day,day]);
    const offer = suggestion(game.plan.order,game.batch);
    assert.ok(offer.met);
    move(['pack',...offer.amounts]);
    if (year < 2) move(['invest',['crew','liner'][year]]);
  }
  assert.equal(game.phase,'done');
  assert.equal(game.moves.length,20);
  assert.equal(game.rounds.length,3);
  assert.equal(advance(game,['invest','store']),null);
  return game;
}

test('three consecutive successful years are possible for every orchard and market cycle',()=>{
  let ledger;
  for (const f of fruit) for (const digit of digits) {
    const game = witness(f,digit);
    const prior = ledger?.ranks?.[f.id] || 0;
    ledger = writeLedger(ledger,game);
    assert.equal(readLedger(ledger,digit).current,null);
    assert.equal(ledger.ranks[f.id],Math.max(prior,score(game)));
  }
  assert.equal(Object.keys(ledger.ranks).length,fruit.length);
});

test('replay rejects out-of-order work, overspending, fabricated dates, unknown equipment and extra commands',()=>{
  const f = fruit[0];
  const start = begin(f,2);
  assert.equal(advance(start,['pack',1,1,1]),null);
  assert.equal(advance(start,['work','shade']),null);
  assert.equal(advance(start,['work','__proto__']),null);
  assert.equal(tend(start.plan,initial(2,0),'renew'),null);
  assert.equal(restore(f,2,new Array(21)),null);
  assert.equal(restore(f,2,[null]),null);
  const game = witness(f,2);
  const first = restore(f,2,game.moves.slice(0,4));
  assert.equal(advance(first,['pick',first.plan.until+1,first.plan.from]),null);
  const market = first.plan.dates[0];
  assert.equal(advance(first,['pick',market,market+1]),null);
  assert.equal(advance(first,['pick',market,market-.5]),null);
  const second = restore(f,2,game.moves.slice(0,13));
  assert.equal(second.phase,'invest');
  assert.equal(advance(second,['invest','crew']),null);
  assert.equal(advance(second,['invest','constructor']),null);
  const bad = { version:1,ranks:{ apple:1000,pear:-1 },runs:{ 2:{ id:'unknown',moves:[] } } };
  assert.deepEqual(readLedger(bad,2),{ records:{},current:null });
});

test('saving one cycle preserves the other four and never stores market identities',()=>{
  let ledger;
  for (const digit of digits) ledger = writeLedger(ledger,begin(fruit[digit],digit));
  const game = witness(fruit[1],1);
  ledger = writeLedger(ledger,game);
  assert.equal(Object.keys(ledger.runs).length,4);
  for (const d of [2,3,4,5]) {
    assert.deepEqual(Object.keys(ledger.runs[d]).sort(),['id','moves']);
    assert.equal(readLedger(ledger,d).current.orchard.id,fruit[d].id);
  }
  assert.equal(readLedger({ ...ledger,version:99 },3).current,null);
});

test('carry-over, chilled storage and fruit cushioning change distinct quantities',()=>{
  const f = fruit[2];
  const plan = planYear(f,0,1);
  const state = ['renew','thin','bag','sort'].reduce((s,k)=>tend(plan,s,k),initial());
  assert.equal(nextVigour(state),4);
  assert.equal(state.count,9);
  const last = plan.dates.at(-1);
  const local = lot(f,plan,state,[],last,last-3);
  const chilled = lot(f,plan,state,['store'],last,last-3);
  const soft = lot(f,plan,state,['store','liner'],last,last-3);
  assert.equal(local.stored,2);
  assert.equal(chilled.stored,0);
  assert.equal(chilled.stock-local.stock,2);
  assert.equal(soft.premium,chilled.premium+1);
  assert.equal(soft.stock,chilled.stock);
});

test('independent packing search agrees on the best feasible score',()=>{
  for (const order of ['juice','gifts','fair']) {
    for (let stock=0;stock<=10;stock++) for (let premium=0;premium<=stock;premium++) {
      const batch = { demand:[4,3,3],stock,premium };
      let optimum = -1;
      for (let a=0;a<=4;a++) for (let b=0;b<=3;b++) for (let c=0;c<=3;c++) {
        const options = [a,b,c];
        const value = gradeShipment(order,batch,options);
        if (a > premium || a+b+c > stock) {
          assert.equal(value,null);
          continue;
        }
        const filled = [a===4,b===3,c===3];
        const contract = filled[['gifts','fair','juice'].indexOf(order)];
        const met = contract && a+b+c>=8;
        const points = a*4+b*3+c*2+filled.filter(Boolean).length*2;
        assert.equal(value.met,met);
        assert.equal(value.points,points);
        optimum = Math.max(optimum,points+100*Number(contract)+200*Number(met));
      }
      assert.equal(suggestion(order,batch).rank,optimum);
    }
  }
});

test('missed orders lead to the earliest decision the player needs to change',()=>{
  const f = fruit[0];
  const game = witness(f,1);
  const first = game.rounds[0];
  assert.equal(retryAt(f,first,[]).step,'pack');
  const dates = compareDates(f,first.plan,first.state,[]);
  const early = {batch:lot(f,first.plan,first.state,[],dates[0].batch.marketDay,first.plan.from)};
  assert.ok(!suggestion(first.plan.order,early.batch).met);
  assert.equal(retryAt(f,{...first,batch:early.batch},[]).step,'pick');
  const state = { ...first.state, count:1, grade:1 };
  const batch = lot(f,first.plan,state,[],early.batch.marketDay,early.batch.pickDay);
  assert.equal(retryAt(f,{...first,batch,state},[]).step,'work');
  const failed = restore(f,1,[...game.moves.slice(0,5),['pack',0,0,0]]);
  assert.equal(failed.phase,'short');
  assert.equal(advance(failed,['invest','crew']),null);
  assert.equal(restore(f,1,failed.moves.slice(0,-6)).phase,'work');
});
