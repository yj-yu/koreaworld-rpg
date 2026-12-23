// Stone mound known as the tomb of King Guhyeong of Gaya, Sancheong: seven rubble steps on a slope.
// Position 35.449741, 127.800699: dh.aks.ac.kr heritage wiki. Seven steps in front, 7.15 m high at the front
// centre, a 0.4 m niche on the fourth step, a rubble wall about 1 m high around it, tablet, altar stone,
// lantern, and a pair each of civil and soldier figures and beasts: https://encykorea.aks.ac.kr/Article/E0049260 .
// Width, depth, corner curves, facing (taken from the slope) and the places of the figures are estimated.
import { createLeveled, addBox, mulberry32 } from '../leveled-kit.mjs';
import { place, boxPts, tone } from './timber.mjs';
import { lantern } from './temple.mjs';
import { field, dryWall, official, beast, stele } from './stones.mjs';

export const F = { ry: 2.4 };
const G = field(-21, -28, 7, [[7.8, 6.9, 6.9, 7.5, 8.6, 10.3, 12.1], [7.4, 6.3, 5.5, 5.5, 6.4, 8, 9.9], [7.4, 5.2, 4, 3.4, 4.1, 5.7, 7.6], [7, 4.3, 2.2, 1.7, 2.1, 3.5, 5.3], [6.2, 3.1, 1, 0, .5, 1.6, 3.1], [5, 1.8, -.3, -1.2, -1.3, -.5, .6], [3.7, .5, -1.8, -2.8, -3, -2.8, -1.9], [2.5, -.8, -3.1, -4.5, -5, -4.8, -4.3], [1.8, -1.8, -4.4, -5.9, -6.6, -6.7, -6.2]]);
const N = 96, TOP = 7.15, H = TOP / 7;
/** Rounded outline of step i, same number of points for every step. */
function ring(i) {
  const W = 11.6 - 1.28 * i, zf = -1.22 * i, zb = -20.5 + .62 * i, zm = (zf + zb) / 2, D = (zf - zb) / 2, e = .42;
  const M = 960, fine = Array.from({ length: M + 1 }, (_, k) => { const a = k / M * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = v => Math.sign(v) * Math.abs(v) ** e; return [W * f(s), zm + D * f(c)]; });
  // Even spacing along the outline, so all stones are about one size.
  const run = [0]; for (let k = 1; k <= M; k++) run.push(run[k - 1] + Math.hypot(fine[k][0] - fine[k - 1][0], fine[k][1] - fine[k - 1][1]));
  let j = 0; return Array.from({ length: N }, (_, k) => { const t = run[M] * k / N; while (run[j + 1] < t) j++; const u = (t - run[j]) / (run[j + 1] - run[j] || 1); return fine[j].map((v, q) => v + (fine[j + 1][q] - v) * u); });
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .95, metal: 0 }, seed: 63 });
  place(L, F, L => {
    const { b, d } = L, rng = mulberry32(77), rings = Array.from({ length: 8 }, (_, i) => ring(i)), hexes = [0x918c82, 0x86827a, 0x9d978b, 0x7b7871, 0x99907f, 0x8b8a84];
    const pick = () => tone(hexes[rng() * hexes.length | 0], .86 + rng() * .3), jit = r => (rng() - .5) * r;
    for (let i = 0; i < 7; i++) {
      const R = rings[i], I = rings[i + 1], y0 = i * H, rows = 2, cx = 0, cz = (R[0][1] + R[N / 2][1]) / 2;
      // Rows of shared, uneven corner points, so stones meet without gaps.
      const P = Array.from({ length: rows + 1 }, (_, r) => R.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz), o = -.1 * r + jit(.26); return [x + (x - cx) / l * o, y0 + H * r / rows + (r ? jit(r === rows ? .1 : .16) : -.02), z + (z - cz) / l * o]; }));
      const Q = I.map(([x, z]) => [x + jit(.1), y0 + H + jit(.06), z + jit(.1)]);
      for (let k = 0; k < N; k++) {
        const m = (k + 1) % N, [gx, gz] = R[k], bury = G(gx, gz);
        if (i === 0 && bury < H) b.pushQuad(0, [R[k][0], -2.6, R[k][1]], [R[m][0], -2.6, R[m][1]], P[0][m], P[0][k], 0x77736a);
        for (let r = 0; r < rows; r++) { if (y0 + H * (r + 1) / rows < bury - 1.6) continue; b.pushQuad(0, P[r][k], P[r][m], P[r + 1][m], P[r + 1][k], pick()); }
        if (y0 + H < bury - 1.6) continue;
        b.pushQuad(0, P[rows][k], P[rows][m], Q[m], Q[k], tone(pick(), 1.08));
        // Close up: smaller stones standing out of the face and lying on the step.
        if (gz > -13) for (let n = 0; n < 2; n++) { const u = .1 + rng() * .5, w = .34 + rng() * .24, v = .05 + rng() * .55, h = .2 + rng() * .18, o = .15, l = Math.hypot(gx - cx, gz - cz), nx = (gx - cx) / l, nz = (gz - cz) / l, at = (s, y) => [R[k][0] + (R[m][0] - R[k][0]) * s + nx * o, y0 + y * H, R[k][1] + (R[m][1] - R[k][1]) * s + nz * o]; d.pushQuad(0, at(u, v), at(u + w, v + jit(.06)), at(u + w * .92, v + h), at(u + .04, v + h * .9), tone(pick(), n ? .86 : 1.14)); }
      }
    }
    // Low rounded top.
    const T = rings[7], tz = (T[0][1] + T[N / 2][1]) / 2; let prev = T.map(([x, z]) => [x, TOP, z]);
    for (const [k, y] of [[.6, .22], [.25, .34]]) { const nx = T.map(([x, z]) => [x * k + jit(.15), TOP + y + jit(.1), tz + (z - tz) * k + jit(.15)]); for (let q = 0; q < N; q += 2) { const m = (q + 2) % N; b.pushQuad(0, prev[q], prev[m], nx[m], nx[q], pick()); } prev = nx; }
    for (let q = 0; q < N; q += 4) b.pushTri(0, prev[q], prev[(q + 4) % N], [0, TOP + .38, tz], pick());
    // Niche on the fourth step.
    const nz = rings[3][0][1] + .16, ny = 3 * H + .3; b.pushQuad(0, [-.2, ny, nz], [.2, ny, nz], [.2, ny + .4, nz], [-.2, ny + .4, nz], 0x1d1c1a, [0, 0, 1]); addBox(b, -.42, .42, ny + .4, ny + .56, nz - .3, nz + .06, 0xa39d90, 0, { bottom: true }); for (const s of [-1, 1]) addBox(d, s * .31 - .1, s * .31 + .1, ny - .02, ny + .4, nz - .3, nz + .04, 0x98938a);
    // Wall around the mound and the court, open in the middle of the front.
    dryWall(L, [[2.4, 13.5], [12.5, 13], [14.6, 9], [14.8, -8], [13.4, -20], [7, -25], [-7, -25], [-13.4, -20], [-14.8, -8], [-14.6, 9], [-12.5, 13], [-2.4, 13.5]], G, { h: 1.05, t: .75, hex: 0x908b80, seed: 9, step: 2.6 });
    // Before the mound: tablet, altar stone, lantern, figures and beasts.
    const g = (x, z) => G(x, z);
    stele(L, 0, 2.2, g(0, 2.2) + .1, { w: .7, h: 1.55, hex: 0x5f5e5b });
    addBox(b, -.95, .95, g(0, 4) + .28, g(0, 4) + .52, 3.45, 4.55, 0xb5b0a4, 0, { bottom: true }); for (const s of [-1, 1]) for (const q of [-1, 1]) addBox(b, s * .7 - .14, s * .7 + .14, g(0, 4) - .5, g(0, 4) + .28, 4 + q * .36 - .12, 4 + q * .36 + .12, 0x9e998e);
    lantern(L, 0, 6.6, g(0, 6.6), 2.2, 0xb1aca1, 6);
    for (const s of [-1, 1]) for (const [z, x, kind] of [[3.4, 4.2, 0], [5.8, 4.6, 1], [8.2, 5, 2]]) place(L, { x: s * x, z, ry: -s * 1.35 }, L => { const y = g(s * x, z); kind === 2 ? beast(L, 0, 0, y, { k: 1.05 }) : official(L, 0, 0, y, { sword: kind === 1, h: 1.75 }); });
  });
  return { L };
}
const pt = (...a) => boxPts(F, ...a);
const tier = (x0, x1, z0, z1, h) => ({ pts: pt(x0, x1, z0, z1), h });
export const patch = {
  id: 'sancheong-guhyeong-tomb', new: true, name: '산청 전 구형왕릉', nameEn: 'Tomb of King Guhyeong', gu: '경남 산청군', at: [35.4497410, 127.8005630], poly: pt(-15.3, 15.3, -25.5, 14), dem: 272,
  meta: { r: 31, near: 1000, coll: [tier(-10.8, 10.8, -19, -.6, 2), tier(-8, 8, -17.5, -3.4, 5), tier(-5, 5, -16, -6.5, 7.2), { pts: pt(2.4, 12.6, 12.8, 13.6), h: .2 }, { pts: pt(-12.6, -2.4, 12.8, 13.6), h: 1 }, { pts: pt(14.3, 15.1, -8, 9), h: 3 }, { pts: pt(-15.1, -14.3, -8, 9), h: 5 }] },
  notes: 'Seven steps, 7.15 m at the front centre, niche, surrounding wall, tablet, altar, lantern and stone figures: https://encykorea.aks.ac.kr/Article/E0049260 ; position from https://dh.aks.ac.kr/~heritage/wiki/index.php/%EC%82%B0%EC%B2%AD_%EC%A0%84_%EA%B5%AC%ED%98%95%EC%99%95%EB%A6%89 . Width, depth, facing and the places of the figures are estimated.',
  note: '산청 전 구형왕릉이 산비탈에 잡석을 일곱 단으로 쌓은 높이 7미터 돌무덤으로 보이고, 넷째 단의 작은 감실과 돌담, 비석, 문인석과 무인석, 석수까지 둘러볼 수 있습니다.',
};
