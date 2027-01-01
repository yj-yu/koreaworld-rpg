// Does a wall look onto trees or grass? Ground cover comes from the height tiles in 10 m cells: 1 trees, 2 grass.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..'), { terrain } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), grounds = new Map();
export function coverAt(x, z) {
  const a = Math.floor(x / 1000), b = Math.floor(z / 1000), key = a + ',' + b;
  if (!grounds.has(key)) {
    const file = path.join(ROOT, 'public', terrain.template.replace('{tx}', a).replace('{tz}', b));
    grounds.set(key, fs.existsSync(file) ? fs.readFileSync(file) : null);
  }
  const g = grounds.get(key);
  if (!g) return 0;
  const cell = g.readUInt16LE(10), n = g.readUInt16LE(12), halo = g.readUInt16LE(14);
  return g[16 + n * n * 2 + (Math.round((z - b * 1000) / cell) + halo) * n + Math.round((x - a * 1000) / cell) + halo];
}
// at(d, t): the point d metres before the wall, t = its place along the wall from 0 to 1. Green if six of nine points from 5 to 15 m are.
export const green = at => [.15, .5, .85].flatMap(t => [5, 10, 15].map(d => coverAt(...at(d, t)))).filter(c => c === 1 || c === 2).length > 5;
