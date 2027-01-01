// What one does in Yeongcheon Market: buy doughnuts and eat them on the way, turn a rope of dough exactly seven times as the bakers do, sit on a
// stool for a plate of rice cakes. Prices and hours: yeongcheon-plan.js. Money is taken once, through the kit.
import * as Y from './yeongcheon-plan.js';
import { STOOLS, TRAYS } from './yeongcheon-street.js';
import { visitor } from '../lib/visitor.js';
import { hand, takeSeat, chopsticks, cue, won, block } from '../visit/market-table.js';
const { sin, cos, PI, hypot, min, max, floor } = Math, HB = .43, TOP = .835, MINE = 2, SILL = .875, BOARD = -2.1;

export function play(K, men, y) {
  const { L, THREE } = K, G = K.G, dot = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); dot.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: dot, roughness: .6, envMapIntensity: .6 }), H = hand(K, mat, 6000), chop = chopsticks(H);
  const spot = ([a, b, side]) => { const p = Y.at((a + b) / 2, Y.FRONT * side); return { ...p, y: y((a + b) / 2, Y.FRONT * side) }; }, shop = spot(Y.SHOPS.twist), bar = spot(Y.SHOPS.snack);
  const W = (f, x, h, z) => { const c = cos(f.yaw), n = sin(f.yaw); return [f.x + c * x + n * z, f.y + h, f.z - n * x + c * z]; }, own = (f, x, z) => { const a = x - f.x, b = z - f.z, c = cos(f.yaw), n = sin(f.yaw); return [c * a - n * b, n * a + c * b]; };
  let bag = null, seat = null, meal = null, job = null, busy = false, dead = false; const keys = {}, key = n => keys[n] ||= {};
  const DOUGH = H.shape(T => T.ring(0xf0e2bd, 0, 0, 0, .017, .017, 1, 6)), CAKE = H.shape(T => T.add(new THREE.CylinderGeometry(.0105, .0105, .062, 7), 0xc93a16, 0, .011, 0, { rz: PI / 2 })), PLATE = H.shape(T => T.ring(0xe7e4da, 0, 0, 0, .085, .125, .022, 16).disc(0xb52a10, 0, .012, 0, .108, 16)), CUP = H.shape(T => T.ring(0xf1efe8, 0, 0, 0, .03, .04, .085, 10).disc(0xc9a765, 0, .07, 0, .037, 10));

  async function buy(k) {
    const I = Y.SELL[k], here = visitor(K), ok = () => !dead && here(); if (busy || bag?.left || !ok()) return; busy = true;
    try {
      const seller = men.by('sell'); men.busy(seller, 'serve'); if (!await K.pay(I.won, ok)) { if (ok()) { cue('switch', .2); K.say('돈이 모자라요. {n}원이 필요해요', { n: won(I.won) }); } return; }
      if (!ok()) return; cue('card_pay', .4); bag = { k, left: I.n }; men.say(seller, k === 'twist' ? '방금 튀겼어요, 뜨거우니까 조심해요!' : '설탕 묻혀 드렸어요. 맛있게 드세요!'); K.say('{name} {n}개를 {w}원에 샀어요', { name: L(I.name), n: I.n, w: won(I.won) });
    } finally { busy = false; setTimeout(() => men.busy(men.by('sell'), null), 2500); }
  }
  function eat() {
    if (!bag?.left) return; const { k } = bag; bag.left--; dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'eat', icon: '🥨' } })); cue('switch', .12, undefined, undefined, { rate: 2.1 });
    if (bag.left) return; bag = null; const s = K.kept; s.ate ||= {}; const first = !s.ate[k]; s.ate[k] = (s.ate[k] || 0) + 1; K.save(); K.reward(first ? 20 : 5); K.say(k === 'twist' ? '겉은 바삭하고 속은 쫄깃해요. 설탕이 손가락에 묻었어요' : k === 'rice' ? '찹쌀이라 쫀득쫀득해요' : '달지 않은 팥이 가득 들었어요');
  }

  // ---- seven turns
  function start() {
    if (dead || job || !K.onFoot() || !Y.twistOpen(K.hour(), K.kst().getUTCDay())) return;
    const [a, b] = own(shop, G().st.pos.x, G().st.pos.z);
    if (!(a > -3.9 && a < -.6 && b > .2 && b < 2.4)) return;
    const p = W(shop, BOARD, 0, .74), c = takeSeat({ x: p[0], y: K.ground(p[0], p[2]), z: p[2], yaw: shop.yaw + PI, stand: true }, { back: .02, up: () => { job = null; }, ready: () => { if (job) { job.on = true; men.say(men.by('bake'), '딱 일곱 바퀴예요. 돌아가는 걸 세다가 놓아요!', 5); } } });
    if (c) job = { c, on: false, n: 0, piece: 0, rest: .8, best: 0, done: [] };
  }
  function drop() {
    const j = job; if (!j?.on || j.rest > 0) return; const g = Y.grade(j.n); j.done.push(j.n); if (g === 'best') j.best++; j.rest = 1.5; cue('kiosk_tap', .3, undefined, undefined, { rate: g === 'best' ? 1.1 : .7 });
    men.say(men.by('bake'), { best: '일곱 바퀴, 딱이에요!', good: '거의 다 됐어요. 조금만 더 맞춰 봐요!', loose: '덜 꼬였네. 튀기면 풀려요!', tight: '너무 꼬았네. 질겨져요!' }[g], 2.4);
  }
  async function pack(j) {
    j.over = true; const s = K.kept; s.turns = max(s.turns || 0, j.best); K.save(); await K.reward(8 + j.best * 7); if (dead) return; if (!bag?.left) bag = { k: 'twist', left: max(1, j.best) }; K.say('꽈배기 {n}개를 제대로 꼬았어요. 튀긴 꽈배기를 받았어요', { n: j.best }); j.c.end();
  }
  function rope(j, dt) {          // two strands on the sill, turning round each other
    if (j.rest > 0) { j.rest -= dt; if (j.rest <= 0) { if (j.done.length >= 3) { if (!j.over) pack(j); return; } j.n = 0; } } else { j.n += dt * (1.5 + j.done.length * .45); if (j.n > 9.5) drop(); }
    const n = j.rest > 0 && !j.done.length ? 0 : j.n, long = .56 - min(n, 9) * .022, still = j.rest > 0, roll = still ? 0 : n * 2 * PI, P = (t, f) => { const w = f + t * n * PI + roll, r = .014 + .004 * sin(PI * t); return W(shop, BOARD + (t - .5) * long, SILL + .03 + sin(w) * r, .31 + cos(w) * r); };
    for (const f of [0, PI]) for (let k = 0; k < 14; k++) seg(DOUGH, P(k / 14, f), P((k + 1) / 14, f));
    j.done.slice(0, still ? -1 : 3).forEach((q, i) => { for (const f of [0, PI]) for (let k = 0; k < 9; k++) { const at = t => { const w = f + t * q * PI * .55; return W(shop, BOARD + .5 + (t - .5) * .2, SILL + .026 + sin(w) * .013, .2 - i * .1 + cos(w) * .013); }; seg(DOUGH, at(k / 9), at((k + 1) / 9)); } });
    const e = P(-.12, 0), q = P(1.12, 0), b = j.c.job; b.do = 'use_at'; b.arg.k = 1; b.arg.hand = 'flat'; b.at = { point: { x: q[0], y: q[1] + .04, z: q[2] }, other: { x: e[0], y: e[1] + .04, z: e[2] } };
  }
  const M = new THREE.Vector3(); const seg = (p, a, b) => { const l = M.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).length(); H.along(scaled(p, l), ...a, ...b); };
  const cache = new Map(); const scaled = (p, l) => { const k = floor(l * 1000 + .5); let q = cache.get(p)?.get(k); if (!q) { q = { ...p, pos: p.pos.slice() }; for (let i = 1; i < q.pos.length; i += 3) q.pos[i] *= k / 1000 * 1.06; if (!cache.has(p)) cache.set(p, new Map()); cache.get(p).set(k, q); } return q; };

  // ---- the plate of rice cakes
  const dish = () => ({ plate: W(bar, STOOLS[MINE], TOP, .52), cup: W(bar, STOOLS[MINE] + .22, TOP, .5) });
  function sit() {
    const p = W(bar, STOOLS[MINE], 0, .98), c = takeSeat({ x: p[0], y: bar.y, z: p[2], yaw: bar.yaw + PI, h: HB, table: TOP }, { up: () => { seat = meal = null; chop.reset(); }, ready: () => { G().st.camYaw = bar.yaw; men.say(men.by('snack'), '어서 와요. 떡볶이 금방 떠 드릴게요!', 4); if (!K.kept.sat) { K.kept.sat = 1; K.save(); K.say('움직이면 자리에서 일어나요'); } } }); if (c) seat = { c };
  }
  async function order() {
    const mine = seat, here = visitor(K), ok = () => !dead && here() && seat === mine && mine?.c.on; if (busy || meal || !ok()) return; busy = true;
    try { if (!await K.pay(Y.SNACK.won, ok)) { if (ok()) K.say('돈이 모자라요. {n}원이 필요해요', { n: won(Y.SNACK.won) }); return; } if (!ok()) return; cue('card_pay', .4); meal = { left: Y.SNACK.bites, wait: 2.6 }; men.busy(men.by('snack'), 'serve'); men.say(men.by('snack'), '어묵 국물도 드세요, 뜨거워요!'); } finally { busy = false; setTimeout(() => men.busy(men.by('snack'), null), 2600); }
  }
  const bit = i => { const a = i * 2.4, r = .02 + i * .011; return [cos(a) * r, sin(a) * r, a]; };
  function bite() { const m = meal; if (!m?.left || m.wait > 0 || chop.busy) return; const p = dish().plate, [a, b] = bit(m.left - 1); m.left--; chop.bite([p[0] + a, p[1] + .03, p[2] + b], null, CAKE, () => { cue('switch', .1, undefined, undefined, { rate: 2.2 }); if (m.left) return; m.over = 1.2; const s = K.kept; s.ate ||= {}; const first = !s.ate.snack; s.ate.snack = (s.ate.snack || 0) + 1; K.save(); K.reward(first ? 25 : 8); K.say('쌀떡이 쫄깃하고 매콤해요. 국물까지 먹으니 몸이 따뜻해져요'); }); }

  return {
    get state() { return { bag, seat, meal, job }; }, buy, eat, start, drop, sit, order, bite, shop, bar,
    near(x, z, out, open, twist) {
      const put = (n, px, pz, d, r, low, icon, label, run) => out.push({ kind: 'visit', s: key(n), x: px, z: pz, d, r, low, icon, label, run });
      if (job) { if (job.on && !job.over && job.rest <= 0) put('drop', x, z, 0, 1, -1, '🥨', L('놓기 (지금 {n}바퀴)', { n: floor(job.n + .05) }), drop); return; }
      if (seat) { if (!seat.c.on || busy) return; if (!meal) put('order', x, z, 0, 1, -1, '🍢', L('떡볶이 한 접시 ({n}원)', { n: won(Y.SNACK.won) }), order); else if (meal.left && !(meal.wait > 0) && !chop.busy) put('bite', x, z, 0, 1, -1, '🥢', L('한 입 먹기'), bite); return; }
      if (!K.onFoot()) return; if (bag?.left) put('eat', x, z, 2.2, 3, 0, '🥨', L('{name} 하나 먹기 ({n}개 남음)', { name: L(Y.SELL[bag.k].name), n: bag.left }), eat);
      const [a, b] = own(shop, x, z);
      if (b > .2 && b < 2.4 && Math.abs(a) < 3.9) {
        if (!twist) put('shut', shop.x, shop.z, 1.5, 3, 0, '🌙', L('꽈배기집은 일요일을 빼고 7시부터 15시 30분까지'), () => K.say('꽈배기집은 일요일을 빼고 7시부터 15시 30분까지'));
        else if (a < -.6) put('turn', ...[0, 2].map(i => W(shop, BOARD, 0, .7)[i]), hypot(a - BOARD, b - .7) * .6, 1.6, -1, '🥨', L('꽈배기 꼬아 보기'), start);
        else if (!bag?.left) { const i = TRAYS.reduce((m, t, k) => Math.abs(t - a) < Math.abs(TRAYS[m] - a) ? k : m, 0), k = ['twist', 'rice', 'bean'][i], I = Y.SELL[k], p = W(shop, TRAYS[i], 0, .4); put('buy' + k, p[0], p[2], hypot(a - TRAYS[i], b - .7) * .5, 1.6, -1, '🥨', L('{name} {n}개 사기 ({w}원)', { name: L(I.name), n: I.n, w: won(I.won) }), () => buy(k)); }
      }
      const [c, d] = own(bar, x, z); if (open && d > .3 && d < 2.4 && Math.abs(c) < 2.9) { const p = W(bar, STOOLS[MINE], 0, .98); put('sit', p[0], p[2], hypot(c - STOOLS[MINE], d - 1.2) * .5, 1.6, -1, '🍢', L('분식 매대에 앉기'), sit); }
    },
    step(dt) {
      if (dead) return; if (!job && !seat) { if (H.triangles) { H.begin(0, 0, 0); H.end(); } return; } const P = G().st.pos; H.begin(P.x, P.y, P.z);
      if (job?.on) rope(job, dt);
      if (seat?.c.on) { const j = seat.c.job, D = dish(); if (meal) { meal.wait -= dt; if (meal.wait < .4) { H.put(PLATE, ...D.plate); H.put(CUP, ...D.cup); for (let i = 0; i < meal.left; i++) { const [a, b, r] = bit(i); H.put(CAKE, D.plate[0] + a, D.plate[1] + .014 + (i % 3) * .006, D.plate[2] + b, r); } } if (meal.over && !chop.busy && (meal.over -= dt) <= 0) meal = null; } if (meal && meal.wait <= 0) { chop.step(dt, j, [D.plate[0], D.plate[1] + .1, D.plate[2]]); chop.draw(j); } else { j.do = 'table'; j.at = null; } }
      H.end();
    },
    /** what one walks against: counters, stools, posts of the gates, crates */
    solids() {
      const box = (f, x0, x1, z0, z1, h) => block([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([a, b]) => { const p = W(f, a, 0, b); return [p[0], p[2]]; }), f.y + h), out = [box(shop, -3.7, -.5, -.2, .4, 1), box(shop, .5, 3.7, -.2, .4, 1), box(shop, -3.7, 3.7, -1.9, -.5, 2.9), box(bar, -2.7, 2.7, -1.8, .64, 2.7), ...STOOLS.filter((_, i) => i !== MINE).map(x => box(bar, x - .15, x + .15, .84, 1.12, .43))];
      const south = Y.at(Y.LONG + .9), S = { ...south, y: y(Y.LONG, 0), yaw: Math.atan2(south.u[0], south.u[1]) }, north = Y.at(0), N = { ...north, y: y(0, 0), yaw: Math.atan2(-north.u[0], -north.u[1]) };
      for (const [F, w] of [[S, 1], [N, -1]]) for (const x of [-4.65, 4.6]) out.push(box(F, x * w - .2, x * w + .2, -.52, -.12, 4)); out.push(box(S, 1.55, 3.85, .4, 1.75, .8), box(N, -3.95, -1.65, 0, 1.35, .8));
      for (const [a, b, side, off] of Y.WALLS) for (let q = a; q < b; q += 6) { const e = min(b, q + 6), p = [Y.at(q, off * side), Y.at(e, off * side), Y.at(e, (off + .16) * side), Y.at(q, (off + .16) * side)]; out.push(block(p.map(v => [v.x, v.z]), y(q, off * side) + 4.5)); } return out;
    },
    dispose() { dead = true; job?.c.end(); seat?.c.end(); mat.dispose(); dot.dispose(); cache.clear(); },
  };
}
/** Merchants and guests of the lane: [men, guests] in the world */
export function people(y) {
  const put = (z, x, back, o) => { const p = Y.at((z[0] + z[1]) / 2, Y.FRONT * z[2]), c = cos(p.yaw), n = sin(p.yaw); return { x: p.x + c * x + n * back, z: p.z - n * x + c * back, y: y((z[0] + z[1]) / 2, Y.FRONT * z[2]), yaw: p.yaw, ...o }; }, { twist, snack } = Y.SHOPS;
  const gate = (s, x, out, yaw, o) => { const p = Y.at(s), w = s < 1 ? -1 : 1, f = [p.u[0] * w, p.u[1] * w], a = Math.atan2(f[0], f[1]); return { x: p.x + cos(a) * x + sin(a) * out, z: p.z - sin(a) * x + cos(a) * out, y: y(s, 0), yaw: a + yaw, ...o }; };
  return {
    men: [put(twist, BOARD, -.42, { id: 'bake', trade: 'food', age: 58, sex: '남자', col: 0xf0efe9, work: ['prep'], twist: 1 }), put(twist, 1.9, -.6, { id: 'sell', trade: 'food', age: 55, sex: '여자', col: 0xf0efe9, work: ['serve', null, 'till'], twist: 1 }), put(snack, -.4, -.85, { id: 'snack', trade: 'food', age: 61, sex: '여자', col: 0xb3202a, work: ['prep', 'serve', null] }), gate(Y.LONG + .9, 2.7, -.35, 0, { id: 'south', trade: 'fruit', age: 63, sex: '남자' }), gate(0, -2.8, -.5, 0, { id: 'north', trade: 'fruit', age: 57, sex: '여자' })],
    guests: [put(twist, 1.3, 1.15, { id: 'yeongcheon-g1', age: 34, sex: '여자', turn: 1, twist: 1 }), put(twist, 2.1, 1.85, { id: 'yeongcheon-g2', age: 66, sex: '남자', turn: 1, twist: 1 }), put(snack, STOOLS[0], .98, { id: 'yeongcheon-g3', age: 24, sex: '여자', turn: 1, seat: HB, eat: 1 }), put(snack, STOOLS[1], .98, { id: 'yeongcheon-g4', age: 25, sex: '남자', turn: 1, seat: HB, eat: 1 })].map(g => ({ ...g, yaw: g.yaw + PI })),
  };
}
