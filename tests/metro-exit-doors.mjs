// Every street exit gets its door on the side of the fare hall it stands on.
// A passage must not run through the hall, loop back and enter from behind.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { capitalNetwork } from '../public/metro/capital-network.js';
import { sampleTri } from '../src/streamer.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { createTimetable } from '../public/metro/metro-service.js';
import { railGround } from '../public/metro/metro-surface.js';
import { concourse, entranceRoute, entryLine, hallLine, levelGate, stationAccess } from '../public/metro/metro-concourse.js';

const read=file=>{ const b=readFileSync(file); return decodeTerrainOverview(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)); };
const {stations,services}=capitalNetwork(JSON.parse(readFileSync('public/data/subway-stations.json')));
const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const world=(lat,lon)=>({x:(lon-origin.lon)*origin.kx,z:(origin.lat-lat)*origin.kz});
stations.forEach((s,i)=>Object.assign(s,{_i:i},world(s.lat,s.lon)));
const korea=read('public/data/korea-overview.bin');
const ground=(x,z)=>sampleTri(korea.heights,korea.nx,korea.nz,korea.x0,korea.z0,korea.cell,x,z);
const table=createTimetable(stations,services,railGround(ground));
const {abs,cos,sin,PI}=Math;

let count=0, crossed=0, loops=0, sadang;
for(const s of stations) for(const line of new Set(s.lines.map(id=>hallLine(s,id)))) {
  const exits=(s.exits || []).filter(e=>e[4]!==0).map((pin,i)=>({s,pin,number:pin[3] || i+1,
    ...world(pin[0],pin[1]),yaw:pin[2]*PI/180,scale:pin[4] || 1}))
    .filter(e=>entryLine(s,e.number,e.pin)===line && !levelGate(e));
  const [platform]=table.platforms(s,line);
  if(!exits.length || !platform) continue;
  const deck=table.deck(platform), path=stationAccess(s,deck,exits,null,ground);
  const room=concourse(exits,ground,path,deck), {origin:o,half,depth}=room;
  const local=p=>{ const x=p.x-o.x,z=p.z-o.z; return [x*cos(o.yaw)-z*sin(o.yaw),x*sin(o.yaw)+z*cos(o.yaw)-path.hall]; };
  const taken=room.mouths.map(m=>[m.side,m.x,m.z]);
  taken.forEach(([side,x,z],i)=>{
    assert.ok([-1,0,1,2].includes(side) && abs(x)<=half,s.name);
    if(side===2) assert.ok(abs(x)>6.5,s.name+' door inside the fare bank');
    for(const [k,u,v] of taken.slice(i+1)) if(k===side) assert.ok(abs(u-x)+abs(v-z)>3.6,s.name+' doors overlap');
  });
  for(const m of room.mouths) {
    count++;
    const {points,length}=entranceRoute(path,room,m);
    let turn=0, hit=0;
    points.forEach((p,i)=>{
      if(i) { const d=p.yaw-points[i-1].yaw; turn+=abs(Math.atan2(sin(d),cos(d))); }
      const [x,z]=local(p);
      if(length-p.d>3.6 && abs(x)<half-1 && z>1 && z<depth-1 && abs(p.y-o.y+5.1)<3.2) hit++;
    });
    if(turn>1.5*PI) loops++;
    if(hit>1) {
      crossed++;
      // Only stairs which come down on top of the hall itself may touch it.
      const [x,z]=local(m.lip), gap=Math.max(abs(x)-half,-z,z-depth);
      assert.ok(gap<50,s.name+' '+m.exit.number+' runs through the hall');
      assert.ok(length<85,s.name+' '+m.exit.number+' '+length);
    }
    if(s.id==='sadang' && m.exit.number==='8') sadang={side:m.side,length,turn};
  }
}
console.log('exits',count,'over the hall',crossed,'more than 270 degrees',loops,sadang);
assert.ok(count>3000);
assert.ok(crossed<count*.035);
assert.ok(loops<count*.006);
assert.equal(sadang.side,2);
assert.ok(sadang.length<75 && sadang.turn<PI/2);
console.log('PASS exit doors face their exits');
