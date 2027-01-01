import { decodeRoadStructures } from '../public/lib/road-structures.js';
import { SEOUL_ORIGIN } from './districts.js';
import { startBuffer, startJson } from './steady-fetch.js';
import { decodeEraTable } from './building-era.js';
import { CHUNK_SIZE, chunkKey } from './chunk-format.js';

// The main thread still needs ski flags for ground effects. Workers only
// test circles, so clone doubles instead of thousands of individual rows.
// Keep the buffer reusable: another worker may start after the first pair.
export function packTreeClear(rows) {
  if (!Array.isArray(rows)) return rows;
  const packed = new Float64Array(rows.length * 3);
  for (let i = 0; i < rows.length; i++) {
    const c = rows[i];
    packed[3 * i] = c[0];
    packed[3 * i + 1] = c[1];
    packed[3 * i + 2] = c[2];
  }
  return packed;
}

// A contributed sign can refer to a shop already in the register.
// Use the same 16 m storefront search as planSignsGen. Keep surveyed
// positions and headings, and keep branches at other addresses.
export function shopRows(community, rows) {
  if (!community?.length) return rows;
  if (!rows?.length) return community;
  const extra = community.filter(([x, z, , , name]) =>
    !rows.some(r => r[4] === name && (r[0] - x) ** 2 + (r[1] - z) ** 2 <= 16 ** 2));
  return extra.length ? [...extra, ...rows] : rows;
}

export function loadWorkerData(assetUrl) {
  const fetchWorkerJson = path => startJson(assetUrl(path)).catch(() => null);
  return Promise.all([
    fetchWorkerJson('data/building-colors.json'),
    fetchWorkerJson('data/landmark-tree-clear.json'),
    fetchWorkerJson('data/worker-tables.json'),
    fetchWorkerJson('data/community.json'),
    startBuffer(assetUrl('data/road-structures.bin')).then(decodeRoadStructures).catch(() => null),
    // 준공연도 연대,구조 사이드카(src/building-era.js, scripts/bake-building-eras.mjs). 없으면 null → 용도별 팔레트
    typeof __HAS_BUILDING_ERA__ !== 'undefined' && __HAS_BUILDING_ERA__
      ? startBuffer(assetUrl('data/bldg-era.bin')).catch(() => null)
      : null,
  ]).then(([bc, tc, tables, cm, structs, bldgEra]) => {
    const hex = s => (typeof s === 'string' && s.length === 7 ? [1, 3, 5].map(o => Math.pow(parseInt(s.slice(o, o + 2), 16) / 255, 2.2)) : null);
    const sm = { panel: 1, stone: 2, brick: 3, glass: 4 }, dm = { crown: 1, band: 2, fins: 4, sign: 8 };
    // Window pattern of a registered building: the tens of the cladding code read by the wall shader and facade-relief.js.
    const wm = { bays: 1, punched: 2, ribbon: 3, balcony: 4, grid: 6, panel: 7, piers: 8, frames: 9, columns: 10, stripe: 11 };
    const signFaces = new Map();
    const toRow = (b, community) => {
      const x = (b.lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, z = (SEOUL_ORIGIN.lat - b.lat) * SEOUL_ORIGIN.kz;
      if (community?.some(c => (c[0] - x) ** 2 + (c[1] - z) ** 2 < 64)) return null;
      const wc = hex(b.wall) || [.7, .7, .68], rc = hex(b.roof) || [-1, 0, 0], ac = hex(b.accent) || wc.map(v => v * .42);
      let m = 0; for (const t of (b.detail || [])) m |= dm[t] || 0; const rad = b.r || 18;
      // Keep the 14-number worker row. Low four bits are the existing flags,
      // then 8 each for floors and bay decimetres, then a 12-bit frontage ID.
      if (Number.isInteger(b.floors) && b.floors > 0 && b.floors < 256) m |= b.floors << 4;
      if (b.bayWidth >= .5 && b.bayWidth <= 25) m |= Math.round(b.bayWidth * 10) << 12;
      if (community && b.frontage) m |= b.frontage << 20;
      // Existing tenant, floor, outward bearing, share of wall, height (m),
      // panel, lettering, optional position along the edge and physical storey on a surveyed shop wall. Keep these on the client, out of worker messages.
      if (community && b.signFaces) {
        const key = chunkKey(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE));
        if (!signFaces.has(key)) signFaces.set(key, []);
        for (const [name, floor, bearing, share, height, bg, fg, along, level] of b.signFaces) {
          const a = bearing * Math.PI / 180;
          const row = [x, z, name, floor, Math.sin(a), -Math.cos(a), share, height, b.floors, [bg, fg], along];
          if (Number.isInteger(level) && level >= 1 && level < b.floors && Math.min(level, 3) === floor) row.push(level);
          signFaces.get(key).push(row);
        }
      }
      return [x, z, rad * rad, ...wc, ...rc, ...ac, (sm[b.style] || 1) + (b.style === 'glass' ? 0 : (wm[b.windows] || 0) / 100), m];
    };
    const cmRows = (Array.isArray(cm?.buildings) ? cm.buildings : []).map(b => toRow(b));
    const baseRows = (Array.isArray(bc?.buildings) ? bc.buildings : []).map(b => toRow(b, cmRows)).filter(Boolean);
    // New apartment estates (scripts/add-estate-walls.mjs): one look for all towers of an estate, each within 3 m of its middle.
    const estateRows = (Array.isArray(bc?.estates) ? bc.estates : []).flatMap(({ wall, dark, windows, at }) => {
      const c = hex(wall), look = { charcoal: 1, bronze: 2, navy: 3 }[dark] + wm[windows] / 100, rows = [];
      for (let i = 0; i < at.length; i += 2) rows.push([at[i], at[i + 1], 9, ...c, -1, 0, 0, ...c, look, 0]);
      return rows;
    });
    const bldgColors = [...cmRows, ...baseRows, ...estateRows];
    const treeClear = (Array.isArray(tc?.circles) ? tc.circles : []).map(([la, lo, r, run]) => [(lo - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, (SEOUL_ORIGIN.lat - la) * SEOUL_ORIGIN.kz, r * r, run]);
    const commSigns = new Map();
    for (const s of (Array.isArray(cm?.signs) ? cm.signs : [])) {
      const wx = Math.round((s[2] - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx * 10) * .1, wz = Math.round((SEOUL_ORIGIN.lat - s[1]) * SEOUL_ORIGIN.kz * 10) * .1;
      const ck = chunkKey(Math.floor(wx / CHUNK_SIZE), Math.floor(wz / CHUNK_SIZE));
      let arr = commSigns.get(ck); if (!arr) commSigns.set(ck, arr = []);
      arr.push([wx, wz, 0, s[3] ?? 0, s[4]]);
    }
    return { bldgColors, signFaces, treeClear, tables: Array.isArray(tables) ? tables : null, community: cm && typeof cm === 'object' ? cm : null, commSigns, structs, bldgEra: bldgEra && decodeEraTable(bldgEra) };
  });
}
