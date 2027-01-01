// The kinds of animals and how they move, in metres and seconds. A breed is a shape of beasts.js or small.js at some size.
// ESTIMATED: speeds, steps and how near a person may come; walks of grazing cattle and sheep are slow, a step or two every half minute.
import { BEASTS, far, near } from './beasts.js';
import { SAFARI_BEASTS, SAFARI_BREEDS, SAFARI_MOVES } from './safari/species.js';
import { OSTRICH, ZOO_BEASTS, ZOO_BREEDS, ZOO_MOVES } from '../../gardens/zoo/breeds.js';
import { farOstrich, ostrich } from '../../gardens/zoo/beasts.js';
import { ZOO_BEASTS as PEN_BEASTS, ZOO_BREEDS as PEN_BREEDS, ZOO_MOVES as PEN_MOVES, zooBirds } from './zoo/species.js';
import { boards, cat, coop, farCat, farCoop, farFowl, feed, hen, pipes, rooster } from './small.js';

/**
 * joints of the shape: neck, head and tail [y, z], hip: height the legs turn at, drop: how far it sinks when it lies
 * stride: metres of a full round of steps, speed: m/s, cycle: seconds from one walk to the next
 * notice: metres at which it looks at a person, flee: [metres, how far it steps aside], wag: 0 a slow tail, 1 a dog's
 * rise: gets up when somebody comes, peck: picks at the ground instead of grazing, pitch: how far the body leans when the head goes down
 * bend: turn of the head for each radian of the neck; below 0 it stretches out, bow: radians that the neck goes down at most
 */
const KIND = {
  joints: {}, hip: 1, drop: 0, stride: 1, speed: .5, cycle: 26, notice: 0, flee: [0, 0], wag: 0, rise: 0, peck: 0, pitch: 0, bend: -.4,
};
const SHAPES = { ...BEASTS, ...SAFARI_BEASTS, ...PEN_BEASTS, ...ZOO_BEASTS };
const beast = (name, more) => {
  const b = SHAPES[name];
  const [tail] = b.trunk;
  return {
    ...KIND, near: () => near(b), far: () => far(b), hip: b.hind.top,
    joints: { neck: b.neck.joint, head: [b.neck.poll.y, b.neck.poll.z], tail: [tail[2], tail[0]] }, ...more,
  };
};
const bird = { ...KIND, hip: .15, stride: .22, speed: .35, cycle: 9, notice: 3.4, flee: [2.4, 1.3], peck: 1, pitch: .75, bend: .5 };

export const KINDS = {
  hanwoo: beast('hanwoo', { drop: .47, stride: 1.25, speed: .6, notice: 9, flee: [2.4, .9] }),
  dairy: beast('dairy', { drop: .56, stride: 1.4, speed: .65, notice: 9, flee: [2.4, .9] }),
  horse: beast('horse', { drop: .5, stride: 1.3, speed: .75, cycle: 22, notice: 11, flee: [3, 1.1] }),
  sheep: beast('sheep', { drop: .25, stride: .75, speed: .55, cycle: 18, notice: 9, flee: [3.4, 1.4], pitch: .08 }),
  goat: beast('goat', { drop: .22, stride: .7, speed: .6, cycle: 16, notice: 10, flee: [3.2, 1.3] }),
  dog: beast('dog', { drop: .23, stride: .7, speed: .7, notice: 13, wag: 1, rise: 1, bend: .3 }),
  hen: { ...bird, near: hen, far: () => farFowl(1.02, .05), joints: { neck: [.2, .06], head: [.32, .13], tail: [.24, -.12] } },
  rooster: { ...bird, near: rooster, far: () => farFowl(1.25, .17), hip: .18, stride: .28, notice: 5, joints: { neck: [.24, .07], head: [.39, .16], tail: [.29, -.14] } },
  cat: { ...KIND, near: cat, far: farCat, hip: .19, notice: 5, joints: { neck: [.24, .01], head: [.31, .01], tail: [.02, -.1] } },
  pipes: { ...KIND, near: pipes, far: pipes },
  boards: { ...KIND, near: boards, far: boards },
  feed: { ...KIND, near: feed, far: feed },
  coop: { ...KIND, near: coop, far: farCoop },
  ostrich: { ...KIND, ...OSTRICH, near: ostrich, far: farOstrich },
  ...Object.fromEntries(Object.entries({ ...SAFARI_MOVES, ...PEN_MOVES, ...ZOO_MOVES }).map(([name, more]) => [name, beast(name, more)])),
  ...zooBirds(bird),
  runner: beast('dog', { drop: .23, stride: 1.15, speed: 2.4, cycle: 9, notice: 6, wag: 1, rise: 1, bend: .3 }), // a dog off its leash
};
export const KIND_NAMES = Object.keys(KINDS);
export const kindIndex = name => KIND_NAMES.indexOf(name);
/** Things stand still and need no more than their far shape */
export const isThing = kind => !KINDS[kind].joints.neck;

/**
 * kind, size against its shape as [smallest, largest], reach: metres from its middle to its nose or tail,
 * roam: radius of its walks. A calf is a small cow; a black cow of Jeju is lower than a Hanwoo (about 1.03 m, Wikipedia, Jeju Black);
 * racehorses of the stud farm are thoroughbreds of 1.6 m
 */
export const BREEDS = {
  hanwoo: { kind: 'hanwoo', size: [.96, 1.04], reach: 1.45, roam: 1.9 },
  calf: { kind: 'hanwoo', size: [.55, .68], reach: 1, roam: 1.5 },
  heugu: { kind: 'hanwoo', size: [.82, .88], reach: 1.25, roam: 1.9 },
  dairy: { kind: 'dairy', size: [.97, 1.03], reach: 1.6, roam: 1.9 },
  horse: { kind: 'horse', size: [.95, 1.07], reach: 1.3, roam: 2.4 },
  racer: { kind: 'horse', size: [1.3, 1.36], reach: 1.8, roam: 2.6 },
  sheep: { kind: 'sheep', size: [.93, 1.07], reach: .75, roam: 1.3 },
  goat: { kind: 'goat', size: [.9, 1.1], reach: .7, roam: 1.3 },
  hen: { kind: 'hen', size: [.93, 1.05], reach: .22, roam: .55 },
  rooster: { kind: 'rooster', size: [.96, 1.04], reach: .3, roam: .6 },
  dog: { kind: 'dog', size: [.94, 1.06], reach: .55, roam: 0 },
  cat: { kind: 'cat', size: [.95, 1.08], reach: .2, roam: 0 },
  ...SAFARI_BREEDS,
  ...ZOO_BREEDS, ...PEN_BREEDS,
  parkDog: { kind: 'runner', size: [.88, 1.08], reach: .55, roam: 2.4 },
  lapDog: { kind: 'runner', size: [.5, .6], reach: .3, roam: 1.7 },
};

/** Shoulder or back height of a breed at size 1, for tests and spacing */
export const tallOf = kind => (SHAPES[kind] ? Math.max(...SHAPES[kind].trunk.map(r => r[2])) : 0);
