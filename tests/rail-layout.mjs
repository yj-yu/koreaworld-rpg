// The waiting halls of all 63 mainline stations: what stands in them, and that nobody walks into it.
import assert from 'node:assert/strict';
import { railNetwork } from '../public/metro/intercity.js';
import { hubPlan } from '../public/metro/rail-hubs.js';
import { SEAT, aimBench, blocked, busyAt, railLayout, riders, slide, turnAt } from '../public/metro/rail-layout.js';

const {stations}=railNetwork({lat:37.5665,lon:126.978,kx:88000,kz:111000});
assert.equal(stations.length,63);
assert.ok(stations.every(s=>hubPlan && riders[s.name]>0),'riders of every station');
let seats=0,units=0;
for(const s of stations) for(const side of [null,-1,1]) {
  const {plan}=s.hub, half=plan?plan.width/2:40, span=plan?plan.depth:30;
  const mouths=(plan?plan.doors:[0,-10,10,-20,20]).map(x=>({x}));
  const connection=side && {side,x:side*half,z:span/2};
  const l=railLayout(s,{half,mouths,connection},span,0), at=s.name+' '+side;
  const kinds=new Set(l.shops.map(q=>q.kind));
  assert.ok(kinds.has('tickets'),at+' tickets');
  assert.ok(kinds.has('toilets'),at+' toilets');
  assert.ok(kinds.has('machines') || l.things.some(q=>q.kind==='kiosk'),at+' ticket machine');
  assert.ok(l.seats.length>=8,at+' seats '+l.seats.length);
  if(riders[s.name]>10000) assert.ok(kinds.has('store') && kinds.has('cafe') && l.things.some(q=>q.kind==='desk'),at+' shops and desk');
  // Everything stands inside the walls, nothing in anything else.
  l.solids.forEach((a,i)=>{
    assert.ok(a.every(Number.isFinite) && a[0]>-half-.01 && a[2]<half+.01 && a[1]>-.5 && a[3]<span+.51,at+' inside '+a);
    for(const b of l.solids.slice(i+1))
      assert.ok(a[2]<b[0]+.02 || b[2]<a[0]+.02 || a[3]<b[1]+.02 || b[3]<a[1]+.02,at+' overlap '+a+' and '+b);
  });
  // The ways the walk is guided along stay free: door to aisle to trains, and the transfer passage.
  if(!l.seoul) for(const [[a,b],[c,d]] of l.ways) for(let i=0;i<=60;i++)
    assert.ok(!blocked(l,a+(c-a)*i/60,Math.min(b+(d-b)*i/60,span-.31)),at+' way '+[a,b,c,d]);
  // Nobody is part of the furniture, two people never share a place, and every seat is a seat.
  const all=[...l.people.staff,...l.people.guests];
  for(const p of l.people.guests) if(p.seat==null) assert.ok(!l.solids.some(([x0,v0,x1,v1])=>p.x>x0 && p.x<x1 && p.v>v0 && p.v<v1),at+' guest in '+p.x+','+p.v);
  all.forEach((p,i)=>all.slice(i+1).forEach(q=>assert.ok(Math.hypot(p.x-q.x,p.v-q.v)>.45,at+' two people at '+p.x+','+p.v)));
  for(const q of l.seats) assert.ok(blocked(l,q.x,q.v) && !blocked(l,q.x,q.v+q.s*.68),at+' seat reached from the front');
  seats=Math.max(seats,l.seats.length); units=Math.max(units,kinds.size);
}
// Busier stations have more of everything.
const make=name=>{ const s=stations.find(s=>s.name===name),{plan}=s.hub; return railLayout(s,{half:plan.width/2,mouths:plan.doors.map(x=>({x}))},plan.depth,0); };
const big=make('부산'),small=make('전의');
assert.ok(big.seats.length>small.seats.length*3 && big.people.guests.length>small.people.guests.length && big.people.walkers>small.people.walkers);
// Walking: along a bench, round a column met head on, never into either.
const {kind,...bench}=big.things.find(q=>q.kind==='bench');
let p=[bench.x,bench.v-1.1];
for(let i=0;i<60;i++) { p=slide(big,...p,p[0],p[1]+.1); assert.ok(!blocked(big,...p)); }
assert.ok(p[1]<bench.v,'a long bench stops a walk into its middle');
const c=big.columns[0];
p=[c.x+.1,c.v-1.5];
for(let i=0;i<60;i++) { p=slide(big,...p,p[0],p[1]+.1); assert.ok(!blocked(big,...p)); }
assert.ok(p[1]>c.v+.6,'round a column');
// A free seat in front is offered, a taken one and one behind the back are not.
const seat=big.seats[0], front=[seat.x,seat.v+seat.s*.8];
const got=aimBench(big,...front,0,-seat.s,()=>false);
assert.ok(got && Math.abs(got.x-seat.x)<SEAT && got.s===seat.s);
assert.ok(aimBench(big,...front,0,-seat.s,i=>i===got.i)?.i!==got.i);
assert.equal(aimBench(big,0,.6,0,1,()=>false),null);
assert.ok(busyAt(8)>busyAt(13) && busyAt(13)>busyAt(23.5) && busyAt(3)<.05 && busyAt(27)===busyAt(3));
assert.ok(turnAt(20,-1).x<0);
console.log('[PASS] waiting halls of',stations.length,'stations, up to',seats,'seats and',units,'kinds of counters');
