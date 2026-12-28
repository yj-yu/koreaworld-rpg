// Run node scripts/gen-iksan-jewelry-museum.mjs with Blender 4.3 on PATH.
// Iksan Jewelry Museum, Wanggung (opened 2002), laid out from above: a dark
// faceted pyramid turned 45 degrees to the street, set through a lower block
// with sloping glass corners, a long green barrel roof behind, a strip building
// with a rounded green roof along the plaza, and a covered bridge to the round
// hall of jewellery shops in the north. The front (+z) faces the plaza.
// Heights come from shadow lengths and are estimates, as are walls, doors and
// windows. One draw. Ground at the pivot is y = 9.6.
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

import { BOTH, GLOW, addBox, addQuad, addStrut, addTri, bar, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2002, [.6, .58, .52]), id = 'iksan-jewelry-museum';
const slate = 0x647283, diamond = 0x245573, seam = 0x8b959b, glass = 0x4d6e73, pale = 0x93a7a6, granite = 0xaaa192, plinth = 0x7f776c, frame = 0x6d787c, white = 0xc4c3bc, green = 0x4c9a62, sea = 0x568f85;
const mix = (a, c, t) => a + (c - a) * t, lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const E = [.777, -.629], S = [.629, .777], A = [-23.8, 14.4], at = (x, z, y) => [A[0] + x * E[0] + z * S[0], y, A[1] + x * E[1] + z * S[1]];
// Wall frame from p to q, seen from outside left to right.
function edge(p, q) {
  const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  return { len, f: (u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d] };
}
// Flat polygon looking up.
function up(P, y, hex) {
  let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; });
  const v = (a > 0 ? [...P].reverse() : P).map(p => [p[0], y, p[1]]);
  for (let i = 1; i < v.length - 1; i++) addTri(b, v[0], v[i], v[i + 1], hex);
}
// Glazed wall: panes and thin mullions.
function glaze(e, u0, u1, y0, y1, n, m, lit = .3) {
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const on = b.rng() < lit, w = (u1 - u0) / n, h = (y1 - y0) / m; panel(b, e.f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, .02, on ? shade(0x8b9b98, .8 + b.rng() * .3) : jitter(b, glass, .16), on ? GLOW : 0); }
  for (let i = 0; i <= n; i++) { const u = mix(u0, u1, i / n); panel(b, e.f, u - .05, u + .05, y0, y1, .07, frame); }
  for (let j = 1; j < m; j++) { const y = mix(y0, y1, j / m); panel(b, e.f, u0, u1, y - .05, y + .05, .08, frame); }
}

// Great pyramid: square to north, apex over the hall. The street front and the
// north wall of the lower block cut its corners off.
function cut(P, hex) {
  for (const [s, m] of [[1, 35], [-1, 10.6]]) { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = m - s * p[2], c = m - s * q[2]; if (a >= 0) o.push(p); if (a * c < 0) o.push(lerp(p, q, a / (a - c))); }); P = o; }
  for (let i = 1; i < P.length - 1; i++) addTri(b, P[0], P[i], P[i + 1], hex);
}
const facets = [], R = 20, TIP = 26.4, FOOT = 3.4, N = 9;
for (let q = 0; q < 4; q++) {
  const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q], g = (u, y, d) => at(u * c + d * s, -u * s + d * c, y);
  const v = (i, j, k = 0) => { const t = j / N, u = (2 * i + j) / N - 1; return g(u * R, mix(FOOT, TIP, t) + k, R * (1 - t) + k); };
  const start = b.buckets[0].idx.length;
  for (let j = 0; j < N; j++) for (let i = 0; i < N - j; i++) {
    cut([v(i, j), v(i + 1, j), v(i, j + 1)], jitter(b, diamond, .13));
    if (i < N - j - 1) cut([v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)], jitter(b, diamond, .13));
  }
  facets.push([start, b.buckets[0].idx.length]);
  cut([g(-R, 0, R), g(R, 0, R), g(R, FOOT, R), g(-R, FOOT, R)], plinth);
  const o = g(R, FOOT, R), t = o[2] > 35.2 ? (o[2] - 35.2) / (o[2] - A[1]) : o[2] < -10.7 ? (-10.7 - o[2]) / (A[1] - o[2]) : 0; addStrut(b, lerp(o, [A[0], TIP, A[1]], t), [A[0], TIP, A[1]], .13, seam);
}
for (const k of BOTH) addStrut(b, [A[0] + k * .5, TIP - .7, A[1]], [A[0] + k * .5, TIP + .6, A[1]], .16, white);

// Lower block with sloping glass bands round its corners.
const U0 = -32.8, V0 = -10.7, V1 = 35.1, UC = -13.2, UE = 3.4, OUT = 13.6, IN = 16.6, F = 6.6;
{
  const roof = [[-26.1, -5.6], [UE, -5.6], [UE, 17.5], [-2.4, 16.6], [UC, 26.8], [UC, 30.3], [-26.1, 30.3]]; up(roof, IN, slate);
  for (let i = 2; i < 5; i++) { const e = edge(roof[i + 1], roof[i]); panel(b, e.f, 0, e.len, 8, IN, 0, slate); panel(b, e.f, 0, e.len, IN - .3, IN + .05, .04, seam); }
  addQuad(b, [UC, 0, V1], [UC, 0, 30.3], [UC, IN, 30.3], [UC, OUT, V1], shade(granite, .8));
  const band = (p, q, r, s, n) => { // p-q outer edge, s-r inner edge
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const z = (t, k) => lerp(lerp(p, q, t), lerp(s, r, t), k), on = b.rng() < .22;
      addQuad(b, z(i / n, j / 2), z((i + 1) / n, j / 2), z((i + 1) / n, (j + 1) / 2), z(i / n, (j + 1) / 2), on ? shade(pale, .85) : jitter(b, 0x5f7f7f, .13), on ? GLOW : 0);
    }
    for (let i = 0; i <= n; i++) { const o = lerp(p, q, i / n), t = lerp(s, r, i / n), d = q.map((v, m) => (v - p[m]) / 260); const l = (a, k) => [a[0] + d[0] * k, a[1] + .06, a[2] + d[2] * k]; addQuad(b, l(o, -1), l(o, 1), l(t, 1), l(t, -1), seam); }
    addStrut(b, p, q, .2, white); addStrut(b, s, r, .17, white);
  };
  band([U0, OUT, V1], [UC, OUT, V1], [UC, IN, 30.3], [-26.1, IN, 30.3], 8);
  band([U0, OUT, V0], [U0, OUT, V1], [-26.1, IN, 30.3], [-26.1, IN, -5.6], 16);
  band([UE, OUT, V0], [U0, OUT, V0], [-26.1, IN, -5.6], [UE, IN, -5.6], 12);
  addStrut(b, [U0, OUT, V1], [-26.1, IN, 30.3], .2, white); addStrut(b, [U0, OUT, V0], [-26.1, IN, -5.6], .2, white);
  const front = edge([U0, V1], [UC, V1]), north = edge([UE, V0], [U0, V0]), east = edge([UE, 18.5], [UE, V0]);
  for (const e of [front, north, east]) panel(b, e.f, 0, e.len, 0, F, 0, plinth);
  glaze(front, 0, front.len, F, OUT, 10, 3, .4); glaze(north, 17, north.len, F, OUT, 9, 3);
  panel(b, east.f, 0, east.len, F, IN, 0, granite); glaze(east, 0, 10.5, 12.5, IN - .4, 4, 1);
  // The entrance name uses the wording on the site's visitor map.
  bar(b, front.f, 5.2, 14.4, 9.99, 11.6, 2.88, 3.12, 0x2e4453);
  signText(b, front.f, '보석박물관', 9.8, 10.25, 1.09, { d: 3.16, hex: 0xe8e2d3, bucket: GLOW });
  // The new steps, recessed doors and canopy are in the Blender pass.
}
// Glass crystal between the two dark volumes.
{ const y = IN, P = [[-26.1, y, -4.9], [-19.8, y, .2], [-18.4, y + 1.2, 9.2], [-27.8, y, 3.3]].reverse(), t = [-22.6, y + 3.9, 3.2]; P.forEach((p, i) => { const q = P[(i + 1) % 4], m = lerp(p, q, .5); addTri(b, p, m, t, jitter(b, 0xaab5b0, .1), GLOW); addTri(b, m, q, t, jitter(b, 0x9aa8a5, .1), GLOW); addStrut(b, p, t, .08, white); }); }

// Long vaults: a profile of [z, y, left end], ribbed along x, with end walls.
function vault(P, x1, n, hex, wall, y0 = 0) {
  for (let k = 0; k < P.length - 1; k++) {
    const [z, y, l] = P[k], [z2, y2, l2] = P[k + 1];
    for (let i = 0; i < n; i++) { const a = mix(l, x1, i / n), c = mix(l, x1, (i + 1) / n), d = mix(l2, x1, i / n), e = mix(l2, x1, (i + 1) / n); addQuad(b, [a, y, z], [c, y, z], [e, y2, z2], [d, y2, z2], jitter(b, hex(k), .045)); }
    addQuad(b, [l2, y0, z2], [l, y0, z], [l, y, z], [l2, y2, z2], wall); addQuad(b, [x1, y0, z], [x1, y0, z2], [x1, y2, z2], [x1, y, z], wall);
  }
  for (let i = 1; i < n; i++) for (let k = 0; k < P.length - 1; k++) { const [z, y, l] = P[k], [z2, y2, l2] = P[k + 1], a = mix(l, x1, i / n), d = mix(l2, x1, i / n); addQuad(b, [a - .07, y + .06, z], [a + .07, y + .06, z], [d + .07, y2 + .06, z2], [d - .07, y2 + .06, z2], shade(hex(k), .7)); }
}
// Exhibition hall under the green barrel roof.
vault([[7, 16.7, -4], [5, 18.5, -5.5], [1.5, 20, -8.7], [-2.6, 20.6, -12.7], [-7, 20, -12.5], [-10.5, 18.5, -12.4], [-12.5, 16.7, -12.3]], 35.9, 11, k => [0x48915c, green, 0x57a56a, 0x5caa70, 0x57a56a, green][k], granite);
{
  const n = edge([35.9, -12.5], [-12.3, -12.5]), s = edge([UE, 7], [35.9, 7]), e = edge([35.9, 7], [35.9, -12.5]);
  panel(b, n.f, 0, n.len, 0, 16.7, 0, granite); panel(b, s.f, 0, s.len, 0, 16.7, 0, granite);
  for (const w of [n, s, e]) { bar(b, w.f, 0, w.len, 16.3, 16.8, 0, .4, 0x3f7a50); for (let u = 4; u < w.len - 3; u += 5.5) { panel(b, w.f, u - .06, u + .06, 5, 16.3, .03, plinth); if (w !== s) { panel(b, w.f, u + 1.2, u + 4.2, 13.6, 15.3, .05, b.rng() < .4 ? pale : glass, b.rng() < .4 ? GLOW : 0); } } }
  panel(b, e.f, 8, 11.5, 10, 14, .06, 0x5d666b);
}
// Sunken court between hall and strip with two cooling towers.
{
  up([[UE, 7], [35.2, 7], [35.2, 17.5], [UE, 17.5]], 13, 0x4b7059); panel(b, edge([35.2, 17.5], [35.2, 7]).f, 0, 10.5, 0, 13.5, 0, granite);
  for (const [x, z] of [[20.3, 12.8], [25.8, 13.1]]) { addCyl(x, z, 2.3, 13, 15.6, 0xb5b6b0, 12); addCyl(x, z, 1.5, 15.62, 15.66, 0x4f5659, 12); }
}
function addCyl(x, z, r, y0, y1, hex, n) { const p = [...Array(n)].map((_, i) => [x + r * Math.cos(i * 2 * Math.PI / n), z + r * Math.sin(i * 2 * Math.PI / n)]); if (y1 - y0 > .1) p.forEach((v, i) => panel(b, edge(p[(i + 1) % n], v).f, 0, 2 * r * Math.sin(Math.PI / n), y0, y1, 0, jitter(b, hex, .05))); up(p, y1, hex); }

// Strip building along the plaza under its rounded sea-green roof.
{
  const x1 = 35.2, Z = 37.2; vault([[Z, 12.2, -11.7], [35.6, 14, -12], [32.4, 15.2, -12.5], [26.8, 15.9, -13.2], [22, 16, -8], [17.2, 15.5, -2.2]], x1, 13, k => [0x3f8058, 0x4a8a6b, sea, 0x5f988f, sea][k], granite);
  const f = edge([-11.7, Z], [x1, Z]); panel(b, f.f, 0, f.len, 0, 12.2, 0, granite);
  for (const [u, w] of [[13, 1.2], [23, 2.6]]) for (let i = 0; i < 2; i++) { const q = 16.05; addQuad(b, [u + i * 3 - 11, q, 26], [u + i * 3 - 11 + w, q, 26], [u + i * 3 - 11 + w, q + .08, 22.3], [u + i * 3 - 11, q + .08, 22.3], pale); }
}

// Covered white bridge and the low green-roofed link.
{
  // The glazed walkway and its trussed arch are in the Blender pass.
  const P = [[-35.3, -32.3], [2, -35.5], [2, -46.5], [-35.3, -43.4]], y = 12.6; up(P, y, 0x4f8261);
  const south = edge(P[0], P[1]), end = edge(P[3], P[0]), back = edge(P[2], P[3]);
  for (const e of [south, end, back]) { panel(b, e.f, 0, e.len, 0, y, 0, white); bar(b, e.f, -.1, e.len + .1, y, y + .6, -.4, .12, white); }
  for (let i = 0; i < 9; i++) { const u = 1.2 + i * 4; panel(b, south.f, u, u + 3.2, 9.6, 11.4, .04, i % 3 ? glass : pale, i % 3 ? 0 : GLOW); if (i < 5) panel(b, south.f, u, u + 3.2, 5.6, 7.6, .04, glass); }
  glaze(end, 1.2, end.len - 1.2, 3.2, 7.2, 5, 1, .6);
}
// Round hall of jewellery shops with a pale flat roof.
{
  const C = [-4, -72], r = 32, n = 20, a0 = -Math.PI / 2 + Math.asin(13 / r), a1 = -Math.PI - Math.atan2(25, 20), P = [];
  for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n); P.push([C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)]); }
  P.push([-9, -46.4], [2, -46.4], [2, -39], [9.6, -39]); const y = 19.4; up(P, y - .5, 0xb3b3ac);
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], e = edge(p, q), round = i < n;
    panel(b, e.f, 0, e.len, 0, y, 0, round ? jitter(b, white, .03) : white); bar(b, e.f, 0, e.len, y - .5, y + .5, -.5, .15, shade(white, 1.06));
    if (e.len < 8 && !round) return;
    const m = Math.max(1, Math.round(e.len / 5)), w = e.len / m;
    for (let k = 0; k < m; k++) for (const h of [9.6, 14.4]) { if (h < 10 && i < 5) continue; const lit = b.rng() < .3; panel(b, e.f, k * w + .25, (k + 1) * w - .25, h, h + 2.6, .04, lit ? pale : jitter(b, glass, .12), lit ? GLOW : 0); }
  });
  for (const x of [-20.7, -7.9]) { const h = 5.4, z = -73.3, T = [[x - h, y - .5, z + h], [x + h, y - .5, z + h], [x + h, y - .5, z - h], [x - h, y - .5, z - h]], t = [x, y + 2.2, z]; T.forEach((p, i) => { const q = T[(i + 1) % 4]; addTri(b, p, q, t, jitter(b, i % 2 ? 0x9a978c : 0xb0aca0, .05)); addStrut(b, p, q, .2, white); }); }
  addBox(b, -8, -1, y - .5, y + 2.2, -60, -53.5, 0x4d6791); addBox(b, 1, 6.5, y - .5, y + 1.6, -58, -50, 0x9b9d9a); addBox(b, 3, 7, y - .5, y + 1.3, -97, -92, 0x7d8387);
}

async function museum() {
  const root = path.resolve(import.meta.dirname, '..');
  const source = path.join(root, 'scripts/blender/gen_hero_iksan_jewelry_museum.py');
  const file = path.join(process.env.HERO_OUT || path.join(root, 'public/models/heroes'), id + '.glb');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'iksan-')), raw = path.join(temp, id + '.glb');
  const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
  const base = path.join(temp, 'shell.json');
  let doc;
  try {
    // Keep the measured footprint, roof profiles, cut pyramid, hall, shops and
    // sign as the source geometry. Blender adds the close-up architecture.
    fs.writeFileSync(base, JSON.stringify(b.buckets.map(({ key, pos, idx, color }) =>
      ({ key, pos, idx, color, facets: key === 'matte' ? facets : [] }))));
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
  const uv = prim.getAttribute('TEXCOORD_0'), scale = .004;
  if (p.getArray().some(v => Math.abs(v) > scale*32767)) throw Error('Museum outside the local grid');
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  p.setArray(Int16Array.from(p.getArray(), v => Math.round(v/scale)));
  n.setArray(Int8Array.from(n.getArray(), v => Math.round(v*127))).setNormalized(true);
  uv.setArray(Uint8Array.from(uv.getArray(), v => Math.round(v*255))).setNormalized(true);
  const tint = prim.getAttribute('COLOR_0');
  if (!tint || prim.getAttribute('COLOR_1')) throw Error('Expected one museum tint');
  const colours = tint.getArray();
  const divisor = colours instanceof Uint16Array ? 65535 : (colours instanceof Uint8Array ? 255 : 1);
  if (colours.every(v => v === divisor)) throw Error('Missing pyramid glass colour');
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
  if (!standard || standard > 3450 || stats.tris > 11105 || stats.drawCalls !== 1 ||
      packed.length > 570000 || Math.abs(stats.max[1] - 27) > .01 ||
      Math.abs(stats.max[2] - 45.9) > .005) throw Error('Museum shape or budget changed ' + JSON.stringify(stats));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, packed);
  const bytes = markHeritageGlb(id, file);
  return { id, standard, full: stats.tris, drawCalls: stats.drawCalls, bytes, min: stats.min, max: stats.max };
}

console.log(await museum());
