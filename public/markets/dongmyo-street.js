// 종로58길, the street along the west wall of the shrine 동묘: stalls on the kerb before the shops every day after lunch, heaps of clothes on the
// asphalt under the wall at weekends, everything under tarpaulins at night. Seen in road view of 2026-07-27 (Kakao, 종로58길) and in the
// articles of mediahub.seoul.go.kr 2013622, 2018145, 2007137: the low wall of grey stone under a cap of tiles, the railing with blue posts and
// white curved rails, rainbow and blue parasols, striped awnings, books in stacks, the yellow letters on the road.
// Which stall stands where, and how many heaps, is an estimate (추정).
import { sheet, paint, builder, goods, stock, uv, part } from './dongmyo-goods.js';
import { streetState, walkOnly, dayOf } from './dongmyo-core.js';
import { fronts, covers, release as releaseFronts } from './dongmyo-fronts.js';
import { hash } from './merchants.js';
import { frame, stand, parts, walls, clearCars, clearWalls, inRoad, each, under } from './dongmyo-site.js';
export const S = frame([3507.7, -750.4], [.4118, .9113]); // s: metres south along the wall, d: metres from the wall towards the shops
// posts of the wall as the shrine's model has them, and the height under its eaves there
const POSTS = [[-5.4, 28.65], [4.2, 28.41], [13.65, 28.21], [23, 29.18], [32.5, 29.17], [41.9, 28.17], [51.3, 27.59], [60.7, 27.1], [70.2, 26.6], [79.6, 26.1], [89, 25.89], [98.8, 25.65]];
const eave = s => { let i = 1; while (i < POSTS.length - 1 && POSTS[i][0] < s) i++; const [a, p] = POSTS[i - 1], [b, q] = POSTS[i]; return p + (q - p) * (s - a) / (b - a); };
const RAIN = [0xc8352e, 0xe8b530, 0x3f8f4e, 0x2f62ad, 0xe8e6de, 0xd8732c], BLUE = [0x2450a4], STRIPE = [0x3a6fb0, 0xeceae2], TEAL = [0x2c8a86, 0xe6e4da], RED = [0xb8434a, 0xe9e0d6];
// stalls on the kerb: s, width, what, cover
export const STALLS = [
  [-3, 3, 'tools', 'tent', 0x2456b0], [1.2, 2.6, 'shoes', RAIN], [5, 2.8, 'bags', BLUE], [9, 3, 'clothes', [0xe9e7e0, 0xe9e7e0, 0x3f8f4e, 0xe9e7e0]], [13.2, 1.9, 'toast', RED], [17.2, 2.8, 'radio', BLUE], [21, 2.6, 'hats', RAIN],
  [25, 3, 'clothes', null], [29.4, 2.8, 'shoes', BLUE], [33.4, 2.4, 'watch', RAIN], [37.4, 3, 'clothes', BLUE], [41.6, 2.8, 'junk', [0x2c8a86, 0xe6e4da]], [45.6, 2.6, 'bags', RAIN],
  [65.6, 3, 'books', BLUE], [69.6, 2.8, 'clothes', RAIN], [73.6, 2.6, 'lp', BLUE], [77.8, 3, 'shoes', null], [82, 2.8, 'junk', RAIN], [86, 2.8, 'clothes', [0x7d3f86, 0xe5e2da]], [90.2, 2.8, 'tools', BLUE], [94.4, 2.6, 'hats', [0x2c8a86, 0xe6e4da]],
].map(([s, w, what, top, hex], i) => ({ id: 'k' + i, s, w, what, top, hex, d: 7.95 }));
// what lies on the ground between two stalls, so that the kerb is one long row of goods; every third gap or so stays open to the shops
export const FILLS = [[-.85, 'crates'], [3.1, 'books'], [7, 'heap'], [15.1, 'bags'], [19.15, 'shoes'], [23, 'crates'], [27.25, 'heap'], [35.4, 'books'], [39.55, 'bags'], [43.65, 'shoes'], [60.6, 'books'], [61.75, 'books'], [62.9, 'bags'], [67.65, 'books'], [71.6, 'crates'], [75.6, 'bags'], [79.95, 'crates'], [84, 'heap'], [88.1, 'shoes']].map(([s, what], i) => ({ id: 'f' + i, s, w: 1.0, what, d: 7.7 }));
// heaps under the wall at weekends, one running into the next as in the photographs of a market day (mediahub 1284376, 2015127, 2018702), with a step to the
// pavement now and then: s, width, and what
const RUN = [[-4.2, 3, 3, 2.6, 'shoes', 3, 0, 3, 2.8, 2.6, 'junk', 3, 3, 0, 2.6, 'shoes', 3, 3, 2.8, 0, 3, 2.4, 'junk', 3, 3, 0, 2.8, 'shoes', 3, 2.8, 'junk', 3, 0, 3, 3, 2.8, 'shoes', 3, 0, 3, 2.6, 'junk', 3, 3, 0, 3, 2.6, 'shoes', 3]];
export const HEAPS = RUN.flatMap(([s, ...l]) => l.flatMap((w, i) => { if (typeof w === 'string') return []; if (!w) { s += 1; return []; } s += w; return [{ s: +(s - w / 2).toFixed(2), w, what: typeof l[i + 1] === 'string' ? l[i + 1] : 'heap' }]; })).map((q, i) => ({ id: 'h' + i, ...q, d: 3.3 }));
/** clothes on rails behind the heaps, along the railing; the seller has the other end */
export const RACKS = HEAPS.filter((q, i) => i % 5 !== 3).map(q => [q.s + .55, q.w - 1.25]);
/** Who looks through the goods: more under the wall, some before the stalls. Where each one stands, the ages and the number are estimates (추정) */
export const BROWSERS = [...HEAPS.flatMap((q, i) => [-.34, .02, .36].slice(0, [3, 2, 3, 2, 3][i % 5]).map((a, k) => ({ q, k, a: a * q.w + (hash(q.id + k) % 20 - 10) / 60, side: 1, full: true, out: q.what === 'heap' ? 1.02 : .95 }))), ...STALLS.flatMap((q, i) => [-.28, .2].slice(0, i % 3 ? 1 : 2).map((a, k) => ({ q, k, a: a * q.w, side: -1, full: k > 0 || i % 2 > 0, out: q.what === 'toast' ? .85 : 1.55 })))]
  .map(b => { const h = hash('look' + b.q.id + b.k), old = h % 10 < 6; return { ...b, id: b.q.id + '-b' + b.k, age: old ? 58 + (h >>> 4) % 20 : 21 + (h >>> 4) % 24, sex: (h >>> 12) % 10 < (old ? 7 : 5) ? '남자' : '여자', turn: ((h >>> 16) % 11 - 5) * .06, work: [['prep', 'prep', null, 'prep'], ['prep', null], ['shelve', 'prep', null]][h % 3] }; });
const BRIGHT = [0xf2b3c2, 0xffffff, 0xd94a44, 0x3c4f86, 0xf0d9a8, 0x7fb7c4, 0x4d4d55, 0xe58a4e];
const BUNDLES = [[0, 2.6, 0x8199b8], [8, 3, 0xb9bec2], [19, 3.2, 0x4676c0], [30, 2.6, 0xa9b8a4], [43, 3.2, 0xb9bec2], [67, 2.8, 0x4676c0], [79, 3, 0xa2a9b0], [88, 2.4, 0x8199b8]];

export function* street(K, { night }) {
  const { THREE } = K, T = builder(THREE), M = goods(T), Q = parts(T), solid = { always: [], few: [], full: [], shut: [], open: [] }, spots = { open: [], full: [] }, men = { open: [], full: [] };
  const map = sheet(THREE); yield; const mat = paint(THREE, map, night), gy = (s, d) => { const [x, z] = S.P(s, d); return K.ground(x, z); };
  const at = (s, d, side, w) => stand(K, T, S, s, d, side, w);

  yield* Q.add('always', () => {
    // the stone face of the wall towards the street, over the plaster of the palace model
    T.at(0, 0, 0); const p = (s, y, d) => { const [x, z] = S.P(s, d); return [x, y, z]; };
    for (let i = 1; i < POSTS.length; i++) { const [a, b] = [POSTS[i - 1][0], POSTS[i][0]]; if (b - a < 1) continue; const n = Math.ceil((b - a) / 2.1); for (let k = 0; k < n; k++) { const s = a + (b - a) * k / n, e = a + (b - a) * (k + 1) / n, f = q => .045 - .0029 * q, g = q => gy(q, .5) - .12; T.quad([p(s, g(s), f(s)), p(e, g(e), f(e)), p(e, eave(e - .03) + .03, f(e)), p(s, eave(s + .03) + .03, f(s))], 0xffffff, part('stone', 0, 0, 1, 1)); } }
    // the railing on the kerb: blue posts, three white rails that hang like garlands
    for (let s = -5; s < 98; s += 2.4) { if (s > 48 && s < 61) continue; const e = s + 2.4, A = gy(s, 1.75), B = gy(e, 1.75); at(s, 1.75, 1, .4); T.turn(0x2456a8, 0, 0, 0, [[.05, 0], [.05, 1.0], [0, 1.03]], 5); T.turn(0xe6e3da, 0, .8, 0, [[.053, 0], [.053, .07]], 5); T.at(0, 0, 0); if (e > 98 || e > 48 && s < 48) continue; for (const [h, dip] of [[.94, .13], [.68, .1], [.42, .07]]) { const m = p((s + e) / 2, (A + B) / 2 + h - dip, 1.75); T.bar(0xe9e9e4, p(s, A + h, 1.75), m, .017, 3).bar(0xe9e9e4, m, p(e, B + h, 1.75), .017, 3); } }
    // letters on the road
    const flat = (s0, s1, d0, d1, q) => T.quad([[s0, d1], [s0, d0], [s1, d0], [s1, d1]].map(([s, d]) => { const [x, z] = S.P(s, d); return [x, G0(s, d) + .02, z]; }), 0xffffff, q); const G0 = (s, d) => Math.max(gy(s, d), gy(s, d + .3) - .02);
    const [a, b, c, d] = uv('only'); for (let i = 0; i < 7; i++) { const u0 = a + (c - a) * i / 7, u1 = a + (c - a) * (i + 1) / 7, s = 7.4 + i * 2.9, half = [[s, s + 1.1, 0], [s + 1.1, s + 2.2, 1]]; for (const [s0, s1, k] of half) flat(s0, s1, 5.3, 3.7, [u0, k ? b : (b + d) / 2, u1, k ? (b + d) / 2 : d]); }
    { const [e, f, g, h] = uv('when'); flat(4.6, 5.6, 6.9, 3.9, [e, f, g, h]); }
  });

  const cover = (q, o) => { const { top, hex, w } = q; if (top === 'tent') { M.tent(0, 0, w, 2.2, hex); for (const x of [-w / 2 + .15]) T.quad([[x, .1, -1], [x, .1, .6], [x, 2, .6], [x, 2, -1]], hex, uv('tarp')); } else if (top === RED) M.awning(0, -.9, .95, w + .3, RED, 2.45, 2.2), T.bar(0xb9bcbf, [-w / 2, 0, -.85], [-w / 2, 2.4, -.85], .02).bar(0xb9bcbf, [w / 2, 0, -.85], [w / 2, 2.4, -.85], .02); else if (top) M.parasol(w * .12, -.25, w * .52, top, 2.1 + (q.s % 3) * .06, .05); };
  T.drape((x, z, y) => { const g = K.ground(x, z, y); return Math.abs(g - y) < .5 ? g : y; });
  yield* Q.add('open', () => each(STALLS, (q, i) => { const o = q.o = at(q.s, q.d, -1, q.w); cover(q, o); stock(T, M, q, i, o); if (i % 3 === 1) M.chair(q.w * .3, -1.38, 0, 0); else M.stool(-q.w * .3, -1.4, [0xc0392f, 0x3a6cb0, 0xe6e2d8][i % 3]);
    solid.open.push(o.block(q.w, 1.3, .9, -.15)); const [hx, hz] = o.W(.2, .7), [x, z] = o.W(.2, 1.35), [mx, mz] = o.W(-.1, -1.35);
    men.open.push({ id: q.id, x: mx, y: K.ground(mx, mz), z: mz, yaw: o.yaw, trade: q.what === 'toast' ? 'food' : ['clothes', 'shoes', 'hats', 'bags'].includes(q.what) ? 'cloth' : 'goods' });
    if (q.what === 'clothes') spots.open.push({ id: q.id, who: q.id, kind: 'heap', x, z, y: o.y, hx, hz, hy: .75, r: 1.7 }); if (q.what === 'toast') spots.open.push({ id: q.id, who: q.id, kind: 'food', x, z, y: o.y, r: 1.7, icon: '🍞', dish: '계란 토스트', won: 1000, after: '설탕 솔솔 뿌린 토스트, 천 원에 든든해요.' }); }));
  yield* Q.add('open', () => each(FILLS, (q, i) => {
    const o = at(q.s, q.d, -1, q.w); if (q.what === 'heap') M.heap(0, 0, q.w, 1.3, .42, i + 40, { rug: 0xa9adb0, loose: 1 }); else if (q.what === 'shoes') M.shoes(0, 0, q.w - .1, 1.3, i + 9, 0, 0x4a78bc); else if (q.what === 'bags') M.bags(0, .35, q.w, .02, i + 3).bags(0, 0, q.w, .02, i + 4).bags(0, -.35, q.w, .02, i + 5);
    else if (q.what === 'books') T.put('bookbox', -.24, 0, .5, .1).put('bookbox', .28, 0, .46, -.08).put('bookpile', 0, .02, -.08, .4 + i, { s: .85 }).put('bookstacks', 0, 0, -.55, 0, { sx: .85 });
    else { M.crate(-.24, 0, .3, 0xc0392f, .05).crate(.26, 0, .28, 0xc0392f, -.06).crate(-.22, .3, .28, 0xe9bd3e, .02).crate(.24, 0, -.25, 0x4a7fd0, .1).crate(.25, .3, -.24, 0xc0392f, -.03).carton(-.26, 0, -.28, .1); for (let k = 0; k < 4; k++) T.put(k % 2 ? 'bowls' : 'kettle', -.33 + k * .2, .02, .72, k * 1.3); T.put('bowls', .25, .3, .28, .4).put('kettle', -.24, .6, .28, 1); }
    solid.open.push(o.block(q.w, 1.2, .4)); }));
  yield* Q.add('full', function* () { yield* each(HEAPS, (q, i) => { const o = q.o = at(q.s, q.d, 1, q.w), r = i * 7 % 5; if (q.what === 'heap') { M.heap(0, 0, q.w + .25, 1.6, .56 + r * .07, i + 1, { rug: [0x4a78bc, 0xc0504a, 0x55997a, 0xa9adb0][i % 4], loose: 4 }); for (let k = 0; k < 3; k++) T.put('g' + (i + k * 2) % 6, (k - 1) * q.w * .27, .3 + r * .05, .18 - (k % 2) * .25, i + k * 2.1, { s: .8, sy: 1.5, hex: BRIGHT[(i * 3 + k) % BRIGHT.length] }); if (i % 2 === 0) M.card(['c1', 'c2', 'c3', 'c5'][i / 2 % 4], q.w * .3, .3, .1, .44, (i % 3 - 1) * .3, .34); } else if (q.what === 'shoes') M.shoes(0, 0, q.w - .1, 1.4, i, 0, 0xc0504a), M.card('c4', q.w * .3, 0, -.72, .42, 0, .3); else M.junk(0, 0, q.w - .1, 1.4, i, 0, 0xffffff, 30), M.card('c10', q.w * .36, 0, -.7, .42, 0, .3);
      const sx = -q.w / 2 + .45, sz = -1.12; if (i % 3 !== 1) M.stool(sx, sz, [0x3a6cb0, 0xc0392f, 0xe6e2d8][i % 3], .34); const [mx, mz] = o.W(sx, sz), [x, z] = o.W(.2, 1.2), [hx, hz] = o.W(.2, .55);
      men.full.push({ id: q.id, x: mx, y: K.ground(mx, mz), z: mz, yaw: o.yaw, trade: q.what === 'junk' ? 'goods' : 'cloth', ...(i % 3 !== 1 && { seat: .34 }) }); if (q.what === 'heap') spots.full.push({ id: q.id, who: q.id, kind: 'heap', x, z, y: o.y, hx, hz, hy: .4, r: 1.9 }); solid.full.push(o.block(q.w, .9, .3)); });
    yield* each(RACKS, ([s, l], i) => { const o = at(s, 2.16, 1, l); M.rack(0, 0, l, s | 0, { h: 1.5 + i % 3 * .08 }); solid.full.push(o.block(l, .4, 1.6)); }); });
  for (const b of BROWSERS) { const o = b.q.o, [x, z] = o.W(b.a, b.out); men[b.full ? 'full' : 'open'].push({ id: b.id, x, y: K.ground(x, z), z, yaw: o.yaw + Math.PI + b.turn, trade: 'cloth', duty: null, age: b.age, sex: b.sex, work: b.work }); }
  // what stays out at night, wrapped up: the stalls, and bundles against the railing
  yield* Q.add('shut', () => each(STALLS, (q, i) => { const o = at(q.s, q.d + .1, -1, q.w), h = .8 + (i % 4) * .14; M.tarp(0, -.1, q.w * .92, 1.35, h, [0x4676c0, 0xa4abb0, 0x5c8a76, 0xb4babd, 0x4676c0][i % 5], i + 2); if (Array.isArray(q.top) && q.top !== RED) { T.bar(0xd3d5d7, [q.w * .4, .05, -.95], [q.w * .4, 2.3, -.95], .02, 5); T.turn(q.top[0], q.w * .4, .95, -.95, [[.05, 0], [.11, .15], [.085, .6], [.05, 1.25], [0, 1.4]], 9, 'canvas'); } solid.shut.push(o.block(q.w * .8, 1, h - .1, -.1)); }));
  yield* Q.add('bundle', () => each(BUNDLES, ([s, w, hex], i) => { const o = at(s, 2.55, 1, w); M.tarp(0, 0, w, 1.15, .85 + (i % 3) * .16, hex, i + 31); if (i % 2) M.crate(w / 2 + .25, 0, .1, [0xe9bd3e, 0x5cb377][i / 2 % 2 | 0], .2), M.crate(w / 2 + .22, .3, .08, 0x4a7fd0, -.1); solid.shut.push(o.block(w * .85, .9, .8)); solid.few.push(o.block(w * .85, .9, .8)); }));
  // the shops behind the stalls, and what they hang out by day
  const shop = yield* fronts(K, S, { night });
  yield* Q.add('open', () => each(shop.doors, (q, i) => { T.at(q.x, q.y, q.z, q.yaw); T.drape(null); if (q.kind === 'clothes') M.rack(0, 0, q.w, 31 + i); else if (q.kind === 'books') M.books(0, 0, q.w, 0, i + 5, 1.3); else if (q.kind === 'shoes') M.table(0, 0, q.w, .7, .55, 0xffffff, 'felt').shoes(0, 0, q.w, .7, i + 21, .55, null); else if (q.kind === 'hats') M.table(0, 0, q.w, .7, .66, 0xffffff, 'felt').hats(0, 0, q.w, .665, i); else { M.crate(-q.w * .3, 0, .05, 0x4a7fd0, .1).crate(-q.w * .3, .3, .05, 0xe9bd3e, -.05).carton(q.w * .1, 0, 0, .1).carton(q.w * .12, .3, 0, -.1, .9).carton(q.w * .38, 0, .05, .3); } }));
  solid.always.push(...shop.solid); const garden = clearWalls((x, z) => { const [s, d] = S.of(x, z); return s > 24 && s < 39 && d > 6.5 && d < 14; });
  const mesh = K.show(Q.finish('market-dongmyo-street', mat)); let state = '', walk = null; const W = walls();
  const cars = clearCars(THREE, (x, z) => { const [s, d] = S.of(x, z); return s > -8 && s < 104 && d > -1 && d < 11; });
  return {
    mesh, more: [shop.mesh], S, on: ((a, b) => (x, z, h) => a(x, z, h) || b(x, z, h))(under(S, [...STALLS, ...FILLS, ...HEAPS]), covers(S)), solid, men, spots, get state() { return state; },
    rows: all => all || state === 'full' ? [...men.open, ...men.full] : men.open, near: () => state === 'shut' ? [] : state === 'full' ? [...spots.open, ...spots.full] : spots.open,
    /** true when the state changed */
    step(hour, kst) {
      const day = dayOf(kst), next = streetState(hour, day), foot = walkOnly(hour, day); cars.step();
      if (foot !== walk) { walk = foot; inRoad(K.scene, 'dongmyo', next === 'full' || foot ? HEAPS.map(q => ({ x: q.o.x, z: q.o.z, yaw: Math.atan2(S.u[0], S.u[1]) })) : []); }
      if (next === state) return false; state = next; shop.shut(next === 'shut'); Q.show(['always', ...(next === 'shut' ? ['shut', 'bundle'] : next === 'few' ? ['bundle', 'open'] : ['open', 'full'])]);
      W.set([...solid.always, ...(next === 'shut' ? solid.shut : [...solid.open, ...solid[next]])]); inRoad(K.scene, 'dongmyo', next === 'full' ? HEAPS.map(q => ({ x: q.o.x, z: q.o.z, yaw: Math.atan2(S.u[0], S.u[1]) })) : []); return true;
    },
    dispose() { garden(); K.drop(shop.mesh); releaseFronts(); W.clear(); cars.clear(); inRoad(K.scene, 'dongmyo', []); },
  };
}
