// Run node scripts/regional-landmarks/register-bespoke.mjs afterwards.
import { readFileSync, writeFileSync } from 'node:fs';
import { xzToLatLon } from './lib/heritage-park-kit.mjs';
import { finishSite } from './lib/modern-kit.mjs';
import { hotels, farHotel } from './lib/songdo/hotel-sites.mjs';
import { glazing } from './lib/songdo/windows.mjs';
import { sheraton } from './lib/songdo/sheraton.mjs';
import { holiday } from './lib/songdo/holiday-inn.mjs';
import { lake } from './lib/songdo/central-park-hotel.mjs';
import { bridge } from './lib/songdo/bridge-hotel.mjs';

const build = { sheraton, holiday, lake, bridge };
const path = 'public/data/landmarks-meta.json';
const catalog = JSON.parse(readFileSync(path));
// Keep the upper floors visible when the skyline replaces the mesh.
const windows = { sheraton: [9, 10], holiday: [1], lake: [2, 10, 2], bridge: [1, 10, 0] };
const selected = new Set(process.argv.slice(2));
const all = !selected.size;
for (const site of hotels) {
  const { id, type, x, z, rows, name, en, ry, top, plan, trees } = site;
  if (!all && !selected.delete(id)) continue;
  const [lat, lon] = xzToLatLon(x, z);
  const L = glazing({ type, rows, seed: x });
  const coll = build[type](L, site);
  await finishSite(L.b, {
    id, name, en, gu: '인천 연수구', enGu: 'Yeonsu-gu, Incheon', lat, lon, ry,
    h: top, coll, footprint: plan, demY: 2.6, groundsByOutline: true, preserveRelief: true,
    treeCircles: trees, near: 1570, night: 1.12, farShapes: farHotel(site),
    notes: 'Original model and generated glass by scripts/gen-songdo-hotels.mjs. ' +
      'KR outlines from OpenStreetMap contributors (ODbL). Facades and lighting estimated. ' + site.notes,
  }, L);
  catalog.skyline.walls[id] = windows[type];
}
if (selected.size) throw Error('Unknown hotel ' + [...selected].join(', '));
writeFileSync(path, JSON.stringify(catalog, (_, n) => Object.is(n, -0) ? '__NEG_ZERO__' : n)
  .replaceAll('"__NEG_ZERO__"', '-0'));
