// What the official name of a Buddhist image says about it. Shared by the free standing statues and the cliff reliefs.
//   입상 standing, 좌상 seated, 반가 one leg down, 삼존 a triad, 이불 two Buddhas, 불상군 a group, 사면 four faces, 불두 a head alone,
//   비로자나 joined fists, 약사 the medicine jar, 보살 a crowned Bodhisattva, 미륵 the Buddha to come (large country figures).
import { hash } from '../../nature/kit.js';

/** Pose of the main figure: 'standing', 'seated' or 'banga'; null where the name does not say. */
export function poseOf(name) {
  if (/반가/.test(name)) return 'banga';
  if (/(좌상|좌불|의좌)/.test(name)) return 'seated';
  if (/(입상|입불|병립|인왕|입석불)/.test(name)) return 'standing';
  return null;
}

/** How many figures and in which order: 'one', 'triad', 'pair', 'group', 'faces' or 'head'. */
export function groupOf(name) {
  if (/불두/.test(name)) return 'head';
  if (/사면/.test(name)) return 'faces';
  if (/삼존/.test(name)) return 'triad';
  if (/이불/.test(name)) return 'pair';
  if (/(상군|칠불|불상군)/.test(name)) return 'group';
  return 'one';
}

/** Gesture from the name, else the usual ones of the pose. */
export function mudraOf(name, pose, seed) {
  if (/비로자나/.test(name)) return 'fist';
  if (/약사/.test(name)) return 'jar';
  if (/공양|나한|승상/.test(name)) return 'breast';
  if (pose === 'standing') return hash(seed, 51) < .75 ? 'ease' : 'breast';
  if (/아미타/.test(name)) return 'lap';
  return hash(seed, 52) < .7 ? 'earth' : 'lap';
}

/** What the head carries: the knot of a Buddha, the crown of a Bodhisattva, a monk's bare head or hood. */
export function topOf(name, seed) {
  if (/(나한|승상)/.test(name)) return 'bald';
  if (/지장/.test(name)) return 'hood';
  if (/(보살|천인|인왕)/.test(name)) return hash(seed, 53) < .35 ? 'tall' : 'crown';
  return 'knot';
}

/** True for entries that are no stone image in the open: sutras, hanging paintings, carved wood, forts and halls that share a word with one. */
export const notOutdoors = name =>
  /(경 권|계품|계법|진경|찬과문|다라니|설법도|설법상|보살도|불적도|목불|봉수대|요지|귀부|천불상|(산성|원지|미륵전)$)/.test(name);
