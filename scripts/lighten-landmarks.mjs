#!/usr/bin/env node
// Make finished landmark GLBs lighter without a visible change (scripts/lib/lighten-static.mjs says how).
//   node scripts/lighten-landmarks.mjs <id ...> [--check] [--out=<dir>] [--grain=<mm>]
// --check only prints the numbers, --out writes elsewhere. A file is replaced only when it saves a tenth of its
// triangles or corners, or a draw, so a second run leaves it alone. --grain (1) keeps edges that deep under a surface. Compare the pictures of both files before
// committing, then refresh their registry entries: node scripts/watermark-assets.mjs --register <file ...>
import fs from 'node:fs';
import path from 'node:path';
import { lightenGlb } from './lib/lighten-static.mjs';
import { isExcludedPublicPath, loadExcludedManifestPaths, watermarkGlbBuffer } from './lib/glb-watermark.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), args = process.argv.slice(2), ids = args.filter(a => !a.startsWith('--'));
const check = args.includes('--check'), grain = Number(args.find(a => a.startsWith('--grain='))?.slice(8) || 1) / 1000, out = args.find(a => a.startsWith('--out='))?.slice(6);
// Lights by name (src/landmarks/glow.js) and finishes that the game picks by name (src/surface-highlights.js, src/landmarks/merge-glb.js).
const glow = name => /emissive|glow/i.test(name || '');
const special = name => glow(name) || /glass|glazing|curtainwall|_panel$|^(Plaza|Square|Fountain|Gold_Trim|Palace_|Stone_|Timber_|Roof_Giwa|Bronze_|Jonggak|Station |Masonry$)/i.test(name || '');
const { meta } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/landmarks-meta.json'))), thirdParty = loadExcludedManifestPaths(ROOT);
if (!ids.length) { console.error('usage: lighten-landmarks.mjs <id ...> [--check] [--out=<dir>]'); process.exit(1); }

for (const id of ids) {
  const site = meta.find(e => e.id === id), start = performance.now();
  if (!site?.glb) { console.error(`${id}: no GLB in landmarks-meta.json`); process.exitCode = 1; continue; }
  // Houses and props that are set on the ground one by one (public/props/landmark-ground.js) may part from what hides them.
  if (site.fitProps || site.fitTilt || /^palace-(kr-)?hanok-|haenggung/.test(id)) { console.log(`${id}: skipped, its parts move with the ground`); continue; }
  if (site.ride) { console.log(`${id}: skipped, it moves`); continue; }
  const file = path.join(ROOT, 'public', site.glb), raw = fs.readFileSync(file);
  let r; try { r = await lightenGlb(raw, { special, glow, grain }); } catch (e) { console.log(`${id}: skipped, ${e.message}`); continue; }
  const { before: b, after: a } = r, worth = a.triangles <= b.triangles * .9 || a.vertices <= b.vertices * .9 || a.draws < b.draws;
  const buffer = worth && !isExcludedPublicPath(site.glb, thirdParty) ? watermarkGlbBuffer(r.buffer, site.glb).buffer : r.buffer;
  console.log([id, worth ? (check ? 'would write' : 'written') : 'kept', `triangles ${b.triangles} > ${a.triangles}`, `vertices ${b.vertices} > ${a.vertices}`,
    `draws ${b.draws} > ${a.draws}`, `KB ${raw.length >> 10} > ${buffer.length >> 10}`, `${((performance.now() - start) / 1000).toFixed(0)} s`].join('  '));
  if (worth && !check) { const to = out ? path.join(out, path.basename(file)) : file; fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, buffer); }
}
