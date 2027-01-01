// Re-sign the per-map-road data files (public/data/road-lanes.json, speed-limits.json) for edited map roads when their raw inputs
// (the OSM lanes extract for match-osm-lanes.mjs, raw/overture/speed-limits.json for build-speed-limits.mjs; both gitignored) are
// not at hand. For verified interior point edits: the values stay per road index, and the roads whose points changed against
// --from=<git rev> are listed (their values carried over, not rematched). Rebake with the real builders when the inputs are back.
// The game skips a file whose sig is not the one of manifest.mapRoads (lane paint, street traffic, speed limits all off).
// Use: node scripts/resign-road-data.mjs --from=<git rev of the manifest the files were built for> [--max-move=m] [--check]
// --max-move: allow line ends to move up to m metres (whole-road shifts, scripts/realign-roads-to-hd.mjs uses 6).
import fs from 'node:fs';
import { prepareRoadData, roadSig } from './lib/map-road-data.mjs';
export { roadSig };
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const from = process.argv.find(a => a.startsWith('--from='))?.slice(7);
const maxMove = +(process.argv.find(a => a.startsWith('--max-move='))?.slice(11) || 0);
if (maxMove) globalThis.__resignMaxMove = maxMove;
// Recompute the bus flags from the processed layer even when an interior
// edit falls between the coordinates sampled by roadSig().
const file = 'public/chunks/manifest.json';
const map = JSON.parse(fs.readFileSync(path.join(ROOT,file),'utf8'));
const needsBase = ['road-lanes', 'speed-limits'].some(name =>
  JSON.parse(fs.readFileSync(path.join(ROOT,'public/data',name+'.json'))).sig !== roadSig(map.mapRoads));
if (needsBase && (CHECK || !from)) {
  console.error('[resign] stale road data, need --from=<git rev of its source map>');
  process.exit(CHECK ? 1 : 2);
}
const before = !needsBase ? map : JSON.parse(execFileSync('git', ['-C', ROOT, 'show', from+':'+file], { maxBuffer: 1 << 28 }));
const { tables:[lanes,speed], changed, stale, write } = prepareRoadData(before,map);
if (!stale.length) console.log('[resign] up to date');
else if (CHECK) {
  console.error('[resign] DIFFERS', stale.map(f => path.basename(f.pathname)));
  process.exit(1);
} else {
  write();
  console.log('[resign]', lanes.sig, 'retained lane/speed codes', changed.map(i =>
    i + '=' + lanes.v.slice(2*i,2*i+2) + '/' + speed.v[i]).join(' '));
}
