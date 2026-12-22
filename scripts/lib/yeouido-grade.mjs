// Isolated surface returns under the glass walls and on the two forecourts.
// Interpolate only these dry HDEM posts. The surrounding pavement, road
// grades, tile boundaries and 100 m overview vertices stay fixed.
import assert from 'node:assert/strict';
import { decodeTerrainTile, encodeTerrainTile } from '../../src/chunk-format.js';

const post=[
  [-4570,4880,222],
  [-4580,4890,219,231,230],
  [-4580,4900,209,221,236,230],
];
const anchor=[
  [-4300,4670,226,225,226],
  [-4310,4680,219,241,246,236],
  [-4310,4690,226,219,219],
  [-4310,4700,235],
];

export function yeouidoGrade(raw) {
  const tile=decodeTerrainTile(raw);
  const {tx,tz,n,cell,x0,z0,heights,cover}=tile;
  assert.deepEqual([tx,tz,n,cell],[-5,4,105,10]);
  const changed=new Map();
  for(const [x,z,...row] of [...post,...anchor]){
    row.forEach((dm,j)=>{
      const u=x+j*cell,i=(u-x0)/cell+(z-z0)/cell*n;
      assert.ok((u%100 || z%100) && cover[i]===0);
      changed.set(i,{dm,y:21});
    });
  }
  const at=i=>changed.get(i)?.y??heights[i];
  let residual=Infinity;
  for(let j=0;j<140&&residual>1e-7;j++){
    residual=0;
    for(const [i,p] of changed){
      const y=(at(i-1)+at(i+1)+at(i-n)+at(i+n))/4;
      residual=Math.max(residual,Math.abs(p.y-y));
      p.y=y;
    }
  }
  assert.ok(residual<1e-6);
  const states=new Set();
  for(const [i,{dm,y}] of changed){
    const current=Math.round(heights[i]*10),target=Math.round(y*10);
    assert.ok(target>=198&&target<=226);
    if(dm!==target)states.add(current===dm?'original':'fitted');
    assert.ok(current===dm||current===target,'review changed Yeouido grade');
    heights[i]=target/10;
  }
  assert.equal(states.size,1);
  return Buffer.from(encodeTerrainTile(tile));
}
