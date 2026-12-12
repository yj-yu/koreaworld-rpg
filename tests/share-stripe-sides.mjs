// V35 share-car stripe on side faces only (scripts/patches/share-stripe-sides.mjs; gpu-a shots-1212-r.md row 1).
//   1. veh[3] pattern 6 needs |facet normal y| < 0.5 (model space, from derivatives of p), once; patterns 1 to 5 unchanged
//   2. on the real sedan_c and kcar_box parked geometry, the triangles crossing the stripe band (0.72 to 0.84 m): the condition keeps the
//      upright ones (doors, wings, bumpers: most of the band area) and drops the top-facing ones (bonnet and boot tops), so no top face is striped
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadTrafficPack, parkedGeometry } from '../src/fleet/models.js';
import { setFleetSpecs } from '../src/traffic/index.js';

const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), s = TM.veh[3];
const C = 'abs(y-.78)<.06&&abs(normalize(cross(dFdx(p),dFdy(p))).y)<.5;';
assert.equal(s.split(C).length - 1, 1, 'side-face condition once in veh[3]');
for (const t of ['P<1.5?y<.75||abs(y-1.5)<.05', 'P<2.5?abs(y-1.12)<.17', 'P<4.5?y>2.75||y<.7:P<5.5?y<1.1:', 'if(P>4.5&&P<5.5&&abs(y-1.15)<.05)']) assert.ok(s.includes(t), `pattern text kept: ${t}`);
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
globalThis.fetch = async url => { const fp = path.join(process.cwd(), 'public', String(url).replace(/^\.?\//, '')); const b = fs.readFileSync(fp); return { ok: true, arrayBuffer: async () => ab(b), json: async () => JSON.parse(b) }; };
setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')).fleetSpecs); await loadTrafficPack('models/traffic-pack.fmb');
for (const m of ['sedan_c', 'kcar_box']) {
  const g = parkedGeometry(m, 15922423), P = g.attributes.position.array, I = g.index ? g.index.array : null, nt = (I ? I.length : P.length / 3) / 3;
  let up = 0, top = 0, topKept = 0;
  for (let t = 0; t < nt; t++) {
    const v = [0, 1, 2].map(k => { const i = I ? I[t * 3 + k] : t * 3 + k; return [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; });
    const y0 = Math.min(...v.map(p => p[1])), y1 = Math.max(...v.map(p => p[1])); if (y1 < 0.72 || y0 > 0.84) continue;
    const e1 = v[1].map((c, i) => c - v[0][i]), e2 = v[2].map((c, i) => c - v[0][i]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], L = Math.hypot(...n);
    if (L < 1e-9) continue; const a = L / 2, ny = Math.abs(n[1] / L), kept = ny < 0.5;
    if (ny > 0.8) { top += a; if (kept) topKept += a; } else if (kept) up += a;
  }
  console.log(`[info] ${m}: stripe band area on upright faces ${up.toFixed(2)} m2 (kept), on top faces ${top.toFixed(2)} m2 (now white)`);
  assert.ok(up > 0.5, `${m}: the stripe stays on the sides`); assert.ok(top > 0.05, `${m}: the band does cross top faces`); assert.equal(topKept, 0, `${m}: no top face striped`);
}
console.log('[PASS] share stripe sides: pattern 6 only on upright faces; sedan_c and kcar_box keep the side stripe, bonnet and boot tops stay white');
process.exit(0);
