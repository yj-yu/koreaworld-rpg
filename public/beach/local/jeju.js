// What is particular to four beaches of Jeju: Hyeopjae with Geumneung, Hamdeok, Woljeong and Jungmun. One site-kit.js place each.
//   Summer: the tent where tubes are hired, clear kayaks in the sheltered cove of Hamdeok, camping tents on the grass
//   behind Hyeopjae. All year: surf schools with their boards at Woljeong and Jungmun.
//   Off season: sheets pegged over the sand so that the wind does not carry it away. They lie from about November to the opening
//   (http://www.mediajeju.com/news/articleView.html?idxno=354800 names Hamdeok; the paler winter sand of Hyeopjae in Sentinel-2 pictures
//   fits, Woljeong is assumed). Jungmun faces south and has none.
// Lines: the edge of the water in the game, smoothed, walked with the sea on the right, metres from the centre of the beach in
//   props/beaches-data.js. ESTIMATED: number, place, size and colours of every object here.
import { rnd, walk } from '../../props-ext/site-kit.js';
import { BEACHES } from '../../props/beaches-data.js';
import { isOpen } from '../season.js';

export const LINES = {
  hyeopjae: [[148, -105], [122, -88], [85, -87], [53, -78], [48, -81], [36, -103], [28, -105], [-3, -80], [-51, -58], [-71, -43], [-83, -24], [-86, 18], [-97, 43], [-131, 84], [-173, 113], [-189, 156], [-202, 177], [-254, 227], [-278, 262], [-282, 281], [-267, 307], [-264, 327], [-293, 406], [-302, 422], [-331, 448], [-365, 465], [-439, 481], [-482, 481]],
  hamdeok: [[53, -68], [36, -58], [15, -33], [0, -23], [-22, -17], [-57, -19], [-71, -30], [-50, -41], [-44, -51], [-43, -74], [-50, -89], [-68, -101], [-110, -112], [-126, -139], [-137, -141], [-154, -139], [-178, -127], [-195, -99], [-197, -71], [-181, -22], [-181, -11], [-194, 0], [-222, 1], [-238, 7], [-246, 20], [-247, 35]],
  woljeong: [[203, 51], [147, 56], [119, 53], [90, 39], [38, 2], [-5, -9], [-52, -43], [-64, -57], [-84, -90], [-91, -120]],
  jungmun: [[-285, 67], [-244, 62], [-99, 28], [-13, 17], [173, 28], [218, 40], [255, 50]],
};
// [metres along the line, metres inland, kind]; cover: [from, to along the line, from, to inland]; camp: [x, z, width, depth, tents]
export const PLAN = {
  hyeopjae: { hire: [[106, 34], [812, 22]], camp: [-92, 88, 74, 34, 9], cover: [[0, 130, 14, 78], [690, 960, 9, 40]] },
  hamdeok: { hire: [[142, 40]], kayaks: [128, 9], cover: [[40, 146, 14, 84], [490, 560, 10, 52]] },
  woljeong: { hire: [[308, 18]], surf: [[96, 17, 0], [128, 18, 1], [160, 18, 2]], cover: [[20, 330, 9, 40]] },
  jungmun: { hire: [[496, 24]], surf: [[84, 20, 0], [140, 21, 1], [204, 22, 2], [262, 22, 3]] },
};

const inside = (R, x, z) => { let c = false; for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) if ((R[i + 1] > z) !== (R[j + 1] > z) && x < (R[j] - R[i]) * (z - R[i + 1]) / (R[j + 1] - R[i + 1]) + R[i]) c = !c; return c; };
/** A line with places on it. at(s, back): [x, z] in the world; yaw(s): the turn that looks out to sea */
export function shore(line, cx = 0, cz = 0) {
  const R = walk(line.map(p => [p[0] + cx, p[1] + cz]), 1), n = R.length;
  const N = R.map((_, i) => { const a = R[Math.max(0, i - 12)], b = R[Math.min(n - 1, i + 12)], u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v) || 1; return [v / l, -u / l]; });
  const k = s => Math.max(0, Math.min(n - 1, Math.round(s)));
  return { length: n - 1, at: (s, back) => [R[k(s)][0] + N[k(s)][0] * back, R[k(s)][1] + N[k(s)][1] * back], yaw: s => Math.atan2(-N[k(s)][0], -N[k(s)][1]) };
}

const CLOTH = [0x2f6fae, 0xd9573f, 0xe9b63c, 0x2f8f7a, 0xf0ece0];
// parasol, a cone of eight panels
export function parasol(K, x, z, h, r, col, seed = 0) {
  K.cyl(x, -.3, z, .028, h + .32, 0xd9d6cc, { n: 5 });
  const lean = (rnd(seed, 2) - .5) * .3, P = i => { const a = (i + .5) / 8 * Math.PI * 2; return [x + Math.cos(a) * r, h - .42 + Math.cos(a) * lean, z + Math.sin(a) * r]; };
  for (let i = 0; i < 8; i++) { const a = P(i), b = P(i + 1), c = i & 1 ? col : 0xf2efe6; K.tri([x, h, z], b, a, c); K.quad(a, b, [b[0], b[1] - .16, b[2]], [a[0], a[1] - .16, a[2]], c); }
}
function ring(K, x, y, z, r, t, col, flat) {
  const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; p.push(flat ? [x + Math.cos(a) * r, y, z + Math.sin(a) * r] : [x + Math.cos(a) * r, y + Math.sin(a) * r, z]); } K.tube(p, t, col, { n: 6 });
}
// white frame tent where tubes and life jackets are hired
function hire(K, seed) {
  for (const x of [-2.4, 2.4]) for (const z of [-2.4, 2.4]) K.box(x, -.3, z, .08, 2.7, .08, 0xc9ccd0, { skip: 'bt' });
  const e = 2.62, y = 2.4, top = [0, 4.1, 0], C = [[-e, y, e], [e, y, e], [e, y, -e], [-e, y, -e]];
  for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], q = [a[0] * .4, 3.05, a[2] * .4], r = [b[0] * .4, 3.05, b[2] * .4]; K.quad(a, b, r, q, 0xf0efea); K.tri(q, r, top, 0xf0efea); K.quad([a[0], y - .3, a[2]], [b[0], y - .3, b[2]], b, a, 0x3f86b8) }
  K.box(0, 0, 1.7, 3.6, .8, .6, 0xe8e6df); K.block(0, 1.7, 3.6, .6, .9);
  for (let i = 0; i < 9; i++) ring(K, -3.6 + (i % 3) * .12, .2 + (i % 3) * .24, -2 + Math.floor(i / 3) * 1.4, .46, .13, [0xf2d23c, 0xe8648a, 0x49b0d8, 0xf4f1e8][(i + seed) % 4], true);
  for (let i = 0; i < 7; i++) K.box(-1.5 + i * .5, 1.35, -2.1, .36, .55, .16, i % 2 ? 0xf08a2c : 0xd8432f, { skip: '' }); K.box(0, 1.94, -2.1, 3.8, .04, .04, 0x9a9da0, { skip: '' });
}
const BOARD = [0xf0ede2, 0x3aa0b8, 0xe8c34a, 0xe07a4a, 0xf0ede2, 0x79b98a];
// soft board of a surf school lying on the sand, 2.7 m
function board(K, x, z, yaw, col) {
  K.at(x, 0, z, yaw, () => { const o = [[-1.35, .1], [-1.1, .23], [-.2, .29], [.7, .25], [1.2, .12], [1.36, .02]], y = t => .1 + Math.max(0, t - .6) ** 2 * .16; for (let i = 0; i < 5; i++) { const [a, u] = o[i], [b, v] = o[i + 1]; K.quad([-u, y(a), a], [-v, y(b), b], [v, y(b), b], [u, y(a), a], col); for (const s of [-1, 1]) K.quad([s * u, y(a) - .08, a], [s * v, y(b) - .08, b], [s * v, y(b), b], [s * u, y(a), a], 0xd9d4c6); } K.quad([-.03, .115, -1.2], [-.03, .115, .8], [.03, .115, .8], [.03, .115, -1.2], 0x4a5560); });
}
// surf school: two parasols, a rack with standing boards, a row of boards on the sand and a flag
function surfSchool(K, seed, open) {
  const c = CLOTH[seed % 4];
  if (open) { parasol(K, -2.2, -.6, 2.4, 1.6, c, seed); parasol(K, 1.4, -.8, 2.4, 1.6, c, seed + 9); K.box(-.4, -.02, -.8, 1.5, .42, .7, 0xe6e3da); }
  for (const x of [-4.6, -7.4]) K.box(x, -.3, -.8, .1, 1.6, .1, 0x8a6a48); for (const y of [.5, 1.2]) K.box(-6, y, -.8, 3, .07, .07, 0x8a6a48, { skip: '' });
  const o = [[0, 0], [.27, .45], [.31, 1.4], [.22, 2.3], [0, 2.72]];
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { const x = -7.1 + i * .46, [a, y] = o[k], [b, v] = o[k + 1], z = q => -.35 - q * .27; K.quad([x - a, y, z(y)], [x + a, y, z(y)], [x + b, v, z(v)], [x - b, v, z(v)], BOARD[(i + seed) % 6]); }
  for (let i = 0; i < (open ? 7 : 3); i++) board(K, -2.4 + i * .95, 3.1 + rnd(seed, i) * .3, (rnd(seed, i + 4) - .5) * .12, BOARD[(i * 2 + seed) % 6]);
  K.box(3.6, -.3, -.8, .05, 3.9, .05, 0xd9d6cc); K.quad([3.62, 2.2, -.8], [4.15, 2.15, -.72], [4.1, 3.45, -.86], [3.62, 3.55, -.8], c);
  K.block(-6, -.8, 3, .6, 2.4);
}
// kayak of clear plastic: a pale shell with a rim that shows
function kayak(K, x, z, yaw, y = 0) {
  K.at(x, y, z, yaw, () => {
    const o = [[-1.6, .04, .3], [-1.1, .33, .22], [0, .42, .2], [1.1, .33, .22], [1.6, .04, .3]];
    for (let i = 0; i < 4; i++) { const [a, u, h] = o[i], [b, v, g] = o[i + 1]; for (const s of [-1, 1]) { K.quad([s * u, h + .1, a], [s * v, g + .1, b], [s * v * .55, .02, b], [s * u * .55, .02, a], 0xb9d3d6); K.tube([[s * u, h + .1, a], [s * v, g + .1, b]], .025, 0xe9f1f0, { n: 4 }); } K.quad([-u * .55, .03, a], [-v * .55, .03, b], [v * .55, .03, b], [u * .55, .03, a], 0xa9c9c8); }
    for (const q of [-.55, .5]) { K.box(0, .1, q, .5, .1, .34, 0x2d6f8f, { skip: '' }); K.box(0, .2, q - .2, .46, .3, .06, 0x2d6f8f, { skip: '' }); }
  });
}
function dome(K, seed) {
  const c = [0xd9c9a4, 0x8a9a6b, 0x6f8fa6, 0xc97f4a, 0xe2dfd2][seed % 5], a = 1.5, b = 1.25, h = 1.3;
  const G = (i, k) => { const t = i / 8 * Math.PI * 2, e = k / 3 * Math.PI / 2, q = Math.cos(e) ** .7 || 0; return [Math.cos(t) * a * q, Math.sin(e) * h, Math.sin(t) * b * q]; };
  for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) K.tone(i & 1 ? 1 : .88, () => k < 2 ? K.quad(G(i + 1, k), G(i, k), G(i, k + 1), G(i + 1, k + 1), c) : K.tri(G(i + 1, k), G(i, k), [0, h, 0], c));
  K.quad([-1.15, .0, 1.3], [1.15, .0, 1.3], [.9, 1.12, .55], [-.9, 1.12, .55], c);
  K.block(0, 0, 2.6, 2.2, 1.2);
}

export function beachSite(id) {
  const row = BEACHES.find(b => b[0] === id), [, [cx, cz], , , sand] = row, o = PLAN[id], L = shore(LINES[id], cx, cz), onSand = (x, z) => sand.some(R => inside(R, x - cx, z - cz));
  const season = { id: 'jeju-' + id, open: ['06-24', '09-06'], hours: [10, 19] }, mid = L.at(L.length / 2, 20);
  return {
    id: 'jeju-' + id, x: id === 'hyeopjae' ? cx - 80 : mid[0], z: id === 'hyeopjae' ? cz + 140 : mid[1], show: 850, near: 520,
    probes: [20, L.length * .3, L.length * .6, L.length - 40].map(s => L.at(s, 18)),
    sign: () => isOpen(season) ? 1 : 2,
    *build(K, { ground, streamer }) {
      const open = isOpen(season), S = []; for (let s = 0; s < L.length; s += 60) for (const q of streamer?.roadSegsAround?.(...L.at(s, 30), 70, 6) || []) S.push(q);
      const road = (x, z, m) => S.some(q => { const u = q.bx - q.ax, v = q.bz - q.az, t = Math.max(0, Math.min(1, ((x - q.ax) * u + (z - q.az) * v) / (u * u + v * v || 1))); return Math.hypot(x - q.ax - u * t, z - q.az - v * t) < q.w / 2 + m; });
      const H = [], reach = L.length / 2 + 120; for (const l of streamer?.collider?.byChunk?.values?.() || []) for (const b of l) if (b.pts?.length > 5 && Math.hypot(b.pts[0] - this.x, b.pts[1] - this.z) < reach) H.push(b.pts);
      const free = (x, z, r) => !road(x, z, r) && !H.some(P => Math.abs(P[0] - x) < 90 && Math.abs(P[1] - z) < 90 && [[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]].some(([u, v]) => inside(P, x + u, z + v)));
      const put = (s, back, f, r = 1.6, turn = 0) => { const [x, z] = L.at(s, back), y = ground(x, z); if (y < .7 || !onSand(x, z) || !free(x, z, r)) return false; K.at(x, y + .06, z, L.yaw(s) + turn, f); return true; };
      yield;
      for (const [i, p] of (o.surf || []).entries()) { put(p[0], p[1], () => surfSchool(K, p[2], open), 2); if (i & 1) yield; }
      if (open) {
        for (const [i, [s, b]] of o.hire.entries()) put(s, b, () => hire(K, i), 3);
        if (o.kayaks) { const [s, b] = o.kayaks; for (let i = 0; i < 9; i++) put(s + (i % 5) * 1.25, b + Math.floor(i / 5) * 4, () => kayak(K, 0, 0, 0), .5); }
        if (o.camp) { const [x, z, w, d, n] = o.camp; for (let i = 0; i < n; i++) { const a = cx + x + (rnd(i, 1) - .5) * w, b = cz + z + (rnd(i, 2) - .5) * d, y = ground(a, b); if (y > 1 && free(a, b, 2)) K.at(a, y - .02, b, rnd(i, 3) * 6.28, () => dome(K, i)); } }
        return;
      }
      // the sheets of the off season: strips 5 m wide, pegged with rope along their seams, here and there drifted over
      const c = 5, dry = (x, z) => onSand(x, z) && ground(x, z) > .9;
      for (const [a, b, from, to] of o.cover || []) {
        for (let s = a; s < b; s += c) {
          for (let d = from; d < to; d += c) {
            const q = [[s, d], [s + c - .12, d], [s + c - .12, d + c], [s, d + c]].map(([u, v]) => L.at(u, v)), m = L.at(s + c / 2, d + c / 2), n = rnd(m[0], m[1]);
            if (n < .07 || !q.every(p => dry(...p)) || !free(m[0], m[1], 3.2)) continue;
            // where the shore bends inwards the strips would run into each other
            if (Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1]) < 1.5) continue;
            const y = q.map(p => ground(p[0], p[1]) + .1), v = (i, e = 0) => [q[i][0], y[i] + e, q[i][1]];
            K.tone(.92 + .14 * rnd(m[1], m[0]), () => K.quad(v(0), v(1), v(2), v(3), 0xb9b3a3, 0, [0, 1, 0]));
            K.near(() => { K.tube([v(0, .02), v(3, .02)], .018, 0x3e5f52, { n: 3 }); if (n > .5) K.box(q[0][0], y[0] - .05, q[0][1], .34, .16, .22, 0xb4ab95, { top: .8 }); });
          }
          if (Math.round((s - a) / c) % 6 === 5) yield;
        }
      }
    },
  };
}
export const hyeopjae = beachSite('hyeopjae'), hamdeok = beachSite('hamdeok'), woljeong = beachSite('woljeong'), jungmun = beachSite('jungmun');
