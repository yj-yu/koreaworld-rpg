// NGII HD Map A2 lanes, via VWorld WFS (KOGL Type 1). Heights in the old
// terrain have a spatially varying bias. Match neighbouring lane samples
// and fit their differences, never transplant an absolute Z onto a road.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { decodeTerrainOverview } from '../../src/chunk-format.js';
import { propTerrainVertices } from './prop-terrain-protect.mjs';

export function gradeHd({ dir, root, overview, area, O, H, H0, C, V, nx, gx0, gz0, gIdx, work, samples, keep, bld, blocked, floor, changedAll }) {
  const posX = g => gx0 + (g%nx)*10, posZ = g => gz0 + Math.floor(g/nx)*10;
  const protect = propTerrainVertices(root);
  for (let i=0; i<protect.length; i+=2) keep[gIdx(protect[i],protect[i+1])] = 1;
  // Keep overview vertices (viaduct datum) and every vertex contributing
  // to a baked prop's height. The bake and the worker sample triangles,
  // so the opposite corner of the 10 m cell does not affect the prop.
  const ov = decodeTerrainOverview(fs.readFileSync(path.join(root, 'public', overview)));
  for (let j=0; j<ov.nz; j++) for (let i=0; i<ov.nx; i++) {
    const x=ov.x0+i*ov.cell, z=ov.z0+j*ov.cell;
    if (x%10===0 && z%10===0) keep[gIdx(x,z)]=1;
  }
  for (const [,x,,z] of JSON.parse(fs.readFileSync(path.join(root,'public/chunks/bake.json')))) {
    const g = gIdx(Math.floor(x/10)*10,Math.floor(z/10)*10);
    if (g<0) continue;
    const u=x-posX(g), v=z-posZ(g);
    if (u+v<10) keep[g]=1;
    if (u>0) keep[g+1]=1;
    if (v>0) keep[g+nx]=1;
    if (u+v>10) keep[g+nx+1]=1;
  }

  // Closest draped carriageway and its local bearing at each road vertex.
  const grid = new Map();
  for (const r of work) {
    if (r.c>3 || r.w<5) continue;
    const reach = r.w/2 + 3, n = Math.ceil(reach/10);
    for (const [x,z,,ux,uz] of samples(r,4)) {
      const o = gIdx(x,z);
      if (o<0) continue;
      for (let j=-n; j<=n; j++) for (let i=-n; i<=n; i++) {
        const g = o+j*nx+i;
        if (!V[g]) continue;
        const d = Math.hypot(x-posX(g),z-posZ(g));
        if (d>reach || d >= (grid.get(g)?.d ?? Infinity)) continue;
        grid.set(g,{d,ux,uz,best:Infinity,lo:Infinity,hi:-Infinity});
      }
    }
  }
  const dirs = [-nx-1,-nx,-nx+1,-1,1,nx-1,nx,nx+1];
  for (const [g] of grid) {
    if (area && Math.hypot(posX(g)-area[0],posZ(g)-area[1])>area[2]) keep[g]=1;
    if (C[g]===3 || dirs.some(k=>!V[g+k] || C[g+k]===3) || blocked(g)) grid.delete(g);
  }
  console.log('[HD] road vertices', grid.size);
  // Only use a close, parallel through lane. Reject multiple levels even
  // when the second carriageway is perpendicular or tagged as a structure.
  for (let file=1; file<=4; file++) {
    const data = JSON.parse(gunzipSync(fs.readFileSync(path.join(dir,'seoul-links-0'+file+'.geojson.gz'))));
    if (data.typename!=='lt_l_a2link' || !data.features.length) throw new Error('Expected Seoul A2 lanes');
    for (const {properties:p,geometry} of data.features) {
      const surface = +p.roadtype===1 && [1,6].includes(+p.linktype);
      for (const line of geometry.coordinates) for (let i=0; i<line.length; i++) {
        const [lon,lat,y] = line[i];
        if (!Number.isFinite(y)) continue;
        const x = (lon-O.lon)*O.kx, z = (O.lat-lat)*O.kz, g = gIdx(x,z), a = grid.get(g);
        if (!a) continue;
        const d = Math.hypot(x-posX(g),z-posZ(g));
        if (d>5) continue;
        a.lo = Math.min(a.lo,y);
        a.hi = Math.max(a.hi,y);
        if (!surface || !p.id || d>=a.best) continue;
        const l = line[Math.max(0,i-1)], r = line[Math.min(line.length-1,i+1)];
        const dx = (r[0]-l[0])*O.kx, dz = (l[1]-r[1])*O.kz, len = Math.hypot(dx,dz);
        if (len<.1 || Math.abs(dx*a.ux+dz*a.uz)<.94*len) continue;
        a.y = 10*y; // decimetres, like H
        a.best = d;
        a.tx=dx/len; a.tz=dz/len;
        a.link=p.id; a.left=p.l_linkid; a.right=p.r_linkid;
        a.from=p.fromnodeid; a.to=p.tonodeid;
      }
    }
  }
  for (const [g,a] of grid) if (a.best>4.5 || a.hi-a.lo>.9) grid.delete(g);
  const stats = fitHdGrades({ grid, H, H0, V, keep, bld, floor, dirs, nx, changedAll });
  console.log('[HD] measured relative grade fit', stats);
}

// Heights and residuals in this solver use decimetres. Even a good match
// is a model estimate once transferred to the terrain grid.
export function fitHdGrades({ grid, H, H0, V, keep, bld, floor, dirs, nx, changedAll }) {
  // Fixed road vertices still anchor their neighbours, particularly
  // next to closely spaced street furniture and along the edge of a road.
  const fit = new Map();
  for (const [g,a] of grid) {
    if (keep[g] || floor.has(g) || bld[g]) continue;
    const neighbours = [];
    for (const k of dirs) {
      const b = grid.get(g+k);
      if (!b || Math.abs(b.y-a.y)>12 || a.tx*b.tx+a.tz*b.tz<.94) continue;
      // Follow the same directed A2 link or its continuation. A distinct
      // lane needs an explicit adjacency relation in the source.
      if (a.link!==b.link && !(a.to && a.to===b.from) && !(b.to && b.to===a.from) &&
          a.left!==b.link && a.right!==b.link && b.left!==a.link && b.right!==a.link) continue;
      neighbours.push([g+k,a.y-b.y,k===1||k===-1||Math.abs(k)===nx ? 1 : .5]);
    }
    if (neighbours.length>=2 && neighbours.some(([h,dy]) => Math.abs(H0[g]-H0[h]-dy)>4)) fit.set(g,neighbours);
  }
  const residual = A => {
    let errors=0, squared=0, pairs=0;
    for (const [g,ns] of fit) for (const [h,dy] of ns) {
      const e=A[g]-A[h]-dy;
      squared += e*e; pairs++;
      if (Math.abs(e)>8) errors++;
    }
    return {pairs, errors, rmsM: Math.round(10*Math.sqrt(squared/Math.max(1,pairs)))/100};
  };
  // Coordinate descent. Keep a weak anchor to the original
  // elevation. No edge steeper than 6% may become steeper, including at a
  // fixed boundary. Limit new slope changes on either side of a vertex.
  for (let pass=0; pass<8; pass++) {
    for (const [g,neighbours] of fit) {
      let w=.25, sum=.25*H0[g], lo=H0[g]-15, hi=H0[g]+15;
      for (const [h,dy,k] of neighbours) { sum+=k*(H[h]+dy); w+=k; }
      for (const k of dirs) {
        const h=g+k, lim = Math.max(6,Math.abs(H0[h]-H0[g]));
        lo=Math.max(lo,H[h]-lim);
        hi=Math.min(hi,H[h]+lim);
        if (k>0) {
          const bend=Math.max(5,Math.abs(H0[g-k]+H0[h]-2*H0[g])), ends=H[g-k]+H[h];
          lo=Math.max(lo,Math.ceil((ends-bend)/2));
          hi=Math.min(hi,Math.floor((ends+bend)/2));
        }
        const q=h+k;
        if (!V[q]) continue;
        const bend=Math.max(5,Math.abs(H0[g]+H0[q]-2*H0[h]));
        lo=Math.max(lo,2*H[h]-H[q]-bend);
        hi=Math.min(hi,2*H[h]-H[q]+bend);
      }
      if (lo>hi) throw new Error('Inconsistent road constraints at '+g);
      // Avoid changing a tile for a single step of quantisation noise.
      const next=Math.max(lo,Math.min(hi,Math.round(sum/w)));
      if (Math.abs(next-H0[g])!==1) H[g]=next;
    }
  }
  let drift=0;
  for (const [g] of fit) if (H[g]!==H0[g]) {
    if (Math.abs(H[g]-H0[g])>15) throw new Error('HD terrain correction out of bounds');
    changedAll.add(g);
    drift+=H[g]-H0[g];
  }
  const before=residual(H0), after=residual(H);
  if (after.rmsM>before.rmsM) throw new Error('Relative grade error increased');
  return { matches:grid.size, supported:fit.size, changed:changedAll.size,
    meanShiftMm:Math.round(100*drift/Math.max(1,changedAll.size)), before, after };
}
