// Ground controls beneath the pedestrian junction of Myeongdong-gil
// and Myeongdong 8-gil. Heights are game DEM decimetres. The adjusted
// surface is an estimate, not a municipal elevation survey.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, lstatSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const data = f => new URL('../public/chunks/'+f, import.meta.url);
const path = fileURLToPath(data('height_0_0.bin'));
const bytes = readFileSync(path);
const tile = decodeTerrainTile(bytes);
assert.equal(tile.cell,10);
assert.ok(Buffer.from(encodeTerrainTile(tile)).equals(bytes));

// Preserve the shopping street on either side, the adjacent anchors for
// benches and tree rows and the north and south approaches. The 2.8 m spike
// at (570,280) used to tip the street back toward the entrance.
const rows = [
  [540,270,[461,442,426,419,422],[455,445,435,429,426]],
  [540,280,[468,446,427,447,418,427],[457,448,443,439,433,432]],
  [540,290,[458,460,436,419,423,433],[460,457,452,447,443,438]],
  [540,300,[459,469,445,426,429],[462,464,457,452,446]],
  [540,310,[465,458,452,437,438],[460,458,452,449,445]],
];
for (const [x,z,old,fitted] of rows) {
  const i = (x-tile.x0)/tile.cell, j = (z-tile.z0)/tile.cell;
  assert.ok(i>=tile.halo && j>=tile.halo && i+fitted.length<=tile.n-tile.halo && j<tile.n-tile.halo);
  const a = j*tile.n+i;
  const active = Array.from(tile.heights.subarray(a,a+old.length),h=>Math.round(h*10));
  if (active.every((v,k)=>v===fitted[k])) continue;
  assert.deepEqual(active,old,'review changed Myeongdong terrain at z='+z);
  tile.heights.set(fitted.map(v=>v/10),a);
}
const result = Buffer.from(encodeTerrainTile(tile));
if (process.argv.includes('--check')) assert.ok(result.equals(bytes),'rebuild the Myeongdong approach');
else if (!result.equals(bytes)) {
  const st = lstatSync(path);
  assert.ok(st.isFile() && st.nlink===1 && realpathSync(path)===path,'use a private terrain tile');
  writeFileSync(path,result);
}
