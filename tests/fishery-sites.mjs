import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import * as coast from '../public/countryside/harbour/index.js';
import { districtOf } from '../public/countryside/harbour/records.js';
import { createSpots, encodeSpots } from '../public/countryside/harbour/spots.js';
import { interruptVisitors } from '../public/lib/visitor.js';

const survey = JSON.parse(readFileSync('public/data/country/fishing-survey.json'));
const harbours = JSON.parse(readFileSync('public/data/country/harbours.json'));
const { x,z } = { x:0,z:400000 };
const player = { mode:'walk', metro:false, home:null, pos:{ x,y:2,z } };
const providers = [];
const game = { st:player, interact:{ register:provider => providers.push(provider) } };
globalThis.__game = game;
const create = county => createSpots(encodeSpots([{ x,z,yaw:0,flags:1,county }]));
const controller = new AbortController();
const env = {
  H:(_,v) => v < z+10 ? 2 : -1, cover:(_,v) => v < z+10 ? 1 : 3,
  free:() => true, road:() => false, day:165, hour:11, markers:new Map(),
  signal:controller.signal,
};
const build = (site,ground=env) => {
  const out = {
    far:sculpt(), near:sculpt(), coll:[],
    solid(x,z,r) { this.coll.push({ x0:x-r,x1:x+r,z0:z-r,z1:z+r }); },
    text() {},
  };
  for (const _ of coast.build(site,ground,out)) {}
  return out;
};
const scan = spots => coast.sites(spots,player.pos.x,player.pos.z,coast.R,env);
for (const area of harbours.counties) {
  const spots = create(area);
  const [site] = scan(spots);
  const out = build(site);
  assert.equal(!!out.marker,Object.hasOwn(survey.districts,districtOf(area)),area);
  coast.away(spots);
}
const spots = create('경남 통영시');
const [site] = scan(spots);
const key = 'harbour:'+site.k;
assert(!build(site,{ ...env, free:() => false }).marker);
assert(!build(site,{ ...env, cover:() => 1 }).marker);
const point = build(site).marker;
assert(point);
Object.assign(player.pos,point);
scan(spots);
assert.equal(providers.length,0);
const offers = () => {
  const list = [];
  providers[0].near(player.pos.x,player.pos.z,list);
  return list;
};
for (let i=0; i<64; i++) {
  env.markers.set(key,point);
  scan(spots);
  assert.equal(providers.length,1);
  const [candidate] = offers();
  assert.equal(candidate.kind,'visit');
  env.markers.delete(key);
  assert(!offers().length);
  await candidate.run();
  coast.away(spots);
  assert.equal(spots.retained(),0);
  assert.equal(providers[0].site,null);
}
env.markers.set(key,point);
scan(spots);
const [pending] = offers();
let closed = 0;
spots.reading.close = () => closed++;
env.markers.set(key,{ ...point });
scan(spots);
assert.equal(closed,1);
await pending.run();
for (const patch of [{ mode:'drive' },{ metro:true },{ home:{ active:true } },
  { pos:{ ...point, x:point.x+5.1 } },{ pos:{ ...point,y:point.y+4 } }]) {
  const saved = { ...player };
  Object.assign(player,patch);
  assert(!offers().length);
  Object.assign(player,saved);
}
const [former] = offers();
game.npc = { life:{ n:{ uuid:'second' } } };
await former.run();
assert(!offers().length);
scan(spots);
const [old] = offers();
interruptVisitors(player);
await old.run();
scan(spots);
assert.equal(offers().length,1);
controller.abort();
assert.equal(providers[0].site,null);
assert(!offers().length);
coast.away(spots);
delete globalThis.__game;
console.log('Fishing shore markers, visitor guards, cleanup and provider reuse passed');
