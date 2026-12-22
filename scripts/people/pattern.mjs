// Draft a FreeSewing design (MIT, https://freesewing.eu) for one body and print its panels.
// Usage: node pattern.mjs <folder with node_modules/@freesewing> <design> <measurements.json> <options.json> <out.json>
// Every outline is a list of [corner names, points] so that sew.py can name the seams by their corners.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [home, design, sizes, options, out] = process.argv.slice(2);
const require = createRequire(path.resolve(home, 'package.json'));
const module = await import(pathToFileURL(require.resolve(`@freesewing/${design}`)));
const Design = Object.values(module).find((x) => typeof x === 'function' && x.designConfig) ?? Object.values(module)[0];
const pattern = new Design({ measurements: JSON.parse(fs.readFileSync(sizes)), options: JSON.parse(fs.readFileSync(options)), sa: 0, complete: false, locale: 'en' });
pattern.draft();
for (const store of pattern.setStores) if (store.logs?.error?.length) console.error(design, store.logs.error.slice(0, 3));

const bezier = (a, b, c, d) => Array.from({ length: 16 }, (_, i) => {
  const t = (i + 1) / 16, s = 1 - t;
  return ['x', 'y'].map((k) => (s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k]) / 1000);
});
const panels = {};
for (const [name, part] of Object.entries(pattern.parts[0])) {
  if (part.hidden || !part.paths.seam) continue;
  const at = (p) => Object.keys(part.points).filter((k) => Math.hypot(part.points[k].x - p.x, part.points[k].y - p.y) < .05);
  let from = null;
  const steps = [];
  for (const op of part.paths.seam.ops) {
    if (op.type === 'move') steps.push([at(op.to), [[op.to.x / 1000, op.to.y / 1000]]]);
    else if (op.type === 'line') steps.push([at(op.to), [[op.to.x / 1000, op.to.y / 1000]]]);
    else if (op.type === 'curve') steps.push([at(op.to), bezier(from, op.cp1, op.cp2, op.to)]);
    from = op.to ?? from;
  }
  panels[name.split('.')[1]] = steps;
}
fs.writeFileSync(out, JSON.stringify(panels));
