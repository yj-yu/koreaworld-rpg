import { SEOUL_ORIGIN } from './districts.js';
import { decodeEraTable } from './building-era.js';

// 'RST2'(빌드가 dist에서 바꿈, scripts/pack-chunks-v2.mjs): 항목 머리 4바이트를 바이트 자리끼리, 점은 앞 점과의 차이(zigzag LEB128). 'RSTR' 배치로 되돌린다
const rst1 = ab => {
  const dv = new DataView(ab), s = new Uint8Array(ab);
  if (ab.byteLength < 12 || dv.getUint32(0, true) !== 0x32545352) return ab;
  const n = dv.getUint32(4, true), tl = dv.getUint32(8 + 4 * n, true); let np = 0;
  for (let i = 0; i < n; i++) np += s[8 + 2 * n + i] | s[8 + 3 * n + i] << 8;
  const out = new DataView(new ArrayBuffer(8 + 4 * n + 10 * np + tl)), u = new Uint8Array(out.buffer);
  out.setUint32(0, 0x52545352, true); out.setUint32(4, n, true);
  let o = 8, q = 12 + 4 * n + tl, px = 0, pz = 0, py = 0;
  const rd = () => { let v = 0, m = 1, b; do { b = s[q++]; v += (b & 127) * m; m *= 128; } while (b & 128); return v % 2 ? -(v + 1) / 2 : v / 2; };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) u[o + k] = s[8 + k * n + i];
    const m = u[o + 2] | u[o + 3] << 8; o += 4;
    let x = px, z = pz, y = py;
    for (let k = 0; k < m; k++, o += 10) { x += rd(); z += rd(); y += rd(); out.setInt32(o, x, true); out.setInt32(o + 4, z, true); out.setInt16(o + 8, y, true); if (!k) { px = x; pz = z; py = y; } }
  }
  u.set(s.subarray(12 + 4 * n, 12 + 4 * n + tl), o);
  return out.buffer;
};

export function loadWorkerData(assetUrl) {
  const fetchWorkerJson = path => fetch(assetUrl(path)).then(r => r.ok ? r.json() : null).catch(() => null);
  return Promise.all([
    fetchWorkerJson('data/building-colors.json'),
    fetchWorkerJson('data/landmark-tree-clear.json'),
    fetchWorkerJson('data/worker-tables.json'),
    fetchWorkerJson('data/community.json'),
    fetch(assetUrl('data/road-structures.bin')).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && rst1(b)).catch(() => null),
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
