// Jinju in October: great lanterns on the Namgang, the pontoon bridge across, a lantern of one's own on the water, fireworks on three evenings.
import * as R from './plan.js';
import { lantern, small, hanging } from './lanterns.js';
import { createSite } from '../site.js';
import { createCrowd, rows, settle } from '../crowd.js';
import { createGlow, shells } from '../glow.js';
import { createShow, program, dateOf } from '../when.js';
import { sound, heard } from '../sound.js';
import { solidsOf } from '../../../traffic-ext/moving-solids.js';

const STILL = 0, BIG = 1, OWN = BIG + R.FLOATS.length, CROWD = OWN + R.KEEP, { sin, cos } = Math;
export function create(K) {
  const { G } = K, at = K.xz(R.LAT, R.LON), W = (s, q) => { const [x, z] = R.river(s, q); return [at[0] + x, at[1] + z]; }, mid = W(20, 0), show = createShow(), feel = { cheer: 0, hop: 0, clap: 0, film: 0 }, own = [];
  let y0 = 0, water = 0, bank = null, far = null, deck = null, gate = null, fire = null, list = null, popped = 0, paid = false, lap = 0, wish = 0, season = false;
  const S = createSite(K, {
    at: mid, r: 170, seen: 420, phase: S => R.inSeason(S.day),
    *build(S, T) {
      season = R.inSeason(S.day); water = S.water(...mid); y0 = water; const wet = (s, q) => G().coverAt(...W(s, q)) === 3;
      // both banks where the bridge and the landing for small lanterns are: the first dry ground from the middle of the river
      const shore = (s, d) => { let q = 0; while (Math.abs(q) < 120 && wet(s, q)) q += d; return q; }; bank = { n: shore(R.BRIDGE.s, -1), s: shore(R.BRIDGE.s, 1) }; far = { s: 30, q: shore(30, 1) }; yield;
      const sign = W(far.s - 6, far.q + 5), rel = ([x, z], y) => [x - mid[0], y - y0, z - mid[1]], sg = rel(sign, S.ground(...sign)); T.box(STILL, 0x6d5238, sg[0], sg[1] + .6, sg[2], .08, 1.2, .08).box(STILL, 0xf3e6c8, sg[0], sg[1] + 1.35, sg[2], 1.2, .7, .05).box(STILL, 0xb8343a, sg[0], sg[1] + 1.55, sg[2] + .03, 1.0, .12, .01);
      if (!season) { S.crowd = createCrowd(T, CROWD, [], [0, 0, 0]); S.mesh(CROWD, mid[0], y0, mid[1], { reach: 160 }); S.R.put(STILL, 0, 0, 0); return; }
      for (const [i, [kind, , , k]] of R.FLOATS.entries()) { lantern(T, BIG + i, kind, k); yield; } for (let i = 0; i < R.KEEP; i++) small(T, OWN + i, i); yield;
      const p = W(far.s + 4, far.q + 5), q = W(far.s + 46, far.q + 5); hanging(T, STILL, rel(p, S.ground(...p)), rel(q, S.ground(...q)), 12, 2.7); yield; bridge(T, rel); yield;
      const places = [...rows(24, W(far.s + 14, far.q + 3.4), Math.PI - R.LINE.yaw, { wide: 34, gap: 1.5, deep: 1.6 }), ...rows(14, W(R.BRIDGE.s + 10, bank.n - 3.5), -R.LINE.yaw, { wide: 20, gap: 1.4 })]; S.crowd = createCrowd(T, CROWD, settle(places, S.free, S.ground, y0, 9), [mid[0], y0, mid[1]], { winter: false, seed: 41, lit: .14 }); yield;
      S.mesh(CROWD + S.crowd.bones, mid[0], y0, mid[1], { reach: 170 }); S.R.put(STILL, 0, 0, 0);
      if (R.FIRE.on(S.day)) { fire = createGlow(K.THREE, 24 * 60, 'burst', [at[0], y0, at[1]], { size: .8, reach: 320, name: 'visit-fireworks' }); shells(fire, list = R.fires()); S.show(fire.points); }
    },
    step(S, dt) {
      if (!season) return; const p = S.P, day = S.day, lit = R.LIGHTS(day), near = heard(p, ...mid, 90), was = fire ? show.step(dt, S.wet ? null : program([R.FIRE], day), day, () => 30) : '';
      R.FLOATS.forEach(([, s, q, , turn], i) => { const [x, z] = W(s, q); S.R.put(BIG + i, x - mid[0], .05 * sin(S.t * .7 + i), z - mid[1], turn - R.LINE.yaw + .05 * sin(S.t * .16 + i * 2), .012 * sin(S.t * .8 + i), .012 * cos(S.t * .66 + i)); }); if (!lit) S.night.value = 0;
      for (let i = 0; i < R.KEEP; i++) { const o = own[i]; if (!o || (o.t += dt) > 150) { S.R.hide(OWN + i); continue; } const [x, z] = R.drift(o.s, o.q, o.t, o.k); S.R.put(OWN + i, at[0] + x - mid[0], .04 * sin(S.t * 1.3 + i), at[1] + z - mid[1], S.t * .1 + i); }
      if (was === 'begin') { popped = 0; K.say('🎆 남강 위로 불꽃이 오릅니다'); } if (was === 'again') popped = 0; if (fire) { fire.points.visible = !!show.row; fire.U.uT.value = show.t; if (show.row) while (popped < list.length && list[popped][3] + list[popped][4] < show.t) { sound('shell', near * .8, .2); popped++; } }
      feel.film = lit ? .3 : 0; feel.cheer = show.row ? .3 : 0; S.crowd.step(S.R, dt, S.wet ? 0 : R.OPEN(day) ? lit ? 1 : .4 : 0, feel); if ((lap -= dt) < 0) { lap = 3.4; sound('slosh', near * .25); }
    },
    offers(S, offer) {
      const land = W(far.s, far.q + 1.6); if (!season) return offer(...W(far.s - 6, far.q + 5), 2.4, '🏮', '유등축제 안내 보기', about);
      offer(...W(far.s - 6, far.q + 5), 2, '🏮', '유등축제 안내 보기', about); if (R.LIGHTS(S.day) && S.day.h < 23) offer(...land, 3, '🏮', '유등 만들어 띄우기 {w}원', float, { w: R.PRICE.float.toLocaleString() });
      if (R.OPEN(S.day) && !paid) for (const [q, d] of [[bank.n, -4], [bank.s, 4]]) offer(...W(R.BRIDGE.s, q + d), 3.4, '🎫', '사랑다리 건너기 {w}원', cross, { w: R.PRICE.bridge.toLocaleString() });
    },
    leave() { const reg = solidsOf(); for (const d of [deck, gate]) if (d) reg?.remove(d); deck = gate = fire = null; paid = false; own.length = 0; show.row = null; show.key = ''; },
  });
  /** floats with a deck of planks, a slope at each end that meets the bank, lamps along it, a bar at both ends until the fare is paid */
  function bridge(T, rel) {
    const { s, wide, up } = R.BRIDGE, a = bank.n - 2.5, b = bank.s + 2.5, yaw = -R.LINE.yaw, parts = [], bars = [], c = W(s, 0), h = q => S.ground(...W(s, q)) - y0, ha = h(a), hb = h(b), span = [[a, ha, a + 9, up], [a + 9, up, b - 9, up], [b - 9, up, b, hb]];
    for (const [q0, y1, q1, y2] of span) {
      const n = Math.max(1, Math.round((q1 - q0) / 3.7)); for (let i = 0; i < n; i++) { const u = (i + .5) / n, q = q0 + (q1 - q0) * u, y = y1 + (y2 - y1) * u, p = rel(W(s, q), y0 + y), tip = Math.atan2(y1 - y2, q1 - q0); T.box(STILL, i & 1 ? 0xa98a62 : 0x9c7d56, p[0], p[1] - .05, p[2], wide, .1, (q1 - q0) / n + .02, { ry: yaw, rx: tip }); if (y < up + .3) T.box(STILL, 0x3a6fa8, p[0], .12, p[2], wide * .9, .5, (q1 - q0) / n * .7, { ry: yaw }); T.lit = .9; for (const e of [-1, 1]) { const r = rel(W(s + e * wide / 2, q), y0 + y); T.box(STILL, [0xff8fc0, 0xffe27a, 0xff6a4a][i % 3], r[0], r[1] + 1.05, r[2], .14, .2, .14); } T.lit = 0; for (const e of [-1, 1]) { const r = rel(W(s + e * wide / 2, q), y0 + y); T.box(STILL, 0xe8e4da, r[0], r[1] + .5, r[2], .06, 1.0, .06).box(STILL, 0xe8e4da, r[0], r[1] + .92, r[2], .04, .05, (q1 - q0) / n, { ry: yaw, rx: tip }); } }
      const box = (x0, x1, low, more) => ({ low, top: Math.max(y1, y2) + more, rise: [q0, y1 + more, q1, y2 + more], pts: [[x0, q0], [x1, q0], [x1, q1], [x0, q1]] }); parts.push(box(-wide / 2, wide / 2, -1.5, 0)); for (const e of [-1, 1]) parts.push({ ...box(e * wide / 2 - .05, e * wide / 2 + .05, -1, .95), in: true, see: true, guard: .6 });
    }
    for (const [q, y] of [[a + .4, ha], [b - .4, hb]]) bars.push({ low: y - .5, top: y + 1.1, pts: [[-wide / 2, q - .08], [wide / 2, q - .08], [wide / 2, q + .08], [-wide / 2, q + .08]], see: true, guard: .8 });
    const reg = solidsOf(); if (!reg) return; const fx = -Math.sin(R.LINE.yaw), fz = Math.cos(R.LINE.yaw); deck = reg.add(parts); reg.move(deck, c[0], y0, c[1], fx, fz); gate = reg.add(bars); reg.move(gate, c[0], y0, c[1], fx, fz);
  }
  function cross() { S.act(async () => { if (!await K.pay(R.PRICE.bridge)) return K.say('가진 돈이 모자랍니다'); globalThis.__koopSfx?.cue?.('card_pay', .4); paid = true; if (gate) { solidsOf()?.remove(gate); gate = null; } S.once('bridge', 15); K.say('🌉 사랑다리가 열렸습니다. 유등 사이로 남강을 걸어서 건너 보세요'); }); }
  function float() {
    S.act(async live => {
      if (!await K.pay(R.PRICE.float)) return K.say('가진 돈이 모자랍니다'); const w = R.WISHES[wish++ % R.WISHES.length]; K.say('🏮 등에 "{w}"이라고 적습니다', { w: K.L(w) }); G().hands?.react?.('tie_shoe', { seconds: 3 }); await S.wait(2.6); if (!live()) return;
      const i = (wish - 1) % R.KEEP; own[i] = { s: far.s + (i % 3) * .5, q: far.q - 1, t: 0, k: i * 1.7 }; sound('slosh', .5); K.say(S.once('float', 40) ? '🏮 작은 유등이 물결을 타고 큰 등들 사이로 흘러갑니다' : '🏮 유등 하나가 더 강물에 떠갑니다'); });
  }
  function about() { const a = dateOf(R.nextFirst(S.day)), b = dateOf(a.n + 15); K.say(season ? '🏮 진주남강유등축제, 10월 {b}일까지. 등은 18시부터 자정까지 켜집니다' : '🏮 다음 진주남강유등축제는 {y}년 10월 {a}일부터 {b}일까지로 예상합니다', { y: a.y, a: a.d, b: b.d }); }
  return S.expose({ programme: show, own, get bank() { return bank; } });
}
