import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeTerrainTile, encodeTerrainTile} from '../src/chunk-format.js';
import {sampleTri} from '../src/streamer.js';
import {gradeSurface} from '../scripts/lib/grade-surface.mjs';

function fixture(buf) {
  const t=decodeTerrainTile(buf);
  const H=Int16Array.from(t.heights,y=>Math.round(y*10));
  const V=new Uint8Array(H.length).fill(1);
  const grid=gradeSurface(H,t.cover,V,t.n,t.n,t.x0,t.z0,t.cell);
  grid.refresh(buf);
  return {...grid,H,V,t};
}

// The road worker sees a narrow channel here. Comparing against the
// stored elevation instead reported ground above a clear path.
const input=readFileSync(new URL('../public/chunks/height_-8_0.bin',import.meta.url));
const game=decodeTerrainTile(input,true), {terrainTri}=fixture(input);
const x=-7580.727734375,z=306.44065551757814;
const at=(u,v)=>sampleTri(game.heights,game.n,game.n,game.x0,game.z0,game.cell,u,v,game.cover);
const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b);
close(terrainTri(x,z)[0],at(x,z));
assert.equal(terrainTri(x,z,11.73367,.015),null);
assert.ok(terrainTri(x,z,at(x,z)-.1,.015));

// Force a half-decimetre correction, then change a bank between passes.
// Check both diagonals, dry ground and a wide low water surface as well.
const n=9, q=n*4+4, cover=new Uint8Array(n*n), heights=new Float32Array(n*n).fill(12);
cover[q]=3;
heights[q]=22;
heights[q+1]=12.1;
const pack=()=>encodeTerrainTile({tx:0,tz:0,n,halo:2,cover,heights});
const s=fixture(pack()), center=s.t.x0+40;
close(s.terrainTri(center,center)[0],11.35);
assert.equal(s.H[q],220);
function compare() {
  const a=decodeTerrainTile(pack(),true);
  for(let i=0;i<=16;i++)for(let j=0;j<=16;j++) {
    const u=center-10+i*1.25,v=center-10+j*1.25;
    const y=sampleTri(a.heights,n,n,a.x0,a.z0,a.cell,u,v,a.cover);
    const [ground,weights]=s.terrainTri(u,v);
    close(ground,y);
    close(weights.reduce((sum,[,w])=>sum+w,0),1);
    close(weights.reduce((sum,[idx,w])=>sum+w*a.heights[idx],0),ground);
    assert.equal(s.terrainTri(u,v,y-.01,.015),null);
    assert.ok(s.terrainTri(u,v,y-.02,.015));
  }
}
compare();
heights[q+1]=11.5;
s.H[q+1]=115;
s.refresh(pack());
close(s.terrainTri(center,center)[0],11.05);
compare();
heights[q]=11;
s.H[q]=110;
s.refresh(pack());
close(s.terrainTri(center,center)[0],11);
s.V[q]=0;
assert.equal(s.terrainTri(center,center),null);
assert.equal(s.terrainTri(-21,0),null);
heights.fill(4.2); cover.fill(3);
close(fixture(pack()).terrainTri(0,0)[0],3.2);

// Either tile can supply a shared sample. An uncorrected copy at the
// outermost halo must not overwrite a neighbour with both banks present.
const nx=205,nz=105,size=nx*nz;
const H=new Int16Array(size).fill(120),C=new Uint8Array(size);
for(const x of [1000,1020]) {
  const i=(x+20)/10;
  for(let j=1;j<nz-1;j++) {
    C[j*nx+i]=3;
    H[j*nx+i]=218;
    H[j*nx+i+1]=121;
  }
}
function tile(tx) {
  const heights=[],cover=[];
  for(let j=0;j<nz;j++)for(let i=0;i<105;i++) {
    const g=j*nx+tx*100+i;
    heights.push(H[g]/10);
    cover.push(C[g]);
  }
  return encodeTerrainTile({tx,tz:0,heights,cover});
}
for(const order of [[0,1],[1,0]]) {
  const surface=gradeSurface(H,C,new Uint8Array(size).fill(1),nx,nz,-20,-20,10);
  for(const tx of order)surface.refresh(tile(tx));
  close(surface.terrainTri(1000,350)[0],11.35);
  close(surface.terrainTri(1020,350)[0],11.4);
}
console.log('[PASS] Decoded stream grades, triangle weights, dry and low cells, changing banks and real intersections');
