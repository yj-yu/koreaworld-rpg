// Merry-go-round of the Gyeongju amusement park: horses in two rows and two benches on a turning floor, a
// striped tent roof, a mirrored drum and a cornice of bulbs. The mesh named Ride turns in the game.
// The place was already in the map data. Estimated: all sizes (12.4 m across, 7.1 m high), horse count,
// pattern and colours. No drawing or survey was found, and the ride's own name and emblem are left out.
import fs from 'node:fs';
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { mergeDocuments, unpartition } from '@gltf-transform/functions';
import { createLeveled, exportLeveled, lathe, tube, ribbon, addBox, addStrut, slab, surface, GLOW } from '../leveled-kit.mjs';
import { watermarkGlbBuffer } from '../glb-watermark.mjs';
import { place, rail, plate } from './common.mjs';

const CREAM = 0xd8cfba, RED = 0xa8433f, GOLD = 0xb8924e, BRASS = 0xc2a45f, WOOD = 0x8a6547, BLUE = 0x4a6c86;
const T = Math.PI * 2, at = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];

/** Galloping horse facing +x, saddle at the origin, back 0 m. */
function horse({ b, d }, coat, trim, lead) {
  const mane = coat === 0xd8d2c4 ? 0x9b8a72 : 0x3d332c;
  tube(b, [[-.62, -.1, 0], [-.48, -.13, 0], [-.05, -.2, 0], [.42, -.08, 0], [.6, -.02, 0]], t => [.05, .2, .19, .21, .07][Math.round(t * 4)], coat, { sides: 6 });
  tube(b, [[.42, -.04, 0], [.62, .25, 0], [.72, .5, 0]], t => .17 - .07 * t, coat, { sides: 4 });
  tube(b, [[.62, .56, 0], [.8, .47, 0], [1.02, .27, 0], [1.05, .24, 0]], t => [.08, .1, .065, .02][Math.round(t * 3)], coat, { sides: 4 });
  b.pushQuad(0, [.34, .2, 0], [.52, .55, 0], [.7, .62, 0], [.62, .3, 0], mane, [0, 0, 1]);
  tube(d, [[.42, .16, 0], [.52, .38, 0], [.62, .6, 0]], .05, mane, { sides: 4 });
  for (const s of [-1, 1]) {
    b.pushTri(0, [.66, .58, s * .07], [.72, .58, s * .03], [.68, .73, s * .06], coat, [0, 0, s]);
    const hoof = 0x5a4b3e;
    for (const p of [[[.42, -.18], [.72, -.36], [.62, -.66]], [[-.44, -.16], [-.66, -.46], [-.96, -.6]]]) {
      const q = p.map(([x, y], i) => [x + (s > 0 ? .06 : -.06) * i, y, s * .11]);
      tube(b, q, t => .09 - .045 * t, coat, { sides: 3 }); addStrut(d, q[2], [q[2][0] - .05, q[2][1] - .07, q[2][2]], .05, hoof);
    }
    ribbon(d, [[1, .3, s * .07], [.78, .42, s * .11], [.3, .12, s * .12]], .03, trim);
    addBox(d, .83, .87, .47, .51, s * .085 - .01, s * .085 + .01, 0x26211d);
    ribbon(d, [[.02, -.02, s * .215], [.02, -.42, s * .235]], .03, BRASS, { across: [1, 0, 0] });
  }
  tube(b, [[-.6, -.08, 0], [-.82, -.02, 0], [-.98, -.3, 0]], t => .08 - .05 * t, mane, { sides: 3 });
  // Saddle cloth, saddle and chest strap.
  surface(b, (u, v) => { const a = (u - .5) * 2.7; return [-.26 + v * .5, -.19 + Math.cos(a) * .215, Math.sin(a) * .225]; }, 4, 1, trim);
  surface(d, (u, v) => { const a = (u - .5) * 1.7; return [-.18 + v * .34, -.17 + Math.cos(a) * (.235 + .05 * Math.abs(v - .5) * 2), Math.sin(a) * .235]; }, 4, 2, 0x6f4632);
  surface(d, (u, v) => { const a = u * T; return [.36 + v * .07 + .03, -.09 + Math.cos(a) * .212, Math.sin(a) * .212]; }, 8, 1, BRASS);
  if (lead) for (let i = 0; i < 3; i++) ribbon(d, [[.3 + i * .06, -.12, .222], [.34 + i * .06, -.12, .222]], .05, GOLD);
}

function ride() {
  const L = createLeveled({ flat: true, matte: { rough: .5, metal: .12 } }), { b, d } = L;
  // Floor of planks, edge band.
  const S = 32, ring = (r, n = S) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * T) * r, Math.sin(i / n * T) * r]);
  slab(b, ring(5.6), .48, WOOD); lathe(b, 0, 0, [[5.6, .26], [5.62, .48]], GOLD, { sides: S });
  for (let i = 0; i < 48; i++) { const a = i / 48 * T; ribbon(d, [at(a, 1.9, .487), at(a, 5.58, .487)], .03, 0x5f4531, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  // Drum with tall mirrors between painted posts.
  lathe(b, 0, 0, [[1.75, .48], [1.75, 1], [1.62, 1.1], [1.62, 3.9], [1.85, 4.2], [1.85, 4.5]], CREAM, { sides: 12, hard: true });
  for (let i = 0; i < 12; i++) {
    const a = (i + .5) / 12 * T, r = 1.62 * Math.cos(Math.PI / 12) + .02, tx = -Math.sin(a), tz = Math.cos(a), q = (w, y, o = 0) => [Math.cos(a) * (r + o) + tx * w, y, Math.sin(a) * (r + o) + tz * w];
    b.pushQuad(0, q(-.3, 1.3), q(.3, 1.3), q(.3, 3.4), q(-.3, 3.4), 0x93a6ab, [Math.cos(a), 0, Math.sin(a)]);
    b.pushTri(0, q(-.3, 3.4), q(.3, 3.4), q(0, 3.72), 0x93a6ab, [Math.cos(a), 0, Math.sin(a)]);
    ribbon(d, [q(-.33, 1.25, .02), q(-.33, 3.4, .02), q(0, 3.76, .02), q(.33, 3.4, .02), q(.33, 1.25, .02), q(-.33, 1.25, .02)], .06, GOLD, { across: [tx * .7, .7, tz * .7] });
    const p = i / 12 * T; addStrut(b, at(p, 1.66, 1), at(p, 1.66, 3.95), .07, i % 2 ? RED : GOLD);
  }
  // Sweeps and ceiling.
  for (let i = 0; i < 20; i++) { const a = i / 20 * T; ribbon(i % 2 ? d : b, [at(a, 1.8, 4.28), at(a, 5.7, 4.28)], .16, GOLD); ribbon(d, [at(a, 1.8, 4.2), at(a, 5.7, 4.2)], .08, GOLD, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  lathe(b, 0, 0, [[5.8, 4.38], [1.8, 4.5]], 0xb7a88a, { sides: S });
  // Striped tent roof with a little swell, then the lantern and finial.
  const prof = [[5.95, 4.6], [4.4, 5.12], [2.8, 5.7], [1.25, 6.12]];
  for (let i = 0; i < S; i++) lathe(b, 0, 0, prof, (i >> 1) % 2 ? RED : CREAM, { sides: 1, from: i / S * T, to: (i + 1) / S * T });
  for (let i = 0; i < S / 2; i++) { const a = i / (S / 2) * T; ribbon(d, prof.map(([r, y]) => at(a, r, y + .02)), .06, GOLD, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  lathe(b, 0, 0, [[1.3, 6.08], [1.3, 6.2], [.95, 6.22], [.95, 6.55], [1.15, 6.6], [.55, 6.82], [.12, 6.95]], GOLD, { sides: 14 });
  lathe(b, 0, 0, [[.04, 6.9], [.12, 7], [.09, 7.08], [0, 7.11]], BRASS, { sides: 8 });
  // Horses in an outer and an inner row on brass poles, and two benches.
  const coats = [0xd8d2c4, 0x8f6b4e, 0xd8d2c4, 0x5b483c, 0xb79a78], trims = [RED, BLUE, 0x5c7a58, 0x7a4f77, GOLD];
  let k = 0;
  for (const [r, n, scale] of [[4.75, 12, 1], [3.05, 8, .86]]) for (let i = 0; i < n; i++) {
    const bench = r < 4 && i % 4 === 0, a = (i + (r < 4 ? .3 : 0)) / n * T, y = .48 + (1.18 + .17 * Math.sin(i * 2.1)) * scale;
    if (bench) {
      place(L, { x: Math.cos(a) * r, y: .5, z: Math.sin(a) * r, ry: -a + Math.PI / 2 }, () => {
        for (const s of [-.62, .62]) { const o = [[-.55, 0], [.6, 0], [.75, .5], [.5, .75], [.2, .5], [-.3, .6], [-.55, 1.15], [-.75, .9]]; for (const e of [-.03, .03]) o.slice(1, -1).forEach((_, j) => b.pushTri(0, [o[0][0], o[0][1], s + e], [o[j + 1][0], o[j + 1][1], s + e], [o[j + 2][0], o[j + 2][1], s + e], BLUE, [0, 0, Math.sign(e)])); ribbon(d, [...o, o[0]].map(([x, v]) => [x, v, s + Math.sign(s) * .035]), .05, GOLD); }
        plate(b, -.45, .3, .38, .46, -.6, .6, RED); plate(b, -.52, -.42, .46, 1.05, -.6, .6, RED);
      });
      continue;
    }
    const from = [L.b, L.d].map(q => q.buckets[0].pos.length);
    place(L, {}, () => horse(L, coats[k % 5], trims[(k * 3 + 1) % 5], r > 4)); k++;
    [L.b, L.d].forEach((q, m) => { const p = q.buckets[0].pos; for (let v = from[m]; v < p.length; v++) p[v] *= scale; });
    // Turn to the driving direction and set on the pole.
    const ry = a + Math.PI / 2, c = Math.cos(-ry + Math.PI), s = Math.sin(-ry + Math.PI);
    [L.b, L.d].forEach((q, m) => { const { pos: p, norm: o } = q.buckets[0]; for (let v = from[m]; v < p.length; v += 3) { for (const z of [p, o]) { const [x, w] = [z[v], z[v + 2]]; z[v] = x * c + w * s; z[v + 2] = -x * s + w * c; } p[v] += Math.cos(a) * r; p[v + 1] += y; p[v + 2] += Math.sin(a) * r; } });
    tube(b, [at(a, r, .48), at(a, r, 4.3)], .028, BRASS, { sides: 3 });
  }
  return L;
}

function fixed() {
  const L = createLeveled({ flat: true, matte: { rough: .7, metal: .05 }, emissive: [1, .84, .56] }), { b, d } = L, S = 32;
  // Round plinth with a step.
  lathe(b, 0, 0, [[6.5, -3], [6.5, .1], [6.05, .1], [6.05, .28], [5.64, .28]], 0xa7a196, { sides: S });
  lathe(d, 0, 0, [[6.08, .24], [6.08, .3], [5.98, .3]], GOLD, { sides: S });
  // Cornice: sixteen painted panels with rounded tops, over a scalloped fringe.
  const N = 16;
  for (let i = 0; i < N; i++) {
    const p = i / N * T, q = (i + 1) / N * T, m = (p + q) / 2, n = [Math.cos(m), 0, Math.sin(m)], w = 6.14 * Math.tan(Math.PI / N), R = 6.14;
    const f = (s, y, o = 0) => [n[0] * (R + o) - n[2] * s, y, n[2] * (R + o) + n[0] * s];
    const crest = Array.from({ length: 7 }, (_, j) => { const s = -w + j * w / 3; return [s, 4.95 + .34 * Math.cos(s / w * Math.PI / 2)]; });
    b.pushQuad(0, f(-w, 4.3), f(w, 4.3), f(w, 4.95), f(-w, 4.95), i % 2 ? RED : BLUE, n);
    b.pushQuad(0, f(-w, 4.3, -.12), f(w, 4.3, -.12), f(w, 4.95, -.12), f(-w, 4.95, -.12), CREAM, n.map(v => -v));
    for (let j = 0; j < 6; j++) {
      const [u, v] = [crest[j], crest[j + 1]];
      b.pushQuad(0, f(u[0], 4.95), f(v[0], 4.95), f(v[0], v[1]), f(u[0], u[1]), CREAM, n);
      d.pushQuad(0, f(u[0], 4.95, -.12), f(v[0], 4.95, -.12), f(v[0], v[1], -.12), f(u[0], u[1], -.12), CREAM, n.map(v => -v));
      d.pushQuad(0, f(u[0], u[1]), f(v[0], v[1]), f(v[0], v[1], -.12), f(u[0], u[1], -.12), GOLD, [0, 1, 0]);
      if (j % 2 === 0) { const s0 = -w + j * w / 3, s1 = s0 + w * 2 / 3; b.pushTri(0, f(s0, 4.3), f(s1, 4.3), f((s0 + s1) / 2, 4.08), GOLD, n); }
    }
    b.pushQuad(0, f(-w * .72, 4.42, .02), f(w * .72, 4.42, .02), f(w * .72, 4.84, .02), f(-w * .72, 4.84, .02), 0xc9b98f, n);
    ribbon(d, [f(-w * .5, 4.63, .035), f(-w * .2, 4.75, .035), f(0, 4.55, .035), f(w * .2, 4.75, .035), f(w * .5, 4.63, .035)], .05, GOLD);
    ribbon(b, [f(-w, 4.95, .02), f(w, 4.95, .02)], .08, GOLD); ribbon(b, [f(-w, 4.3, .02), f(w, 4.3, .02)], .08, GOLD);
    for (let j = 0; j < 3; j++) { const s = -w + (j + .5) * w * 2 / 3; for (const y of [4.3, 4.95]) { const c = f(s, y, .06), h = .045, [tx, tz] = [-n[2] * h, n[0] * h]; b.pushQuad(GLOW, [c[0] - tx, y - h, c[2] - tz], [c[0] + tx, y - h, c[2] + tz], [c[0] + tx, y + h, c[2] + tz], [c[0] - tx, y + h, c[2] - tz], 0xe0c88e, n); } }
  }
  // Fence with an entry and an exit gap.
  const arc = (p, q, n) => Array.from({ length: n + 1 }, (_, i) => { const a = p + (q - p) * i / n; return at(a, 6.4, .1); });
  rail(L, arc(1.9, 4.45, 12), { h: 1, gap: 3, hex: CREAM, mid: 1, wide: .07 }); rail(L, arc(4.95, 7.55, 12), { h: 1, gap: 3, hex: CREAM, mid: 1, wide: .07 });
  for (const a of [1.9, 4.45, 4.95, 7.55]) { const p = at(a, 6.4, 0); lathe(b, p[0], p[2], [[.09, 0], [.09, 1.15], [.14, 1.2], [0, 1.4]], GOLD, { sides: 6 }); }
  for (const [p, q] of [[1.9, 4.45], [4.95, 7.55]]) for (let i = 1; i < 60; i++) { const a = p + (q - p) * i / 60; ribbon(d, [at(a, 6.4, .3), at(a, 6.4, 1.05)], .025, CREAM, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  return L;
}

export async function write(id) {
  const root = '/tmp/koop-r5-carousel', io = new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]);
  fs.mkdirSync(`${root}/models/heroes`, { recursive: true });
  const [a, c] = [await exportLeveled(fixed(), id, { root }), await exportLeveled(ride(), 'ride', { root })];
  const doc = await io.read(`${root}/models/heroes/${id}.glb`), other = await io.read(`${root}/models/heroes/ride.glb`);
  other.getRoot().listNodes()[0].setName('Ride').getMesh().setName('Ride');
  mergeDocuments(doc, other);
  const [scene, extra] = doc.getRoot().listScenes();
  for (const n of extra.listChildren()) scene.addChild(n);
  extra.dispose(); doc.getRoot().setDefaultScene(scene);
  await doc.transform(unpartition());
  const file = `models/heroes/${id}.glb`, out = await watermarkGlbBuffer(await io.writeBinary(doc), file);
  fs.writeFileSync(`public/${file}`, out.buffer && !(out instanceof Uint8Array) ? out.buffer : out);
  fs.rmSync(root, { recursive: true });
  return { id, standard: a.standard + c.standard, full: a.full + c.full, drawCalls: a.drawCalls + c.drawCalls, bytes: fs.statSync(`public/${file}`).size, min: a.min, max: [a.max[0], c.max[1], a.max[2]] };
}
