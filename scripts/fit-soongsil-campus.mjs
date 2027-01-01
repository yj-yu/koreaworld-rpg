// Street lots of the Soongsil University campus.
// node scripts/fit-soongsil-campus.mjs [--write]
//
// The 2010s map still had the old Kyungsang Hall, knocked down in 2018, and lacked the
// Student Union, Shinyang, Changui and most of the residence hall. Hyungnam stood as one
// 75 m block where a 15-storey and a 9-storey wing rise from a common base.
// Outlines come from OpenStreetMap (ODbL). See scripts/soongsil-campus.md for the storeys.
// "top" is the roof in metres above sea level, an estimate except where noted there.
// Without --write the script only checks that the lots are in place.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { hideParcels, rebuildParcels, setUse, bareWalls, pruneSigns } from './lib/slab-site.mjs';
import { BUILDINGS } from './lib/soongsil-buildings.mjs';

const { retired, lots } = JSON.parse(readFileSync(new URL('soongsil-campus.json', import.meta.url)));
const mean = v => v.reduce((a, b) => a + b, 0) / v.length;

// The game sets the roof at h above the mean ground of the corners.
export function lotHeight({ pts, top }) {
  const ground = Math.min(mean(pts.map(p => heightAt(...p))), heightAt(mean(pts.map(p => p[0])), mean(pts.map(p => p[1]))));
  return Math.round((top - ground) * 10) / 10;
}

for (const [tile, rows] of Object.entries(retired)) {
  const { buildings } = decodeChunk(readFileSync(`public/chunks/c_${tile}.bin`));
  const next = lots.filter(l => l.tile === tile).map(l => {
    // The ground under a lot may have been levelled since. The roof stays, so the height follows.
    const b = buildings[l.index], h = lotHeight(l), pts = l.pts.flat();
    const own = b.hEst && b.pts.length === pts.length && pts.every((v, i) => Math.abs(b.pts[i] - v) < .1);
    const was = own && Math.abs(b.h - h) > .15 ? b.h : undefined;
    return { index: l.index, pts: l.pts, h: was === undefined && own ? b.h : h, was, k: 4, tint: l.tint, turned: true };
  });
  hideParcels(tile, rows.map(([index, key]) => {
    const l = next.find(v => v.index === index);
    return { index, key, now: l?.h, was: l?.was };
  }));
  rebuildParcels(tile, next);
  const halls = BUILDINGS.filter(b => b.tile === tile).map(b => b.index);
  setUse(tile, halls, 4);
  bareWalls(tile, halls);
  pruneSigns(tile);
}
// Shared doorways that hung on the retired walls, and shop awnings on lecture halls.
const doors = [
  ['villa-stair-entry', -2069.9, 7754], ['villa-stair-entry', -1969.5, 7763.1], ['villa-stair-entry', -1924.6, 7742.8],
  ['villa-stair-entry', -1754.7, 7820.6], ['villa-stair-entry', -1570.8, 7879.3], ['villa-stair-entry', -1555.8, 7927.1],
  ['building-glass-canopy', -1995.8, 7760.8], ['building-glass-canopy', -1946.4, 7861], ['building-glass-canopy', -1504.5, 7918.8],
  ['commercial-awning', -1849.7, 7842.3], ['commercial-awning', -1768.1, 7869.9], ['commercial-awning', -1650.2, 7791.3],
  ['commercial-awning', -1636.1, 7870],
];
const names = JSON.parse(readFileSync('public/chunks/bake-meta.json')).names;
for (const [name, x, z] of doors) {
  for (const file of ['bake.json', `bake_${Math.floor(x / 1000)}_${Math.floor(z / 1000)}.json`]) {
    const path = 'public/chunks/' + file, text = readFileSync(path, 'utf8');
    const row = JSON.parse(text).find(([i, u, , v]) => names[i] === name && u === x && v === z);
    if (!row) continue;
    if (!process.argv.includes('--write')) throw Error(`Obsolete ${name} in ${file}`);
    const key = JSON.stringify(row), next = text.replace(key + ',', '').replace(',' + key, '');
    if (next.length !== text.length - key.length - 1) throw Error('Unexpected prop format in ' + file);
    writeFileSync(path, next);
  }
}
// Same colours for the lot walls, seen from beyond the reach of the model.
{
  const file = 'public/data/building-colors.json', { origin } = JSON.parse(readFileSync('public/chunks/manifest.json'));
  const text = readFileSync(file, 'utf8'), have = new Set(JSON.parse(text).buildings.map(b => b.n)), tiles = {}, rows = [];
  for (const { id, tile, index, wall, glass, pier } of BUILDINGS) {
    const n = 'Soongsil ' + id;
    if (have.has(n)) continue;
    const { pts } = (tiles[tile] ||= decodeChunk(readFileSync(`public/chunks/c_${tile}.bin`))).buildings[index];
    const x = mean([...pts].filter((_, i) => i % 2 === 0)), z = mean([...pts].filter((_, i) => i % 2));
    rows.push(JSON.stringify({
      n, lat: +(origin.lat - z / origin.kz).toFixed(7), lon: +(origin.lon + x / origin.kx).toFixed(7), r: 3,
      wall: '#' + (pier.metal ? glass : wall), roof: '#a3a29b', accent: '#' + wall, style: pier.metal ? 'glass' : 'panel', detail: [], estimated: ['wall', 'roof', 'accent', 'style'],
    }));
  }
  if (rows.length) {
    if (!process.argv.includes('--write')) throw Error('Wall colours missing in ' + file);
    const end = '}\n  ]\n}\n';
    if (!text.endsWith(end)) throw Error('Unexpected format in ' + file);
    writeFileSync(file, text.slice(0, -'\n  ]\n}\n'.length) + rows.map(r => ',\n    ' + r).join('') + '\n  ]\n}\n');
  }
}
console.log(`Soongsil campus: ${lots.length} lots in place`);
