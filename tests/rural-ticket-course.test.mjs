import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { routes } from '../public/app-ext/regional/district/ticket-routes.js';
import { resolveTrip } from '../public/app-ext/regional/district/ticket-course.js';
import { progress } from '../public/app-ext/regional/district/ticket-progress.js';
import { ruralGuide } from '../public/app-ext/regional/district/rural-guide.js';

const read = url=>JSON.parse(readFileSync(url));
const at = ([,x,z])=>({x,z});

test('Every suggested village supports a full trip with a real return service',async()=>{
  for (const route of routes) {
    const trip = await resolveTrip(route,1,read);
    assert.ok(trip,route.village);
    assert.equal(trip.station[0],route.station);
    let result = progress(null,trip,at(trip.station),'start');
    assert.equal(result.status,'started',route.village);
    result = progress(result.book,null,at(trip.village),'visit');
    assert.equal(result.status,'visited');
    result = progress(result.book,null,at(trip.back),'visit');
    assert.deepEqual(result.book.earned,[route.station]);
  }
});

test('Booklet is lazy and an interrupted selection cannot start a trip',async()=>{
  let requests = 0;
  const abort = new AbortController();
  const run = (action,previous)=>ruralGuide(action,{previous,signal:abort.signal},url=>{
    requests++;
    abort.abort();
    return read(url);
  });
  const menu = await run('open');
  assert.match(menu.head,/district:rural:ticketbook/);
  const book = await run('ticketbook',menu);
  assert.match(book.head,/ticketroute0/);
  assert.equal(requests,0);
  await assert.rejects(run('ticketroute999',book));
  await assert.rejects(run('ticketroute0',book),{name:'AbortError'});
  assert.equal(requests,1);
});