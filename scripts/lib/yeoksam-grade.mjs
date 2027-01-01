// Terrain under GS Tower and the Seoul International Tower.
// Positions are the interior posts of HDEM 5,7. The decimetres in the
// source tile are surface returns, up to 96 m above the surrounding block.
// Estimate ground only inside this footprint. Leave the street grade fixed.
import assert from 'node:assert/strict';
import { decodeTerrainTile, encodeTerrainTile } from '../../src/chunk-format.js';

const rows = [
  [5200,7170,1066,1068,1133,1169,1195,1220,1217],
  [5200,7180,1122,1136,1219,1260,1288,1322,1327,1322],
  [5210,7190,1193,1288,1333,1366,1407,1415,1412],
  [5210,7200,1270,1376,1427,1468,1512,1512,1494,1156],
  [5210,7210,1161,1391,1443,1487,1517,1505,1472,1011],
  [5220,7220,1388,1441,1486,1270],
];

export function yeoksamGrade(raw) {
  const tile = decodeTerrainTile(raw);
  const {tx,tz,n,cell,x0,z0,heights,cover} = tile;
  assert.deepEqual([tx,tz,n,cell],[5,7,105,10]);
  const points = new Map();
  for (const [x,z,...source] of rows) {
    source.forEach((h,k)=>{
      const u=x+cell*k, i=(z-z0)/cell*n+(u-x0)/cell;
      points.set(i,{h,land:u===5280 && z===7210 ? 0 : 1, value:56});
    });
  }
  // Discrete harmonic extension from the first intact posts. Solve in
  // metres before rounding so the result is independent of the old peak.
  const sample = i => points.get(i)?.value ?? heights[i];
  let residual = Infinity;
  for (let step=0;step<250 && residual>1e-7;step++) {
    residual=0;
    for (const [i,p] of points) {
      const h=(sample(i-1)+sample(i+1)+sample(i-n)+sample(i+n))/4;
      residual=Math.max(residual,Math.abs(h-p.value));
      p.value=h;
    }
  }
  assert.ok(residual<1e-6);
  const states = new Set();
  for (const [i,{h,land,value}] of points) {
    const actual = [Math.round(heights[i]*10),cover[i]];
    const target = Math.round(value*10);
    assert.ok(target>540 && target<590);
    if (actual[0]===h && actual[1]===land) states.add('source');
    else {
      assert.deepEqual(actual,[target,0],'review changed Yeoksam grade');
      states.add('fitted');
    }
    heights[i]=target/10;
    cover[i]=0;
  }
  assert.equal(states.size,1,'mixed Yeoksam ground revisions');
  return Buffer.from(encodeTerrainTile(tile));
}
