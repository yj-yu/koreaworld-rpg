import assert from 'node:assert/strict';
import test from 'node:test';
import {walker, loadTickets, saveTickets} from '../public/app-ext/regional/district/ticket-player.js';

function mock(t, name, descriptor) {
  const original = Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{configurable:true,...descriptor});
  t.after(()=>{
    if (original) Object.defineProperty(globalThis,name,original);
    else delete globalThis[name];
  });
}

test('stamp samples the current grounded position, including a sprint with the swim hook installed', t=>{
  const game = {};
  mock(t,'__game',{value:game});
  assert.equal(walker(),null);
  const pos = {x:0,y:21,z:-456};
  const base = {mode:'walk',onGround:true,pos,swim(){}};
  game.st = base;
  const first = walker();
  pos.x = 23;
  assert.deepEqual(first,{x:0,z:-456});
  game.st = {...base,sprint:true};
  assert.deepEqual(walker(),{x:23,z:-456});
  for (const changes of [
    {mode:'drive'}, {mode:'fly'}, {onGround:false}, {seat:{}}, {bike:true},
    {swimP:{on:true}}, {swimP:{on:false,climb:.8}}, {metro:{}}, {busRide:{}},
    {airRide:{}}, {boatRide:{}}, {hallEye:{}}, {stay:{}}, {airView:{inside:true}},
    {pos:null}, {pos:{x:'1',z:0}}, {pos:{x:1,z:Infinity}}, {pos:{x:NaN,z:0}}
  ]) {
    game.st = {...base,...changes};
    assert.equal(walker(),null,JSON.stringify(changes));
  }
  game.st = base;
  game.traffic = {riding:{}};
  assert.equal(walker(),null);
  game.traffic.riding = false;
  mock(t,'document',{value:{body:{matches:selector=>selector.includes('.metro-inside')}}});
  assert.equal(walker(),null);
});

test('ticket book survives a fresh read without changing other phone data', t=>{
  const key = 'seoulworld-rpg.rural-tickets.v1';
  const phone = 'seoulworld-rpg.phone.v1';
  const store = new Map([[phone,'untouched']]);
  mock(t,'localStorage',{value:{
    getItem:k=>store.get(k) ?? null,
    setItem:(k,v)=>store.set(k,v)
  }});
  assert.equal(loadTickets(),null);
  for (const raw of ['{','null','false','[]','"invalid"']) {
    store.set(key,raw);
    assert.equal(loadTickets(),null);
  }
  const book = {active:null,earned:['용문역']};
  assert.equal(saveTickets(book),true);
  book.earned.length = 0;
  const circular = {};
  circular.active = circular;
  assert.equal(saveTickets(circular),false);
  assert.equal(saveTickets(null),false);
  assert.deepEqual(loadTickets(),{active:null,earned:['용문역']});
  assert.equal(store.get(phone),'untouched');
  store.delete(key);
  assert.equal(loadTickets(),null);
});

test('disabled storage and quota errors do not report a successful stamp', t=>{
  const book = {active:null,earned:[]};
  mock(t,'localStorage',{get(){ throw new Error('disabled'); }});
  assert.equal(loadTickets(),null);
  assert.equal(saveTickets(book),false);
  Object.defineProperty(globalThis,'localStorage',{value:{setItem(){ throw new Error('quota'); }}});
  assert.equal(saveTickets(book),false);
});