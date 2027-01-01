import { pairs, signature } from './round-pairs.js';

export function deliveryCount(region) {
  return region.count+pairs[region.id][2].length/2;
}

function stale() {
  globalThis.dispatchEvent?.(new Event('koop:skew'));
  throw Error('Village mail rounds are out of date');
}

export function rounds(region,rows,district,id) {
  const [expected,local,codes] = pairs[region.id];
  const sorted = rows.slice().sort((a,b)=>a.id<b.id?-1:1);
  if (signature(sorted)!==expected) stale();
  const towns = new Map();
  for (const d of region.districts) towns.set(d.id,d);
  const result = [];
  for (let i=0; i<codes.length; i+=2) {
    const a = sorted[codes[i]], b = sorted[codes[i+1]];
    const cross = i>=local*2;
    if (!a || !b || a===b || cross!==(a.district!==b.district)) stale();
    if (district && a.district!==district.id) continue;
    const key = a.id+b.id.slice(-12);
    if (id && key!==id) continue;
    const town = district || towns.get(a.district);
    const other = cross && towns.get(b.district);
    const first = a.stops[2], second = b.stops[2];
    result.push({
      id:key, district:a.district,
      name:town.name+(cross?' ↔ '+other.name:'')+' 순환 배달, '+first[0]+' → '+second[0],
      en:town.en+(cross?' ↔ '+other.en:'')+' mail round, '+first[1]+' → '+second[1],
      stops:[a.stops[0],a.stops[1],a.stops[2],b.stops[0],b.stops[1],b.stops[2],a.stops[0]],
      round:true, secondDistrict:b.district
    });
    if (id) break;
  }
  return result;
}
