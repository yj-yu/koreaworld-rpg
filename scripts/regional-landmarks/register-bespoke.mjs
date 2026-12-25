#!/usr/bin/env node
// Writes every place in ./bespoke into the game tables. Safe to run again.
import fs from 'node:fs';
import path from 'node:path';
import { bespokeSites } from '../lib/bespoke-sites.mjs';
import { registerFiles } from '../watermark-assets.mjs';

process.chdir(path.resolve(import.meta.dirname, '../..'));
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
// JSON.stringify turns -0 into 0, which would change rows this script does not own.
const text = (o, space) => JSON.stringify(o, (_k, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v, space).replaceAll('"__NEG_ZERO__"', '-0');
const put = (list, row, same) => { const i = list.findIndex(same); if (i < 0) list.push(row); else list[i] = row; };
const F = { ws: 'public/data/world-static.json', lm: 'public/data/landmarks-meta.json', tc: 'public/data/landmark-tree-clear.json', at: 'public/data/korea-atlas.json', en: 'public/i18n/en.json' };
const ws = read(F.ws), lm = read(F.lm), tc = read(F.tc), at = read(F.at), en = read(F.en), sites = bespokeSites();
for (const { file, hero, demY, meta, farShapes, treeClear, moreTrees = [], pads = [], i18n } of sites) {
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
  for (const { level, nodes } of pads) {
    const tile = n => n.slice(0, 2).map(v => Math.floor(v / 1000)).join(), [tx, tz] = tile(nodes[0]).split(',').map(Number);
    if (!nodes.every(n => tile(n) === tx + ',' + tz && n.slice(0, 2).every(v => v % 10 === 0 && Math.abs(v) % 1000 > 40 && Math.abs(v) % 1000 < 960))) throw new Error(hero.id + ': level ground must keep clear of the tile border');
    const q = nodes.map(([a, b]) => (b / 10 - tz * 100 + 2) * 105 + a / 10 - tx * 100 + 2);
    put(at.cfg.pads, [tx, tz, q[0], q.map((v, i) => [v - q[0], nodes[i][2] || 0]), 0, [], [], level], p => p[0] === tx && p[1] === tz && p[2] === q[0]);
  }
  for (const [k, v] of Object.entries(i18n || {})) en[k] ??= v;
}
fs.writeFileSync(F.ws, text(ws, 2) + '\n');
fs.writeFileSync(F.lm, text(lm));
fs.writeFileSync(F.tc, text(tc, 2));
fs.writeFileSync(F.at, text(at));
fs.writeFileSync(F.en, text(en, 2) + '\n');
const glbs = [...new Set(sites.map(s => 'public/' + s.meta.glb))];
if (glbs.length) registerFiles(glbs);
console.log('[register-bespoke]', sites.length, 'places');
