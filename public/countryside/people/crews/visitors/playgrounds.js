// Children in the playgrounds of public/grounds/playgrounds, and the parents and grandparents who sit by. They are on the pieces the module has built there; a swing with a child
// on it is drawn here, for it moves, and left out there (play.riding).
// ESTIMATED: the share of playgrounds with children on a good afternoon, how many they are, one parent or grandparent for two children. Villages hardly have children.
import { hash } from '../../../../nature/kit.js';
import { store } from '../../../../grounds/playgrounds/real.js';
import { frame } from '../../../field/ground.js';
import { person } from '../../tasks.js';
import { wearOn } from '../../visitors/dress.js';
import { playing, recess } from '../../visitors/hours.js';
import { LAID, once, planAt, seated } from './place.js';
import { BENCHES, placesOn } from './play-places.js';
import { wayIn } from './play-ways.js';
import { onBench } from './seats.js';

const { cos, floor, hypot, PI, sin } = Math;
const SHARE = { estate: .6, park: .55, school: .35, village: .06 };
const MOST = { estate: 5, park: 6, school: 5, village: 2 };
const BEHIND = 1.45; // metres from the beam to the one who pushes
const GAP = .55;     // metres between two of them

const inOrder = (list, seed, day) => list.map((p, i) => [hash(seed + i, day, 221), p]).sort((a, b) => a[0] - b[0]).map(([, p]) => p);

/** All places on the pieces that stand, those that go together as one */
function placesOf(play) {
  return play.pieces.flatMap((p, i) => {
    if (p.absent) return [];
    const list = placesOn(p.name, play.seed + i).map(q => ({ ...q, p, i }));
    return list[0]?.pair ? [list] : list.map(q => [q]);
  });
}

/** Children on the pieces, `left` of them. Answers which seats of the swings move */
function* onPieces(play, f, put, env, day, left, daily) {
  const riding = {};
  const wear = wearOn('kid', day);
  for (const group of inOrder(placesOf(play), play.seed, day)) {
    if (left < group.length) continue;
    for (const { role, u, v, turn, top, need, side, more, onSand, p, i } of group) {
      if (side && play.mine?.[i] & side) continue; // the player is on it
      const at = f.at(p.u, p.v);
      const g = frame(...at, f.yaw + p.q * PI / 2);
      const place = g.at(u, v);
      const seed = play.seed + 31 * i + floor(8 * u);
      const y = env.H(...(onSand ? place : at)) + LAID + top;
      put(seated(role, place, y, need, g.yaw + turn, seed, { ...more, wear }));
      left--;
      if (side) {
        riding[i] = (riding[i] || 0) | side;
        // with the same seed they keep time
        if (daily(9 + i) < .4) {
          const back = g.at(u, v - BEHIND);
          put(person('pushing', { x: back[0], z: back[1], y: env.H(...back) + LAID }, g.yaw, seed, { wear: wearOn('woman', day) }));
        }
      }
      yield;
    }
  }
  return riding;
}

/** On the benches, with their faces to the middle of the playground */
function* watching(play, f, put, env, day, left, daily) {
  const benches = play.pieces.map((p, i) => ({ p, i, ...BENCHES[p.name] })).filter(b => b.wide && !b.p.absent);
  for (const { p, i, wide, top, rows } of inOrder(benches, play.seed + 7, day)) {
    if (left <= 0) return;
    const at = f.at(p.u, p.v);
    const turned = p.q * PI / 2;
    const g = frame(...at, f.yaw + turned);
    const v = rows[floor(daily(40 + i) * rows.length)];
    // out of the bench to the side the middle lies on, from under a pergola always inwards
    const inwards = v ? -v : -(p.u * sin(turned) + p.v * cos(turned));
    const seat = { v, wide, top: env.H(...at) + LAID + top, turn: inwards < 0 ? PI : 0, most: Math.min(left, 2), parents: true };
    for (const a of onBench(g, seat, day, play.seed + 101 * i, daily(41 + i))) {
      put(a);
      left--;
    }
    yield;
  }
}

function* visitors(play, put, env, { day }, { daily }) {
  const f = frame(play.x, play.z, play.yaw);
  const here = [];
  const add = a => { if (here.every(b => hypot(a.x - b.x, a.z - b.z) >= GAP)) { here.push(a); put(a); } };
  const kids = 1 + floor(daily(2) * MOST[play.setting]);
  const runners = kids > 2 ? 1 + floor(daily(3) * 1.6) : 0;
  const riding = yield* onPieces(play, f, a => { here.push(a); put(a); }, env, day, kids - runners, daily);
  for (let k = 0; k < runners; k++) {
    const long = 1.6 + 1.2 * daily(4 + k);
    const way = wayIn(play, f, env, long, n => daily(60 * k + n));
    yield;
    if (way) add(person('runner', { ...way.at, y: way.at.y + LAID }, way.yaw, play.seed + 5 + k, { way: long, speed: 1.7, wear: wearOn('kid', day) }));
  }
  yield* watching(play, f, add, env, day, 1 + floor(kids / 2), daily);
  if (daily(6) < .15) {
    const way = wayIn(play, f, env, 2, n => daily(300 + n));
    if (way) add(person('mother', { ...way.at, y: way.at.y + LAID }, way.yaw, play.seed + 9, { way: 2, speed: .6, wear: wearOn('woman', day) }));
  }
  play.riding = riding;
}

/** In a school yard there are children in the long break as well */
const plansOf = once(play => {
  play.k ||= `${Math.round(play.x)},${Math.round(play.z)}`;
  const share = (clock, sun) => (play.setting === 'school' && recess(clock, sun) ? .8 : SHARE[play.setting] * playing(clock, sun));
  return [{ ...planAt(play, 'play', play.r, share, (put, env, clock, draws) => visitors(play, put, env, clock, draws)), left() { play.riding = null; } }];
});

export const inPlaygrounds = (x, z, r) => store.near(x, z, r).flatMap(plansOf);
