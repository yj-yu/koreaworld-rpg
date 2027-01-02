// Exercise the same Three mesh and texture the scanner, gate and cabin use.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../src/three-ns.js';
import { gateDisplays } from '../public/airports/displays.js';
import { seats } from '../public/airports/cabin.js';
import { airports } from '../public/airports/layout.js';
import { hubOf } from '../public/airports/hub-flights.js';
import { schedule, closes, opens, departure, period, followTimetable } from '../public/airports/service.js';

const field = airports.find(a => a.code === 'RSU');
const t = field.terminals[0];
const start = schedule(field, t, 1800000000000).start;
const flight = elapsed => schedule(field, t, (start + elapsed) * 1000);
const ticket = f => ({slot:f.slot, number:f.number, to:f.dest.code, label:'12A'});
const rows = [];
const cushions = [];
const context = {
  fillRect(x,y,w,h) {
    if(y===135 && w===26 && h===16)cushions.push({x,chosen:this.fillStyle==='#65f3c1'});
  },
  fillText(value,x,y,size) { rows.push({value,x,y,size}); }
};
const originalDocument = globalThis.document;
const originalLocale = globalThis.__i18n;
let surfaces = 0;
globalThis.document = {documentElement:{lang:'ko'}, createElement(kind) {
  assert.equal(kind,'canvas');
  surfaces++;
  return { getContext:() => context };
}};

function createBoard(hub, site = field, terminal = t) {
  const group = new T.Group();
  const stand = {t:terminal, hub, barrier:{}, cabin:{material:{}}, moveCheckpoint(n){ this.checking=n; }};
  gateDisplays(T,group,stand,(_,x,z,y)=>[x,y,z],site);
  assert.equal(group.children.length,1);
  const texture = stand.screen.material.map;
  assert.deepEqual([texture.image.width,texture.image.height],[768,hub?384:960]);
  const render = (run, changes={}) => {
    const before = texture.version;
    stand.status(run,{open:run.open,checking:0,...changes});
    assert.equal(stand.screen.material.map,texture);
    assert.equal(texture.version,before+1);
    return band => rows.filter(r=>Math.floor(r.y/192)+(hub?1:0)===band).map(r=>r.value).join(' ');
  };
  const paint = (run,state) => {
    rows.length=0;
    cushions.length=0;
    return render(run,state);
  };
  return {stand, texture, paint};
}

try {
  const {stand, texture, paint} = createBoard();
  const run = flight(30);
  const pass = ticket(run);
  // Compare every diagram with the real cabin, including the narrower
  // first and business rows. Positive cabin x is on the aircraft left.
  for(const seat of seats){
    const ordered=seats.filter(s=>s.row===seat.row).sort((a,b)=>b.x-a.x);
    paint(run,{pass:{...pass,label:seat.label}});
    assert.equal(cushions.length,ordered.length);
    assert.deepEqual(cushions.map(c=>c.chosen),ordered.map(s=>s===seat));
    assert.ok(cushions.every((c,i)=>!i || c.x>cushions[i-1].x+26));
    const half=ordered.length/2;
    assert.ok(cushions[half].x-cushions[half-1].x>50);
  }
  for(const label of ['1B','3E','12AA','0F']){
    paint(run,{pass:{...pass,label}});
    assert.equal(cushions.length,0);
  }
  const state = {pass, open:true, checking:0};
  let read = paint(run,state);
  assert.ok(read(0).includes(run.number));
  assert.ok(read(0).includes(pass.label) && read(1).includes(pass.label));
  assert.ok(!read(0).includes('수하물 접수'));
  const version = texture.version;
  for(let i=0;i<60;i++) stand.status(run,{...state,checking:i/1000});
  assert.equal(stand.checking,.059,'scanner still moves between canvas refreshes');
  assert.equal(texture.version,version,'steady scanner step does not upload another texture');

  // Bag drop mutates the pass object in place. The cache compares values.
  pass.tag = 'KO765432';
  read = paint(run,state);
  assert.ok(read(0).includes('수하물 접수'));
  assert.ok(rows.every(r=>r.y<576),'tag changes leave the departure list in place');
  read = paint(flight(31),state);
  assert.ok(read(2).includes('71s'));
  assert.ok(rows.every(r=>r.y>=192),'a countdown leaves the scanner and printed pass intact');
  assert.ok(rows.every(r=>r.y<576),'countdown does not repaint three departure rows');
  assert.ok(!rows.some(r=>r.value.includes(pass.tag)),'claim number stays private');
  read = paint(run,{...state,pass:{...pass,label:'18C'}});
  assert.ok(read(1).includes('18C') && !read(1).includes(pass.label));
  read = paint({...run,number:'KO1010'},state);
  assert.ok(read(0).includes('수속 만료') && read(1).includes('수속 만료'));
  assert.ok(!read(0).includes('수하물 접수'));

  // When boarding closes before departure, the lounge shows the next
  // departure. Those already on the bridge still see their own flight.
  const closed = flight(closes);
  const next = flight(period);
  read = paint(closed,{pass});
  assert.ok(read(3).includes(next.number),'closing switches the departure list');
  assert.ok(read(1).includes(next.number) && read(1).includes('수속 만료'));
  assert.ok(!read(1).includes(pass.label));
  const nextPass = ticket(next);
  // A later pass keeps its seat and baggage receipt while the gate shows the active flight.
  const gateLaterTicket={...nextPass,label:'18D',tag:'KO987654'};
  read=paint(run,{pass:gateLaterTicket});
  assert.ok(read(0).includes(gateLaterTicket.number) && read(0).includes(gateLaterTicket.to));
  assert.ok(read(0).includes('18D') && read(0).includes('기체 오른쪽 / 통로'));
  assert.ok(read(0).includes('수하물 접수') && !read(0).includes(gateLaterTicket.tag));
  assert.ok(read(1).includes(run.number) && read(1).includes('탑승 준비 중'));
  assert.ok(!read(1).includes('18D') && !read(0).includes('수속 만료'));
  read=paint(closed,{pass:gateLaterTicket});
  assert.ok(read(1).includes('18D') && read(0).includes('기체 오른쪽 / 통로'));
  read=paint(closed,{pass:nextPass});
  assert.ok(read(0).includes('기체 왼쪽 / 창가') && !read(0).includes('수하물 접수'));
  read=paint(closed,{pass:{...gateLaterTicket,to:'XXX'}});
  assert.equal(cushions.length,0);
  assert.ok(read(0).includes('수속 만료') && !read(0).includes('18D'));
  assert.ok(!read(0).includes('기체 오른쪽') && !read(0).includes('수하물 접수'));
  // A server clock correction can reopen the previous gate. The kiosk
  // keeps the later departure's seat and receipt until that gate closes.
  const waiting = {...nextPass, tag:'KO321654'};
  const reopened = flight(closes - .001);
  read = paint(reopened,{pass:waiting});
  assert.ok(!read(0).includes('수속 만료') && !read(1).includes('수속 만료'));
  assert.ok(read(0).includes(next.number) && read(0).includes(next.dest.code));
  assert.ok(read(0).includes(waiting.label) && read(0).includes('수하물 접수'));
  assert.ok(read(1).includes(run.number) && read(1).includes('탑승 준비 중'));
  assert.ok(!read(1).includes(waiting.label) && !read(2).includes(next.number));
  assert.ok(!rows.some(r=>r.value.includes(waiting.tag)));
  const paused = texture.version;
  for(let i=0;i<60;i++)stand.status(reopened,{pass:waiting,open:true,checking:0});
  assert.equal(texture.version,paused);
  read = paint(closed,{pass:waiting});
  assert.ok(read(1).includes(next.number) && read(1).includes(waiting.label));
  assert.ok(read(0).includes('수하물 접수'));
  for(const elapsed of [closes, departure, period-.1, period]){
    read = paint(flight(elapsed),{pass:nextPass});
    assert.ok(read(1).includes(nextPass.label));
    assert.ok(read(1).includes('다음 탑승   '+Math.ceil(period+opens-elapsed)+'s'));
    assert.ok(read(2).includes('자동 출발   '+Math.ceil(period+departure-elapsed)+'s'));
  }
  read = paint(closed,{pass,open:true,boarded:true,inCabin:true});
  assert.ok(read(1).includes(run.number) && read(1).includes('출발까지 40s'));
  assert.ok(stand.cabin.material.visible);
  read = paint(flight(departure+.25),{pass,open:true,boarded:true});
  assert.ok(read(1).includes('출발까지 0s') && !read(2).includes('-1s'));

  for(const changes of [{exit:true},{incoming:true},{pass:null}]){
    read = paint(run,{...state,...changes});
    assert.ok(!read(0).includes(pass.label) && !read(1).includes(pass.label));
    assert.ok(!read(0).includes('수하물 접수'));
  }
  const exitState={open:true,checking:0,exit:true,inCabin:true};
  paint(run,exitState);
  const arriving=texture.version;
  for(let i=31;i<75;i++)stand.status(flight(i),exitState);
  assert.equal(texture.version,arriving,'no countdown uploads while walking off the aircraft');
  read=paint(flight(period),exitState);
  assert.ok(read(3).includes(next.number),'arrival mode still refreshes the timetable');
  read=paint(flight(period),{...exitState,exit:false,open:false});
  assert.ok(read(1).includes('다음 탑승'),'return to normal gate countdown');
  // A table reload can leave the current service unchanged. The picker
  // stays the same function even when the following departures change.
  let secondNumber='7770';
  const pick=()=>({to:'CJU',no:'8900',time:'08:30',after:[
    {to:'GMP',no:secondNumber,time:'09:15'}, {to:'CJU',no:'8901',time:'10:00'}
  ]});
  try {
    followTimetable(pick);
    const live=flight(30);
    assert.ok(paint(live)(4).includes('KO7770'));
    secondNumber='7771';
    followTimetable(pick);
    const updated=paint(flight(30));
    assert.ok(updated(4).includes('KO7771') && !updated(4).includes('KO7770'));
    const afterReload=texture.version;
    stand.status(live,{open:true,checking:0});
    assert.equal(texture.version,afterReload,'same revision reuses the refreshed texture');
    let calls=0, number='8902';
    const closedPicker=()=>{ calls++; return {...pick(),no:number}; };
    followTimetable(closedPicker);
    const waiting=flight(closes);
    const snapshot={...waiting};
    assert.ok(paint(waiting)(1).includes('KO8902'));
    const lookups=calls;
    for(let second=1;second<period-closes;second++){
      const countdown=paint({...waiting,left:waiting.left-second,next:waiting.next-second});
      assert.ok(countdown(2).includes((waiting.left+period-second)+'s'));
      assert.equal(calls,lookups,'the next flight is already on the board');
    }
    assert.deepEqual(waiting,snapshot,'next-service countdown leaves the stand clock intact');
    number='8903';
    followTimetable(closedPicker);
    assert.ok(paint(waiting)(1).includes('KO8903'),'a reload replaces the cached next flight');
  } finally {
    followTimetable(undefined);
  }
  globalThis.document.documentElement.lang='en';
  const dictionary=JSON.parse(readFileSync(new URL('../public/i18n/en.json',import.meta.url),'utf8'));
  globalThis.__i18n={tr:s=>dictionary[s]??s};
  read = paint(run,state);
  assert.ok(read(1).includes('Ticket seat') && read(0).includes('Bag checked'));
  read = paint(closed,{pass});
  assert.ok(read(1).includes('Pass expired'));
  read = paint(closed,{pass,open:true,boarded:true});
  assert.ok(read(1).includes('Departs in 40s'));
  assert.equal(surfaces,1);
  const gimpo=airports.find(a=>a.code==='GMP');
  const gate=hubOf(gimpo,gimpo.terminals[0]).gates[0];
  const big=createBoard({deck:gate.deck},gimpo,gate);
  const uv=big.stand.screen.geometry.getAttribute('uv');
  assert.ok(uv.count>=8);
  for(let i=0;i<uv.count;i+=4){
    // The gate fills the top half and each cabin monitor the bottom half.
    const low=i===0?.5:0;
    assert.deepEqual([0,1,2,3].map(j=>uv.getY(i+j)),[low,low,low+.5,low+.5]);
  }
  const hubRun=schedule(gimpo,gate,1800000000000);
  read=big.paint(hubRun,{pass:ticket(hubRun)});
  assert.ok(!read(1).includes('Ticket seat'),'hub departures use their own pass controls');

  // When the other hub terminal is in view, aircraft and barriers must
  // still move. The hidden canvas can wait until this gate is shown.
  big.stand.screen.visible=false;
  const previous=big.texture.version;
  rows.length=0;
  const later=schedule(gimpo,gate,(hubRun.at+61)*1000);
  assert.notEqual(later.slot,hubRun.slot);
  const parked={open:false,checking:1,inCabin:false};
  big.stand.status(later,parked);
  assert.equal(big.texture.version,previous);
  assert.equal(rows.length,0);
  assert.ok(big.stand.barrier.visible && !big.stand.cabin.material.visible);
  assert.equal(big.stand.checking,1);
  big.stand.screen.visible=true;
  read=big.paint(later,parked);
  assert.ok(read(1).includes(later.number) && read(2).includes(later.number));
  assert.ok(rows.every(r=>r.y>=0 && r.y<384),'only the gate and cabin use this atlas');
  big.stand.status(later,parked);
  assert.equal(big.texture.version,previous+1,'showing the new departure paints once');
} finally {
  if(originalDocument===undefined)delete globalThis.document;
  else globalThis.document=originalDocument;
  if(originalLocale===undefined)delete globalThis.__i18n;
  else globalThis.__i18n=originalLocale;
}
console.log('[PASS] Regional scanner and gate, bag privacy, slot rollover, cabin countdown and texture reuse');
