import assert from 'node:assert/strict';
import { outingGuide } from '../public/npc/outing-path.js';

const start = {x:0,y:0,z:0}, pin = {x:64,z:44};
const chain = (x,z,X,Z) => ({x,z,tx:0,tz:0,l:Math.hypot(X-x,Z-z),p:[x,z,X,Z],n0:[],n1:[],y0:0,y1:0});
const gap = .06;
function scene() {
  const a=chain(0,0,0,44), b=chain(gap,44,64,44);
  a.n1.push([b,0,false]);
  b.n0.push([a,1,false]);
  const net={tx:0,tz:0,chs:[a,b]}, count={search:0,samples:0};
  const coll={
    roadReady:()=>true,
    sidewalkAt(x,z,detail) { count.samples++; assert.equal(detail,1); return 0; },
    roofAt:()=>-Infinity,
    push:()=>null
  };
  const env={a,b,net,count,coll,cover:()=>0};
  const sidewalks={active(){count.search++;return [net];}};
  env.guide=outingGuide(sidewalks,coll,(x,z)=>env.cover(x,z),500);
  return env;
}
function poll(g,p=start,dest=pin,changed=false) {
  let first=null;
  for (let k=0;k<48;k++) {
    const before=g.count.samples;
    const hint=g.guide(dest,p,k===0&&changed);
    assert.ok(g.count.samples-before<=8,'bounded work on every poll');
    if (hint) first??=hint;
  }
  return first;
}

const g=scene();
assert.equal(g.guide.pending,false);
assert.equal(g.guide(pin,start,false),null);
assert.equal(g.guide.pending,true);
const hint=poll(g);
assert.equal(g.guide.pending,false);
assert.ok(hint && hint.x===0 && hint.z>0 && !hint.crossing,'follow the pavement around the corner');
assert.equal(g.count.search,1);
const seen=g.count.samples;
for(let k=0;k<200;k++) assert.equal(g.guide(pin,start,false),hint);
assert.equal(g.count.samples,seen,'stationary players reuse the route');
const p={...start};
for(let i=0;i<250 && Math.hypot(pin.x-p.x,pin.z-p.z)>38;i++) {
  const n=g.guide(pin,p,false);
  assert.ok(n,'no dropped directions on a valid turn');
  const a=Math.atan2(n.z-p.z,n.x-p.x);
  p.x+=.5*Math.cos(a); p.z+=.5*Math.sin(a);
}
assert.ok(Math.hypot(pin.x-p.x,pin.z-p.z)<=38);
assert.equal(g.count.search,1,'passing waypoints is not a new search');
assert.equal(g.guide(pin,p,false),null);

for(const [why,edit] of Object.entries({
  'disconnected':s=>s.a.n1.length=0,
  'streamed out':s=>s.net.chs.pop(),
  'unmarked crossing':s=>s.a.n1[0][2]=true,
  'tiny seam':s=>s.coll.sidewalkAt=(x,z)=>z===44 && x>0 && x<gap ? -Infinity : 0,
  'road or stop line':s=>s.coll.sidewalkAt=(x,z,d)=>z>10 && z<15 && d===1 ? -Infinity : 0,
  'water':s=>s.cover=(x,z)=>z>9?3:0,
  'building':s=>s.coll.roofAt=x=>x>9?3:-Infinity,
  'wall':s=>s.coll.push=p=>p.z>29,
  'step':s=>s.coll.sidewalkAt=x=>x>12?5:0,
  'bridge endpoint':s=>s.b.y0=9,
  'cold grid':s=>s.coll.roadReady=()=>false,
  'search cap':s=>s.net.chs.push(...Array(1001).fill(s.a))
})) {
  const s=scene();
  edit(s);
  assert.equal(poll(s),null,why);
  assert.equal(s.guide.pending,why==='cold grid',why);
  assert.ok(s.count.search<=1,'cache negative results');
}
const old=scene();
assert.ok(poll(old));
old.net.chs.pop();
assert.equal(poll(old,start,pin,true),null,'discard route when sidewalks reconnect');
assert.equal(poll(scene(),{...start,y:3}),null);
const far=scene();
assert.equal(poll(far,start,{x:900,z:300}),null);
assert.equal(far.count.search,0);

const loading=scene();
const disconnected=scene();
disconnected.a.n1.length=0;
assert.equal(poll(disconnected),null);
assert.equal(poll(disconnected,{...start,z:5}),null);
assert.equal(disconnected.count.search,1,'keep a stable direct bearing on a broken pavement');
assert.equal(poll(disconnected,{...start,z:11}),null);
assert.equal(disconnected.count.search,2);
loading.coll.roadReady=()=>false;
assert.equal(poll(loading),null);
assert.deepEqual(loading.count,{search:0,samples:0});
loading.coll.roadReady=()=>true;
assert.ok(poll(loading),'resume when the grid warms under a stationary player');

// At 15 fps a walker can move more than the 3 m replan threshold before
// the final probe. The first hint must point forward on the same route.
const moving=scene();
moving.net.chs=[chain(0,0,0,146)];
const walk={...start};
let forward;
for(let k=0;k<90 && !forward;k++) {
  walk.z+=3/15;
  forward=moving.guide({x:0,z:146},walk,false);
  assert.equal(moving.guide.pending,!forward);
}
assert.ok(walk.z>3 && forward?.z>walk.z);
assert.equal(moving.count.search,1);

// Join from the side. The eight-way compass must not keep returning to
// a passed waypoint when the walker never touched its exact centre.
const side=scene(), diagonal={x:-70,z:70}, offset={...start};
side.net.chs=[chain(0,0,-70,70)];
const remaining=()=>Math.hypot(offset.x-diagonal.x,offset.z-diagonal.z);
for(let i=0;i<500 && remaining()>38;i++) {
  const h=side.guide(diagonal,offset,false);
  if (!h) { assert.ok(side.guide.pending); offset.z=2; continue; }
  const a=Math.round(Math.atan2(h.z-offset.z,h.x-offset.x)*4/Math.PI)*Math.PI/4;
  offset.x+=.2*Math.cos(a); offset.z+=.2*Math.sin(a);
}
assert.ok(remaining()<=38);

// The two branches reunite on the same final pavement. A blocked first
// branch should not prevent the walker from taking the other one.
function fork() {
  const s=scene();
  const stem=chain(0,0,0,6), left=chain(0,6,-8,18), right=chain(0,6,8,18);
  const finish=chain(0,30,0,80);
  for (const arm of [left,right]) {
    arm.p.push(0,30);
    arm.l*=2;
    stem.n1.push([arm,0,false]);
    arm.n0.push([stem,1,false]);
    arm.n1.push([finish,0,false]);
    finish.n0.push([arm,1,false]);
  }
  s.net.chs=[stem,left,right,finish];
  s.coll.push=p=>p.x < -2;
  return Object.assign(s,{stem,left,right,finish});
}
const north={x:0,z:80};
{
  const s=fork(), player={...start};
  let usedRight=false;
  for (let tick=0;tick<220 && player.z<42;tick++) {
    const before=s.count.samples;
    const h=s.guide(north,player,false);
    assert.ok(s.count.samples-before<=8);
    if (!h) {
      assert.ok(s.guide.pending,'stay pending while checking the second branch');
      continue;
    }
    assert.ok(h.x>=0,'never give directions down the rejected arm');
    if (h.x>5) usedRight=true;
    const angle=Math.atan2(h.z-player.z,h.x-player.x);
    player.x+=.5*Math.cos(angle);
    player.z+=.5*Math.sin(angle);
  }
  assert.ok(usedRight && Math.hypot(player.x,80-player.z)<=38);
  assert.equal(s.count.search,1);
}
for (const [why,edit] of Object.entries({
  'unmarked second crossing':s=>s.stem.n1[1][2]=true,
  'missing second arm':s=>s.net.chs.splice(2,1),
  'blocked on both sides':s=>s.coll.push=p=>Math.abs(p.x)>2,
  'water on the alternative':s=>s.cover=x=>x>2?3:0,
  'bridge on the alternative':s=>s.right.y1=7,
  'shared obstacle after rejoining':s=>s.coll.push=p=>p.z>31
})) {
  const s=fork();
  edit(s);
  assert.equal(poll(s,start,north),null,why);
  assert.equal(s.guide.pending,false,why);
  assert.equal(s.count.search,1);
}
{
  const s=fork();
  let failed=false;
  s.coll.push=p=>{ if (p.x >= -2) return false; failed=true; return true; };
  for (let i=0;i<48 && !failed;i++) assert.equal(s.guide(north,start,false),null);
  assert.ok(failed);
  s.net.chs=[s.stem];
  assert.equal(poll(s,start,north,true),null,'discard a pending alternative on stream change');
  assert.equal(s.count.search,2);
}
{
  const s=fork();
  const middle=chain(0,6,0,30);
  middle.n1.push([s.finish,0,false]);
  s.net.chs.push(middle);
  s.stem.n1.push([middle,0,false]);
  let left=false,right=false;
  s.coll.push=p=>{
    if (p.x < -2) left=true;
    if (p.x > 2) right=true;
    return Math.abs(p.x)>2;
  };
  assert.ok(poll(s,start,north),'third branch is clear');
  assert.ok(left && right);
  assert.ok(s.count.samples<=301);
  assert.equal(s.count.search,1);
}
// A long common pavement must not consume the probe budget twice.
{
  const s=fork();
  for (const ch of s.net.chs) {
    for (let i=1;i<ch.p.length;i+=2) ch.p[i]+=69;
    ch.z+=69;
  }
  s.stem.p[1]=s.stem.z=0;
  s.stem.l=75;
  let midpoint=0;
  s.coll.sidewalkAt=(x,z)=>{
    s.count.samples++;
    if (z>35 && z<35.5) midpoint++;
    return 0;
  };
  assert.ok(poll(s,start,{x:0,z:149}),'reuse the verified 75 m approach');
  assert.equal(midpoint,1);
  assert.ok(s.count.samples<=301);
}

// A gap between one arm and the shared exit does not close the exit
// for an arm which meets it flush. Neither arm crosses the carriageway.
{
  const s=fork();
  s.coll.push=()=>false;
  s.left.p[4]=-1;
  s.coll.sidewalkAt=(x,z)=>{
    s.count.samples++;
    return z===30 && x<0 && x>-1 ? -Infinity : 0;
  };
  assert.ok(poll(s,start,north),'approach the same exit over the other seam');
  s.right.p[4]=-1;
  assert.equal(poll(s,start,north,true),null,'recheck both seams after reload');
}

// Optional replay with two real worker meshes, no scene or NPC startup.
// The six vertices are the public Hongdae station pavement from walkNets.
if (process.argv.includes('--hongdae')) {
  const {readFileSync}=await import('node:fs');
  const {ChunkCollider,chunkTerrainOffsets,initTerrainOverview}=await import('../src/streamer.js');
  const {decodeTerrainOverview,ROOF_PALETTE}=await import('../src/chunk-format.js');
  const {WORKER_TABLES}=await import('../src/worker-tables.js');
  const read=file=>new Uint8Array(readFileSync(new URL('../public/'+file,import.meta.url))).buffer;
  const json=file=>JSON.parse(new TextDecoder().decode(read(file)));
  const {terrain,grid,origin}=json('chunks/manifest.json');
  const {lat,lon}=json('data/world-static.json').heroLandmarks.find(p=>p.id==='hongdae');
  const goal={x:(lon-origin.lon)*origin.kx,z:(origin.lat-lat)*origin.kz};
  const overview=read(terrain.overview);
  initTerrainOverview(grid,overview);
  const coll=new ChunkCollider();
  let result;
  globalThis.self={postMessage:r=>{result=r;}};
  globalThis.postMessage=self.postMessage;
  await import('../src/chunk-worker.js');
  await self.onmessage({data:{type:'init',grid,overview:decodeTerrainOverview(overview),
    roofPalette:ROOF_PALETTE,tables:WORKER_TABLES}});
  assert.equal(result.type,'ready');
  for(const tz of [1,2]) {
    const key='-10,'+tz;
    const [demBuf,...extraDemBufs]=chunkTerrainOffsets(-10,tz).map(([a,b])=>
      read('chunks/height_'+(-5+a)+'_'+(Math.floor(tz/2)+b)+'.bin'));
    self.onmessage({data:{type:'build',key,lod:'near',buffer:read('chunks/c_-10_'+tz+'.bin'),demBuf,extraDemBufs}});
    assert.equal(result.type,'built');
    coll.setRoad(key,result.road);coll.setChunk(key,result.coll);
  }
  coll.warm(5000);
  const pavement={tx:-10,tz:2,x:-4733.222,z:1000.233,l:78.89,n0:[],n1:[],p:[
    -4702.624727,972.239537,-4706.307819,974.389648,-4721.260270,988.746803,
    -4736.212721,1003.103957,-4751.165171,1017.461111,-4760.136642,1026.075404
  ]};
  const sidewalks={active:()=>[{tx:-10,tz:2,chs:[pavement]}]};
  function follow(guided) {
    const walk=outingGuide(sidewalks,coll,()=>0,500);
    const cur={x:pavement.p[0],z:pavement.p[1]};
    cur.y=coll.sidewalkAt(cur.x,cur.z);
    for(let i=0;i<160;i++) {
      if(Math.hypot(goal.x-cur.x,goal.z-cur.z)<=38) return 'arrived';
      const to=guided?walk(goal,cur,false):goal;
      if(!to) continue;
      const angle=Math.atan2(to.z-cur.z,to.x-cur.x);
      const heading=guided?Math.round(angle*4/Math.PI)*Math.PI/4:angle;
      cur.x+=.5*Math.cos(heading);cur.z+=.5*Math.sin(heading);
      cur.y=coll.sidewalkAt(cur.x,cur.z);
      if(!(cur.y>-1e8)) return coll.kindAt(cur.x,cur.z)===1?'road':'gap';
      assert.ok(!coll.push({...cur},.4,cur.y+.5));
    }
    return 'lost';
  }
  assert.equal(follow(false),'road');
  assert.equal(follow(true),'arrived');
  console.log('Hongdae: direct bearing reaches carriageway, eight-way walking directions stay on pavement');
}
