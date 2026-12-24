// Give the stone terraces of three temple courts a solid body up to their floor. Run from the repo root.
import { readFileSync, writeFileSync } from 'node:fs';
const [,, from = 'public/data/landmarks-meta.json', to = from] = process.argv, doc = JSON.parse(readFileSync(from));
const area = p => Math.abs(p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
let n = 0;
for (const e of doc.meta) if (/^(bulguksa-court|jongmyo|hapcheon-haeinsa-daejeokgwangjeon)$/.test(e.id))
  for (const p of e.plat) if (p.h != null && !p.slope && p.d == null && area(p.pts) > 60 && !e.coll.some(c => c.pts && c.h === p.h)) { e.coll.push({ pts: p.pts, h: p.h, ry: 0 }); n++; }
// JSON.stringify writes -0 as 0; keep it, the ring outlines are compared byte by byte
writeFileSync(to, JSON.stringify(doc, (k, v) => Object.is(v, -0) ? '\u0000-0' : v).replaceAll('"\\u0000-0"', '-0')); console.log(n, 'terraces');
