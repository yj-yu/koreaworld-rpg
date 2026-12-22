// Two dips beneath the Gongdeok entrances. All distances are in game
// space. The HD road survey stops outside this court. The new levels
// estimate a continuous forecourt from the dry ground beside each door.
import assert from 'node:assert/strict';
import {decodeTerrainTile,encodeTerrainTile} from '../../src/chunk-format.js';

// X, Z, source and estimated decimetres. The fitted values minimise the
// cross slope across all six leaves of each entrance. Neighbouring terrain,
// tower anchors, the 100 m overview and all tile borders stay unchanged.
const levels=[[-2420,2400,88,123],[-2390,2400,132,149]];

export function gongdeokGrade(raw){
  const tile=decodeTerrainTile(raw);
  const {tx,tz,n,cell,x0,z0,heights,cover}=tile;
  assert.deepEqual([tx,tz,n,cell],[-3,2,105,10]);
  const before=heights.slice(),after=heights.slice();
  for(const [x,z,old,fit] of levels){
    const u=(x-x0)/cell,v=(z-z0)/cell,i=u+v*n;
    assert.ok(u>4&&v>4&&u<n-5&&v<n-5);
    assert.ok((x%100||z%100)&&cover[i]===0);
    before[i]=old/10;
    after[i]=fit/10;
  }
  const encode=h=>Buffer.from(encodeTerrainTile({...tile,heights:h}));
  const result=encode(after);
  assert.ok(encode(before).equals(raw)||result.equals(raw),'Review changed Gongdeok paving');
  return result;
}
