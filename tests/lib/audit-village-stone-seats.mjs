// node tests/lib/audit-village-stone-seats.mjs
// Add --boards for village notice boards on the same terrain survey.
// Offline sample, not an assertion that all planned villages render. Use
// actual height/cover/road/building tiles. Other streamed props can further
// restrict a site when playing, so activation also checks the live collider.
import assert from 'node:assert/strict';
import { ChunkCollider } from '../../src/streamer.js';
import { customsOf } from '../../public/countryside/village/customs.js';
import { guess } from '../../public/countryside/village/plan.js';
import { villages } from '../../scripts/regional-services/hamlets.mjs';
import { clear, roadsRound } from '../../scripts/lib/country/ground.mjs';
import { groundAt } from '../../scripts/lib/korea-landcover.mjs';
import { offlineGround } from './offline-ground.mjs';
import { buildCommon } from './village-stone-fixture.mjs';

const boards = process.argv.includes('--boards');
const pos = {}, built = new Map(), handlers = new Set(), session = {};
const game = globalThis.__game = { st:{ pos,mode:'walk' }, scene:{userData:{nature:{built}}},
  interact:{ register:p => handlers.add(p) } };
const districts = new Set(), provinces = new Set();
let planned = 0, sampled = 0, drawn = 0, accessible = 0, sides = 0;
for (const v of villages()) {
  const [sido,county,town] = v.area.split('|');
  const c = customsOf(v,{sido,county,town});
  if (boards ? !c.hall.includes('board') : c.tree?.seat !== 'ring') continue;
  provinces.add(sido);
  districts.add(sido+' '+county);
  if (planned++ % (boards ? 299 : 157)) continue;
  sampled++;
  const q = guess(v,c), collider = new ChunkCollider();
  const x0 = Math.floor(q.x/10)*10-60, z0 = Math.floor(q.z/10)*10-60;
  const h = await offlineGround(x0,z0,14,14,session);
  const env = {
    day:180, year:2026, hour:14, xz:(lat,lon)=>[(lon-126.978)*88237.38064104556,(37.5665-lat)*110950],
    H(x,z) {
      const i=(x-x0)/10,j=(z-z0)/10,a=Math.floor(i),b=Math.floor(j),u=i-a,t=j-b,k=b*14+a;
      return ((1-t)*((1-u)*h[k]+u*h[k+1])+t*((1-u)*h[k+14]+u*h[k+15]))/10;
    },
    cover:(x,z)=>groundAt(x,z)[0],
    free:(x,z,r)=>clear(x,z,r) && !collider.hits({x,z},r+.1) &&
      groundAt(x,z).every(n => n !== 13 && n !== 255),
    road(x,z,r) {
      let best;
      for (const road of roadsRound(x,z,r)) if (!best || road.d < best.d) best = road;
      return best && {way:{pts:[[best.ax,best.az],[best.bx,best.bz]]}};
    },
  };
  const visit = await buildCommon(v,env,game,collider,boards ? 'board' : 'ring');
  if (!visit) continue;
  drawn++;
  let open = false;
  for (const side of boards ? [1.4,2.1,.9] : [1,-1]) {
    if (boards) {
      pos.x = visit.board.x + Math.sin(visit.board.yaw) * side;
      pos.z = visit.board.z + Math.cos(visit.board.yaw) * side;
    } else {
      pos.x = visit.ring.x;
      pos.z = visit.ring.z + side * 2.35;
    }
    pos.y = env.H(pos.x,pos.z);
    if (!env.free(pos.x,pos.z,.32)) continue;
    const prompts = [];
    for (const provider of handlers) provider.near(pos.x,pos.z,prompts);
    if (!prompts.length) continue;
    assert.equal(prompts.length,1);
    if (boards) {
      if (prompts[0].kind === 'visit') { open = true; sides++; }
      continue;
    }
    const seat = prompts[0];
    assert.equal(seat.seatHeight,.46);
    assert(seat.seatReady(false));
    assert(!collider.hits({x:seat.x,z:seat.z + side*.34},.42));
    open = true;
    sides++;
  }
  if (open) accessible++;
  visit.away();
  built.clear();
}
assert(accessible > 0 && handlers.size === 1);
console.log({ planned, provinces:provinces.size, districts:districts.size, sampled, drawn, accessible, sides });
