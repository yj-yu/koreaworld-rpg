// 난계로28길 before the Seoul Folk Flea Market: square purple parasols with the name of the market along the hall, green and white tents across,
// a long red and white awning along the car park, two bars with orange letters over the street. Seen in road view of 2026-07-17 (Kakao,
// 난계로28길); only looked at. How many stalls, what each sells and the distances between them are estimates (추정).
import { sheet, paint, builder, goods, stock, uv } from './dongmyo-goods.js';
import { folkOpen, dayOf, curioOf } from './dongmyo-core.js';
import { fronts, covers, SHED, release as releaseFronts } from './dongmyo-fronts.js';
import { frame, stand, parts, walls, clearCars, each, under } from './dongmyo-site.js';
export const F = frame([4110, -683.9], [.9392, .3433]); // s: metres east along the street, d: metres from its middle, the hall at d below -8
export const GATE = { s: 71.5, d: -7.6 };
const PURPLE = 0x8f86c4, PALE = 0xb9c4dc, GREEN = 0x2f9c7c, SEA = 0x7fb4b8, NAVY = 0x3458a8;
const KINDS = ['clothes', 'brass', 'junk', 'watch', 'shoes', 'radio', 'tools', 'brass', 'bags', 'lp', 'junk', 'hats', 'books'];
/** the hall's side: one parasol after another, open before the gate */
export const PARASOLS = [23, 26.6, 30.2, 33.8, 37.4, 41, 44.6, 48.2, 55, 58.6, 62.2, 79.4, 86, 89.6, 93.2, 96.8, 104, 107.6].map((s, i) => ({ id: 'p' + i, s, d: -4.15, side: 1, w: 2.7, what: KINDS[i % 13], roof: 'square', hex: i % 5 === 2 || i % 5 === 3 ? PALE : PURPLE }));
/** the other side */
export const TENTS = [[29, 3, 'clothes', NAVY, 'under'], [33.4, 2.8, 'tools', null, 'under'], [37.6, 3, 'shoes', PALE, 'under'], [42, 2.8, 'clothes', null, 'under'], [46.4, 2.8, 'bags', NAVY, 'under'], [57, 2.8, 'junk', null, 'under'], [61, 2.2, 'drink', null, 'under'],
  [94, 3, 'brass', GREEN], [97.6, 3, 'junk', SEA], [101.2, 3, 'clothes', GREEN], [104.8, 2.8, 'watch', GREEN], [108.6, 2.8, 'radio', SEA]].map(([s, w, what, hex, how], i) => ({ id: 't' + i, s, d: how ? 5 : 4.3, side: -1, w, what, hex, roof: hex == null ? '' : how ? 'square' : 'tent' }));
export const GROUND = [[113, -3.9, 1, 3, 'junk'], [117, -3.9, 1, 2.6, 'heap'], [121, -3.9, 1, 2.8, 'junk'], [112.6, 3.7, -1, 2.8, 'shoes'], [116.4, 3.7, -1, 2.8, 'junk']].map(([s, d, side, w, what], i) => ({ id: 'g' + i, s, d, side, w, what }));
const CANOPY = [26, 64], BARS = [52, 83];

export function* folk(K, { night }) {
  const { THREE } = K, T = builder(THREE), M = goods(T), Q = parts(T), solid = { always: [], open: [], shut: [] }, spots = [], men = [], day0 = dayOf(K.kst()).n;
  const map = sheet(THREE); yield; const mat = paint(THREE, map, night), at = (q, dd = 0) => stand(K, T, F, q.s, q.d + dd, q.side, q.w), post = (s, d, r, top) => { const [x, z] = F.P(s, d), y = K.ground(x, z); return { pts: new Float32Array([x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r]), x0: x - r, x1: x + r, z0: z - r, z1: z + r, top: y + top }; };
  T.drape((x, z, y) => { const g = K.ground(x, z, y); return Math.abs(g - y) < .5 ? g : y; });
  yield* Q.add('always', () => {
    // the long awning along the car park: red posts, red and white cloth. One piece for every 3.8 m of the slope
    const n = 10, l = (CANOPY[1] - CANOPY[0]) / n; for (let i = 0; i < n; i++) { const s = CANOPY[0] + (i + .5) * l, o = stand(K, T, F, s, 5.6, -1, l); M.awning(0, -1.5, 1.35, l, [0xc22f33, 0xc22f33, 0xc22f33, 0xeeebe4, 0xeeebe4, 0xeeebe4], 2.85, 2.6, false); for (const z of [-1.4, 1.25]) T.bar(0xb02a2e, [-l / 2, 0, z], [-l / 2, z < 0 ? 2.8 : 2.6, z], .035, 5); solid.always.push(post(s + l / 2, 5.6 + 1.4, .06, 2.6), post(s + l / 2, 5.6 - 1.25, .06, 2.6)); }
    // bars over the street with the hours in lamps
    for (const s of BARS) { const [x, z] = F.P(s, 0), y = K.ground(x, z), g = d => { const p = F.P(s, d); return K.ground(p[0], p[1]) - y; }; T.at(x, y, z, Math.atan2(-F.u[0], -F.u[1]));
      for (const d of [-3.1, 3.1]) { T.box(0x5b6168, d, Math.min(g(d), g(-d)) - .1, 0, .24, 5.3, .24); T.box(0xe0b32a, d, Math.min(g(d), g(-d)) + .3, 0, .26, .9, .26); solid.always.push(post(s, d, .14, 5)); }
      T.box(0x17181b, 0, 4.55, 0, 6.5, .72, .3, { low: true }); for (const k of [1, -1]) T.quad([[-3 * k, 4.62, .156 * k], [3 * k, 4.62, .156 * k], [3 * k, 5.2, .156 * k], [-3 * k, 5.2, .156 * k]], 0xffffff, uv('led')); }
    // a board beside the gate: closed on Tuesdays
    { const o = stand(K, T, F, 66.6, -5.9, 1, 1); for (const a of [-.42, .42]) T.bar(0x8b9096, [a, 0, 0], [a, 1.7, 0], .025, 5); T.box(0xb9202a, 0, .8, 0, 1.14, .92, .05).quad([[-.55, .82, .031], [.55, .82, .031], [.55, 1.7, .031], [-.55, 1.7, .031]], 0xffffff, uv('hours')); solid.always.push(o.block(.95, .1, 1.6)); }
    // a cargo tricycle at the kerb
    { const o = stand(K, T, F, 88.5, 3.25, -1, 2.6); for (const [x, z] of [[-.95, 0], [.75, .42], [.75, -.42]]) for (const k of [1, -1]) T.quad([[x - .26, .02, z + .03 * k], [x + .26, .02, z + .03 * k], [x + .26, .54, z + .03 * k], [x - .26, .54, z + .03 * k]], 0x222326); T.box(0x2d5f9a, .62, .5, 0, 1.25, .3, .86, { low: true }).bar(0x2a2c30, [-.95, .3, 0], [-.8, 1.02, 0], .025).bar(0x2a2c30, [-.8, 1.0, -.3], [-.8, 1.0, .3], .018).bar(0x2a2c30, [-.95, .32, 0], [0, .45, 0], .03).bar(0x2a2c30, [-.3, .42, 0], [-.35, .78, 0], .02).box(0x1c1c1e, -.38, .78, 0, .28, .07, .2); M.crate(.4, .8, 0, 0x5cb377, .1).crate(.92, .8, .05, 0xe9bd3e, -.1).carton(.6, 1.1, 0, .2); solid.always.push(o.block(2.4, .9, 1.1)); }
  });
  const roof = (q, i) => { if (q.roof === 'square') { M.square(0, .1, q.w + .35, q.hex, { h: 2.1 + (i % 3) * .05, name: true, edge: q.hex === PURPLE ? 0x6d68a8 : q.hex === PALE ? 0x7f8cb4 : q.hex }); M.lamp(.5, 1.95, .1); } else if (q.roof === 'tent') { M.tent(0, .05, q.w + .2, 2.7, q.hex); M.lamp(.2, 1.9, 0); } else M.lamp(0, 2.3, .2); };
  yield* Q.add('open', function* () { yield* each([...PARASOLS, ...TENTS], (q, i) => {
    const o = q.o = at(q); roof(q, i); stock(T, M, q, i + 50, o); M.stool(q.w * .32, -1.15, [0xc0392f, 0x3a6cb0, 0xe6e2d8][i % 3]);
    solid.open.push(o.block(q.w - .1, 1.2, .9, -.1)); const [mx, mz] = o.W(-.15, -1.2), [x, z] = o.W(.2, 1.4), [hx, hz] = o.W(.2, .6);
    men.push({ id: q.id, x: mx, y: K.ground(mx, mz), z: mz, yaw: o.yaw, trade: q.what === 'drink' ? 'food' : ['clothes', 'shoes', 'hats', 'bags'].includes(q.what) ? 'cloth' : 'goods' });
    const s = { id: q.id, who: q.id, x, z, y: o.y, hx, hz, hy: .72, r: 1.6 };
    if (q.what === 'clothes') spots.push({ ...s, kind: 'heap' }); else if (q.what === 'drink') spots.push({ ...s, kind: 'food', icon: '🍵', dish: '식혜 한 잔', won: 2000, after: '살얼음 뜬 식혜가 달고 시원해요.' }); else if (q.what === 'brass') spots.push({ ...s, kind: 'thing', q: curioOf('green', day0 + i) }); else if (q.what === 'lp') spots.push({ ...s, kind: 'thing', q: curioOf('purple', day0 + i) }); });
  yield* each(GROUND, (q, i) => { const o = at(q); if (q.what === 'heap') M.heap(0, 0, q.w, 1.5, .62, 90 + i, { rug: 0xb0b4b8 }); else if (q.what === 'shoes') M.shoes(0, 0, q.w, 1.3, 90 + i); else M.junk(0, 0, q.w, 1.5, 90 + i, 0, 0xffffff, 32); M.stool(-q.w / 2 - .3, -.4, 0x3a6cb0, .34); const [mx, mz] = o.W(-q.w / 2 - .3, -.4), [x, z] = o.W(.2, 1.25), [hx, hz] = o.W(.2, .5); men.push({ id: q.id, x: mx, y: K.ground(mx, mz), z: mz, yaw: o.yaw, trade: 'goods', seat: .34 }); solid.open.push(o.block(q.w - .5, .8, .3)); if (q.what === 'heap') spots.push({ id: q.id, who: q.id, kind: 'heap', x, z, y: o.y, hx, hz, hy: .35, r: 1.8 }); }); });
  yield* Q.add('shut', () => each([...PARASOLS, ...TENTS], (q, i) => { if (i % 6 === 5) return; const o = at(q, -.1 * q.side); M.tarp(0, -.1, q.w * .92, 1.3, .85 + (i % 4) * .13, [0xa4abb0, 0x4676c0, 0x5c8a76, 0xb4babd][i % 4], i + 60); if (q.roof === 'square') { T.box(0x4c4f55, 0, 0, -.95, .46, .07, .46).bar(0xd8dade, [0, .06, -.95], [0, 2.75, -.95], .021, 5).turn(q.hex, 0, 1.0, -.95, [[.05, 0], [.13, .12], [.1, .7], [.06, 1.5], [0, 1.72]], 9, 'canvas'); } solid.shut.push(o.block(q.w * .8, 1, .8, -.1)); }));
  // the shed across the street, and the name of the street's market on a post at the corner
  const shop = yield* fronts(K, F, { night, list: SHED, more(T, uv) { const o = stand(K, T, F, 72.6, 4.3, -1, 1.2); T.bar(0x3f7fa8, [0, -.1, 0], [0, 3.7, 0], .045, 7).box(0xe9e9e6, 0, 3.2, .06, 1.24, .36, .05, { low: true }); for (const k of [1, -1]) T.quad([[-.6 * k, 3.22, .06 + .027 * k], [.6 * k, 3.22, .06 + .027 * k], [.6 * k, 3.54, .06 + .027 * k], [-.6 * k, 3.54, .06 + .027 * k]], 0xffffff, uv('folkway')); solid.always.push(o.block(.16, .16, 3)); } });
  solid.always.push(...shop.solid);
  const mesh = K.show(Q.finish('market-dongmyo-folk', mat)); let state = '', lit = null; const W = walls();
  const cars = clearCars(THREE, (x, z) => { const [s, d] = F.of(x, z); return s > 14 && s < 132 && d > -7.5 && d < 7; });
  const glow = [...PARASOLS, ...TENTS].map(q => [q.o.x, q.o.z, q.o.y + 2, '', 0, Math.sin(q.o.yaw), Math.cos(q.o.yaw), 1, 2.4, 1.1, 1]);
  const lamps = on => { const l = K.G().streetlights; if (!l || on === lit) return; lit = on; if (on) (l.areaFronts ||= new Map()).set('market-dongmyo', glow); else l.areaFronts?.delete('market-dongmyo'); };
  return {
    mesh, F, more: [shop.mesh], on: ((a, b) => (x, z, h = 0) => { if (a(x, z, h) || b(x, z, h)) return true; const [s, d] = F.of(x, z); return h < 5 && s > 95 && s < 123 && d > 7 && d < 11; })(under(F, [...PARASOLS, ...TENTS, ...GROUND]), covers(F, SHED)), solid, men, spots, get state() { return state; }, rows: () => men, near: () => state === 'open' ? spots : [],
    step(hour, kst) { const next = folkOpen(hour, dayOf(kst)) ? 'open' : 'shut'; cars.step(); lamps(next === 'open' && night.value > .3); if (next === state) return false; state = next; Q.show(['always', next]); W.set([...solid.always, ...solid[next]]); return true; },
    dispose() { K.drop(shop.mesh); releaseFronts(); W.clear(); cars.clear(); lamps(false); },
  };
}
