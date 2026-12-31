// Draws the real signs of Gyeongdong Market and of the herb street (gyeongdong-signs.js, gyeongdongmore-signs.js): gold and white letters on planks, printed boards,
//   light boxes, carved timber boards, arched ways in, and what hangs over the lane by each shop: octagons, arrows, apples, round boxes.
//   All of one half are ONE mesh and one draw. Signs further away than NEAR keep only the faces of their letters, those past FAR are left out; that list is made anew every few metres.
//   Letters come from the letter sheet of the shop signs (src/signs.js), so they stay sharp and need no memory of their own. | is the raised dot of printed Korean.
import { PLAIN } from './gyeongdongmore-signs.js';
import { wood, strip, octagon, cloth } from './kit/real-signs.js';
const { max, min, round, hypot, sin, cos, PI } = Math, DAY = 2.62, NEAR = 38, FAR = 150;
const dot = s => s.replaceAll('|', '\u00b7'), wide = (s, h, gap = 0) => [...s].reduce((a, c) => a + (c === ' ' ? .3 : /[0-9.,|()~-]/.test(c) ? .5 : /[A-Za-z]/.test(c) ? .62 : .93), 0) * h + gap * h * max(0, s.length - 1);
// figures nobody can have: there is no exchange 000
export const figures = seed => { let h = 7; for (const c of seed) h = (h * 31 + c.codePointAt(0)) % 9973; return h % 3 ? `000-${1000 + h % 9000}` : `010-0000-${1000 + h * 7 % 9000}`; };

/** One line of the lists: { a, b, name, l, r, sold, o: marks } */
export const read = text => text.split('\n').map(q => { const [at, name, l, r, m] = q.split(';'), [a, b] = at.split('-').map(Number), [sold, ...marks] = m.split(' ').filter(Boolean), o = {}; for (const k of marks) { const [n, v = 1] = k.split('='); o[n] = v; } return { a, b, name, l: l ? l.split('/') : null, r: r ? r.split('/') : null, sold, o }; });

const small = (lines, u, side, d, ink, seed, h = .115) => { const T = lines.map(t => t === '#' ? figures(seed) : dot(t)), w = max(...T.map(t => wide(t, h))) + .1, n = T.length; return { w, parts: T.map((t, i) => ['print', t, u + side * w / 2, (n - 1) * h * .62 - i * h * 1.24, w - .06, h, d, ink, 9, 0, DAY]) }; };
/** dark planks behind single letters: joints between the boards, a lighter one here and there */
const planks = (W, H, col = '#3d251a') => [['box', 0, 0, W - .01, H, .03, col, .5, '#1d110b'], ...[-.3, -.1, .1, .3].map((v, i) => ['band', 0, v * H, W - .03, .018, .032, '#170d08', 0]), ['band', 0, .2 * H, W - .03, H * .17, .0315, '#4a2d1f', .5], ['band', 0, -.2 * H, W - .03, H * .17, .0315, '#442a1c', .5]];
// letters of thick acrylic with a blue plate behind them that carries the small print
function gold(s, W) {
  const on = !s.o.off, h = .5, L = s.l && small(s.l, 0, 1, .066, '#e8ecf2', s.name, s.l.length > 1 ? .095 : .12), R = s.r && small(s.r, 0, 1, .066, '#dfe5ee', s.name, .105), nw = min(W - .3 - (L?.w || .2) - (R?.w || .2) - (s.o.pre ? .3 : 0), wide(s.name, h, .02)), pre = s.o.pre ? .34 : 0, all = nw + pre + (L?.w || .16) + (R?.w || .16), a = -all / 2, u = a + (L?.w || .16) + pre + nw / 2, out = planks(W, .8);
  const face = on ? s.o.cream ? '#fff3c4' : '#ffe53a' : '#e9ae22', side = on ? '#d6930c' : '#7d5408', lit = on ? 3.1 : 2.66;
  out.push(['box', a + all / 2, -.02, all, .25, .06, '#1f4076', DAY, '#0f2142']); if (L) out.push(...small(s.l, a, 1, .066, '#e8ecf2', s.name, s.l.length > 1 ? .095 : .12).parts); if (R) out.push(...small(s.r, u + nw / 2, 1, .066, '#dfe5ee', s.name, .105).parts);
  if (pre) [...s.o.pre].forEach((c, i, q) => q.length === 2 ? out.push(['raise', c, u - nw / 2 - .17, .13 - i * .27, .26, .26, .06, .12, face, side, lit, 9, 0]) : i || out.push(['print', s.o.pre, u - nw / 2 - .17, .3, .5, .15, .07, face, 9, 0, lit]));
  out.push(['raise', dot(s.name), u, .02, nw, h, .06, .14, face, side, lit, s.o.f ? +s.o.f : 12, .02]); return out;
}
// a name with one syllable in red, or on a red disc
const spelled = (s, u, v, w, h, d, ink) => { const q = [...s.name], step = w / q.length; return q.flatMap((c, i) => i === +s.o.red ? s.name.includes('쌀') ? [['disc', u - w / 2 + step * (i + .5), v, h * .62, d, '#b8242e', DAY], ['print', c, u - w / 2 + step * (i + .5), v, step, h * .9, d + .004, '#f6f1ea', 9, 0, DAY]] : [['print', c, u - w / 2 + step * (i + .5), v, step, h * 1.1, d, '#c3202c', 9, 0, DAY]] : [['print', c, u - w / 2 + step * (i + .5), v, step, h, d, ink, 9, 0, DAY]]); };
function printed(s, W) {
  const foot = s.o.foot === '' || s.o.foot === undefined ? undefined : s.o.foot;
  if (s.o.red) { const bg = s.o.bg || '#e8eaec'; return [['box', 0, 0, W - .015, .78, .06, bg, DAY, '#8b8f8e'], ...(foot ? [['band', 0, -.3, W - .02, .18, .063, foot, DAY]] : []), ...spelled(s, 0, foot ? .09 : .06, min(W - .3, wide(s.name, .46, .2)), .46, .065, s.o.ink || '#26241f'), ...(s.l ? [['print', dot(s.l.join(' ')), 0, -.3, W * .8, .11, .067, foot ? '#f4efe6' : '#7a1a24', 9, .05, DAY]] : [])]; }
  return strip({ name: s.name, bg: s.o.bg || '#e6e3da', ink: s.o.ink, foot, trade: s.l && foot ? s.l.join(' ') : undefined, side: s.l && !foot ? s.l : undefined, face: s.o.f && +s.o.f, gap: s.o.f ? .16 : W < 2.4 ? .15 : .5, no: !!foot }, W, .78).parts;
}
// a light box: white film with green and yellow corners, or a cream frame with a pattern in its corners
function green(s, W) {
  const lit = s.o.lit ? 3.15 : DAY, bg = s.o.bg || (s.o.lit ? '#f2f7f0' : '#dde3da'), out = [['box', 0, 0, W - .02, .78, .1, bg, lit, '#9aa09c'], ...[-.375, .375].map(v => ['band', 0, v, W - .02, .03, .103, '#b9bfbc', .4])], own = !!s.o.bg;
  if (!own) for (const e of [-1, 1]) for (let i = 0; i < 4; i++) out.push(['band', e * (W / 2 - .06 - i * .1), (i - 1.5) * .02 * e, .1, .7 - i * .1, .102, ['#7db33a', '#a4cc48', '#cddf62', '#e4ea9e'][i], lit]);
  if (s.o.mid) out.push(['band', 0, 0, W * .5, .72, .104, s.o.mid, lit]);
  const R = s.r && small(s.r, 0, 1, .108, '#20303a', s.name, s.r.length > 3 ? .1 : .125), room = W - .5 - (R?.w || 0) - (own ? 0 : .3), nw = min(room, wide(s.name, .42, .22)), u = (R ? -R.w / 2 : 0);
  if (R) out.push(...small(s.r, W / 2 - (own ? .12 : .34), -1, .108, '#20303a', s.name, s.r.length > 3 ? .1 : .125).parts.map((q, i) => (q[7] = i ? i % 2 ? '#23324a' : '#2a6a3a' : '#b8283a', q)));
  if (s.l) out.push(['print', dot(s.l.join(' ')), u, .3, room * .9, .1, .108, '#2f6a3a', 9, 0, DAY]); else if (!own) out.push(['print', 'T.' + figures(s.name), u + nw * .14, -.27, 1.2, .11, .108, '#24344c', 9, 0, DAY]);
  out.push(['print', dot(s.name), u + .014, .034, nw, .42, .105, '#a9aca4', s.o.f || 9, .22, .5], ['print', dot(s.name), u, .045, nw, .42, .108, s.o.ink || '#33352f', 9, .22, DAY]); return out;
}
function framed(s, W) {
  const lit = s.o.lit ? 3.15 : DAY, w = W / 2 - .09, out = [['box', 0, 0, W - .02, .8, .1, s.o.lit ? '#f1f7f6' : '#d9e0de', lit, '#9aa09c']], c = '#b9c07c';
  for (const v of [-.36, .36]) out.push(['band', 0, v, W - .06, .06, .103, c, lit]); for (const e of [-1, 1]) { out.push(['band', e * (W / 2 - .05), 0, .06, .7, .103, c, lit]); for (const f of [-1, 1]) out.push(['band', e * (w - .07), f * .27, .015, .11, .104, c, lit], ['band', e * (w - .07), f * .27, .11, .015, .104, c, lit], ['band', e * (w - .03), f * .22, .015, .11, .104, c, lit], ['band', e * (w - .12), f * .31, .11, .015, .104, c, lit]); }
  const nw = min(W - .6, wide(s.name, .4, .42)); out.push(['print', dot(s.name), .06, -.0, nw, .4, .108, '#20409a', 9, .42, DAY]); if (s.l) out.push(['print', dot(s.l.join(' ')), -W / 2 + .26 + min(W * .22, wide(s.l.join(' '), .1) / 2), .25, W * .44, .1, .108, '#1f2f66', 9, 0, DAY]);
  if (s.r) out.push(['print', 'T.' + figures(s.name), W * .1, -.27, W * .4, .1, .108, '#b3283c', 9, 0, DAY]); return out;
}
const white = (s, W) => { const o = wood({ name: dot(s.name), l: s.l || undefined, r: s.r?.map(q => q), lit: !s.o.off, h: .5, face: 9 }, W).parts; if (s.o.green) for (const q of o) if (q[0] === 'box') { q[6] = '#1f3d2e'; q[8] = '#10241a'; } return [...planks(W, .8, '#4a2b1e'), ...o]; };
function arched(s, W) { // a printed board under a low arch: the way into a hall of shops
  const c = s.o.arch, out = [['box', 0, -.06, W - .02, .66, .06, '#e9e7de', DAY, '#8b8f8e'], ...[-.36, .24].map(v => ['band', 0, v, W - .04, .05, .063, c, DAY])], n = 9, up = min(.5, W * .14), h = .27 + (s.l ? 0 : .06); for (let i = 0; i < n; i++) { const t = (i + .5) / n; out.push(['box', 0, .27 + up * t, (W - .04) * Math.sqrt(1 - t * t * .96), up / n + .002, .055, c, DAY]); }
  if (s.l) { const q = s.l.join(' ').split(' '), step = (W - .5) / q.length; q.forEach((t, i) => out.push(['print', t, -W / 2 + .25 + step * (i + .5), -.06, step * .84, .16, .066, '#2a2a28', 11, 0, DAY])); out.push(['print', s.name, 0, .27 + up * .42, W * .6, up * .56, .062, '#f1f2ea', 11, .5, DAY]); }
  else out.push(['print', s.name, 0, -.06, min(W - .4, wide(s.name, .4, .3)), .4, .066, '#26241f', 11, .3, DAY]); return out;
}
const gable = (s, W) => [['box', 0, .12, W, 1.1, .16, '#5a2a1c', DAY, '#321509'], ['box', 0, .72, W + .24, .1, .3, '#2b2320', .4], ['box', 0, .82, W * .7, .1, .24, '#2b2320', .4], ['raise', s.name, 0, .36, W - .2, .34, .16, .2, '#f2f1ec', '#8a8c8e', 2.9, 9, .02], ['box', 0, -.12, W - .16, .42, .18, '#eef3f6', 3.1], ...(s.l ? [['print', s.l.join(' '), 0, -.12, W - .3, .12, .186, '#5a3a24', 9, 0, DAY]] : [])];
// the timber boards of the herb street: letters cut from thick board between two carved strips
function carved(s, W, P) {
  const out = [], g = s.o.awn, d = P ? .07 : .035, ink = s.o.ink || '#f0eee6', scallop = hashed(s.name) % 2, L = s.l && small(s.l, 0, 1, d + .004, P ? ink : '#d9d3c4', s.name, .11), R = s.r && small(s.r, 0, 1, d + .004, P ? ink : '#d9d3c4', s.name, .1), own = s.r?.length === 1 && s.r[0] === '#';
  if (P) out.push(['box', 0, 0, W - .06, .74, .07, s.o.bg, DAY, '#6d6a62'], ...[-.355, .355].map(v => ['band', 0, v, W - .06, .025, .072, '#8f8c82', .2]), ...(s.o.foot ? [['band', 0, -.31, W - .08, .1, .072, s.o.foot, DAY]] : []));
  else { if (s.o.col) out.push(['box', 0, 0, W - .04, .72, .03, s.o.col, .35, '#20120c'], ...[-.24, -.08, .08, .24].map(v => ['band', 0, v, W - .06, .014, .032, '#1a100b', 0]));
    for (const e of [-1, 1]) { const x = e * (W / 2 - .11); if (scallop) { out.push(['box', x, 0, .1, .7, .045, '#d9d5c9', .5]); for (let i = 0; i < 5; i++) out.push(['disc', x + e * .045, .28 - i * .14, .062, .047, '#d9d5c9', .5], ['disc', x + e * .03, .28 - i * .14, .022, .05, '#4a443c', .2]); } else { out.push(['box', x, 0, .11, .7, .045, '#e2dfd4', .5]); for (let i = 0; i < 4; i++) { const v = .255 - i * .17; out.push(['band', x, v + .05, .075, .012, .048, '#4f4a42', .2], ['band', x + .032, v, .012, .1, .048, '#4f4a42', .2], ['band', x, v - .05, .075, .012, .048, '#4f4a42', .2], ['band', x - .032, v - .02, .012, .07, .048, '#4f4a42', .2], ['band', x - .006, v + .018, .05, .012, .048, '#4f4a42', .2]); } } } }
  const lw = L?.w || 0, rw = R && !own ? R.w : 0, room = W - .5 - lw - rw, h = min(.42, room / wide(s.name, 1, .1)), nw = min(room, wide(s.name, h, .1)), u = (lw - rw) / 2; if (L) out.push(...small(s.l, u - nw / 2 - .06, -1, d + .004, P ? ink : '#d9d3c4', s.name, .11).parts); if (R && !own) out.push(...small(s.r, u + nw / 2 + .06, 1, d + .004, P ? ink : '#d9d3c4', s.name, .1).parts);
  if (own) out.push(['print', figures(s.name), u + nw * .14, -.27, 1.1, .1, d + .004, P ? ink : '#d9d3c4', 9, .06, DAY]); const v = own ? .05 : 0, f = +(s.o.f || (hashed(s.name) % 3 ? 9 : 1));
  out.push(P ? ['print', dot(s.name), u, v, nw, h, d + .004, ink, f, .1, DAY] : ['raise', dot(s.name), u, v, nw, h, d, d + .06, ink, '#8d897e', .6, f, .1]); return out;
}
const hashed = s => { let h = 0; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h >>> 3; };
/** parts of a sign of family k for a front of W metres */
export function sign(k, s, W) {
  if (s.o.arch) return arched(s, W); if (s.o.gable) return gable(s, W); if (s.o.S) k = 'S';
  if (s.o.cloth === 1) return [...planks(W, .8, '#4a2b1e'), ...cloth(min(W - .3, 4), .6, '#e8c81c', [[s.name, 0, 0, .9, .6, '#a5262c', 9, .06]]).parts.map(q => (q[0] === 'box' && (q[5] = .05), q[0] === 'print' && (q[6] = .056), q))];
  if (s.o.red === 1 && k === 'Y') return [['box', 0, 0, W - .02, .8, .05, '#b3242e', DAY, '#6a1218'], ['print', s.name, W * .16, 0, W * .4, .4, .055, '#f6efe6', 9, .1, DAY], ...(s.l ? [['print', s.l[0], -W * .24, 0, W * .3, .22, .055, '#f6efe6', 9, 0, DAY]] : [])];
  if (!s.name) return k === 'Y' || k === 'W' ? planks(W, .8, k === 'W' ? '#4a2b1e' : undefined) : k === 'F' ? framed({ ...s, name: ' ' }, W) : k === 'L' ? green({ ...s, name: ' ', l: [' '] }, W) : [['box', 0, 0, W - .015, .78, .06, '#dcd8cb', .5, '#8b8f8e'], ['band', 0, -.3, W - .02, .18, .063, s.o.foot || '#6d7a8c', .5]];
  return { Y: gold, S: printed, L: green, F: framed, W: white, H: (q, w) => carved(q, w, false), P: (q, w) => carved(q, w, true) }[k](s, W);
}
/** What hangs over the lane beside the shop: [the board, how high its middle is above the ground, metres out], looked at from both ways */
export function hanging(k, s, lane) {
  const n = dot(s.name), no = figures(s.name), two = (y, parts) => [[0, parts], [PI, parts]].map(([turn, p]) => ({ y, turn, parts: p })), rings = (r, col, rim) => [...[0, .012, .024, .036, .048].map(d => ['disc', 0, 0, r, d, rim, .4]), ['disc', 0, 0, r, .06, rim, DAY], ['disc', 0, 0, r * .9, .063, col, 3]];
  if (s.o.oct) return [{ y: 4, turn: 0, ...octagon(n, dot(s.l?.[0]?.split(' ')[0] || PLAIN)) }];
  if (s.o.oval) return two(4, [...rings(.36, '#39507c', '#20304c'), ['print', n, 0, .05, .6, .15, .068, '#eef1f4', 9, 0, 3], ['print', no, 0, -.13, .5, .08, .068, '#eef1f4', 9, 0, 3]]);
  if (k === 'L' && !s.o.bg) return two(2.36, [...rings(.29, '#f4f7f2', '#b9bfc4'), ['disc', 0, 0, .24, .0635, '#f4f7f2', 3], ['print', n, 0, .02, .46, .12, .068, '#23262b', 9, 0, DAY], ['print', no, 0, -.12, .4, .06, .068, '#23262b', 9, 0, DAY], ...(s.r ? [['print', dot(s.r[0]), 0, .14, .32, .06, .068, '#b8283a', 9, 0, DAY]] : [])]);
  if (k !== 'Y' || s.o.S || s.o.arch || s.o.red || s.o.cloth) return [];
  if (lane === 'm2') return two(2.34, [...rings(.29, '#ffe44a', '#e2a818'), ['raise', '●', .07, .31, .2, .16, .0, .03, '#7cc24a', '#3f8a2c', 3, 9, 0], ['print', n, 0, .02, .48, .14, .068, '#3a2a14', 9, 0, DAY], ['print', no, 0, -.12, .4, .06, .068, '#3a2a14', 9, 0, DAY]]);
  // a yellow arrow box; the tip points to the shop
  const at = lane === 'n' ? 3.86 : 2.4, col = '#ffe13c', rim = lane === 'n' ? '#1d4a94' : '#c98f10'; return [[0, 1], [PI, -1]].map(([turn, e]) => ({ y: at, turn, parts: [['box', .06 * e, 0, .62, .27, .055, col, 3, rim], ['raise', e > 0 ? '◀' : '▶', -.36 * e, 0, .5, .5, 0, .055, col, rim, 3, 9, 0], ['print', n, .03 * e, .03, .54, .14, .06, '#3a2a14', 9, 0, DAY], ['print', no, .05 * e, -.08, .42, .06, .06, '#3a2a14', 9, 0, DAY]] }));
}

/** list: { x, y, z, yaw, parts, kind?, w?, h?, bg? }[], world metres. One mesh: first every sign with flat letters, then room for the signs nearby with their thick letters,
 *  which are made when one comes near and forgotten when one has gone. step() looks after every five metres. */
export function hangUp(K, list, name) {
  const { THREE } = K; let mesh = null, dead = false, timer = 0, from = [1e9, 0], N = null, I = null, first = 0, cap = 0, i = 0; const rows = [], o = list[0];
  const flat = q => ({ ...q, parts: q.parts.filter(p => !(p[0] === 'print' && p[5] < .13)).map(p => (p[0] === 'raise' ? ['print', p[1], p[2], p[3], p[4], p[5], p[7], p[8], p[11], p[12], p[10]] : p)) });
  const make = q => globalThis.__signBoards([[q.x, q.z, sin(q.yaw), cos(q.yaw), q.y, q.w || 1, q.h || 1, '', '', q.kind || 'flex', q.bg || '#eeeeee', '#222222', '', 9, q.age ?? 8, q.parts]]);
  // copies one sign into the mesh, its first corner at v; returns where the next one begins
  function write(g, B, v, normals) {
    const A = g.attributes, P = A.position.array; for (let c = 0; c < B.v; c++) { P[(v + c) * 3] = B.pos[c * 3] - o.x; P[(v + c) * 3 + 1] = B.pos[c * 3 + 1] - o.y; P[(v + c) * 3 + 2] = B.pos[c * 3 + 2] - o.z; }
    A.uv.array.set(B.uv.subarray(0, B.v * 2), v * 2); A.color.array.set(B.col.subarray(0, B.v * 3), v * 3); A.aSgEm.array.set(B.em.subarray(0, B.v), v);
    (normals || A.normal.data.array).set(B.norm.subarray(0, B.v * 4), v * 4);
    return v + B.v;
  }
  function work() {
    if (dead) return; if (!globalThis.__signBoards) { timer = setTimeout(work, 300); return; }
    const t0 = performance.now(); while (i < list.length && performance.now() - t0 < 3) { const q = list[i++], B = make(flat(q)); rows.push({ q, B, x: q.x, z: q.z, size: make(q).v, near: null }); }
    if (i < list.length) { timer = setTimeout(work, 16); return; }
    for (const r of rows) first += r.B.v; for (const r of rows) cap = max(cap, rows.reduce((n, e) => n + (hypot(e.x - r.x, e.z - r.z) < NEAR + 12 ? e.size : 0), 0));
    const n = first + cap, g = new THREE.BufferGeometry(), put = (s, a, m, small) => g.setAttribute(s, new THREE.BufferAttribute(a, m, small)); put('position', new Float32Array(n * 3), 3); put('uv', new Uint16Array(n * 2), 2, true); put('color', new Float32Array(n * 3), 3); put('aSgEm', new rows[0].B.em.constructor(n), 1);
    N = new rows[0].B.norm.constructor(n * 4); let v = 0; for (const r of rows) { r.at = v; r.idx = r.B.idx; v = write(g, r.B, v, N); r.B = null; } globalThis.__signTurn(g, N); N = null;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), rows.reduce((d, r) => max(d, hypot(r.x - o.x, r.z - o.z)), 0) + 12); I = new Uint32Array(rows.reduce((d, r) => d + r.idx.length, 0) + cap * 1.5 | 0); g.setIndex(new THREE.BufferAttribute(I, 1));
    mesh = new THREE.Mesh(g, globalThis.__signBake.material()); mesh.name = name; mesh.position.set(o.x, o.y, o.z); (K.scene || K.G().scene).add(mesh); step();
  }
  function step() {
    const p = K.G()?.camera?.position; if (!mesh || !p || hypot(p.x - from[0], p.z - from[1]) < 5) return; from = [p.x, p.z]; const g = mesh.geometry; let k = 0, v = first;
    for (const r of rows) {
      const d = hypot(r.x - p.x, r.z - p.z), close = d < NEAR && v + r.size <= first + cap; if (!close) r.near = null; if (d > FAR) continue; let at = r.at, idx = r.idx;
      if (close) { const B = r.near ||= make(r.q); at = v; idx = B.idx; v = write(g, B, v, null); } for (let j = 0; j < idx.length; j++) I[k++] = idx[j] + at;
    }
    const A = g.attributes; if (v > first) for (const [a, w] of [[A.position, 3], [A.uv, 2], [A.color, 3], [A.aSgEm, 1], [A.normal.data, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(first * w, (v - first) * w); a.needsUpdate = true; }
    g.index.clearUpdateRanges(); g.index.addUpdateRange(0, k); g.index.needsUpdate = true; g.setDrawRange(0, k); mesh.visible = k > 0;
  }
  if (list.length) work();
  return { step, get mesh() { return mesh; }, get triangles() { return (mesh?.geometry.drawRange.count || 0) / 3; }, dispose() { dead = true; clearTimeout(timer); mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; /* the material is the city's own */ } };
}
