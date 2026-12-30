// The music fountain of Yedang lake beside the bridge: 96 m long, 16 m wide, jets up to 110 m, floating on the water. Show times by month and weekday from the
// Korea Tourism Organization (kto 2606199). Its place beside the bridge, 20 minutes for a show and the figures of the water are estimates.
import { createGlow, rgb } from '../visit/east/glow.js';
import { createShow, program } from '../visit/east/when.js';
import { heard, sound } from '../visit/east/sound.js';
import { onLine } from './fit.js';

const { PI, abs, cos, floor, hypot, min, sin } = Math;
const LONG = 96, WIDE = 16, HIGH = 110, JETS = 49, SECONDS = 1200, OFF = 45, SEEN = 900;
const summer = d => d.m >= 5 && d.m <= 9, season = d => d.m >= 3, rest = d => d.dow === 0 || d.dow === 6;
const show = (from, on) => ({ id: 'yedang' + from, from, to: from + SECONDS / 3600, on: d => season(d) && d.dow !== 1 && on(d) });
/** Mondays the fountain rests, from January to February it is frozen in */
export const TIMES = [
  ...[11, 14, 17].map(h => show(h, () => true)),
  show(19, d => summer(d) && rest(d)), show(20, summer), show(21, summer),
  show(18.5, d => !summer(d) && rest(d)), show(19.5, d => !summer(d)), show(20.5, d => !summer(d)),
];
const HUES = [0x7fd8ff, 0xff8ad0, 0xffe08a, 0x9affb0, 0xb79aff, 0xffffff];

/** Height of jet i of n at second t: a figure of 40 s, one after another. The great jet in the middle only rises at the end of each */
export function jetHeight(i, n, t) {
  const u = i / (n - 1) * 2 - 1, k = floor(t / 40) % 4, s = (t % 40) / 40, soft = sin(PI * s);
  if (i === (n - 1) / 2 && s > .7) return HIGH * sin(PI * (s - .7) / .3);
  return soft * [8 + 14 * (1 - u * u), 6 + 18 * abs(sin(u * 5 + t * .7)), 5 + 22 * abs(cos(u * PI + t * .35)) ** 3, 10 + 12 * ((i + floor(t * 1.5)) % 4 === 0 ? 1 : 0)][k];
}

/** The rain of visit/east/glow.js as a jet of h metres: [life in seconds, speed, brake] with the time in the air that gravity gives it */
export function throwOf(h) {
  const life = Math.max(1, 2 * Math.sqrt(2 * h / 9.8)), brake = life / (life - .625 * (1 - Math.exp(-1.6 * life)));
  const rise = -Math.log(1 - 1 / brake) / 1.6, speed = h / (rise - brake * (rise - .625 / brake));
  return [life, -speed, brake * speed];
}

export function createFountain(K, b) {
  const { THREE, G } = K, when = createShow(), PER = 36, n = JETS * PER;
  let art = null, level = 0, beat = 0;
  const middle = onLine(b, b.len * .22, OFF);
  function raise() {
    level = G().heightAt(...middle);
    art = createGlow(THREE, n, 'rain', [middle[0], level, middle[1]], { size: .9, reach: HIGH, name: 'skywalk-fountain' });
    K.show(art.points); art.points.updateMatrixWorld(); art.points.visible = true; art.U.uK.value = 1;
    for (let i = 0; i < n; i++) {
      const j = i % JETS, [x, z] = onLine({ x: 0, z: 0, yaw: b.yaw }, (j / (JETS - 1) - .5) * LONG, (j % 2 ? 1 : -1) * (j % 4 < 2 ? WIDE / 2 : 2));
      art.from.set([x, .3, z], i * 3);
      art.seed.set([(floor(i / JETS) * .61803 + j * .137) % 1, .5 + ((i * 37) % 100 / 100 - .5) * .6, .5 + ((i * 61) % 100 / 100 - .5) * .6, .5], i * 4);
    }
  }
  function lower() { if (art) K.drop(art.points); art = null; }
  /** four times a second: new heights and colours */
  function figure(t, dark) {
    const hue = rgb(HUES[floor(t / 10) % HUES.length], dark ? 1 : .5), pale = rgb(0xdfefff, dark ? .6 : .8);
    for (let j = 0; j < JETS; j++) {
      const [life, speed, brake] = throwOf(jetHeight(j, JETS, t)), top = dark ? hue : pale;
      for (let i = j; i < n; i += JETS) {
        art.to[i * 3] = life; art.to[i * 3 + 1] = speed; art.to[i * 3 + 2] = brake;
        for (let c = 0; c < 3; c++) { art.col[i * 3 + c] = top[c]; art.col2[i * 3 + c] = pale[c]; }
      }
    }
    art.touch('aTo', 'aCol', 'aCol2');
  }
  return {
    show: when,
    step(dt, day, wind) {
      const P = G().st.pos, far = hypot(P.x - middle[0], P.z - middle[1]), a = when.step(dt, wind ? null : program(TIMES, day), day, () => SECONDS);
      if (a === 'begin' && far < 500) K.say('⛲ 예당호 음악분수가 시작됩니다');
      if (!when.row || far > SEEN) return lower();
      if (!art) { raise(); beat = 0; }
      const dark = day.h > 18.5 || day.h < 6;
      if ((beat -= dt) <= 0) { beat = .25; figure(when.t, dark); if (floor(when.t * 4) % 6 === 0) sound('slosh', heard(P, ...middle, 90) * .8); }
      art.U.uT.value = when.t; art.U.uOn.value = min(1, when.t / 3, (SECONDS - when.t) / 4);
    },
    dispose: lower,
  };
}
