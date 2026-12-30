// Luge, mountain coaster and roller coasters: the baked pieces make whole ways again, every luge track can be ridden from its top to its foot on the heights of the bake, the trains
// run by the numbers with which their tracks were found, and a ride in the game goes from the prompt to the ground and keeps the best time.
import assert from 'node:assert/strict';
import { createGame } from './lib/uses-game.mjs';
import { readRides } from './lib/grounds-rides.mjs';
import * as physics from '../scripts/lib/grounds/rides/physics.mjs';
import { placesOf } from '../scripts/lib/grounds/rides/places.mjs';
import { heightsOf } from '../scripts/lib/grounds/rides/site.mjs';
import { createLife } from '../public/uses/life.js';
import { frameAt, trainOf } from '../public/uses/ride/coaster.js';
import * as rules from '../public/uses/ride/coaster-rules.js';
import { chain, joined, measure } from '../public/uses/ride/line.js';
import { trackOfRun } from '../public/uses/ride/luge.js';
import { createRider, trackOf } from '../public/uses/ride/luge-rules.js';

const reliefs = [...placesOf('luge'), ...placesOf('amusement')].map(p => heightsOf(p.id));
const high = (x, z) => reliefs.map(r => r.at(x, z)).find(Number.isFinite) ?? 0;
const all = readRides().map(r => r.site);

// ---- the numbers of the bake
assert.equal(rules.LIFT, physics.LIFT.speed);
assert.equal(rules.BRAKED, physics.BRAKED);
for (const [v2, up, long] of [[400, -10, 12], [100, 3, 5], [6, 0, 1]]) assert.equal(rules.after(v2, up, long), physics.after(v2, up, long));

// ---- pieces to ways: each piece once, no gap
for (const kind of ['track', 'chute']) {
  const pieces = all.filter(s => s.kind === kind);
  const runs = chain(pieces);
  assert.equal(runs.flat().length, pieces.length);
  assert.equal(new Set(runs.flat()).size, pieces.length);
  for (const run of runs) {
    const { points } = joined(run);
    for (let i = 1; i < points.length; i++) assert.ok(Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z) < 13, 'no gap');
  }
}

// ---- luge
let count = 0;
for (const run of chain(all.filter(s => s.kind === 'chute'))) {
  const t = trackOfRun(run, { H: high });
  if (t.long < 180 || t.drop < 8) continue;
  count++;
  assert.ok(t.at[0][1] > t.at.at(-1)[1], 'from the top');
  const good = createRider(t.way);
  const bad = createRider(t.way);
  for (let i = 0; i < 60 * 900 && !(good.done && bad.done); i++) {
    const bend = t.way.bend(good.s + 3);
    const tight = Math.max(...[4, 8, 12].map(d => Math.abs(t.way.bend(good.s + d))));
    good.step(1 / 60, Math.max(-1, Math.min(1, bend * good.v * .34 - good.lat * .8)), tight * good.v * .088 > .24 ? 1 : 0);
    bad.step(1 / 60);
  }
  assert.ok(good.done && bad.done, 'everybody arrives');
  assert.ok(good.t < bad.t && good.hits <= bad.hits, 'steering pays');
  const pace = t.long / good.t * 3.6;
  assert.ok(pace > 10 && pace < 40 && good.top < 14.01, `a pace of ${pace.toFixed(0)} km/h, at most ${(good.top * 3.6).toFixed(0)}`);
  const stop = createRider(t.way);
  for (let i = 0; i < 300; i++) stop.step(1 / 60, 0, 1);
  assert.ok(stop.v < .3, 'the brake holds');
}
assert.ok(count >= 9, count + ' luge tracks');
{
  // a ring to the right pushes the cart to the left
  const P = Array.from({ length: 80 }, (_, i) => [20 * Math.cos(i / 20 - Math.PI), 50 - i * .1, 20 * Math.sin(i / 20 - Math.PI)]);
  const way = trackOf(measure(P), P);
  assert.ok(Math.abs(way.bend(20) - 1 / 20) < .005, 'clockwise seen from above is to the right: ' + way.bend(20));
  const r = createRider(way);
  for (let i = 0; i < 300; i++) r.step(1 / 60);
  assert.ok(r.lat < -.1);
}

// ---- coasters
let rings = 0;
for (const run of chain(all.filter(s => s.kind === 'track' && s.type < 2))) {
  const t = trainOf(run);
  assert.ok(t.closed);
  rings++;
  assert.equal(t.frames.length, t.at.length);
  const { V, time, top } = t.run;
  assert.ok(V.every(Number.isFinite) && time > 30 && time < 300, `${time.toFixed(0)} s`);
  assert.ok(top < 32, `${(top * 3.6).toFixed(0)} km/h`);
  if (!t.type) {
    assert.ok(top > 18);
    // over every hill with the energy the bake has reckoned with
    const lift = run.flatMap(s => s.drive).lastIndexOf(1);
    assert.ok(lift > 0 && Math.min(...V.slice(t.at.findIndex(p => p[1] === Math.max(...t.at.map(q => q[1]))) + 6, -20)) > 2.5, 'never stands on a hill');
  }
  assert.equal(t.run.at(0), 0);
  assert.ok(Math.abs(t.run.at(time) - t.M.total) < .01);
  let last = null;
  for (let s = 0; s < t.M.total; s += .5) {
    const f = frameAt(t, s);
    for (const v of [f.along, f.up, f.right]) assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-6);
    if (last) assert.ok(f.up.reduce((q, v, k) => q + v * last.up[k], 0) > .85, 'the head is not thrown about at ' + s);
    last = f;
  }
}
assert.equal(rings, 4);

// ---- a ride on each in the game
const run = async (icon, x, z, options, drive) => {
  const game = createGame({ high, day: 200, ...options });
  game.walk(x, z);
  const life = createLife(game.scene, game.env);
  const find = () => game.prompts().find(p => p.icon === icon);
  await game.settle(find);
  await game.press(find());
  if (!life.K.act) return { game, life };
  assert.equal(game.meshes(), 1);
  let longest = 0;
  const p = game.st.pos.clone();
  game.run(900, () => {
    longest = Math.max(longest, p.distanceTo(game.st.pos));
    p.copy(game.st.pos);
    drive?.(game, life.K);
    return !!life.K.act;
  }, 1 / 30);
  assert.ok(!life.K.act && !game.st.seat && !game.st.airView && !game.meshes());
  assert.ok(Math.abs(game.st.pos.y - high(game.st.pos.x, game.st.pos.z)) < .01, 'on the ground again');
  return { game, life, longest };
};
{
  const t = trackOfRun(chain(all.filter(s => s.kind === 'chute')).sort((a, b) => a.length - b.length).find(r => r.length > 5 && r.length < 12), { H: high });
  const { game, life, longest } = await run('🛷', t.start[0], t.start[2] + 1, {}, g => { g.keys.clear(); if (g.st.seat && Math.random() < .3) g.keys.add('Space'); });
  assert.ok(longest < 3, 'no jumps on the way: ' + longest);
  assert.ok(game.said.some(s => /내려왔습니다/.test(s)), game.said.join());
  assert.ok(life.K.kept[t.key] > 10, 'the best time is kept');
  assert.equal(game.purse.won, 1e6 - 12000);
  life.dispose();
  const rain = createGame({ high });
  rain.weather.mode = 'rain';
  rain.walk(t.start[0], t.start[2]);
  const wet = createLife(rain.scene, rain.env);
  await rain.settle(() => rain.prompts().find(p => p.icon === '🛷'));
  await rain.press(rain.prompts().find(p => p.icon === '🛷'));
  assert.ok(!wet.K.act && rain.purse.won === 1e6 && /비나 눈/.test(rain.said[0]));
  wet.dispose();
}
{
  // the mountain coaster: up the lift first
  const [pieces] = chain(all.filter(s => s.kind === 'track' && s.type === 2));
  const t = trackOfRun(pieces, { H: high });
  assert.ok(t.rails && t.up > 300 && t.drop > 90);
  const { game, life } = await run('🛷', t.start[0], t.start[2], {});
  assert.ok(game.said.some(s => /내려왔습니다/.test(s)));
  life.dispose();
}
{
  const t = trainOf(chain(all.filter(s => s.kind === 'track' && s.type === 0))[0]);
  const { game, life, longest } = await run('🎢', t.start[0] + 2, t.start[2], {});
  assert.ok(longest < 6, 'the train runs on');
  assert.ok(game.said.some(s => /최고 시속 \d+km/.test(s)));
  life.dispose();
  const night = await run('🎢', t.start[0], t.start[2], { hour: 23 });
  assert.ok(!night.life.K.act && /문을 연 시간/.test(night.game.said[0]) && night.game.purse.won === 1e6);
  night.life.dispose();
}
console.log(`uses-rides ok: ${count} luge tracks, ${rings} coasters`);
