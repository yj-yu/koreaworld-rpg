import { slab, ringArea, exportLeveled } from '../leveled-kit.mjs';
import { hull } from '../grounds/shapes.mjs';
import { registerTower } from '../songdo-office.mjs';
import { labels } from '../regional-highrises/build.mjs';
import { windows } from './windows.mjs';
import { clearance, outline, port, shift, cm } from './plans.mjs';
import { shaft } from './facades.mjs';
import { plinth, passage } from './plinth.mjs';
import { zenith, upper } from './zenith.mjs';

function silhouette(unit, x, dy, z, plan) {
  const { top, district, number, floors } = unit;
  const coast = district === 'sokcho', twin = district === 'ulsan';
  const tall = district === 'daejeon' && floors === 50;
  const disc = tall && number >= 105 && number <= 108;
  const angle = coast ? number === 101 ? .29 : -.71 : twin ? -.309 : disc ? .26 : -.68;
  const size = cm(Math.sqrt(ringArea(plan)/2.83));
  const a = coast ? 21 : twin ? 15 : size;
  const c = coast ? 11 : twin ? 17 : size;
  const hub = tall ? 4 : twin ? 9 : 6;
  const r = tall ? 8 : twin ? 9 : 5;
  const tower = cm(dy+top-10);
  return [
    ['f',x,-7,z,a,c,a,c,cm(tower+7),8,angle,twin ? 0xc1d6d3 : 0xe1e3e2],
    ['f',x,tower,z,hub,hub,hub,hub,8,6,angle,0x768e99],
    ['f',x,cm(tower+8),z,r,r,twin ? 3 : r,twin ? 3 : r,2,disc || twin ? 10 : 4,angle,0xd2dcdf],
  ];
}

function storey(L, unit, plan) {
  const { top,district,number } = unit;
  const twin = district === 'ulsan';
  const deck = twin ? 11.88 : 10.61;
  if (district === 'sokcho' && number === 103) {
    // Keep the lane and spur free under the upper apartments. Only
    // the sections outside their clearance envelopes reach the ground.
    plinth(L,unit,port[0],deck);
    plinth(L,unit,port[1],deck,false);
    slab(L.b,plan,deck,0xc6bfb0,{down:true});
    passage(L,deck);
    shaft(L,unit,plan,deck);
    return [{pts:port[0],h:deck},{pts:port[1],h:deck},{pts:plan,low:deck,h:top-10}];
  }
  plinth(L,unit,plan,deck);
  if (twin) {
    zenith(L,unit,deck);
    return [{pts:plan,h:deck},{pts:upper,low:deck,h:top-10}];
  }
  shaft(L,unit,plan,deck);
  return [{pts:plan,h:top-10}];
}

export async function buildApartments(site, footprint) {
  const { id,x,z,units,entry } = site;
  const L = windows(site), plans = [], coll = [], far = [];
  for (const unit of units) {
    // The two levels share the local origin, but the doors of a
    // neighbouring tower may be several metres below the main one.
    const dx = unit.x-x, dz = unit.z-z;
    const dy = cm(unit.dem-site.dem);
    const ring = outline(unit,footprint);
    const streams = [L.b,L.d].flatMap(k=>k.buckets.map(({pos})=>[pos,pos.length]));
    const pieces = storey(L,unit,ring);
    for (const [positions,first] of streams) {
      for (let i=first; i<positions.length; i+=3) {
        positions[i]+=dx;
        positions[i+1]+=dy;
        positions[i+2]+=dz;
      }
    }
    plans.push(shift(ring,dx,dz));
    far.push(...silhouette(unit,dx,dy,dz,ring));
    for (const { pts,h,low } of pieces) {
      coll.push({ pts:shift(pts,dx,dz), h:cm(h+dy), ...(low ? {low:cm(low+dy)}:{}) });
    }
  }
  const plan = clearance(site,plans,hull);
  const reach = p => Math.ceil(Math.max(...p.map(([a,b])=>Math.hypot(a,b))))+5;
  const radius = site.radius ?? reach(plan);
  const meshRadius = Math.max(radius,reach(coll.flatMap(c=>c.pts)));
  const fineMargin = Math.min(82,150-meshRadius);
  const stats = await exportLeveled({...L,everyDevice:true,fineMargin},id,{finish:L.finish});
  console.log(id,stats.full,stats.standard,stats.drawCalls,stats.bytes);
  const {pts} = coll[0];
  const midpoint = (a,b)=>a.map((n,i)=>cm((n+b[i])/2));
  const groundOffset = midpoint(pts[entry],pts[(entry+1)%pts.length]);
  labels(site);
  registerTower({
    ...site,groundOffset,plan,coll,far,radius,meshRadius,walls:units.flatMap(()=>[2,10,0]),
    groundsByOutline:true,preserveRelief:!site.oldName,treeRadius:12,
    notes:'Original meshes and lighting from scripts/gen-regional-highrises.mjs. '+
      'Plans from KR tiles and OpenStreetMap contributors (ODbL). '+
      'Doors, facade details, roof fittings and lighting estimated. '+
      'See audit/regional-landmarks/regional-apartments.md for height records and estimates.',
  });
  return 'public/models/heroes/'+id+'.glb';
}
