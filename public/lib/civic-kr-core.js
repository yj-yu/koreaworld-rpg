// Public service points outside Seoul (public/data/civic-kr, scripts/bake-civic-kr.mjs): pure helpers, no DOM, no three.
// Source: Overture Maps places, kinds decided from the Korean name ending at fetch time (scripts/fetch-overture-korea-services.py).
// The source keeps neither the name nor the school level, so nothing here tells an elementary school from a high school.
export const TILE = 16000;
export const KINDS = ['school', 'hospital', 'dong_office', 'library', 'health_center', 'police', 'fire', 'police_hq', 'gu_office'];

export const tileKey = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);

// keys of the tiles a circle touches
export function tilesAround(x, z, r) {
  const out = [];
  for (let gx = Math.floor((x - r) / TILE); gx <= Math.floor((x + r) / TILE); gx++) for (let gz = Math.floor((z - r) / TILE); gz <= Math.floor((z + r) / TILE); gz++) out.push(gx + '_' + gz);
  return out;
}

// tile JSON { kind: [dx, dz, ...] } -> { kind: Int32Array [x, z, ...] } in world metres
export function decodeTile(key, json) {
  const [gx, gz] = key.split('_').map(Number), out = {};
  for (const k of KINDS) {
    const a = json?.[k];
    if (!Array.isArray(a) || a.length % 2) continue;
    const w = out[k] = new Int32Array(a.length);
    for (let i = 0; i < a.length; i += 2) { w[i] = gx * TILE + a[i]; w[i + 1] = gz * TILE + a[i + 1]; }
  }
  return out;
}

// nearest point of one kind within max metres over decoded tiles: { x, z, d } or null
export function nearest(decoded, kind, x, z, max = Infinity) {
  let best = null, bd = max;
  for (const t of decoded) {
    const a = t?.[kind];
    if (!a) continue;
    for (let i = 0; i < a.length; i += 2) { const d = Math.hypot(a[i] - x, a[i + 1] - z); if (d <= bd) { bd = d; best = { x: a[i], z: a[i + 1], d }; } }
  }
  return best;
}

// nearest point of any of several kinds: { x, z, d, kind } or null (at the same distance the kind named first wins)
export function nearestAny(decoded, kinds, x, z, max = Infinity) {
  let best = null;
  for (const kind of kinds) { const p = nearest(decoded, kind, x, z, best ? best.d : max); if (p && (!best || p.d < best.d)) best = { ...p, kind }; }
  return best;
}

// Forecourt candidates for public/props/civic-sites.js: [x, z, office 1|0, word index of its WORDS] for one 500 m chunk.
// The word on the stone sign is an estimate, because the source has no name: 행정복지센터 (7), the name eup, myeon and dong offices
// were given in the renaming that began in 2016 (some still say 주민센터), and 병원 (11), the general word. Kinds whose word cannot be told from the kind alone
// (시청, 군청 or 구청; 보건소, 보건지소 or 보건진료소) are left out.
export const SITE_WORD = { dong_office: [1, 7], hospital: [0, 11] };
export function siteRows(decoded, tx, tz) {
  const out = [];
  for (const [kind, [office, word]] of Object.entries(SITE_WORD)) {
    const a = decoded?.[kind];
    if (!a) continue;
    for (let i = 0; i < a.length; i += 2) if (Math.floor(a[i] / 500) === tx && Math.floor(a[i + 1] / 500) === tz) out.push([a[i], a[i + 1], office, word]);
  }
  return out;
}
