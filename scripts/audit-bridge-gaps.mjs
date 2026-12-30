// Find possible missing *road lines*, not proposed geometry. SKRR is based on
// address lines. A separate bridge outline alone does not supply a carriageway.
// node scripts/audit-bridge-gaps.mjs -4 20  (one 16 km tile, including Jindo)
// node scripts/audit-bridge-gaps.mjs -6 17 1 24  (inclusive tile rectangle)
// Read-only. Verify candidates against source data before changing any map.
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readPacks } from './lib/regional-packs.mjs';
import { lcAt } from './lib/korea-landcover.mjs';
import { RFLAG_BRIDGE, REGIONAL_UNDERPASS } from '../src/chunk-decode.js';

const dir = fileURLToPath(new URL('../public/korea/', import.meta.url));
const key = (x,z) => Math.round(10*x) * 16777216 + Math.round(10*z);
const place = (x,z) => Math.floor(x/1600) + ',' + Math.floor(z/1600);

// Count vertices before selecting the unjoined endpoints. Keep the tangent
// of the last few metres, so a tiny last bend does not set the bearing.
function tip(road, start, step) {
  const p = road.pts, x = p[start], z = p[start+1];
  for (let i=start+step; i>=0 && i<p.length; i+=step) {
    const dx = x-p[i], dz = z-p[i+1], length = Math.hypot(dx,dz);
    if (length >= 8) return {x,z,ux:dx/length,uz:dz/length,bridge:!!(road.fl & RFLAG_BRIDGE)};
  }
}

export function openEnds(pack) {
  const vertices = new Map(), ends = [];
  for (const {roads} of pack.values()) for (const {pts:p} of roads) {
    for (let i=0;i<p.length;i+=2) {
      const k = key(p[i],p[i+1]);
      vertices.set(k, vertices.has(k));
    }
  }
  for (const {roads} of pack.values()) for (const road of roads) {
    if (road.c > 3 || road.w10 < 55 || road.fl & REGIONAL_UNDERPASS) continue;
    const p = road.pts;
    for (const i of [0,p.length-2]) {
      if (vertices.get(key(p[i],p[i+1]))) continue;
      const end = tip(road, i, i ? -2 : 2);
      if (end) ends.push(end);
    }
  }
  return ends;
}

// The two sides may be stored in different chunks or different macro tiles.
// Require a bridge flag, two approaches pointing into the gap (within 15°),
// and water along the interior. Missing land cover is not water.
export function facing(ends, cover = lcAt) {
  const grid = new Map(), gaps = [];
  for (const t of ends) {
    const k = place(t.x,t.z);
    if (!grid.has(k)) grid.set(k,[]);
    grid.get(k).push(t);
  }
  for (const a of ends) if (a.bridge) {
    for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) {
      for (const b of grid.get(place(a.x+1600*i,a.z+1600*j)) || []) {
        if (b.bridge && key(a.x,a.z) >= key(b.x,b.z)) continue;
        const dx = b.x-a.x, dz = b.z-a.z, length = Math.hypot(dx,dz);
        if (length < 100 || length > 1600) continue;
        if (a.ux*dx+a.uz*dz < .966*length || b.ux*dx+b.uz*dz > -.966*length) continue;
        const probes = [1,2,3,4,5].map(n => [a.x+dx*n/6,a.z+dz*n/6]);
        // A deck may be mapped as built ground. In that case require water
        // one land-cover cell to either side. Reject unknown cells.
        const nx = -40*dz/length, nz = 40*dx/length;
        if (probes.every(([x,z]) => {
          const c = cover(x,z);
          return c === 13 || (c === 0 && cover(x+nx,z+nz) === 13 && cover(x-nx,z-nz) === 13);
        })) gaps.push({a,b,length,probes});
      }
    }
  }
  return gaps;
}

// Reject a connection present as a single long segment with no inner
// vertices, including one filed under a neighbouring macro tile.
export function obstructed({probes}, pack) {
  for (const {roads} of pack.values()) for (const {pts:p} of roads) {
    for (let i=2;i<p.length;i+=2) {
      const ax=p[i-2], az=p[i-1], dx=p[i]-ax, dz=p[i+1]-az;
      for (const [x,z] of probes) {
        const t = Math.max(0,Math.min(1, ((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
        if ((x-ax-t*dx)**2 + (z-az-t*dz)**2 < 18**2) return true;
      }
    }
  }
  return false;
}

export function audit(x0,z0,x1=x0,z1=z0) {
  if (x0 < -14 || x1 > 27 || z0 < -8 || z1 > 31 || x0 > x1 || z0 > z1) throw Error('Outside the Korean road grid');
  const ends = [];
  let tiles = 0;
  for (let gx=x0;gx<=x1;gx++) for (let gz=z0;gz<=z1;gz++) {
    if (!existsSync(dir+'r_'+gx+'_'+gz+'.bin')) continue;
    ends.push(...openEnds(readPacks(dir,[gx,gz])));
    tiles++;
  }
  if (!tiles) throw Error('No road tiles in the requested area');
  const gaps = facing(ends).filter(gap => {
    const [x,z] = gap.probes[2], gx = Math.floor(x/16000), gz = Math.floor(z/16000);
    for (let i=gx-1;i<=gx+1;i++) for (let j=gz-1;j<=gz+1;j++) {
      if (Math.abs(x-i*16000-8000) > 9400 || Math.abs(z-j*16000-8000) > 9400) continue;
      if (existsSync(dir+'r_'+i+'_'+j+'.bin') && obstructed(gap,readPacks(dir,[i,j]))) return false;
    }
    return true;
  });
  return { tiles, candidates:gaps.map(({a,b,length}) => ({
    from:[a.x,a.z], to:[b.x,b.z], metres:Math.round(length*10)/10,
  })) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2).map(Number);
  if (![2,4].includes(args.length) || !args.every(Number.isSafeInteger)) throw Error('Expected gx gz [maxGx maxGz]');
  console.log(JSON.stringify(audit(...args)));
}
