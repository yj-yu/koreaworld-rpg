// Chuncheon National Museum: one long block clad in pinkish stone on a hillside, a wide recessed wall of dark glass
// in front of a stone drum, and a paved terrace on a rubble base. Origin on the plan centre, front +Z looks west.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { exportLeveled } from './lib/leveled-kit.mjs';
import { hexToLinear } from './lib/heritage-park-kit.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import { bakeEntryLight } from './lib/entry-light.mjs';
import { arcade, id, plan, registration } from './regional-landmarks/gangwon/museum-site.mjs';
import { light } from './regional-landmarks/gangwon/museum-light.mjs';
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 2002, emissive: [0.95, 0.88, 0.7], rough: 0.66 });
const panels = createKit({ seed: 1202 });
const ST = '#c3a792', ST2 = '#b0907c', DARK = '#6f655d', PALE = '#b79c89', METAL = '#7f96a0', GLASS = '#20282c', FRAME = '#8d9699';
const TONE = [ST, '#c9ae99', '#bf9f8b', ST, '#b8947f', '#c6ab98', '#bfa591'];
const N = -53, S = 54, F = 14.2, R = -16.2, TOP = 12.6, G0 = -28, G1 = 4, GT = 10.2; // block and the glazed opening
const CX = -11.5, CZ = -12.9, RR = 14, DT = 16.4; // stone drum

/** Honed stone cladding: long courses with staggered joints and dark reveals between bands. */
function clad(p, q, y0, y1, { slots = [], course = 1.42, len = 4.2, base = -8 } = {}) {
  K.face(p, q, 0, w => {
    K.q([0, base, 0], [w, base, 0], [w, y0, 0], [0, y0, 0], DARK, 0.9);
    const rows = Math.round((y1 - y0) / course), rh = (y1 - y0) / rows, snap = v => y0 + Math.round((v - y0) / rh) * rh;
    const cut = [0, ...slots.flatMap(v => [v[0], v[1]]), w].sort((m, k) => m - k), back = (a, c, lo, hi) => { if (hi - lo > 0.05) K.q([a, lo, -0.03], [c, lo, -0.03], [c, hi, -0.03], [a, hi, -0.03], '#ac9381'); };
    for (let i = 0; i + 1 < cut.length; i++) { const a = cut[i], c = cut[i + 1]; if (c - a < 0.01) continue; let y = y0; for (const v of slots.filter(v => v[0] < c - 0.01 && v[1] > a + 0.01).sort((m, k) => m[2] - k[2])) { back(a, c, y, snap(v[2])); y = snap(v[3]); } back(a, c, y, y1); }
    // Full stone faces already cover the distant model. Only the nearby
    // camera sees the staggered joints, using the same local coordinates.
    panels.face(p, q, 0, () => {
      for (let r = 0; r < rows; r++) {
        const a0 = y0 + r * rh + 0.011, a1 = y0 + (r + 1) * rh - 0.011, n = Math.max(1, Math.round(w / len)), cuts = [0]; for (let i = 0; i < n; i++) cuts.push(Math.min(w, (i + (r % 2 ? 0.5 : 1)) * w / n)); if (cuts.at(-1) < w) cuts.push(w);
        for (let i = 0; i + 1 < cuts.length; i++) {
          let a = cuts[i] + 0.014; const c = cuts[i + 1] - 0.014, my = (a0 + a1) / 2;
          for (const s of slots.filter(v => my > v[2] && my < v[3] && v[1] > a && v[0] < c).sort((m, k) => m[0] - k[0])) { if (s[0] > a) panels.q([a, a0, 0.02], [s[0], a0, 0.02], [s[0], a1, 0.02], [a, a1, 0.02], TONE[(r * 7 + i * 3 + (r * i) % 5) % TONE.length]); a = Math.max(a, s[1]); }
          if (c > a) panels.q([a, a0, 0.02], [c, a0, 0.02], [c, a1, 0.02], [a, a1, 0.02], TONE[(r * 7 + i * 3 + (r * i) % 5) % TONE.length]);
        }
      }
    });
    for (const [a, c, b, t] of slots) { const lo = y0 + Math.round((b - y0) / rh) * rh, hi = y0 + Math.round((t - y0) / rh) * rh, d = 0.55, m = Math.max(1, Math.round((c - a) / 1.7));
      for (let i = 0; i < m; i++) { const u = lerp(a, c, i / m), v = lerp(a, c, (i + 1) / m), g = [[u, lo, -d], [v, lo, -d], [v, hi, -d], [u, hi, -d]]; if (K.rng() < 0.35 && p[0]!==G1) K.glow(...g, '#c8b78f', 0.45 + K.rng() * 0.2); else K.q(...g, GLASS, 0.7 + K.rng() * 0.45); if (i) K.box(u - 0.04, u + 0.04, lo, hi, -d, -d + 0.14, FRAME, 'sew'); }
      K.q([a, lo, 0.02], [a, lo, -d], [a, hi, -d], [a, hi, 0.02], ST2, 0.6); K.q([c, lo, -d], [c, lo, 0.02], [c, hi, 0.02], [c, hi, -d], ST2, 0.6); K.q([a, hi, -d], [c, hi, -d], [c, hi, 0.02], [a, hi, 0.02], ST2, 0.45); K.q([a, lo, 0.1], [c, lo, 0.1], [c, lo, -d], [a, lo, -d], PALE, 0.95);
    }
  });
}

// front: stone, the glazed recess, stone again; plain walls round the back
clad([N, F], [G0, F], 0, TOP, { course: .66, len: 2.09, base: -9 });
clad([G1, F], [S, F], 0, TOP, { slots: [[1.2, 7.6, 0, 4.63], [9.1, 15.5, 0, 4.63]], course: .66, len: 2.09, base: -3 });
clad([G0, F], [G1, F], GT, TOP, { course: .8, len: 2.38, base: GT });
clad([N, R], [N, F], 0, TOP, { slots: [[4, 10, 7, 9.8]], base: -9 }); clad([S, F], [S, R], 0, TOP, { slots: [[9, 13, 0.3, 3.4]] });
clad([S, R], [3, R], 0, TOP, { slots: [[8, 14, 7, 9.8], [30, 36, 7, 9.8]], len: 5 }); clad([-25, R], [N, R], 0, TOP, { slots: [[12, 18, 7, 9.8]], len: 5 });
K.sign('국립춘천박물관', -44.3, 10.5, 1.05, F + 0.09, '#e9e9e6', { weight: 0.13, gap: 0.3 });

// flat roof behind a parapet: pale deck, folded blue-grey panels, crescent skylight beside the drum
K.box(N - 0.12, S + 0.12, TOP - 0.02, TOP + 0.22, F - 0.5, F + 0.12, ST2, 'nstb'); K.box(N - 0.12, S + 0.12, TOP - 0.02, TOP + 0.22, R - 0.12, R + 0.5, ST2, 'nstb'); for (const [a, c] of [[N - 0.12, N + 0.5], [S - 0.5, S + 0.12], [34.5, 35.2]]) K.box(a, c, TOP - 0.02, TOP + 0.22, R, F, ST2, 'ewt');
K.q([N, TOP - 0.7, F], [S, TOP - 0.7, F], [S, TOP - 0.7, R], [N, TOP - 0.7, R], '#aeb9bb');
const folds = (x0, x1, n, z0, z1) => { for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), c = lerp(x0, x1, (i + 1) / n), m = lerp(a, c, 0.7), y = TOP - 0.62, h = y + 0.55; K.q([a, y, z1], [m, h, z1], [m, h, z0], [a, y, z0], '#54707e', 0.95 + (i % 2) * 0.08); K.q([m, h, z1], [c, y, z1], [c, y, z0], [m, h, z0], METAL, 0.9); for (const z of [z0, z1]) K.t([a, y, z], [c, y, z], [m, h, z], METAL, 0.8); } };
folds(-51.5, -45.5, 3, -13, 11); folds(-44.5, -38.5, 3, 0.5, 11); folds(6, 34, 12, -14.5, 9.5); folds(41, 52.5, 5, -14.5, 11.5); folds(-7, 1, 3, 4.2, 10.6);
for (const [x, z] of [[36, -11], [36.4, -6.5], [36, 0]]) K.box(x, x + 3.2, TOP - 0.7, TOP + 0.6, z, z + 3, '#c5cbca');
const P = (a, r, y) => [CX + Math.cos(a) * r, y, CZ + Math.sin(a) * r], RN = 36;
for (let i = 0; i < 12; i++) { const a = 1.75 + i * 0.135, b = a + 0.135, w = t => RR + 5.2 * Math.sin((t - 1.75) / 1.62 * Math.PI) ** 0.7; K.q(P(b, RR, TOP + 0.5), P(a, RR, TOP + 0.5), P(a, Math.max(RR, w(a)), TOP - 0.6), P(b, Math.max(RR, w(b) || RR), TOP - 0.6), '#4d7288', 0.9 + (i % 2) * 0.12); }

// stone drum: full height on the hill side, low rim above the roof, panels on the dark deck inside
for (let i = 0; i < RN; i++) {
  const a = i / RN * Math.PI * 2, b = (i + 1) / RN * Math.PI * 2, back = P((a + b) / 2, RR, 0)[2] < R + 0.6, y0 = back ? 0 : TOP - 0.7, n = back ? 12 : 3;
  if (back) K.q(P(b, RR, -4), P(a, RR, -4), P(a, RR, 0), P(b, RR, 0), DARK);
  for (let r = 0; r < n; r++) K.q(P(b, RR, lerp(y0, DT, r / n)), P(a, RR, lerp(y0, DT, r / n)), P(a, RR, lerp(y0, DT, (r + 1) / n)), P(b, RR, lerp(y0, DT, (r + 1) / n)), TONE[(r * 5 + i * 3) % TONE.length]);
  K.q(P(b, RR, DT), P(a, RR, DT), P(a, RR - 0.9, DT), P(b, RR - 0.9, DT), '#d6bfac'); K.q(P(a, RR - 0.9, DT - 1), P(b, RR - 0.9, DT - 1), P(b, RR - 0.9, DT), P(a, RR - 0.9, DT), ST2, 0.8);
  K.t([CX, DT - 1, CZ], P(b, RR - 0.9, DT - 1), P(a, RR - 0.9, DT - 1), '#3c4548');
}
for (let i = -3; i <= 3; i++) { const h = Math.sqrt(12 ** 2 - (i * 3.1) ** 2) - 0.5; K.in(CX, DT - 1, CZ, 0.95, () => { K.q([-h, 0.12, i * 3.1 + 1], [h, 0.12, i * 3.1 + 1], [h, 0.75, i * 3.1 - 1], [-h, 0.75, i * 3.1 - 1], '#33485a', 1.1); K.q([h, 0.05, i * 3.1 - 1.02], [-h, 0.05, i * 3.1 - 1.02], [-h, 0.75, i * 3.1 - 1.02], [h, 0.75, i * 3.1 - 1.02], '#9aa3a5'); }); }
for (const dx of [-0.8, 1.7]) K.box(CX + dx, CX + dx + 1, DT - 2.4, DT - 1.3, CZ + RR - 0.3, CZ + RR + 0.02, '#e8e6e0', 'sew');

K.box(N, G0 - 2, -1.5, 0.12, 19.4, 20.1, '#8f8a83', 'sewtb'); for (const [a, c] of [[N, -50.5], [-37.5, G0 - 2]]) K.face([a, 20], [c, 20], -1.5, w => K.masonry(w, 5.6, { base: -5.6, course: 0.95, len: 1.9, hex: '#8a857e' }));
K.q([-50.5, -7, 16.6], [-37.5, -7, 16.6], [-37.5, -1.5, 16.6], [-50.5, -1.5, 16.6], '#2f2d2b'); K.q([-50.5, -1.5, 16.6], [-37.5, -1.5, 16.6], [-37.5, -1.5, 20], [-50.5, -1.5, 20], '#4b4844'); K.box(-44.3, -43.7, -7, -1.5, 19.3, 19.9, '#8a857e', 'sew');
K.face([N, F], [N, 20], 0, w => K.masonry(w, 7, { base: -7, course: 1, len: 2, hex: '#8a857e' })); K.face([G0 - 2, 31], [10, 31], 0, w => K.masonry(w, 6, { base: -6, course: 1, len: 2.6, hex: '#8a857e' })); K.face([G0 - 2, 20], [G0 - 2, 31], 0, w => K.masonry(w, 6, { base: -6, course: 1, len: 2.6, hex: '#8a857e' })); K.q([10, -4, 31], [10, -4, 24.5], [10, 0, 24.5], [10, 0, 31], '#8a857e');
// Bring the old south frame to both terrains. The original level of
// 3.6 m left less than a metre of clearance on the upper slope, while
// the feet hovered above the low-resolution terrain.
const beam = arcade.soffit;
for (const z of arcade.columns) {
  K.box(S, S + 5.4, beam, beam + .3, z - .12, z + .12, PALE, 'nsetb');
  K.box(S + 5, S + 5.4, -2.4, beam, z - .2, z + .2, PALE, 'nsew');
  panels.box(S + 4.967, S + 5.433, beam - .16, beam, z - .232, z + .232, METAL, 'nsewb');
}
K.box(S + 4.9, S + 5.5, beam + .3, beam + .6, R + 1.5, F - 1.5, PALE, 'nsewtb');

// Public visit side. Blender bakes triangles, contact surfaces and door
// limits from the same dimensions. No Blender file is used in the game.
function entrance() {
  const dir = mkdtempSync(join(tmpdir(), 'chuncheon-museum-'));
  try {
    const path = join(dir, 'entrance.json');
    writeFileSync(path, JSON.stringify(plan));
    execFileSync(process.env.BLENDER || 'blender', [
      '-b', '-t', '1', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1',
      '-P', join(import.meta.dirname, 'blender/gen_hero_chuncheon_national_museum.py'), '--', path,
    ], { stdio: 'inherit' });
    return JSON.parse(readFileSync(path, 'utf8'));
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const detail = entrance();
for (const [layer, a, b, c, fine] of detail.triangles) {
  const pack = fine ? panels.b : K.b;
  if (!pack.pushTri(layer, a, b, c, a[3])) throw Error('Invalid Blender triangle');
  const channels = pack.buckets[layer].color;
  for (const [offset, point] of [[-6, b], [-3, c]]) {
    const rgb = hexToLinear(point[3]);
    for (let j = 0; j < 3; j++) channels[channels.length+offset+j] = rgb[j];
  }
}

function register() {
  function patch(file, field) {
    const path = join(root, file), text = readFileSync(path,'utf8');
    const rows = JSON.parse(text)[field];
    const item = rows.find(r => (r.meta || r).id === id);
    if (!item) throw Error('Missing '+id+' in '+file);
    const before = JSON.stringify(item.meta || item);
    const at = text.indexOf(before);
    if (at < 0 || text.indexOf(before, at+1) >= 0) throw Error('Expected unique museum row in '+file);
    const after = JSON.stringify(registration(item.meta || item));
    if (before !== after) writeFileSync(path,text.slice(0,at)+after+text.slice(at+before.length));
  }
  patch('scripts/regional-landmarks/gangwon/r3-chuncheon-civic.json','landmarks');
  patch('public/data/landmarks-meta.json','meta');
}

const root = resolve(import.meta.dirname, '..');
K.b.flat = 'all';
const metrics = await exportLeveled({ b:K.b, d:panels.b, everyDevice:true, fineMargin:173 }, id, {
  root:join(root,'public'), finish:doc => bakeEntryLight(doc,id+'_panel',light),
});
metrics.bytes = markHeritageGlb(id,join(root,'public/models/heroes/'+id+'.glb'));
register();
console.log(metrics);
