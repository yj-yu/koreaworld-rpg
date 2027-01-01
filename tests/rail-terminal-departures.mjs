import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {railNetwork,railAlignment,railLines} from '../public/metro/intercity.js';
import {corridors} from '../public/metro/intercity-tracks.js';
import {createTimetable} from '../public/metro/metro-service.js';
import {platformTrain} from '../public/metro/metro-rail.js';
import {terminalDepartures,platformNumber} from '../public/metro/rail-terminal.js';

const {origin}=JSON.parse(readFileSync(new URL('../public/chunks/manifest.json',import.meta.url)));
const {stations,services}=railNetwork(origin);
const table=createTimetable(stations,services,()=>7,(a,b,line)=>railAlignment(a,b,line,corridors));
const base=1798000032000;
let directions=0,frames=0,paints=0;
for(const station of stations){
  const paths=station.lines.flatMap(id=>table.platforms(station,id).map(p=>{
    const run=table.runs(p)[0], line=railLines[id];
    return {run,name:line.name,dest:run.order.at(-1).name,number:platformNumber(station,line,run)};
  }));
  directions+=paths.length;
  const byTrack=new Map(paths.map(p=>[p.number,p]));
  assert.equal(byTrack.size,paths.length,station.name);
  let rows, builds=0;
  const update=terminalDepartures(station,{paint(list){
    paints++;
    rows=list;
    for(const row of list){
      assert.deepEqual(Object.keys(row).sort(),['dest','name','number','wait']);
      assert.equal(row.dest,byTrack.get(row.number).dest);
      assert.equal(row.name,byTrack.get(row.number).name);
    }
  }});
  // A hall must continue after the route cache evicts unused geometry.
  // The board should neither sample a track nor retain it for later ticks.
  const lazy={
    platforms:table.platforms,
    runs(p){
      const {times,start,headway,order}=table.runs(p)[0];
      builds++;
      return [{times,start,headway,order,
        get tracks(){assert.fail('board sampled geometry');},
        get platforms(){assert.fail('board requested a train pose');}}];
    }
  };
  function inspect(now){
    update(lazy,now);
    const boarding=paths.filter(p=>platformTrain(p.run,now).canBoard)
      .map(p=>p.number).sort((a,b)=>a-b).slice(0,6);
    assert.deepEqual(rows.filter(p=>p.wait===0).map(p=>p.number),boarding,station.name);
    assert.equal(rows.length,Math.min(6,paths.length));
    frames++;
  }
  // One real in-game headway, including all subsecond transitions.
  for(let frame=0;frame<60*24;frame++)inspect(base+frame*1000/60);
  assert.equal(builds,paths.length);
  // A hidden tab or service-clock correction must not pin an old board.
  inspect(base+3600000);
  inspect(base+500);
  assert.equal(builds,paths.length);
}
assert.equal(stations.length,63);
assert.equal(directions,services.reduce((n,s)=>n+2*(s.stops.length-1),0));
assert.ok(paints<=stations.length*26,'aggregate texture uploads exceed one per second plus clock jumps');
console.log('[PASS]',stations.length,'rail halls,',directions,'departures,',frames,'frames,',paints,'board paints');
