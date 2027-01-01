// Homigot: countdown, light on the tower and fireworks at midnight; the tiger wakes the sun, soup from the great cauldron; the sun on the hand all year.
import * as R from './plan.js';
import { visitor } from '../../../lib/visitor.js';
import { WATCH, LIGHT, POT as POT0, STAGE as STAGE0 } from './place.js';
import { cauldron, troupe, lights } from './build.js';
import { createSite } from '../site.js';
import { createCrowd, rows, settle } from '../crowd.js';
import { createGlow, shells } from '../glow.js';
import { share, mood, toMidnight, createCount } from '../newyear.js';
import { createShow, program, sunAt, sunPlace, newYear, clock, dateOf } from '../when.js';
import { posePlayer, PLAYER } from '../people.js';
import { sound, heard } from '../sound.js';
import { speak, bubble } from '../../../street/encounters.js';

const POTB = 0, LADLE = 1, LAMPS = 2, TROUPE = 5, CROWD = TROUPE + 4 * PLAYER, SEA = Math.atan2(R.HAND.x - WATCH.x, R.HAND.z - WATCH.z), BEAT = .5;
const SAY = { left: '해가 손 오른쪽에 있습니다. 왼쪽으로 {m}m 옮겨 서 보세요', right: '해가 손 왼쪽에 있습니다. 오른쪽으로 {m}m 옮겨 서 보세요', low: '아직 해가 낮습니다. 손끝까지 올라오기를 기다리세요', high: '해가 손을 떠났습니다. 더 가까이 가거나 내일 다시 오세요', far: '바다의 손에 더 가까이 가세요', close: '너무 가깝습니다. 조금 물러서세요', '': '지금은 해가 바다의 손 쪽에 있지 않습니다' };

export function create(K) {
  const { THREE, G } = K, at = K.xz(R.LAT, R.LON), X = u => at[0] + u, Z = v => at[1] + v, show = createShow(), count = createCount(), feel = {};
  let y0 = 0, sun = null, since = null, fire = null, wave = 0, stir = 0, stirred = 0, beat = 0, popped = 0, list = null, ny = '', bowls = 0;
  const POT = { ...POT0 }, SERVE = {}, STAGE = { ...STAGE0 };          // where there is room on the day: the square is also a car park
  const cast = Array.from({ length: 4 }, (_, i) => ({ x: 0, y: 0, z: 0, yaw: SEA + Math.PI, lean: 0, tilt: 0, dip: 0, nod: [0, 0, 0], arms: [[0, 0], [0, 0]], legs: [0, 0], i })), voice = { x: X(STAGE.x), y: 0, z: Z(STAGE.z), height: 2 };
  /** looks for free ground for the stage and the cauldron */
  function settleStage() { const move = (o, want, r) => { const [x, z] = S.clear(X(want.x), Z(want.z), r); o.x = x - at[0]; o.z = z - at[1]; }; move(STAGE, STAGE0, 7); move(POT, Math.hypot(POT0.x - STAGE.x, POT0.z - STAGE.z) < 12 ? { x: STAGE.x - 6, z: STAGE.z + 13 } : POT0, 4.2); SERVE.x = POT.x - 3.4; SERVE.z = POT.z; voice.x = X(STAGE.x); voice.z = Z(STAGE.z); }

  const S = createSite(K, {
    at, r: 75, seen: 380,
    phase: S => !!newYear(S.day),
    *build(S, T) {
      y0 = S.ground(...at); if (newYear(S.day)) settleStage(); voice.y = S.ground(X(STAGE.x), Z(STAGE.z)); sun = sunAt(R.LAT, R.LON, S.day); ny = newYear(S.day);
      if (ny) { cauldron(T, POTB, LADLE, THREE); yield; lights(T, LAMPS); yield; troupe(T, TROUPE); yield; }
      const places = settle([...rows(34, [X(WATCH.x), Z(WATCH.z)], SEA, { wide: 26, gap: 1.05, deep: 1.4 }), ...rows(12, [X(STAGE.x - 10), Z(STAGE.z)], Math.PI / 2, { wide: 10, bend: -.06 })].sort((a, b) => a.k - b.k), S.free, S.ground, y0);
      S.crowd = createCrowd(T, CROWD, places, [at[0], y0, at[1]], { winter: S.day.m > 10 || S.day.m < 4, seed: 5, lit: ny ? .14 : 0 }); yield;
      S.mesh(CROWD + S.crowd.bones, at[0], y0, at[1], { reach: 80 });
      if (ny) {
        const p = [X(POT.x), Z(POT.z)]; S.R.put(POTB, POT.x, S.ground(...p) - y0, POT.z); S.block(...p, POT.r * .8, POT.r * .8, 0, S.ground(...p) + 1.1); S.block(p[0] - 2.7, p[1], .4, 2.1, 0, S.ground(...p) + .8);
        fire = createGlow(THREE, 26 * 110, 'burst', [at[0], y0, at[1]], { size: .9, reach: 420, name: 'visit-fireworks' }); shells(fire, list = R.fires()); fire.U.uK.value = 2; S.show(fire.points);
      }
    },
    step(S, dt) {
      ny = newYear(S.day); const p = S.P, day = S.day, near = heard(p, X(STAGE.x), Z(STAGE.z), 45), row = program(R.PROGRAMME, day), was = ny && !S.wet ? show.step(dt, row, day, r => R.SECONDS[r.id]) : '';
      if (was === 'begin') begin(show.row.id, near); if (since !== null && (since += dt) > 60) since = null;
      const left = toMidnight(day, S.rate), word = count(left); if (word) { speak(voice, K.L(word), 1); sound('buk', near); sound('cheer', near * .3); } bubble(voice, dt);
      const up = day.h > sun.rise - .3 && day.h < sun.rise + 1 ? (day.h - sun.rise) * 60 : null;
      S.crowd.step(S.R, dt, S.wet && !ny ? 0 : share(day, sun.rise, { night: .9 }), mood(day, { left, since, up }, feel));
      if (ny) { stage(dt, near); soup(dt); }
      if ((wave -= dt) < 0) { wave = 4 + Math.random() * 4; sound('surf', .2 * heard(p, X(80), Z(5), 60)); }
    },
    offers(S, offer) { choices(offer); },
    leave() { fire = null; bowls = 0; },
  });

  const near = (x, z, r) => Math.hypot(S.P.x - x, S.P.z - z) < r;
  const dawn = s => s.alt > -1.2 && s.alt < 12 && s.az < 180 && S.P.x - at[0] > -40 && S.P.x - at[0] < 112 && Math.abs(S.P.z - at[1]) < 110;
  function choices(offer) {
    const light = dawn(sunPlace(R.LAT, R.LON, S.day)), soup = ny && R.soupOn(S.day);
    if (!light && !soup) return;
    const p = S.P, day = S.day.n, current = visitor(K);
    const here = () => S.on && current() && K.onFoot() && S.day.n === day;
    if (light) offer(p.x, p.z, .6, '🤲', '손 위에 해 얹어 찍기', () => {
      const sun = sunPlace(R.LAT, R.LON, S.day);
      if (here() && dawn(sun)) return shoot(sun, p.x - at[0], p.z - at[1], here);
    });
    if (!soup) return;
    const serving = () => here() && R.soupOn(S.day) && near(X(SERVE.x), Z(SERVE.z), 2.4);
    offer(X(SERVE.x), Z(SERVE.z), 2.4, '🥣', '새해 떡국 받기 (무료)', () => { if (serving()) return eat(serving); });
    offer(X(POT.x), Z(POT.z + 2.4), 1.6, '🥄', '가마솥 젓기', () => {
      if (!here() || !R.soupOn(S.day) || !near(X(POT.x), Z(POT.z + 2.4), 1.6)) return;
      stir = 1.6; stirred++; G().hands?.react?.('broom', { seconds: 1.5 }); sound('bubble', .6); if (stirred % 6 === 0) K.say('🥄 떡이 눌어붙지 않게 잘 저었습니다'); if (stirred === 6) S.once('stir', 10);
    });
  }
  S.direct?.(offer => {
    let count = 0;
    choices((x, z, r, ...action) => { if (near(x, z, r)) { count++; offer(...action); } });
    // A displaced soup counter still gets the normal walking guide.
    if (!count && !R.soupOn(S.day)) offer('🌅', '호미곶 해맞이 시간 보기', times);
  });
  function times() {
    let d = S.day, t = sunAt(R.LAT, R.LON, d).rise;
    if (d.h >= t) { d = dateOf(d.n + 1); t = sunAt(R.LAT, R.LON, d).rise; }
    K.say('🌅 {m}월 {d}일 호미곶 일출 예상은 {t}입니다. 해가 낮을 때 상생의 손에 맞춰 찍어 보세요', { m: d.m, d: d.d, t: clock(t) });
  }

  function begin(id, near) {
    if (id === 'midnight') { since = 0; popped = 0; K.say('🎆 새해가 밝았습니다! 호미곶 등대에 빛이 켜지고 불꽃이 오릅니다'); sound('cheer', near); sound('jing', near); if (near > .3) S.once('midnight', 50); }
    else if (id === 'tiger') K.say('🐯 해를 부르는 호미곶 범굿이 시작됩니다. 첫 해는 {t}에 뜹니다', { t: clock(sun.rise) }); else K.say('🥁 송년 공연이 시작되었습니다');
  }
  /** drummers and the tiger, the light on the tower, the shells */
  function stage(dt, near) {
    const id = show.row?.id, m = S.R, t = show.t, play = id === 'tiger' || id === 'show', k = t / BEAT, bar = k % 8;
    for (let i = 0; i < 4; i++) {
      const b = TROUPE + i * PLAYER, c = cast[i]; if (!play || (i > 1 && id === 'show' && t < 20)) { m.hide(b, PLAYER); continue; }
      if (i < 2) { c.x = STAGE.x - 1.2; c.z = STAGE.z + (i ? 1.9 : -1.9); c.yaw = -Math.PI / 2; const h = Math.abs(Math.sin(k * Math.PI)), g = Math.abs(Math.sin(k * Math.PI / 2)); c.arms[0][0] = -.75 - .5 * h; c.arms[1][0] = -.75 - .5 * g; c.arms[0][1] = .45; c.arms[1][1] = -.45; c.dip = .04 * h; c.nod[0] = .1 * h; }
      else { // the tiger goes round in a ring, crouches, rears up on the eighth beat
        const lag = i === 3 ? .85 : 0, a = (t - lag) * .42, r = 3.1 + .7 * Math.sin((t - lag) * .3), rear = Math.max(0, Math.sin(((bar - 6) / 2) * Math.PI)) * (bar > 6 ? 1 : 0); c.x = STAGE.x + 2.6 + Math.cos(a) * r; c.z = STAGE.z + Math.sin(a) * r; c.yaw = -a; const step = Math.sin(k * Math.PI);
        c.dip = i === 2 ? .2 - .2 * rear : .26; c.lean = i === 2 ? .35 - .6 * rear : .75; c.arms[0][0] = -.9 - 1.5 * rear + .4 * step; c.arms[1][0] = -.9 - 1.5 * rear - .4 * step; c.legs[0] = .5 * step; c.legs[1] = -.5 * step; c.nod[0] = -.3 + .2 * Math.sin(k * 1.7); c.nod[1] = .5 * Math.sin(k * .8); }
      c.y = voice.y - y0; posePlayer(m, b, c);
    }
    if (play && (beat -= dt) <= 0) { beat += BEAT; const n = Math.floor(k) % 8; sound(n === 0 ? 'buk' : n % 2 ? 'chae' : 'janggu', near * .8); if (n === 0) sound('kkwaenggwari', near * .5); }
    const lit = id === 'midnight' || id === 'show' ? Math.floor(t / 6) % 3 : -1, turn = Math.floor(t * 1.5) * Math.PI / 4; for (let i = 0; i < 3; i++) if (i === lit) m.put(LAMPS + i, LIGHT.x, 0, LIGHT.z, i === 1 ? 0 : turn); else m.hide(LAMPS + i);
    if (!fire) return; const on = id === 'midnight' && t < 60; fire.points.visible = on; if (!on) return; const u = t % 30; if (u < fire.U.uT.value) popped = 0; fire.U.uT.value = u;
    while (popped < list.length && list[popped][3] + list[popped][4] < u) { sound('shell', heard(S.P, X(list[popped][0]), Z(list[popped][2]), 130), .25); popped++; }
  }
  function soup(dt) {
    const on = R.soupOn(S.day), p = S.P, d = Math.hypot(p.x - X(SERVE.x), p.z - Z(SERVE.z)); stir = Math.max(0, stir - dt); const a = S.t * (stir ? 3.4 : on ? 1.1 : 0);
    S.R.put(LADLE, POT.x + Math.cos(a) * .7, S.ground(X(POT.x), Z(POT.z)) - y0 + 1.0, POT.z + Math.sin(a) * .7, -a + .9);
    if (on && d < 22) S.host('cook', { id: 'homigot-cook', age: 58, body: 'f', x: X(POT.x - 1.95), z: Z(POT.z - .6), yaw: -Math.PI / 2 }); else if (d > 30 || !on) S.dismiss('cook');
    if (on && !(Math.floor(S.t) % 5) && Math.floor(S.t) !== bowls) { bowls = Math.floor(S.t); sound('bubble', heard(p, X(POT.x), Z(POT.z), 7) * .6); }
  }
  function eat(serving) {
    return S.act(async live => {
      const A = S.person('cook'); if (A) K.keepDoing(A, 'give', { seconds: 1.5 }); await S.wait(.7); if (!live() || !serving() || !G().hands?.react?.('spoon', { seconds: 6 })) return; await S.wait(5.6); if (!live() || !serving()) return;
      K.say(S.once('soup', 30) ? '🥣 떡국 한 그릇에 나이도 한 살 더 먹었습니다. 속이 따뜻해졌어요' : '🥣 한 그릇 더! 뒤에 줄 선 사람들도 있어요');
    });
  }
  function shoot(s, dx, dz, here) {
    return S.act(async live => {
      const r = R.onHand(dx, dz, S.P.y - y0 + 1.6, s), cloudy = S.wet || G().weather?.mode === 'cloudy'; if (cloudy) return K.say('구름이 해를 가렸습니다'); if (r !== 'ok') return K.say(SAY[r], { m: Math.max(1, Math.round(Math.abs(R.aside(dx, dz, s)))) });
      G().hands?.look?.({ x: X(R.HAND.x), z: Z(R.HAND.z) }); G().hands?.react?.('photo', { seconds: 1.8 }); await S.wait(1); if (!live() || !here() || !near(X(dx), Z(dz), 1)) return; globalThis.__koopSfx?.cue?.('shutter', .5); K.say(S.once('hand', 40) ? '📸 해가 상생의 손 위에 꼭 얹혔습니다!' : '📸 오늘도 해를 손에 얹었습니다');
    });
  }
  return S.expose({ programme: show, sun: () => sun });
}
