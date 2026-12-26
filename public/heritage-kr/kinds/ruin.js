// Sites of buildings and settlements of which only traces are left. Documented: name and place. By the name:
//   temple sites (saji): foundation stones of a hall in a grid on a low stone platform with its steps, broken roof tiles;
//   sites of offices, houses and birthplaces (teo, gwanaji, saenggaji, yuheo): low outlines of walls, a few foundation stones, a stele;
//   prehistoric and early settlements: pits with post stubs and a hearth, at times one rebuilt as a thatched hut; wartime tunnels on Jeju;
//   beds of rock with dinosaur footprints. All sizes and which stones are missing are estimates.
// Habitats, breeding grounds, ponds, reservoirs and the gun pits of Moseulpo end in the same letters: nature and the map show them, only the notice board stands there.
import { hash, mix, tint } from '../../nature/kit.js';
import { BASALT, DARK, GRANITE, PALE, steps, turned, worn } from '../stone.js';
import { grass, mound, soil } from '../parts/mound.js';
import { rubble } from '../parts/masonry.js';
import { headstone } from '../parts/grave-stones.js';
import { fossilBed, tunnel } from '../parts/rocks.js';
import { block, home, put } from '../parts/lay.js';
const { PI, cos, sin, max, min, abs } = Math;

const NATURE = /번식지|자생|서식지|도래지|분포지|시배|뇌록산지|티베트문|시신 인양지|고사포진지/;
const WATER = /수원지|배수지|공검지|일월지|서출지|석련지|서석지|욕은지|혼인지|교린수지|만석보지|^소지|^용지|적용지|남해당지/;
const EARLY = /선사|주거지|구석기|신석기|청동기|철기|취락|생활유적|혈거|바위그늘|신창동|삼양동|용담동|전곡리|가월리|은대리|오이도|만동유적|봉선리|삼목도|초당동|송정동|봉황동|검단리|미사리|자작리|월평 유적|죽내리|노은동|용호동|궁동|구성동|둔산|가경동|신매리|흔암리|용암리|늑도|조동리|복룡동|금굴|구낭굴|수양개|점말|조양동|문암리|오산리|진동리|덕천리|남산 유적|장선리|멱절산|해안/;
const TEMPLE = /사지$|사구지|암지$|혜음원지|선원지$|고간원지|사목탑지|폐사지|사터$|층사 터/;

/** 'temple', 'house', 'early', 'fossil', 'tunnel' or 'none'. */
export function formOf(name = '', seed = 0) {
  if (/동굴진지/.test(name)) return 'tunnel';
  if (/화석산지/.test(name)) return 'fossil';
  if (NATURE.test(name) || WATER.test(name)) return 'none';
  if (/정사지|화과원/.test(name)) return 'house';
  if (/숭선사지/.test(name)) return 'temple';
  if (EARLY.test(name)) return 'early';
  if (/충렬사지|정충사지|서현사지|태백산사고지|생가|유허|유적지|사적지|상재|원지 유적/.test(name)) return 'house';
  if (TEMPLE.test(name)) return 'temple';
  if (name) return 'house';
  return ['temple', 'house', 'early', 'temple', 'house', 'early'][Math.floor(hash(seed, 1) * 6)];
}

export const foot = ({ name, seed }) => ({ none: [1, 1], temple: [11, 9.5], fossil: [10, 8], tunnel: [9, 7] })[formOf(name, seed)] || [10, 9];

// Foundation stone: a rough square foot, for good halls with a round seat for the post.
function footing(S, x, y, z, round, col, seed, i) {
  S.box(x, y - .3, z, .72, .4, .72, worn(col, seed, i, .3), { taper: .92, yaw: (hash(seed, i, 6) - .5) * .25 });
  if (round) turned(S, [[.29, y + .1], [.26, y + .2], [0, y + .2]], 7, worn(col, seed, i + 1), { cx: x, cz: z });
}

function brokenTiles(S, at, u, v, n, spread, seed) {
  for (let i = 0; i < n; i++) {
    const x = u + (hash(seed, i, 41) - .5) * 2 * spread, z = v + (hash(seed, i, 42) - .5) * spread, y = at.ground(x, z) + .05, a = hash(seed, i, 43) * 6, k = .13 + .1 * hash(seed, i, 44), up = .07 * hash(seed, i, 45);
    const p = (s, t, h) => [x + cos(a) * s * k + sin(a) * t * k * 1.4, y + h, z - sin(a) * s * k + cos(a) * t * k * 1.4], c = tint([.36, .37, .39], .8 + .45 * hash(seed, i, 46));
    S.quad(p(-1, 1, -.06), p(0, 1, up + .05), p(0, -1, up + .05), p(-1, -1, -.06), c);
    S.quad(p(0, 1, up + .05), p(1, 1, -.06), p(1, -1, -.06), p(0, -1, up + .05), tint(c, .85));
  }
}

function* temple({ far, near, out, at, env, seed }) {
  const nx = 5 - (hash(seed, 2) < .4), nz = 4 - (hash(seed, 3) < .4), gap = 1.75, w = (nx - 1) * gap + 1.9, d = (nz - 1) * gap + 1.9, cz = -.7, z1 = cz + d / 2, col = hash(seed, 4) < .4 ? PALE : GRANITE;
  const at4 = [[-w / 2, z1], [w / 2, z1], [-w / 2, cz - d / 2], [w / 2, cz - d / 2]].map(p => at.ground(...p)), y = max(at.ground(0, cz) + .3, max(at4[0], at4[1]) + .55), low = min(...at4) - .4;
  home(far, at); home(near, at);
  far.box(0, low, cz, w - .3, y - low - .03, d - .3, soil(env, seed), { top: mix(soil(env, seed), grass(env, seed), .6) });
  // edge of the platform: long squared stones, some of them gone
  const edge = (a, b, i0) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / 1.15), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t, g = min(at.ground(u, v), y - .1);
      if (hash(seed, i0 + i, 5) < .16) continue;
      far.box(u, g - .4, v, long / n - .03, y - g + .4 - (hash(seed, i0 + i, 6) < .25 ? .2 : 0), .34, worn(col, seed, i0 + i, .25), { yaw });
    }
  };
  edge([-w / 2, z1], [w / 2, z1], 0); edge([w / 2, z1], [w / 2, cz - d / 2], 20); edge([-w / 2, cz - d / 2], [-w / 2, z1], 40);
  yield;
  steps(far, 1.9, at.ground(0, z1 + .7), y, z1 + .1, col, { rise: .2 });
  yield;
  for (let i = 0; i < nx; i++) {
    for (let k = 0; k < nz; k++) if (hash(seed, i * 7 + k, 7) > .13) {
      const u = (i - (nx - 1) / 2) * gap, v = cz + (k - (nz - 1) / 2) * gap;
      footing(near, u, max(y, at.ground(u, v)), v, true, col, seed, 60 + i * 7 + k);
    }
    yield;
  }
  if (hash(seed, 8) < .5) { // the seat of the main Buddha
    const top = max(y, at.ground(0, cz - .6));
    far.box(0, top - .3, cz - .5, 1.5, .62, 1.2, worn(col, seed, 90)); far.box(0, top + .32, cz - .5, 1.15, .42, .9, worn(col, seed, 91), { taper: .9 });
    block(out, at, 0, cz - .5, .7, top + .7 - at.ground(0, cz - .5));
  }
  brokenTiles(near, at, w / 2 - .6, z1 + 1, 16, 1.2, seed);
  rubble(near, at, -w / 2 + 1.2, z1 + .8, 5, 1.2, col, seed, .24);
  for (let u = -w / 2 + .8; u < w / 2; u += 1.6) for (let v = cz - d / 2 + .8; v < z1; v += 1.6) block(out, at, u, v, .8, max(.05, y - at.ground(u, v)));
}

// Excavated outline of a house or office: one course of field stones along the walls of two or three rooms.
function* house({ far, near, out, at, env, seed }) {
  const col = hash(seed, 2) < .5 ? DARK : GRANITE, w = 7 + 1.6 * hash(seed, 3), d = 4 + hash(seed, 4), cz = -1.2, a = w / 2, z0 = cz + d / 2, z1 = cz - d / 2, cut = a * (hash(seed, 5) * .8 - .4), ell = hash(seed, 6) < .5;
  const lines = [[[-a, z0], [a, z0]], [[a, z0], [a, z1]], [[a, z1], [-a, z1]], [[-a, z1], [-a, z0]], [[cut, z1], [cut, z0]]];
  if (ell) lines.push([[a, z0], [a, z0 + 2.6]], [[a, z0 + 2.6], [a - 2.6, z0 + 2.6]], [[a - 2.6, z0 + 2.6], [a - 2.6, z0]]);
  home(far, at); home(near, at);
  let id = 0;
  for (const [p, q] of lines) {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(long / .62), yaw = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
    for (let i = 0; i < n; i++, id++) {
      const t = (i + .5) / n, u = p[0] + (q[0] - p[0]) * t, v = p[1] + (q[1] - p[1]) * t;
      if (hash(seed, id, 7) < .14 || abs(u) < .8 && v > z0 - .2) continue;
      far.box(u, at.ground(u, v) - .35, v, .58, .56 + .22 * hash(seed, id, 8), .42 + .1 * hash(seed, id, 9), worn(col, seed, id, .3), { yaw: yaw + (hash(seed, id, 10) - .5) * .2, taper: .85 });
    }
    yield;
  }
  for (let i = 0; i < 8; i++) { const u = -a + 1 + i % 4 * (w - 2) / 3, v = i < 4 ? cz - .9 : cz + .8; if (hash(seed, i, 11) > .2) footing(near, u, at.ground(u, v), v, false, GRANITE, seed, 200 + i); }
  yield;
  const x = ell ? -a + 1 : a - 1;
  put(far, at, x, z0 + 1.8);
  headstone(far, GRANITE, seed, { h: 1.7 + .5 * hash(seed, 12), w: .68, roof: hash(seed, 13) < .5, face: PALE });
  block(out, at, x, z0 + 1.8, .5, 2);
  home(near, at);
  brokenTiles(near, at, -x * .3, z0 + 1.4, 12, 1.5, seed);
}

// Rebuilt pit house: thatch down to the ground on a ring of rafters, smoke hole on top, a low porch.
function hut(far, out, at, u, v, r, seed) {
  const thatch = [.6, .5, .33], h = r * 1.15, top = at.ground(u, v) + h, n = 12, p = (q, y, i) => { const a = i / n * 2 * PI; return [u + sin(a) * q, y, v + cos(a) * q]; };
  home(far, at);
  const skirt = i => { const f = p(r, 0, i); return [f[0], at.ground(f[0], f[2]) - .3, f[2]]; };
  for (let i = 0; i < n; i++) {
    const c = tint(thatch, .84 + .24 * hash(seed, i, 51)), g = at.ground(u, v);
    far.quad(skirt(i), skirt(i + 1), p(r * .62, g + h * .46, i + 1), p(r * .62, g + h * .46, i), tint(c, .92));
    far.quad(p(r * .66, g + h * .43, i), p(r * .66, g + h * .43, i + 1), p(r * .2, top - .18, i + 1), p(r * .2, top - .18, i), c);
    far.tri(p(r * .24, top - .24, i), p(r * .24, top - .24, i + 1), [u, top + .12, v], tint(c, .75));
  }
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .5; far.bar([u, top - .2, v], [u + sin(a) * .35, top + .5, v + cos(a) * .35], .045, .035, 4, [.36, .26, .18], 1); }
  const z = v + r * .82, g = at.ground(u, z), e = 1.05, peak = g + 1.75, front = z + .75; // the porch
  far.quad([u + e, g - .3, front], [u + e, g - .3, z - .8], [u, peak, z - .8], [u, peak, front], tint(thatch, .95));
  far.quad([u - e, g - .3, z - .8], [u - e, g - .3, front], [u, peak, front], [u, peak, z - .8], tint(thatch, .9));
  far.tri([u - e, g - .3, front - .06], [u + e, g - .3, front - .06], [u, peak - .02, front - .06], tint(thatch, .7));
  far.tri([u - .5, g - .3, front - .03], [u + .5, g - .3, front - .03], [u, g + 1.15, front - .03], [.1, .08, .06]);
  block(out, at, u, v, r * .85, h);
}

// Marked pit: a low lip of earth round a trodden floor, post stubs and a hearth of stones.
function pit(far, near, at, env, u, v, r, long, seed) {
  const n = 14, rim = (q, h) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, k = long ? min(1.3, 1 / max(abs(sin(a)), abs(cos(a)))) * .92 : 1, x = u + sin(a) * q * k * (long ? 1.25 : 1), z = v + cos(a) * q * k; return [x, at.ground(x, z) + h, z]; });
  const rings = [rim(r + .45, -.3), rim(r + .12, .2), rim(r - .12, .2), rim(r - .3, .07)], cols = [grass(env, seed), tint(soil(env, seed), 1.1), tint(soil(env, seed), .8)], mid = [u, at.ground(u, v) + .09, v];
  home(far, at); home(near, at);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < 3; k++) far.quad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i], cols[k]);
    far.tri(rings[3][i], rings[3][j], mid, tint(soil(env, seed), .72));
  }
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * 2 * PI, x = u + sin(a) * r * .66, z = v + cos(a) * r * .66, g = at.ground(x, z); near.bar([x, g - .3, z], [x, g + .3 + .15 * hash(seed, i, 52), z], .09, .09, 6, [.4, .3, .21], 1); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI, x = u + sin(a) * .36, z = v + cos(a) * .36; near.rock(x, at.ground(x, z) + .1, z, .13, .1, .11, worn(DARK, seed, i), { seed: i + 1, rows: 1, sides: 5 }); }
}

function* early({ far, near, out, at, env, seed, name = '' }) {
  const old = /구석기|전곡리|굴|바위그늘|수양개|월평|죽내리|신북/.test(name), long = hash(seed, 3) < .5;
  if (!old) { hut(far, out, at, -1.9, -1.2, 2.35, seed); yield; pit(far, near, at, env, 2.7, .8, 1.65, long, seed); yield; pit(far, near, at, env, -1.2, 3.1, .95, false, seed + 1); }
  else { pit(far, near, at, env, -2.3, -1, 1.9, long, seed); yield; pit(far, near, at, env, 2.4, .6, 1.6, !long, seed + 1); yield; }
  if (old) { home(near, at); rubble(near, at, 0, 2.8, 10, 2.6, [.6, .55, .48], seed, .2); }
}

export function* make(site) {
  const { far, near, out, at, env, seed, name } = site, form = formOf(name, seed);
  if (form === 'temple') yield* temple(site);
  else if (form === 'house') yield* house(site);
  else if (form === 'early') yield* early(site);
  else if (form === 'fossil') { fossilBed(far, near, at, seed); block(out, at, 0, 0, 1.8, .4); }
  else if (form === 'tunnel') { tunnel(far, at, seed, grass(env, seed), BASALT); block(out, at, 0, -1.6, 2.6, 2.6); }
}
