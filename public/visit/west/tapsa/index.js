// Maisan Tapsa in Jinan: bowls of clear water below the stone towers. After a night cold enough one or two have grown a spike of ice; the player fills a bowl
// and comes back another day to see, and builds a small tower of seven stones beside the way. Rules and sources: rules.js, shapes: build.js.
import * as R from './rules.js';
import { BOARDS, build } from './build.js';
import { createPlace } from '../kit/place.js';
import { lot } from '../kit/calendar.js';

export function create(K) {
  let gate = null, bowls = null, ice = [], tower = null, clock = 0, checked = ''; const G = K.G, day = () => K.kst().toISOString().slice(0, 10);
  const temp = () => { const t = G().weather?.liveData?.tempC; return Number.isFinite(t) ? t : 5; };
  const low = () => R.nightLow(temp(), K.hour());

  /** once a day and as it melts: which bowls carry a spike, and how high it still is */
  function look(c) {
    const h = K.hour(), stay = R.left(temp(), h), key = day(); if (key !== checked) { checked = key; ice = R.spikes(key, low(), lot); }
    ice.forEach((s, i) => { const q = bowls[s.bowl], size = s.size * stay; if (size < .01) c.stage.hide('spike' + i); else c.stage.put('spike' + i, q.x, q.y + .062, q.z, s.bowl, 0, 0, [.6 + size, size, .6 + size]); s.now = size; });
    for (let i = ice.length; i < 3; i++) c.stage.hide('spike' + i);
    const own = K.kept.bowl; for (const k of ['ownWater', 'ownIce', 'ownSpike']) c.stage.hide(k); if (!own) return;
    if (own.day !== key && !own.state) { Object.assign(own, R.ownBowl(own.day, low(), lot)); K.save(); }
    const q = bowls.own, frozen = own.state === 'ice' || own.state === 'spike'; c.stage.put(frozen ? 'ownIce' : 'ownWater', q.x, q.y, q.z); if (own.state === 'spike' && own.size * stay > .01) c.stage.put('ownSpike', q.x, q.y + .07, q.z, 0, 0, 0, [.6 + own.size, own.size * stay, .6 + own.size]);
  }
  const pour = c => c.acts.only(async () => {
    const q = bowls.own;
    if (K.kept.bowl || !await c.acts.touch({ ...q, y: q.y + .1 }) || K.kept.bowl) return;
    K.kept.bowl = { day: day() };
    K.save();
    K.fun?.();
    c.sounds.fizz(q.x, q.z, .9, .12);
    look(c);
    K.say(low() < -4.5 ? '맑은 물을 떠 놓았어요. 오늘 밤은 추우니 내일 와 보세요' : '맑은 물을 떠 놓았어요. 영하 7도쯤 되는 밤이면 얼음이 솟을지도 몰라요');
  });
  const check = c => c.acts.only(async () => {
    const own = K.kept.bowl, q = bowls.own; if (!await c.acts.touch({ ...q, y: q.y + .1 })) return;
    if (!own.state) { K.say('아직 물이에요. 밤이 지나야 알 수 있어요'); return; } c.sounds.ice(q.x, q.z);
    if (own.state === 'spike') { c.acts.done('spikes', 120, 30); K.say('내 그릇에 역고드름이 섰어요! {n} cm예요', { n: Math.round(own.size * 100) }); } else K.say(own.state === 'ice' ? '물이 평평하게 얼었어요. 솟을 때도 있고 아닐 때도 있어요' : '어젯밤은 따뜻해서 얼지 않았어요');
    delete K.kept.bowl; K.save(); look(c);
  });
  const admire = (c, s) => () => { c.sounds.ice(bowls[s.bowl].x, bowls[s.bowl].z); K.say('역고드름 {n} cm. 얼음이 밀어 올린 물이 위로 자랐어요', { n: Math.round(s.now * 100) }); if (K.kept.seen !== checked) { K.kept.seen = checked; c.acts.done('admired', 60, 15); } };

  // ---- the small tower: E takes a stone, E puts it down as it swings over the others
  const begin = c => c.acts.only(async () => { const q = bowls.cairn; if (!await c.acts.touch(q)) return; tower = { rule: R.createTower(), drop: null, from: clock }; for (let i = 0; i < R.STONES; i++) c.stage.hide('stone' + i); K.say('돌이 가운데 올 때 내려놓으세요. 일곱 개를 쌓으면 돼요'); });
  function put(c) {
    const i = tower.rule.set.length, at = tower.rule.height, got = tower.rule.put(R.swing(clock - tower.from, i)), q = bowls.cairn; c.sounds.stone(q.x, q.z, .3); tower.from = clock; c.stage.put('stone' + i, q.x + tower.rule.set[i], q.y + at, q.z);
    if (got === 'falls') { tower.drop = { t: 0 }; for (let k = 0; k < 4; k++) c.sounds.tone(q.x, q.z, { from: 420 - k * 40, to: 180, seconds: .06, gain: .2, type: 'triangle', delay: .1 + k * .09 }); K.kept.best = Math.max(K.kept.best || 0, i); K.save(); K.say('와르르. {n}개까지 쌓았어요', { n: i }); }
    else if (got === 'done') { tower = { done: true }; c.sounds.bell(q.x, q.z, .12); c.acts.done('towers', 70, 15); K.say('일곱 층 돌탑을 쌓았어요. 백 년을 버틴 탑도 이렇게 시작했을 거예요'); }
  }
  function moving(c, dt) {
    if (!tower?.rule) return; const q = bowls.cairn, set = tower.rule.set;
    if (tower.drop) { tower.drop.t += dt; const t = tower.drop.t; set.forEach((x, i) => { const y = Math.max(-.3, tower.rule.height * i / set.length - 4.9 * t * t); c.stage.put('stone' + i, q.x + x + Math.sign(x || 1) * Math.min(.5, t * (.3 + i * .12)), q.y + y, q.z + Math.sin(i * 9) * Math.min(.3, t), i, t * 3); }); if (t > 1.2) tower = null; return; }
    if (c.acts.away(q, 2.6)) { tower = null; return; } c.stage.put('stone' + set.length, q.x + (set.at(-1) || 0) + R.swing(clock - tower.from, set.length), q.y + tower.rule.height + .07, q.z);
  }

  function visitors(c) {
    const want = R.isOpen(K.hour()) ? 4 : 0; if (c.people.list.length === want) return; c.people.clear();
    for (let i = 0; i < want; i++) { const q = bowls[i * 7 + 2], a = gate.ry, who = c.people.add({ id: 'tapsa-' + i, x: q.x + Math.sin(a) * 1.1, z: q.z + Math.cos(a) * 1.1, yaw: a + Math.PI, age: 34 + i * 13, sex: i % 2 ? '남자' : '여자' }); who.does = i % 2 ? 'photo' : 'bow'; }
  }
  return createPlace(K, 'tapsa', {
    boards: BOARDS, centre: () => [gate.x, gate.z], ready: () => !!(gate = G().landmarks?.entries?.find(e => e.id === 'jinan-maisan-tapsa' && Number.isFinite(e.y))),
    build(c) { bowls = c.bowls = build(c, gate); },
    slow(c) { look(c); visitors(c); for (const q of c.people.list) if (Math.random() < .03) c.people.act(q, q.does, 2.4); },
    step(c, dt) { clock += dt; moving(c, dt); },
    target() {
      if (tower?.rule) return bowls.cairn;
      const k = K.kept;
      if (k.bowl?.state) return bowls.own;
      const spike = k.seen !== checked && ice.find(s => s.now > .01);
      if (spike) return bowls[spike.bowl];
      return k.bowl ? bowls.cairn : bowls.own;
    },
    near(c, x, z, out) {
      if (!K.onFoot()) return; const { acts } = c;
      if (tower?.rule) { if (!tower.drop) acts.offer(out, x, z, 'put', bowls.cairn, '🪨', '돌 내려놓기', () => put(c), { r: 2.6 }); return; }
      acts.offer(out, x, z, 'tower', bowls.cairn, '🪨', '작은 돌탑 쌓기', begin(c)); const own = K.kept.bowl;
      acts.offer(out, x, z, 'own', bowls.own, '🥣', own ? '내가 떠 놓은 그릇 보기' : '빈 그릇에 맑은 물 떠 놓기', own ? check(c) : pour(c)); for (const s of ice) if (s.now > .01) acts.offer(out, x, z, 'ice' + s.bowl, bowls[s.bowl], '🧊', '역고드름 보기', admire(c, s));
    },
  });
}
