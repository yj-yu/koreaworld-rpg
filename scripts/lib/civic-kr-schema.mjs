// Shape checks for public/data/civic-kr (index.json and t_{gx}_{gz}.json). Each returns a list of problems, empty when valid.
import { KINDS, TILE } from '../../public/lib/civic-kr-core.js';

const int = v => Number.isInteger(v);

export function tileProblems(key, t) {
  const out = [];
  if (!/^-?\d+_-?\d+$/.test(key)) out.push(`bad key ${key}`);
  if (!t || typeof t !== 'object' || Array.isArray(t)) return [...out, `${key}: not an object`];
  const kinds = Object.keys(t);
  if (!kinds.length) out.push(`${key}: empty tile`);
  if (kinds.some(k => !KINDS.includes(k))) out.push(`${key}: unknown kind`);
  if (kinds.join() !== KINDS.filter(k => k in t).join()) out.push(`${key}: kinds out of order`);
  for (const k of kinds) {
    const a = t[k];
    if (!Array.isArray(a) || !a.length || a.length % 2) { out.push(`${key}.${k}: not a list of pairs`); continue; }
    if (!a.every(v => int(v) && v >= 0 && v < TILE)) out.push(`${key}.${k}: coordinate outside the tile`);
  }
  return out;
}

export const tileCount = t => Object.values(t).reduce((n, a) => n + a.length / 2, 0);

export function indexProblems(ix) {
  const out = [], need = ['source', 'license', 'release', 'fetched', 'note', 'estimated', 'tile', 'kinds', 'tiles', 'sido', 'sidoMethod'];
  for (const k of need) if (!(k in (ix || {}))) out.push(`index: missing ${k}`);
  if (out.length) return out;
  if (ix.tile !== TILE) out.push('index: tile size');
  if (ix.kinds.join() !== KINDS.join()) out.push('index: kinds');
  if (!/CDLA-Permissive-2\.0/.test(ix.license) || !/ODbL/.test(ix.license)) out.push('index: license must name CDLA-Permissive-2.0 and ODbL');
  if (!/^\d{4}-\d{2}-\d{2}/.test(ix.release) || !/^\d{4}-\d{2}-\d{2}T/.test(ix.fetched)) out.push('index: release or fetched');
  if (!Array.isArray(ix.estimated) || !ix.estimated.length) out.push('index: estimated must list what is inferred');
  for (const [k, n] of Object.entries(ix.tiles)) if (!/^-?\d+_-?\d+$/.test(k) || !int(n) || n < 1) out.push(`index.tiles ${k}`);
  for (const [s, row] of Object.entries(ix.sido)) if (!Array.isArray(row) || row.length !== KINDS.length || !row.every(v => int(v) && v >= 0)) out.push(`index.sido ${s}`);
  return out;
}
