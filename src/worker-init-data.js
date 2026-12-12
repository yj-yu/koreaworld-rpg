import { SEOUL_ORIGIN } from './districts.js';
import { decodeEraTable } from './building-era.js';

export function loadWorkerData(assetUrl) {
  const fetchWorkerJson = path => fetch(assetUrl(path)).then(r => r.ok ? r.json() : null).catch(() => null);
  return Promise.all([
    fetchWorkerJson('data/building-colors.json'),
    fetchWorkerJson('data/landmark-tree-clear.json'),
    fetchWorkerJson('data/worker-tables.json'),
    fetchWorkerJson('data/community.json'),
    fetch(assetUrl('data/road-structures.bin')).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null),
    // 준공연도 연대,구조 사이드카(src/building-era.js, scripts/bake-building-eras.mjs). 없으면 null → 용도별 팔레트
    typeof __HAS_BUILDING_ERA__ !== 'undefined' && __HAS_BUILDING_ERA__
      ? fetch(assetUrl('data/bldg-era.bin')).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)
      : null,
  ]).then(([bc, tc, tables, cm, structs, bldgEra]) => {
    const hex = s => (typeof s === 'string' && s.length === 7 ? [1, 3, 5].map(o => Math.pow(parseInt(s.slice(o, o + 2), 16) / 255, 2.2)) : null);
    const sm = { panel: 1, stone: 2, brick: 3, glass: 4 }, dm = { crown: 1, band: 2, fins: 4, sign: 8 };
    const toRow = b => {
      const wc = hex(b.wall) || [.7, .7, .68], rc = hex(b.roof) || [-1, 0, 0], ac = hex(b.accent) || wc.map(v => v * .42);
      let m = 0; for (const t of (b.detail || [])) m |= dm[t] || 0; const rad = b.r || 18;
      return [(b.lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, (SEOUL_ORIGIN.lat - b.lat) * SEOUL_ORIGIN.kz, rad * rad, ...wc, ...rc, ...ac, sm[b.style] || 1, m];
    };
    const cmRows = (Array.isArray(cm?.buildings) ? cm.buildings : []).map(toRow);
    const baseRows = (Array.isArray(bc?.buildings) ? bc.buildings : []).map(toRow).filter(r => !cmRows.some(c => (c[0] - r[0]) ** 2 + (c[1] - r[1]) ** 2 < 64));
    const bldgColors = [...cmRows, ...baseRows];
    const treeClear = (Array.isArray(tc?.circles) ? tc.circles : []).map(([la, lo, r]) => [(lo - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, (SEOUL_ORIGIN.lat - la) * SEOUL_ORIGIN.kz, r * r]);
    const commSigns = new Map();
    for (const s of (Array.isArray(cm?.signs) ? cm.signs : [])) {
      const wx = Math.round((s[2] - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx * 10) * .1, wz = Math.round((SEOUL_ORIGIN.lat - s[1]) * SEOUL_ORIGIN.kz * 10) * .1;
      const ck = `${Math.floor(wx / 500)}_${Math.floor(wz / 500)}`;
      let arr = commSigns.get(ck); if (!arr) commSigns.set(ck, arr = []);
      arr.push([wx, wz, 0, s[3] ?? 0, s[4]]);
    }
    return { bldgColors, treeClear, tables: Array.isArray(tables) ? tables : null, community: cm && typeof cm === 'object' ? cm : null, commSigns, structs, bldgEra: bldgEra && decodeEraTable(bldgEra) };
  });
}
