// The survey is applied after the 10 m DEM. Fit the same terrace in the
// walking surface and in the triangles, keeping both survey sections intact.
// Elevation is estimated from the median under a basin. Adjacent pools
// using the same strip of deck or coarse triangle share one estimate.
import assert from 'node:assert/strict';
import { encodeTerrainTile } from '../../src/chunk-format.js';
import { decodeSurfaceTile, sampleTerrainTile } from '../../src/streamer.js';
import { fineHeight } from '../../src/chunk-decode.js';
import { setHanRiverData } from '../../src/hanriver.js';
import { HAN_RIVER } from './han-river.mjs';
import { coarse, editBank } from './han-meter.mjs';

export function fitPoolDecks(tiles, pools, dist, read) {
  setHanRiverData(HAN_RIVER);
  const { floor, round, min, max, abs } = Math;
  const banks = new Map(), supports = new Map(), slabs = [];
  const patches = new Set(tiles.flatMap(t => t.d.fine ? Array.from(t.d.fine.keys()) : []));
  const key = (x,z) => x + ',' + z;
  function bank(x,z) {
    const tx = floor(x/1000), tz = floor(z/1000), k = key(tx,tz);
    if (!banks.has(k)) {
      const row = tiles.find(t => t.d.tx === tx && t.d.tz === tz);
      const source = read(row.f);
      const work = row.d.detailBytes ? editBank(source) : { tile: decodeSurfaceTile(source) };
      banks.set(k, { row, source, ...work });
    }
    return banks.get(k).tile;
  }
  const limits = (p,i) => [floor(min(...p.map(q => q[i]))), Math.ceil(max(...p.map(q => q[i])))];
  const decks = pools.map(pool => {
    const { p } = pool, [l,r] = limits(p,0), [b,t] = limits(p,1);
    const samples = [];
    let rough = false;
    for (let z=b-2; z<=t+2; z++) for (let x=l-2; x<=r+2; x++) {
      const d = dist(x,z,p);
      if (d > 2) continue;
      const tile = bank(x,z);
      if (!d) samples.push(sampleTerrainTile(tile,x,z));
      if (fineHeight(tile,x,z) === undefined) rough = true;
    }
    assert(samples.length && samples.every(Number.isFinite));
    return { pool, l,r,b,t, samples, rough };
  });
  // Join only neighbours sharing a border apron, not a whole park.
  const sets = decks.map((_,i) => i);
  const root = i => sets[i] === i ? i : root(sets[i]);
  for (const [i,a] of decks.entries()) for (let j=0; j<i; j++) {
    const b = decks[j], gap = a.rough && b.rough ? 24 : 12;
    if (a.pool.p.some(([x,z]) => dist(x,z,b.pool.p) < gap) ||
        b.pool.p.some(([x,z]) => dist(x,z,a.pool.p) < gap)) sets[root(i)] = root(j);
  }
  for (const [i,a] of decks.entries()) {
    const samples = decks.flatMap((d,j) => root(j) === root(i) ? d.samples : []).sort((x,y) => x-y);
    const y = a.pool.y = round(samples[samples.length >> 1]*10)/10;
    assert(y > 3.55 && y <= 20);
    // Include the corners supporting each exposed 10 m triangle. Do
    // not move the buried DEM under a complete 1 m patch.
    for (let x=floor((a.l-2)/10)*10; x<=a.r+2; x+=10)
      for (let z=floor((a.b-2)/10)*10; z<=a.t+2; z+=10) {
        if (dist(x+5,z+5,a.pool.p) > 8) continue;
        const tile = bank(x+5,z+5);
        if (fineHeight(tile,x+5,z+5) !== undefined) continue;
        slabs.push([x+5,z+5,y]);
        for (const u of [x,x+10]) for (const v of [z,z+10]) {
          const k = key(u,v);
          assert(!supports.has(k) || supports.get(k) === y);
          supports.set(k,y);
        }
      }
  }

  // The adjoining regular cells share two rows of halo. Visit every
  // copy before binding a fine edge to its actual coarse neighbours.
  function limit(x,z,h) {
    for (const [u,v,y] of slabs) {
      const dx=max(0,abs(x-u)-5), dz=max(0,abs(z-v)-5);
      if (dx>24 || dz>24) continue;
      const rise = Math.hypot(dx,dz)*.4;
      h = max(y-rise,min(y+rise,h));
    }
    return h;
  }
  for (const { tile, row } of banks.values()) {
    const { x0,z0,n,heights,cover } = tile;
    for (let q=0; q<heights.length; q++) {
      const x = x0+q%n*10, z = z0+floor(q/n)*10;
      const y = tile.fine ? round(limit(x,z,heights[q])*100)/100 : supports.get(key(x,z));
      if (y === undefined || abs(heights[q]-y) < .005) continue;
      assert(cover[q] !== 3 && heights[q] > 3.55);
      heights[q] = y;
      if (!tile.fine) row.d.heights[q] = y;
    }
  }
  for (const { tile, row, source, encode } of banks.values()) {
    for (const [k,h] of tile.fine ?? []) {
      const a = round(k/2048), b = k-2048*a, x0 = a*50, z0 = b*50;
      const near = decks.filter(d => x0+50 >= d.l-35 && x0 <= d.r+35 && z0+50 >= d.b-35 && z0 <= d.t+35);
      if (!near.length) continue;
      for (let q=0; q<2601; q++) {
        const i=q%51, j=floor(q/51), x=x0+i, z=z0+j;
        let low=-Infinity, high=Infinity;
        for (const { pool } of near) {
          const d=dist(x,z,pool.p);
          if (d>19) continue;
          const rise=max(0,d-3)*.55;
          low=max(low,pool.y-rise);
          high=min(high,pool.y+rise);
        }
        const border=(!i && !patches.has(k-2048)) || (i===50 && !patches.has(k+2048)) ||
          (!j && !patches.has(k-1)) || (j===50 && !patches.has(k+1));
        if (h[q]<=355) continue;
        const seam = min(i,50-i,j,50-j);
        let next=limit(x,z,max(low,min(h[q]/100,high)));
        if (seam<=4 && slabs.some(([u,v]) => abs(x-u)<=40 && abs(z-v)<=40)) {
          // A coarse edge runs continuously between its two corner
          // posts. Keep the first few interior rows within an apron of it.
          if (border) next=coarse(tile,x,z);
          else if (seam) {
            for (const [offset,dx,dz] of [[-2048,-i,0],[2048,50-i,0],[-1,0,-j],[1,0,50-j]]) {
              const width=abs(dx+dz);
              if (width>4 || patches.has(k+offset)) continue;
              const y=coarse(tile,x+dx,z+dz), slope=.6*width;
              next=max(y-slope,min(y+slope,next));
            }
          }
        } else if (border) continue;
        h[q]=round(100*next);
      }
    }
    const out = Buffer.from(encode ? encode() : encodeTerrainTile(row.d));
    if (!source.equals(out)) { row.fitted=out; row.ch++; }
  }
}
