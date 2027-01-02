// Jeongdongjin: the hourglass shows the real rest of the year; on the last night people wait round it, count down and it turns. Numbers: plan.js.
import * as R from './plan.js';
import { disc, yard, tree } from './build.js';
import { createSite } from '../site.js';
import { createCrowd, rows, settle } from '../crowd.js';
import { share, mood, toMidnight, createCount } from '../newyear.js';
import { createShow, program, sunAt, newYear, clock } from '../when.js';
import { VISITOR } from '../people.js';
import { sound, heard } from '../sound.js';
import { speak, bubble } from '../../../street/encounters.js';

const DISC = 0, YARD = 1, TREE = 2, CROWD = 3, FACE = -.42, BASE = R.RING.r + .75;          // FACE: yaw of the rails, along the beach
export function create(K) {
  const at = K.xz(R.LAT, R.LON), show = createShow(), count = createCount(), feel = {}, c = Math.cos(FACE), s = Math.sin(FACE), W = (u, v) => [at[0] + u * c + v * s, at[1] - u * s + v * c];
  let y0 = 0, sun = null, since = null, sway = 0, wave = 0, tied = 0, voice = null, treeAt = null;
  const S = createSite(K, {
    at, r: 45, seen: 330,
    phase: S => !!newYear(S.day),
    *build(S, T) {
      y0 = S.ground(...at); sun = sunAt(R.LAT, R.LON, S.day); const eve = newYear(S.day);
      T.lit = .3; disc(T, DISC, R.left(S.day)); T.lit = 0; yield; yard(T, YARD, { base: BASE }); yield;
      treeAt = W(-12.5, 7.5); const ty = S.ground(...treeAt); if (eve) tree(T, TREE, 0, 0, 0); yield;
      // two arcs before the disc, on the side of the land and on the side of the sea
      const L = [...rows(30, W(0, 10.5), FACE + Math.PI, { wide: 19, bend: .05 }), ...rows(18, W(0, -10.5), FACE, { wide: 17, bend: .05 })];
      const seats = settle(L.sort((a, b) => a.k - b.k), S.free, S.ground, y0); S.crowd = createCrowd(T, CROWD, seats, [at[0], y0, at[1]], { winter: S.day.m > 10 || S.day.m < 4, lit: eve ? .14 : 0 }); yield;
      S.mesh(CROWD + S.crowd.bones, at[0], y0, at[1], { reach: 34 });
      S.R.put(YARD, 0, 0, 0, FACE); if (eve) S.R.put(TREE, treeAt[0] - at[0], ty - y0, treeAt[1] - at[1]); S.R.put(DISC, 0, BASE, 0, FACE);
      S.block(...at, 2.6, 1.7, FACE, y0 + BASE * 2); voice = { x: at[0], y: y0 + 3.4, z: at[1], height: .1 };
    },
    step(S, dt) {
      const p = S.P, day = S.day, ny = newYear(day), row = program(R.PROGRAMME, day), was = show.step(dt, row?.id === 'turn' ? row : null, day, () => R.TURN + 8), near = heard(p, ...at, 30);
      if (was === 'begin') { since = 0; sound('jing', near); sound('cheer', near, .2); sound('cheer', near * .8, 2.4); K.say('⏳ 새해 첫 순간, 모래시계가 반 바퀴 돕니다'); if (near > .3) S.once('turn', 60); }
      if (since !== null && (since += dt) > 40) since = null;
      if (show.row) { const t = show.turn ? R.TURN : show.t, k = R.angle(t); S.R.put(DISC, 0, BASE, 0, FACE, 0, -k); if (t < R.TURN && (sway -= dt) < 0) { sway = .55; sound('gear', near * .7); } }
      const left = toMidnight(day, S.rate), word = count(left); if (word) { speak(voice, K.L(word), 1); sound('buk', near); sound('cheer', near * .35); } bubble(voice, dt);
      const up = ny || day.h > sun.rise - .3 ? (day.h - sun.rise) * 60 : null;
      S.crowd.step(S.R, dt, S.wet ? 0 : share(day, sun.rise, { night: 1 }), mood(day, { left, since, up }, feel));
      if (feel.film > .5 && up < .5 && (wave -= dt) < 0) { wave = 6; sound('cheer', near * .5); } else if ((wave -= dt) < 0) { wave = 5 + Math.random() * 3; sound('surf', .18 * heard(p, at[0] + 90, at[1], 70)); }
    },
    offers(S, offer) {
      offer(...W(0, 4.6), 4.2, '⏳', '남은 모래 보기', look); offer(...W(0, -4.6), 4.2, '⏳', '남은 모래 보기', look);
      if (newYear(S.day)) offer(...treeAt, 2.6, '🎀', '새해 소원 매달기', wish);
    },
  });
  function look() {
    const f = R.left(S.day), ny = newYear(S.day), days = Math.ceil(f * (S.day.y % 4 ? 365 : 366)); G().hands?.look?.({ x: at[0], z: at[1] });
    K.say(ny === 'day' ? '⏳ 모래 8톤이 새해 첫날부터 다시 흐르기 시작했습니다. 다 떨어지는 데 꼭 1년이 걸립니다' : '⏳ 올해 모래가 {p}% 남았습니다. {d}일 뒤 1월 1일 0시에 반 바퀴 돌립니다', { p: (f * 100).toFixed(1), d: days }); S.once('look', 5);
  }
  const G = K.G;
  function wish() {
    const here = () => newYear(S.day) && treeAt && Math.hypot(S.P.x - treeAt[0], S.P.z - treeAt[1]) < 2.6;
    if (!here()) return;
    return S.act(async live => {
      const ok = await G().hands.do('use_at', { x: treeAt[0], y: S.P.y + 1.55, z: treeAt[1] }, { away: 1.25, reach: .5, hold: .9 }).catch(() => false);
      if (!ok || !live() || !K.onFoot() || !here()) return;
      const text = R.WISHES[tied++ % R.WISHES.length], first = S.once('wish', 20);
      K.say('🎀 "{w}" 소원을 매달았습니다', { w: K.L(text) }); if (first) sound('chae', .2);
    });
  }
  return S.expose({ programme: show, clock, sun: () => sun });
}
