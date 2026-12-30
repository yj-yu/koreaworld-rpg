// The route tiles remain the only source of actual stops and schedules.
import { readFileSync, writeFileSync } from 'node:fs';
import { REGIONS, ALPHABET } from '../../public/app-ext/regional/access/local-cells.js';

const root = new URL('../../public/', import.meta.url);
function cell(d, size) {
  // Stop positions are rounded to decimetres, including the far edge.
  if (!Number.isInteger(d) || d < 0 || d > 80000) throw Error('Stop outside bus tile');
  return Math.min(size - 1, Math.floor(d * size / 80000));
}

const grid = REGIONS.map(region => {
  const read = file => JSON.parse(readFileSync(new URL('bus/' + region + '/' + file + '.json', root)));
  const keys = read('index');
  const coords = keys.map(key => {
    if (!/^-?\d+_-?\d+$/.test(key)) throw Error('Invalid bus tile ' + key);
    return key.split('_').map(Number);
  });
  const x = coords.map(p => p[0]), z = coords.map(p => p[1]);
  const left = Math.min(...x), top = Math.min(...z);
  const width = Math.max(...x) - left + 1, height = Math.max(...z) - top + 1;
  const cells = Array(width * height).fill(0);
  coords.forEach(([u, v], i) => {
    let bits = 0;
    for (const [x, z] of read('t_' + keys[i]).s) {
      bits |= 1 << (cell(z - v * 80000, 4) * 6 + cell(x - u * 80000, 6));
    }
    cells[(v - top) * width + u - left] = bits;
  });
  // One presence bit per tile, four characters only for occupied tiles.
  let presence = '', masks = '';
  for (let i = 0; i < cells.length; i += 6) {
    let group = 0;
    for (let j = 0; j < 6; j++) {
      const bits = cells[i + j];
      if (!bits) continue;
      group |= 1 << j;
      for (let shift = 0; shift < 24; shift += 6) masks += ALPHABET[(bits >>> shift) & 63];
    }
    presence += ALPHABET[group];
  }
  return [left, top, width, presence, masks];
});

const target = new URL('app-ext/regional/bus-cells.json', root);
const text = JSON.stringify({ v: 3, grid }) + '\n';
if (Buffer.byteLength(text) > 8192) throw Error('Bus grid exceeds 8 KiB');
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale regional bus grid');
} else writeFileSync(target, text);
console.log('Local bus regions', grid.length, 'bytes', Buffer.byteLength(text));
