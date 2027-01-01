import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { capitalIndex } from '../public/god/introductions/field-metro.js';
import { interchanges } from '../public/god/introductions/platform-hall.js';
import { nightTrip,nightRoutes } from '../public/god/introductions/night-network.js';
import { watchPlanner } from '../public/god/introductions/night-watch.js';
import { watchBook,resumeWatch } from '../public/god/introductions/night-watch-book.js';

import { nightDesk } from '../public/god/introductions/night-desk.js';
import { nightJournal,unpackNight,nightKey } from '../public/god/introductions/night-journal.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/'+key+'.json',import.meta.url)));
const routines = data('npc/routines');
const graph = cityGraph(data('npc/seoul-citizens').citizens,routines.rel,[],calendar(routines));
const network = capitalIndex(data('subway-stations'));
const routes = nightRoutes(network,interchanges(network));
const trip = nightTrip(graph,routes[0],0);
const planner = watchPlanner(trip);

function memory() {
  return {
    raw:null,writes:0,
    getItem() { return this.raw; },
    setItem(key,value) { this.raw = value; this.writes++; },
    removeItem() { this.raw = null; },
  };
}
function start(store) {
  const journal = nightJournal(() => store);
  journal.open(graph,routes);
  const book = nightDesk(trip);
  journal.capture({ trip,book });
  return { journal,book };
}

test('opt in once, retain a completed itinerary behind a revised draft, restore hints and redo',() => {
  const store = memory();
  const { journal,book } = start(store);
  for (let i = 0; i < 3; i++) book.commit(book.view().revision);
  const best = book.snapshot();
  const file = { trip,book };
  journal.capture(file,best);
  assert.equal(store.raw,null);
  assert.ok(journal.enable());
  journal.capture(file,best);
  assert.equal(store.writes,1);
  book.seek(book.view().revision,1);
  book.propose(book.view().revision,'01.23');
  book.hint(book.view().revision);
  journal.capture(file,best);
  const copy = nightJournal(() => store);
  const result = copy.open(graph,routes);
  assert.equal(result.current,nightKey(routes[0],0));
  assert.equal(copy.open(graph,routes),null);
  const { draft } = copy.get(result.current);
  const restored = nightDesk(trip,draft.orders,draft);
  assert.deepEqual(restored.snapshot(),book.snapshot());
  assert.equal(restored.view().redo,2);
  assert.deepEqual(restored.view().advice,book.view().advice);
  restored.seek(restored.view().revision,3);
  assert.equal(restored.view().state.hold,result.bests.get(result.current).hold);
  assert.ok(copy.remove());
  assert.equal(store.raw,null);
  copy.capture(file,best);
  assert.equal(store.raw,null);
});

test('reject stale graphs, double calls, forged completions and broken envelopes before applying any page',() => {
  const store = memory();
  const { journal } = start(store);
  journal.enable();
  for (const mutate of [
    (p,d) => d.version++,
    (p,d) => d.entries.push(p),
    (p,d) => d.current = 'unknown',
    p => p.stamp++,
    p => p.best = ['0.123'],
    p => p.draft.text = '00.23',
    p => p.draft.cursor = 3,
    p => p.draft.advice = true,
    p => p.draft.orders = ['02.3','03.2'],
    p => p.draft = { ...p.draft,orders:['02.3'],cursor:1,text:'0.23' },
    p => p.duel = { paired:true,phase:'pass',moves:[],advised:1,text:'0.123' },
    p => p.duel = { paired:false,phase:'receipt',moves:[['0.123',4]],advised:0,text:null },
  ]) {
    const d = JSON.parse(store.raw);
    mutate(d.entries[0],d);
    d.sum = fingerprint([d.current,d.entries]);
    assert.equal(unpackNight(JSON.stringify(d),graph,routes),null);
  }
  assert.equal(unpackNight(store.raw.replace('"hints":0','"hints":1'),graph,routes),null);
  assert.equal(unpackNight(' '.repeat(262145),graph,routes),null);
  store.raw = '{';
  const retry = start(store).journal;
  assert.equal(retry.status().error,'invalid');
  assert.equal(retry.enable(),false);
  assert.equal(store.raw,'{');
  assert.ok(retry.remove());
  assert.ok(retry.enable());
});

test('concurrent changes, unavailable storage and write failures never erase an earlier save',() => {
  const store = memory();
  const { journal,book } = start(store);
  journal.enable();
  const initial = store.raw;
  store.setItem = () => { throw Error('quota'); };
  book.commit(book.view().revision);
  assert.equal(journal.capture({ trip,book }),false);
  assert.equal(store.raw,initial);
  store.raw = 'other';
  assert.equal(journal.enable(),false);
  assert.equal(journal.remove(),false);
  assert.equal(journal.status().error,'changed');
  assert.equal(store.raw,'other');
  const blocked = nightJournal(() => { throw Error('blocked'); });
  assert.equal(blocked.open(graph,routes),null);
  blocked.capture({ trip,book });
  assert.equal(blocked.enable(),false);
  assert.equal(blocked.status().error,'access');
});

test('resume each handoff under cover and replay the computer policy with hints intact',async () => {
  await planner.prepare(() => true);
  for (const paired of [true,false]) {
    let book = watchBook(planner,paired);
    const act = (method,...args) => assert.ok(book[method](book.view().revision,...args));
    const restore = () => {
      const before = book.snapshot();
      book = resumeWatch(planner,before);
      assert.deepEqual(book.snapshot(),before);
    };
    for (let i = 0; i < 3; i++) {
      if (!paired) act('advice');
      restore();
      if (!paired) assert.equal(book.view().hints,i+1);
      act('lock');
      if (paired) {
        act('reveal');
        restore();
        assert.equal(book.view().phase,'pass');
        assert.equal(book.view().text,undefined);
        act('reveal');
        act('respond',i);
      } else {
        const bad = book.snapshot();
        bad.moves[i][1] = (bad.moves[i][1]+1)%3;
        assert.equal(resumeWatch(planner,bad),null);
      }
      restore();
      act('next');
    }
    restore();
    assert.equal(book.view().phase,'end');
  }
});
