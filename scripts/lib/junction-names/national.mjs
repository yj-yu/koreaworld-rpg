// Additional labels occupy existing tiles only. Coordinates remain those
// of the national survey even if the local signal is slightly off-centre.
import { readFileSync } from 'node:fs';
import { REGIONAL_TAIL, romanizeJunction } from '../junction-roman.mjs';
import { decodeTile, encodeTile, tileOf, LONGEST_EN } from '../../../public/traffic-ext/junction-names/codec.js';
import { isolated, nearby } from './catalog.mjs';

export const release = new URL('../../../data/roads/national-junctions.json', import.meta.url);
export const directory = new URL('../../../public/data/junction-names/', import.meta.url);
export const read = file => JSON.parse(readFileSync(file, 'utf8'));
export const line = value => JSON.stringify(value) + '\n';

export function english(ko) {
  const en = romanizeJunction(ko, REGIONAL_TAIL);
  return en.length <= LONGEST_EN && /^[\x20-\x7e]+$/.test(en) ? en : '';
}

const key = r => [r.x, r.z, r.ko].join(',');
const pack = r => tileOf(r.x, r.z);

export function shipped() {
  const index = read(new URL('index.json', directory));
  const tiles = new Map(index.tiles.map(id => {
    const data = read(new URL(id + '.json', directory));
    return [id, decodeTile(id, data).map(([ko, en, x, z]) => ({ ko, en, x, z }))];
  }));
  return { index, tiles };
}

export function strip(tiles, rows) {
  const keys = new Set(rows.map(key));
  for (const [id, list] of tiles) {
    tiles.set(id, list.filter(r => {
      if (!keys.delete(key(r))) return true;
      if (r.en !== english(r.ko)) throw Error('Changed plate spelling ' + r.ko);
      return false;
    }));
  }
  if (keys.size) throw Error('Missing published junctions');
}

export function metadata(rows) {
  return {
    source: 'MOLIT, data.go.kr 15025526', version: '2026-12-17',
    license: '이용허락범위 제한 없음', names: rows.length
  };
}

function withinBudget(id, tile, extra) {
  const previous = Buffer.byteLength(line(encodeTile(id, tile)));
  const after = Buffer.byteLength(line(encodeTile(id, [...tile, ...extra])));
  return after - previous <= 1792 && after < 28000;
}

// With a 650 m display radius a player could see two plates with the
// same wording even when they lie well outside the 150 m source merge.
// Preserve both old placements if present. Never choose between two new
// contenders by insertion order.
export function sameDisplay(prior, rows) {
  const clean = ko => ko.replaceAll(' ', '');
  const byTitle = new Map();
  for (const r of [...prior, ...rows]) {
    const title = clean(r.ko);
    if (!byTitle.has(title)) byTitle.set(title, []);
    byTitle.get(title).push(r);
  }
  return r => byTitle.get(clean(r.ko))?.some(other => other !== r &&
    Math.hypot(other.x - r.x, other.z - r.z) <= 1450);
}

export function insert(tiles, rows, select = false) {
  const ambiguous = sameDisplay([...tiles.values()].flat(), rows);
  const known = nearby([...tiles.values()].flat().map(r => ({
    ko: r.ko, x: Math.round(r.x), z: Math.round(r.z)
  })));
  const other = nearby(rows);
  const extras = new Map(), kept = [];
  let total = 0;
  for (const r of rows) {
    if (ambiguous(r)) {
      if (select) continue;
      throw Error('Ambiguous junction in view ' + key(r));
    }
    const id = pack(r), tile = tiles.get(id);
    if (!tile?.length || !isolated(r, known) || !isolated(r, other)) {
      throw Error('Review nearby junction ' + key(r));
    }
    const en = english(r.ko), next = { ko: r.ko, x: r.x, z: r.z, en };
    const group = extras.get(id) ?? [];
    const bytes = Buffer.byteLength(line(encodeTile(id, [next])[0]));
    if (!en || total + bytes > 192000 || group.length >= 32 || !withinBudget(id, tile, [...group, next])) {
      if (select) continue;
      throw Error('Review tile budget for ' + id);
    }
    total += bytes;
    group.push(next);
    extras.set(id, group);
    kept.push(r);
  }
  for (const [id, group] of extras) tiles.get(id).push(...group);
  return kept;
}

export function restoreNational(tiles) {
  const rows = read(release);
  insert(tiles, rows);
  return metadata(rows);
}
