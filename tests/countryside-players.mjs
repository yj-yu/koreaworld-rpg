// Who plays when outside Seoul: hours, seasons, weather and floodlights, weeks that the survey allows; laps in the lanes, golfers on tees, greens and in bays;
// and the crews as they run in the game: budget, nobody written in a frame, nobody who comes or goes before the player
import assert from 'node:assert/strict';
import { sunAt } from '../public/countryside/animals/calendar.js';
import { clockOf, on } from '../public/countryside/people/calendar.js';
import { PLAYED, TRACK_HOURS, WEEKLY, gamesOf, lessonsOf, onCourse, onRange, onTrack, open } from '../public/countryside/people/crews/players/calendar.js';
import { onCourses } from '../public/countryside/people/crews/players/courses.js';
import { laps } from '../public/countryside/people/crews/players/games/laps.js';
import { plansOf } from '../public/countryside/people/crews/players/pitches.js';
import { givesWay, sizeOf } from '../public/countryside/people/crews/players/places.js';
import { FOOT, TOOL } from '../public/countryside/people/body.js';
import { shapeOf } from '../public/countryside/people/figures.js';
import { runner } from '../public/countryside/people/sport/cast.js';
import { LAP_HEIGHTS, lapAt } from '../public/countryside/people/sport/play.js';
import { MOST, SEEN, choose, fill } from '../public/countryside/people/slots.js';
import { store as courses } from '../public/grounds/golf/real.js';
import { store as pitches } from '../public/grounds/pitches/real.js';
import { LANE } from '../public/grounds/pitches/sizes.js';
import { hash } from '../public/nature/kit.js';
import { FARAWAY, groundsFromFiles, landOn, pass, posed, world } from './lib/country-people.mjs';
import { allGolf, allPitches, spread, tracker } from './lib/country-players.mjs';

groundsFromFiles();

const { abs, floor, hypot, max, min } = Math;
const at = (when, hour, mode = 'clear') => clockOf({ hour, weather: { mode } }, Date.parse(when + 'T12:00:00+09:00'));
const sunOf = c => sunAt(40000, 200000, c.day);
const dayOf = d => new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10);
const [SATURDAY, WEDNESDAY, JULY, JANUARY] = ['2027-05-22', '2027-05-26', '2027-07-28', '2027-01-13'];

// ---- hours and seasons ----

const share = (kind, when, from, to, more = {}) => {
  let n = 0;
  for (let k = 0; k < 400; k++) if (gamesOf(kind, at(when, 10), { lit: true, size: 1, draw: i => hash(k, i, 3), ...more }).some(g => g.from < to && g.to > from)) n++;
  return n / 400;
};
assert(share('soccer', SATURDAY, 7.5, 9) > .4 && share('soccer', WEDNESDAY, 7.5, 9) === 0, 'morning clubs play at the weekend');
assert(share('soccer', WEDNESDAY, 19.5, 21) > .4 && share('soccer', WEDNESDAY, 19.5, 21, { lit: false }) === 0, 'evening games need floodlights');
assert(share('tennis', WEDNESDAY, 6.5, 8) > .3 && share('jokgu', SATURDAY, 7.5, 9) > .4 && share('gateball', WEDNESDAY, 9, 11) > .4);
assert(share('soccer', SATURDAY, 7, 19, { size: 0 }) < .65 * share('soccer', SATURDAY, 7, 19), 'fewer games in the country');
assert(share('baseball', '2027-01-16', 0, 24) === 0 && share('baseball', SATURDAY, 8, 16) > .6 && share('badminton', JANUARY, 0, 24) === 0 && share('beach', SATURDAY, 0, 24) === 0);
assert(share('soccer', '2027-01-16', 7, 19) < .7 * share('soccer', SATURDAY, 7, 19), 'winter');
const free = { size: 1, draw: () => .01 };
assert(lessonsOf(at(WEDNESDAY, 10), free).length === 6 && !lessonsOf(at(SATURDAY, 10), free).length && !lessonsOf(at('2027-08-04', 10), free).length && !lessonsOf(at('2027-05-05', 10), free).length, 'lessons on school days only');
assert(lessonsOf(at(WEDNESDAY, 10), free).every(l => l.from >= 9 && l.to < 15.2 && !(l.from < 13 && l.to > 12.3)), 'and not in the lunch hour');
for (const mode of ['rain', 'snow', 'storm']) assert(!open(at(SATURDAY, 10, mode), sunOf(at(SATURDAY, 10)), true) && !onCourse(at(SATURDAY, 10, mode), sunOf(at(SATURDAY, 10))), mode);
for (const when of ['2027-02-07', '2027-09-15']) assert(!open(at(when, 10), sunOf(at(when, 10)), true) && !onRange(at(when, 18)), `${when} is a great festival`);
for (let d = 0; d < 365; d += 7) {
  for (let hour = 0; hour < 24; hour += .5) {
    const c = at(dayOf(d), hour);
    const sun = sunOf(c);
    if (hour < sun.rise - .3 || hour > sun.set + .3) assert(!open(c, sun, false) && !onCourse(c, sun), `${dayOf(d)} ${hour} h: in the dark`);
    if (hour >= 22 || hour < 5) assert(!open(c, sun, true) && !onRange(c), `${dayOf(d)} ${hour} h: at night`);
    assert(onCourse(c, sun) < .6 && onRange(c) <= .6);
  }
}
assert(!open(at(JULY, 14), sunOf(at(JULY, 14)), true) && open(at(JULY, 18), sunOf(at(JULY, 18)), false), 'nobody in the heat of the day');
assert(!open(at(JANUARY, 8.5), sunOf(at(JANUARY, 8.5)), false) && open(at(JANUARY, 11), sunOf(at(JANUARY, 11)), false));
{
  // a week of games stays within what the survey leaves for the pitches, and is not next to nothing
  for (const kind of ['soccer', 'tennis']) {
    let n = 0;
    const weeks = 52;
    for (let d = 0; d < weeks * 7; d++) for (let k = 0; k < 6; k++) n += gamesOf(kind, at(dayOf(d), 10), { lit: k < 1, size: [0, .6, 1][k % 3], draw: i => hash(k * 999 + d, i, 5) }).length / 6;
    assert(n / weeks < WEEKLY[kind] && n / weeks > WEEKLY[kind] * .1, `${kind}: ${(n / weeks).toFixed(1)} a week, the survey allows ${WEEKLY[kind].toFixed(1)}`);
  }
  for (const part of TRACK_HOURS.keys()) {
    const { walkers, runners } = onTrack(part, at(SATURDAY, 10), { size: 1, draw: () => .5 });
    assert(walkers >= runners && walkers + runners <= 16);
  }
  const rural = onTrack(1, at(JANUARY, 10), { size: 0, draw: () => .5 });
  assert(rural.walkers + rural.runners <= 1, 'a village track on a winter morning is all but empty');
}

// ---- laps ----

const all = allPitches();
{
  const env = await landOn(SATURDAY, 19);
  const tracks = all.filter(i => i.pitch.kind === 'track');
  for (const item of spread(tracks, 25)) {
    const p = item.pitch;
    for (const a of laps({ ...p, seed: 7, walkers: 7, runners: 5, cold: false })) assert(a.r > p.radius && a.r < p.radius + p.lanes * LANE && a.from >= 0 && a.from < 1.2, `${p.lap} m: off the lanes`);
    const plan = plansOf(item, at(SATURDAY, 19), 1)[3];
    const cast = [];
    for (const _ of plan.place(a => cast.push(a), env, at(SATURDAY, 19)));
    assert(cast.length >= 3, `${cast.length} on a track in the evening`);
    for (const a of cast.slice(0, 4)) {
      const f = tracker(a);
      let before = null;
      for (let t = 3; t < 400; t += 7.3) {
        const q = f(t);
        const [x, z] = lapAt(a, t);
        assert(hypot(q.x - x, q.z - z) < .02, 'script and shader agree');
        assert(abs(q.y - env.H(x, z) - .07) < .1, `${(q.y - env.H(x, z)).toFixed(2)} m over the track`);
        // against the clock: to the left of the way lies the middle
        const [mx, mz] = [p.x - q.x, p.z - q.z];
        assert(Math.cos(q.yaw) * mx - Math.sin(q.yaw) * mz > 0, 'the inside is at the left hand');
        const n = f(t + .1);
        assert(abs(hypot(n.x - q.x, n.z - q.z) / .1 - a.speed) < .1 * a.speed, 'goes as fast as told');
        before = q;
      }
      assert(before);
    }
  }
}
{
  // the foot that carries stands still; between two steps a runner is off the ground, a walker never
  for (const [role, speed, stride, flies] of [['jogger', 2.8, 1.9, true], ['walker', 1.4, 1.25, false]]) {
    const a = runner(role, { x: 0, z: 0, yaw: .3, straight: 84 }, 40, new Array(LAP_HEIGHTS).fill(0), .05, speed, stride);
    const f = posed(a);
    const soles = shapeOf(a.figure, true).filter(c => floor(c.part) >= FOOT && c.part < TOOL && c.p[1] === 0);
    let [held, aloft, slides, high] = [0, 0, 0, 0];
    for (let t = 0; t < 8; t += .02) {
      const P = soles.map(c => [f(c, t, ...FARAWAY).p, f(c, t + .02, ...FARAWAY).p]);
      const low = min(...P.map(([p]) => p[1]));
      assert(low > -.03, `${role}: a foot in the ground`);
      high = max(high, low);
      if (low > .015) { aloft++; continue; }
      const down = P.filter(([p]) => p[1] < low + .012);
      if (min(...down.map(([p, q]) => hypot(p[0] - q[0], p[2] - q[2]) / .02)) > .2 * speed) slides++; // it comes down or leaves just now
      held++;
    }
    assert(slides < .2 * held, `${role}: feet slide in ${slides} of ${held} moments`);
    assert(flies ? aloft > .1 * held && high < .15 : aloft === 0, `${role}: off the ground in ${aloft} of ${held + aloft} moments, up to ${high.toFixed(2)} m`);
  }
}

// ---- places ----

{
  const field = { kind: 'yard', x: 0, z: 0, yaw: 0, long: 80, wide: 50, r: 47, raised: false };
  const court = { ...field, kind: 'basketball', x: 25, long: 28, wide: 15, r: 16, raised: true };
  assert(givesWay(field, [field, court]) && !givesWay(court, [field, court]), 'nobody plays soccer across a court');
  assert(!givesWay({ ...field, kind: 'track' }, [court]) && !givesWay(field, [field, { ...court, x: 300 }]));
  // no two games of one day lie on each other
  const cells = new Map();
  for (const i of all) { const k = floor(i.x / 400) + ',' + floor(i.z / 400); cells.set(k, [...(cells.get(k) || []), i.pitch]); }
  let clash = 0;
  for (const list of cells.values()) for (const p of list) if (p.kind !== 'track' && p.kind !== 'plain') {
    for (const q of list) if (q !== p && q.kind !== 'track' && q.kind !== 'plain' && !givesWay(p, list) && !givesWay(q, list) && hypot(p.x - q.x, p.z - q.z) < min(p.wide, q.wide) * .4) clash++;
  }
  assert.equal(clash, 0, `${clash} games on top of each other`);
  const env = await landOn(SATURDAY, 10);
  sizeOf(env, all[0].x, all[0].z);
  const kinds = new Set();
  for (let i = 0; i < all.length && kinds.size < 3; i += 211) {
    sizeOf(env, all[i].x, all[i].z);
    await new Promise(r => setTimeout(r, 3));
    kinds.add(sizeOf(env, all[i].x, all[i].z));
  }
  assert(kinds.size >= 3, 'cities, towns and the country are told apart');
}

// ---- golf ----

{
  const golf = allGolf();
  const env = await landOn(SATURDAY, 10);
  const near = courses.near;
  const pick = (kind, n) => { const list = golf.filter(s => s.kind === kind && (kind !== 'tee' || s.half && s.colour === 1)); return list.filter((_, i) => i % Math.ceil(list.length / n) === 0); };
  let [carts, inBays, close] = [0, 0, 0];
  for (const site of [...pick('tee', 40), ...pick('green', 40), ...pick('bays', 14)]) {
    courses.near = () => [site];
    const plans = onCourses(env)(site.x, site.z, SEEN);
    const clock = at(SATURDAY, 19);
    const cast = [];
    for (const plan of plans) if (site.kind !== 'bays' || plan.state(clock)) for (const _ of plan.place(a => cast.push(a), env, clock));
    const golfers = cast.filter(a => a.role === 'golfer');
    if (site.kind === 'bays') {
      inBays += golfers.length;
      for (const a of golfers) assert(hypot(a.x - site.x, a.z - site.z) < site.r, 'in the hall');
      continue;
    }
    assert(golfers.length === 4 && cast.some(a => a.role === 'caddie'), `${site.k}: ${golfers.length} golfers`);
    carts += cast.some(a => a.role === 'cart');
    const ball = tracker(cast.find(a => a.small));
    for (const [j, a] of golfers.entries()) {
      const t = (1 + 3 * j) * a.speed + .001;
      const q = tracker(a)(t);
      const b = ball(t);
      assert(abs(q.y - env.H(q.x, q.z) - (site.kind === 'tee' ? .22 : .07)) < .08 || site.kind === 'tee' && abs(q.y - env.H(q.x, q.z)) < .08, `${site.k}: ${(q.y - env.H(q.x, q.z)).toFixed(2)} m over the ground`);
      // stands beside the ball, the left shoulder to where it goes
      const left = Math.cos(q.yaw) * (b.x - q.x) - Math.sin(q.yaw) * (b.z - q.z);
      assert(abs(hypot(b.x - q.x, b.z - q.z) - .85) < .15 && abs(left) < .2);
      const n = ball(t + a.speed * .5);
      const [dx, dz] = [n.x - b.x, n.z - b.z];
      assert((Math.cos(q.yaw) * dx - Math.sin(q.yaw) * dz) / hypot(dx, dz) > .97, `${site.k}: the ball goes elsewhere`);
      if (site.kind === 'green') { const [u, v] = site.pin; const end = ball(t + a.speed * .9); assert(hypot(end.x - site.x - u, end.z - site.z - v) < .1, 'into the hole'); }
      const way = tracker(a);
      for (const o of golfers.slice(0, j)) {
        const other = tracker(o);
        for (let t = 0; t < 12 * a.speed; t += 1.1) if (hypot(way(t).x - other(t).x, way(t).z - other(t).z) < .4) close++;
      }
    }
  }
  assert(carts > 20, `${carts} carts`);
  assert(inBays > 40, `${inBays} in the bays of 14 halls`);
  assert(close < 12, `${close} times two golfers in one place`);
  courses.near = near;
}

// ---- running ----

{
  // balls and runners among the slots: a ball never takes an instance of its own, a runner counts where he is now
  const people = Array.from({ length: 23 }, (_, i) => ({ figure: 'player', x: i, z: 0 }));
  const [ball, far] = [{ figure: 'ball', x: 0, z: 0, small: true }, { figure: 'player', x: 0, z: 0, nx: 150, nz: 0 }];
  for (const most of [MOST, MOST / 2]) {
    const chosen = choose([...people, ball, far], 0, 0, most);
    assert(chosen.length === 25 && !chosen.find(c => c.a === ball).near && !chosen.find(c => c.a === far).near, 'a whole match is drawn, on weak devices as well');
    assert(fill(chosen).slots.length <= most);
  }
}
{
  const busy = new Map();
  for (const i of all) { const k = floor(i.x / 200) + ',' + floor(i.z / 200); busy.set(k, [...(busy.get(k) || []), i]); }
  const centres = [...busy.values()].sort((a, b) => b.length - a.length).slice(0, 5).map(l => l[0]);
  const load = async (w, x, z) => { for (let i = 0; i < 40 && !pitches.ready(x, z); i++) await new Promise(r => setTimeout(r, 5)); return w.run(x, z, 25); };
  let most = 0;
  for (const c of centres) {
    const w = await world(SATURDAY, 10.5);
    const s = await load(w, c.x, c.z);
    most = max(most, s.people);
    assert(s.triangles <= 9000 && s.ms < 8, JSON.stringify(s));
    w.people.dispose();
  }
  assert(most >= 20, `${most} people at the largest sports centre on a Saturday morning`);

  const w = await world(SATURDAY, 10.5);
  const c = centres[1];
  await load(w, c.x, c.z);
  const mesh = w.mesh();
  const u = { uniforms: {}, vertexShader: '#include <common>\n#include <beginnormal_vertex>\n#include <begin_vertex>', fragmentShader: '' };
  mesh.material.onBeforeCompile(u);
  assert(u.vertexShader.includes('pnBeat(uPnNow)') && !/undefined|NaN/.test(u.vertexShader));
  const table = u.uniforms.uPnTable.value;
  assert(table.image.data.every(Number.isFinite) && table.image.data.byteLength < 30000);
  const { version } = table;
  for (let i = 0; i < 60; i++) { pass(16); mesh.onBeforeRender(); }
  assert.equal(table.version, version, 'a game goes on without a word from the script');
  const plans = [...w.people.crews.values()].map(k => k.plan);
  await w.run(c.x, c.z, 6);
  assert([...w.people.crews.values()].every(k => plans.includes(k.plan)), 'a look makes no new plans');
  assert.equal(table.version, version, 'nor does a look write the table, as long as the same ones are near');
  // rain: those before the eyes of the player stay until he goes
  const there = [...w.people.crews.values()].filter(k => k.members.length && hypot(k.plan.x - c.x, k.plan.z - c.z) - k.plan.r < 40).length;
  __game.weather.mode = 'rain';
  await w.run(c.x, c.z, 4);
  assert([...w.people.crews.values()].filter(k => k.members.length).length >= there);
  await w.run(c.x + 900, c.z, 4);
  assert.equal(w.all().length, 0, 'nobody plays in the rain');
  w.people.dispose();
  for (const [when, hour] of [[SATURDAY, 23], ['2027-02-07', 11], [JULY, 13]]) {
    const n = await world(when, hour);
    await load(n, c.x, c.z);
    assert.equal(n.all().filter(a => a.keys).length, 0, `${when} ${hour} h`);
    n.people.dispose();
  }
}
console.log(`[OK] players: ${PLAYED.length} sports on ${all.length} pitches`);
