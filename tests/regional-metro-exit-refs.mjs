import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {METRO_DATA} from '../public/journey/metro-data.js';
import {regionalStations,regionalDoors,regionalStreetDoor,firstExitNumber} from '../public/metro/metro-path.js';
import {createTimetable,regionalServices} from '../public/metro/metro-service.js';
import {concourse,stationAccess} from '../public/metro/metro-concourse.js';
import {signNo} from '../public/props-ext/metro-entrances.js';

const geo=JSON.parse(readFileSync(new URL('../public/props-ext/regional-metro.json',import.meta.url)));
const stations=regionalStations(METRO_DATA,geo);
const flat=()=>10;
const table=createTimetable(stations,regionalServices(METRO_DATA,stations),flat);
const counts=new Map();
const checked=new Set();
let last,duplicates=0,unknown=0,primary=0;

for(const station of stations) {
  const doors=regionalDoors(station);
  const deck=table.deck(table.platforms(station,station.lines[0])[0]);
  const path=stationAccess(station,deck,doors,null,flat);
  const room=concourse(doors,flat,path,deck);
  assert.equal(room.mouths.length,doors.length);
  assert.equal(firstExitNumber(station),doors[0].number);
  const labels=new Set();
  let changed=0;
  for(const [i,row] of station.entries.entries()) {
    const [si,x,z,angle,ref]=row;
    const pin={name:geo.s[si][0],city:geo.s[si][4],x,z,yaw:angle*Math.PI/180,ref};
    const street=regionalStreetDoor(stations,pin,last);
    assert.equal(street.s,station);
    last=street.s;
    const door=doors[i];
    const mouth=room.mouths.find(m=>m.exit.x===x && m.exit.z===z);
    assert.equal(mouth.exit,door,'exit selection must remain keyed by position');
    assert.equal(door.secondary,i>0);
    assert.equal(door.yaw,street.yaw);
    assert.equal(door.number,street.number);
    assert.equal(door.number,signNo(ref)||'?',station.name+' '+ref);
    assert.ok(!checked.has(row));
    checked.add(row);
    if(!signNo(ref)) { unknown++; continue; }
    if(labels.has(ref))duplicates++;
    labels.add(ref);
    if(door.number!==i+1) {
      changed++;
      if(i===0)primary++;
    }
  }
  const c=counts.get(station.city) || {stations:0,refs:0};
  if(changed)c.stations++;
  c.refs+=changed;
  counts.set(station.city,c);
}
// Some street entrances are outside the playable station collection.
const playable=METRO_DATA.stations.reduce((n,row)=>n+row[3].length/2,0);
assert.equal(checked.size,playable);
assert.ok(duplicates>0 && unknown>0);
assert.equal(counts.size,4);
for(const c of counts.values())assert.ok(c.refs && c.stations);
assert.equal(regionalStreetDoor(stations,{x:0,z:0},last),undefined);
assert.equal(firstExitNumber({exits:[[0,0,0,'7-1']]}),'7-1');
assert.equal(firstExitNumber({intercity:true}),1);
console.log('[PASS]',Object.fromEntries(counts),{primary,unknown,duplicates,checked:checked.size});
