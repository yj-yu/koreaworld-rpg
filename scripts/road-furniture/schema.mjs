// What data/road-furniture/points.json must look like: a list of problems, empty when it is fine.
import { KINDS, inSeoul } from '../../public/props-ext/road-furniture-core.js';

const VALUE = { stop: v => v === 0 || v === 1, bar: v => v >= 15 && v <= 60, entrance: v => v >= 0 && v <= 2, hump: v => v === 0 };

export function pointProblems(d) {
  const out = [], total = L => KINDS.map(k => L[k]?.length || 0).join();
  if (d.license !== 'ODbL-1.0' || !/OpenStreetMap/.test(d.source) || !Date.parse(d.osmBase)) out.push('source, licence or date missing');
  if (d.kinds?.join() !== KINDS.join()) out.push('kinds differ from the tile format');
  if (d.kept?.join() !== total(d.points)) out.push(`kept ${d.kept} but ${total(d.points)} rows`);
  const sum = KINDS.map((_, i) => Object.values(d.sido || {}).reduce((s, r) => s + r[i], 0)).join();
  if (sum !== d.kept?.join()) out.push(`the provinces add up to ${sum}`);
  KINDS.forEach((k, i) => { const l = d.lost?.[k]; if (d.mapped?.[i] !== d.kept?.[i] + l?.street + l?.twin) out.push(`${k}: mapped is not kept and lost`); });
  for (const k of KINDS) for (const r of d.points[k] || []) {
    if (r.length !== 3 || !r.slice(0, 2).every(Number.isFinite) || !Number.isInteger(r[2]) || !VALUE[k](r[2])) out.push(`${k}: bad row ${JSON.stringify(r)}`);
    else if (inSeoul(r[0], r[1])) out.push(`${k}: ${r} is inside the Seoul tables`);
  }
  return out;
}
