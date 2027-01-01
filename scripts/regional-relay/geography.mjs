import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { areaIndex } from '../regional-services/areas.mjs';
import { xz } from '../lib/korea-cells.mjs';
import { regions } from './districts.mjs';

// SGIS (KOGL Type 1), adapted by vuski/admdongkor, CC BY 4.0.
// The polygons stay in the build process. Merge city subdivisions back into
// their city, but never merge the two Goseong counties across provinces.
const abbreviations = new Map(regions.map(region => [region.id, region.name]));
const key = area => abbreviations.get(area.region) + ' ' + area.name;

export function districtKey(label) {
  const [province, name] = label.split(' ');
  if (!name || !/[시군]$/.test(name)) return null;
  return (province === '전남광주' ? '전남' : province) + ' ' + name;
}

export function boundaryLookup(centers, index) {
  const districts = new Map();
  for (const center of centers) {
    if (!center.id) continue;
    if (districts.has(key(center))) throw Error('Ambiguous district: ' + key(center));
    districts.set(key(center), center);
  }
  const owners = index.names.map(label => districts.get(districtKey(label)));
  return point => owners[index.at(...xz(point.lon, point.lat))];
}

export function checkAnchors(centers, lookup) {
  // Audit every candidate area, even those without a playable circuit.
  for (const center of centers) {
    if (!center.id) continue;
    const matched = lookup(center);
    if (matched?.id !== center.id) {
      throw Error('Misplaced anchor: ' + key(center) + ' inside ' + (matched ? key(matched) : 'no match'));
    }
  }
}

export function loadBoundaries(root, centers) {
  const path = join(root, 'data/places/regional-areas.json.gz');
  const data = JSON.parse(gunzipSync(readFileSync(path), { maxOutputLength: 16 * 1024 * 1024 }));
  if (data.version !== 1 || !data.attribution?.includes('SGIS')) throw Error('Unknown boundary snapshot');
  const lookup = boundaryLookup(centers, areaIndex(data.districts));
  checkAnchors(centers, lookup);
  return lookup;
}
