// The terrain worker samples neighbouring tiles before the new one is ready.
// All copies of a graded grid point must be present, even at the last row
// or column of the two-cell overlap. Test the atlas, not the writer's bounds.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bespokeSites } from '../scripts/lib/bespoke-sites.mjs';
import { lawnNodes } from '../scripts/lib/lawn-nodes.mjs';

const { cfg:{pads} }=JSON.parse(readFileSync('public/data/korea-atlas.json'));
const actual=new Map();
function record(key) {
  actual.set(key, (actual.get(key) || 0) + 1);
}
for (const [tx,tz,q,land,dem,,,level,paint=[],cutOnly] of pads) {
  for (const [offset,rise] of land) record([tx,tz,q+offset,rise,+!!dem,level,+!!cutOnly].join());
  for (const [offset,kind] of paint) record([tx,tz,q+offset,kind,'paint'].join());
}
const missing=new Set();
let probes=0, edge=0;
for (const {hero,pads=[],lawn=[]} of bespokeSites()) {
  const area=lawn.length?[{nodes:lawnNodes(lawn),paint:true}]:[];
  for (const {nodes,level,needsDem,paint,cutOnly} of [...pads,...area]) {
    for (const [x,z,rise=0] of nodes) {
      const a=Math.floor(x/1000), b=Math.floor(z/1000);
      for (let tx=a-1; tx<=a+1; tx++) for (let tz=b-1; tz<=b+1; tz++) {
        const u=(x-tx*1000)/10+2, v=(z-tz*1000)/10+2;
        if (u<0 || v<0 || u>=105 || v>=105) continue;
        const key=[tx,tz,v*105+u,...(paint?[2,'paint']:[rise,+!!needsDem,level,+!!cutOnly])];
        probes++;
        if (u===104 || v===104) edge++;
        const cell=key.join();
        if (!actual.has(cell)) missing.add(hero.id+' '+cell);
        else assert.equal(actual.get(cell),1,hero.id+' duplicate terrain copy '+cell);
      }
    }
  }
}
console.log('Terrain copies',probes,'last row or column',edge,'missing',missing.size,
  [...new Set([...missing].map(s=>s.split(' ')[0]))].join(' '));
assert.ok(edge>0);
assert.deepEqual([...missing].slice(0,8),[]);
