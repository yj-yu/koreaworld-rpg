import assert from 'node:assert/strict';
import {civicGrade} from '../scripts/lib/civic-grade.mjs';
import {createHeritageBuilder,BUCKET} from '../scripts/lib/heritage-park-kit.mjs';
import {toWorld} from '../scripts/lib/modern-kit.mjs';

// The same triangle closes all four corners of a plaza. The visible
// side must face up and the walking plane must pass through every
// vertex after rotation into the map.
for(const yaw of [0,-1.105,Math.PI/2]){
  for(const dx of [-2,2])for(const dz of [-3,3]){
    const b=createHeritageBuilder(),{plat,cornerGrade}=civicGrade(b,yaw);
    const u=13.71,v=-8.26;
    cornerGrade([u,v,1.5],[u+dx,-.8],[v+dz,.25],0x827d74);
    const {pos,norm}=b.buckets[BUCKET.MATTE];
    assert.equal(pos.length,9);
    assert.equal(plat.length,1);
    const [{pts,slope:[base,riseZ,,riseX]}]=plat;
    assert.equal(pts.length,3);
    for(let i=0;i<pos.length;i+=3){
      const [x,z]=toWorld(pos[i],pos[i+2],yaw);
      assert.ok(norm[i+1]>0);
      assert.ok(pts.some(([a,d])=>Math.hypot(x-a,z-d)<.00008));
      assert.ok(Math.abs(base+riseX*x+riseZ*z-pos[i+1])<1e-8);
    }
  }
}

// A missing survey value can turn into zero in slope arithmetic.
// Never register a walkable plane when the face could not be drawn.
const b=createHeritageBuilder(),{plat,cornerGrade}=civicGrade(b,0);
for(const [end,side] of [
  [[0,1],[2,1]],[[3,1],[0,1]],[[3,null],[2,1]],[[3,1],[2,'1']],
  [[3,Infinity],[2,1]],[[3,1],[2,NaN]],[[1e-6,0],[1e-6,0]],
]){
  assert.throws(()=>cornerGrade([0,0,0],end,side,0x827d74),/Invalid paving corner/);
  assert.equal(plat.length,0);
  assert.equal(b.buckets[BUCKET.MATTE].pos.length,0);
}
console.log('[PASS] Paving corners match the walking plane in every direction');
