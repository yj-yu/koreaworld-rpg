// Reads the per-province files of the pinned upstream (raw/parking-standard/*.json.gz) into checked rows.
// Nothing is invented here: a field the source leaves empty stays empty (-1 in a rate, a day type left out of the hours), and a row
// that cannot be placed (no coordinates, outside the game's outline of South Korea, no bays, broken fields) is dropped and counted by reason.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { korea, xz } from '../lib/korea-cells.mjs';
import { KINDS, FEES } from '../../public/traffic-ext/parking-lots-tile.js';
import { RAW, PROVINCES } from './upstream.mjs';

const DAYS = ['wd', 'sat', 'hol'], RATE = ['baseMin', 'baseWon', 'addMin', 'addWon', 'dayWon', 'monthWon'];
const minutes = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); if (!m || +m[1] > 23 || +m[2] > 59) return NaN; return +m[1] * 60 + +m[2]; };

/** hours of the source ({ wd: ['09:00', '18:00'], ... }) as 0 (open all day, every kind of day) or six minutes, -1 = not operated */
export function hoursOf(h) {
  const out = [];
  for (const d of DAYS) {
    if (!h?.[d]) { out.push(-1, -1); continue; }
    const o = minutes(h[d][0]), c = minutes(h[d][1]);
    if (Number.isNaN(o) || Number.isNaN(c)) return null;
    out.push(o, c);
  }
  if (out.every(m => m < 0)) return null;
  return [0, 2, 4].every(i => out[i] >= 0 && (out[i] === out[i + 1] || out[i] <= 1 && out[i + 1] >= 1439)) ? 0 : out;
}
/** the tariff fields the tile keeps, -1 where the source has none; 0 when the lot states no tariff at all */
export function rateOf(r) {
  if (!r) return 0;
  const out = RATE.map(k => (Number.isInteger(r[k]) && r[k] > 0 && r[k] <= 1e6 ? r[k] : -1));
  return out.some(v => v >= 0) ? out : 0;
}

/** one source row as a checked record, or a reason (string) it cannot be used */
export function parseLot(r) {
  if (typeof r.lat !== 'number' || typeof r.lng !== 'number') return 'no coordinates';
  if (!(r.lat > 33 && r.lat < 38.7 && r.lng > 124.5 && r.lng < 131) || !korea(r.lng, r.lat)) return 'outside the map';
  if (!Number.isInteger(r.spots) || r.spots < 1 || r.spots > 20000) return 'no bay count';
  // the one change to a name: the middle dot and long dashes this repository bans become a comma and a hyphen (16 names)
  const name = typeof r.name === 'string' ? r.name.replace(/\s*\u00b7\s*/g, ', ').replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim() : '';
  if (!name) return 'no name';
  if (!KINDS.includes(r.type) || !FEES.includes(r.fee) || !['public', 'private'].includes(r.div)) return 'unknown category';
  const hours = hoursOf(r.hours); if (hours === null) return 'broken hours';
  const [x, z] = xz(r.lng, r.lat);
  // a free lot carries no tariff; the source has none for them either
  return { id: r.id, name, div: r.div, type: r.type, fee: r.fee, spots: r.spots, lat: r.lat, lng: r.lng, x, z, hours, rate: r.fee === 'free' ? 0 : rateOf(r.rate) };
}

/** every usable lot of the pinned files, in a stable order, with the dropped rows counted by reason */
export function readLots(dir = RAW) {
  const lots = [], dropped = {}, seen = new Set(), at = new Map();
  let rows = 0;
  for (const code of PROVINCES) {
    for (const r of JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, `${code}.json.gz`))).toString('utf8')).lots) {
      rows++;
      let L = parseLot(r);
      // the source repeats some rows outright (same id, name and point)
      const key = typeof L === 'string' ? '' : `${L.id}|${L.name}|${L.lat}|${L.lng}`;
      if (typeof L !== 'string' && seen.has(key)) L = 'repeated row';
      if (typeof L === 'string') { dropped[L] = (dropped[L] || 0) + 1; continue; }
      seen.add(key); L.province = code; lots.push(L);
      const p = `${L.lat},${L.lng}`; at.set(p, (at.get(p) || 0) + 1);
    }
  }
  // several different lots on one point: the point is a shared address, not each lot's own place
  for (const L of lots) L.shared = at.get(`${L.lat},${L.lng}`) > 1;
  lots.sort((a, b) => a.x - b.x || a.z - b.z || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return { lots, dropped, rows, pin: JSON.parse(fs.readFileSync(path.join(dir, 'pin.json'), 'utf8')) };
}
