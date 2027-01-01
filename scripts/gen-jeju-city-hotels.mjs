// Two Jeju City hotels in separate streaming ranges. Floor counts,
// source photos and plan estimates in audit/regional-landmarks/jeju-city.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { xzToLatLon } from './lib/leveled-kit.mjs';
import { finishSite } from './lib/modern-kit.mjs';
import { maison } from './lib/jeju-city/maison-glad.mjs';
import { lotte } from './lib/jeju-city/city-hotel.mjs';

const path = 'public/data/landmarks-meta.json';
const catalog = JSON.parse(readFileSync(path, 'utf8'));
const selected = new Set(process.argv.slice(2));
const all = !selected.size;
for (const build of [lotte, maison]) {
  const { L, site } = build();
  if (!all && !selected.delete(site.id)) continue;
  const [lat, lon] = xzToLatLon(site.x, site.z);
  await finishSite(L.b, {
    ...site, lat, lon, gu: '제주 제주시', enGu: 'Jeju City, Jeju',
    groundsByOutline: true, preserveRelief: true, night: 1.07,
    notes: 'Original geometry and glass by scripts/gen-jeju-city-hotels.mjs. ' +
      'Plans adapted from KR and OpenStreetMap contributors (ODbL). ' + site.notes +
      ' Sources in audit/regional-landmarks/jeju-city.md.',
  }, L);
  catalog.skyline.walls[site.id] = site.walls;
}
if (selected.size) throw Error('Unknown Jeju hotel ' + [...selected].join(', '));
writeFileSync(path, JSON.stringify(catalog, (_, n) => Object.is(n, -0) ? '__NEG_ZERO__' : n)
  .replaceAll('"__NEG_ZERO__"', '-0'));
