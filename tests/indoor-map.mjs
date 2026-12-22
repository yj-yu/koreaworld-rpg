// The minimap keeps showing something indoors: a floor plan in rooms and
// stations, the street map on a moving train.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { wallParts, platformPlan, passagePlan, flightPlan, indoorPlan, drawIndoor, installIndoorMap } from '../public/ui/indoor-map.js';

assert.deepEqual(wallParts(-5,5,[]),[[-5,5]]);
assert.deepEqual(wallParts(-5,5,[[3,1],[-2,1]]),[[-5,-3],[-1,2],[4,5]]);
assert.deepEqual(wallParts(-5,5,[[-5,1],[5,1]]),[[-4,4]],'a doorway at the corner leaves no sliver');

// A shop: the world offset applies once and the front wall is open at the door.
const O={x:100,y:4,z:-50};
const shop={W:8,D:10,door:[1,4.2],counter:[0,-3],solid:[[-9,-1,-2,1]],group:{position:O}};
const st={mode:'walk',pos:{x:101,y:4,z:-47},yaw:0,camYaw:.4};
const room=indoorPlan(st,shop);
assert.deepEqual(room.floors,[[[96,-55],[104,-55],[104,-45],[96,-45]]]);
assert.deepEqual(room.blocks,[[[96,-51],[98,-51],[98,-49],[96,-49]]],'furniture is clipped to the room');
assert.ok(room.walls.some(w=>w[0][0]===96 && w[1][0]===100.1),'front wall stops at the door');
assert.ok(!room.north,'a shop interior does not follow the street bearing');
assert.equal(indoorPlan(st,shop),room,'the plan is reused between frames');
const corner=Math.hypot(4,5);
assert.ok(room.radius>corner && room.radius<corner+1,'the whole room fits the circle at any heading');

// A platform: an island has its second face behind the rear wall.
const line={id:'2',color:'#00a84d'};
const station=(island,other)=>({line,dock:0,exit:{number:'3-1'},view:{other},
  doors:[{side:1,inset:3.4,half:1.15,line:{id:'5',color:'#996cac'}}],
  run:{platforms:[{x:0,y:0,z:0,yaw:0,island}]},
  path:{landing:0,platform:20,edge:29.4,floor:z=>z<20?-z/4:-5,frame:z=>({x:0,y:0,z:z-31.1,yaw:0})}});
const depth=t=>{ const z=platformPlan(t).floors.filter(p=>p.length===4 && Math.abs(p[0][0])>13).flat().map(p=>p[1]); return [Math.min(...z),Math.max(...z)].map(v=>+v.toFixed(1)); };
assert.deepEqual(depth(station(false,null)),[-11.1,-1.7]);
assert.deepEqual(depth(station(true,{})),[-20.5,-1.7]);
assert.deepEqual(depth(station(false,{})),[-11.1,15.5]);
const marks=platformPlan(station(false,null)).marks;
assert.deepEqual(marks.map(m=>m.text),['5','3-1']);

// A stair leaves the plan once it is a storey up, and a folded transfer keeps
// only the flight at the walker's height.
const climb=platformPlan(station(false,null));
assert.ok(climb.steps.length>0 && Math.min(...climb.steps.flat().map(p=>p[1]))>=-11.1-10.8);
const fold=[0,3,6,9,12,15].map(y=>({x:0,y,z:y*2,yaw:0,half:1.62}));
const passage=height=>passagePlan({line,cross:{to:{line},link:{points:fold}}},height).floors.length;
assert.equal(passage(0),1);
assert.equal(passage(6),2);

// Halfway down a long stair the flight around the walker is still drawn.
const long=station(false,null);
Object.assign(long.path,{platform:60,link:{},frame:z=>({x:0,y:-z/4,z,yaw:0})});
assert.ok(flightPlan(long,-8).floors.length>60);
const midway=indoorPlan({...st,pos:{x:0,y:-7.5,z:30},metro:Object.assign(long,{z:30})},null);
assert.equal(midway.label,'계단');
assert.ok(midway.floors.some(q=>q.some(p=>Math.abs(p[1]-30)<.4)),'the walker stands on the plan');

// Outdoors and on board the street map is used, so nothing may be drawn.
assert.equal(indoorPlan(st,null),null);
assert.equal(indoorPlan({...st,metro:{ride:{}}},null),null);

const calls=[];
const context=new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:40}):o[k] ?? ((...a)=>{ calls.push([k,...a]); }),set:(o,k,v)=>{ o[k]=v; return true; }});
for(const size of [460,1400]) for(const miniUp of [false,true]) {
  calls.length=0;
  drawIndoor(context,size,{...st,miniUp},room);
  assert.ok(calls.every(c=>c.slice(1).every(v=>typeof v!=='number' || Number.isFinite(v))));
  const floor=calls.filter(c=>c[0]==='moveTo' || c[0]==='lineTo').slice(0,4);
  for(const [,x,y] of floor) assert.ok(Math.hypot(x-size/2,y-size/2)<=size/2,'the plan scales with the canvas');
}
const root={__game:{interact:{floor:null}}};
installIndoorMap(root); installIndoorMap(root);
assert.equal(root.__miniLayers.length,1);
assert.equal(root.__indoorMap(context,460,st),false);
root.__game.interact.floor=shop;
assert.equal(root.__indoorMap(context,460,st),true);

// Nothing hides the minimap in a station or a room again.
assert.ok(!/\.metro-inside :is\([^)]*#mini[,)]/.test(fs.readFileSync('src/subway.css','utf8')));
assert.ok(!/OUT_IDS = \[[^\]]*'mini'/.test(fs.readFileSync('public/interact/indoor-ui.js','utf8')));
assert.match(fs.readFileSync('src/map.js','utf8'),/if \(window\.__indoorMap\?\.\(mg, R, st\)\) return false;/);
console.log('PASS indoor floor plans');
