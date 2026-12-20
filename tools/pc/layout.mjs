// Round-trip baked static placements for a level editor. Coordinates in the
// editor are tile-local centimetres (+X north, +Y east, +Z up), yaw in degrees.
// Source rows remain untouched. A row number is meaningful for one bake only.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TERRAIN_TILE_SIZE } from '../../src/chunk-format.js';
import { resolveAsset, tiers } from './catalog.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = name => JSON.parse(readFileSync(join(root, name)));
const world = read('world.json').id;
const slots = read('public/data/rooftop-props-meta.json').files;
const size = TERRAIN_TILE_SIZE;
const inside = (x, z, tx, tz) => Math.floor(x / size) === tx && Math.floor(z / size) === tz;
const triple = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
const scaleOK = a => triple(a) && a.every(v => v > 0);

export function toEditor(rows, tx, tz) {
  if (![tx, tz].every(Number.isSafeInteger) || !Array.isArray(rows)) throw Error('invalid tile or rows');
  const anchor = [tx * size, 0, tz * size];
  const instances = rows.map((r, row) => {
    const [slot, x, y, z, angle, sx = 1, sy = 1, sz = 1] = r;
    if (!Number.isInteger(slot) || !slots[slot] || r.length < 5 || r.length > 8 ||
        !r.every(Number.isFinite) || !inside(x, z, tx, tz) || !scaleOK([sx, sy, sz])) throw Error('invalid bake row ' + row);
    return { row, asset: 'models/' + slots[slot], location: [(anchor[2] - z) * 100, (x - anchor[0]) * 100, y * 100],
      yaw: -angle * 180 / Math.PI, scale: [sz, sx, sy] };
  });
  const revision = createHash('sha256').update(JSON.stringify([rows, instances.map(i => i.asset)])).digest('hex');
  return { schema: 1, world, tile: [tx, tz], anchorMetres: anchor, axes: ['north', 'east', 'up'],
    units: 'cm', yawUnits: 'degrees', revision, instances };
}

export function fromEditor(rows, tx, tz, draft) {
  const { instances: base, ...expected } = toEditor(rows, tx, tz);
  const { instances, ...header } = draft;
  if (!isDeepStrictEqual(header, expected)) throw Error('unsupported or stale layout');
  if (!Array.isArray(instances) || instances.length !== rows.length) throw Error('missing or extra instances');
  const result = new Array(rows.length);
  for (const item of instances) {
    const { row, asset, location, yaw, scale, ...other } = item;
    if (!Number.isInteger(row) || !base[row] || result[row] || base[row].asset !== asset ||
        Object.keys(other).length || !triple(location) || !Number.isFinite(yaw) || !scaleOK(scale))
      throw Error('unsupported transform, duplicate row or asset change');
    if (isDeepStrictEqual(item, base[row])) {
      result[row] = rows[row].slice();
      continue;
    }
    const original = rows[row], prev = base[row];
    const x = location[1] === prev.location[1] ? original[1] : tx * size + location[1] / 100;
    const y = location[2] === prev.location[2] ? original[2] : location[2] / 100;
    const z = location[0] === prev.location[0] ? original[3] : tz * size - location[0] / 100;
    if (!inside(x, z, tx, tz)) throw Error('cross-tile move requires a new bake');
    const angle = yaw === prev.yaw ? original[4] : -yaw / 180 * Math.PI;
    const next = [original[0], x, y, z, angle, scale[1], scale[2], scale[0]];
    while (next.length > original.length && next.at(-1) === 1) next.pop();
    result[row] = next;
  }
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [target, sx, sz, tier = 'ultra'] = process.argv.slice(2), tx = Number(sx), tz = Number(sz);
  if (!['web', 'pc'].includes(target) || ![tx, tz].every(Number.isSafeInteger) || !tiers.includes(tier))
    throw Error('usage: node tools/pc/layout.mjs pc|web tx tz [base|detail|ultra]');
  const file = 'chunks/bake_' + tx + '_' + tz + '.json', rows = read('public/' + file);
  const write = (file, data) => {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, data);
  };
  if (target === 'pc') {
    const stage = join(root, 'out/pc-staging/layouts/seoul_' + tx + '_' + tz);
    const layout = toEditor(rows, tx, tz), models = {};
    const { assets } = read('out/pc/catalog.json');
    for (const id of new Set(layout.instances.map(i => i.asset))) {
      if (!Object.hasOwn(assets, id)) throw Error('missing model ' + id);
      const { tier: selected, bytes } = resolveAsset(assets[id], tier);
      models[id] = { selected, source: assets[id][selected], file: id + '.glb' };
      write(join(stage, models[id].file), bytes);
    }
    write(join(stage, 'models.json'), JSON.stringify({ reviewRequired: true, models }, null, 2) + '\n');
    write(join(stage, 'layout.json'), JSON.stringify(layout, null, 2) + '\n');
    console.log(rows.length, 'placements,', Object.keys(models).length, 'shared models,', stage);
  } else {
    const result = fromEditor(rows, tx, tz, JSON.parse(readFileSync(0, 'utf8')));
    write(join(root, 'out/web-staging', file), JSON.stringify(result) + '\n');
    console.log(result.length, 'placements staged for review in out/web-staging/' + file);
  }
}
