import { pairs } from './round-pairs.js';

export function deliveryCount(region) {
  return region.count+pairs[region.id].length/8;
}

// A short code only joins rows inside the checked pack. A saved route
// carries both complete stop-sequence IDs, never just their abbreviations.
export function rounds(region,rows,district,id) {
  const lookup = new Map();
  for (const row of rows) lookup.set(row.id.slice(-9,-5),row);
  const codes = pairs[region.id];
  const result = [];
  for (let i=0; i<codes.length; i+=8) {
    const a = lookup.get(codes.slice(i,i+4));
    const b = lookup.get(codes.slice(i+4,i+8));
    if (lookup.size!==rows.length || !a || !b || a.district!==b.district || a===b) {
      globalThis.dispatchEvent?.(new Event('koop:skew'));
      throw Error('Village mail rounds are out of date');
    }
    if (district && a.district!==district.id) continue;
    const key = a.id+b.id.slice(-12);
    if (id && key!==id) continue;
    const town = district || region.districts.find(d=>d.id===a.district);
    const first = a.stops[2], second = b.stops[2];
    result.push({
      id:key, district:a.district,
      name:town.name+' 순환 배달, '+first[0]+' → '+second[0],
      en:town.en+' mail round, '+first[1]+' → '+second[1],
      stops:[...a.stops,...b.stops,a.stops[0]],
      round:true
    });
    if (id) break;
  }
  return result;
}
