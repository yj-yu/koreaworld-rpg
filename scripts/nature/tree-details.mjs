// Makes public/data/nature/tree-details.json from the drawn tree skeletons (public/models/street-trees.bin), so that nests sit in drawn forks and the
// heavy limbs of the protected trees follow the drawn branches. All numbers are shares of the tree height (radius too). Run: node scripts/nature/tree-details.mjs
//   forks: per species [x, y, z] of branch points between 58 and 78 % of the height that at least two branches of 1.8 cm or more leave upwards
//   limbs: ginkgo and zelkova, the thick branches as [x, y, z, r, x, y, z, r, ...] in steps of about 6 % of the height
import fs from 'node:fs';
import { readTrees } from '../../public/props-ext/tree-grow.js';
const at = f => new URL('../../public/' + f, import.meta.url), { heads, body } = readTrees(new Uint8Array(fs.readFileSync(at('models/street-trees.bin'))));
const out = { forks: {}, limbs: {} }, { hypot } = Math, R = v => Math.round(v * 1e4) / 1e4;
for (const h of heads) {
  if (h.name === 'pine' || h.name === 'chry') continue;
  const chains = []; let o = h.woodAt;
  for (let c = 0; c < h.chains; c++) { const p = []; for (let i = body.getUint16(h.lengthsAt + c * 2, true); i--; o += 10) p.push([...[0, 2, 4].map(k => body.getInt16(o + k, true) / 1200), body.getUint16(o + 6, true) / 1e5]); chains.push(p); }
  const H = h.high, found = [];
  for (const p of chains) for (const q of p) {
    if (q[1] < H * .58 || q[1] > H * .78 || q[3] < .02) continue;
    const up = chains.filter(c => c.some(e => e[3] > .012 && hypot(e[0] - q[0], e[1] - q[1] - .3, e[2] - q[2]) < .38)).length;
    if (up > 1) found.push([up * .5 - hypot(q[0], q[2]) / H * 4 + q[3] * 10, q]);
  }
  const keep = []; for (const [, q] of found.sort((a, b) => b[0] - a[0])) if (keep.length < 4 && keep.every(k => hypot(k[0] - q[0], k[1] - q[1], k[2] - q[2]) > 1)) keep.push(q);
  out.forks[h.name] = keep.map(q => q.slice(0, 3).map(v => R(v / H)));
  if (h.name !== 'plan') out.limbs[h.name] = chains.map(p => { const l = [], w = p.filter(q => q[3] > .03); let last = null; w.forEach((q, i) => { if (!last || i === w.length - 1 || hypot(q[0] - last[0], q[1] - last[1], q[2] - last[2]) > H * .06) { l.push(...q.map(v => R(v / H))); last = q; } }); return l; }).filter(l => l.length > 7);
}
fs.writeFileSync(at('data/nature/tree-details.json'), JSON.stringify(out));
for (const k in out.limbs) console.log(k, out.limbs[k].length, 'limbs', out.limbs[k].reduce((n, l) => n + l.length / 4 - 1, 0), 'pieces');
console.log(JSON.stringify(out.forks), fs.statSync(at('data/nature/tree-details.json')).size, 'bytes');
