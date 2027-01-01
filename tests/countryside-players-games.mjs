// The games on the pitches outside Seoul, on real pitches of every size of the tiles and on uneven ground: everybody stays on the ground of the pitch and out of
// goals, nets, posts and ramps, nobody is faster than an amateur, two never stand in one place, the act of a player meets the ball, the ball goes over the net
import assert from 'node:assert/strict';
import { sideFor } from '../public/countryside/people/crews/players/games/soccer.js';
import { homeOf } from '../public/grounds/pitches/diamond.js';
import { baseOf, moundOf } from '../public/grounds/pitches/sizes.js';
import { landOn } from './lib/country-people.mjs';
import { allPitches, checkBalls, checkNet, play, someCourts, spread, tracker, watch } from './lib/country-players.mjs';

const { abs, hypot, sign } = Math;
const all = allPitches();
/** kind: [who plays, pitches looked at, balls met in a loop at least] */
const GAMES = {
  soccer: [['club', 'kids'], 40, 9], yard: [['club', 'kids', 'soccer', 'warmUp', 'dodgeball'], 30, 0], futsal: [['club'], 25, 9], basketball: [['any'], 45, 8],
  tennis: [['club'], 40, 7], badminton: [['club'], 30, 9], volleyball: [['club'], 30, 10], beach: [['club'], 3, 10], jokgu: [['club'], 41, 11],
  gateball: [['club'], 28, 4], baseball: [['club'], 30, 9], archery: [['club'], 30, 0], skate: [['club'], 40, 0],
};
const plain = await landOn('2027-05-22', 10);
const seen = {};
for (const [kind, [who, many, least]] of Object.entries(GAMES)) {
  const items = all.filter(i => i.pitch.kind === kind && (kind !== 'yard' || i.pitch.lineLong >= 27));
  let games = 0;
  let empty = 0;
  for (const [n, item] of spread(items, many).entries()) {
    for (const w of who) {
      for (const [i, court] of someCourts(item.pitch).entries()) {
        const p = item.pitch;
        const name = `${kind} ${p.long} x ${p.wide} m, ${w}`;
        const g = play(item, court, w, n * 77 + i, n % 2 ? 141 : 20, plain);
        const people = g.cast.filter(a => !a.small);
        if (!people.length) { empty++; continue; }
        games++;
        watch(item, g, plain, { name });
        const met = checkBalls(g, plain, name);
        if (w !== 'warmUp') assert(met >= least, `${name}: the ball is met ${met} times`);
        if (court && !court.hoop && kind !== 'gateball') assert(checkNet(g, court, kind, name) >= 3, `${name}: the ball stays on one side`);
        shape(kind, g, item, court, w, name);
      }
    }
  }
  assert(games > 0 && empty <= games * .15, `${kind}: ${games} games, ${empty} without room`);
  seen[kind] = games;
}

/** It looks like the game it is */
function shape(kind, { scene, spot, cast }, item, court, who, name) {
  const p = item.pitch;
  const { people } = scene;
  const place = (a, k) => a.at[k];
  if (scene.people.some(a => a.role === 'keeper') || kind === 'soccer' && who === 'club') {
    const n = sideFor(p.lineLong);
    for (const side of [0, 1]) assert.equal(people.filter(a => a.side === side).length, n === 11 ? 11 : n === 8 ? 8 : n === 5 ? 5 : 3, name);
    const keepers = people.filter(a => a.role === 'keeper');
    assert.equal(keepers.length, 2);
    for (const [i, a] of keepers.entries()) for (let k = 0; k < 12; k++) assert(sign(a.at[k][0]) === (i ? 1 : -1) && abs(a.at[k][0]) > p.lineLong * .38 && abs(a.at[k][1]) < p.lineWide * .2, `${name}: the keeper leaves the goal`);
    // the sides are told apart, everyone on the field looks to the ball
    const dress = [0, 1].map(s => new Set(cast.filter((_, i) => people[i]?.side === s && people[i].role !== 'keeper').map(a => a.dress)));
    assert(![...dress[0]].some(d => dress[1].has(d)), name);
  }
  if (kind === 'basketball' && people.length > 1) {
    assert.equal(people.length, 6);
    const ring = court.hoop.way * (court.hoop.c.long / 2 - 1.575 * Math.max(.6, court.hoop.c.wide / 15));
    // a defender is nearer to the basket than his man
    let nearer = 0;
    for (let k = 0; k < 12; k++) for (let i = 0; i < 3; i++) if (hypot(place(people[i + 3], k)[0] - ring, place(people[i + 3], k)[1]) < hypot(place(people[i], k)[0] - ring, place(people[i], k)[1])) nearer++;
    assert(nearer >= 26, `${name}: ${nearer} of 36`);
    const ball = tracker(cast.find(a => a.small))(6 * scene.beat + .001);
    const [x, z] = spot.at(ring, 0);
    assert(hypot(ball.x - x, ball.z - z) < .1 && abs(ball.y - spot.y(ring, 0) - 3.1) < .1, `${name}: the shot goes through the ring`);
  }
  if (['tennis', 'badminton', 'jokgu', 'volleyball', 'beach'].includes(kind)) {
    const each = { tennis: people.length / 2, badminton: 2, jokgu: 4, volleyball: 6, beach: 2 }[kind];
    for (const side of [0, 1]) {
      const own = people.filter(a => a.side === side);
      assert.equal(own.length, each, name);
      for (const a of own) for (let k = 0; k < 12; k++) assert(sign(a.at[k][0]) === (side ? 1 : -1) && abs(a.at[k][0]) > .5, `${name}: over the net`);
      // and they look to the other side of the net
      for (const a of own) for (let k = 0; k < 10; k++) if (a.act[k].endsWith('Ready') && abs(scene.balls[0].at[k][0]) < court.long / 2 && sign(scene.balls[0].at[k][0]) !== sign(a.at[k][0])) assert(Math.sin(a.yaw[k]) * (side ? -1 : 1) > 0, `${name}: turns the back to the net`);
    }
  }
  if (kind === 'baseball') {
    assert.equal(people.length, 10);
    const [, home] = homeOf(p);
    const base = baseOf(p.radius);
    assert(abs(hypot(people[0].at[0][0], people[0].at[0][1] - home) - moundOf(base)) < .5, `${name}: the pitcher is on the mound`);
    for (const [i, a] of people.entries()) for (const q of a.at) assert(i === 1 || i === 4 || abs(q[0]) <= home - q[1] + 3, `${name}: ${i} stands in foul ground`);
    // the bat is where the pitch is
    const [one, two] = cast.filter(a => a.small).map(tracker);
    const t = 6 * scene.beat + .3 * scene.beat;
    assert(hypot(one(t - .001).x - two(t + .001).x, one(t - .001).z - two(t + .001).z) < .4, `${name}: the hit begins where the pitch ends`);
  }
}
console.log('[OK] games on pitches', JSON.stringify(seen));
