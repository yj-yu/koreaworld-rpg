// Taereung Market (태릉시장), 중랑역로 in Junghwa-dong: two rows of dark steel booths on the kerbs with their backs to the street, a cream band with the names over each, white canopies
//   from the booths to the shops, parasols at the corners, goods and merchants on the side of the shops, and the green pillars at both ends. What is read and what is estimated: taereung-signs.js.
import { BOOTHS, CREAM, INK, LINE, PARASOLS, PILLARS, STEEL } from './taereung-signs.js';
import { place } from './yongmun-line.js';
import { goodsMaterial } from './kit/sheets.js';
import { maker } from './kit/build.js';
import { boards } from './kit/signs.js';
import { merchants, hash } from './merchants.js';
import { holdFloor } from './floor.js';
import { table } from './mangwon-eat.js';
import { nightOf, solids } from '../visit/market-table.js';

export const SHEETS = ['shop', 'tongin1', 'cooked', 'sides', 'dry2', 'backs2'], SHUT = h => h < 8 || h >= 21; // hours: estimate (추정)
/** Metres from the middle of the street: back of a booth, its open side, the edge of its counter; heights over the pavement */
export const BACK = 7.5, FRONT = 9.05, EDGE = 9.4, TOP = 2.42, TILES = [[17, -8], [17, -7]];
/** goods on the counter, who sells them, what one can buy there (mangwon-eat.js), the picture inside */
export const TRADES = {
  veg: { goods: ['spinach', 'lettuce', 'scallion', 'radish', 'cabbage', 'carrot', 'onion', 'potato', 'greenchilli', 'cucumber'], who: 'greens', buy: 'greens', back: 'back-greens' },
  fruit: { goods: ['apple', 'tangerine', 'tangerine', 'apple'], who: 'fruit', buy: 'fruit', back: 'back-fruit' },
  banchan: { goods: ['kimchi', 'namul-spinach', 'sprouts', 'bracken', 'squid-red', 'black-bean', 'lotus', 'spring-greens'], who: 'food', buy: 'banchan', back: 'back-banchan' },
  snack: { goods: ['tteokbokki', 'sundae', 'fishcake', 'mixed-fry', 'kimbap'], who: 'food', buy: 'bunsik', hot: 1 },
  hotteok: { goods: ['hotteok', 'twist', 'corndog', 'hotteok'], who: 'food', buy: 'hotteok', hot: 1 },
  jeon: { goods: ['bindae', 'smalljeon', 'mixed-fry', 'patty'], who: 'food', buy: 'jeon', hot: 1 },
  tteok: { goods: ['ricecake-rolls', 'ricecake-bean', 'ricecake-half'], who: 'food', buy: 'tteok' },
  tofu: { goods: ['ricecake-half', 'bean', 'sprouts'], who: 'food' },
  meat: { goods: ['trotters', 'chicken-gold', 'trotters'], who: 'meat' },
  diner: { goods: ['soup-red', 'noodles', 'fishcake'], who: 'food', hot: 1 },
  cafe: { goods: ['corndog', 'twist', 'croquette'], who: 'food', hot: 1 },
  grain: { goods: ['bean', 'black-bean', 'bean', 'drychilli'], who: 'dried', back: 'back-dried', sacks: 1 },
  dried: { goods: ['anchovy', 'laver', 'pollack', 'drychilli', 'bean'], who: 'dried', buy: 'dried', back: 'back-dried' },
  fish: { goods: ['mackerel', 'squid-red', 'mackerel', 'pollack'], who: 'fish', buy: 'fish', foam: 1 },
  clothes: { goods: ['socksT', 'scarfT', 'heapT', 'hatsT'], who: 'cloth', buy: 'clothes', back: 'back-clothes' },
  towels: { goods: ['scarfT', 'heapT'], who: 'cloth', back: 'folded' },
  shoes: { goods: ['tShoes', 'shoesT'], who: 'goods', buy: 'shoes', back: 'back-shoes' },
  goods: { goods: ['giftsT', 'glassesT', 'bagsT', 'socksT'], who: 'goods', back: 'stacks' },
  kitchen: { goods: ['kitchen', 'ladles'], who: 'goods', buy: 'goods', back: 'stacks' },
};
const { min, max, abs, round, sin, cos, atan2, PI } = Math, mul = (c, k) => c.map(v => v * k);
const lin = (h, k = 1) => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) * k; });
const STEELY = lin('#6a665e'), SEAM = lin('#48453f'), BAND = lin('#d9ceb6'), LIP = lin('#2f4f48'), FRAME = lin('#1d1e20'), PANE = [lin('#c9d3d2'), lin('#aebdc0'), lin('#dcd6c2'), lin('#8fb0c4')], WHITE = lin('#e4e5e2'), CLOTH = lin('#ddd2b4'), ALU = lin('#a5a9a8'), INSIDE = lin('#8d877b'), FLOOR = lin('#6b6862');
const RED = lin('#b3302c'), TEAL = lin('#1f8377'), FOAM = lin('#eceeed');

/** The booths as the game builds them: s (middle), w, the unit vector o from the street to the shops, yaw of the open side */
export const plan = () => BOOTHS.map(([side, a, b, trade, words, more = {}], i) => {
  const s = (a + b) / 2, c = place(LINE, s), o = [-c.uz * side, c.ux * side]; // place(): off runs to the north-west
  return { id: 'taereung-' + i, i, side, a, b, s, w: b - a, trade, words, more, x: c.x, z: c.z, o, yaw: atan2(o[0], o[1]), h: hash('taereung-' + i), name: words[0]?.[1] || '' };
});
/** r metres to the right of somebody who looks at the open side, f metres from the middle of the street */
export const at = (q, r, f) => [q.x + cos(q.yaw) * r + q.o[0] * f, q.z - sin(q.yaw) * r + q.o[1] * f];
/** As mangwon-eat.js knows a shop: a buyer (f = 1.95) stands .45 m before the counter */
export const counter = (q, y) => ({ q: { id: q.id, trade: TRADES[q.trade].buy, name: q.name, h: q.h, w: q.w, hours: [8, 21] }, P: { y, yaw: q.yaw, at: (r, f) => at(q, r, EDGE + f - 1.5) } });
/** Ground of the booths, the kerb behind them and the way before them, up to the canopies: the map's kerb railings, banner boards, boxes and folding signs keep off */
export const taken = (list => (x, z, h = 0) => h < 2.9 && list.some(q => { const dx = x - q.x, dz = z - q.z, f = dx * q.o[0] + dz * q.o[1]; return f > BACK - 1.7 && f < EDGE + .9 && abs(dx * cos(q.yaw) - dz * sin(q.yaw)) < q.w / 2 + .6; }))(plan());

function booth(M, q, y, shut) {
  const T = TRADES[q.trade], a = q.w / 2, yaw = q.yaw, back = yaw + PI, rnd = k => hash(q.id + k) % 1000 / 1000, FOOT = -.3, tone = .9 + rnd('tone') * .2, skin = mul(STEELY, tone);
  const box = (r, u, f, w, h, d, col, o, turn = yaw) => { const [x, z] = at(q, r, f); M.box(x, y + u, z, turn, w, h, d, col, o); }, mid = (BACK + FRONT) / 2, deep = FRONT - BACK;
  // the steel box: back and ends, a lighter inside, the floor
  box(0, FOOT, BACK + .03, q.w, TOP - .42 - FOOT, .06, skin); for (const e of [-1, 1]) { box(e * (a - .03), FOOT, mid, .06, TOP - .12 - FOOT, deep, mul(skin, 1.15)); box(e * (a - .03), 0, FRONT - .03, .09, TOP - .3, .08, FRAME); }
  box(0, FOOT, mid, q.w - .12, .08 - FOOT, deep - .1, FLOOR); box(0, .1, BACK + .075, q.w - .13, TOP - .5, .03, INSIDE, T.back && { cell: T.back, lit: .35 });
  // cream band, green lip and the roof, a little higher towards the shops
  box(0, TOP - .42, BACK + .02, q.w, .31, .12, BAND); box(0, TOP - .36, FRONT, q.w, .26, .1, BAND); box(0, TOP - .11, mid, q.w + .1, .11, deep + .34, LIP); box(0, TOP, mid + .1, q.w - .1, .035, deep - .1, mul(LIP, 1.25));
  // seams of the panels, window, louvre and meter box on the side of the street. rr: to the right seen from the street
  const out = (rr, u, w, h, d, col, o) => box(-rr, u, BACK - d / 2, w, h, d, col, o, back), win = q.more.win ?? 1.3, wm = ((q.more.at ?? .5) - .5) * max(0, q.w - win - .5);
  for (let k = 1, n = max(2, round(q.w / 1.2)); k < n; k++) { const r = -a + q.w * k / n; if (abs(r - wm) > win / 2 + .06) out(r, 0, .018, TOP - .44, .008, SEAM); }
  if (win) { out(wm, .98, win + .14, .86, .05, FRAME); const n = win < .7 ? 1 : 2, w = win / n; for (let k = 0; k < n; k++) out(wm - win / 2 + w * (k + .5), 1.05, w - .07, .72, .065, PANE[floor4(rnd('pane' + (k && rnd('two') > .6 ? 1 : 0)))], { lit: .06 }); }
  const spare = (wm > 0 ? -1 : 1) * min(a - .35, abs(wm) + win / 2 + (a - win / 2) / 2); if (q.w > 2.2) { out(win ? -a + .42 : -.3, 1.33, .26, .3, .07, mul(skin, 1.25)); out(win ? -a + .42 : -.3, 1.4, .13, .13, .085, WHITE); out(win ? a - .4 : spare, 1.42, .32, .32, .06, mul(skin, 1.12)); for (let k = 0; k < 4; k++) out(win ? a - .4 : spare, 1.47 + k * .06, .25, .02, .07, SEAM); }
  if (q.more.ac) { const r = (rnd('ac') - .5) * (q.w - 1.2); box(r, TOP + .03, BACK + .5, .8, .56, .3, WHITE, {}, back); box(r - .1, TOP + .09, BACK + .345, .44, .44, .012, mul(ALU, .5), {}, back); box(r - .1, TOP + .16, BACK + .335, .3, .3, .012, mul(ALU, .9), {}, back); }
  if (q.more.flap) { const e = -q.side, [x0, z0] = at(q, e * a, BACK + .2), [x1, z1] = at(q, e * a, FRONT), [x2, z2] = at(q, e * (a + .8), FRONT), [x3, z3] = at(q, e * (a + .8), BACK + .2), P = [[x0, y + 2.15, z0], [x1, y + 2.15, z1], [x2, y + 1.85, z2], [x3, y + 1.85, z3]], col = q.trade === 'fruit' ? TEAL : WHITE; M.face(...P, { col }); M.face(...P.slice().reverse(), { col: mul(col, .7) }); }
  // the open side: a roller shutter at night, by day the counter with its goods and a lamp
  if (shut) { box(0, .02, FRONT - .04, q.w - .2, TOP - .4, .05, ALU, { cell: 'shutter', tint: [.62, .62, .6] }); return; }
  box(0, .08, FRONT - .1, q.w - .16, .66, .5, mul(ALU, .72), T.foam ? { cell: 'foam' } : {}); box(0, .74, (FRONT - .35 + EDGE) / 2, q.w - .12, .05, EDGE - FRONT + .35, T.hot ? mul(ALU, 1.1) : lin('#7a5a3a'));
  const n = max(2, round((q.w - .2) / .62)), w = (q.w - .2) / n; for (let k = 0; k < n; k++) { const g = T.goods[(k + q.h) % T.goods.length], r = -a + .1 + w * (k + .5), [x, z] = at(q, r, (FRONT - .32 + EDGE) / 2);
    if (T.hot) box(r, .79, (FRONT - .32 + EDGE) / 2, w - .04, .05, .6, ALU); M.tray(g, x, y + (T.hot ? .845 : .8), z, yaw, { w: w - .05, d: .6, tilt: T.hot ? 0 : .12 }); }
  if (T.sacks || rnd('low') > .55) for (let k = 0; k < min(3, n - 1); k++) { const [x, z] = at(q, -a + .45 + k * .62, EDGE + .24); M.box(x, y, z, yaw, .5, T.sacks ? .42 : .28, .36, T.sacks ? lin('#cfc8b6') : [.5, .5, .5], T.sacks ? {} : { cell: T.foam ? 'foam' : 'crate', tint: T.foam ? FOAM : [RED, TEAL, lin('#2d5fa8')][k] }); M.tray(T.goods[(k + 1) % T.goods.length], x, y + (T.sacks ? .42 : .27), z, yaw, { w: .46, d: .33 }); }
  box(0, TOP - .5, FRONT - .55, q.w * .6, .05, .09, [1, 1, .94], { lit: 1 });
}
const floor4 = v => min(3, Math.floor(v * 4));
/** a roof over the way between booths and shops, from (f0, u0) to (f1, u1), seen from both sides */
function canopy(M, line, y, from, to, steel) {
  const f0 = steel ? 8.1 : 9.0, f1 = steel ? 10.9 : 11, u0 = steel ? 3.02 : 2.52, u1 = steel ? 3.2 : 3.02, n = max(1, round((to - from) / (steel ? 2.6 : 1.3)));
  const P = (s, f, u) => { const p = place(line, s, f); return [p.x, y(s, f) + u, p.z]; };
  for (let k = 0; k < n; k++) {
    const a = from + (to - from) * k / n, b = from + (to - from) * (k + 1) / n, c = mul(steel ? WHITE : CLOTH, .92 + (k % 3) * .05), q = [P(a, f0, u0), P(a, f1, u1), P(b, f1, u1), P(b, f0, u0)];
    M.face(...q, { col: c, lit: .05 }); M.face(q[3], q[2], q[1], q[0], { col: mul(c, .9), lit: steel ? .1 : .3 });
    const e = [P(b, f0, u0 - (steel ? .2 : .16)), P(a, f0, u0 - (steel ? .2 : .16)), P(a, f0, u0), P(b, f0, u0)]; M.face(...e, { col: c }); M.face(e[1], e[0], e[3], e[2], { col: mul(c, .7) });
  }
  const c = place(line, (from + to) / 2), yaw = atan2(-c.uz, c.ux), post = (s, f, h, t, col) => { const p = P(s, f, 0); M.box(p[0], p[1] - .1, p[2], yaw, t, h + .1, t, col); };
  for (const s of [from + .05, to - .05]) { post(s, f1 - .06, u1 - .02, steel ? .1 : .05, steel ? WHITE : ALU); if (steel) post(s, f0 - .55, u0, .12, WHITE); }
  if (steel) for (const s of [from + .05, to - .05]) { const a = P(s, f0 - .6, u0 - .12); M.box(a[0] - c.uz * .3, a[1], a[2] + c.ux * .3, yaw, .12, .12, .6, WHITE); }
}
function parasol(M, x, y, z, R) { // eight panels in turns of four colours
  const C = ['#e8dc4a', '#3aa98f', '#e77fa8', '#efeee8'].map(c => lin(c)), P = (k, r, u) => [x + cos(k / 4 * PI) * r, y + u, z + sin(k / 4 * PI) * r], t = [x, y + 2.5, z];
  for (let k = 0; k < 8; k++) { const a = P(k, R, 2.08), b = P(k + 1, R, 2.08), a1 = P(k, R, 1.95), b1 = P(k + 1, R, 1.95), col = C[k % 4]; M.face(b, a, t, t, { col, lit: .1 }); M.face(a, b, t, t, { col: mul(col, .6), lit: .15 }); M.face(b1, a1, a, b, { col }); M.face(a1, b1, b, a, { col: mul(col, .7) }); }
  M.box(x, y, z, 0, .045, 2.45, .045, ALU); M.box(x, y, z, .4, .42, .1, .42, [.4, .4, .38]);
}
/** everything that is no letter. g(x, z): height of the ground */
export function fill(M, g, shut, list = plan()) {
  const yAt = (s, f) => { const p = place(LINE, s, f); return g(p.x, p.z); };
  for (const q of list) booth(M, q, g(...at(q, 0, (BACK + FRONT) / 2)), shut);
  for (const [a, b] of STEEL) canopy(M, LINE, yAt, a, b, true); for (const [a, b] of CREAM) canopy(M, LINE, yAt, a, b, false);
  for (const [side, s, f, trade] of PARASOLS) {
    const p = place(LINE, s, f * side), y = g(p.x, p.z), yaw = atan2(-p.uz * side, p.ux * side), T = TRADES[trade]; if (shut) continue; parasol(M, p.x, y, p.z, 1.35);
    for (let k = 0; k < 3; k++) { const d = (k - 1) * .62, x = p.x + p.ux * d - p.uz * side * .5, z = p.z + p.uz * d + p.ux * side * .5; M.box(x, y, z, yaw, .58, .3, .42, [.5, .5, .5], { cell: T.foam ? 'foam' : 'crate', tint: T.foam ? FOAM : TEAL }); M.box(x, y + .3, z, yaw, .58, .3, .42, [.5, .5, .5], { cell: T.foam ? 'foam' : 'crate', tint: T.foam ? FOAM : RED }); M.tray(T.goods[k], x, y + .6, z, yaw, { w: .54, d: .4, tilt: .06 }); }
  }
  for (const [s, f] of PILLARS) { const p = place(LINE, s, f), yaw = atan2(p.uz, -p.ux), y = g(p.x, p.z); M.box(p.x, y - .2, p.z, yaw, .8, 3.45, .34, lin('#16463f')); M.box(p.x, y + 3.25, p.z, yaw, .84, .05, .38, ALU); M.box(p.x, y - .2, p.z, yaw, 1, .32, .5, lin('#6e7270')); }
}
const wide = (t, h) => [...t].reduce((n, c) => n + (c === ' ' ? .35 : /[&,/]/.test(c) ? .6 : .95), 0) * h;
/** the boards: on the back of each booth and again over its counter; the words on the pillars, one under the other */
export function signs(g, list = plan()) {
  const out = []; for (const q of list) {
    if (!q.words.length) continue; const y = g(...at(q, 0, (BACK + FRONT) / 2)), room = q.w - .2, h = .2, W = q.words.map(([, t]) => wide(t, h)), fit = min(1, room * .92 / W.reduce((a, b) => a + b + .12, 0));
    const parts = d => q.words.map(([p, t, c, f = 9], k) => { const w = W[k] * fit, u = p === 'L' ? -room / 2 + w / 2 : p === 'R' ? room / 2 - w / 2 : 0; return ['print', t, q.words.length === 1 && fit < 1 ? 0 : u, 0, w, h * max(.72, fit), d, INK[c], f, 0, .35]; });
    const [bx, bz] = at(q, 0, BACK - .04), [fx, fz] = at(q, 0, FRONT + .05), one = { w: q.w, h: .3, age: 4 };
    out.push({ ...one, x: bx, y: y + TOP - .265, z: bz, yaw: q.yaw + PI, parts: parts(.006) }, { ...one, x: fx, y: y + TOP - .23, z: fz, yaw: q.yaw, parts: parts(.006) });
  }
  for (const [s, f] of PILLARS) { const p = place(LINE, s, f), yaw = atan2(p.uz, -p.ux), y = g(p.x, p.z), word = '태릉시장특화거리'; for (const e of [0, PI]) out.push({ x: p.x + sin(yaw + e) * .172, y: y + 1.7, z: p.z + cos(yaw + e) * .172, yaw: yaw + e, w: .8, h: 3, age: 2, parts: [...word].map((c, i) => ['print', c, -.12, 1.15 - i * .31 - (i > 3 ? .14 : 0), .28, .28, .004, '#eef3ef', 9, 0, .5]) }); }
  return out;
}

export function create(K) {
  const G = K.G, list = plan(), men = merchants(K, { prefix: 'taereung', most: 12 }), stalls = [], eat = table(K, stalls, a => men.by(a.q.id)); let dead = false, wares = null, mesh = null, board = null, free = null, off = null, busy = false, slow = 0, level = null, shut = SHUT(K.hour());
  const g = (x, z) => { const h = K.ground(x, z); return Number.isFinite(h) ? h : G().heightAt(x, z); }, marks = () => list.filter(q => q.i % 6 === 0).map(q => G().heightAt(...at(q, 0, 8.3))), there = () => TILES.every(t => G().streamer?.isChunkLoaded?.(...t) !== false);
  const fonts = async () => { for (let k = 0; k < 40 && !dead; k++) { if ([...document.fonts].some(f => f.family.replaceAll('"', '') === 'sg9' && f.status === 'loaded')) return; await new Promise(r => setTimeout(r, 200)); } };
  async function build() {
    if (busy) return; busy = true;
    try {
      await fonts(); wares ||= goodsMaterial(K, SHEETS); await wares.ready; if (dead) return; off?.(); off = null; const now = marks(), M = maker({ x: list[0].x, y: g(list[0].x, list[0].z), z: list[0].z }, SHEETS);
      fill(M, g, shut, list); const old = mesh; mesh = M.mesh(K.THREE, wares); mesh.castShadow = true; mesh.name = 'market-taereung'; K.scene.add(mesh); if (old) { old.removeFromParent(); old.geometry.dispose(); }
      board?.dispose(); board = boards(K, signs(g, list)); free ||= holdFloor(K.scene, taken);
      const Y = list.map(q => g(...at(q, 0, 8.3))); off = solids([...list.map((q, i) => ({ pts: [[-q.w / 2, BACK], [q.w / 2, BACK], [q.w / 2, EDGE], [-q.w / 2, EDGE]].map(([r, f]) => at(q, r, f)), top: Y[i] + TOP })), ...PILLARS.map(([s, f]) => { const p = place(LINE, s, f); return { pts: [[-.4, -.2], [.4, -.2], [.4, .2], [-.4, .2]].map(([a, b]) => [p.x - p.uz * b + p.ux * a, p.z + p.ux * b + p.uz * a]), top: g(p.x, p.z) + 3.3 }; })]);
      const who = q => TRADES[q.trade].who; men.set(list.map((q, i) => { const [x, z] = at(q, (q.h % 7 - 3) * q.w / 16, BACK + .62); return { id: q.id, x, y: Y[i] + .08, z, yaw: q.yaw, trade: who(q), work: who(q) === 'food' ? ['prep', 'prep', 'serve', null, 'call'] : ['shelve', null, 'call'] }; }));
      if (!eat.meal) stalls.splice(0, stalls.length, ...list.filter(q => TRADES[q.trade].buy).map(q => counter(q, Y[q.i]))); level = now;
    } finally { busy = false; }
  }
  const go = () => build().catch(e => console.warn('[taereung]', e));
  return {
    get on() { return !!mesh; }, get mesh() { return mesh; }, men, stalls, near(x, z, out) { eat.near(x, z, out, () => !shut); },
    step(dt) {
      if (dead) return; eat.step(dt); if (wares?.userData.shop) wares.userData.shop.value = shut ? .05 : .8 + nightOf() * .6; men.step(dt, !!mesh && !shut); if ((slow -= dt) > 0) return; slow = .5; if (!there() || busy) return;
      const s = SHUT(K.hour()), q = level && marks(); if (!level || s !== shut || q.some((v, i) => abs(v - level[i]) > .015)) { shut = s; go(); } // the ground settles once the paving has arrived
    },
    dispose() { dead = true; eat.dispose(); men.clear(); free?.(); off?.(); board?.dispose(); mesh?.removeFromParent(); mesh?.geometry.dispose(); wares?.release(); },
  };
}
