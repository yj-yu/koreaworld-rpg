// Changwon bus terminal. Keep the avenue and bay levels in the same two draws.
// Build with node scripts/gen-changwon-details.mjs terminal-changwon and Blender.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addBox, addStrut, edge, slab, ringArea, GLASS, GLOW } from '../leveled-kit.mjs';
import { signText } from '../hangul-mesh.mjs';
import { panels, fin, plant, curtain, rect } from './modern.mjs';
import { turn } from './giwa.mjs';
import { bayCentres as bays, terminalAngle, terminalDeck as y0 } from './busterm-walk.mjs';

const WHITE = 0xd4d3cd, GREY = 0xa2a8aa, STONE = 0xada89d, FRAME = 0xbbc3c5, PANE = 0x5d7b88, TEAL = 0x3f7584, WARM = 0xa9a28f, low = -7;

// Read Blender's triangulated corners before turn(), so they share the same
// quantisation, watermark and distance ordering as the rest of this model.
function avenue({ b, d }) {
  const folder = mkdtempSync(join(tmpdir(), 'terminal-changwon-'));
  try {
    const script = fileURLToPath(new URL('../../blender/gen_hero_terminal_changwon.py', import.meta.url));
    const path = join(folder, 'corners.json');
    execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
      '--python-exit-code', '1', '-P', script, '--', path, JSON.stringify(bays)], { stdio: 'inherit' });
    const [wall, trim, light, pin] = JSON.parse(readFileSync(path, 'utf8'));
    b.pushIndexedMesh(0, ...wall);
    d.pushIndexedMesh(0, ...trim);
    b.pushIndexedMesh(GLOW, ...light);
    d.pushIndexedMesh(GLOW, ...pin);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  // The full public name is on the fascia in the 2015 view. The clock and
  // temporary banners are left out. Strokes are drawn by the game's sign kit.
  const face = (u, y, z) => [u, y, z];
  const text = '창원종합버스터미널';
  signText(b, face, text, 2.065, 10.716, 1.285, { d: 9.79, hex: 0x112331, w: .194, gap: .59 });
  signText(b, face, text, 2, 10.804, 1.285, { d: 9.88, hex: 0xe8eef0, w: .124, gap: .59, bucket: GLOW });
}

export function busterm(L) {
  L.everyDevice = true;
  const { b, d } = L, X0 = -27, X1 = 31, F = 7.4, B = -11;
  avenue(L);
  // Original side walls and boarding hall.
  for (const [x, s] of [[X0, -1], [X1, 1]]) { const e = edge([x, s > 0 ? B : F + .5], [x, s > 0 ? F + .5 : B], 1); panels(L, e, 0, e.len, low, 11.6, WHITE, { w: 2.3, h: 1.3 }); for (const y of [1.3, 6.6]) for (let k = 0; k < 3; k++) { const c = 2 + k * 5.6; e.quad(b, c, c + 3.4, y, y + 2.6, .05, PANE, GLASS); fin(d, e, c + 1.65, c + 1.75, y, y + 2.6, .05, .14, FRAME); fin(b, e, c - .1, c + 3.5, y - .2, y, 0, .2, GREY); } }
  const back = edge([X0, B], [X1, B], 1); back.quad(b, 0, back.len, low, y0, .05, STONE); curtain(L, back, 0, back.len, y0, 4.6, { step: 2.3, rows: 2, depth: 0, glass: 0x6c8c98, frame: FRAME, lit: (c) => c % 3 !== 2, glow: WARM }); panels(L, back, 0, back.len, 4.6, 11.6, WHITE, { w: 2.9, h: 1.4 });
  for (let i = 0; i < 9; i++) { back.quad(b, 2.4 + i * 6.2, 6.4 + i * 6.2, 7, 9.2, .05, PANE, GLASS); fin(d, back, 4.35 + i * 6.2, 4.45 + i * 6.2, 7, 9.2, .05, .14, FRAME); }
  slab(b, rect(X0, X1, B, F + .5), 11.6, 0x9b9d99);
  // The roof flares out over the bays. The front blade clears both round towers.
  const R = [[48, -21.6], [-41, -21.6], [-29, -1.4], [-19.75, -1.4],
    [-19.75, 11.2], [23.75, 11.2], [23.75, -1.4], [33, -1.4]];
  const s = ringArea(R) > 0 ? 1 : -1;
  const roofY = ([, z]) => 9.8 + (z + 21.6) / 32.8 * 4.08;
  const tk = ([, z]) => .8 - (z + 21.6) / 32.8 * .16;
  const tri = [[0, 1, 2], [0, 2, 7], [3, 4, 5], [3, 5, 6]]; for (const t of tri) { const u = t.map(i => [R[i][0], roofY(R[i]) + tk(R[i]), R[i][1]]), v = t.map(i => [R[i][0], roofY(R[i]), R[i][1]]); b.pushTri(0, ...u, 0xa7b3b7, [0, 1, 0]); b.pushTri(0, ...v, 0xbdbeb9, [0, -1, 0]); }
  R.forEach((p, i) => { const q = R[(i + 1) % R.length], e = edge(p, q, s), n = [0, 1, 0].map((_, k) => e.p(0, 0, 1)[k] - e.p(0, 0, 0)[k]); b.pushQuad(0, [p[0], roofY(p), p[1]], [p[0], roofY(p) + tk(p), p[1]], [q[0], roofY(q) + tk(q), q[1]], [q[0], roofY(q), q[1]], 0x58686c, n); });
  const width = z => z < -1.4 ? [-41 + (z + 21.6) * .594, 48 - (z + 21.6) * .743] : [-19.75, 23.75]; for (let i = 1; i < 28; i++) { const z = -21.6 + i * 1.17, [a, c] = width(z), y = roofY([0, z]) + tk([0, z]); d.pushQuad(0, [a, y + .01, z], [a, y + .1, z + .05], [c, y + .1, z + .05], [c, y + .01, z], 0x93a0a5, [0, .8, -1]); d.pushQuad(0, [a, y + .01, z + .1], [a, y + .1, z + .05], [c, y + .1, z + .05], [c, y + .01, z + .1], 0x93a0a5, [0, .8, 1]); }
  // Boarding side: raised platform, forked columns, bay islands with barriers and blank bay boards.
  addBox(b, -36, 43, low, y0, -17.4, B, STONE); for (let i = 0; i < 26; i++) addBox(d, -35 + i * 3, -33 + i * 3, y0, y0 + .02, -16.9, -16.5, 0xb99c4c);
  for (let i = 0; i < 9; i++) { const x = -34 + i * 9.4, z = -17.9, y = roofY([0, z]); addBox(b, x - .3, x + .3, low, 6.6, z - .3, z + .3, WHITE, 0, { top: false }); for (const k of [-1, 1]) addStrut(b, [x, 6.5, z], [x + k * 2.6, y + .05, z], .17, WHITE); addStrut(b, [x, 6.5, z], [x, roofY([0, -13]) + .05, -13], .15, WHITE); }
  // Blender supplies the islands, gate rails and signs, clear of the columns.
  for (let i = 0; i < bays.length - 1; i++) {
    const m = (bays[i] + bays[i + 1]) / 2;
    if (i % 2) addBox(b, m - .9, m + .9, roofY([0, -14]) - .12, roofY([0, -14]) - .02, -14.2, -13.9, WARM, GLOW, { bottom: true, top: false });
    for (const v of [.42, .5]) addBox(d, m - 1.1, m + 1.1, y0 + v * .9, y0 + v * .9 + .05, -12.9, -12.4, 0x5f8791);
    for (const k of [-.9, .9]) addBox(d, m + k - .04, m + k + .04, y0, y0 + .45, -12.85, -12.45, GREY);
  }
  // The stair, paired sliding doors and canopy are part of the Blender mesh.
  addBox(b, -28.6, 32.6, low, y0, F, 12.4, STONE); for (let i = 1; i < 21; i++) addBox(d, -28.6 + i * 2.9, -28.56 + i * 2.9, y0, y0 + .012, F + .5, 12.4, 0x8d887d);
  for (const x of [-24, 28]) { addBox(b, x - .07, x + .07, -1, 4.6, 14, 14.14, 0x6c7072); addBox(b, x - .5, x + .5, 4.6, 4.72, 13.9, 14.24, 0x6c7072); addBox(b, x - .42, x + .42, 4.54, 4.6, 13.95, 14.2, WARM, GLOW, { bottom: true, top: false }); }
  // Roof machines on low stands.
  for (const [x, z] of [[-14, -4], [-4, -6], [16, -5]]) { const y = roofY([0, z]) + .7; plant(L, x, z, y, 5, 4, 2.3); }
  turn(L, terminalAngle);
}
