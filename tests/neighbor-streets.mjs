import assert from 'node:assert/strict';
import fs from 'node:fs';
import {create} from '../public/npc/npc-sim.js';
import {streetStories} from '../public/npc/street-stories.js';

const data = fs.readFileSync('public/data/citizens/capacity.bin');
const notices = [];
let coords = [35.102,129.032], lookups = 0;
const options = {
  cam:{position:{x:0,z:0,clone:()=>null}}, econ:false,
  toLL:() => { lookups++; return coords; }, ts:s=>notices.push(s)
};
const sim = create(data.buffer.slice(data.byteOffset,data.byteOffset+data.length), options);
const J = sim.so.J = JSON.parse(fs.readFileSync('public/data/npc/social.json'));
J.p.fam = 1;
const pair = agent => [0,1].map(replica=>({
  isCrowd:true, _sj:1, x:replica, y:0, z:0, hs0:2*agent+replica,
  npc:{uuid:agent+':'+replica,displayName:'김'+replica,sim:{agent,replica}}
}));
function finish(actors) {
  for(let i=0;i<100;i++) sim.tick(actors,.1);
}
let actors = pair(1);
sim.tick(actors,.6);
assert.match(sim.so.say[2].s,/자갈치/);
sim.tick([],.1);
assert.equal(notices.length,0);
sim.so.cd.clear();
actors = pair(1);
sim.tick(actors,.6);
assert.match(sim.so.say[2].s,/자갈치/);
finish(actors);
assert.match(notices[0],/1\/2/);
actors = pair(2);
sim.tick(actors,.6);
finish(actors);
assert.match(notices[1],/완료/);
const stories = streetStories(options);
const [a,b] = pair(9);
options.cam.position.x = 60;
lookups = 0;
assert.equal(stories.prepare(a,b,1),undefined);
assert.equal(lookups,0);
options.cam.position.x = 0;
coords = [37.566,126.978];
assert.equal(stories.prepare(a,b,1),undefined);
coords = [35.102,129.032];
stories.prepare(a,b,1).complete();
assert.equal(stories.prepare(b,a,1),undefined);
assert.equal(stories.prepare(b,a,2).action,'walk');
console.log('Regional street conversations and listening quest passed');
