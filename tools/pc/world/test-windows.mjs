// Compare the live KWR1 vertex stream with a second run of the original
// web chunk worker. Run manually on the actual source data, never at boot.
import assert from 'node:assert/strict';
import { mkdirSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openMap,locate,manifest } from './terrain.mjs';
import { localWorker } from './local-worker.mjs';
import { buildRegion,surfaces } from './region.mjs';
import { shopRooms } from './shop-rooms.mjs';
import { checkShopRooms } from './check-shop-rooms.mjs';

const out=fileURLToPath(new URL('../../../out/pc-window-check/',import.meta.url));
mkdirSync(out,{recursive:true});
const places=[['Seoul',37.5663,126.9779],['Busan',35.1578,129.0598],['Jeju',33.5134,126.5214]];
const map=await openMap();
const send=await localWorker(manifest);
const counts=[0,0,0];
try {
  for(const [city,lat,lon] of places) {
    const [tx,tz]=locate(lat,lon).tile;
    await buildRegion(tx,tz,out);
    const bytes=readFileSync(join(out,tx+'_'+tz+'.kwr'));
    let cursor=16;
    const meshes=[];
    for(let k=0;k<bytes.readUInt32LE(12);k++) {
      const kind=surfaces[bytes.readUInt32LE(cursor)],length=bytes.readUInt32LE(cursor+4);
      const start=cursor+8;
      cursor=start+length;
      if (['wall','glass','shop'].includes(kind)) meshes.push([kind,bytes.subarray(start,cursor)]);
    }
    assert.equal(cursor,bytes.length);
    let lit=0,untagged=0,highest=0,matched=0;
    for(const x of [2*tx,2*tx+1]) for(const z of [2*tz,2*tz+1]) {
      const fronts={},job=await map.cell(x,z,'near',fronts);
      const chunk=await send({id:1,...job},'built');
      const rooms=shopRooms(chunk,job,manifest,send,fronts.rows);
      for(const kind of ['wall','glass','shop']) {
        const p=chunk[kind];
        if (!p?.idx?.length) continue;
        const [what,mesh]=meshes.shift();
        assert.equal(what,kind);
        assert.equal(mesh.toString('ascii',0,4),'KWM1');
        const vertices=mesh.readUInt32LE(4),stride=mesh.readUInt32LE(12)*Float32Array.BYTES_PER_ELEMENT;
        assert.equal(stride,56);
        if (kind==='shop' && rooms) {
          matched+=checkShopRooms(mesh,p,rooms,tx,tz);
          lit+=vertices;
          counts[2]+=vertices;
          continue;
        }
        assert.equal(vertices*2,p.uv.length);
        assert.equal(mesh.readUInt32LE(8),p.idx.length);
        for(let i=0;i<vertices;i++) {
          const at=16+i*stride+24;
          const u=mesh.readFloatLE(at),v=mesh.readFloatLE(at+4);
          const block=mesh.readFloatLE(at+8),style=mesh.readFloatLE(at+12);
          const expected=Math.floor(p.uv[2*i+1]/512);
          if (expected<1 || expected>64) {
            assert.equal(style,-1);untagged++;continue;
          }
          assert.equal(style,kind==='shop'?2:1);
          assert.equal(expected,block);
          assert.equal(u,p.uv[2*i]);
          assert.equal(v+block*512+16,p.uv[2*i+1]);
          highest=Math.max(highest,v);
          lit++;
          counts[style===2?2:(block-1)&1]++;
        }
      }
    }
    assert.equal(meshes.length,0);
    assert.ok(lit>0 && highest>1);
    console.log('[PASS]',city,[tx,tz],lit,'tagged vertices,',untagged,'untagged vertices, highest floor',highest,matched,'matched shop bays');
  }
  assert.ok(counts.every(n=>n>0));
  console.log('[PASS] Original bay and floor, by residential, office and retail',counts);
} finally {map.restore();}
