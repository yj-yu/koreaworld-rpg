// Everything the game reads for the streets of data/streets/<key>/. How to work: README.md
//   node scripts/streets/build.mjs            walls and the list of areas. Then run scripts/snu-station/fronts.mjs for the shop fronts
//   node scripts/streets/build.mjs --check    fails when a file is behind
//   node scripts/streets/build.mjs --heights [--check]   heights.json of every area -> city tiles
//   node scripts/streets/build.mjs --list KEY [min height]   the buildings of an area: id, centre, height, shops
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { near } from '../regional-streets/buildings.mjs';
import { raiseRows } from '../lib/raise-rows.mjs';
import { buildingsOf, centre } from '../snu-station/build.mjs';
import { AREAS, BUILT, streetAt } from './areas.mjs';
const at = p => new URL('../../' + p, import.meta.url), LIST = 'public/props-ext/street-areas-list.js';
const read = p => fs.existsSync(at(p)) ? fs.readFileSync(at(p), 'utf8') : null, json = p => JSON.parse(read(p));
export const wallsOf = k => (read(`data/streets/${k}/walls.json`) ? json(`data/streets/${k}/walls.json`).buildings : []);
const STYLE = { panel: 1, stone: 2, brick: 3, glass: 4 }, DETAIL = { crown: 1, band: 2, fins: 4, sign: 8 }; // as in src/worker-init-data.js, tests/streets.mjs compares
const WINDOWS = { bays: 1, punched: 2, ribbon: 3, balcony: 4, grid: 6, panel: 7, piers: 8, frames: 9, columns: 10, stripe: 11 };
export function row(e, key) {
  const who = `${key} ${e.id ?? e.at} ${e.n}`;
  let point;
  if (AREAS[key]?.regional) {
    const hits = near(e.at, 2.5);
    if (hits.length !== 1 || hits[0].d > .3) throw new Error(`${who}: no unique building at ${e.at}`);
    point = hits[0].b.at;
  } else {
    const [chunk, i] = e.id.split('/'), b = buildingsOf(chunk)[+i];
    if (!b) throw new Error(`${who}: no such building`);
    point = centre(b.pts);
  }
  const [x, z] = point;
  if (Math.hypot(x - e.at[0], z - e.at[1]) > 1.5) throw new Error(`${who}: the building now stands at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  if (streetAt(x, z) !== key) throw new Error(`${who}: belongs to ${streetAt(x, z)}`);
  for (const c of [e.wall, e.roof ?? '#000000', e.accent ?? '#000000']) if (!/^#[0-9a-f]{6}$/i.test(c)) throw new Error(`${who}: colour ${c}`);
  if (!STYLE[e.style] || e.windows && !WINDOWS[e.windows] || (e.detail || []).some(d => !DETAIL[d])) throw new Error(`${who}: unknown style, windows or detail`);
  if (e.frontage || e.signFaces) throw new Error(`${who}: frontage and signFaces need building-colors.json`);
  let flags = (e.detail || []).reduce((m, d) => m | DETAIL[d], 0);
  if (e.floors) { if (!(Number.isInteger(e.floors) && e.floors > 0 && e.floors < 256)) throw new Error(`${who}: floors`); flags |= e.floors << 4; }
  if (e.bayWidth) { if (!(e.bayWidth >= .5 && e.bayWidth <= 25)) throw new Error(`${who}: bayWidth`); flags |= Math.round(e.bayWidth * 10) << 12; }
  return [+x.toFixed(2), +z.toFixed(2), e.wall, e.roof || 0, e.accent || 0, STYLE[e.style] * 100 + (e.style === 'glass' ? 0 : WINDOWS[e.windows] || 0), flags];
}
/** Landmark models that stand over a point. The map's building there is only their base, cut low on purpose: it must not grow through the model */
export function modelsOver(x, z) {
  modelsOver.list ||= json('public/data/landmarks-meta.json').meta.filter(m => m.coll).map(m => ({ ...m, x: m.x ?? (m.lon - 126.978) * 88237.38, z: m.z ?? (37.5665 - m.lat) * 110950 }));
  const inside = (u, v, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > v) !== (p[j][1] > v) && u < (p[j][0] - p[i][0]) * (v - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  return modelsOver.list.filter(m => { const dx = x - m.x, dz = z - m.z, c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0), u = dx * c - dz * s, v = dx * s + dz * c; return Math.hypot(dx, dz) < 250 && m.coll.some(b => Array.isArray(b) ? u > b[0] && u < b[1] && v > b[2] && v < b[3] : b.pts && inside(u, v, b.pts)); }).map(m => m.id);
}
/** Path -> text of every file */
export function outputs() {
  const out = new Map();
  for (const k of BUILT) out.set(`public/data/street-walls/${k}.json`, '{"walls":[\n' + wallsOf(k).map(e => JSON.stringify(row(e, k))).join(',\n') + '\n]}\n');
  out.set(LIST, '// Written by scripts/streets/build.mjs: the areas of data/streets/ and their boxes [x0, x1, z0, z1]. Do not edit.\nexport const STREETS = {\n' + Object.keys(AREAS).map(k => (AREAS[k].regional ? `  // ${AREAS[k].ko}\n` : '') + (BUILT.includes(k) ? `  ${k}: ${JSON.stringify(AREAS[k].box)},\n` : '')).join('') + '};\n');
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [mode, a, b = 0] = process.argv.slice(2), check = process.argv.includes('--check');
  if (mode === '--list') {
    if (AREAS[a].regional) {
      const { inBox } = await import('../regional-streets/buildings.mjs');
      for (const { at, h8 } of inBox(AREAS[a].box)) if (h8 >= +b * 8) console.log(JSON.stringify({ at, h: h8 / 8 }));
      process.exit(0);
    }
    const [x0, x1, z0, z1] = AREAS[a].box, fl = v => Math.floor(v / 500);
    const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
    for (let tx = fl(x0) - 1; tx <= fl(x1) + 1; tx++) for (let tz = fl(z0) - 1; tz <= fl(z1) + 1; tz++) {
      if (!read(`public/chunks/s_${tx}_${tz}.json`)) continue;
      const shops = json(`public/chunks/s_${tx}_${tz}.json`);
      buildingsOf(`${tx}_${tz}`).forEach((q, i) => { const [x, z] = centre(q.pts); if (streetAt(x, z) === a && q.h >= +b) console.log(JSON.stringify({ id: `${tx}_${tz}/${i}`, at: [+x.toFixed(1), +z.toFixed(1)], h: +q.h.toFixed(1), estimatedHeight: !!q.hEst, use: q.k, shops: shops.filter(s => inside(s[0], s[1], q.pts)).map(s => s[4]).slice(0, 6) })); });
    }
  } else if (mode === '--heights') {
    let left = 0;
    for (const k of BUILT) if (read(`data/streets/${k}/heights.json`)) left += raiseRows({ file: `data/streets/${k}/heights.json`, tag: k + '-heights', check });
    if (check && left) process.exitCode = 1;
  } else {
    fs.mkdirSync(at('public/data/street-walls/'), { recursive: true });
    for (const [p, text] of outputs()) {
      const same = read(p) === text; if (same) continue;
      if (check) { console.error(`${p} is behind data/streets: run node scripts/streets/build.mjs`); process.exitCode = 1; } else fs.writeFileSync(at(p), text);
    }
    for (const k of BUILT) console.log(k, wallsOf(k).length, 'walls');
  }
}
