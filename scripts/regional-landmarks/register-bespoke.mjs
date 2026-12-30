#!/usr/bin/env node
// Writes every place in ./bespoke into the game tables. Safe to run again.
import fs from 'node:fs';
import path from 'node:path';
import { bespokeSites } from '../lib/bespoke-sites.mjs';
import { lawnNodes } from '../lib/lawn-nodes.mjs';
import { registerFiles } from '../watermark-assets.mjs';

process.chdir(path.resolve(import.meta.dirname, '../..'));
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
// JSON.stringify turns -0 into 0, which would change rows this script does not own.
const text = (o, space) => JSON.stringify(o, (_k, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v, space).replaceAll('"__NEG_ZERO__"', '-0');
const put = (list, row, same) => { const i = list.findIndex(same); if (i < 0) list.push(row); else list[i] = row; };
// Splits nodes of the 10 m grid [x, z, rise] into terrain tiles. A tile keeps two nodes beyond its border, so a site near one writes into both.
const tileCells = (nodes, id) => {
  if (!nodes.every(n => n[0] % 10 === 0 && n[1] % 10 === 0)) throw new Error(id + ': ground nodes lie on the 10 m grid');
  const tiles = new Map();
  // A tile t includes both ends of [1000*t - 20, 1000*t + 1020].
  // At x = 1020, for instance, column 104 of tile 0 still needs the sample.
  const first = x => Math.ceil((x - 1020) / 1000);
  const last = x => Math.floor((x + 20) / 1000);
  for (const [a, b, rise = 0] of nodes) for (let tx = first(a); tx <= last(a); tx++) for (let tz = first(b); tz <= last(b); tz++) {
    const i = a / 10 - tx * 100 + 2, j = b / 10 - tz * 100 + 2, key = tx + ',' + tz;
    if (i < 0 || j < 0 || i > 104 || j > 104) continue;
    tiles.has(key) || tiles.set(key, [tx, tz, []]); tiles.get(key)[2].push([j * 105 + i, rise]);
  }
  // The first cell also selects the row to replace and the land/DEM test.
  // Keep that anchor on an original cell when the extra border comes first.
  for (const [, , cells] of tiles.values()) {
    const i = cells.findIndex(([q]) => q % 105 < 104 && q < 104 * 105);
    if (i > 0) cells.unshift(...cells.splice(i, 1));
  }
  return [...tiles.values()];
};
const F = { ws: 'public/data/world-static.json', lm: 'public/data/landmarks-meta.json', tc: 'public/data/landmark-tree-clear.json', at: 'public/data/korea-atlas.json', en: 'public/i18n/en.json' };
const ws = read(F.ws), lm = read(F.lm), tc = read(F.tc), at = read(F.at), en = read(F.en), sites = bespokeSites(), lawns = [];
for (const { file, hero, demY, meta, farShapes, treeClear, moreTrees = [], pads = [], lawn = [], yards = [], openPlot, i18n } of sites) {
  if (file !== hero?.id + '.json' || meta?.id !== hero.id) throw new Error(file + ': id does not match the file name');
  const old = ws.heroLandmarks.find(h => h.id === hero.id);
  put(ws.heroLandmarks, hero, h => h.id === hero.id);
  ws.landmarkDemY[hero.id] = demY;
  put(lm.meta, meta, m => m.id === hero.id);
  if (farShapes) lm.farShapes[hero.id] = farShapes; else delete lm.farShapes[hero.id];
  // The label of a circle is only a note, so an older one is found by its place.
  if (treeClear) put(tc.circles, treeClear, c => c[3] === treeClear[3] || old && Math.abs(c[0] - old.lat) < 1e-5 && Math.abs(c[1] - old.lon) < 1e-5);
  for (const c of moreTrees) put(tc.circles, c, o => o[3] === c[3]);
  // Level ground: nodes of the 10 m grid [x, z, rise in decimetres], one row for a terrain tile (terracePads in public/app-ext/korea-stream.js).
  for (const { level, nodes, needsDem = false, cutOnly = false } of pads) {
    if (cutOnly && (!needsDem || !Number.isFinite(level))) throw Error(hero.id + ': terrain ceiling needs a surveyed level');
    for (const [tx, tz, cells] of tileCells(nodes, hero.id)) {
      const q = cells[0][0];
      const row = [tx, tz, q, cells.map(([c, rise]) => [c - q, rise]), +needsDem, [], [], level];
      if (cutOnly) row.push([], 1); // no painted cover, constrain high ground only
      put(at.cfg.pads, row, p => p[0] === tx && p[1] === tz && p[2] === q && p[3].length > 0);
    }
  }
  // lawn: outline in world metres where the data has paving or forest and the photographs show grass.
  if (lawn.length) lawns.push([hero.id, lawn.flat()]);
  // yards: paved ground where people walk, such as a park. The same list keeps car parks off it, and the paving stays.
  for (const yard of yards) lawns.push([hero.id, yard.flat()]);
  // openPlot: the building outline was larger than a tree circle covers, so a car park and its trees would come up inside the model.
  if (openPlot) {
    const O = read('public/chunks/manifest.json').origin, x = (hero.lon - O.lon) * O.kx, z = (O.lat - hero.lat) * O.kz;
    lawns.push([hero.id, hero.exclusionOutline.flatMap(([a, b]) => [Math.round((x + a) * 10) / 10, Math.round((z + b) * 10) / 10])]);
  }
  for (const [tx, tz, cells] of lawn.length ? tileCells(lawnNodes(lawn), hero.id) : []) {
    const q = cells[0][0];
    put(at.cfg.pads, [tx, tz, q, [], 0, [], [], null, cells.map(([c]) => [c - q, 2])], p => p[0] === tx && p[1] === tz && p[2] === q && !p[3].length);
  }
  for (const [k, v] of Object.entries(i18n || {})) en[k] ??= v;
}
fs.writeFileSync(F.ws, text(ws) + '\n');
fs.writeFileSync(F.lm, text(lm));
fs.writeFileSync(F.tc, text(tc, 2));
fs.writeFileSync(F.at, text(at));
fs.writeFileSync(F.en, text(en, 2) + '\n');
fs.writeFileSync('public/props/landmark-lawns-data.js', `// Written by scripts/regional-landmarks/register-bespoke.mjs. Lawns, walks and open stadiums as world outlines [x, z, x, z, ...]:
// public/props/block-yards.js sets no stalls, park paths or benches there.
export const LANDMARK_LAWNS = [
${lawns.map(([id, l]) => `  ${JSON.stringify(l)}, // ${id}\n`).join('')}];
`);
const glbs = [...new Set(sites.map(s => 'public/' + s.meta.glb))];
if (glbs.length) registerFiles(glbs);
console.log('[register-bespoke]', sites.length, 'places');
