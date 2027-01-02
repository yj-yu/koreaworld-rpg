// The raft of Abai village: walk on board, hook the wire and pull (E), the others help. Fare on the village side. Numbers: plan.js.
//   One mesh: the raft out of the landmark model, both wires, passengers with their hooks and those who wait on the quays. The cashier is a
//   real body while the player is near the desk.
import * as R from './plan.js';
import { visitor as onVisit } from '../../../lib/visitor.js';
import { takeRaft, deckParts } from './raft.js';
import { createSite } from '../site.js';
import { visitor, poseVisitor, player, posePlayer, VISITOR, PLAYER } from '../people.js';
import { sound, heard } from '../sound.js';
import { clock } from '../when.js';
import { solidsOf } from '../../../traffic-ext/moving-solids.js';

const RAFT = 0, FIX = 1, HOOKS = 2, CREW = 5, RIDERS = CREW + 2 * PLAYER, WAITING = RIDERS + 5 * VISITOR, BONES = WAITING + 8 * VISITOR;
const PULLERS = [[-2.7, 1.0], [2.2, -1.05]], SEATED = [[-1.2, .05], [-.4, -.02], [.9, .04], [3.3, .7], [-3.6, -.7]];
const QUEUE = [[-25.2, 1.4], [-26.1, 1.2], [-26.9, 1.6], [-25.7, 2.6], [25.3, 1.5], [26.2, 1.1], [27, 1.7], [26.4, 2.7]];

export function create(K) {
  const { THREE, G } = K, entry = () => G().landmarks?.entries?.find(e => e.id === 'sokcho-abai-gaetbae'), raft = R.createRaft();
  let e = null, model = null, deck = null, hear = 0, hint = 0, stroke = 0, aboard = false, open = true, bob = 0;
  const calm = { cheer: 0, hop: 0, clap: 0, film: 0 }, crew = PULLERS.map(([x, z], i) => ({ x, z, i, k: i * .5, pose: { x: 0, y: 0, z: 0, yaw: 0, lean: 0, arms: [[0, 0], [0, 0]], legs: [0, 0] } }));
  const riders = SEATED.map(([x, z], i) => ({ x: 0, y: 0, z, dx: x, yaw: i % 2 ? Math.PI : 0, k: (i * .37) % 1, sit: false, shoulder: 0, b: RIDERS + i * VISITOR }));
  const waiting = QUEUE.map(([x, z], i) => ({ x, y: 1.4, z, yaw: x < 0 ? Math.PI / 2 : -Math.PI / 2, k: (i * .29) % 1, shoulder: 0, b: WAITING + i * VISITOR }));

  const S = createSite(K, {
    at: K.xz(38.202971, 128.592581), r: 40, seen: 260,
    ready: () => !!(e = entry())?.nearObj?.children.length,
    *build(S, T) {
      model = takeRaft(e, THREE); T.raw(RAFT, model.pos, model.nor, model.rgb); yield;
      for (const z of [-1.33, 1.33]) { T.skin(FIX, [[-23, .36, z, .02, .02, 0x4b5154], [23, .36, z, .02]], 4, false); T.skin(RAFT, [[-9, .34, z, .022, .022, 0x4b5154], [-4.25, 1.05, z, .022], [4.25, 1.05, z, .022], [9, .34, z, .022]], 4, false); }
      const desk = R.BOOTH; T.box(FIX, 0x3f6f8f, desk.x, 1.4 + .5, desk.z, .5, 1.0, .9).box(FIX, 0xe8e6de, desk.x, 2.42, desk.z, .6, .05, 1.0).box(FIX, 0x26292d, desk.x - .12, 2.6, desk.z + .2, .06, .28, .2);
      for (let i = 0; i < 2; i++) { player(T, CREW + i * PLAYER, { robe: [0x2c4a6b, 0x5b2f2f][i], legs: 0x2a2b30, hem: .8 }); face(T, CREW + i * PLAYER + 1, i); T.skin(HOOKS + i, [[0, -.75, 0, .018, .018, 0xb9a37c], [0, .62, 0, .018, .018, 0xb9a37c], [0, .72, .03, .012, .012, 0x4b5154], [0, .74, .09, .01, .01, 0x4b5154], [0, .68, .11, .008]], 5, false); }
      yield;
      for (const [i, f] of [...riders, ...waiting].entries()) { f.shoulder = visitor(T, f.b, i + 3, { winter: S.day.m > 10 || S.day.m < 4 }).shoulder; if (i % 4 === 3) yield; }
      S.mesh(BONES, e.x, e.y, e.z, { reach: 36 });
      const reg = solidsOf(); if (reg) { deck = reg.add(deckParts()); reg.move(deck, e.x + raft.x, e.y, e.z, 1, 0); }
      S.solid([[desk.x - .3, desk.z - .5], [desk.x + .3, desk.z - .5], [desk.x + .3, desk.z + .5], [desk.x - .3, desk.z + .5]].map(([x, z]) => [e.x + x, e.z + z]), e.y + 2.45);
    },
    step(S, dt) {
      const p = S.P, m = S.R; open = running(); aboard = onDeck();
      const n = open ? riders.length : 0, before = raft.side, alone = open && !aboard && !S.busy;
      // the others leave by themselves when the five minutes are over, or when the player has begun to pull
      if (raft.side && alone && raft.wait > R.EVERY / 5) raft.side = 0;
      const e0 = raft.step(dt, open || aboard ? 2 : 0); if (before && !raft.side) sound('wire', heard(p, e.x + raft.x, e.z));
      if (e0 === 'land') landed(); stroke = Math.max(0, stroke - dt * 1.1); bob += dt;
      const roll = .012 * Math.sin(bob * 1.1), up = .02 * Math.sin(bob * .8);
      m.put(RAFT, raft.x, up, 0, 0, 0, roll * .5); m.put(FIX, 0, 0, 0); if (deck) solidsOf()?.move(deck, e.x + raft.x, e.y + up, e.z, 1, 0);
      for (const c of crew) pullStep(m, c, dt, n > 0, up);
      riders.forEach((f, i) => { if (i >= n) return m.hide(f.b, VISITOR); f.x = raft.x + f.dx; f.y = R.DECK + up; poseVisitor(m, f.b, f, S.t, calm); });
      waiting.forEach((f, i) => (i < 4 ? raft.side !== -1 : raft.side !== 1) && open ? poseVisitor(m, f.b, f, S.t, calm) : m.hide(f.b, VISITOR));
      if ((hear -= dt) <= 0) { hear = 2.6; sound('slosh', heard(p, e.x + raft.x, e.z, 9) * (raft.side ? .35 : .8)); }
      if (aboard && !K.kept.told && (hint += dt) > 1.5) { K.kept.told = 1; K.save(); K.say('🪝 쇠줄에 갈고리를 걸고 당기면 배가 나아갑니다. 서두르지 말고 고르게 당겨 보세요'); }
      const desk = Math.hypot(p.x - e.x - R.BOOTH.x, p.z - e.z - R.BOOTH.z);
      if (open && desk < 16) S.host('cashier', { id: 'gaetbae-cashier', age: 63, body: 'f', x: e.x + R.BOOTH.x + .75, z: e.z + R.BOOTH.z, y: e.y + 1.4, yaw: -Math.PI / 2 }); else if (desk > 24 || !open) S.dismiss('cashier');
    },
    offers(S, offer) {
      const a = action(false);
      if (a) offer(a.x, a.z, a.r, a.icon, a.label, a.run, fare);
      if (onDeck()) return;
      const x = e.x + R.BOOTH.x, z = e.z + R.BOOTH.z, k = passenger().data, debt = !!k.owed, r = debt ? 3.2 : 2.2;
      if ((debt || canSell(k)) && Math.hypot(S.P.x - x, S.P.z - z) < r) {
        const current = onVisit(K), day = S.day.n;
        const here = () => current() && day === S.day.n && K.onFoot() && !onDeck() && Math.hypot(S.P.x - x, S.P.z - z) < r;
        offer(x, z, r, '🎫', debt ? debtLabel(k) : '갯배 표 사기 {w}원', payment(debt, here), fare);
      }
      offer(e.x + R.SIGN.x, e.z + R.SIGN.z, 2, '⛴️', '갯배 안내 보기', about);
    },
    leave() { solidsOf()?.remove(deck); deck = null; model?.leave(); model = null; aboard = false; },
  });

  const fare = { w: R.FARE };
  const debtLabel = (k, previous) => k.owed > 1
    ? K.L('미납 뱃삯 {n}건 중 1건 내기 ({w}원)', { n: k.owed, ...fare })
    : previous ? '이전 뱃삯 {w}원 내기' : '뱃삯 {w}원 내기';
  let fareRevision = 0;
  const running = () => R.running(S.day.m, S.day.h) && G().weather?.mode !== 'storm';
  // A tap to settle the outward fare must not also buy the return.
  // The same passenger can step from the deck to the booth between taps.
  const returnAfter = new WeakMap();
  // The site save survives a change of citizen. Store only outstanding
  // fares, and keep a just-settled passenger in memory for the input pause.
  let last;
  function passenger() {
    const book = K.kept, npc = G().npc;
    const id = (typeof npc === 'function' ? npc() : npc)?.life?.n?.uuid;
    const key = id == null ? '' : 'p:' + id;
    if (last?.book === book && last.key === key) return last;
    if (!key) return last = { book, key, data: book };
    const data = book.fares?.[key] || {};
    // A save predating passenger names can have one payment on file.
    // Bind it once, without charging or discarding a paid crossing.
    if (!book.fares && (book.ticket || book.owed)) {
      // Loading the quay while passing through town is not a claim.
      if (!aboard && !atFare() && !S.quick()) return { book, key, data };
      if (book.ticket) data.ticket = 1;
      if (book.owed) data.owed = book.owed;
      delete book.ticket; delete book.owed;
      book.fares = { [key]: data };
      K.save();
    }
    return last = { book, key, data };
  }
  function saveFare({ book, key, data }) {
    // An empty directory distinguishes a new anonymous ticket from a
    // pre-existing one. Passing the booth creates no saved passenger.
    book.fares ||= {};
    if (key) {
      if (data.ticket || data.owed) book.fares[key] = data;
      else delete book.fares[key];
    }
    K.save();
  }
  const canSell = k => !k.owed && !k.ticket && S.t >= (returnAfter.get(k) || 0) && running();
  const onDeck = () => !!deck && solidsOf()?.under(S.P) === deck && K.onFoot();
  const wait = () => K.say('⛴️ 선착장에 배가 닿으면 탈 수 있습니다');
  S.direct?.(offer => {
    const a = action(true);
    if (a) offer(a.icon, a.label, a.run, fare);
  });
  S.guide?.(() => {
    const a = action(false);
    if (!a) return null;
    const { x, z, r, label } = a;
    return { x, z, r, label: K.L(label, fare) };
  });
  // New crossings from the market are paid on arrival. A map jump back
  // to the market must settle the previous crossing before a new one.
  function action(quick) {
    const afloat = onDeck(), side = S.P.x < e.x ? -1 : 1, day = S.day.n, k = passenger().data;
    const x = afloat ? S.P.x : e.x + side * 21.5, z = afloat ? S.P.z : e.z, r = afloat ? 1 : 3.5;
    const current = onVisit(K), trip = G().st.activityTrip, way = raft.way;
    const here = () => S.on && current() && S.day.n === day && K.onFoot() && afloat === onDeck() &&
      (quick ? trip === G().st.activityTrip && S.quick() : afloat || Math.hypot(S.P.x - x, S.P.z - z) < r);
    const choice = (icon, label, run) => ({ x, z, r, icon, label, run: () => { if (here() && !S.busy) return run(); } });
    if (afloat && !raft.side) return choice('🪝', '쇠줄 당기기', () => { if (!raft.side && raft.way === way) pull(); });
    if (k.owed) {
      const sameBank = () => here() && (afloat ? raft.side === side : (S.P.x < e.x) === (side < 0));
      return choice('🎫', debtLabel(k, side < 0), payment(true, sameBank));
    }
    if (!running()) return choice('⛴️', '갯배 안내 보기', about);
    if (raft.side !== side || !deck) {
      // A jump can leave the ferry on the other bank. Only a local
      // visitor actually at the ramp can skip the empty part of the trip.
      const dock = deck, leg = raft.done;
      const canWait = () => dock && deck === dock && !aboard && !onDeck() && running() &&
        G().online?.hour == null && !k.owed && raft.done === leg && raft.side !== side &&
        Math.hypot(S.P.x - x, S.P.z - z) < r &&
        (raft.way !== side || R.END - side * raft.x > 1.5);
      if (!canWait()) return choice('⛴️', '갯배 기다리기', wait);
      return choice('⏩', '갯배 대기 건너뛰기', () => {
        if (!canWait()) return;
        // Advance only this raft, at most two legs. Leave the last
        // 1.5 m to the regular step, including docking, sound and boarding.
        for (let i = 0; i < 600; i++) {
          if (raft.side) raft.side = 0;
          raft.step(.25, 2);
          if (raft.way === side && R.END - side * raft.x <= 1.5) break;
        }
        wait();
      });
    }
    const ready = () => here() && !k.owed && raft.side === side && running() && deck;
    if (side === 1 && !k.ticket) return canSell(k) ? choice('🎫', '갯배 표 사기 {w}원', payment(false, ready, !afloat)) : null;
    if (afloat) return choice('🪝', '쇠줄 당기기', () => { if (ready() && (side < 0 || k.ticket)) pull(); });
    return choice('⛴️', side < 0 ? '갯배 타기 (도착 후 {w}원)' : '갯배 타기', () => {
      if (ready() && (side < 0 || k.ticket)) board();
    });
  }
  function board() {
    // A clear patch beside the centre bench. The moving deck carries the
    // walker from here, just as when stepping onto it from the ramp.
    const p = { x: deck.x, y: deck.y + R.DECK, z: deck.z - .9 };
    if (solidsOf()?.under(p) !== deck) return wait();
    S.P.set(p.x, p.y, p.z); G().st.yaw = raft.way * Math.PI / 2; G().st.vy = 0; G().velVec?.set(0, 0, 0);
    aboard = true;
  }

  /** the two at the wire: reach forward, hook, lean back and walk three steps against the way of the raft */
  function pullStep(m, c, dt, here, up) {
    const b = CREW + c.i * PLAYER; if (!here) { m.hide(b, PLAYER); m.hide(HOOKS + c.i); return; }
    const going = !raft.side; c.k = going ? (c.k + dt / 1.9) % 1 : Math.max(0, c.k - dt); const w = raft.way, k = c.k, back = k < .7 ? k / .7 : 1 - (k - .7) / .3, p = c.pose, s = Math.sin(back * Math.PI * 3) * (going ? .35 : 0);
    // they face the way they came from and move along the deck to the stern
    p.x = raft.x + c.x + (going ? w * (.5 - back) * 1.1 : 0); p.y = R.DECK + up; p.z = c.z; p.yaw = w > 0 ? Math.PI / 2 : -Math.PI / 2; p.lean = going ? .2 - .42 * back : 0; p.dip = going ? .05 + .05 * back : 0;
    p.arms[0][0] = p.arms[1][0] = going ? -1.15 + .25 * back : -.5; p.legs[0] = s; p.legs[1] = -s; posePlayer(m, b, p);
    const side = Math.sign(c.z); m.put(HOOKS + c.i, p.x + w * .45, R.DECK + .72 + up, c.z + side * .16, w > 0 ? Math.PI / 2 : -Math.PI / 2, going ? 1.1 : .3, 0);
  }
  function landed() {
    const p = S.P, on = aboard; sound('iron', heard(p, e.x + raft.x, e.z)); sound('slosh', heard(p, e.x + raft.x, e.z), .1); if (!on) return;
    const rider = passenger(), k = rider.data;
    fareRevision++;
    const { strokes, good } = raft.done;
    // A passenger can still step onto a moving deck. Keep each crossing
    // outstanding, but never charge more than the one advertised fare.
    if (raft.side === 1 && !k.ticket) k.owed = (k.owed || 0) + 1;
    else delete k.ticket;
    if (strokes < 4) K.say(raft.side === 1 ? '⛴️ 아바이마을에 닿았습니다. 뱃삯은 내려서 냅니다' : '⛴️ 중앙동에 닿았습니다');
    else { const first = S.once('cross', 25), even = good / strokes > .7; K.say(even ? '⛴️ {n}번 당겨서 건넜습니다. 박자가 고르니 배가 미끄러지듯 나갑니다' : '⛴️ {n}번 당겨서 건넜습니다. 조금 더 고르게 당기면 가볍습니다', { n: strokes }); if (first) G().hands?.react?.('stretch', { seconds: 2 }); }
    saveFare(rider);
  }
  function pull() {
    const r = raft.pull(); if (r === 'soon') return; stroke = 1; G().hands?.react?.('broom', { seconds: .9 }); sound('wire', .5); sound('slosh', r === 'good' ? .5 : .3, .15);
    if (raft.strokes === 6 && raft.good < 3) K.say('갈고리를 다시 걸고 한 박자 쉬었다가 당기세요');
  }
  // A fare prompt belongs to one crossing and one ledger. A second prompt
  // for the same fare must expire too, even when the next crossing costs the same.
  function payment(debt, here, embark = false) {
    const rider = passenger(), k = rider.data, landing = e, boat = deck, revision = fareRevision;
    return () => S.act(async live => {
      const present = () => live() && landing === e && deck === boat && passenger() === rider && here();
      const valid = () => revision === fareRevision && present() && (debt ? !!k.owed : canSell(k));
      if (!valid()) return;
      if (!await K.pay(R.FARE, valid)) {
        if (valid()) K.say('뱃삯이 모자랍니다. {w}원입니다', fare);
        return;
      }
      // K.pay validates immediately before debit. A late departure cancels
      // boarding, never the paid ticket or the settlement.
      fareRevision++;
      if (debt) {
        if (k.owed > 1) k.owed--; else delete k.owed;
        returnAfter.set(k, S.t + .75);
      } else k.ticket = 1;
      saveFare(rider);
      if (!present()) return;
      globalThis.__koopSfx?.cue?.('card_pay', .4);
      const A = S.person('cashier'); if (A) K.keepDoing(A, 'nod', { seconds: 1.2 });
      if (debt) K.say('🎫 뱃삯 {w}원을 냈습니다. 속초 시민은 무료입니다', fare);
      else { K.say('🎫 표를 샀습니다. 배에 올라 쇠줄을 당기세요'); if (embark) board(); }
    });
  }
  function about() { if (G().weather?.mode === 'storm') return K.say('⛴️ 강풍으로 갯배 운항을 쉽니다'); const [a, b] = R.hours(S.day.m); K.say(running() ? '⛴️ 갯배 {a}~{b}, 어른 {w}원, 아이 300원. 배는 탄 사람들이 직접 당깁니다' : '⛴️ 지금은 쉽니다. 운항 시간 {a}~{b}', { a: clock(a), b: clock(b), w: R.FARE }); }
  function atFare() {
    const x = S.P.x - e.x, z = S.P.z - e.z;
    return Math.hypot(x - R.BOOTH.x, z - R.BOOTH.z) < 3.2 || Math.hypot(Math.abs(x) - 21.5, z) < 3.5;
  }
  return S.expose({
    raft, get aboard() { return aboard; },
    get settling() {
      return S.on && !!(S.busy || S.t < returnAfter.get(passenger().data)) && K.onFoot() && (onDeck() || S.quick() || atFare());
    },
    // City and HUD scan at different times. A missing prompt on the raft
    // or at the return counter must never open the car instead.
    get reservesKey() {
      const paidUntil = returnAfter.get(passenger().data) ?? -Infinity;
      // A city scan (150 ms) plus one HUD refresh (100 ms) can follow the
      // end of the sales pause. This guard never suppresses a fresh offer.
      return S.on && K.onFoot() && (aboard || (S.t < paidUntil + .3 && atFare()));
    },
  });
}

/** a plain head for the two at the wire: face, hair, cap */
function face(T, b, i) { T.skin(b, [[0, -.02, 0, .055, .055, 0xc99474], [0, .08, .015, .066, .08, 0xc99474], [0, .18, .01, .08, .095, 0xc99474], [0, .27, 0, .06, .075, 0x17130f]], 7).skin(b, [[0, .19, -.01, .09, .1, i ? 0x8a2b2b : 0x24324a], [0, .28, -.01, .05, .055, i ? 0x8a2b2b : 0x24324a]], 7); }
