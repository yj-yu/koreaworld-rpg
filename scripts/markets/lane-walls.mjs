// How far the houses stand from the middle of each covered market street, every half metre on both sides, for the shop rows (public/markets/kit/row.js).
//   node scripts/markets/lane-walls.mjs [--check]     writes public/markets/walls.js. Run it after a change of a line in market-lanes.js or of houses there.
import fs from 'node:fs';
import { decodeChunk } from '../../src/chunk-format.js';
import { LANES } from '../../public/props-ext/market-lanes.js';
import { STEP, wallCode } from '../../public/markets/kit/walls-code.js';
const at = f => new URL('../../public/' + f, import.meta.url), man = JSON.parse(fs.readFileSync(at('chunks/manifest.json'))), T = new Map();
const tile = k => T.get(k) || T.set(k, man.chunks[k] ? decodeChunk(new Uint8Array(fs.readFileSync(at('chunks/' + man.chunks[k].file))).buffer).buildings : []).get(k);
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
export function profile(line, houses) {
  const out = ['', '']; let s0 = 0, s = 0;
  for (let k = 1; k < line.length; k++) {
    const [ax, az] = line[k - 1], dx = line[k][0] - ax, dz = line[k][1] - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, near = houses.filter(b => b.pts.some((_, i) => !(i % 2) && Math.hypot(b.pts[i] - ax, b.pts[i + 1] - az) < L + 14));
    for (; s <= s0 + L; s += STEP) [-1, 1].forEach((side, i) => { const m = s - s0; let d = .8; while (d < 12 && !near.some(b => inside(ax + ux * m - uz * side * d, az + uz * m + ux * side * d, b.pts))) d += .1; out[i] += wallCode(d); });
    s0 += L;
  }
  return out;
}
const rows = LANES.map(({ id, line }) => { const keys = new Set(); for (const [x, z] of line) for (const a of [-60, 60]) for (const b of [-60, 60]) keys.add(Math.floor((x + a) / 500) + ',' + Math.floor((z + b) / 500)); return [id, profile(line, [...keys].flatMap(tile))]; });
const text = '// Written by scripts/markets/lane-walls.mjs: metres from the middle of each lane of market-lanes.js to the houses, every half metre, [left, right] of the line (kit/walls-code.js).\nexport const WALLS = {\n' + rows.map(([id, [a, b]]) => `  '${id}': ['${a}', '${b}'],\n`).join('') + '};\n', file = at('markets/walls.js');
if (process.argv.includes('--check')) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error('[lane-walls] public/markets/walls.js is out of date: node scripts/markets/lane-walls.mjs'); process.exit(1); } }
else fs.writeFileSync(file, text);
console.log('[lane-walls]', rows.length, 'lanes');
