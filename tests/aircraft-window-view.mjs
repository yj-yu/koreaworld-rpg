import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../src/three-ns.js';
import {decode} from '../public/app-ext/craft-pack.js';
import {outerParts} from '../public/airports/window-view.js';

function body(suffix){
  const bytes=readFileSync(new URL('../public/craft/airliner'+suffix+'.bin',import.meta.url));
  return decode(new Uint8Array(gunzipSync(bytes))).body;
}
function check(parts,start,count){
  const geometry=new T.BufferGeometry();
  const names={position:'pos',normal:'norm',color:'col'};
  for(const [key,attr] of Object.entries(names)){
    const values=Float32Array.from(parts.flatMap(m=>Array.from(m[attr])));
    geometry.setAttribute(key,new T.BufferAttribute(values,3));
  }
  let offset=0;
  const ids=parts.flatMap(m=>{
    const indices=Array.from(m.idx,i=>i+offset);
    offset+=m.pos.length/3;
    return indices;
  });
  geometry.setIndex(ids);
  geometry.setDrawRange(start,count);
  const cut=outerParts(T,{geometry});
  // Compare expanded triangles so accidental reuse of a vertex with a
  // different normal, colour or winding is visible even on a window seam.
  const seen=new Set();
  let cursor=0;
  for(let i=start;i<Math.min(start+count,ids.length);i+=3){
    const face=ids.slice(i,i+3);
    if(face.every(v=>Math.abs(geometry.attributes.position.getX(v))<1.99))continue;
    for(const v of face){
      seen.add(v);
      const actual=cut.index.getX(cursor++);
      for(const key of Object.keys(names)){
        const src=geometry.attributes[key],dst=cut.attributes[key];
        for(let k=0;k<3;k++)assert.equal(dst.array[actual*3+k],src.array[v*3+k]);
      }
    }
  }
  assert.equal(cut.index.count,cursor);
  assert.equal(cut.attributes.position.count,seen.size);
  assert.ok(cursor>0);
  return cursor/3;
}
const coarse=body(''), fine=body('-fine');
console.log('[PASS] Window exterior triangles for normal, distant and joined detail',
  check([coarse],0,coarse.near*3),
  check([coarse],coarse.near*3,Infinity),
  check([coarse,fine],coarse.idx.length,Infinity));
