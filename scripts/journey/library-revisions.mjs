// The row numbers belong only to this exact portal snapshot. See READING.md
// for the address and institution checks. A provider code can cover dozens
// of libraries. Never infer a change from a name suffix or a nearby pin.
import { readFileSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';

const digest = '16679eff47dabcbf9794e343ff8ecf167b46ae81c9bf82ba7764dced918fdbcf';
const revisions = [
  [2151,2124,'전남광주 순천시'],
  [216,2115,'전남광주 남구'],
  [219,2132,'전남광주 북구'],
  [217,2123,'전남광주 광산구'],
  [2149,2121,'전남광주 보성군'],
];

const read = file => JSON.parse(readFileSync(new URL('../../data/places/'+file,import.meta.url)));

// Run after publicSites has verified the digest and each candidate has
// passed the map, terrain, district and public-library classification checks.
export function revisedLibraries(candidates) {
  const flags = read('public-libraries.json');
  if (flags.sha256!==digest) throw Error('Review library revisions for the new register');
  const rows = read('portal-regions.json').groups.library.rows;
  function resolve(pin,area) {
    const [name,lat,lon] = rows[pin];
    const [x,z] = xz(lon,lat).map(Math.round);
    const matches = candidates.filter(p=>p.area===area && p.name===name && p.x===x && p.z===z);
    const records = flags.rows.filter(row=>row[0]===pin);
    if (matches.length!==1 || records.length!==1 || records[0][2]!==area.split(' ')[1]) {
      throw Error('Review library map pin '+pin);
    }
    return {site:matches[0],date:records[0][3]};
  }
  const retired = new Set(), current = new Set();
  for (const [before,after,area] of revisions) {
    const old = resolve(before,area), next = resolve(after,area);
    if (old.date>=next.date) throw Error('Review library revision dates in '+area);
    retired.add(old.site);
    current.add(next.site);
  }
  return {retired,current};
}
