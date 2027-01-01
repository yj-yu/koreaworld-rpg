// Regrade only the public foreground of Samseong Station's Artium.
// Heights here are game-space control points in the processed 10 m tile.
// Preserve road and sidewalk samples, building bases, exits and props.
// See scripts/blender/station_artium_plaza.md for the fit and limitations.
import assert from 'node:assert/strict';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

// x, first z, initial terrain, exit 6 fit, optional south plaza fit.
// Values are decimetres along +z. Gaps stay locked.
const rows = [
  [7390,6240,[185,217],[213,216]],
  [7390,6320,[257,258],[259,257]],
  [7400,6260,[179,202,236],[213,219,230]],
  [7400,6310,[238,226,216,221],[244,245,248,239]],
  [7400,6380,[279,296],[279,296],[260,281]],
  [7410,6280,[176,184,206,215,200,187,193,204,224,244,258,266],
             [200,207,215,225,227,237,233,230,235,243,252,266],
             [200,207,215,225,227,237,233,230,238,242,245,259]],
  [7420,6300,[174,173,165,152,159,173,196,208,219],
             [197,206,205,221,222,220,218,218,219],
             [197,206,205,221,222,226,232,235,233]],
  [7430,6330,[164,138,138,161,172,182],[200,204,204,198,193,182],[200,204,204,206,211,209]],
  [7440,6350,[174],[192]],
];

// A single forest cell at Exit 5 coloured the full pedestrian link brown.
// Limit the correction to this reviewed land sample. Leave heights intact.
export function paveExitFive(input) {
  const t = decodeTerrainTile(input);
  assert.deepEqual([t.tx,t.tz,t.n,t.cell],[7,6,105,10]);
  const k = (6390-t.z0)/t.cell*t.n + (7440-t.x0)/t.cell;
  assert.equal(Math.round(t.heights[k]*10),194,'Review the new Exit 5 survey');
  if (t.cover[k] === 0) return input;
  assert.equal(t.cover[k],1,'Review Exit 5 land cover');
  const cover = t.cover.slice();
  cover[k] = 0;
  return Buffer.from(encodeTerrainTile({...t,cover}));
}

// Build all snapshots from the same input, including future changes outside
// this fit. Never replace a new survey, a partial edit or a water cell.
export function plazaTiles(input, points = rows) {
  const tile = decodeTerrainTile(input);
  const {tx,tz,n,cell,x0,z0,cover,heights} = tile;
  assert.deepEqual([tx,tz,n,cell],[7,6,105,10]);
  assert.ok(Buffer.from(encodeTerrainTile(tile)).equals(input));
  const out = [heights.slice(),heights.slice(),heights.slice()];
  for (const [x,z,old,fit,plaza=fit] of points) {
    assert.equal(old.length,fit.length);
    assert.equal(plaza.length,fit.length);
    for (let i=0;i<fit.length;i++) {
      const k = (z-z0+i*cell)/cell*n + (x-x0)/cell;
      assert.notEqual(cover[k],3);
      out[0][k] = old[i]/10;
      out[1][k] = fit[i]/10;
      out[2][k] = plaza[i]/10;
    }
  }
  const [before,approach,after] = out.map(h => Buffer.from(encodeTerrainTile({...tile,heights:h})));
  assert.ok(before.equals(input) || approach.equals(input) || after.equals(input),'Review changed terrain before refitting the plaza.');
  return {before,approach,after};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = fileURLToPath(new URL('../public/chunks/height_7_6.bin',import.meta.url));
  const src = readFileSync(file);
  const {after} = plazaTiles(paveExitFive(src));
  if (src.equals(after)) console.log('Artium terrain is current.');
  else if (process.argv.includes('--write')) {
    assert.equal(realpathSync(file),file,'Use a private copy of the tile.');
    writeFileSync(file,after);
    console.log('Fitted Artium terrain. Rebuild the plaza mesh.');
  } else console.log('Preview only. Fit the plaza with --write.');
}
