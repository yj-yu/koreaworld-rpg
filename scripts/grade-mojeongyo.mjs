// Mojeongyo, Mugyo-dong, first stream crossing. The old cross slopes joined
// a single flat bank street at different levels beneath the bridge ribbon.
// These decimetre control heights approximate the existing crown in game.
// They are not a survey. Keep the stream and the next buildings untouched.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, lstatSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const rows=[
  [-320,[397,397,395,396],[398,398,398,397]],
  [-310,[399,399,395,396],[399,399,399,399]],
  [-300,[400,400,395,400],[399,399,399,399]],
  [-290,[393,393,393,393],[399,399,399,399]],
  [-280,[397,399,397,401],[399,399,399,399]],
  [-270,[401,401,397,401],[399,399,399,399]],
  [-260,[400,400,401,400],[400,400,400,400]],
];

export function mojeonGrade(bytes) {
  const tile=decodeTerrainTile(bytes);
  const {cell,n,x0,z0,heights,halo}=tile;
  assert.equal(cell,10);
  assert.ok(bytes.equals(Buffer.from(encodeTerrainTile(tile))));
  for (const [z,start,target] of rows) {
    const i=(100-x0)/cell, j=(z-z0)/cell;
    assert.ok(Number.isInteger(i) && Number.isInteger(j) && i>=halo && i+start.length<=n-halo && j>=halo && j<n-halo);
    const a=j*n+i, values=Array.from(heights.subarray(a,a+start.length),v=>Math.round(v*10));
    if (values.every((v,k)=>v===target[k])) continue;
    assert.deepEqual(values,start,'review north and south approaches at '+z);
    heights.set(target.map(v=>v/10),a);
  }
  return Buffer.from(encodeTerrainTile(tile));
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const path=resolve('public/chunks/height_0_-1.bin');
  const source=readFileSync(path), result=mojeonGrade(source);
  if(process.argv.includes('--write')){
    const info=lstatSync(path);
    assert.ok(info.isFile() && info.nlink===1 && realpathSync(path)===path);
    if(!source.equals(result)) writeFileSync(path,result);
  } else assert.ok(source.equals(result),'refit Mojeongyo approaches');
}
