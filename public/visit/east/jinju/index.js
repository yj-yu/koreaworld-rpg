// Jinju in October: great lanterns on the Namgang, the pontoon bridge across, a lantern of one's own on the water, fireworks on three evenings.
import * as R from './plan.js';
import { lantern, small, hanging } from './lanterns.js';
import { createSite } from '../site.js';
import { createCrowd, rows, settle } from '../crowd.js';
import { sky } from './sky.js';
import { dateOf } from '../when.js';
import { sound, heard } from '../sound.js';
import { visitor } from '../../../lib/visitor.js';
import { banks, shore, passage, drawBridge } from './crossing.js';
import { solidsOf } from '../../../traffic-ext/moving-solids.js';

const STILL = 0, BIG = 1, OWN = BIG + R.FLOATS.length, BARRIER = OWN + R.KEEP, CROWD = BARRIER + 1, { sin, cos } = Math;
export function create(K) {
  const { G } = K, at = K.xz(R.LAT, R.LON), W = (s, q) => { const [x, z] = R.river(s, q); return [at[0] + x, at[1] + z]; }, mid = W(20, 0), skyline = sky(K, at), show = skyline.show, feel = { cheer: 0, hop: 0, clap: 0, film: 0 }, own = [];
  let crossing = null, y0 = 0, water = 0, bank = null, far = null, deck = null, gate = null, ticket = null, lap = 0, wish = 0, season = false;
  const S = createSite(K, {
    at: mid, r: 170, seen: 420, phase: S => R.inSeason(S.day),
    *build(S, T) {
      season = R.inSeason(S.day); water = S.water(...mid); y0 = water; const wet = (s, q) => G().coverAt(...W(s, q)) === 3;
      const free = (s, q) => S.free(...W(s, q));
      bank = season ? banks(wet, free, R.BRIDGE) : null;
      const edge = shore(wet, 30, 1);
      far = { s: 30, q: edge ?? 0, launch: edge != null && wet(30, edge - 2.5) && free(30, edge + 1.6) };
      yield;
      const sign = S.clear(...W(far.s - 6, far.q + 5), .4), rel = ([x, z], y) => [x - mid[0], y - y0, z - mid[1]], sg = rel(sign, S.ground(...sign)); T.box(STILL, 0x6d5238, sg[0], sg[1] + .6, sg[2], .08, 1.2, .08).box(STILL, 0xf3e6c8, sg[0], sg[1] + 1.35, sg[2], 1.2, .7, .05).box(STILL, 0xb8343a, sg[0], sg[1] + 1.55, sg[2] + .03, 1.0, .12, .01);
      far.sign = sign;
      if (far.launch) far.point = W(far.s, far.q + 1.6);
      if (!season) { S.crowd = createCrowd(T, CROWD, [], [0, 0, 0]); S.mesh(CROWD, mid[0], y0, mid[1], { reach: 160 }); S.R.put(STILL, 0, 0, 0); return; }
      for (const [i, [kind, , , k]] of R.FLOATS.entries()) { lantern(T, BIG + i, kind, k); yield; } for (let i = 0; i < R.KEEP; i++) small(T, OWN + i, i); yield;
      const places = [];
      if (far.launch) {
        // The downstream end of the lantern canopy used to stand in the river.
        const end = shore(wet, far.s + 46, 1);
        if (end != null) {
          const p = W(far.s + 4, far.q + 5), q = W(far.s + 46, end + 5);
          hanging(T, STILL, rel(p, S.ground(...p)), rel(q, S.ground(...q)), 12, 2.7);
        }
        places.push(...rows(24, W(far.s + 14, far.q + 3.4), Math.PI - R.LINE.yaw, { wide: 34, gap: 1.5, deep: 1.6 }));
      }
      yield;
      if (bank) {
        bridge(T);
        places.push(...rows(14, W(R.BRIDGE.s + 10, bank.n - 3.5), -R.LINE.yaw, { wide: 20, gap: 1.4 }));
      }
      yield;
      S.crowd = createCrowd(T, CROWD, settle(places, S.free, S.ground, y0, 9), [mid[0], y0, mid[1]], { winter: false, seed: 41, lit: .14 });
      yield;
      S.mesh(CROWD + S.crowd.bones, mid[0], y0, mid[1], { reach: 170 }); S.R.put(STILL, 0, 0, 0);
      if (crossing) S.R.put(BARRIER, 0, 0, 0);
    },
    step(S, dt) {
      if (!season) return; const p = S.P, day = S.day, lit = R.LIGHTS(day), near = heard(p, ...mid, 90);
      if (ticket) {
        const { x, z, fx, fz } = crossing, dx = p.x - x, dz = p.z - z;
        if (!ticket(dx * fx + dz * fz, dx * fz - dz * fx)) {
          ticket = null;
          gate = crossing.add(crossing.bars);
          S.R.put(BARRIER, 0, 0, 0);
        }
      }
      R.FLOATS.forEach(([, s, q, , turn], i) => { const [x, z] = W(s, q); S.R.put(BIG + i, x - mid[0], .05 * sin(S.t * .7 + i), z - mid[1], turn - R.LINE.yaw + .05 * sin(S.t * .16 + i * 2), .012 * sin(S.t * .8 + i), .012 * cos(S.t * .66 + i)); }); if (!lit) S.night.value = 0;
      for (let i = 0; i < R.KEEP; i++) { const o = own[i]; if (!o || (o.t += dt) > 150) { S.R.hide(OWN + i); continue; } const [x, z] = R.drift(o.s, o.q, o.t, o.k); if (S.slow && G().coverAt(at[0] + x, at[1] + z) !== 3) { own[i] = null; S.R.hide(OWN + i); continue; } S.R.put(OWN + i, at[0] + x - mid[0], .04 * sin(S.t * 1.3 + i), at[1] + z - mid[1], S.t * .1 + i); }
      skyline.step(S, dt, y0, near);
      feel.film = lit ? .3 : 0; feel.cheer = show.row ? .3 : 0; S.crowd.step(S.R, dt, S.wet ? 0 : R.OPEN(day) ? lit ? 1 : .4 : 0, feel); if ((lap -= dt) < 0) { lap = 3.4; sound('slosh', near * .25); }
    },
    offers(S, offer) {
      choices((p, r, ...args) => offer(...p, r, ...args));
    },
    leave() {
      if (gate) crossing.reg.remove(gate);
      if (deck) crossing.reg.remove(deck);
      crossing = ticket = deck = gate = null;
      own.length = 0;
      skyline.clear();
    },
  });
  const distance = ([x, z]) => Math.hypot(S.P.x - x, S.P.z - z);
  const available = type => season && R.OPEN(S.day) && (type === 'float' ? far.launch && R.LIGHTS(S.day) : !!gate);
  const fare = type => ({ w: R.PRICE[type].toLocaleString() });
  function choices(offer) {
    if (available('float')) {
      const landing = far, p = far.point;
      offer(p, 3, '🏮', '유등 만들어 띄우기 {w}원', () => float(p, landing), fare('float'));
    }
    if (available('bridge')) for (const north of [true, false]) {
      const bar = gate, p = W(R.BRIDGE.s, north ? bank.n - 4 : bank.s + 4);
      offer(p, 3.4, '🎫', '사랑다리 건너기 {w}원', () => cross(p, north, bar), fare('bridge'));
    }
    offer(far.sign, 2.4, '🏮', '유등축제 안내 보기', about);
  }
  S.direct(offer => {
    let local = false;
    choices((p, r, ...args) => { if (distance(p) < r) { local = true; offer(...args); } });
    if (!local && !available('float')) offer('🏮', '유등축제 안내 보기', about);
  });
  S.guide(() => {
    let target, best = Infinity;
    choices((p, r, icon, label, run, slots) => {
      // Prefer a nearby counter, otherwise the lantern landing while lit.
      const score = distance(p) < r ? 0 : p === far.sign ? Infinity : p === far.point ? 1 : distance(p);
      if (!target || score < best) { best = score; target = { x: p[0], z: p[1], r, label: K.L(label, slots) }; }
    });
    return target;
  });
  function bridge(T) {
    const reg = solidsOf();
    if (!reg) return;
    const { s } = R.BRIDGE, [x, z] = W(s, 0), fx = -sin(R.LINE.yaw), fz = cos(R.LINE.yaw);
    const point = (side, q) => [x - mid[0] + side * fz + q * fx, z - mid[1] - side * fx + q * fz];
    const height = q => S.ground(...W(s, q)) - y0;
    const { parts, bars } = drawBridge(T, STILL, BARRIER, bank, R.BRIDGE, -R.LINE.yaw, point, height);
    function add(prisms) {
      const body = reg.add(prisms);
      reg.move(body, x, y0, z, fx, fz);
      return body;
    }
    crossing = { reg, add, bars, x, z, fx, fz };
    deck = add(parts);
    gate = add(bars);
  }
  // An app shortcut uses the same physical landing as a walk-up sale.
  const onBank = (p, radius) => distance(p) < radius && S.free(...p) && G().coverAt(S.P.x, S.P.z) !== 3;
  function cross(p, north, bar) {
    const valid = () => gate === bar && available('bridge') && onBank(p, 3.4);
    return S.buy({ x: p[0], z: p[1] }, 3.4, R.PRICE.bridge, valid, () => {
      if (gate !== bar || !S.on) return;
      ticket = passage(bank, north, visitor(K));
      crossing.reg.remove(gate);
      gate = null;
      S.R.hide(BARRIER);
      globalThis.__koopSfx?.cue?.('card_pay', .4);
      S.once('bridge', 15);
      K.say('🌉 사랑다리가 열렸습니다. 유등 사이로 남강을 걸어서 건너 보세요');
    });
  }
  function float(p, landing) {
    return S.act(async live => {
      const current = visitor(K), day = S.day.n;
      const valid = () => live() && current() && K.onFoot() && far === landing && day === S.day.n &&
        available('float') && onBank(p, 3);
      if (!valid()) return;
      // Check the bank and the festival again after writing, before any debit.
      const w = R.WISHES[wish % R.WISHES.length];
      K.say('🏮 등에 "{w}"이라고 적습니다', { w: K.L(w) });
      G().hands?.react?.('tie_shoe', { seconds: 3 });
      await S.wait(2.6);
      if (!valid()) return;
      if (!await K.pay(R.PRICE.float, valid)) {
        if (valid()) K.say('가진 돈이 모자랍니다');
        return;
      }
      if (!live() || !current()) return;
      const i = wish++ % R.KEEP;
      own[i] = { s: far.s, q: far.q - 2.5, t: 0, k: i * 1.7 };
      sound('slosh', .5);
      K.say(S.once('float', 40) ? '🏮 작은 유등이 물결을 타고 큰 등들 사이로 흘러갑니다' : '🏮 유등 하나가 더 강물에 떠갑니다');
    });
  }
  function about() { if (season && !available('float')) return K.say('🏮 유등 띄우기는 18~23시, 사랑다리는 13~23시에 이용할 수 있습니다'); const a = dateOf(R.nextFirst(S.day)), b = dateOf(a.n + 15); K.say(season ? '🏮 진주남강유등축제, 10월 {b}일까지. 등은 18시부터 자정까지 켜집니다' : '🏮 다음 진주남강유등축제는 {y}년 10월 {a}일부터 {b}일까지로 예상합니다', { y: a.y, a: a.d, b: b.d }); }
  return S.expose({ programme: show, own, get bank() { return bank; } });
}
