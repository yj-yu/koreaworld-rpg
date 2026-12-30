// Baseball on the diamond of public/grounds/pitches/diamond.js: nine in the field, a batter, one who waits to bat, the umpire behind the catcher.
//   A loop is three pitches: two that the catcher takes and throws back, and one that is hit to second base and thrown to first. Times: a pitch of an amateur is
//   some 90 km/h, .72 s from the hand to the plate; the hit is on the ground for 1.4 s, the throws take one second. ESTIMATED: where the fielders stand.
// The plate lies at v = home and the field towards -v; right is towards +u, seen from the plate.
import { pathOf } from '../../../sport/play.js';
import { beats, meet, sideOn, stand, toward } from '../script.js';

const { PI, SQRT1_2 } = Math;
export const BEAT = 2.4;
const HIT = .3 * BEAT;    // seconds from the hand of the pitcher to the plate: PATH.quick
const THROW = .6 * BEAT;  // before a throw that comes in on the beat: PATH.late
const OUTWARD = PI;       // from the plate to the field

/** Fielders in shares of the distance between the bases: [across, away from the plate] */
const FIELD = { short: [-.36, 1.22], third: [-.66, .84], left: [-1.05, 2.05], centre: [0, 2.5], right: [1.05, 2.05] };

export function baseball({ home, base, mound }) {
  const q = base * SQRT1_2;
  const at = ([a, b]) => [a * base, home - b * base];
  const plate = [0, home];
  const pitcher = [0, home - mound + .3];
  const catcher = [0, home + 1.35];
  const second = [.3 * base, home - 1.3 * base];
  const first = [q - .4, home - q - .3];
  const fixed = p => beats(() => p);
  const looks = p => beats(() => toward(p, plate));

  const pitching = beats(k => ({ 0: 'pitch', 3: 'pitch', 6: 'pitch', 2: 'gloveCatch', 5: 'gloveCatch', 10: 'gloveCatch' })[k] || 'fielding');
  const strike = toward(catcher, pitcher);
  // the bat meets the ball over the front of the plate; a right-handed batter stands on the side of third base with the left shoulder to the pitcher
  const face = PI / 2;
  const contact = [0, home - .1];
  const box = stand(contact, face, 'batting');
  const grounder = meet(second, OUTWARD + PI, 'scoop');
  const relay = toward(second, first);
  const people = [
    { role: 'pitcher', at: fixed(pitcher), yaw: beats(k => (k === 10 ? toward(pitcher, first) : 0)), act: pitching, cycle: 2 },
    { role: 'pitcher', at: fixed(catcher), yaw: beats(() => strike), act: beats(k => (k === 1 || k === 4 ? 'hurl' : 'crouch')), delay: THROW, cycle: 1.5 },
    { role: 'pitcher', at: fixed(first), yaw: beats(k => (k === 8 ? toward(first, second) : k === 9 ? toward(first, pitcher) : toward(first, plate))), act: beats(k => (k === 8 ? 'gloveCatch' : k === 9 ? 'hurl' : 'fielding')), delay: HIT, cycle: 1.5 },
    { role: 'pitcher', at: fixed(second), yaw: beats(k => (k === 8 ? relay : toward(second, plate))), act: beats(k => (k === 7 ? 'scoop' : k === 8 ? 'hurl' : 'fielding')), delay: HIT + THROW - BEAT, cycle: 1.5 },
    { role: 'batter', at: fixed(box), yaw: beats(() => face), act: beats(k => (k === 6 ? 'batting' : 'awaiting')), delay: HIT, cycle: 1.3 },
    ...Object.values(FIELD).map(p => ({ role: 'pitcher', at: beats(k => at([p[0] + (k > 6 && k < 9 ? (.3 - p[0]) * .08 : 0), p[1]])), yaw: looks(at(p)), act: beats(() => 'fielding'), cycle: 2 })),
  ];
  const release = meet(pitcher, 0, 'pitch');
  const mitt = meet(catcher, strike, 'crouch');
  const glove = k => meet(pitcher, k === 10 ? toward(pitcher, first) : 0, 'gloveCatch');
  const rest = glove(0);
  const over = [...contact, .95];
  // the first ball is pitched; the second takes over at the bat and comes back by way of first base
  const one = [
    [release, 'quick'], [mitt, 'late'], [rest, 'carry'], [release, 'quick'], [mitt, 'late'], [rest, 'carry'], [release, 'flash'],
    [over, 'gone'], [over, 'gone'], [rest, 'gone'], [glove(10), 'carry'], [rest, 'carry'],
  ];
  const gone = [over, 'gone'];
  const two = [
    ...Array(6).fill(gone), [over, 'swift'], [grounder, 'late'], [meet(first, toward(first, second), 'gloveCatch'), 'carry'], [meet(first, toward(first, pitcher), 'hurl'), 'swift'], [glove(10), 'gone'], gone,
  ];
  const ball = (keys, delay) => ({ name: 'baseball', at: keys.map(p => p[0]), path: keys.map(p => pathOf(p[1])), delay });
  const still = [
    { role: 'umpire', u: catcher[0] + .25, v: catcher[1] + 1, yaw: strike },
    { role: 'batter', u: 5.5, v: home - 1.2, yaw: sideOn(-PI / 2) },
  ];
  return { beat: BEAT, people, balls: [ball(one, 0), ball(two, HIT)], still };
}
