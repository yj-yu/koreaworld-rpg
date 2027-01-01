// Reconcile the two exposed HBM1 edges at the west end of Nodeul's
// regraded approach. Keep the lawn's 10 m surface and all material bits.
// Run after fit-nodeul.mjs. No stitching work is needed on the client.
import {readFileSync, writeFileSync} from 'node:fs';
import {decodeTerrainTile} from '../src/chunk-decode.js';

const file = new URL('../public/chunks/height_-2_5.bin', import.meta.url);
const bytes = readFileSync(file);
const tile = decodeTerrainTile(bytes, 1, undefined, true);
const {n, cell, x0, z0, heights, fine} = tile;
const xCorner = -1850, zCorner = 5400;
const key = (i,j) => i*2048+j;
const west = fine.get(key(-38,108)), north = fine.get(key(-37,107));
const corner = fine.get(key(-38,107));
if (!west || !north || !corner || fine.has(key(-37,108))) throw Error('Unexpected Nodeul survey extent');

// Both edges run on lattice lines, so one linear interpolation suffices.
const start = (zCorner-z0)/cell*n + (xCorner-x0)/cell;
function residual(line, first, step, stride) {
  return Array.from({length:51}, (_,i) => {
    const index = start + Math.floor(i/cell)*stride;
    const t = (i%cell)/cell;
    const cm = Math.round(100*((1-t)*heights[index]+t*heights[index+stride]));
    return cm - line[first+i*step];
  });
}
const across = residual(north,2550,1,1), along = residual(west,50,51,n);
if (across[0] !== along[0] || across[50] || along[50]) throw Error('Unmatched survey corner');
const fade = d => {
  const t = Math.min(1,d/15);
  return 1-t*t*(3-2*t);
};
// Continue the displacement through the common corner, tapering its
// influence on both axes. Adjacent patches must agree to the centimetre.
let changed = 0;
for (let z = 0; z <= 50; z++) for (let x = 0; x <= 50; x++) {
  const k = z*51+x;
  for (const [patch,delta] of [
    [west,along[z]*fade(50-x)],
    [north,across[x]*fade(50-z)],
    [corner,along[0]*fade(50-x)*fade(50-z)]
  ]) {
    if (!Math.round(delta)) continue;
    patch[k] += Math.round(delta);
    changed++;
  }
}

// Encode only the height planes of those patches. HBM1 stores deltas
// from the left, except at the start of a row where it uses the row above.
let offset = 16+3*n*n;
if (bytes.toString('ascii',offset,offset+4)==='YDM1') offset += 6+5206*bytes.readUInt16LE(offset+4);
if (bytes.toString('ascii',offset,offset+4)!=='HBM1') throw Error('Missing HBM1');
const count = bytes.readUInt16LE(offset+4);
offset += 6;
let written = 0;
for (let i=0; i<count; i++,offset+=5858) {
  const patch = fine.get(key(bytes.readInt16LE(offset),bytes.readInt16LE(offset+2)));
  if (patch!==west && patch!==north && patch!==corner) continue;
  for (let j=0; j<2601; j++) {
    const delta = patch[j]-(j ? patch[j%51 ? j-1 : j-51] : 0);
    bytes[offset+4+j] = delta & 255;
    bytes[offset+4+j+2601] = delta >> 8 & 255;
  }
  written++;
}
if (written!==3) throw Error('Incomplete Nodeul survey');
console.log('Nodeul survey vertices to reconcile',changed);
if (changed && process.argv.includes('--check')) process.exitCode = 1;
else if (changed) writeFileSync(file,bytes);
