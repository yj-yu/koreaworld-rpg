import { TOUR_KM } from '../../public/journey/tour-core.js';

export const distance = (a,b,x,y) => Math.hypot((x-a)*111,(y-b)*111*Math.cos(a*Math.PI/180));

// Tour-only anchors. Keep the original region radii and save IDs.
// Ulleung's mean is at sea. Inje's peak
// is replaced by its town center from data/gov/korea-sigungu-2025.json.
const towns = {
  '강원 인제군': [38.0675,128.1769],
};
export const center = c => towns[c.id] ?? (c.id === '경북 울릉군' ? c.regions[0].slice(0,2) : [c.lat,c.lon]);
export function inside(c,lat,lon) {
  const regions = towns[c.id] ? [[...towns[c.id],c.regions[0][2]]] : c.regions;
  return distance(...center(c),lat,lon) <= TOUR_KM && regions.some(([a,b,r]) => distance(a,b,lat,lon) <= r);
}
