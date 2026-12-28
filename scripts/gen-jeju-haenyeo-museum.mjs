// 제주 해녀박물관 / Jeju Haenyeo Museum, Gujwa-eup.
// Run node scripts/gen-jeju-haenyeo-museum.mjs with Blender 4.3 on PATH.
// Retain the existing aerial plan of the terrace, drums, skylight and west
// wing. Use the entrance photographs for the walls and the low landing.
// The model still faces +Z. The four corners of the entrance court and
// its short ramp are shared with the collision and pedestrian surfaces.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { weldPrimitive } from '@gltf-transform/functions';
import { validateBytes } from 'gltf-validator';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import { BOTH, GLOW, HUE, addBox, addQuad, addStrut, addTri, bar, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { id, plan } from './lib/haenyeo-museum.mjs';

const b = startModel(2006, [.55, .46, .3]), G = 4.5, F = G + 2.3, TAU = Math.PI * 2, mix = (a, c, t) => a + (c - a) * t;
const white = 0xc9c6bc, basalt = HUE.basaltLight, metal = 0x8a969b, dark = 0x3c464b, glass = 0x46606c, pale = 0x9fb0ad;
// Wall frame along the plan edge p -> q, outward on the left of travel.
const edge = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / L, z = (q[1] - p[1]) / L; return [(u, y, d = 0) => [p[0] + x * u - z * d, y, p[1] + z * u + x * d], L]; };
const blocks = (f, u0, u1, y0, y1, w = 1.5, h = .75, hex = basalt) => { const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)); panel(b, f, u0, u1, y0, y1, 0, shade(hex, .5)); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) panel(b, f, mix(u0, u1, i / n) + .02, mix(u0, u1, (i + 1) / n) - .02, mix(y0, y1, j / m) + .02, mix(y0, y1, (j + 1) / m) - .02, .02, jitter(b, hex, .16)); };
// Main block: two rectangles under one terrace.
const H = F + 5.4, terrace = 0x7d6d64, green = 0x4e846d, greenDark = 0x315747, dim = 0x9c998f;
const flat = (x0, x1, z0, z1, y, hex) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
const facade = (p, q, y1, slits = true, foot = F + 1.2) => {
  const [f, L] = edge(p, q); blocks(f, 0, L, G - 2.6, foot, 3.4, 1.5); panel(b, f, 0, L, 0, G - 2.6, 0, shade(basalt, .7)); panel(b, f, 0, L, foot, y1 - .5, 0, white); bar(b, f, -.12, L + .12, y1 - .5, y1 + .45, -.3, .14, shade(white, 1.08));
  const n = Math.max(1, Math.round(L / 5)); if (slits) for (let k = 0; k < n; k++) { const c = (k + .5) * L / n; for (let y = foot + .7; y + 2.2 < y1 - .6; y += 3.4) { panel(b, f, c - 1.1, c + 1.1, y, y + 1.9, .015, dark); for (const s of BOTH) panel(b, f, c + s * .52 - .47, c + s * .52 + .47, y + .08, y + 1.82, .03, jitter(b, k % 3 ? glass : pale, .1), k % 3 ? 0 : GLOW); bar(b, f, c - 1.2, c + 1.2, y + 1.9, y + 2.05, 0, .3, metal); } }
  for (let k = 1; k < n; k++) panel(b, f, k * L / n - .03, k * L / n + .03, foot, y1 - .5, .012, dim);
};
for (const [p, q] of [[[-27, -14.5], [-27, 22.4]], [[27.5, 22.4], [27.5, 0]], [[8, -14.5], [-27, -14.5]], [[8, 0], [8, -14.5]], [[27.5, 0], [8, 0]]]) facade(p, q, H);
for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if (i < 6 || j > 1) flat(mix(-27, 27.5, i / 9), Math.min(27.5, mix(-27, 27.5, (i + 1) / 9)), [-14.5, -7, 0, 11.2][j], [-7, 0, 11.2, 22.4][j], H + .02, jitter(b, terrace, .06));
flat(5.9, 8, -14.5, 0, H + .01, terrace); flat(23.2, 27.4, 6, 22.2, H + .05, 0xaaa79f);

// Terrace pergolas: a double beam along the west side, a rafter row to the north.
const post = (x, z, y = H, t = H + 2.9) => addBox(b, x - .16, x + .16, y, t, z - .16, z + .16, 0xc3c0b6, 0), beam = (x0, x1, z0, z1, y = H + 2.6, h = .45) => addBox(b, x0, x1, y, y + h, z0, z1, 0xcfccc2, 0, { bottom: true });
for (const x of [-26.8, -23.7]) { beam(x - .2, x + .2, -12.5, 22.6); for (let i = 0; i < 6; i++) post(x, -12 + i * 6.8); }
for (let i = 0; i < 8; i++) beam(-26.8, -23.7, -12.2 + i * 4.9, -11.9 + i * 4.9, H + 2.7, .3);
for (const [x, z, s] of [[-20.9, -5.8, 2.7], [-21, 19.2, 2.6]]) { for (const k of BOTH) { beam(x - s, x + s, z + k * s - .15, z + k * s + .15); beam(x + k * s - .15, x + k * s + .15, z - s, z + s); post(x + s, z + k * s); } }
beam(-24.5, 8, -14.3, -13.95); for (let i = 0; i < 20; i++) { const x = -24.2 + i * 1.68; beam(x - .09, x + .09, -15.4, -13.1, H + 3.05, .22); } for (let i = 0; i < 4; i++) post(-24 + i * 10.5, -14.1);

// Plant room with a row of skylights between the drums.
{ const y = H + 2.5; addBox(b, -1.6, 11, H, y, -2, 7.2, shade(white, .92), 0); flat(-1.3, 10.7, -1.7, 6.9, y + .02, terrace); addBox(b, 1.2, 9, y, y + .7, 1, 4.6, 0xb4b8b5, 0); for (let i = 0; i < 5; i++) { flat(1.4 + i * 1.52, 2.7 + i * 1.52, 1.2, 4.4, y + .74, jitter(b, 0x8ea2a8, .12)); } panel(b, wallFrame('front', 7.2), 3, 6, H + .1, H + 2.1, .02, dark); }

// Drums. rings: [y, reach]; glass: [y0, y1] glazed bands.
const drum = (cx, cz, R, T, { n = 30, rings = [], glazed = [], y0 = 0, slots = null }) => {
  const P = (k, y, r) => { const a = k / n * TAU; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
  const band = (k, y0, y1, r0, r1, hex, bucket = 0) => addQuad(b, P(k + 1, y0, r0), P(k, y0, r0), P(k, y1, r1), P(k + 1, y1, r1), hex, bucket);
  for (let k = 0; k < n; k++) {
    let y = y0; for (const [g0, g1] of glazed) { band(k, y, g0, R, R, k % 2 ? white : shade(white, .97)); band(k, g0, g1, R - .025, R - .025, jitter(b, k % 4 ? glass : pale, .12), k % 4 ? 0 : GLOW); addStrut(b, P(k, g0, R), P(k, g1, R), .05, 0xb7bbb8, 0); y = g1; }
    band(k, y, T, R, R, k % 2 ? white : shade(white, .97));
    for (const [y, d, h] of rings) { band(k, y, y + h, R + d, R + d, 0xd4d1c8); addQuad(b, P(k, y + h, R + d), P(k, y + h, R - .2), P(k + 1, y + h, R - .2), P(k + 1, y + h, R + d), 0xc6c3b9); addQuad(b, P(k, y, R - .2), P(k, y, R + d), P(k + 1, y, R + d), P(k + 1, y, R - .2), 0x96938a); }
    addQuad(b, P(k + 1, T, R), P(k, T, R), P(k, T, R - .4), P(k + 1, T, R - .4), 0xc6c3b9); band(k, T, T - .35, R - .4, R - .4, greenDark);
    addTri(b, P(k + 1, T - .35, R - .4), P(k, T - .35, R - .4), [cx, T - .25, cz], jitter(b, green, .025));
    if (slots && slots(k)) { const [a, c] = [y0 + 1.2, T - 2.2]; addQuad(b, P(k + .7, a, R + .015), P(k + .3, a, R + .015), P(k + .3, c, R + .015), P(k + .7, c, R + .015), glass); }
  }
};
// Sea drum: three white ring ledges, glazed lookout under the top one.
const T = G + 15, sx = 19, sz = -2.2;
drum(sx, sz, 9.3, T, { rings: [[G + 7.7, .26, .24], [T - 5, .28, .35], [T - 1.7, .32, .4]], glazed: [[T - 4.6, T - 1.75]], slots: k => k > 14 && k < 30 && k % 3 === 0 });
for (let j = 0; j < 3; j++) for (let k = 0; k < 24; k++) { const a = (k + .5) / 24 * TAU, r = 9.36; if (sz + Math.sin(a) * r > 1 && sx + Math.cos(a) * r < 27) continue; const q = (o, y) => { const e = (k + .5 + o) / 24 * TAU; return [sx + Math.cos(e) * r, y, sz + Math.sin(e) * r]; }, y = G - 2 + j * 1.85; addQuad(b, q(.48, y), q(-.48, y), q(-.48, y + 1.8), q(.48, y + 1.8), jitter(b, basalt, .16)); }
// Exhibition drum with the glass pyramid.
{ const cx = -11.2, cz = 8.3, Y = G + 11.8, r = 6.9, a0 = -.62; drum(cx, cz, 9.6, Y, { y0: H, rings: [[Y - .28, .1, .28]] });
  const c = [0, 1, 2, 3].map(i => [cx + Math.cos(a0 + i * TAU / 4) * r, cz + Math.sin(a0 + i * TAU / 4) * r]), top = [cx, Y + 3.3, cz], y = Y - .3;
  for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], A = [p[0], y + .35, p[1]], C = [q[0], y + .35, q[1]], v = (s, t) => [0, 1, 2].map(j => mix(mix(A[j], C[j], s), top[j], t)); addQuad(b, C.map((v, j) => j === 1 ? y : v), A.map((v, j) => j === 1 ? y : v), A, C, 0xcfd2cf);
    for (let t = 0; t < 4; t++) { const m = 4 - t; for (let s = 0; s < m; s++) { const e = (k, l) => v(l >= 4 ? 0 : k / (4 - l), l / 4), hex = jitter(b, i % 2 ? 0x7d98a2 : 0x9fb2b8, .07); addTri(b, e(s + 1, t), e(s, t), e(s, t + 1), hex, (s + t) % 2 ? 0 : GLOW); if (s < m - 1) addTri(b, e(s + 1, t), e(s, t + 1), e(s + 1, t + 1), hex, 0); } }
    addStrut(b, A, top, .09, 0xd6d8d5, 0); for (const s of [1, 2, 3]) addStrut(b, v(s / 4, 0), top, .045, 0xd6d8d5, 0); }
}
// West wing: square, green roof with a raised kerb, a link to the main block.
{ const x0 = -50.3, x1 = -30.4, z0 = -8, z1 = 12.4, Y = G + 11.6;
  flat(x0, x1, z0, z1, Y + .02, green); for (const [a, c, d, e] of [[-46.4, -34.6, -5.6, -5.3], [-46.4, -34.6, 9.2, 9.5], [-46.7, -46.4, -5.6, 9.5], [-34.6, -34.3, -5.6, 9.5]]) addBox(b, a, c, Y, Y + .4, d, e, greenDark, 0); flat(-46.4, -34.6, -5.3, 9.2, Y + .06, shade(green, .93));
  addBox(b, -30.4, -27, 0, H - .4, -10.5, -6.6, white, 0); addBox(b, -31, -27.6, H - .4, H + 1.9, -10, -7.2, 0xc3c0b6, 0);
  addBox(b, -51, -37, 0, F + .58, 19, 25, shade(white, .85), 0); const y = F + .58; addQuad(b, [-51.3, y, 25.3], [-36.7, y, 25.3], [-36.7, y + 1, 22], [-51.3, y + 1, 22], 0xb9c3c6); addQuad(b, [-36.7, y, 18.7], [-51.3, y, 18.7], [-51.3, y + 1, 22], [-36.7, y + 1, 22], 0x8fa5b0); for (const s of BOTH) { const x = -44 + s * 7, v = [[x, y, 25], [x, y, 19], [x, y + .95, 22]]; addTri(b, ...(s > 0 ? v : v.reverse()), white); } for (let i = 0; i < 4; i++) panel(b, wallFrame('front', 25), -49.6 + i * 3.3, -47.4 + i * 3.3, F - 1.5, F + .18, .02, glass); }

// On the full-width brushed-metal fascia the Korean letters precede
// the smaller English ones. Both are plain strokes, no logo or image.
signText(b, wallFrame('front',26.2), '해녀박물관', .52, H-.665, .565, { d:.046, hex:0xceb88e, bucket:GLOW, w:.144, gap:.145 });

async function museum() {
  const root = path.resolve(import.meta.dirname, '..');
  const source = path.join(root, 'scripts/blender/gen_hero_jeju_haenyeo_museum.py');
  const file = path.join(process.env.HERO_OUT || path.join(root, 'public/models/heroes'), id + '.glb');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'haenyeo-')), raw = path.join(temp, id + '.glb');
  const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
  const base = path.join(temp, 'shell.json');
  let doc;
  try {
    const groups = b.buckets.map(({ key, pos, idx, color }) => ({ key, pos, idx, color }));
    fs.writeFileSync(base, JSON.stringify({ groups, plan }));
    execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
      '--python-exit-code', '1', '-P', source, '--', raw, base], { stdio: 'inherit' });
    doc = await io.read(raw);
  } finally {
    if (fs.existsSync(base)) fs.unlinkSync(base);
    if (fs.existsSync(raw)) fs.unlinkSync(raw);
    fs.rmdirSync(temp);
  }

  const [node] = doc.getRoot().listNodes(), [prim] = node.getMesh().listPrimitives();
  const p = prim.getAttribute('POSITION'), n = prim.getAttribute('NORMAL');
  const uv = prim.getAttribute('TEXCOORD_0'), scale = .002;
  if (p.getArray().some(v => Math.abs(v) > scale*32767)) throw Error('Museum outside the local grid');
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  p.setArray(Int16Array.from(p.getArray(), v => Math.round(v/scale)));
  n.setArray(Int8Array.from(n.getArray(), v => Math.round(v*127))).setNormalized(true);
  if (uv.getArray().some(t => !(t >= 0 && t <= 1))) throw Error('Museum atlas overflow');
  uv.setArray(Uint8Array.from(uv.getArray(), v => Math.round(v*255))).setNormalized(true);
  const tint = prim.getAttribute('COLOR_0');
  if (!tint || prim.getAttribute('COLOR_1')) throw Error('Expected one museum tint');
  const colours = tint.getArray();
  const divisor = colours instanceof Uint16Array ? 65535 : (colours instanceof Uint8Array ? 255 : 1);
  if (colours.every(v => v === divisor)) throw Error('Missing original roof colours');
  tint.setArray(Uint8Array.from(colours, v => Math.round(v*255/divisor))).setNormalized(true);
  node.setScale([scale, scale, scale]);
  weldPrimitive(prim, { overwrite: true });
  const material = prim.getMaterial();
  material.getMetallicRoughnessTextureInfo().setMinFilter(9728);
  material.setDoubleSided(false);
  material.setExtras({ receiveShadow: true });

  // Put every complete structural surface before the thin metalwork. The
  // existing runtime draws a prefix of the very same index buffer at distance.
  const detail = prim.getAttribute('_DETAIL'), tier = detail.getArray();
  const idx = prim.getIndices(), rawIndices = idx.getArray(), parts = [[], []];
  for (let i = 0; i < rawIndices.length; i += 3) {
    const a = rawIndices[i], b = rawIndices[i+1], c = rawIndices[i+2], t = tier[a];
    if (!parts[t] || t !== tier[b] || t !== tier[c]) throw Error('Bad museum detail boundary');
    parts[t].push(a, b, c);
  }
  detail.dispose();
  idx.setArray(rawIndices.constructor.from(parts.flat()));
  node.setExtras({ standardCount: parts[0].length, detailWithin: 225, everyDevice: true });
  const packed = await io.writeBinary(doc), stats = inspectGlb(packed);
  const { errors } = checkGlbStats(stats, 'landmark', id), { issues } = await validateBytes(packed);
  if (errors.length || issues.numErrors || issues.numWarnings) {
    throw Error(JSON.stringify([errors, issues.messages.slice(0,5)]));
  }
  const standard = parts[0].length / 3;
  if (!standard || standard > 3130 || stats.tris > 10307 || stats.drawCalls !== 1 ||
      packed.length > 555000 || Math.abs(stats.min[0] + 51.3) > .15 ||
      Math.abs(stats.max[0] - 29) > .15) throw Error('Museum shape or budget changed ' + JSON.stringify(stats));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, packed);
  const bytes = markHeritageGlb(id, file);
  return { id, standard, full: stats.tris, drawCalls: stats.drawCalls, bytes, min: stats.min, max: stats.max };
}

console.log(await museum());
