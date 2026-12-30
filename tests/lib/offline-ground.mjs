// Exercise the real regional overview, local cover tiles and landmark pads
// with no external DEM or vector service. Only the requested small window
// is retained, in the same decimetres as the ground probes.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import '../../scripts/lib/world-static.mjs';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { decodeTerrainTile } from '../../src/chunk-decode.js';

// A sequential multi-site audit can pass its own session to reuse the
// decoded overview. Independent checks still start with an isolated stream.
export async function offlineGround(x0,z0,nx,nz,session={}) {
  const previous=globalThis.fetch;
  globalThis.fetch=async url=>{
    const path=String(url).replace(/^\.?\//,'').split('?')[0];
    if(path.includes(':') || path.includes('..') || !existsSync('public/'+path))
      return new Response(null,{status:404});
    return new Response(readFileSync('public/'+path));
  };
  try {
    if (!session.stream) {
      const manifest=JSON.parse(readFileSync('public/chunks/manifest.json'));
      session.stream=createKoreaStreamer({scene:null,manifest,assetUrl:p=>p,seoulOv:null,seoulTilesByNum:new Map()});
    }
    const kr=session.stream;
    await kr.readyP;
    assert.ok(kr.kov && kr.atlas);
    const values=Array(nx*nz).fill(null);
    for(let a=Math.floor(x0/1000);a*1000<=x0+(nx-1)*10;a++)
      for(let b=Math.floor(z0/1000);b*1000<=z0+(nz-1)*10;b++) {
        const t=decodeTerrainTile(await kr.buildTerrain(a,b),1);
        for(let j=0;j<nz;j++)for(let i=0;i<nx;i++) {
          const x=(x0+10*i-t.x0)/10, z=(z0+10*j-t.z0)/10;
          if(x<0 || z<0 || x>=t.n || z>=t.n)continue;
          const v=Math.round(10*t.heights[z*t.n+x]), k=j*nx+i;
          if(values[k]!==null)assert.equal(v,values[k],'seam '+[a,b,x,z]);
          values[k]=v;
        }
      }
    assert.ok(values.every(Number.isInteger));
    return values;
  } finally {globalThis.fetch=previous;}
}
