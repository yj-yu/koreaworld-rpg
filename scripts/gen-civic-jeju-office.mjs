// Main building of Jeju Provincial Government in Yeon-dong.
// Run node scripts/gen-civic-jeju-office.mjs with Blender 4.3 on PATH.
// Retain the mapped shell, 18.5 m and 21.8 m roof levels, planters, Hangul,
// garden and solar arrays. The north portico, tiled eaves and basalt piers
// follow photographs from the National Museum of Korean Contemporary History.
// Window sizes, slope profiles and lighting are estimates. See the Python source.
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
import { GLOW, addBox, addPolyFrustum, addQuad, bar, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { id, plan } from './lib/jeju-office.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

// +z is north here (the entry is turned round); ground at the pivot is y = 5.5.
const b = startModel(1980, [.62, .54, .4]), G = 5.5, E = G + plan.sill;
const stone = 0xc3c0b6, pale = 0xd0cdc4, white = 0xd6d4cc, alu = 0x9aa1a3, glass = 0x47606c, green = 0x3f8560, greenD = 0x4a6a5e, cream = 0xb9b2a4, soil = 0x605a40;
const mix = (a, c, t) => a + (c - a) * t, q4 = (p, q, r, s, hex, k = 0) => addQuad(b, p, q, r, s, hex, k);
// Wall between two [x, z] points; it faces +Z when it runs towards +X.
const wall = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = (q[0] - p[0]) / L, s = (q[1] - p[1]) / L, f = (u, y, d = 0) => [p[0] + c * u - s * d, y, p[1] + s * u + c * d]; f.L = L; return f; };
const flat = (x0, x1, z0, z1, y, hex) => q4([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
const pane = (f, u0, u1, y0, y1, d, lit = .2, hex = glass) => { const on = b.rng() < lit; panel(b, f, u0, u1, y0, y1, d, on ? shade(0x80918f, .85 + b.rng() * .25) : jitter(b, hex, .15), on ? GLOW : 0); };
// Storeys of windows in a cladding: glass bands (gap 0) or single openings.
function storeys(f, u0, u1, y0, y1, rows, cols, { hex = stone, sill = .36, gap = 0, lit = .18, tint = glass, fin = 0, finHex = hex, skip = () => false } = {}) {
  const h = (y1 - y0) / rows, w = (u1 - u0) / cols; panel(b, f, u0, u1, y0, y1, 0, hex);
  for (let j = 0; j < rows; j++) { let run = 0;
    if (!gap) panel(b, f, u0 + .06, u1 - .06, y0 + (j + sill) * h, y0 + (j + .96) * h, .03, shade(tint, 1.05));   // seen from afar
    for (let i = 0; i < cols; i++) { if (skip(i, j)) { run = 0; continue; } if (gap) { pane(f, u0 + (i + gap) * w, u0 + (i + 1 - gap) * w, y0 + (j + sill) * h, y0 + (j + .94) * h, .04, lit, tint); continue; }
      if (i % 3 === 0) run = Math.min(3, cols - i); if (run) { pane(f, u0 + i * w + .06, u0 + (i + 1) * w - .06, y0 + (j + sill) * h, y0 + (j + .96) * h, .08, lit, tint); } } }
  if (fin) for (let i = 0; i <= cols; i += fin) { const u = u0 + i * w; q4(f(u - .22, y0, .45), f(u + .22, y0, .45), f(u + .22, y1, .45), f(u - .22, y1, .45), finHex); q4(f(u + .22, y0, .45), f(u + .22, y0, 0), f(u + .22, y1, 0), f(u + .22, y1, .45), shade(finHex, .85)); q4(f(u - .22, y0, 0), f(u - .22, y0, .45), f(u - .22, y1, .45), f(u - .22, y1, 0), shade(finHex, .85)); }
}
// Parapet: outer band, top and inner face along a closed outline.
function parapet(pts, y, h, tiledSide) {
  const out=.5, t=.45;
  pts.forEach((p,i) => {
    if (i === tiledSide) return;
    const f = wall(p,pts[(i+1)%4]), L=f.L;
    panel(b,f,-out,L+out,y-1.1,y+h,out,white);
    q4(f(-out,y-1.1,0),f(L+out,y-1.1,0),f(L+out,y-1.1,out),f(-out,y-1.1,out),shade(white,.8));
    q4(f(-out,y+h,out),f(L+out,y+h,out),f(L-t,y+h,-t),f(t,y+h,-t),shade(white,1.08));
    q4(f(L-t,y,-t),f(t,y,-t),f(t,y+h,-t),f(L-t,y+h,-t),shade(white,.75));
  });
}
// Tilted solar rows on a roof: long along x.
const solar = (x0, x1, z0, z1, y, n = 1, { tilt = .9, cols = 4 } = {}) => { const d = (z1 - z0) / n; for (let k = 0; k < n; k++) { const a = z0 + k * d + .25, c = a + d - .7; for (let i = 0; i < cols; i++) { const u = mix(x0, x1, i / cols), v = mix(x0, x1, (i + 1) / cols) - .12; q4([u, y + .5, c], [v, y + .5, c], [v, y + .5 + tilt, a], [u, y + .5 + tilt, a], jitter(b, 0x2b3645, .13)); } q4([x1, y, a], [x0, y, a], [x0, y + .5 + tilt, a], [x1, y + .5 + tilt, a], 0x6d7478); } };
function block(u0, u1, v0, v1, lo, top, rows, { roof = green, bay = 1.9, sides = 15, sill = .38, lit = .2, fin = 1, hex = stone, ph = .9, tiledSide = -1 } = {}) {
  const o = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
  o.forEach((p, i) => { if (!(sides >> i & 1)) return; const f = wall(p, o[(i + 1) % 4]), n = Math.max(2, Math.round((f.L - 2.4) / bay)); panel(b, f, 0, f.L, 0, top - .9, -.02, hex); storeys(f, 1.2, f.L - 1.2, lo, top - 1, rows, n, { sill, lit, fin, finHex: pale, hex }); });
  if (sides === 1) return;
  flat(u0, u1, v0, v1, top, roof); parapet(o, top, ph, tiledSide);
}
const NT = G + 12.4, WT = G + 13.6, CT = G + 18.5, ST = G + 21.8;
// South range (tallest), its roof garden inside a white kerb. Blender
// fills the fourth elevation and canopy, including both structural posts.
block(-20.3, 28.1, -24.5, -10.8, G + 1.8, ST, 5, { roof: 0x6e6a62, bay: 2.55, lit: .24, sides: 11, tiledSide: 2 }); flat(-18.4, 26.2, -23, -12.4, ST + .1, soil);
for (let i = 0; i < 9; i++) flat(-16 + i * 4.8, -13.4 + i * 4.8, -21.4 + i % 3 * 2, -17.6 + i % 3 * 2, ST + .14, [0x55603c, 0x6f6646, 0x47543a][i % 3]); flat(-18, 26, -16.2, -15.2, ST + .16, 0x99938a);
for (let i = 0; i < 7; i++) addBlob(b, { x: -15 + i * 6.4, y: ST + .5, z: -19.6 + i % 2 * 5, rx: 1.3, ry: .8, rz: 1.1, hex: [0x4c5f3a, 0x5b6a41, 0x6a6440][i % 3], sub: 0, seed: i });
// Middle block with solar tables behind a kerb, plant at the ends.
block(-16.6, 25.4, -10.8, 12.4, G + 9, CT, 2, { roof: greenD, sides: 1, bay: 2.4 }); block(-16.6, 25.4, -10.8, 12.4, G, CT, 4, { roof: greenD, sides: 10, bay: 2.6, tiledSide: 0 });
for (const [p, q] of [[[-14.4, 10.4], [23.2, 10.4]], [[23.2, 10.4], [23.2, -8]], [[23.2, -8], [-14.4, -8]], [[-14.4, -8], [-14.4, 10.4]]]) bar(b, wall(p, q), 0, wall(p, q).L, CT, CT + .6, -.35, 0, white);
solar(-13.4, 22.2, -7.2, 9.6, CT, 6, { cols: 9, tilt: .55 }); addBox(b, -16, -14.8, CT, CT + 2.2, -4, 4, alu); addBox(b, 23.8, 24.9, CT, CT + 2.2, -4, 4, alu);
// Lower stair wings, east and west.
block(25.4, 35.4, -9.6, 11, G - .6, WT, 4, { sides: 7, bay: 2.5, fin: 2 }); block(-24.7, -16.6, -10.8, 9.6, G + .4, WT, 4, { sides: 13, bay: 2.5, fin: 2 });
for (const [u, v] of [[30.4, 8.6], [-20.7, 7]]) addBox(b, u - 2.4, u + 2.4, WT, WT + 2.4, v - 2, v + 1, stone);
const V = 22.4, L1 = E + 4;
block(-23.6, 30.4, 12.4, V, L1, NT, 3, { roof: cream, bay: 2.4, sides: 10, tiledSide: 0 });
[[-16, 3.1], [-7.6, 2.5], [2.6, 4], [12, 2.6], [20.6, 3.8]].forEach(([u, r], i) => { addPolyFrustum(b, { cx: u, cz: 17.2, y0: NT, y1: NT + .35, r0: r, r1: r, sides: 18, hex: 0xa39a8a }); addPolyFrustum(b, { cx: u, cz: 17.2, y0: NT, y1: NT + .38, r0: r * .82, r1: r * .82, sides: 18, hex: cream }); addPolyFrustum(b, { cx: u, cz: 17.2, y0: NT, y1: NT + (i % 2 ? .4 : .7), r0: r * .45, r1: r * .4, sides: 12, hex: i % 2 ? 0xc6c0b4 : soil }); });
const sign = wall([-5.8, 33.4], [10.6, 33.4]);
signText(b, sign, '제주특별자치도청', 8.2, E + 4.36, .78, { d: .045, hex: 0xdce1e6, gap: .16 });
// Three bare flagpoles on the west side of the porch.
for (let i = 0; i < 3; i++) { const u = 15.4 + i * 2; addPolyFrustum(b, { cx: u, cz: 31, y0: 0, y1: E - .8, r0: .5, r1: .5, sides: 8, hex: 0x8b867d }); addPolyFrustum(b, { cx: u, cz: 31, y0: E - .8, y1: E + 11, r0: .09, r1: .05, sides: 6, hex: 0xbcc0c0 }); }

async function office() {
  const root = path.resolve(import.meta.dirname, '..');
  const source = path.join(root, 'scripts/blender/gen_hero_civic_jeju_office.py');
  const file = path.join(process.env.HERO_OUT || path.join(root, 'public/models/heroes'), id + '.glb');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'jeju-office-')), raw = path.join(temp, id + '.glb');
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
  if (p.getArray().some(v => Math.abs(v) > scale*32767)) throw Error('Office outside the local grid');
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  p.setArray(Int16Array.from(p.getArray(), v => Math.round(v/scale)));
  n.setArray(Int8Array.from(n.getArray(), v => Math.round(v*127))).setNormalized(true);
  if (uv.getArray().some(t => !(t >= 0 && t <= 1))) throw Error('Office atlas overflow');
  uv.setArray(Uint8Array.from(uv.getArray(), v => Math.round(v*255))).setNormalized(true);
  const tint = prim.getAttribute('COLOR_0');
  if (!tint || prim.getAttribute('COLOR_1')) throw Error('Expected one office tint');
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
    if (!parts[t] || t !== tier[b] || t !== tier[c]) throw Error('Bad office detail boundary');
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
  if (!standard || standard > 3800 || stats.tris > 10300 || stats.drawCalls !== 1 ||
      packed.length > 555000 || Math.abs(stats.max[2] - 35.4) > .15 ||
      Math.abs(stats.max[0] - 35.9) > .15) throw Error('Office shape or budget changed ' + JSON.stringify(stats));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, packed);
  const bytes = markHeritageGlb(id, file);
  return { id, standard, full: stats.tris, drawCalls: stats.drawCalls, bytes, min: stats.min, max: stats.max };
}

console.log(await office());
