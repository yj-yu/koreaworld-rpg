import { readFileSync } from 'node:fs';
import { decodeFuel, D } from '../../public/traffic-ext/fuel-stations.js';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { standaloneSigns } from './shop-landmarks.mjs';

const file = new URL('../../public/data/fuel-stations.bin', import.meta.url);
const radius = 50;
const cell = n => Math.floor(n / radius);

// Use the same Float32 coordinates as the traffic layer. Validate its
// estimated forecourt file before it allocates storage for the row count.
export function forecourts(bytes = readFileSync(file)) {
  if (bytes.length < 12 || bytes.readUInt32LE(0) !== 0x4c455546 ||
      bytes.readUInt16LE(4) !== 1 || bytes.readUInt16LE(6) !== 1 ||
      !bytes.readUInt32LE(8) || 12 + 11 * bytes.readUInt32LE(8) !== bytes.length) {
    throw Error('Unexpected regional fuel table');
  }
  const { s } = decodeFuel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  const points = [];
  for (let i = 0; i < s.length; i += D) {
    if (s[i + 6] === 0) points.push({ x: s[i], z: s[i + 1] });
  }
  return points;
}

// A name is evidence for a landmark, not a claim that a station is open.
// Count competitors before filtering names or districts: neither the
// closest nor the first advertised brand necessarily owns the forecourt.
function* uniqueMatches(candidates, points) {
  const grid = new Map(), matches = [];
  for (const { x, z } of points) {
    const key = cell(x) + ',' + cell(z);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push({ x, z, count: 0 });
  }
  for (const sign of candidates) {
    const { x, z } = sign;
    if (!Number.isSafeInteger(Math.round(x)) || !Number.isSafeInteger(Math.round(z))) continue;
    let match, count = 0;
    for (let a = cell(x) - 1; a <= cell(x) + 1; a++) {
      for (let b = cell(z) - 1; b <= cell(z) + 1; b++) {
        for (const point of grid.get(a + ',' + b) ?? []) {
          if (Math.hypot(x - point.x, z - point.z) > radius) continue;
          match = point;
          point.count++;
          count++;
        }
      }
    }
    if (count === 1) matches.push({ sign, match });
  }
  for (const pair of matches) if (pair.match.count === 1) yield pair;
}

// A bus stop or restroom named after the same fuel site can already
// be a destination well outside the edge of the modeled forecourt.
function conflicts(sign, [label, x, z]) {
  const gap = Math.hypot(x - sign.x, z - sign.z);
  return gap <= 15 || Math.hypot(x - sign.model.x, z - sign.model.z) <= 15 ||
    (gap <= 80 && /주유소|충전소/.test(label.replaceAll(' ', '')));
}

export function* fuelSigns(candidates, groups, points = forecourts(), locate = boundaryTowns()) {
  const signs = [];
  for (const { sign, match } of uniqueMatches(candidates, points)) {
    const { name, category } = sign;
    if (category !== 1 || typeof name !== 'string' || !/^[가-힣A-Za-z0-9 ]{4,11}$/.test(name)) continue;
    const key = name.replaceAll(' ', '').toLowerCase();
    if (!/^.+주유소$/.test(key) || /서울|전기|수소|엘피지|충전|폐업|폐쇄|lpg|lp가스|ev|주유소.*주유소/.test(key)) continue;
    const x = Math.round(sign.x), z = Math.round(sign.z);
    const area = locate(x, z);
    if (!area || area.startsWith('서울|') || !/[읍면]$/.test(area) ||
        locate(sign.x, sign.z) !== area || locate(match.x, match.z) !== area ||
        Math.hypot(x - match.x, z - match.z) > radius) continue;
    signs.push({ name, key, x, z, model: match });
  }
  yield* standaloneSigns('fuel', signs, groups, conflicts, 80);
}
