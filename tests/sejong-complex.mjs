// The chain of blocks of the Sejong government complex, in four sections: streets stay open below it, collision, night lighting
// and a garden that runs on from one section to the next.
// Its place in the shared tables is checked by bespoke-landmarks.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { survey, groundAt } from '../scripts/lib/modern-kit.mjs';

const ID = 'sejong-government-complex';
const sites = ['', '-northwest', '-northeast', '-south'].map(k => JSON.parse(readFileSync(`scripts/regional-landmarks/bespoke/${ID}${k}.json`)));
const [plaza] = sites, base = plaza.demY;
assert.equal(new Set(sites.flatMap(s => [s.hero.name, s.i18n[s.hero.name]])).size, 8, 'names are unique');
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
let bridges = 0, above = 0, total = 0;
const parts = [];

for (const { hero, meta, demY } of sites) {
  const S = survey(hero.lat, hero.lon, 0, hero.exclusionRadius);
  // Points across every street, two metres apart, with the ground of the game.
  const street = [];
  for (const { a, b, hw } of S.roads) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    for (let t = 0; t <= L; t += 2) for (const s of [-1, 0, 1]) {
      // Check a metre either side along the line so a pier between two
      // samples cannot shave the two metre margin. Stop at the road ends.
      street.push([a[0] + dx * t / L - dz / L * hw * s, a[1] + dz * t / L + dx / L * hw * s,
        dx / L, dz / L, Math.min(t, 1), Math.min(L - t, 1)]);
    }
  }
  const crossed = [];
  for (const c of meta.coll) for (const p of street) if (inside(p[0], p[1], c.pts)) {
    assert.ok(c.low != null, `a block stands on the street at ${p.map(Math.round)}`);
    crossed.push([p, c]);
  }
  groundAt(crossed.map(([[x, z]]) => [S.X + x, S.Z + z])).forEach((y, i) => assert.ok(crossed[i][1].low - (y - demY) > 5, 'clear roadway'));
  bridges += new Set(crossed.map(([, c]) => c)).size;

  const bytes = readFileSync('public/' + meta.glb);
  const check = await validateBytes(bytes);
  assert.equal(check.issues.numErrors + check.issues.numWarnings, 0, JSON.stringify(check.issues.messages.slice(0, 2)));
  const stats = inspectGlb(bytes);
  total += stats.tris;
  assert.ok(stats.tris >= 1500 && stats.tris < 6000 && stats.drawCalls === 1 && bytes.length < 300000, `${stats.tris} triangles, ${stats.drawCalls} draws, ${bytes.length} bytes`);

  assert.ok([0, 2].every(k => stats.max[k] - stats.min[k] <= 590), 'at most 590 m across');
  assert.ok(stats.min[1] >= -20 && stats.min[1] <= -.5, 'foundation');
  for (const c of meta.coll) for (const [x, z] of c.pts) assert.ok(x >= stats.min[0] - .5 && x <= stats.max[0] + .5 && z >= stats.min[2] - .5 && z <= stats.max[2] + .5, 'collision inside the model');

  // No part of the model itself hangs into the street below it. Heights count from the ground at the plaza.
  const doc = await io.readBinary(bytes);
  const [node] = doc.getRoot().listNodes().filter(n => n.getMesh()), prim = node.getMesh().listPrimitives()[0], pos = prim.getAttribute('POSITION'), uv = prim.getAttribute('TEXCOORD_0'), scale = node.getScale();
  const over = crossed.map(([p]) => p);
  for (let i = 0; i < pos.getCount(); i++) {
    const [x, y, z] = pos.getElement(i, []).map((v, k) => v * scale[k]);
    if (!over.some(([u, v, tx, tz, before, after]) => {
      const dx = x - u, dz = z - v;
      if (Math.abs(dx) > 3 || Math.abs(dz) > 3) return false;
      const t = Math.max(-before, Math.min(after, dx * tx + dz * tz));
      return Math.hypot(dx - t * tx, dz - t * tz) < 2;
    })) continue;
    assert.ok(y + demY - base > 8, `geometry in the street at ${[x, y, z].map(Math.round)}`);
    if (y + demY - base > 25) above++;
  }
  const far = doc.getRoot().listAccessors().find(a => a.getName() === 'far');
  assert.ok(far && far.getCount() < prim.getIndices().getCount() * .92 && node.getExtras().detailRange >= 300 + hero.exclusionRadius, 'lighter from afar');
  parts.push({ hero, meta, demY, S, pos, scale, index: prim.getIndices().getArray() });

  // Some offices are lit at night, not all.
  const { data, info } = await sharp(Buffer.from(doc.getRoot().listMaterials()[0].getEmissiveTexture().getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let on = 0;
  for (let i = 0; i < uv.getCount(); i++) {
    const [u, v] = uv.getElement(i, []), px = (Math.min(info.height - 1, Math.floor(v * info.height)) * info.width + Math.min(info.width - 1, Math.floor(u * info.width))) * info.channels;
    if (data[px] > 60) on++;
  }
  assert.ok(on / uv.getCount() > .02 && on / uv.getCount() < .3, 'partial office illumination ' + on / uv.getCount());
}
assert.ok(bridges >= 12, 'the garden spans the streets');
assert.ok(above > 30, 'roof walk spans the road');
assert.ok(total <= 17919, total + ' triangles, more than the undivided model');

// All sections take their height from the ground below the plaza of the central building.
for (const { hero, meta, demY, S } of parts.slice(1)) {
  const [dx, dz, up] = meta.groundOffset;
  assert.ok(Math.hypot(S.X + dx - parts[0].S.X, S.Z + dz - parts[0].S.Z) < .2 && Math.abs(base - up - demY) < .02, hero.id + ': same ground reference');
}
// Upward faces of a section over a point, as heights above the sea.
const tops = ({ S, pos, scale, index, demY }, X, Z) => {
  const x = X - S.X, z = Z - S.Z, out = [];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => pos.getElement(index[t + k], []).map((v, i) => v * scale[i])), D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (D > -1e-6) continue; // counterclockwise from above
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D;
    if (u >= 0 && v >= 0 && u + v <= 1) out.push(demY + u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  return out.sort((p, q) => p - q);
};
// Where blocks of two sections touch, their gardens meet at one level, and no rail stands between them.
const seams = [];
for (const [i, A] of parts.entries()) for (const B of parts.slice(i + 1)) for (const a of A.meta.coll) for (const [k, p] of a.pts.entries()) for (const b of B.meta.coll) {
  const q = a.pts[(k + 1) % a.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (L < 5) continue;
  const n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L], at = (t, d) => [A.S.X + p[0] + (q[0] - p[0]) * t + n[0] * d, A.S.Z + p[1] + (q[1] - p[1]) * t + n[1] * d];
  const over = [.2, .5, .8].map(t => [at(t, -.1), [.1, .5, 1, 1.5].map(d => at(t, d)).find(o => inside(o[0] - B.S.X, o[1] - B.S.Z, b.pts))]);
  if (!over.every(o => o[1])) continue;
  seams.push([A.hero.id, B.hero.id].map(s => s.slice(ID.length + 1) || 'centre').join(' to '));
  for (const [x, z] of [at(0, 0), at(1, 0)]) assert.ok(b.pts.some(c => Math.hypot(c[0] + B.S.X - x, c[1] + B.S.Z - z) < 2.5), seams.at(-1) + ': a notch at the end of the seam');
  for (const [o, u] of over) {
    const g = tops(A, ...o), h = tops(B, ...u), off = Math.min(...g.flatMap(y => h.map(v => Math.abs(y - v))));
    assert.ok(off < .05, `${seams.at(-1)}: gardens ${off} m apart`);
    assert.ok(Math.abs(g.at(-1) - h.at(-1)) < .4 && g.at(-1) - g[0] < .4, seams.at(-1) + ': something stands on the seam');
  }
}
console.log('  seams:', seams.join(', '));
assert.ok(seams.length >= 3 && new Set(seams).size >= 2, 'the sections are joined');
console.log('[PASS] Sejong government complex in four sections, bridge clearance, collisions, seams and office lighting');
