// Monks' stupas (seungtap, budo). Three real forms: the octagonal hall type of Silla and early Goryeo (parts/stupa-hall.js), the stone bell
// and the round jar or ball type of later Goryeo and Joseon (parts/stupa-round.js).
// Documented: the names. Known by name: the forms in KNOWN (two tiered square base of Doui's stupa at Jinjeonsa, bell of Naong at Silleuksa
// on its broad platform, railing round Muhak's stupa at Hoeamsa and so on). Everything else is typical: great monks' towers mostly get the
// hall type, plain budo the bell or the jar, picked by a hash of the place. Sizes and ornament are estimates.
import { hash, mix } from '../../nature/kit.js';
import { DARK, GRANITE, PALE } from '../stone.js';
import { hall } from '../parts/stupa-hall.js';
import { bell, jar } from '../parts/stupa-round.js';
const { abs, max } = Math;

// first match wins
const KNOWN = [
  [/도의선사/, { form: 'hall', base: 'square' }],
  [/보제존자석종/, { form: 'bell', wide: true, k: 1.1 }],
  [/무학대사/, { form: 'jar', ball: 1, rail: true, k: 1.08 }],
  [/지공선사/, { form: 'jar', ball: 1, k: 1.15 }],
  [/백양사 소요대사|사명대사|사나사/, { form: 'bell' }],
  [/석종/, { form: 'bell' }],
  [/원구형|존자암/, { form: 'jar', ball: 1 }],
  [/원종대사탑/, { form: 'hall', base: 'dragon', rich: true }],
  [/사자 주악/, { form: 'hall', base: 'lions', rich: true }],
  [/연화 운룡|굴산사|선림원/, { form: 'hall', base: 'dragon' }],
  [/연곡사|봉암사 (지증|정진)|법인국사|통일대사|증각대사|낭원대사|서산대사/, { form: 'hall', rich: true }],
  [/팔각원당|보림사|망해사|하동 쌍계사|보감국사|갑사|실상사|영국사|선암사|보천사|용암사|김시습|자진국사/, { form: 'hall' }],
];
const BASES = ['lions', 'clouds', 'dragon'];

/** What the name and the place say: form, sides, how many stand together. */
export function plan(name = '', seed = 0) {
  const count = /[탑도]군/.test(name) ? 5 : /2기/.test(name) ? 2 : 1, sides = /육각/.test(name) ? 6 : 8;
  if (count > 1) return { count, sides, form: 'group' };
  const known = KNOWN.find(([sign]) => sign.test(name))?.[1], h = hash(seed, 21), great = /(대사|국사|선사)탑/.test(name) ? .75 : /승탑/.test(name) ? .5 : .15;
  const form = sides === 6 || h < great ? 'hall' : h < great + (1 - great) * .55 ? 'bell' : 'jar';
  return { count, sides, form, base: BASES[Math.floor(hash(seed, 22) * 3)], ball: hash(seed, 23), k: .85 + .25 * hash(seed, 24), ...known };
}

const PLACES = { 2: [[-.75, 0], [.75, .1]], 5: [[-1.25, .35], [0, .5], [1.25, .3], [-.68, -.85], [.7, -.9]] };

export const foot = ({ name, seed }) => {
  const p = plan(name, seed);
  return p.count > 2 ? [3.6, 3] : p.count > 1 ? [2.8, 1.5] : p.wide ? [3.5, 4] : p.rail ? [3.3, 3.3] : p.form === 'hall' ? [2.2 * p.k, 2.2 * p.k] : [1.4, 1.4];
};

export function* make({ far, near, out, at, seed, name }) {
  const p = plan(name, seed), col = [GRANITE, GRANITE, PALE, mix(GRANITE, DARK, .6)][Math.floor(hash(seed, 25) * 4)];
  if (p.form === 'group') return yield* group({ far, near, out, at, seed, col, p });
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  const o = { ...p, y: max(0, at.ground(0, 0) - .1), col, seed, seat: p.wide || hash(seed, 26) < .6, nipples: !p.wide && hash(seed, 27) < .35 };
  const top = p.form === 'bell' ? bell(far, near, o) : yield* (p.form === 'jar' ? jar : hall)(far, near, o);
  out.solid(at.x, at.z, p.wide || p.rail ? 1.6 * p.k : p.form === 'hall' ? 1.05 * p.k : .7 * p.k, at.y + top);
}

// A stupa field: small bells and jars side by side, the tallest in the middle of the front row.
function* group({ far, near, out, at, seed, col, p }) {
  for (const [i, [u, v]] of PLACES[p.count].entries()) {
    const [x, z] = at.at(u, v), s = seed + i * 17, k = .92 - .16 * abs(u) + .1 * hash(s, 28), y = at.y + at.ground(u, v), o = { y: -.06, k: k * .82, col, seed: s, sides: hash(s, 29) < .3 ? 6 : 8 };
    const turn = at.yaw + (hash(s, 30) - .5) * .16;
    far.at(x, y, z, turn); near.at(x, y, z, turn);
    const top = (i + seed) % 2 ? bell(far, near, { ...o, seat: i < 3, plain: true }) : yield* jar(far, near, { ...o, ball: hash(s, 34), plain: true });
    out.solid(x, z, .62 * k, y + top);
    yield;
  }
}
