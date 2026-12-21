import { capitalNetwork } from '../public/metro/capital-network.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sampleTri } from '../src/streamer.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { PLATFORM_SPAN } from '../public/metro/metro-path.js';
import { createTimetable, otherFace, passingTrain } from '../public/metro/metro-service.js';
import { createRailway, DECK, levels, sharedIsland, shift, rideAt } from '../public/metro/metro-rail.js';
import { HALF, mouth, otherDoor, stationDoors, transferPath } from '../public/metro/metro-transfer.js';
import { railGround } from '../public/metro/metro-surface.js';
import { openTracks, openPlatforms, railTerrain } from '../public/metro/metro-surface-data.js';

const data=capitalNetwork(JSON.parse(readFileSync('public/data/subway-stations.json')));
const {stations,services}=data;
const origin=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
for (const [i,s] of stations.entries()) Object.assign(s,{_i:i,x:(s.lon-origin.lon)*origin.kx,z:(origin.lat-s.lat)*origin.kz});
const bytes=readFileSync('public/chunks/terrain_overview.bin');
const dem=decodeTerrainOverview(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
const macro=readFileSync('public/data/korea-overview.bin');
const korea=decodeTerrainOverview(macro.buffer.slice(macro.byteOffset,macro.byteOffset+macro.byteLength));
// The cropped grid must produce the exact national height before
// enableKorea() has loaded the rest of the map.
for (const {x,z,name} of stations) {
  const sample=t=>sampleTri(t.heights,t.nx,t.nz,t.x0,t.z0,t.cell,x,z);
  assert.ok(Math.abs(sample(korea)-sample(railTerrain))<1e-6,name);
}
const ground=railGround((x,z)=>{
  const t=x>=dem.x0 && z>=dem.z0 && x<=dem.x0+(dem.nx-1)*dem.cell && z<=dem.z0+(dem.nz-1)*dem.cell ? dem : korea;
  return sampleTri(t.heights,t.nx,t.nz,t.x0,t.z0,t.cell,x,z,t===dem?t.cover:undefined);
});
const rail=createRailway(stations,services,ground);
const network=createTimetable(stations,services,ground);
// Both passenger views must meet at exactly the same walkable seam.
// Include every through service, even when CI samples the tunnel checks.
function layout(s,id,here=network.platforms(s,id)[0]) {
  const run=network.runs(here)[0];
  const other=run.platforms[run.start].island ? otherFace(network,run,run.start,id)?.platform : null;
  const alternatives=network.platforms(s,id).filter(p=>p!==here);
  return stationDoors(network,s,id,alternatives,other);
}
let islands=0;
for(const s of stations) for(const line of s.lines) {
  if(!sharedIsland(s,line)) continue;
  const key=s.name+'/'+line;
  for(const platform of network.platforms(s,line)) {
    const run=network.runs(platform)[0];
    if(!run.platforms[run.start].island) continue;
    const opposite=otherFace(network,run,run.start,line).platform;
    const stairs=layout(s,line,platform);
    assert.ok(!stairs.some(p=>p.platform===opposite),key+' stairs across island');
    assert.deepEqual(new Set(stairs.filter(p=>p.id!==line).map(p=>p.id)),
      new Set(network.lines(s).filter(id=>id!==line)),key+' transfers');
  }
  const decks=network.platforms(s,line).flatMap(p=>network.runs(p).map(r=>r.platforms[r.start])).filter(d=>d.island);
  assert.ok(decks.length>=2,key);
  for(const d of decks) {
    const at=shift(d,4.8,-PLATFORM_SPAN-1.7);
    assert.ok(decks.some(other=>{
      const across=shift(other,-4.8,-PLATFORM_SPAN-1.7);
      return Math.cos(other.yaw-d.yaw)<-.99999 &&
        Math.hypot(across.x-at.x,across.y-at.y,across.z-at.z)<1e-5;
    }),key);
  }
  islands++;
}
console.log('[PASS] coincident island crossings',islands);
// Upper bounds on playable walks between doors, including vertical travel.
// Short connections and deep interchanges previously made full loops.
const limits={
  '충무로 3 → 4':56, '복정 8 → 수인분당':55, '마곡나루 9 → 공항':50,
  '왕십리 2 → 5':70, '공덕 공항 → 경의중앙':175, '서울역 GTX-A → 경의중앙':300
};
let count=0, links=0, same=0;
const sample=['pr','nightly'].includes(process.env.KOOP_TEST_SCOPE);
for (const s of stations) {
  if (sample && !['마곡나루','충무로','복정','시청','서울역','왕십리','종로3가','수서','구로','성수','강동','종각','김포공항','대곡','부평','기흥'].includes(s.name)) continue;
  const lines=network.lines(s);
  if (lines.length>1) count++;
  const decks=new Map(), approaches=[];
  for (const line of lines) {
    const run=network.runs(network.platforms(s,line)[0])[0];
    const deck=run.platforms[run.start];
    if (deck.elevated) assert.ok(deck.y>=ground(s.x,s.z)+8);
    else if (deck.openAir) assert.ok(deck.y>=ground(s.x,s.z)+1);
    else assert.ok(deck.y<=ground(s.x,s.z)-12);
    for (const prev of decks.values()) assert.ok(Math.abs(prev.y-deck.y)>=DECK-1e-6 ||
      (prev.openAir && deck.openAir && prev.y===deck.y && Math.abs(Math.sin(prev.yaw-deck.yaw))<1e-6 &&
       Math.hypot(prev.x-deck.x,prev.z-deck.z)>19),s.name);
    decks.set(line,deck);
    // Include the curve beyond the level platform in each direction.
    for (const k of [run.start-1,run.start]) {
      const track=run.tracks[k];
      if (!track) continue;
      for (let m=0;m<=100;m+=.5)
        approaches.push(track.at(k<run.start ? track.length-m : m));
    }
  }
  const order=levels(s);
  for(const from of decks.keys()) for(const here of network.platforms(s,from)) {
    const r=network.runs(here)[0],a=r.platforms[r.start];
    const entries=layout(s,from,here);
    for (const p of entries) {
      assert.ok(p.inset>=p.half && p.inset+p.half<=PLATFORM_SPAN,s.name);
      for (const q of entries) if (p!==q && p.side===q.side)
        assert.ok(Math.abs(p.inset-q.inset)>p.half+q.half,s.name);
    }
    const doors=entries.filter(d=>d.id!==from);
    assert.deepEqual(new Set(doors.map(d=>d.id)),new Set(lines.filter(id=>id!==from)));
    for(const p of entries) {
      const reverse=p.platform && network.runs(p.platform)[0];
      const b=reverse ? reverse.platforms[reverse.start] : decks.get(p.id),start=mouth(a,p);
      const out=otherDoor(start,b,layout(s,p.id,p.platform).filter(d=>d.id===from &&
        (!reverse || d.platform===here)));
      const end=mouth(b,out);
      const dir=Math.sign(end.y-start.y);
      const between=order.map(id=>decks.get(id)).filter(d=>d && (d.y-start.y)*dir>0 && (end.y-d.y)*dir>0)
        .sort((u,v)=>(u.y-v.y)*dir);
      const link=transferPath(start,end,between);
      const label=s.name+' '+from+' → '+p.id;
      assert.ok(link,label+' blocked');
      if(!reverse && here===network.platforms(s,from)[0]) {
        const limit=limits[label];
        if(limit) assert.ok(link.length<limit,label+' detour '+link.length);
      }
      assert.ok(link.length>25 && Number.isFinite(link.length),label);
      for (const [d,v] of [[0,start],[link.length,end]]) {
        const q=link.at(d);
        assert.ok(Math.hypot(q.x-v.x,q.y-v.y,q.z-v.z)<1e-6,label);
      }
      for (let i=1;i<link.points.length;i++) {
        const q=link.points[i];
        assert.ok(Math.abs(q.y-link.points[i-1].y)<=.17,label);
        assert.ok(q.half>=HALF && q.half<=1.62,label+' opening');
        // Different flights may stack but their headroom must not overlap.
        for(let j=0;j<i;j++) {
          const p=link.points[j];
          if(q.d-p.d<4.3 || Math.abs(q.y-p.y)>=3.26) continue;
          assert.ok((q.x-p.x)**2+(q.z-p.z)**2>(q.half+p.half)**2,label+' folded stair');
        }
        // Pedestrian tunnel floor and ceiling vs. the 5.9 m wide bore.
        for (const u of approaches) {
          if (q.y>u.y+3.8 || q.y+3.26<u.y-1.25) continue;
          assert.ok((q.x-u.x)**2+(q.z-u.z)**2>(2.95+q.half)**2,label);
        }
      }
      if (reverse) same++; else links++;
    }
  }
}
assert.ok(count>0 && links>0);
console.log('[PASS]',count,'interchanges,',links,'interline and',same,'same-line approaches clear track and ceiling envelopes');

// Sample both tracks, including the approaches where neighbouring stations
// use very different depths (Haengdang to Wangsimni on line 5).
const byId=new Map(stations.map(s=>[s.id,s]));
// Compare actual passenger routes with the second rail rendered in the
// same bore. Ring services repeat the first station in a second lap.
let pairs=0;
for(const {line,stops} of services) {
  const run=network.plan({line,service:stops,stops:stops.map(id=>byId.get(id))});
  for(const [i,track] of run.tracks.entries()) {
    if(track.single) {
      assert.equal(line,'6');
      continue;
    }
    const a=run.order[i],b=run.order[i+1],label=line+' '+a.name+' / '+b.name;
    const reverse=network.platforms(b,line).flatMap(p=>network.runs(p))
      .find(r=>r.local===run.local && r.order[r.start+1]===a);
    assert.ok(reverse,label);
    const back=reverse.tracks[reverse.start];
    const deck=run.platforms[i],across=reverse.platforms[reverse.start+1];
    assert.ok(Math.cos(deck.axis.yaw-across.axis.yaw)<-.99999,label+' bearing');
    assert.ok(Math.abs(Math.hypot(deck.x-across.x,deck.z-across.z)-(deck.island?22.2:4.4))<1e-5,label);
    const halfway=back.at(back.length/2);
    const when=(reverse.times[reverse.start]+10+back.duration/2)*1000;
    const coming=passingTrain([reverse],a,b,when,halfway);
    assert.ok(coming && Math.hypot(coming.x-halfway.x,coming.z-halfway.z)<1e-5,label+' opposing train');
    assert.equal(track.points.length,back.points.length,label);
    for(let j=0;j<track.points.length;j++) {
      const p=track.points[j],q=back.points.at(-1-j);
      assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>=4.399,label+' lane separation');
      assert.ok(Math.hypot(p.farX-q.x,p.farZ-q.z,p.y-q.y)<1e-5,label+' opposite rails');
    }
    pairs++;
  }
}
console.log('[PASS]',pairs,'paired tracks, no crossovers');
const covered=new Set(),platforms=new Set();
let checked=0;
for (const {line,stops} of services) {
  if (sample && !['1','2','5','공항','경의중앙','경춘','용인','인천2'].includes(line)) continue;
  const directions=line==='6' ? [stops] : [stops,stops.slice().reverse()];
  for (const ids of directions) {
    const run=rail.plan({line,service:stops,stops:ids.map(id=>byId.get(id))});
    for (const [k,track] of run.tracks.entries()) {
      const label=line+' '+run.order[k].name+' → '+run.order[k+1].name;
      const a=run.order[k],b=run.order[k+1];
      const key=(x,y)=>line+'/'+x.id+'/'+y.id+(run.local && y.id==='ov-090'?'/local':'');
      const id=openTracks[key(a,b)]?key(a,b):key(b,a);
      const survey=openTracks[id];
      assert.equal(track.exposed,!!survey,label);
      for(const i of [k,k+1]) {
        const p=run.platforms[i],name=p.id+'/'+line;
        const local=run.local && p.id==='ov-090';
        assert.equal(p.kind,local?1:openPlatforms[name] || 0,label);
        if(p.openAir && !local) platforms.add(name);
      }
      let expected='',observed='';
      if(survey) {
        // Compare transitions in travel order, including short open cuts
        // between tunnels, with the classification used by the cab.
        for(const [,kind] of survey[0]) {
          const state=kind?'G':'T';
          if(!expected.endsWith(state)) expected+=state;
        }
        if(id!==key(a,b)) expected=expected.split('').reverse().join('');
        if(a.name==='팔당' && b.name==='운길산') {
          assert.equal(expected,'GTGTG');
          assert.ok(track.points.every(p=>p.y<90),label+' climbs ridge');
        }
        if(a.name==='신원' && b.name==='국수') assert.equal(expected,'GTGTG');
        if(a.name==='평내호평' && b.name==='천마산') assert.equal(expected,'GTG');
        if(a.name==='인천대공원' && b.name==='운연') assert.equal(expected,'GTG');
        for(const p of [run.platforms[k],run.platforms[k+1]]) {
          if(['경의선신촌','운연'].includes(p.name)) assert.ok(p.covered && p.kind===1,label);
        }
        covered.add(id);
        assert.equal(track.outdoor(0),run.platforms[k].openAir,label);
        assert.equal(track.outdoor(track.length),run.platforms[k+1].openAir,label);
        assert.ok(track.points.some(p=>p.kind),label);
        if(survey[0].every(([,kind])=>kind)) assert.ok(track.points.every(p=>p.kind),label+' false portal');
        if(id==='공항/dmc/magongnaru') {
          assert.ok(!track.outdoor(0) && !track.outdoor(track.length),label);
          assert.ok(track.points.some(p=>p.kind===2),label+' river crossing');
        }
        if(id==='1/yongsan/noryangjin' || id==='2/ov-198/ov-197') {
          const ride=rideAt({...run,start:k},0,(run.times[k]+10+track.duration/2)*1000);
          assert.ok(ride.bridge && ride.outdoor && ride.pose.y>20,label);
          assert.equal(track.truss,line==='1');
        }
        if(line==='용인') assert.ok(track.thirdRail && track.points.every(p=>p.kind),label);
      }
      for (let i=1;i<track.points.length;i++) {
        const a=track.points[i-1],b=track.points[i];
        assert.ok(Math.abs(a.y-b.y)<=.08*Math.hypot(a.x-b.x,a.z-b.z)+1e-6,label+' grade');
      }
      for (let d=0;d<track.length;d+=2) {
        const q=track.at(d);
        const outside=track.outdoor(d);
        const state=outside?'G':'T';
        if(survey && !observed.endsWith(state)) observed+=state;
        if (outside) {
          assert.ok(q.y>ground(q.x,q.z)+.5,label+' elevated clearance');
          continue;
        }
        if (track.exposed && ground(q.x,q.z)-q.y<6.8) continue; // transition at the portal
        assert.ok(ground(q.x,q.z)-q.y-3.8>=3-1e-6,label+' tunnel cover');
        checked++;
      }
      if(survey) assert.equal(observed,expected,label+' portals');
    }
  }
}
if(!sample) {
  assert.deepEqual(covered,new Set(Object.keys(openTracks)));
  assert.deepEqual(platforms,new Set(Object.keys(openPlatforms)));
}
console.log('[PASS]',covered.size,'surface alignments and',platforms.size,'open-air station and line pairs');
assert.ok(checked>0);
console.log('[PASS]',checked,'tunnel roof samples, at least 3 m cover and at most 8% grade');
