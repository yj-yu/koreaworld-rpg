// Gongsanseong in Gongju: on the weekends of spring and autumn the guard of the old Baekje capital is changed before the west gate; in the cold months a cart
// roasts the chestnuts Gongju is known for. The player beats the drum with the guards, has a picture taken with them, cuts and roasts a pan of chestnuts.
import { visitor } from '../../../lib/visitor.js';
import * as R from './rules.js';
import { BOARDS, build, world } from './build.js';
import { createPlace } from '../kit/place.js';
import { isRestDay } from '../../../lib/kr-holidays.js';

const GATE = 'gongju-gongsanseong-geumseoru', ROBES = [0xa82a26, 0x27468a], { sin, cos, PI } = Math;

export function create(K) {
  let gate = null, spots = null, pan = null, told = '', part = null, clock = 0, beat = 0, bags = 0;
  const G = K.G, month = () => K.kst().getUTCMonth() + 1;
  const cartSeason = () => month() <= 2 || month() >= 11 && !R.ceremonyDay(date(), isRestDay());
  const winter = cartSeason();
  function date() { const d = K.kst(); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }; }
  const wet = () => ['rain', 'snow', 'storm'].includes(G().weather?.mode), now = () => (winter || !R.ceremonyDay(date(), isRestDay()) ? { part: null, t: 0 } : R.program(K.hour(), wet()));

  // ---- the guards. The street crowd draws the people; helmet, spear and flag are pieces that go with them
  function guards(c) {
    const p = now(), { people } = c; if (p.part !== part) { part = p.part; people.clear(); if (part) for (let i = 0; i < R.GUARDS; i++) { const at = R.stand(part, p.t * 60, i), [x, z] = world(gate, at.x, at.z); people.add({ id: 'gongsan-' + i, x, z, yaw: gate.ry + at.yaw, age: 24 + i * 3, sex: '남자', col: ROBES[i % 4 < 2 ? 0 : 1] }); } }
    const line = { form: '웅진성 수문병들이 줄을 맞춰요', move: '수문병들이 근무 자리로 가요', show: '깃발을 든 수문병들의 행진이에요', photo: '교대가 끝났어요. 수문병과 사진을 찍을 수 있어요' }[part]; if (part && told !== part && !c.acts.away(spots.board, 45)) { told = part; K.say(line); }
  }
  function parade(c, dt) {
    const p = now(); if (!p.part || p.part !== part) return; const s = p.t * 60;
    for (let i = 0; i < R.GUARDS; i++) {
      const q = c.people.list[i]; if (!q) continue; const at = R.stand(part, s, i), [x, z] = world(gate, at.x, at.z); q.x = x; q.z = z; q.mode = at.go ? 'walk' : 'stand'; const to = gate.ry + at.yaw; q.yaw += Math.atan2(sin(to - q.yaw), cos(to - q.yaw)) * Math.min(1, dt * 6); q.floor += (K.ground(x, z) - q.floor) * Math.min(1, dt * 9);
      if (q.shown === false) { c.stage.hide('held' + i); c.stage.hide('hat' + i); continue; } const a = cos(q.yaw), b = sin(q.yaw); c.stage.put('hat' + i, q.x + b * .015, q.y + 1.655, q.z + a * .015, q.yaw); c.stage.put('held' + i, q.x - a * .34 + b * .22, q.y + (at.go ? .08 : 0), q.z + b * .34 + a * .22, q.yaw + PI / 2, at.go ? .06 : 0);
    }
    if (part === 'show' && (beat -= dt) <= 0) { beat = 1.25; c.sounds.drum(spots.drum.x, spots.drum.z, .35); }
  }
  const bang = c => c.acts.only(async () => {
    const q = spots.drum, current = visitor(K);
    if (!await c.acts.touch({ x: q.x, y: q.y + 1.05, z: q.z }, { hold: .1 }) || !current()) return;
    await new Promise(resolve => {
      const timers = [];
      const stop = () => {
        for (const timer of timers) clearTimeout(timer);
        K.signal.removeEventListener('abort', stop);
        resolve();
      };
      K.signal.addEventListener('abort', stop, { once: true });
      for (const [i, ms] of [0, 450, 900, 1120, 1340].entries()) {
        timers.push(setTimeout(() => {
          if (!current()) return stop();
          c.sounds.drum(q.x, q.z, .5, i > 1 ? 1.12 : 1);
        }, ms));
      }
      timers.push(setTimeout(stop, 1600));
    });
    if (!current()) return;
    c.acts.done('drums', 30);
    K.say('둥, 둥, 둥둥둥. 교대를 알리는 북이에요');
  });
  const photo = (c, q) => c.acts.only(async () => { if (!await c.acts.touch({ x: q.x, y: q.y + 1.2, z: q.z }, { name: 'v_sign', stand: { x: q.x + cos(q.yaw) * .8, z: q.z - sin(q.yaw) * .8 }, facing: q.yaw, hold: 1.4 })) return; globalThis.__koopSfx?.cue?.('shutter', .5); c.acts.done('photos', 40); K.say('찰칵. 수문병과 나란히 섰어요'); });
  function when() {
    if (R.ceremonyDay(date(), isRestDay())) { const next = R.STARTS.find(s => K.hour() < s + .42); K.say(wet() ? '비나 눈이 와서 오늘 교대식은 쉬어요' : next ? '오늘 교대식은 {h}시에 시작해요' : '오늘 교대식은 끝났어요', { h: next }); }
    else K.say(date().month > 10 || date().month < 5 ? '교대식은 4월 마지막 토요일에 다시 시작해요' : '교대식은 토요일, 일요일, 공휴일 11시, 13시, 15시에 해요');
  }

  // ---- chestnuts: three cuts, then keep the pan moving
  const start = c => c.acts.only(async () => { if (!await c.acts.touch(spots.pan) || !await c.acts.buy(R.PRICE)) return; pan = { rule: R.createPan(), fire: false, shake: 0 }; K.say('먼저 껍질에 칼집을 내세요. 칼집이 없으면 불에서 터져요'); });
  function cut(c) { c.sounds.rush(spots.pan.x, spots.pan.z, { hz: 3200, q: 3, seconds: .05, gain: .18 }); if (pan.rule.cut()) { pan.fire = true; pan.shake = 1; c.sounds.fizz(spots.pan.x, spots.pan.z, .8, .1); K.say('불에 올렸어요. 타지 않게 팬을 흔들어 뒤집으세요'); } }
  function shake(c) { pan.rule.shake(); pan.shake = 1; for (let i = 0; i < 4; i++) c.sounds.stone(spots.pan.x, spots.pan.z, .1 + i * .01); G().hands?.react('prep', { seconds: .5, arg: { height: 1 } }); }
  function roast(c, dt) {
    if (!pan?.fire) return; if (Math.random() < dt * 5) c.sounds.crackle(spots.pan.x, spots.pan.z); if (pan.rule.step(dt)) c.sounds.pop(spots.pan.x, spots.pan.z, .5); if (pan.rule.seconds < R.FULL) return;
    const n = pan.rule.count(); pan = null; bags++; c.sounds.bell(spots.pan.x, spots.pan.z, .06); c.acts.done('roasts', 60, 6 + n.good); K.say(n.good >= 8 ? '노릇노릇 군밤 {good}알! 공주 밤은 역시 달아요' : n.burnt > n.raw ? '군밤 {good}알, 탄 밤 {burnt}알이에요. 더 자주 흔들어 보세요' : '군밤 {good}알, 덜 익은 밤 {raw}알이에요. 고르게 뒤집어 보세요', n); show(c);
  }
  function show(c) {
    const q = spots.pan, move = pan ? pan.shake * .05 * sin(clock * 26) : 0, tip = -gate.ry; c.stage.put('pan', q.x + cos(tip) * move, q.y, q.z + sin(tip) * move, gate.ry + PI);
    for (let i = 0; i < R.MANY; i++) {
      const n = pan?.rule.nuts[i], up = n ? n.heat[1 - n.side] : 0, look = !n || n.burst ? null : up > 12.5 ? 'burnt' : up > 4 ? 'done' : 'raw', r = i ? .15 : 0, a = i * 2 * PI / (R.MANY - 1), hop = pan ? pan.shake * .05 * Math.abs(sin(clock * 13 + i)) : 0;
      for (const k of ['raw', 'done', 'burnt']) if (k === look) c.stage.put(k + i, q.x + sin(a) * r + move, q.y + .015 + hop, q.z + cos(a) * r, a, hop * 30); else c.stage.hide(k + i);
    }
  }
  function cart(c) { const on = R.cartOpen(month(), K.hour()), want = on ? 3 : 0; if (c.people.list.length === want) return; c.people.clear(); if (!on) return; const q = spots.seller, a = gate.ry; c.people.add({ id: 'gongsan-cart', x: q.x, z: q.z, yaw: a, age: 61, sex: '여자', task: 'prep', taskY: .95, col: 0x7a2f3a }); for (const i of [0, 1]) { const [x, z] = world(gate, 5.4 + i * .9, 21.9 + i * .3); c.people.add({ id: 'gongsan-g' + i, x, z, yaw: a - PI * .6, age: 30 + i * 4, sex: i ? '남자' : '여자' }); } }

  const visit = createPlace(K, 'gongsan', {
    boards: BOARDS, centre: () => [gate.x, gate.z], ready: () => !!(gate = G().landmarks?.entries?.find(e => e.id === GATE && Number.isFinite(e.y))),
    build(c) { spots = c.spots = build(c, gate, { winter }); c.winter = winter; },
    slow(c) { if (winter) cart(c); else guards(c); if (pan && c.acts.away(spots.pan, 4)) { pan = null; K.say('팬을 두고 가서 밤이 다 타 버렸어요'); } },
    step(c, dt) { clock += dt; if (!winter) { parade(c, dt); return; } if (pan) pan.shake = Math.max(0, pan.shake - dt * 1.6); roast(c, dt); show(c); },
    target(c) {
      if (winter) return spots.buyer;
      if (part === 'photo' && c.people.list.length) return c.people.list[0];
      return part === 'show' ? spots.board : spots.drum;
    },
    near(c, x, z, out) {
      if (!K.onFoot()) return; const { acts } = c; acts.offer(out, x, z, 'when', spots.board, '📜', '수문병 교대식 시간 보기', when);
      if (winter) { if (pan) acts.offer(out, x, z, 'pan', spots.buyer, '🌰', pan.fire ? '팬 흔들기' : '칼집 내기', () => (pan.fire ? shake(c) : cut(c)), { r: 2.2 }); else acts.offer(out, x, z, 'cart', spots.buyer, '🌰', R.cartOpen(month(), K.hour()) ? '군밤 직접 굽기 5,000원' : '군밤 수레는 10시부터 18시까지', R.cartOpen(month(), K.hour()) ? start(c) : () => K.say('밤 수레가 문을 닫았어요')); return; }
      acts.offer(out, x, z, 'drum', spots.drum, '🥁', part === 'show' ? '행진 북은 수문병이 쳐요' : '북 쳐 보기', part === 'show' ? () => {} : bang(c), { r: 1.9 }); if (part === 'photo') { const q = c.people.nearest(x, z, 2.2); if (q) acts.offer(out, x, z, 'photo', q, '📷', '수문병과 사진 찍기', photo(c, q), { r: 2.2 }); }
    },
  });
  visit.needsRefresh = () => !visit.c.acts.busy && !pan && winter !== cartSeason();
  return visit;
}
