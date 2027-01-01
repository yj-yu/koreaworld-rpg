// Only the generated glass canopy on the east end of the existing 12 m
// podium conflicts with the new entrance. Do not use a radius deletion.
import assert from 'node:assert/strict';

export function bokCanopy(rows) {
  let hit=-1;
  for (let i=0;i<rows.length;i++){
    const r=rows[i];
    if(r[0]!==4||Math.abs(r[1]-171)>22||Math.abs(r[3]-451)>20)continue;
    assert.deepEqual(r,[4,182.5,46.7,443.2,.65],'recheck canopy at Bank of Korea');
    assert.equal(hit,-1,'duplicate canopy at Bank of Korea');
    hit=i;
  }
  return hit;
}
