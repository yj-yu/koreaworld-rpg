import test from 'node:test';
import assert from 'node:assert/strict';
import { progress, readBook, stations } from '../public/app-ext/regional/district/ticket-progress.js';

// Synthetic stops keep the boundary tests independent of data rebakes.
function sample(name='강촌역') {
  return {
    station:[name,0,0], board:['역 앞',80,0], village:['마을회관',1000,0],
    returnBoard:['마을회관 건너편',1010,5], back:['역 건너편',-100,0],
    area:'강원 춘천시', town:'가상면', line:'10', returnLine:'12', next:'삼거리'
  };
}
const at = (x,z=0)=>({x,z});
const reload = book=>readBook(JSON.parse(JSON.stringify(book)));

test('outbound and return check-ins survive reload and use the original itinerary',()=>{
  const selection = sample();
  const start = progress(undefined,selection,at(27,36),'start');
  assert.equal(start.status,'started');
  selection.village[1] = 500;
  const first = reload(start.book);
  assert.ok(start.book.active.run);
  assert.deepEqual(first.active,{step:'village',trip:sample(),run:start.book.active.run});
  assert.equal(progress(first,null,at(-100),'visit').status,'far');
  assert.equal(progress(first,selection,at(500),'visit').status,'far');
  const visit = progress(first,null,at(955),'visit');
  assert.equal(visit.status,'visited');
  assert.equal(first.active.step,'village');
  assert.equal(visit.book.active.step,'return');
  assert.equal(progress(visit.book,null,at(955),'visit').status,'far');
  assert.equal(progress(visit.book,null,at(0),'visit').status,'far');
  const finish = progress(reload(visit.book),null,at(-55),'visit');
  assert.deepEqual(finish,{status:'earned',book:{active:null,earned:['강촌역']}});
  assert.deepEqual(visit.book.earned,[]);
  assert.equal(progress(finish.book,null,at(-55),'visit').status,'invalid');
  assert.equal(progress(finish.book,sample(),at(0),'start').status,'owned');
});

test('cancel discards only the current trip and concurrent starts cannot overwrite it',()=>{
  const before = {active:null,earned:['양동역']};
  const {book} = progress(before,sample(),at(0),'start');
  for (const [action,status] of [['start','busy'],['skip','invalid']]) {
    assert.deepEqual(progress(book,sample('남춘천역'),at(0),action),{status,book});
  }
  const returning = progress(book,null,at(1000),'visit').book;
  for (const active of [book,returning]) {
    assert.deepEqual(progress(active,null,null,'cancel'),{status:'cancelled',book:before});
    assert.ok(active.active);
  }
  assert.equal(progress(before,null,null,'cancel').status,'invalid');
});

test('invalid positions cannot check in even if a coordinate would coerce to zero',()=>{
  for (const p of [null,{},at('0'),at(NaN),at(0,Infinity),at(45.001),at(27,36.01)]) {
    assert.equal(progress(null,sample(),p,'start').status,'far');
  }
});

test('load strips unrelated data and retains only valid unique rewards',()=>{
  const trip = {...sample(),station:['강촌역',0,0,1,'강원 춘천시'],extra:true};
  const raw = {earned:['양동역',null,'양동역','서울역',{}],active:{trip,step:'return'}};
  assert.deepEqual(readBook(raw),{earned:['양동역'],active:{trip:sample(),step:'return'}});
  assert.equal(readBook({...raw,earned:['강촌역']}).active,null);
  assert.equal(readBook({active:{trip,step:'earned'}}).active,null);
  assert.deepEqual(readBook({earned:'강촌역'}),{earned:[],active:null});
  assert.deepEqual(readBook(null),{earned:[],active:null});
});

test('invalid, remote and overlapping stops cannot create or resume a trip',()=>{
  for (const fields of [
    {station:['서울역',0,0]}, {station:['강촌역',NaN,0]}, {village:['회관',90,0]},
    {village:['회관',-185,0]}, {board:['승차',221,0]}, {back:['귀환',0,-221]},
    {returnBoard:null}, {next:'<삼거리>'}, {line:' '}, {town:'면'.repeat(97)}, {area:42}
  ]) {
    const trip = {...sample(),...fields};
    assert.equal(progress(null,trip,at(0),'start').status,'invalid');
    assert.equal(readBook({active:{step:'return',trip}}).active,null);
  }
});

test('only the four stations with playable routes can issue souvenirs',()=>{
  assert.deepEqual(new Set(stations),new Set(['강촌역','남춘천역','춘천역','양동역']));
  assert.equal(progress(null,sample('용문역'),at(0),'start').status,'invalid');
  assert.deepEqual(readBook({earned:['용문역','양동역']}).earned,['양동역']);
  let book;
  for (const station of stations) {
    book = progress(book,sample(station),at(0),'start').book;
    book = progress(book,null,at(1000),'visit').book;
    book = progress(book,null,at(-100),'visit').book;
  }
  assert.equal(book.earned.length,4);
  assert.deepEqual(reload(book).earned,stations);
});