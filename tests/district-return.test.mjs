import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parkBuses } from '../public/app-ext/regional/district/park-bus-index.js';
import { change,parkList,parkTrips,PAGE } from '../public/app-ext/regional/district/park-bus-core.js';
import { journeys,returnIndex } from '../public/app-ext/regional/district/rural-service.js';
import { urls as rural } from '../public/app-ext/regional/district/rural-index.js';
import { urls as village } from '../public/app-ext/regional/district/village-index.js';

const read = url=>JSON.parse(readFileSync(url));

test('Empty filters preserve the choice until explicit navigation',()=>{
  const pack = {
    parks:[['Park',0,0,0,'2025-03-01',0,4]],
    lines:[['A',1,0],['B',1,0],['C',1,0]],
    legs:[[0,0,0],[1,0,1],[0,1,0],[1,1,2]],
  };
  const s = {pack,park:0,trip:1,day:1,back:0};
  const back = change(s,'back');
  assert.equal(back.trip,1);
  assert.equal(change(change(back,'day4'),'day1').trip,1);
  assert.equal(change(back,'out').trip,1);
  assert.equal(change(change(back,'earlier'),'out').trip,0);
  assert.equal(s.trip,1);
});

test('Park returns keep an available interchange and restore the list page',()=>{
  for (const url of Object.values(parkBuses)) {
    const pack = read(url);
    for (const day of [1,2,4]) for (const strict of [false,true]) {
      const state = {pack,day,strict,pos:{x:0,z:0},back:0};
      for (const [i,{id:park}] of parkList(state).entries()) {
        const page = Math.floor(i/PAGE);
        const s = {...state,park,page,trip:0};
        const inbound = parkTrips({...s,back:1},park);
        for (const [trip,[hub,,line]] of parkTrips(s,park).entries()) {
          const back = change({...s,trip},'back');
          const same = inbound.filter(r=>r[0]===hub);
          const exact = same.find(r=>pack.lines[r[2]][0]===pack.lines[line][0]);
          assert.equal(inbound[back.trip],exact ?? same[0] ?? inbound[0]);
          assert.equal(change(back,'out').trip,trip);
        }
        assert.equal(change(change(change(s,'back'),'out'),'list').page,page);
      }
    }
  }
});

test('Documented service beats an estimated matching number',()=>{
  const pack = {lines:[['A',7,0],['A',7,2],['B',7,0]]};
  const trips = [[1,1,0],[2,0,0],[1,0,1],[1,0,2]].map(leg=>({leg,out:leg[1],both:true}));
  assert.equal(returnIndex({pack,at:0},trips),3);
  assert.equal(returnIndex({pack,at:0},trips.slice(0,3)),2);
  assert.equal(returnIndex({pack,at:0},trips.slice(0,2)),-1);
});

for (const [name,urls] of Object.entries({rural,village})) {
  test(name+' returns never cross destinations or invent a reverse trip',()=>{
    for (const url of urls) {
      const pack = read(url);
      for (const day of [1,2,4]) for (const index of pack.names.keys()) {
        const s = {pack,day,index,kind:null};
        const trips = journeys(s);
        for (const [at,t] of trips.entries()) {
          const reverse = returnIndex({...s,at},trips);
          if (!t.both) {
            assert.equal(reverse,-1);
            continue;
          }
          const chosen = trips[reverse];
          assert.equal(chosen.leg[0],t.leg[0]);
          assert.notEqual(chosen.out,t.out);
          const number = pack.lines[t.leg[2]][0];
          const exact = trips.find(v=>v.out!==t.out && v.leg[0]===t.leg[0] &&
            !pack.lines[v.leg[2]][2] && pack.lines[v.leg[2]][0]===number);
          if (exact) assert.equal(chosen,exact);
          assert.equal(returnIndex({...s,at:reverse,opposite:at},trips),at);
        }
      }
    }
  });
}
