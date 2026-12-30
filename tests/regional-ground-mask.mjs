// Compare the regional road masks with a full scan independently of sparse
// row traversal. Include dry cells, reclaimed banks and both halo columns.
import assert from 'node:assert/strict';
import make from '../public/app-ext/korea-stream.js';
import { koreaStreamDeps } from '../src/korea-stream-deps.js';
import { RFLAG_BRIDGE } from '../src/chunk-format.js';

const deps=koreaStreamDeps();
let projections=0;
const {fitRoadGround}=make({...deps,segProj(...args) { projections++; return deps.segProj(...args); }});
const n=105, cell=10, x0=-32020, z0=270980;
const bytes=()=>new Uint8Array(n*n);
const dry=()=>[bytes(),new Float32Array(n*n).fill(120),bytes(),bytes(),bytes(),bytes(),bytes()];
const segment=(x,z,a,b,w,flags=0)=>({pts:[x0+x,z0+z,x0+a,z0+b],w,flags});
const roads=[segment(-10,2,1040,1040,14),segment(1030,0,760,1030,12),
  segment(500,30,500,30,5),segment(0,20,1040,20,17,RFLAG_BRIDGE),
  segment(0,0,0,1030,8),segment(1040,1040,1040,0,8),segment(20,750,1000,750,12)];
const apply=t=>fitRoadGround(n,cell,x0,z0,[null,roads,[]],...t);
apply(dry());
assert.equal(projections,0);
const tile=dry();
const [cover,h,green,water,river,sea,shore]=tile;
for (let q=0;q<n*n;q++) {
  h[q]=q%9===0 ? 1.8 : q%7===0 ? 3.5 : 12;
  green[q]=+(q%13===0);
  river[q]=+(q%19===0);
  water[q]=+(river[q] || q%17===0);
  sea[q]=+(q%29===0);
  shore[q]=+(q%5===0);
  cover[q]=water[q] || q%23===0 ? 3 : q%11===0 ? 17 : 6;
}
const expected=structuredClone(tile);
const [C,H,G,W,R,S,B]=expected;
for (const {pts:[x,z,a,b],w,flags} of roads) {
  if (flags & RFLAG_BRIDGE) continue;
  for (let q=0;q<n*n;q++) {
    const d=deps.segProj(x0+(q%n)*cell,z0+Math.floor(q/n)*cell,x,z,a,b)[3];
    if (G[q] && d<=(w/2+3)**2) { C[q]=0; G[q]=0; }
    if (R[q]) {
      if (d<=(w/2+6)**2) { C[q]=0; W[q]=R[q]=0; H[q]+=1.1; }
      continue;
    }
    const floor=B[q]?2.25:2.6;
    if (!W[q] && !S[q] && d<=900 && (H[q]<floor || C[q]===3 && H[q]<4.5)) {
      if (C[q]<8) C[q]=0;
      H[q]=Math.max(H[q],floor);
    }
  }
}
apply(tile);
for(let k=0;k<tile.length;k++) assert.deepEqual(tile[k],expected[k]);
console.log('PASS sparse regional road masks, projections',projections);