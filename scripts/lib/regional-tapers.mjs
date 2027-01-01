// Keep the two original representations available to the offline graph audit.
// Each record lists the owning SKRR cell, class, per-piece widths (dm) and
// original ordered polyline (m). No new coordinates or cross-road snapping.
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { readPacks } from './regional-packs.mjs';
import { createAssigner, SIDO } from './power-plants-province.mjs';
import { O } from './korea-cells.mjs';

const distance = (a,b,c,d) => Math.hypot(c-a,d-b);

export function taperShapes([cell, c, widths, pts]) {
  const bad = () => { throw Error('Unsafe regional width transition in ' + cell); };
  if (![1,2,3].includes(c) || widths.length < 2 || pts.length !== 2 * (widths.length+1) ||
      !pts.every(x => Number.isSafeInteger(x*10)) ||
      !widths.every(w => Number.isSafeInteger(w) && w > 0)) bad();
  const spread = Math.max(...widths) - Math.min(...widths);
  if (!spread || spread > 30 || spread >= .25 * Math.min(...widths)) bad();

  let length = 0, area = 0;
  const sign = Math.sign(widths.at(-1) - widths[0]);
  const source = widths.map((w10,i) => {
    const segment = pts.slice(2*i,2*i+4), d = distance(...segment);
    if (d <= 0 || d >= 6 || (i && (w10-widths[i-1])*sign < 0)) bad();
    length += d;
    area += d*w10;
    return { c, fl:0, w10, pts:segment };
  });
  const direct = distance(pts[0],pts[1],pts.at(-2),pts.at(-1));
  if (!sign || direct <= 8 || direct <= .995*length) bad();
  return { source, joined:{ c, fl:0, w10:Math.round(area/length), pts } };
}

function same(a,b) {
  return a && a.c === b.c && a.fl === b.fl && a.w10 === b.w10 &&
    a.pts.length === b.pts.length && a.pts.every((x,i) => x === b.pts[i]);
}

// Refuse partial edits, duplicated pieces, shifted geometry and changed tags.
// Run order matters to the coach bake, so never move or reverse a segment.
export function locateTaper(roads, row) {
  const { source, joined } = taperShapes(row);
  const found = roads.filter(r => same(r,joined) || source.some(s => same(r,s)));
  if (found.length === 1 && same(found[0],joined)) return { source, joined, at:roads.indexOf(found[0]), baked:true };
  const at = roads.indexOf(found[0]);
  if (at < 0 || found.length !== source.length || !source.every((s,i) => same(roads[at+i],s))) {
    throw Error('Review changed taper geometry in ' + row[0]);
  }
  return { source, joined, at, baked:false };
}

export function planTapers(root, records) {
  const json = path => JSON.parse(readFileSync(new URL(path, root)));
  const chunks = json('public/chunks/manifest.json').chunks;
  const assign = createAssigner(json('public/data/kr-dong-points.json'), json('public/data/gov/korea-gov.json').units);
  const cells = new Map(), groups = new Map();
  const seen = new Set();
  let pending = 0, count = 0;
  for (const [id, rows] of Object.entries(records)) {
    const [gx,gz] = id.split(',').map(Number);
    for (const row of rows) {
      const [key,,,p] = row, [x,z] = key.split(',').map(Number);
      const first = [key,p[0],p[1]].join();
      const zone = assign({ lat:O.lat-(z*500+250)/O.kz, lon:O.lon+(x*500+250)/O.kx });
      if (x>>5 !== gx || z>>5 !== gz || chunks[key] || SIDO[zone.sido] === '서울' || seen.has(first)) {
        throw Error('Invalid or repeated regional taper: ' + first);
      }
      seen.add(first);
      if (!cells.has(key)) cells.set(key,[]);
      cells.get(key).push(row);
      count++;
    }
  }
  const folder = new URL('public/korea/',root);
  for (const id of Object.keys(records)) {
    const index = id.split(',').map(Number);
    const tiles = readPacks(fileURLToPath(folder), index);
    for (const [key, tile] of tiles) {
      const rows = cells.get(key);
      if (!rows) continue;
      const before = tile.roads.slice(), after = tile.roads.slice();
      const edits = rows.map(row => locateTaper(tile.roads,row)).sort((a,b) => b.at-a.at);
      for (const { at, baked, source, joined } of edits) {
        if (baked) before.splice(at,1,...source);
        else { after.splice(at,source.length,joined); pending++; }
      }
      groups.set(key,{before,after,count:rows.length});
    }
  }
  if (groups.size !== cells.size) throw Error('Missing regional road cell');
  return { groups, count, pending };
}
