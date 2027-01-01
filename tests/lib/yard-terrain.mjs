// Opt-in offline replay of the local placements. This renders no scene and
// does not certify a route to the yard or simulate other players.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { offlineGround } from './offline-ground.mjs';
import { isFree } from '../../scripts/lib/country/town-ground.mjs';
import { sculpt } from '../../public/nature/kit.js';
import * as town from '../../public/countryside/town/index.js';

const json = key => JSON.parse(readFileSync('public/data/' + key));
const env = { day:32, hour:12, weekday:3, json, free:isFree };
const session = {};
const places = await town.load(env);

async function check(x, z) {
  const x0 = Math.floor(x/10)*10-40, z0 = Math.floor(z/10)*10-40;
  const height = await offlineGround(x0, z0, 10, 10, session);
  env.H = (x,z) => {
    const i = (x-x0)/10, j = (z-z0)/10, a = Math.floor(i), b = Math.floor(j);
    const u = i-a, v = j-b, k = b*10+a;
    return ((1-v)*((1-u)*height[k]+u*height[k+1])+v*((1-u)*height[k+10]+u*height[k+11]))/10;
  };
  const sites = town.sites(places,x,z,210,env).filter(s => s.x === x && s.z === z && s.place.role === 'rental');
  assert(sites.length);
  const solids = [];
  let marker;
  for (const site of sites) {
    const out = { far:sculpt(), near:sculpt(), solid:(...args) => solids.push(args), text() {} };
    for (const _ of town.build(site, env, out)) { /* finish all yard pieces */ }
    if (out.marker) marker = out.marker;
  }
  town.away(places);
  assert.equal(places.retained(), 0);
  if (!marker) return false;
  assert.equal(marker.kind, 'yard');
  const angle = sites[0].place.yaw;
  const u = marker.x+2*Math.sin(angle), v = marker.z+2*Math.cos(angle);
  return Math.abs(env.H(u,v)-marker.y)<4 && isFree(u,v,.42) &&
    solids.every(([px,pz,r]) => Math.hypot(px-u,pz-v) > r+.42);
}

const { rows } = json('country/yard-records.json');
assert.equal(await check(-30606,328082), false, 'Revisit Okcheon exclusion if ground changes');
const sample = process.argv.includes('--all') ? rows : rows.slice(0,2);
for (const [x,z,area] of sample) assert(await check(x,z), area);
console.log(sample.length, 'placed signs with a clear sample two metres in front');
