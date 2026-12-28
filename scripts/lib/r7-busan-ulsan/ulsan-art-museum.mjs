// Ulsan Art Museum (opened 2022): stacked white slabs with deep eaves over teal glass, beside the old Ulsan Dongheon.
// South front, eaves, glass bands, lower forecourt, sign plinth and boards: visitor photos (Korea Tourism Organization)
// and, for the west side, photos taken from the Dongheon yard, looked at only. Roof plan, solar panels, planting
// strips, lower court and the south and north blocks from aerial views. Estimated: heights (from people on the
// balcony), depth of the lower court (kept shallow over the terrain model), the north block, the south block walls.
// Close work uses the same footprint. See audit/regional-landmarks/ulsan-art-museum.md.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerFiles } from '../../watermark-assets.mjs';
import { museumMaterial } from './museum-finish.mjs';
import { id, angle, plan, registerMuseum } from './museum-site.mjs';
import { createLeveled, addBox, addBlob, ribbon, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { faces, rect, curtain, letters } from './kit.mjs';
import { place, range } from './shared.mjs';

// The r7 shell and the two Blender levels are turned and packed together.
// One call per distance range, including the light map on low-end devices.
function addEntrance(L) {
  const script = fileURLToPath(new URL('../../blender/gen_hero_ulsan_art_museum.py', import.meta.url));
  const folder = mkdtempSync(join(tmpdir(), 'ulsan-art-'));
  const input = join(folder, 'layout.json'), output = join(folder, 'entrance.json');
  L.finish = museumMaterial(L);
  L.register = () => {
    registerMuseum();
    registerFiles(['public/models/heroes/' + id + '.glb']);
  };
  L.everyDevice = true;
  try {
    writeFileSync(input, JSON.stringify(plan));
    execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1', '--python-exit-code', '1',
      '-P', script, '--', input, output], { stdio: 'inherit' });
    for (const [n, [corners, idx]] of JSON.parse(readFileSync(output, 'utf8')).entries()) {
      const count = (n ? L.d : L.b).pushIndexedMesh(0, corners.map(v => v.slice(0, 3)), corners.map(v => v.slice(3, 6)),
        corners.map(v => [(248 + v[6]) / 255, v[7] / 255, v[8] / 255]), idx);
      if (count * 3 !== idx.length) throw Error('Incomplete museum entrance');
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const W = 0xcfd0cd, W2 = 0xb9bab8, CON = 0xa3a3a0, GL = 0x4f858c, FR = 0x86999c, DRY = 0x857559, PANEL = 0x2f3b46;

export function build() {
  const L = createLeveled({ flat: true, seed: 75, emissive: [1, .87, .66], matte: { rough: .7, metal: .02 } }), { b, d } = L;
  /** Slab with a deep fascia, its joints and underside. */
  const eave = (x0, x1, z0, z1, y0, y1, top = W2) => { const g = faces(x0, x1, z0, z1); for (const k in g) { g[k].quad(b, 0, g[k].len, y0, y1, 0, W); const n = Math.round(g[k].len / 4); for (let i = 1; i < n; i++) g[k].quad(d, i * g[k].len / n - .02, i * g[k].len / n + .02, y0, y1, .012, 0x9c9d9b); } slab(b, rect(x0, x1, z0, z1), y1, top); slab(b, rect(x0, x1, z0, z1), y0, 0xa6a7a4, { down: true }); };
  const glass = (e, s0, s1, y0, y1, cols, o = {}) => curtain(L, e, s0, s1, y0, y1, { cols, levels: [], glass: GL, frame: FR, depth: 0, w: .035, glow: 0xc9bd98, lit: (c, r) => (c * 7 + 3) % 11 === 0, ...o });

  // Main block: glass entrance storey facing south and east, white wall to the Dongheon, two stacked eaves, set-back top.
  { const lo = faces(-23, 0, -63, -27), S = 4.6, T = 8.4;
    lo.r.quad(b, 20, lo.r.len, 0, S - 1.1, 0, W); lo.l.quad(b, 0, lo.l.len, -4, S - 1.1, 0, W); lo.k.quad(b, 0, 23, -4, S - 1.1, 0, W); for (const y of [-1, 1.4]) lo.l.quad(d, 0, lo.l.len, y, y + .03, .012, 0x9c9d9b); for (let s = 4; s < 36; s += 4) lo.l.quad(d, s, s + .03, -2, S - 1.1, .012, 0x9c9d9b);
    eave(-25, 1.6, -65, -25.2, S - 1.1, S);
    const up = faces(-23, 0, -63, -27); up.k.quad(b, 0, 23, S, T - 1, 0, W2); up.l.quad(b, 0, 36, S, S + .9, .02, 0x8f9290); glass(up.l, 0, 36, S + .9, T - 1, 22);
    eave(-25, 1.6, -65, -25.2, T - 1, T, 0xb7b8b4); letters(b, faces(-25, 1.6, -65, -25.2).f, '울산시립미술관', 21, T - .85, .68, .05, 0x3a3f42, { weight: .14 });
    const t = faces(-21.6, -4.2, -61.5, -29); for (const k in t) glass(t[k], 0, t[k].len, T, T + 1.8, Math.round(t[k].len / 1.3), { lit: null }); eave(-23, -2.6, -63, -27.4, T + 1.8, T + 2.6, 0xaab0ae);
    // Solar panel rows and the open plant court on the roof.
    const y = T + 3.1; for (const [x0, x1] of [[-22, -17.6], [-16.9, -12.6], [-11.7, -7.5], [-6.9, -3.4]]) for (const [z0, z1] of x0 < -12 ? [[-62, -54.6], [-46.8, -28.6]] : [[-62, -51.2], [-50.6, -28.6]]) { addBox(b, x0, x1, T + 2.7, y, z0, z1, 0x7f8689); slab(b, rect(x0 + .05, x1 - .05, z0 + .05, z1 - .05), y + .02, PANEL); for (let z = z0 + 1; z < z1; z += 1.02) ribbon(d, [[x0, y + .04, z], [x1, y + .04, z]], .05, 0x69747c, { across: [0, 0, 1] }); for (const u of [.33, .66]) ribbon(d, [[x0 + (x1 - x0) * u, y + .04, z0], [x0 + (x1 - x0) * u, y + .04, z1]], .04, 0x69747c, { across: [1, 0, 0] }); }
    addBox(b, -21, -18.6, T + 2.6, y, -53.4, -48, 0x8c9291); for (const [x, z] of [[-16, -52], [-14, -49.5], [-16.4, -48.6]]) addBox(b, x - .8, x + .8, T + 2.6, T + 4, z - .7, z + .7, 0xc4c6c3); }

  // Deck: paving, planting strips, skylight, garden and its retaining walls.
  { const w = (p, q, y1, hex = W) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nr = [(p[1] - q[1]) / l, 0, (q[0] - p[0]) / l]; b.pushQuad(0, [p[0], -5, p[1]], [q[0], -5, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], hex, nr); const n = Math.round(l / 5); for (let i = 1; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n + nr[0] * .012, z = p[1] + (q[1] - p[1]) * i / n + nr[2] * .012; ribbon(d, [[x, -4, z], [x, y1, z]], .04, 0x9c9d9b, { across: [nr[2], 0, nr[0]] }); } };
    w([-25, -76], [-25, 44], 0); w([-25, 44], [plan.flights[1][0], 44], 0, CON); w([14.6, 1], [14.6, -76], .9); addBox(b, 14, 14.6, -1, .9, -76, 1, W); }
  for (const [x0, x1, z0, z1] of [[5.2, 8.4, -64, -21], ...plan.beds]) { addBox(b, x0 - .15, x1 + .15, 0, .4, z0 - .15, z1 + .15, 0xbdbcb6); slab(b, rect(x0, x1, z0, z1), .44, DRY); }
  addBox(b, 2.6, 3.9, 0, .7, -62, -34, W); slab(b, rect(2.75, 3.75, -61.8, -34.2), .73, GL, { bucket: GLASS }); for (let z = -60; z < -35; z += 2) ribbon(d, [[2.7, .76, z], [3.8, .76, z]], .06, FR, { across: [0, 0, 1] });
  addBox(b, -17.3, -1.7, 0, .3, -6.3, 19.3, 0xc3c1b8); slab(b, rect(-17, -2, -6, 19), .34, DRY);
  for (const i of range(14)) { const a = i * 2.4, x = i < 14 ? 6.8 + Math.sin(a) * .8 : -20 + (i - 14) * 2.6, z = i < 14 ? -62 + i * 3 : -16.9 + Math.cos(a) * .4; addBlob(i % 2 ? b : d, { x, y: .75, z, rx: .6, ry: .5, rz: .6, hex: [0x6d7a45, 0x8b7f4c, 0x5b6f3e][i % 3], jit: .25, seed: i }); }

  // The east wall and original planter remain. The entrance paths, retaining
  // faces, guard rails and stair treads now follow the same plan as collision.
  const Y = plan.court;
  addBox(b, 15, 17.2, -5, 1.5, 1, 30, W); { const g = faces(15, 17.2, 1, 30); for (const [e, n] of [[g.l, 6], [g.r, 6]]) { for (const i of range(n)) e.quad(d, i * 29 / n, i * 29 / n + .04, -3, 1.5, .012, 0x9c9d9b); e.quad(d, 0, 29, -.4, -.36, .012, 0x9c9d9b); } } addBox(b, 15, 15.6, -5, Y + 1.15, 30, 44, W);
  for (const x of [9.2]) { addBox(b, x, x + 5, Y, Y + .45, 5, 27, 0xc3c1b8); slab(b, rect(x + .15, x + 4.85, 5.15, 26.85), Y + .48, 0xa07f6a); }
  // Existing museum name, moved onto the low black stone base by the steps.
  const plinth = faces(7.08, 15.45, 44, 45.77).f;
  letters(b, plinth, '울산시립미술관', .41, Y + .12, .99, 0, 0xe6e6e2, { bucket: GLOW, weight: .17, gap: 1.09 });
  // Extrude the existing stroke outlines rather than overlaying two floating names.
  const reverse = {
    pushQuad(bucket, a, b, c, e, colour) {
      const points = [a, b, c, e];
      d.pushQuad(bucket, ...points, colour, [0, 0, -1]);
      for (let i = 0; i < 4; i++) {
        const back = points[i], next = points[(i + 1) % 4];
        const raised = ([x, y, z]) => [x, y, z + .09];
        d.pushQuad(bucket, back, next, raised(next), raised(back), 0x757d7e);
      }
    },
  };
  letters(reverse, plinth, '울산시립미술관', .41, Y + .12, .99, -.09, 0xaeb0ae, { weight: .17, gap: 1.09 });
  const board = faces(7.36, 10.7, 34.4, 34.65).f;
  letters(d, board, '전시동', .13, Y + 1.82, .15, .026, 0xe3ddd0, { bucket: GLOW, sides: 8 });
  letters(d, board, '편의동', .13, Y + 1.32, .15, .026, 0xe3ddd0, { bucket: GLOW, sides: 8 });
  letters(d, board, '종합안내', 2.72, Y + 2.31, .117, .026, 0xe3ddd0, { bucket: GLOW, sides: 8 });

  // South block with the cafe and the north block running into the hill.
  { const g = faces(-25.5, -7, 26.5, 41.5); glass(g.k, 0, 18.5, 0, 4.4, 14); glass(g.r, 0, 15, 0, 4.4, 11); g.f.quad(b, 0, 18.5, -5, 4.4, 0, W2); glass(g.f, 1.5, 17, .4, 3.6, 11, { depth: -.03 }); g.l.quad(b, 0, 15, -5, 4.4, 0, W2); eave(-27, -5, 25, 43.4, 4.4, 5.5, 0xa9b4b4); addBox(b, -19, -11, 5.5, 5.62, 38.8, 40, 0x59636a); addBox(b, -17.3, -15.6, 5.5, 6.5, 32.5, 34.2, 0x9fa5a4); for (const x of [-19.6, -12.3]) ribbon(d, [[x, 5.52, 25.4], [x, 5.52, 43]], .06, 0x8b9696, { across: [1, 0, 0] }); }
  { const g = faces(-13, 3.8, -104.5, -75.8), y0 = 2.3; for (const k in g) { g[k].quad(b, 0, g[k].len, -4, y0, 0, W); glass(g[k], 0, g[k].len, y0, 5.6, Math.round(g[k].len / 1.5), { lit: null }); } eave(-14.6, 5.4, -106, -74.4, 1.3, y0); eave(-14.6, 5.4, -106, -74.4, 5.6, 6.6, 0xa9b0ae);
    addBox(b, -4.6, 3.6, 6.7, 7.1, -104, -75.6, 0x7f8689); slab(b, rect(-4.5, 3.5, -103.9, -75.7), 7.12, PANEL); for (let z = -103; z < -76; z += 1.02) ribbon(d, [[-4.6, 7.14, z], [3.6, 7.14, z]], .05, 0x69747c, { across: [0, 0, 1] }); for (const x of [-2.5, -.5, 1.5]) ribbon(d, [[x, 7.14, -104], [x, 7.14, -75.6]], .04, 0x69747c, { across: [1, 0, 0] });
    addBox(b, -12.4, -6, 6.6, 6.9, -104, -78, 0x8b908f); for (const i of range(7)) addBox(b, -11.6 + (i % 2) * 3, -9.6 + (i % 2) * 3, 6.9, 8, -102 + i * 3.4, -100 + i * 3.4, i > 4 ? 0xd2d3d0 : 0xa3a8a6); }
  // Small warm tussocks and cool blades break up the existing dry beds.
  // Seasonal colour, spacing and height are estimates. The path stays clear.
  function sedge(x, z, h, i) {
    for (let j = 0; j < 5; j++) {
      const a = i * 2.17 + j * 1.29, c = Math.cos(a), s = Math.sin(a);
      const l = .18 + .082 * Math.cos(3.73 * j + i), y = .192 + .11 * Math.sin(2.11 * i + j);
      const leaf = [0xa4925c, 0x7d934e, 0x878046, 0x687740, 0xb7ab76][(i + j) % 5];
      const at = (offset, v, w) => [x + offset*c + w*s, h + v, z + offset*s - w*c];
      const left = at(l*.42, y*.88, -.062), right = at(l*.42, y*.88, .062);
      d.pushQuad(0, at(0, 0, -.055), at(0, 0, .055), right, left, leaf);
      d.pushTri(0, left, right, at(l, y+.038*Math.cos(2*i+j), 0), leaf);
    }
  }
  for (const [l, r, z] of plan.beds) {
    for (let i = 0; i < 21; i++) sedge(l + .48 + ((i * .618) % 1) * (r - l - .96), z + 1.25 + Math.sin(2.4 * i) * .72, .43, i);
  }
  for (let i = 0; i < 17; i++) sedge(7.6 + .45 * i, 45.03 + .21 * Math.sin(i), Y - .01, i);
  addEntrance(L);
  place(L, angle);
  return L;
}
