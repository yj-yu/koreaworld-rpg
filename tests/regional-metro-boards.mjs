import assert from 'node:assert/strict';
import * as THREE from 'three';
import {hallBoards} from '../public/metro/metro-signs.js';
import {readFileSync} from 'node:fs';
import {METRO_DATA} from '../public/journey/metro-data.js';
import {regionalStations} from '../public/metro/metro-path.js';
import {createTimetable,regionalServices} from '../public/metro/metro-service.js';
import {concourse,stationAccess} from '../public/metro/metro-concourse.js';
const geo=JSON.parse(readFileSync(new URL('../public/props-ext/regional-metro.json',import.meta.url),'utf8'));
const stations=regionalStations(METRO_DATA,geo),flat=()=>10;
const table=createTimetable(stations,regionalServices(METRO_DATA,stations),flat);
const counts={};
let bytes=0, max=0;
function canvas(){
  const words=[];
  const c={clearRect(){words.length=0;},measureText:()=>({width:64}),fillText(text){words.push(text);},
    fillRect(){},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},closePath(){},stroke(){}};
  return {getContext:()=>c,words};
}
const original=globalThis.document;
globalThis.document={createElement:canvas};
function check(station) {
  // Only the geometry of the street entrances affects the board positions.
  const doors=station.entries.map(([,x,z,a],i)=>({
    s:station,x,z,yaw:a*Math.PI/180,scale:1,number:i+1,secondary:i>0
  }));
  const platform=table.platforms(station,station.lines[0])[0];
  const deck=table.deck(platform);
  const path=stationAccess(station,deck,doors,null,flat);
  const {half,mouths}=concourse(doors,flat,path,deck);
  const rears=mouths.filter(m=>m.side===2).map(m=>m.x).sort((a,b)=>a-b);
  const atRear=(x,reach)=>rears.some(u=>Math.abs(u-x)<reach);

  const run=table.runs(platform)[0];
  const line={id:station.lines[0],color:'#097b9c'};
  const hall=new THREE.Group(), cases=[];
  const boards=hallBoards(THREE,hall,station,line,half,10,20,atRear);
  for(const side of [-1,1])boards.wing(side,x=>cases.push(x));
  boards.dock(run.order,run.start);
  assert.equal(hall.children.length,cases.length*2);
  const totals=counts[station.city]??={visits:0,shared:0,avoided:0};
  totals.visits++;
  if(!cases.length)return;
  const [title,map]=hall.children;
  assert.ok(title.material.map.image.words.includes(station.name));
  const route=map.material.map;
  const start=Math.max(0,Math.min(run.start-2,run.order.length-5));
  const labels=run.order.slice(start,start+5).map(s=>s.labelName||s.name);
  assert.deepEqual(route.image.words,labels);
  for(const [i,x] of cases.entries()){
    assert.ok(!atRear(x,4));
    for(const j of [0,1]){
      const plate=hall.children[i*2+j], first=hall.children[j];
      assert.equal(plate.position.x,x);
      assert.equal(plate.position.z,20-(j ? .077 : .076));
      assert.equal(plate.rotation.y,Math.PI);
      assert.ok(plate.material===first.material && plate.geometry===first.geometry);
    }
  }
  // The same train may dock again. A branch reversal must still repaint.
  const version=route.version;
  boards.dock([...run.order],run.start);
  assert.equal(route.version,version);
  const reverse=[...run.order].reverse();
  boards.dock(reverse,reverse.length-1-run.start);
  if(new Set(labels).size===labels.length && labels.length>1)assert.ok(route.version>version);
  const saved=(cases.length-1)*4*[title,map].reduce((s,p)=>s+p.material.map.image.width*p.material.map.image.height,0);
  bytes+=saved;
  max=Math.max(max,saved);
  totals.shared+=cases.length>1;
  totals.avoided+=cases.length-1;
  boards.releaseCopies();
  assert.equal(hall.children.length,2);
  for(const m of hall.children){
    m.material.map.dispose();
    m.material.dispose();
    m.geometry.dispose();
  }
}
try {
  for (const station of stations) check(station);
} finally {
  globalThis.document=original;
}
assert.equal(Object.keys(counts).length,4);
for(const c of Object.values(counts))assert.ok(c.shared>c.visits/2);
console.log('[PASS] Concourse boards',counts,{avoidedCanvasBytes:bytes,maxPerHall:max});
