// A few 10 m grid nodes tie the edge of each porch to its own terrain tile.
// Keep the slope relative to the building. The coastal fallback can be 8 m
// above the detailed map, so pinning an absolute height would create a pit.
// Row format: grid steps south, first step east, then rises in decimetres.
import { readFileSync, writeFileSync } from 'node:fs';

const forecourts = {
  'civic-jeju-icc': {
    // The four samples under the hall define its interpolated base. The apron
    // follows the existing fine relief where the diagonal edge touches it.
    x:-48840, z:479870,
    rows:[
      [-6, 6, 40,52],
      [-5, 6, 32,41,48],
      [-4, 6, 24,30,37],
      [ 0,-1, 0,0],
      [ 1,-1, 0,0],
    ],
  },
  'gyeongju-hwabaek-convention': {
    // Follow the inside curve. Ease the west return into the higher ground
    // without pushing up the lower glazing. Stop inside the plaza.
    x:203820, z:191700,
    rows:[
      [-3,-1, 2,2,2,0],
      [-2,-2, 4,2,1,0,-2],
      [-1,-3, 7,4,2,0,-4],
      [ 0,-3, 7,4,2,0],
      [ 1,-4, 9,6,2,1,-2],
      [ 2,-5, 11,6,3,2,-2],
      [ 3,-6, 11,6,3,1,-2],
      [ 4,-7, 12,2,1,1,0],
      [ 5,-7, 11,2,1,0,-3],
    ],
  },
};

export function forecourt(id) {
  const { x, z, rows } = forecourts[id];
  const tx = Math.floor(x/1000), tz = Math.floor(z/1000);
  const q = (z - 1000*tz + 20)/10*105 + (x - 1000*tx + 20)/10;
  const points = rows.flatMap(([j,i,...h]) => h.map((v,k) => [j*105+i+k,v]));
  return [tx,tz,q,points];
}

export function writeForecourt(id) {
  const path = new URL('../../public/data/korea-atlas.json',import.meta.url);
  const before = readFileSync(path,'utf8'), atlas = JSON.parse(before);
  const row = forecourt(id), [tx,tz,q] = row, pads = atlas.cfg.pads;
  const key = ([x,z,k]) => x===tx && z===tz && k===q;
  const index = pads.findIndex(key);
  if (index < 0) pads.push(row);
  else pads[index] = row;
  const after = JSON.stringify(atlas);
  if (before!==after) writeFileSync(path,after);
}
