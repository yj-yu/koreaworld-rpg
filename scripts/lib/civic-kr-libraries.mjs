import { publicSites, sameDistrict } from './public-libraries.mjs';
import { serviceGaps } from './civic-kr-gaps.mjs';

// Overture only supplies approximate facility positions. Treat even an
// ambiguous match in the surrounding 500 m as already served.
export const LIBRARY_GAP_M = 500;

export function libraryGaps(points, areas, outsideSeoul) {
  const sites = [];
  for (const [name, locations] of publicSites()) {
    if (/폐관|휴관|사립|군부대|병영|교도소|교회|성당|아파트|출입제한/.test(name)) continue;
    for (const { x, z, province, district } of locations) {
      const area = areas.names[areas.at(Math.round(x), Math.round(z))];
      if (area && sameDistrict(area, province, district)) sites.push({ x, z });
    }
  }
  return serviceGaps(points, sites, outsideSeoul, LIBRARY_GAP_M, 'library');
}
