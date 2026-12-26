// Controlled synthetic geometry on both graph builders, followed by a
// regression on real Seoul road and crossing data.
import { copyEdge } from '../src/traffic/edge.js';
import assert from 'node:assert/strict';
import { mock } from 'node:test';
import { readFileSync } from 'node:fs';
import '../scripts/lib/han-river.mjs';
import { parseArrowsBinary,queryCells } from '../scripts/lib/road-arrows.mjs';
import { MEDIANS } from '../public/structs/road-paint.js';
import { buildRoadGraph, signalPhaseState, viaductEdges, turnOf } from '../src/traffic/index.js';
import { parseSeoulSignals } from '../public/traffic-ext/regional.js';
import { hdNear } from '../public/traffic-ext/hd-roads.js';
import { hdTraffic } from '../public/traffic-ext/hd-traffic.js';
const noControl = e => !e.hd || !e.hd.zones.length && e.hd.fallback == null && !e.hd.mid && !e.hd.control;

function junction(x,z,regional) {
  const graph = buildRoadGraph([
    [2,12,x-100,z,x,z,x+100,z],
    [2,12,x,z-100,x,z,x,z+100]
  ],[],[],'00',undefined,regional ? {arms:1} : undefined);
  if (regional) for (const e of graph.edges) e.kr = 1;
  return graph;
}
const estimate = e => e.sr ??= 13;
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-6, [a,b].join(' vs '));
const sample = (x,z) => ({
  links:[
    [x-87,z+3,x-74,z+3,1,20], [x-33,z+3,x-15,z+3,1,0],
    [x+29,z-3,x+14,z-3,1,0],
  ],
  stops:[
    [x-17,z+.5,x-17,z+6],
    [x+19,z+1,x+19,z+6], // wrong side for the westbound approach
    [x-12,z+3,x-6,z+3], // parallel to the carriageway
  ],
  crossings:[[x-9,z,1,0,6,2],[x+12,z,-1,0,6,2]],
  bumps:[[x-52,z+3,1,0,2.5,1.5]],
  signals:[[x+15,z+6,1],[x+15,z+6,1],[x-12,z-5,11]]
});
for (const [x,z,regional] of [[0,0,false],[175000,267000,true]]) {
  const g = junction(x,z,regional), L = g.lights[0], heads = structuredClone(L[5]);
  const forward = g.edges.find(e => e.el === 0 && e.dx1 === 1);
  const back = g.edges.find(e => e.el === 0 && e.dx1 === -1);
  const reverse = g.edges.find(e => e.v === forward.u);
  const transverse = g.edges.find(e => e.el === 0 && e.dz1 === 1);
  const phase = t => ({...signalPhaseState(L,t,forward.ea)});
  const before = [phase(0),phase(24)];
  let requests = 0, redraws = 0;
  const hd = hdTraffic(g,estimate,() => redraws++,async (u,v,r) => {
    requests++;
    assert.equal(r,500);
    if (u === x && v === z) return sample(x,z);
    throw new Error('offline');
  });
  await hd.update(x,z,0);
  close(forward.sr,17.4);
  close(back.sr,15); // crossing near edge + 1 m
  assert.ok(back.hd && !transverse.hd);
  assert.equal(g.lights.length,1);
  assert.deepEqual([phase(0),phase(24)],before);
  const moved = L.hd(L[5],() => true);
  assert.equal(moved.length,heads.length);
  assert.equal(moved.filter((h,i) => h !== L[5][i]).length,1);
  const pole = moved.find(h => Math.sin(h[3]) > .99);
  assert.equal(pole[0],forward.ea);
  close(pole[1],x+15.16);
  close(pole[2],z+8.35);
  assert.deepEqual(L.hd(L[5],() => false),heads);
  assert.deepEqual(L[5],heads);
  const speed = (e,s,v=15) => hd.speed({motion:[s],len:4},e,v);
  close(speed(forward,20),20/3.6);
  close(speed(reverse,80),15);
  assert.ok(speed(forward,38) < 10 && speed(forward,38) > speed(forward,48));
  close(speed(forward,48),15/3.6);
  close(speed(forward,50),15/3.6);
  close(speed(forward,48,2),2);
  close(speed(reverse,52),15);
  close(speed(forward,91),30/3.6);
  close(speed(transverse,90),15);
  // A siren or a chase: no speed limit, no slowing for an empty crosswalk. Only a bump holds it back.
  for (const who of ['sr','pursuit']) {
    const hurry = s => hd.speed({motion:[s],len:4,[who]:true},forward,33);
    assert.ok(hurry(20) > 15, 'brakes for the bump only'); close(hurry(91),33); close(hurry(48),40/3.6);
  }
  // A short preceding edge must begin braking before the join.
  const prev = {L:30};
  assert.ok(hd.speed({motion:[25],len:4,nf:prev,nx:forward},prev,15) < 15);
  for (let i=0;i<100;i++) await hd.update(x+i,z,0);
  assert.equal(requests,1);
  await hd.update(x,z,1);
  assert.equal(requests,2);
  await hd.update(x+200,z,1);
  assert.equal(redraws,3);
  assert.ok(!forward.hd && !L.hd);
  close(forward.sr,13);
  close(speed(forward,48),15);
  for (let i=0;i<20;i++) await hd.update(x+200,z,1);
  assert.equal(requests,3);
  hd.dispose();
}

// A2 numbers identify links, not counts. On an offset road lane 2
// must be to the right of lane 1 in each direction of travel.
for (const mode of ['both','partial','narrow','reverse','pocket','swap','neighbour','deck','one-way','ambiguous','permuted']) {
  const g=junction(0,0,false), a=g.edges.find(e=>e.el===0&&e.dx1===1), b=g.edges.find(e=>e.v===a.u);
  a.w=b.w=mode==='narrow'?9:12;
  const links=[[-100,-1.1,mode==='partial'?-75:0,-1.1,1,0],[-100,1.8,0,1.8,2,0],
    [0,-4.1,-100,-4.1,1,0],[0,-7.3,-100,-7.3,2,0]];
  if (mode==='reverse') links[0]=[0,-1.1,-100,-1.1,1,0];
  if (mode==='pocket') links[0][4]=91;
  if (mode==='swap') { links[2][4]=2; links[3][4]=1; }
  if (mode==='deck') a.bridge=true;
  if (mode==='one-way') b.ow=1;
  if (mode==='ambiguous' || mode==='permuted') {
    links.push([-100,-2.1,0,-2.1,1,0]);
    if (mode==='permuted') links.reverse();
  }
  if (mode==='neighbour') {
    const id=g.edges.length;
    g.edges.push({...a,id,ow:1,w:2,pts:[-100,-1.1,0,-1.1]});
    for (const ids of g.edgeBuckets.values()) if (ids.includes(a.id)) ids.push(id);
  }
  const hd=hdTraffic(g,estimate,()=>{},async()=>({links}));
  await hd.update(0,0,0);
  for (const e of [a,b]) assert.equal(!!e.hd?.ln?.estimatedMedian,mode==='both',mode);
  if (mode==='both') {
    const {laneOffset}=await import('../src/traffic/lanes.js');
    assert.deepEqual([a.hd.ln.n,b.hd.ln.n],[2,2]);
    close(laneOffset(a,0,1.9,50),1.5);
    close(laneOffset(b,0,1.9,50),1.5);
    // Kerbs arrive after binding. Sample the reverse array in road
    // order. A driveway can also push just the unfiltered left side out.
    a.crA=Float32Array.of(6,6.25,6,6); a.clA=Float32Array.of(6,9,6,6);
    b.crA=Float32Array.of(6,6,5.75,6); b.clA=Float32Array.of(6,6,6.25,6);
    close(laneOffset(a,0,1.9,a.L/3),1.75);
    close(laneOffset(b,0,1.9,b.L*2/3),1.25);
    // Same two through lanes beside a wider mouth. Both car centres
    // must stay a half body width plus the double line away from zero.
    a.crA[1]=7.25;
    for (const [e,s] of [[a,a.L/3],[b,b.L*2/3]]) {
      assert.ok(laneOffset(e,0,1.825,s) > 1.825/2+.22);
      assert.ok(laneOffset(e,1,1.825,s)-laneOffset(e,0,1.825,s) >= 2.4);
    }
    // Where the rendered road has two wide lanes, A2 lane 2 can
    // otherwise sit directly on its only white line.
    a.crA=b.crA=a.clA=b.clA=Float32Array.of(8.75,8.75);
    a.hdDivider=4.15;
    for (const w of [1.825,2.5]) {
      close(laneOffset(a,0,w,50),1.5);
      close(laneOffset(a,1,w,50),5.7);
    }
    // A large surveyed median can press the inside car onto a
    // narrower painted divider. Keep the opposing clearance as well.
    const wide = copyEdge(a,{hdDivider:3.25,hd:{ln:{...a.hd.ln,aligned:(_,i)=>i?5.4:2.3}}});
    close(laneOffset(wide,0,1.825,50),1.85);
    close(laneOffset(wide,1,1.825,50),5.4);
    a.hdDivider=0;
    close(laneOffset(a,1,1.825,50),4.4);
    // A bend loses one half-metre sample to the driveway filter.
    // Restore it only while the paired kerbs fit the painted width.
    a.hdDivider=b.hdDivider=3.25;
    a.crA=b.crA=a.clA=Float32Array.of(6.75,6.75);
    a.crRaw=b.clA=Float32Array.of(7.25,7.25);
    close(laneOffset(a,0,1.9,50),1.75);
    close(laneOffset(b,0,1.9,50),1.25);
    a.crA=b.crA=a.clA=b.clA=Float32Array.of(7.25,7.25);
    a.crRaw=Float32Array.of(10.75,10.75);
    close(laneOffset(a,0,1.9,50),1.5);
    close(laneOffset(b,0,1.9,50),1.5);
    a.hd.ln.facing={n:1};
    assert.ok(Number.isFinite(laneOffset(a,0,1.9,50)));
  }
  hd.dispose();
}

// Survey gaps in just one lane cannot move a second traffic stream onto
// its neighbour. Use an incomplete middle and a brief extra turn lane.
{
  const g=junction(0,0,false), e=g.edges.find(e=>e.el===0&&e.dx1===1);
  const links=[];
  for(let x=-100;x<0;x+=5) {
    links.push([x,1.55,x+5,1.55,1,0]);
    if(x< -65||x>=-35)links.push([x,4.65,x+5,4.65,2,0]);
    if(x>=-20)links.push([x,-1.55,x+5,-1.55,1,0]);
  }
  const hd=hdTraffic(g,estimate,()=>{},async()=>({links}));
  await hd.update(0,0,0);
  const ln=e.hd?.ln;
  const {laneOffset}=await import('../src/traffic/lanes.js');
  // Yeouido, three surveyed lanes on a narrow one-way carriageway.
  // Between kerb samples the leftmost car used to clip the pavement.
  const narrow = { w:9, ow:true, cl:4.75, cr:4.75,
    hd:{ ln:{ n:3, at:(_,i)=>[-3.76,-.81,2.14][i] } } };
  const centres = [0,1,2].map(i=>laneOffset(narrow,i,1.85,145));
  assert.ok(centres[0] - 1.85/2 >= -4 - 1e-6);
  assert.ok(centres[1]-centres[0] >= 2.4 && centres[2]-centres[1] >= 2.4);
  assert.equal(ln?.n,2);
  let prior;
  for(let s=0;s<=e.L;s+=.25) {
    close(ln.at(s,0),1.55);
    close(ln.at(s,1),4.65);
    const lo=.95,hi=3.37+Math.abs(50-s)*.06;
    const edge={hd:e.hd,w:12,ow:true,cl:1.01-lo,cr:hi+1.01};
    const left=laneOffset(edge,0,1.9,s),right=laneOffset(edge,1,1.9,s);
    assert.ok(left>=lo-1e-6 && right<=hi+1e-6 && right-left>=2.39999);
    if(prior)assert.ok(Math.max(Math.abs(prior[0]-left),Math.abs(prior[1]-right))<.02);
    prior=[left,right];
  }
  hd.dispose();
}

// The lower pavement remains available to pedestrians while a vehicle
// above it follows the through deck, independent of triangle order.
{
  const {ChunkCollider}=await import('../src/streamer.js');
  for(const reverse of [false,true]) {
    const world=new ChunkCollider();
    const pos=[3,2,3,3,2,18,18,2,3,3,8,3,3,8,18,18,8,3];
    const norm=Array.from({length:18},(_,i)=>+(i%3===1));
    const idx=reverse?[3,4,5,0,1,2]:[0,1,2,3,4,5];
    world.setRoad('0,0',{pos,norm,idx,detail:[1,1,1,210,210,210]},[]);
    assert.equal(world.kindAt(6,6),2);
    assert.equal(world.kindAt(6,6,false,2),2);
    assert.equal(world.kindAt(6,6,false,8),1);
    assert.equal(world.kindAt(6,6,false,40),2);
    assert.equal(world.kindAt(19,19,false,8),0);
  }
}

// Surveyed lanes and a left-turn pocket. Eastbound two-way approach (the
// lane offset is right of the centre line): through lanes at 3.2 and 6.5 m, a
// pocket opening left of lane 0 (on the old centre line) with a taper from
// 55 m and full from 45 m.
// A deck or expressway takes the same lane centres but no pocket or control.
{
  const g = junction(0,0,false), e = g.edges.find(e => e.el === 0 && e.dx1 === 1);
  const lane = (z,a,b) => { const out = []; for (let x = a; x < b; x += 10) out.push([x,z,x+10,z,1,0]); return out; };
  const links = [...lane(3.2,-100,-5), ...lane(6.5,-100,-5), [-55,2.3,-45,0,1,0], ...lane(0,-45,-5)];
  const hd = hdTraffic(g,estimate,() => {},async () => ({links}));
  await hd.update(0,0,0);
  const ln = e.hd?.ln;
  assert.ok(ln && ln.n === 2, 'two surveyed through lanes');
  assert.ok(Math.abs(ln.at(30,0)-3.2) < .05 && Math.abs(ln.at(30,1)-6.5) < .05);
  assert.ok(ln.pk && ln.pk.s0 >= 40 && ln.pk.s0 <= 50, 'pocket start '+ln.pk?.s0);
  assert.ok(Math.abs(ln.pk.at(85)) < .3, 'pocket centre '+ln.pk.at(85));
  close(ln.pk.at(10),ln.at(10,0));
  const car = (s,turn,lane=0) => ({motion:[s],len:4.5,turn,lane,nf:e,edge:e,active:true});
  const a = car(60,1), b = car(62,1), c = car(70,0), d = car(30,1);
  hd.speed(a,e,15); hd.speed(b,e,15); hd.speed(c,e,15); hd.speed(d,e,15);
  assert.ok(a.pk === e, 'left turner enters the pocket');
  assert.ok(!b.pk, 'no second car alongside in the pocket');
  assert.ok(!c.pk && !d.pk, 'through car and an early car stay in lane 0');
  a.turn = 0; hd.speed(a,e,15);
  assert.ok(!a.pk, 'a changed route leaves the pocket');
  assert.equal(ln.pk.kind, 3, 'no link out of the pocket: left or U (estimate)');
  hd.dispose();
  // The links leaving the pocket over the junction tell what it is for.
  const kindOf = async out => {
    const gk = junction(0,0,false), ek = gk.edges.find(e => e.el === 0 && e.dx1 === 1);
    const h = hdTraffic(gk,estimate,() => {},async () => ({links:[...links, ...out]}));
    await h.update(0,0,0);
    const k = ek.hd?.ln?.pk?.kind, left = {motion:[60],len:4.5,turn:1,lane:0,nf:ek,edge:ek,active:true,nx:{dx0:0,dz0:-1}};
    const u = {...left, nx:{dx0:-1,dz0:0}};
    h.speed(left,ek,15); const lp = left.pk === ek;
    left.pk = null; left.turn = 0; h.speed(left,ek,15);
    h.speed(u,ek,15);
    const t = {...left, motion:[62], turn:0, nx:{dx0:1,dz0:0}, pk:null}; left.pk = null; h.speed(t,ek,15);
    h.dispose();
    return [k, lp, u.pk === ek, t.pk === ek];
  };
  assert.deepEqual(await kindOf([[-5,0,0,-4,1,0],[0,-4,1,-30,1,0]]), [1,true,false,false], 'left pocket: left turners only');
  assert.deepEqual(await kindOf([[-5,0,-1,-3,1,0],[-1,-3,-1,-7,1,0],[-1,-7,-4,-10,1,0],[-4,-10,-20,-10,1,0]]), [2,false,true,false], 'U-turn pocket: U-turners only');
  assert.deepEqual(await kindOf([[-5,0,10,0,1,0],[10,0,30,0,1,0]]), [4,false,false,true], 'through lane on the left: through traffic only');
  assert.deepEqual(await kindOf([[-5,0,0,-4,1,0],[0,-4,1,-30,1,0],[-5,0,-1,-3,1,0],[-1,-3,-1,-7,1,0],[-1,-7,-4,-10,1,0],[-4,-10,-20,-10,1,0]]), [3,true,true,false], 'left and U arrows');
  const g2 = junction(0,0,false), x = g2.edges.find(e => e.el === 0 && e.dx1 === 1);
  for (const o of g2.edges) o.c = 0;
  const hd2 = hdTraffic(g2,estimate,() => {},async () => ({links, stops:[[-17,.5,-17,7]], crossings:[[-9,0,1,0,6,2]]}));
  await hd2.update(0,0,0);
  assert.ok(x.hd?.ln?.n === 2 && !x.hd.ln.pk && noControl(x), 'expressway lanes without ground controls');
  hd2.dispose();
}

// A C1-only tile can place a nearby head without a new controller.
{
  const g = junction(0,0,true), L = g.lights[0];
  const hd = hdTraffic(g,estimate,() => {},async () => ({signals:[[11,5,2]]}));
  await hd.update(0,0,0);
  assert.equal(g.lights.length,1);
  assert.equal(L.hd(L[5],() => true).filter((p,i)=>p !== L[5][i]).length,1);
  assert.ok(g.edges.every(e => !e.hd));
  hd.dispose();
}

// Use the existing mid-block phase. No lights or forced red are added
// to an uncontrolled approach by a bar or crossing alone.
{
  const g = junction(0,0,false), e = g.edges[2];
  const q = [50,0,e.ea];
  e.ms = [q];
  const hd = hdTraffic(g,estimate,() => {},async () => ({
    stops:[[44,0,44,6],[79,0,79,6]], crossings:[[50,0,1,0,6,2]]
  }));
  await hd.update(0,0,0);
  assert.equal(e.el,-1);
  assert.equal(e.sr,undefined);
  assert.equal(g.lights.length,1);
  close(e.hd.mid.get(q),43.6);
  hd.dispose();
  assert.deepEqual(q,[50,0,e.ea]);
}

// Ignore stale requests after a graph rebuild, teleport or disposal. Keep
// a fork's larger setback, and never attach ground controls over a bridge.
{
  const g = junction(0,0,false), e = g.edges[0], pending = [];
  const hd = hdTraffic(g,estimate,() => {},() => new Promise(resolve => pending.push(resolve)));
  const old = hd.update(0,0,0), fresh = hd.update(0,0,1);
  pending[1]({stops:[[-22,0,-22,6]]});
  await fresh;
  pending[0](sample(0,0));
  await old;
  close(e.sr,22.4);
  const moved = hd.update(1000,1000,1);
  close(e.sr,13);
  e.forkExit = 0;
  e.sr = 25;
  const fork = hd.update(0,0,1);
  pending[3](sample(0,0));
  await fork;
  pending[2](null);
  await moved;
  close(e.sr,25);
  assert.ok(e.hd.zones.length);
  e.bridge = true;
  const bridge = hd.update(0,0,2);
  pending[4](sample(0,0));
  await bridge;
  // A deck may take surveyed lane centres (e.hd.ln), never ground controls.
  assert.ok(noControl(e));
  e.bridge = false;
  e.c = 0;
  const viaduct = hd.update(0,0,3);
  pending[5](sample(0,0));
  await viaduct;
  assert.ok(noControl(e),'a riverside expressway must ignore controls on a street beneath it');
  e.c = 2;
  const offline = hd.update(0,0,4);
  hd.dispose();
  pending[6](sample(0,0));
  await offline;
  assert.ok(!e.hd);
}

// Don't let a retry for an earlier view replace a newer graph.
{
  const g = junction(0,0,false);
  let requests = 0;
  const hd = hdTraffic(g,estimate,()=>{},async x => {
    requests++;
    if (x) throw Error('offline');
    return sample(0,0);
  });
  mock.timers.enable({apis:['setTimeout']});
  try {
    await hd.update(200,0,0);
    await hd.update(0,0,0);
    mock.timers.tick(10000);
    assert.equal(requests,2);
    await hd.update(200,0,0);
    hd.dispose();
    mock.timers.tick(10000);
    assert.equal(requests,3);
  } finally { mock.timers.reset(); }
}

// Use the deployed HD tiles and both directions of the real road graph.
{
  const m = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json',import.meta.url)));
  const g = buildRoadGraph(m.mapRoads,m.places,m.zones,m.mapOW,m.mapW,m);
  const edge = (x,z,X,Z) => {
    const e = g.edges.find(({pts:p}) => p[0]===x && p[1]===z && p.at(-2)===X && p.at(-1)===Z);
    assert.ok(e, 'missing approach '+[x,z,X,Z]);
    return e;
  };
  const hd = hdTraffic(g,estimate,()=>{});
  const speed = (e,s) => hd.speed({motion:[s],len:4},e,15);
  function check(deck,ground) {
    for (const e of ground) {
      assert.ok(e.hd?.zones.length, 'retain measured ground crossings');
      for (const [a,b] of e.hd.zones) close(speed(e,(a+b)/2),30/3.6);
    }
    for (const e of deck) {
      assert.ok(noControl(e), 'ground controls on viaduct '+e.ri);
      for (let s=0; s<e.L; s++) close(speed(e,s),15);
    }
  }
  const original = globalThis.fetch;
  try {
    // A parked car must recover its surveyed lanes after both an index
    // outage and a truncated tile, even without moving the usual 160 m.
    const calls = new Map(), pos = [-1886,7901,0];
    const road = edge(-2089,7871,-1683,7932);
    const advance = async ms => {
      mock.timers.tick(ms);
      await new Promise(setImmediate);
    };
    mock.timers.enable({apis:['setTimeout']});
    try {
      globalThis.fetch = async url => {
        const file = url.pathname.split('/').at(-1);
        const n = (calls.get(file) || 0) + 1;
        calls.set(file,n);
        // Fail both the initial fetch and the shared immediate retry.
        if (file==='index.json' && n<=2) return new Response(null,{status:503});
        if (file==='-1_3.bin' && n<=4) return new Response(new Uint8Array(16));
        return new Response(readFileSync(url));
      };
      await hd.update(...pos);
      assert.ok(!road.hd);
      await advance(999);
      assert.equal(calls.get('index.json'),2);
      await advance(1);
      assert.ok(!road.hd?.ln && road.hd?.zones.length, 'keep controls from the other tiles');
      assert.equal(calls.get('index.json'),3);
      const partial = road.hd;
      for (const [n,wait] of [[1,4000],[2,16000],[3,60000],[4,60000]]) {
        await advance(wait-1);
        assert.equal(calls.get('-1_3.bin'),n);
        assert.ok(road.hd === partial, 'keep the same controls while the same tile is missing');
        await advance(1);
      }
      assert.equal(calls.get('-1_3.bin'),5);
      for (const file of ['-2_3.bin','-2_4.bin','-1_4.bin']) assert.equal(calls.get(file),1);
      assert.equal(road.hd?.ln?.n,2);
      await advance(60000);
      assert.equal(calls.get('-1_3.bin'),5);
    } finally { mock.timers.reset(); }
    globalThis.fetch = async url => new Response(readFileSync(url));
    // These are centreline pairs in the Seoul graph. The kerb samples
    // use the carriageway widths measured in the corresponding chunks.
    // On the first road the raw innermost tracks come within a metre.
    // On the next the three-lane side is pushed left by its outer kerb.
    const {laneOffset} = await import('../src/traffic/lanes.js');
    // Donhwamun-ro. Two missing map links used to strand both ends
    // of the Jongmyo approach. The class default was four lanes wide.
    await hd.update(1189,-817,0);
    const route=[[1079,-1170],[1114,-1016],[1153,-849],[1196,-675],[1212,-611],[1243,-478],[1249,-446]];
    let previous;
    for(let j=1;j<route.length;j++) {
      const a=route[j-1],b=route[j],f=edge(...a,...b),r=edge(...b,...a);
      assert.ok(f.u===r.v && f.v===r.u && (!previous || previous.v===f.u));
      assert.equal(f.w,j===6?10.2:6.6);
      assert.equal(r.w,f.w);
      for(const width of [1.9,2.5])for(let s=0;s<=f.L;s+=.5) {
        const u=laneOffset(f,0,width,s),v=laneOffset(r,0,width,f.L-s);
        assert.ok(u+v>=width+.08,'vehicles meeting at '+[f.ri,s]);
        assert.ok(Math.max(u,v)+width/2<=f.w/2,'stay within the approach');
      }
      previous=f;
    }
    for (const [x,z,X,Z,cr,cl,n,m] of [
      [-2089,7871,-1683,7932,6.75,7.25,2,2],
      [-1628,7942,-1513,7958,7.25,6.75,3,2],
      [-1085,8547,-994,8750,7.25,6.75,2,2],
      [22,9146,78,9124,6.75,7.25,4,3],
      [-994,8750,-903,8843,6.75,7.25,2,2],
      [-903,8843,-857,8890,7.25,6.75,2,2],
      [-1505,7960,-1300,8217,6.75,7.25,2,2]
    ]) {
      await hd.update((x+X)/2,(z+Z)/2,0);
      const f = copyEdge(edge(x,z,X,Z),{cr,cl}), r = copyEdge(edge(X,Z,x,z),{cr:cl,cl:cr});
      assert.equal(f.hd?.ln?.n, n);
      assert.equal(r.hd?.ln?.n, m);
      if (x === -2089) assert.ok(f.hd.ln.at(209,0) + r.hd.ln.at(f.L-209,0) < 1);
      const fit = cr + cl >= 2.5 + (n + m - 1) * 2.4;
      for (let s = 0; s <= f.L; s += .25) {
        const at = (e,t) => {
          const a = Array.from({length:e.hd.ln.n}, (_,i)=>laneOffset(e,i,1.9,t));
          assert.ok(a.at(-1) <= e.cr - 1.25 + 1e-6);
          for (let i = 1; i < a.length; i++) assert.ok(a[i] - a[i-1] >= (fit ? 2.4 : 0) - 1e-6);
          close(laneOffset(e,0,.8,t),a[0]);
          return a[0];
        };
        assert.ok(at(f,s) + at(r,f.L-s) >= 2.4 - 1e-6, 'opposing cars at ' + s);
        // At the 14 m two-way approach the road shader draws a yellow
        // pair around U=0 and the first white divider at 3.25 m.
        if (x === -994) for (const [e,t] of [[f,s],[r,f.L-s]]) {
          const inner=laneOffset(e,0,1.825,t), outer=laneOffset(e,1,1.825,t);
          assert.ok(inner>1.3 && inner<2.2 && outer>4.3,'keep both lanes clear of the paint');
        }
        if (fit) for (const [u,v] of [[1.825,2.5],[2.5,1.825],[2.5,2.5]]) {
          const gap = laneOffset(f,0,u,s) + laneOffset(r,0,v,f.L-s);
          assert.ok(gap >= 2.5, 'bus clearance at '+[x,z,s,u,v,gap]);
        }
      }
    }
    // A five-metre street still fits two ordinary cars.
    const narrow = {L:60,w:5,hd:{ln:{n:1,at:()=>1.25,facing:{n:1,at:()=>1.25}}}};
    close(laneOffset(narrow,0,1.9,30),1.25);
    // At a short link only one side has both bins. Its survey centre
    // used to pass within 0.63 m of the other direction's estimate.
    await hd.update(-1510,7960,0);
    const f = copyEdge(edge(-1513,7958,-1505,7960),{cr:7.25,cl:11.75});
    const r = copyEdge(edge(-1505,7960,-1513,7958),{cr:11.75,cl:7.25});
    for (let s=0; s<f.L; s+=.25)
      assert.ok(laneOffset(f,0,1.9,s)+laneOffset(r,0,1.9,r.L-s)>=2.4);
    // Express Bus Terminal. The viaduct in c_4_13 and c_3_13 used to
    // inherit the B3 crossings of the one-way streets on either side.
    await hd.update(2030,6810,0);
    check([edge(2180,7045,1939,6561),edge(1939,6561,2180,7045)],
      [edge(2045,6814,2033,6785),edge(2013,6795,2022,6822)]);
    // Noryangjin. The two 7.5 m ramps have no per-vertex elevations in
    // the traffic graph. Keep the ground crossings south of the ramps.
    await hd.update(-3280,5560,0);
    check([edge(-3590,5608,-3348,5636),edge(-3228,5616,-2943,5455)],
      [edge(-2766,5878,-2978,5843),edge(-2978,5855,-2781,5888)]);
    // At Munseong-ro the two one-way ribbons used to meet as incoming
    // edges only. Check both through paths, including the far junctions.
    const west = [10895,10897,10888,14560,9392];
    const east = [9393,10889,14557,14558,14559,10894];
    function directed(i) {
      const edges = g.edges.filter(e=>e.ri===i);
      assert.equal(m.mapOW[i],'1','Preserve the one-way route '+i);
      assert.equal(edges.length,1,'Expected one directed edge for '+i);
      return edges[0];
    }
    // No connection at Sadang's former shared 4 m graph cells. The
    // approach leading onto the flyover must not inflate the street below.
    {
      const {laneCount,laneOffset}=await import('../src/traffic/lanes.js');
      // Ichon, north bank of the Hangang Bridge. A2 394 splits from
      // the inside. Link 050 adds a new inside lane further east.
      // Compare the same directed lanes before and after the HD tiles load.
      for (const [x,z,flows] of [
        [-2201,4357,[
          [1220,[[1225,1],[1225,2],[1225,3],[1225,4]]],
          [1228,[[1225,0]]]
        ]],
        [-2120,4570,[
          [1225,[[1222,0],[1257,0],[1257,1],[1257,2],[1257,3]]],
          [1255,[[1224,0],[1224,1],[1223,0],[1223,1]]]
        ]],
        [-637,5373,[
          [1341,[[1339,0]]],
          [1343,[[1339,1],[1339,2],[1339,3],[1339,4]]],
          [1339,[[1337,0],[1337,1],[1337,2],[1337,3],[1337,4]]]
        ]]
      ]) {
        const checkPaths=()=>{
          const used=new Set();
          for (const [i,paths] of flows) {
            const e=directed(i);
            assert.equal(laneCount(e),paths.length,'approach '+i);
            for (const [lane,[j,out]] of paths.entries()) {
              const [next,target]=e.laneRoutes[lane];
              assert.equal(next.ri,j);
              assert.equal(e.v,next.u);
              assert.equal(target,out);
              assert.equal(turnOf(e,next),0,'through lane '+[i,lane]);
              assert.ok(target<laneCount(next));
              assert.ok(!used.has(j+':'+out),'two cars into one lane '+[i,j,out]);
              used.add(j+':'+out);
              if (target) assert.ok(laneOffset(next,target,1.825,20) -
                laneOffset(next,target-1,1.825,20)>3,'lane spacing '+[j,out]);
            }
          }
        };
        checkPaths();
        await hd.update(x,z,0);
        checkPaths();
      }
      // The same deck must not spawn a second set of agents on the
      // temporary chunk route. Other decks remain independently routable.
      const owners=new Set();
      for (const [key,ri] of Object.entries(m.routedDecks)) {
        const [x,z,X,Z]=key.split(',').map(Number);
        const e=directed(ri);
        const road={o:1,c:0,w:e.w,pts:[[x,z],[X,Z]],ys:[19,19]};
        assert.equal(viaductEdges(road,-1,m.deckSections)[0].deckLanes,laneCount(e));
        assert.equal(viaductEdges(road,-1,m.deckSections,m.routedDecks).length,0);
        owners.add(ri);
      }
      for (const i of [1220,1222,1225,1228,1257,1341]) assert.ok(owners.has(i));
      for (const [x,z,roads] of [[324,9977,[[10711,3],[11314,3]]],
          [-1920,5800,[[10806,5],[10809,2],[10810,2]]]]) {
        await hd.update(x,z,0);
        for (const [i,count] of roads) {
          const e=directed(i);
          assert.equal(e.deckLanes,count);
          assert.equal(laneCount(e),count);
          assert.ok(noControl(e) && !e.hd?.ln,'ground projection on '+i);
          for (let j=0; j<count; j++) {
            const d=laneOffset(e,j,1.825,e.L/2);
            assert.ok(Math.abs(d) < e.w/2-1);
            if (j) assert.ok(d-laneOffset(e,j-1,1.825,e.L/2)>3);
          }
        }
        if (x===324) {
          for (const i of [11539,11541,11546,11548,11549]) assert.equal(directed(i).deckLanes,0);
          assert.equal(laneCount(directed(11548)),3);
          assert.equal(laneCount(directed(11549)),3);
        }
      }
    }
    // Yeongdong-daero, ASEM Tower to GBC. Keep the real SSIG controller
    // found by fuseRealSignals on the southbound edge, which projects its
    // centre beyond the zebras. The east detour misses its lateral search.
    {
      const {xs,zs,yaws,flags}=parseSeoulSignals(readFileSync(new URL('../public/data/seoul-signals.bin',import.meta.url)));
      const i=xs.findIndex((x,j)=>Math.abs(x-7385.4)<.1 && zs[j]===6123);
      assert.ok(i>=0);
      const L=Object.assign([xs[i],zs[i],Math.sin(yaws[i]),Math.cos(yaws[i]),0,null,
        flags[i]&15,6+2*(flags[i]>>4)],{real:1});
      const a=copyEdge(directed(12639),{el:0}), b=copyEdge(directed(12647),{el:-1});
      const old=[[352.7804454540169,1,0]];
      a.ms=old;
      const lights=[[7467,6345,0,1,0,null,8,12],L];
      const tile=await hdNear(7388,6106,500);
      let data=tile,rev=0;
      const overlay=hdTraffic({edges:[a,b],lights,edgeBuckets:new Map([[29*100003+24,[0,1]]])},
        estimate,()=>{},async()=>data);
      const load=()=>overlay.update(7388,6106,++rev);
      await load();
      for(const [e,s] of [[a,321.70611159024967],[b,95.396925474001]]) {
        assert.equal(e.ms?.length,1);
        const q=e.ms[0];
        assert.deepEqual(q.slice(1),[1,0]);
        close(q[0]-3.7,s);
        close(e.hd.mid.get(q),s);
        const first=Math.min(...e.hd.zones.filter(z=>z[0]>s).map(z=>z[0]));
        assert.ok(first-s>5 && first-s<6);
        for(let t=0;t<42;t+=.25)if(signalPhaseState(L,t,1).ped===1)
          assert.equal(signalPhaseState(lights[q[1]],t,q[2]).veh,1);
      }
      assert.equal(lights.length,2);
      assert.deepEqual([a.el,b.el],[0,-1]);
      const unchanged=async()=>{
        await load();
        assert.equal(a.ms,old);
        assert.equal(b.ms,undefined);
      };
      lights.push([7412,6102,0,1,0,null,8,12]);
      await unchanged(); // nearer signal at one side only
      lights.pop();
      data={...tile,stops:tile.stops.filter(([x,z])=>Math.hypot(x-7369,z-6096)>15)};
      await unchanged();
      data={...tile,crossings:tile.crossings.filter(([x])=>x!==7403.9)};
      await unchanged();
      data=tile;
      const own=b.ms=[[104,0,1]];
      await load();
      assert.equal(b.ms,own);
      assert.equal(a.ms,old);
      b.ms=undefined;
      await load();
      assert.ok(b.hd.mid);
      overlay.dispose();
      assert.equal(a.ms,old);
      assert.equal(b.ms,undefined);
    }
    for (const route of [west,east]) {
      const path = route.map(directed);
      for (let i=1; i<path.length; i++) {
        const a=path[i-1], b=path[i];
        assert.equal(a.v,b.u,'Disconnected Munseong-ro approach '+a.ri);
        assert.ok(g.nodes[a.v][3].includes(b.id));
        assert.ok(a.dx1*b.dx0+a.dz1*b.dz0>.98,'Forced turn at '+a.ri);
        assert.ok(a.sep>4 && a.sep<5,'Opposite lane missing for '+a.ri);
      }
    }
    for (const i of [10896,10899]) assert.equal(directed(i).w,11);
    // Project mapped A055_P direction arrows onto the painted median.
    const [,,x,z,dx,dz]=MEDIANS[-12][19];
    const arrows=parseArrowsBinary(readFileSync(new URL('../data/roads/seoul-turn-arrows.bin',import.meta.url)));
    const counts=[0,0];
    for (const p of queryCells(arrows,x+50*dx,z+50*dz,60)) {
      const s=(p.x-x)*dx+(p.z-z)*dz, d=(p.z-z)*dx-(p.x-x)*dz;
      if (s<1 || s>98 || Math.abs(d)>6) continue;
      const e=directed(d>0 ? 10888 : 14557), rad=p.deg*Math.PI/180;
      assert.ok(Math.cos(rad)*e.dx0-Math.sin(rad)*e.dz0>.98,'Wrong direction on '+e.ri);
      const tx=x+s*dx-e.pts[0], tz=z+s*dz-e.pts[1];
      const along=tx*e.dx0+tz*e.dz0, lateral=tz*e.dx0-tx*e.dz0;
      assert.ok(along>0 && along<e.L && Math.abs(lateral+e.sep/2)<.4,'Lane crosses the median');
      counts[+(d>0)]++;
    }
    assert.deepEqual(counts,[6,2]);
    await hd.update(-5602,9862,0);
    const e=directed(14557);
    assert.ok(e.hd?.fallback && e.sr>18 && e.sr<19,'Keep the measured eastbound stop');

    // Jangseungbaegi-ro. Preserve through travel on both sides of the
    // median. At the north end the right turn is not the only exit.
    const north=[10661,10663,14561,14562,14563,10603,10604,14565].map(directed);
    const south=[10605,14564,10602,10599,10600,10601,14566].map(directed);
    const trunk=edge(-3334,5912,-3334,5884), end=edge(-3396,6763,-3406,6804);
    const back=edge(-3334,5884,-3334,5912), start=edge(-3406,6804,-3396,6763);
    assert.equal(m.mapOW[trunk.ri],'0');
    assert.equal(back.ri,trunk.ri);
    for (const route of [[start,...north,trunk],[back,...south,end]]) {
      for (let i=1; i<route.length; i++) {
        const a=route[i-1], b=route[i];
        assert.equal(a.v,b.u,'Disconnected Jangseungbaegi-ro at '+a.ri);
        assert.ok(g.nodes[a.v][3].includes(b.id));
        assert.ok(a.dx1*b.dx0+a.dz1*b.dz0>.75,'Forced turn at '+a.ri);
      }
    }
    assert.ok(trunk.L>=28,'Do not attach a second stop to the same light');
    await hd.update(-3331,5930,0);
    assert.ok(trunk.hd?.fallback && trunk.sr>16 && trunk.sr<17,'Northbound stop');
    // Cross-sections of each painted stretch. Each traffic axis must
    // run between two HD links going its way, with its inner boundary
    // on the surveyed pair of solid yellow lines.
    const [,,ox,oz,ax,az]=MEDIANS[-7][12];
    const {lanes,links}=await hdNear(ox+ax*85,oz+az*85,180);
    for (const s of [20,44,66,116,130,145]) {
      const cut=([x,z,X,Z],dir=0)=>{
        const u=(x-ox)*ax+(z-oz)*az, v=(X-ox)*ax+(Z-oz)*az;
        if (s<Math.min(u,v) || s>=Math.max(u,v) || (v-u)*dir<0) return [];
        const d=(z-oz)*ax-(x-ox)*az, w=(Z-z)*ax-(X-x)*az;
        if (Math.abs(w)>.2*Math.abs(v-u)) return [];
        return [d+w*(s-u)/(v-u)];
      };
      const lines=lanes.filter(p=>p[4]===501 && p[5]===111)
        .flatMap(p=>cut(p)).filter(d=>d>-6 && d<0);
      assert.equal(lines.length,2);
      const mid=(lines[0]+lines[1])/2;
      for (const [dir,a] of [[1,north[3]],[-1,s<80?south[4]:south[3]]]) {
        const ds=links.flatMap(p=>cut(p,dir)).filter(d=>Math.abs(d-mid)<7);
        assert.equal(ds.length,2);
        const axis=[];
        for (let i=0; i<a.pts.length-2; i+=2) axis.push(...cut(a.pts.subarray(i,i+4),dir));
        assert.equal(axis.length,1);
        assert.ok(Math.min(...ds)<axis[0] && axis[0]<Math.max(...ds));
        assert.ok(Math.abs(axis[0]-dir*a.sep/2-mid)<.4,'Misplaced median at '+[s,a.ri]);
      }
    }
  } finally {
    globalThis.fetch = original;
    hd.dispose();
  }
}
console.log('[PASS] HD traffic approaches, signal anchors, braking, graph changes and fallback');
