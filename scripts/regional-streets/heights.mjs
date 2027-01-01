#!/usr/bin/env node
// Heights of ordinary buildings outside Seoul that are far from the storeys seen in the street:
// data/<place>/heights.json -> public/korea/m_*.bin. Only the height byte changes, so building numbers stay as they are.
//   node scripts/regional-streets/heights.mjs PLACE            writes
//   node scripts/regional-streets/heights.mjs PLACE --check    fails when a tile is behind the list
// A record { at: [x, z], n, was, to, storeys, source } is found by the middle of its corners and must still hold the old or the new height.
import fs from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { CHUNK, SKRB_MAGIC, decodeSlotRecords, encodeH8 } from '../patch-korea-buildings-overture.mjs';

const at = path => new URL('../../' + path, import.meta.url);
/** Applies the list of a place. Returns { rows, open }: how many records there are and how many were still to apply. */
export function heights(place, { check = false } = {}) {
  const { records } = JSON.parse(fs.readFileSync(at(`data/${place}/heights.json`))), tiles = new Map(); let open = 0;
  for (const fix of records) {
    const [tx, tz] = fix.at.map(v => Math.floor(v / CHUNK)), key = `${tx >> 5}_${tz >> 5}`, file = at(`public/korea/m_${key}.bin`);
    if (!tiles.has(key)) { const raw = inflateRawSync(fs.readFileSync(file)); if (raw.readUInt32LE(0) !== SKRB_MAGIC) throw new Error('Not a building tile: ' + key); tiles.set(key, { file, raw, slots: new Map() }); }
    const t = tiles.get(key); let best = null;
    // a building whose middle lies beyond the border of its chunk belongs to the neighbour's list
    for (let sx = tx - 1; sx <= tx + 1; sx++) for (let sz = tz - 1; sz <= tz + 1; sz++) {
      if (sx >> 5 !== tx >> 5 || sz >> 5 !== tz >> 5) continue;
      const slot = (sz & 31) * 32 + (sx & 31), from = t.raw.readUInt32LE(4 + slot * 4), to = t.raw.readUInt32LE(8 + slot * 4);
      if (to <= from + 2) continue;
      if (!t.slots.has(slot)) { let pos = from + 2; t.slots.set(slot, decodeSlotRecords(t.raw, from, to, sx, sz).recs.map(r => { const o = { x: r.cx, z: r.cz, h8: pos + 2 }; pos += r.bytes.length; return o; })); }
      for (const r of t.slots.get(slot)) { const d = Math.hypot(r.x - fix.at[0], r.z - fix.at[1]); if (!best || d < best.d) best = { ...r, d }; }
    }
    if (!best || best.d > 1.5) throw new Error(`${fix.n}: no building at ${fix.at} any more`);
    const now = t.raw[best.h8], next = encodeH8(fix.to);
    if (now === next) continue;
    if (now !== encodeH8(fix.was)) throw new Error(`${fix.n} at ${fix.at}: height byte ${now}, neither the old nor the new height`);
    t.raw[best.h8] = next; t.dirty = true; open++;
  }
  if (!check) for (const t of tiles.values()) if (t.dirty) fs.writeFileSync(t.file, deflateRawSync(t.raw, { level: 9 }));
  return { rows: records.length, open };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [place, mode] = process.argv.slice(2), r = heights(place, { check: mode === '--check' });
  console.log(`${place}: ${r.rows} heights, ${r.open} ${mode === '--check' ? 'still to apply' : 'written'}`);
  if (mode === '--check' && r.open) process.exit(1);
}
