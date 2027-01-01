// Fronts that make Insadong-gil recognisable, in one model: they stand in front of the walls of the map, whose shops, signs,
// doors, rooms and collision stay. Outlines and heights are the map's own (public/chunks/c_1_-2.bin, V-World and OpenStreetMap).
//   node scripts/jongno/fit-insadong.mjs --write && node scripts/jongno/gen-insadong.mjs --write | --check
// What follows a photograph and what is an estimate: scripts/jongno/insadong.md
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk } from '../../src/chunk-format.js';
import { heightAt } from '../bake-props.mjs';
import { addStrut, createLeveled, edge, exportLeveled, fin, lathe, mulberry32, ringArea, slab } from '../lib/district/site.mjs';
import { joinLights } from '../lib/district/site.mjs';
import { GLASS, GLOW } from '../lib/leveled-kit.mjs';
import { PODIUM } from './fit-insadong.mjs';

const { sin, cos, PI, min, max, hypot, round, abs, floor, ceil } = Math;
export const ID = 'jongno-insadong-fronts', NAME = '인사동길 건물 정면', TITLE = 'Insadong-gil building fronts';
const X = 600, Z = -835, Y = heightAt(X, Z), CHECK = process.argv.includes('--check');
const blocks = {}, ring = (tile, i) => { const { pts } = (blocks[tile] ||= decodeChunk(readFileSync(`public/chunks/c_${tile}.bin`)).buildings)[i]; return Array.from({ length: pts.length / 2 }, (_, k) => [pts[2 * k], pts[2 * k + 1]]); };
const L = createLeveled({ emissive: [1, .84, .6], glass: { rough: .16, metal: .35 }, matte: { rough: .72, metal: .05 } }), { b, d } = L, rnd = mulberry32(1418);
const at = ([x, z]) => [x - X, z - Z], coll = [], far = [], finish = [];

/** A building of the map: edges by number, `g` ground at the middle of an edge, `top` of its walls, all in model metres. */
function lot(i, tile = '1_-2', h = blocks[tile]?.[i]?.h) {
  const r = ring(tile, i), P = r.map(at), out = ringArea(P) > 0 ? 1 : -1; h ??= blocks[tile][i].h;
  const c = [0, 1].map(k => r.reduce((s, p) => s + p[k], 0) / r.length), base = min(heightAt(...c), r.reduce((s, p) => s + heightAt(...p), 0) / r.length) - Y;
  return {
    r, P, h, top: base + h,
    /** s runs from left to right as seen from the street. */
    e(k, from = 0, to = 1) {
      let [p, q] = [P[k], P[(k + 1) % P.length]]; if (out > 0) [p, q] = [p, q];
      const mix = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], a = mix(from), z = mix(to), e = edge(a, z, out), m = [(a[0] + z[0]) / 2 + X, (a[1] + z[1]) / 2 + Z];
      return Object.assign(e, { g: heightAt(...m) - Y });
    },
  };
}
const quad = (e, s0, s1, y0, y1, o, hex, bucket = 0, B = b) => e.quad(B, s0, s1, y0, y1, o, hex, bucket);
/** A slat of a louvre: one face that leans back at its top. */
const slat = (B, e, s0, s1, y0, y1, o0, o1, hex) => B.pushQuad(0, e.p(s0, y0, o1), e.p(s0, y1, o0), e.p(s1, y1, o0), e.p(s1, y0, o1), hex, e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]));
/** A window standing proud of a front: frame, glass and a sill. Some panes are lit at night. */
function pane(e, s0, s1, y0, y1, o, { frame = 0x2c2e31, glass = 0x6f8ea3, lit = .25, bars = 1 } = {}) {
  e.bar(b, s0 - .07, s1 + .07, y0 - .07, y1 + .07, o - .1, o + .06, frame);
  quad(e, s0, s1, y0, y1, o + .075, rnd() < lit ? 0xa99a78 : glass, rnd() < lit ? GLOW : GLASS);
  for (let m = 1; m <= bars; m++) { const t = s0 + (s1 - s0) * m / (bars + 1); fin(d, e, t - .025, t + .025, y0, y1, o + .07, o + .11, frame); }
}
/** Straight member lying on a front, from (s0, y0) to (s1, y1): front and both long sides. */
function member(B, e, s0, y0, s1, y1, w, o0, o1, hex) {
  const l = hypot(s1 - s0, y1 - y0), u = -(y1 - y0) / l * w / 2, v = (s1 - s0) / l * w / 2, n = e.p(0, 0, 1).map((q, k) => q - e.p(0, 0, 0)[k]), t = e.p(1, 0).map((q, k) => q - e.p(0, 0)[k]);
  const [a, c, f, g] = [[s0 - u, y0 - v], [s0 + u, y0 + v], [s1 + u, y1 + v], [s1 - u, y1 - v]], side = t.map((q, k) => k === 1 ? v / w * 2 : q * u / w * 2);
  B.pushQuad(0, e.p(...a, o1), e.p(...c, o1), e.p(...f, o1), e.p(...g, o1), hex, n);
  B.pushQuad(0, e.p(...c, o0), e.p(...c, o1), e.p(...f, o1), e.p(...f, o0), hex, side);
  B.pushQuad(0, e.p(...a, o0), e.p(...a, o1), e.p(...g, o1), e.p(...g, o0), hex, side.map(q => -q));
}

// ---- Gallery at 52-1 with a skin of dark weathered boards over a glass ground floor --------------------------------------------
{
  const B = lot(146), boards = [0x5e5046, 0x55473d, 0x67584c, 0x4d4138], shown = [[7, 0, 1], [6, 0, 1], [5, 0, 1]], low = B.e(6).g;
  for (const [k, from, to] of shown) {
    const e = B.e(k, from, to), foot = low + 3.7, n = round((B.top + .7 - foot) / .4), p = (B.top + .7 - foot) / n;
    quad(e, -.2, e.len + .2, foot, B.top + .7, .1, 0x2f2823);
    for (let i = 0; i < n; i++) { const y = foot + i * p, o = .22 + (i % 3 === 1 ? .1 : i % 3 === 2 ? .04 : 0); slat(b, e, -.25, e.len + .25, y + .04, y + p - .02, o - .09, o, boards[(i * 7 + k) % 4]); }
    // ground floor: tall panes behind dark posts, a concrete foot
    quad(e, 0, e.len, e.g - 1, e.g + .35, .1, 0x77756f); quad(e, 0, e.len, e.g + .35, foot, .06, 0x7d8f92, GLASS);
    const m = max(1, round(e.len / 2.6)); for (let i = 0; i <= m; i++) { const s = e.len * i / m; fin(b, e, max(0, s - .06), min(e.len, s + .06), e.g + .3, foot, .05, .14, 0x26282a); }
    for (let i = 0; i < m; i++) if ((i + k) % 3 === 0) quad(e, e.len * (i + .08) / m, e.len * (i + .92) / m, e.g + 2.5, foot - .2, .075, 0xb09a70, GLOW);
    e.bar(b, -.25, e.len + .25, foot - .22, foot, 0, .4, 0x2b2522);
  }
  const s = B.e(6), a = B.e(5);
  pane(s, s.len - 3.2, s.len - 1.5, low + 5.2, low + 7.4, .33, { bars: 0 }); pane(s, s.len - 5.8, s.len - 4.7, low + 8.6, low + 11.1, .33, { bars: 0 });
  pane(s, 4, 5.1, low + 8.2, low + 10.4, .33, { bars: 0 }); pane(a, 2.2, 3.4, low + 8, low + 10, .33, { bars: 0 });
}

// ---- Art gallery on the corner of Insadong 14-gil: glass on the alley, a ribbed corner, a picture on the street --------------------
{
  const B = lot(106), a = B.e(2), s = B.e(1), foot = max(s.g, a.g) + 4.5, H = B.top + .5;
  quad(a, 3.2, a.len, foot, H, .2, 0x86a4b8, GLASS);
  for (let i = 0; i <= 6; i++) { const u = 3.2 + (a.len - 3.2) * i / 6; fin(b, a, u - .04, u + .04, foot, H, .1, .27, 0xb8bcbd); }
  for (let y = foot; y < H + .1; y += (H - foot) / 4) fin(b, a, 3.2, a.len, y - .04, y + .04, .1, .25, 0xb8bcbd);
  for (const [e, s0, s1] of [[a, 0, 3], [s, s.len - 1.3, s.len]]) { quad(e, s0, s1, foot, H + .3, .15, 0x9c8f7c); for (let y = foot; y < H + .2; y += .3) fin(b, e, s0, s1, y + .03, y + .25, .15, .27, 0xc3b6a0); }
  quad(s, 0, s.len - 1.3, foot, H, .14, 0xb9b5ac);
  // An own picture: washes and strokes of ink on a pale hanging.
  s.bar(b, .8, s.len - 2, foot + .6, H - .5, .14, .24, 0xd9d6cf);
  const w = s.len - 2.8, h = H - foot - 1.1;
  for (const [u, v, l, t, k, hex] of [[.08, .2, .36, .55, .2, 0x4d5257], [.3, .15, .25, .75, .1, 0xc06a62], [.52, .3, .7, .82, .24, 0x8aa0a8], [.6, .62, .92, .3, .12, 0x34373b], [.78, .2, .82, .85, .16, 0xd3a24f]]) member(b, s, .8 + w * u, foot + .6 + h * v, .8 + w * l, foot + .6 + h * t, k * 3, .24, .25, hex);
  s.bar(b, 0, s.len, foot - .3, foot, 0, .45, 0x2e3032); a.bar(b, 0, a.len, foot - .3, foot, 0, .45, 0x2e3032);
}

// ---- 48 Insadong-gil: two storeys of weathered timber hung in front of the brick, small lamps under them ---------------------------
{
  const B = lot(103), e = B.e(1), a = B.e(0), y0 = e.g + 4.7, H = B.top + .35;
  for (const [f, s0, s1] of [[e, .1, e.len + .5], [a, a.len - 3.2, a.len + .5]]) {
    f.bar(b, s0, s1, y0, H, 0, .5, 0x7c4f33);
    for (let s = s0; s < s1 - .1; s += .42) quad(f, s, min(s1, s + .03), y0, H, .51, 0x54331f, 0, d);
    for (const y of [y0 + (H - y0) / 2]) fin(b, f, s0, s1, y - .1, y + .1, .5, .54, 0x5f3b26);
    for (let s = s0 + .3; s < s1; s += 1.1) { const p = f.p(s, y0 - .12, .42); lathe(d, p[0], p[2], [[.001, p[1] - .07], [.06, p[1]], [.001, p[1] + .07]], 0xffe0a8, { sides: 4, bucket: GLOW, hard: true }); }
  }
  for (const r of [0, 1]) for (const c of [0, 1, 2]) { const s = 1.2 + c * 2.7, y = y0 + 1 + r * (H - y0) / 2; pane(e, s, s + 1.35, y, y + 1.9, .52, { frame: 0x3a2a20, glass: 0x7aa3c4 }); }
}

// ---- Anyoung Insadong: reddish lattice and louvres on the podium, a round column at the corner, light strips in the court, hotel tower
{
  const B = lot(623), red = 0x70443c, dark = 0x573a34, stone = 0x3b3938, roof = B.top, y1 = B.e(14).g + 4.5;
  const lattice = (e, s0, s1, low, high, o, turn = 0) => {
    quad(e, s0, s1, low, high, o - .18, 0x7f9fb0, GLASS);
    const n = max(2, round((s1 - s0) / 1.35)), w = (s1 - s0) / n, m = max(2, round((high - low) / 1.15)), h = (high - low) / m;
    for (let i = 0; i <= n; i++) fin(b, e, s0 + i * w - .05, s0 + i * w + .05, low, high, o - .1, o + .12, red);
    for (let j = 1; j < m; j++) for (let i = 0; i < n; i++) { const up = (i + j + turn) % 2 ? .24 : -.24; member(b, e, s0 + i * w, low + j * h - up, s0 + (i + 1) * w, low + j * h + up, .09, o - .06, o + .06, red); }
    for (let i = 0; i < n; i++) if (rnd() < .3) quad(e, s0 + i * w + .1, s0 + (i + 1) * w - .1, high - .5, high - .42, o - .15, 0xffe6bd, GLOW);
  };
  const louvres = (e, s0, s1, low, high, o) => {
    quad(e, s0, s1, low, high, o - .16, 0x2d2523); const n = round((high - low) / .34), h = (high - low) / n, m = max(1, round((s1 - s0) / 4.6));
    for (let i = 0; i < n; i++) slat(b, e, s0, s1, low + i * h + .03, low + (i + 1) * h - .06, o - .1, o + .05, i % 5 === 3 ? red : dark);
    for (let i = 0; i <= m; i++) { const s = s0 + (s1 - s0) * i / m; fin(b, e, max(s0, s - .06), min(s1, s + .06), low, high, o, o + .14, red); }
  };
  const mid = y1 + (roof - y1) * .48, foot = e => max(y1, e.g + 4.5), cap = e => { e.bar(b, -.3, e.len + .3, roof - .1, roof + .75, -.2, .5, red); e.bar(b, 0, e.len, foot(e) - .3, foot(e), 0, .5, stone); };
  // both arms, where they meet the street
  for (const k of [14, 6]) { const e = B.e(k); cap(e); lattice(e, 0, e.len, foot(e), mid, .42, k); louvres(e, 0, e.len, mid + .25, roof - .1, .42); e.bar(b, 0, e.len, mid, mid + .25, 0, .5, red); }
  // the long sides: five bands of louvres between pale slabs
  for (const [k, from, to] of [[5, 0, 1], [15, 0, 1]]) {
    const e = B.e(k, from, to), y1 = foot(e), n = round((roof - y1) / 3.7), h = (roof - y1) / n; cap(e);
    for (let i = 0; i < n; i++) { louvres(e, .1, e.len - .1, y1 + i * h + .3, y1 + (i + 1) * h, .3); e.bar(b, 0, e.len, y1 + i * h, y1 + (i + 1) * h - h + .28, 0, .48, 0xc9c4ba); }
  }
  // the court: dark brick bands, glass and strips of light on every floor
  const court = B.e(13); cap(court);
  for (let i = 0, n = 4, h = (roof - y1) / n; i < n; i++) {
    const y = y1 + i * h; quad(court, 0, court.len, y + 1.35, y + h, .16, 0x6f8793, GLASS); court.bar(b, 0, court.len, y, y + 1.35, 0, .55, stone);
    for (let s = 1.2 + i % 2; s < court.len - 1.5; s += 3.2) fin(b, court, s, s + 1.6, y + .5, y + .6, .55, .6, 0x6d6a66), quad(court, s, s + 1.6, y + .51, y + .59, .61, 0xffe8c4, GLOW);
    for (let s = 0; s <= court.len + .1; s += court.len / 10) fin(b, court, s - .05, s + .05, y + 1.35, y + h, .1, .24, 0x2b2c2e);
  }
  const back = B.e(12); cap(back); louvres(back, 0, back.len, y1, roof - .1, .36);
  // round concrete column where the southern arm meets the street
  const [cx, cz] = B.e(14).p(-.2, 0, .55).filter((_, i) => i !== 1), g = B.e(14).g; lathe(b, cx, cz, [[.55, g - .5], [.55, y1]], 0xa9a79f, { sides: 12 }); coll.push({ round: [cx, cz, .55], h: y1 });
  // Hotel, 14 storeys in all: pale blue glass from slab to slab, set back on the western leg.
  const W = [[487, -839], [464.6, -908], [485.2, -913], [507, -846]].map(at), s = ringArea(W) > 0 ? 1 : -1, H = roof + 25.5, n = 9, h = (H - roof) / n;
  W.forEach((p, i) => {
    const e = edge(p, W[(i + 1) % 4], s), m = round(e.len / 2.6), short = i % 2;
    quad(e, 0, e.len, roof, H, 0, 0x8fb2c6, GLASS);
    for (let f = 0; f < n; f++) { fin(b, e, 0, e.len, roof + f * h, roof + f * h + (short ? .5 : .32), 0, .14, short ? 0xaeb9bf : 0xdfe3e4); for (let c = 0; c < m; c++) if (rnd() < .16) quad(e, e.len * (c + .06) / m, e.len * (c + .94) / m, roof + f * h + .5, roof + (f + 1) * h - .06, .02, rnd() < .5 ? 0x9a8a68 : 0xb8a578, GLOW); }
    for (let c = 0; c <= m; c++) fin(c % 2 ? d : b, e, max(0, e.len * c / m - .04), min(e.len, e.len * c / m + .04), roof, H, 0, .1, 0xc4cdd1);
    e.bar(b, -.1, e.len + .1, H, H + 1.1, -.3, .2, 0xd9dcdb);
  });
  slab(b, W, H, 0x9d9a92); const c = [0, 1].map(k => W.reduce((q, p) => q + p[k] / 4, 0)), core = W.map(p => p.map((v, k) => c[k] + (v - c[k]) * .5));
  core.forEach((p, i) => { const e = edge(p, core[(i + 1) % 4], s); quad(e, 0, e.len, H, H + 3.4, 0, 0xb4b6b3); }); slab(b, core, H + 3.4, 0xa3a39c);
  coll.push({ ring: W, h: H, low: roof });
  const l = hypot(W[1][0] - W[0][0], W[1][1] - W[0][1]), w = hypot(W[2][0] - W[1][0], W[2][1] - W[1][1]);
  far.push(['b', c[0], roof, c[1], w, H - roof + 1, l, Math.atan2(W[1][0] - W[0][0], W[1][1] - W[0][1]), 0x93aebd]); finish.push(2);
  // Six-sided pavilion with a tiled roof in the court.
  const [px, pz] = at([514.6, -883.2]), q = heightAt(514.6, -883.2) - Y, six = r => Array.from({ length: 6 }, (_, i) => [px + r * cos(i * PI / 3), pz + r * sin(i * PI / 3)]);
  lathe(b, px, pz, [[2.05, q - .4], [2.05, q + .4]], 0xb7ada0, { sides: 6, hard: true }); slab(b, six(2.05), q + .4, 0xa57d52);
  for (const [x, z] of six(1.75)) addStrut(b, [x, q + .4, z], [x, q + 3.1, z], .1, 0x9a6a40);
  six(1.75).forEach((p, i, r) => { const e = edge(p, r[(i + 1) % 6], 1); e.bar(b, 0, e.len, q + 2.75, q + 3.1, -.08, .08, 0x9a6a40); if (i !== 1) { e.bar(b, 0, e.len, q + .95, q + 1.03, -.04, .04, 0xb28452); for (let k = 1; k < 7; k++) quad(e, e.len * k / 7 - .02, e.len * k / 7 + .02, q + .4, q + .95, 0, 0xb28452, 0, d); } });
  lathe(b, px, pz, [[2.75, q + 3.05], [1.9, q + 3.5], [1, q + 4.15], [.16, q + 4.95]], 0x565b5f, { sides: 6, hard: true }); lathe(b, px, pz, [[2.75, q + 3.05], [.2, q + 3.2]], 0x7a5233, { sides: 6, hard: true });
  for (const [x, z] of six(1)) addStrut(b, [px + (x - px) * 2.8, q + 3.13, pz + (z - pz) * 2.8], [px + (x - px) * .2, q + 4.95, pz + (z - pz) * .2], .09, 0x484c50); lathe(b, px, pz, [[.18, q + 4.9], [.26, q + 5.15], [.05, q + 5.5]], 0x8f8c84, { sides: 6 });
  coll.push({ ring: six(2.05), h: q + .4 }, ...six(1.75).map(p => ({ round: [...p, .12], h: q + 3 })));
}

// ---- 45 Insadong-gil: aluminium louvres above the shops, reaching over the roof -----------------------------------------------------
{
  const B = lot(176), e = B.e(0), a = B.e(1), y0 = e.g + 4.8, H = B.top + 2.2;
  for (const [f, s0, s1] of [[e, 0, e.len + .5], [a, -.5, a.len]]) {
    for (let y = y0; y < H; y += .27) slat(b, f, s0, s1, y, y + .17, .4, .56, 0xb9bdbf);
    for (let s = s0; s <= s1 + .01; s += (s1 - s0) / 4) { fin(b, f, max(s0, s - .06), min(s1, s + .06), y0 - .1, H + .05, .2, .4, 0x63686b); if (H > B.top) fin(b, f, max(s0, s - .06), min(s1, s + .06), B.top, H, .1, .3, 0x4c5053); }
  }
  // climbers at the northern end
  for (let i = 0; i < 11; i++) { const s = .2 + rnd() * 1.5, y = y0 + rnd() * (H - y0 - 1), w = .5 + rnd() * .45; e.bar(d, s, s + w, y, y + w * 1.4, .5, .62 + rnd() * .1, [0x4f6b3c, 0x5d7a45, 0x43592f][i % 3]); }
}

// ---- Tea house at 45-1: a white screen whose ribs gather into pointed arches ---------------------------------------------------------
{
  const B = lot(177), e = B.e(4), G = e.g, H = B.top + 1.4, piers = 4, spring = G + 2.6, crown = G + 7.4, white = 0xeee9dc;
  quad(e, 0, e.len, G - 1, crown - 1, .05, 0x5e6f74, GLASS); quad(e, 0, e.len, crown - 1, B.top, .06, 0xd9d2c0); quad(e, .3, e.len - .3, G + 3.3, G + 4.2, .09, 0x8fc0d8); quad(e, .3, e.len - .3, G + 2.9, G + 3.05, .1, 0xf3dcae, GLOW);
  for (let i = 0; i <= 6; i++) fin(b, e, max(0, e.len * i / 6 - .04), min(e.len, e.len * i / 6 + .04), G, crown - 1, .05, .13, 0x8a8d8c);
  e.bar(b, 0, e.len, G - 1, G + .12, 0, .75, 0xa9a59b);
  const span = e.len / (piers - 1), per = 4, P = 2.3;
  for (let p = 0; p < piers; p++) for (let j = -per; j <= per; j++) {
    const s0 = p * span + j * span / per / 2; if (s0 < -.01 || s0 > e.len + .01) continue;
    const base = min(e.len - .12, max(.12, p * span + j * .05)), pts = [], sway = j % 2 ? 1 : -1;
    for (let k = 0; k <= 8; k++) { const y = k ? spring + (H - spring) * (k - 1) / 7 : G + .1, t = min(1, max(0, (y - spring) / (crown - spring))), open = 1 - Math.sqrt(max(0, 1 - t * t)); pts.push([base + (s0 - base) * (y < spring ? 0 : 1 - Math.sqrt(1 - open) * (1 - t * .3)) + (y > crown - .8 ? sway * .17 * sin((y - crown) * PI / P) * min(1, (y - crown + .8)) : 0), y]); }
    for (let k = 0; k < 8; k++) { const [u, y] = pts[k], [v, z] = pts[k + 1]; member(b, e, max(.04, min(e.len - .04, u)), y, max(.04, min(e.len - .04, v)), z, .11, .42, .62, white); }
  }
  e.bar(b, 0, e.len, H - .06, H + .1, .4, .66, white); for (const s of [.06, e.len - .06]) fin(b, e, s - .06, s + .06, G, H, 0, .62, white);
}

// ---- Corner of Insadong 11-gil: dark slate shingles and large tilted windows ---------------------------------------------------------
{
  const B = lot(187), top = B.top + .3;
  for (const [k, pre] of [[3, 0], [0, 0]]) {
    const e = B.e(k), y0 = e.g + 4.7 + pre, n = round((top - y0) / .42), h = (top - y0) / n, out = e.p(0, 0, 1).map((v, i) => v - e.p(0, 0, 0)[i]);
    for (let i = 0; i < n; i++) { const y = y0 + i * h, hex = [0x3c434c, 0x424a54, 0x373d45][i % 3]; b.pushQuad(0, e.p(-.24, y, .36), e.p(-.24, y + h, .26), e.p(e.len + .24, y + h, .26), e.p(e.len + .24, y, .36), hex, out); }
    for (let i = 0; i < n; i++) for (let s = (i % 2) * 1.1 + .2; s < e.len; s += 2.2) slat(d, e, s, s + .025, y0 + i * h, y0 + (i + 1) * h, .265, .365, 0x23282e);
    e.bar(b, -.24, e.len + .24, y0 - .25, y0, 0, .4, 0x2b2f34); e.bar(b, -.24, e.len + .24, top, top + .12, -.1, .34, 0x2b2f34);
  }
  const s = B.e(3), a = B.e(0), g = s.g;
  pane(s, 1, 4.6, g + 6.2, g + 9, .34, { bars: 1 }); pane(s, 3.6, 5.8, g + 11.4, g + 14.6, .34, { bars: 0 }); pane(a, .4, 4.4, g + 6.2, g + 9, .34, { bars: 2 }); pane(a, 6.2, 8.2, g + 10.8, g + 13.6, .34, { bars: 0 }); pane(a, 9.4, 10.6, g + 6.6, g + 8.4, .34, { bars: 0 });
}

/** Tiled lean-to roof along an edge: from the eave (o1, y0) up to (o0, y1), round tile rows and pale rafter ends. */
function tiles(e, s0, s1, o0, o1, y0, y1, hex = 0x5b625f, step = .42) {
  const up = [0, 1, 0]; b.pushQuad(0, e.p(s0, y0, o1), e.p(s0, y1, o0), e.p(s1, y1, o0), e.p(s1, y0, o1), hex, up); b.pushQuad(0, e.p(s0, y0 - .14, o1), e.p(s0, y1 - .14, o0), e.p(s1, y1 - .14, o0), e.p(s1, y0 - .14, o1), 0x4a3324, [0, -1, 0]);
  fin(b, e, s0, s1, y0 - .14, y0 + .03, o1 - .05, o1, 0x474d4b);
  for (let s = s0 + .1; s < s1; s += step) {
    const B = d, p = (u, y, o) => e.p(s + u, y, o); B.pushQuad(0, p(-.06, y0, o1 + .02), p(-.06, y1, o0), p(0, y1 + .07, o0), p(0, y0 + .07, o1 + .02), 0x6a716e, up); B.pushQuad(0, p(0, y0 + .07, o1 + .02), p(0, y1 + .07, o0), p(.06, y1, o0), p(.06, y0, o1 + .02), 0x656c69, up);
    if (round((s - s0) / step) % 2 === 0) quad(e, s - .06, s + .06, y0 - .3, y0 - .15, o1 - .12, 0xd9d4c6, 0, d);
  }
}
// ---- Old craft shop at 32: timber upper floor with white panels under a long tiled roof -----------------------------------------------
{
  const B = lot(640), e = B.e(1), a = B.e(0), c = B.e(2), g = e.g, y0 = g + 3.55, y1 = g + 6.35, brown = 0x4b3223, n = 6, w = e.len / n;
  quad(e, 0, e.len, y0, y1, -.12, 0x54606a, GLASS); for (const f of [a, c]) quad(f, 0, f.len, y0 - .3, y1 + 1, 0, 0xcfc9ba);
  for (let i = 0; i <= n; i++) { fin(b, e, max(0, i * w - .11), min(e.len, i * w + .11), y0, y1, -.12, .08, brown); if (i < n) { quad(e, i * w + .11, i * w + .75, y0 + .5, y1 - .2, .02, 0xe6e1d4); for (const s of [.8, 1.6]) fin(b, e, i * w + s - .04, i * w + s + .04, y0 + .4, y1 - .15, -.12, 0, 0x2e2019); if (i % 2) quad(e, i * w + .8, i * w + w - .15, y0 + .6, y1 - .3, -.1, 0xa88d5c, GLOW); } }
  e.bar(b, 0, e.len, y1 - .22, y1 + .02, -.12, .12, brown);
  // balcony rail with a row of small panels
  e.bar(b, -.1, e.len + .1, g + 3.3, g + 3.5, 0, .75, brown); e.bar(b, -.1, e.len + .1, g + 4.22, g + 4.32, .62, .74, 0x7a4d3a); fin(b, e, 0, e.len, g + 3.5, g + 4.22, .64, .7, 0x6b4033);
  for (let s = 0; s <= e.len; s += .62) quad(e, s - .04, s + .04, g + 3.5, g + 4.22, .72, 0x7f5644, 0, d);
  tiles(e, -.7, e.len + .7, -4.1, 1.15, y1 + .1, y1 + 2.05); e.bar(b, -.7, e.len + .7, y1 + 1.95, y1 + 2.3, -4.2, -3.95, 0x4c5250);
  coll.push({ ring: B.P, h: y1 + 1, low: y0 - .1 });
  far.push(['b', ...(([x, y, z]) => [x, y0 - .1, z])(e.p(e.len / 2, 0, -1.9)), e.len, y1 - y0 + 1, 4.2, Math.atan2(-e.dz, e.dx), 0x5a4a3c]); finish.push(10);
}

// ---- Tea house and tavern at 30: boards, a rail of flower boxes, red awnings and paper lanterns --------------------------------------
{
  const B = lot(214), e = B.e(3), g = e.g, F = 4.55, f2 = g + F, f3 = f2 + 3.5, f4 = f3 + 3.1, n = 5, w = e.len / n, wood = 0x8b6238;
  // second floor: open front behind the rail
  quad(e, 0, e.len, f2, f3 - .7, .08, 0x3a2c22); quad(e, 0, e.len, f2 + 1, f2 + 2.1, .1, 0x9a7440, GLOW); e.bar(b, 0, e.len, f2 - .1, f2 + .12, 0, .95, 0x7a3a2a); e.bar(b, 0, e.len, f2 + .95, f2 + 1.05, .82, .94, 0x5b3a26);
  for (let i = 0; i < n; i++) {
    const s = i * w; e.bar(b, s, s + .32, f2, f3 - .7, 0, .95, 0x94492f);
    for (let k = 0; k < 7; k++) { const u = s + .5 + k * (w - .6) / 7; quad(e, u, u + .05, f2 + .1, f2 + .95, .9, 0x5b3a26, 0, d); if (k % 2) quad(e, u, u + .5, f2 + .4 + k % 4 * .1, f2 + .45 + k % 4 * .1, .9, 0x5b3a26, 0, d); }
    e.bar(b, s + .5, s + w - .25, f2 + 1.05, f2 + 1.25, .72, 1, 0x4b3627); for (let k = 0; k < 4; k++) { const u = s + .55 + k * (w - .9) / 4; e.bar(d, u, u + .6, f2 + 1.22, f2 + 1.42 + (k % 3) * .05, .74, .99, [0xe8dfc4, 0xe6d9b0, 0xc4577e, 0x6d8a4c][(k + i) % 4]); }
    // awning
    const p = (u, y, o) => e.p(u, y, o); b.pushQuad(0, p(s + .2, f3 - 1.15, 1.35), p(s + .2, f3 - .62, .1), p(s + w - .02, f3 - .62, .1), p(s + w - .02, f3 - 1.15, 1.35), 0xb03328, [0, 1, 0]); fin(b, e, s + .2, s + w - .02, f3 - 1.4, f3 - 1.15, 1.33, 1.35, 0xb03328);
  }
  fin(b, e, e.len - .32, e.len, f2, f3 - .7, 0, .95, 0x94492f);
  tiles(e, 0, e.len, .05, .85, f3 - .6, f3 - .1, 0x4b4a48, .42);
  // third floor: boards with deep openings
  e.bar(b, 0, e.len, f3 - .1, f4, 0, .3, wood); for (let y = f3 + .15; y < f4 - .05; y += .26) quad(e, 0, e.len, y, y + .03, .31, 0x5a3c20, 0, d);
  for (let i = 0; i < n; i++) { const s = i * w + .75; pane(e, s, s + w - 1.5, f3 + .75, f4 - .55, .3, { frame: 0x3a271b, glass: 0x4a4038, lit: .7, bars: 2 }); const q = e.p(s - .32, f4 - .9, .55); lathe(b, q[0], q[2], [[.05, q[1] - .32], [.19, q[1] - .15], [.19, q[1] + .1], [.05, q[1] + .26]], 0xd9572f, { sides: 7, bucket: GLOW }); addStrut(d, e.p(s - .32, f4 - .62, .55), e.p(s - .32, f4 - .62, .3), .02, 0x2b2b2b); }
  // top: pale stone with a tiled edge
  quad(e, 0, e.len, f4, B.top, .06, 0xd8cdb0); for (let i = 0; i < n * 2; i++) { const s = (i + .2) * w / 2; pane(e, s, s + w * .3, f4 + .9, B.top - .7, .08, { frame: 0x5a4a38, glass: 0x5a6a72 }); }
  tiles(e, -.3, e.len + .3, -.1, .75, B.top - .1, B.top + .5, 0x4b4a48, .7);
}

// ---- 24 Insadong-gil on the crossing: white stair tower above grey brick ----------------------------------------------------------------
{
  const B = lot(337), e = B.e(1), T = B.top + 4.6, s1 = e.len - 1.4, s0 = s1 - 3.3, white = 0xe9e7e1;
  e.bar(b, s0, s1, e.g + 4.7, T, -3, .4, white); slab(b, [e.p(s0, 0, .4), e.p(s1, 0, .4), e.p(s1, 0, -3), e.p(s0, 0, -3)].map(p => [p[0], p[2]]), T, 0xc9c7c0);
  b.pushQuad(0, e.p(s0, B.top, -3), e.p(s0, T, -3), e.p(s1, T, -3), e.p(s1, B.top, -3), white, e.p(0, 0, -1).map((v, k) => v - e.p(0, 0, 0)[k]));
  pane(e, s0 + .5, s0 + 1.5, e.g + 6, B.top, .4, { frame: 0xb9bcba, bars: 0 });
  coll.push({ ring: [e.p(s0, 0, .4), e.p(s1, 0, .4), e.p(s1, 0, -3), e.p(s0, 0, -3)].map(p => [p[0], p[2]]), h: T, low: e.g + 4.7 });
}

// ---- 58 Insadong-gil: gilt window surrounds of the restaurant upstairs. 7 Insadong-gil: white front with a large hanging -----------------
{
  const e = lot(170).e(1), y = e.g + 4.75; e.bar(b, 3.6, 16.4, y + 2.35, y + 2.95, 0, .16, 0xb08d3e);
  for (let i = 0; i < 6; i++) { const s = 4 + i * 2.1, arch = [[s, y + .3], [s, y + 1.4], [s + .3, y + 1.85], [s + .75, y + 2.1], [s + 1.2, y + 1.85], [s + 1.5, y + 1.4], [s + 1.5, y + .3], [s, y + .3]]; quad(e, s, s + 1.5, y + .3, y + 1.4, .1, 0x22262b, GLASS); for (let k = 0; k < 7; k++) member(k < 1 || k === 5 ? b : b, e, ...arch[k], ...arch[k + 1], .1, .08, .2, 0xd9b04f); }
}
{
  const e = lot(367).e(3), g = e.g, H = lot(367).top; e.bar(b, 0, e.len, g + 4.7, H + .5, 0, .22, 0xdcd9d1); e.bar(b, 1.5, 9.5, g + 5.6, H - .1, .22, .32, 0xc9513f);
  const y = g + 5.6, h = H - .1 - y; quad(e, 1.5, 9.5, y, y + h * .28, .33, 0x3f7fa6); for (const [u, v, l, t, k, hex] of [[5.4, .42, 7.6, .9, .5, 0xf0e7d2], [8, .36, 8.4, .95, .7, 0xe8c25c], [9.6, .4, 11.8, .8, .45, 0x2d3338], [9.8, .82, 11.4, .45, .4, 0xf0e7d2]]) member(b, e, u - 3, y + h * v, l - 3, y + h * t, k, .33, .335, hex);
  for (const s of [2.5, 5.5, 8.5]) { addStrut(b, e.p(s, H + .4, .2), e.p(s, H + .75, 1.1), .03, 0x3a3b3c); const p = e.p(s, H + .7, 1.1); lathe(d, p[0], p[2], [[.02, p[1] - .12], [.12, p[1]], [.02, p[1] + .05]], 0xffeccb, { sides: 6, bucket: GLOW }); }
}
// ---- North end, west side: the panel of rusted steel beside the red front -------------------------------------------------------------------
{
  const e = lot(407, '0_-2').e(0), y = e.g + 4.7, H = lot(407, '0_-2').top; e.bar(b, 9.4, 14.6, y, H + .5, 0, .2, 0x8b8d8e); e.bar(b, 10, 13.6, y + 1.4, H - .2, .2, .3, 0x7d4a30); fin(b, e, 9.4, 15.9, y, y + 1.3, .2, .34, 0xb5312b); for (let k = 1; k < 4; k++) fin(d, e, 10, 13.6, y + 1.4 + k * 1.1, y + 1.43 + k * 1.1, .3, .31, 0x553120);
}

// ---- write ------------------------------------------------------------------------------------------------------------------------------------
const r2 = v => +v.toFixed(2), circle = ([x, z, r]) => Array.from({ length: 6 }, (_, i) => [x + r * cos(i * PI / 3), z + r * sin(i * PI / 3)]);
export const definition = () => ({
  id: ID, name: NAME, gu: '종로구', inline: true, keepShopFronts: true, lat: +(37.5665 - Z / 110950).toFixed(8), lon: +(126.978 + X / 88237.38064104556).toFixed(8), h: 54, r: 185, near: 900, pre: 250, ev: 400,
  approxDims: true, approxFacade: true, emissiveNight: 1, glb: `models/heroes/${ID}.glb`, ry: 0, far: true,
  coll: coll.map(({ ring, round: c, h, low }) => ({ pts: (ring || circle(c)).map(p => p.map(r2)), h: r2(h), ...(low != null ? { low: r2(low) } : {}) })),
});
if (process.argv[1]?.endsWith('gen-insadong.mjs')) {
  const file = `public/models/heroes/${ID}.glb`, old = existsSync(file) && readFileSync(file);
  const stats = await exportLeveled(L, ID); stats.drawCalls = await joinLights(ID); const made = readFileSync(file); stats.bytes = made.length;
  if (CHECK) { if (old) writeFileSync(file, old); if (!old || !made.equals(old)) { console.error('rebuild: node scripts/jongno/gen-insadong.mjs --write'); process.exitCode = 1; } }
  console.log(JSON.stringify(stats));
  if (process.argv.includes('--write')) {
    const put = (f, change) => { const p = 'public/data/' + f, t = readFileSync(p, 'utf8'), j = JSON.parse(t); change(j); writeFileSync(p, JSON.stringify(j, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v, t.startsWith('{\n') ? 2 : undefined).replaceAll('"__NEG_ZERO__"', '-0') + (t.endsWith('\n') ? '\n' : '')); };
    put('landmarks-meta.json', j => { const i = j.meta.findIndex(m => m.id === ID); j.meta[i < 0 ? j.meta.length : i] = definition(); j.farShapes[ID] = far.map(f => f.map((v, i) => typeof v === 'number' && i < 8 ? r2(v) : v)); j.skyline.walls[ID] = finish; });
    put('world-static.json', j => { j.landmarkDemY[ID] = r2(Y); });
    const en = 'public/i18n/en.json', t = readFileSync(en, 'utf8'); if (!JSON.parse(t)[NAME]) writeFileSync(en, t.trimEnd().slice(0, -1).trimEnd() + `,\n  ${JSON.stringify(NAME)}: ${JSON.stringify(TITLE)}\n}\n`);
    writeFileSync(`contributions/assets/${ID}.json`, JSON.stringify({
      id: ID, kind: 'landmark', name: `${TITLE} (${NAME})`, files: [`models/heroes/${ID}.glb`], license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)', author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true,
      origin: [+(126.978 + X / 88237.38064104556).toFixed(7), +(37.5665 - Z / 110950).toFixed(7)],
      notes: 'Original procedural model by scripts/jongno/gen-insadong.mjs. Fronts of twelve buildings on Insadong-gil, Jongno-gu, Seoul, set on the outlines and heights of the game map. Materials, patterns, colours and storeys follow photographs on Wikimedia Commons (March 2025, October 2020) and Seoul Mediahub, looked at and not copied. Sizes of members, exact window places, the place and height of the hotel tower and everything not visible in them are estimates. Pictures and hangings are own drawings. No names, logos or tenant signs.',
    }, null, 2) + '\n');
  }
}
