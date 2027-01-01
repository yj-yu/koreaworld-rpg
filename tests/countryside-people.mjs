// People at work and at rest in the countryside: who is out on which day and hour, everyone at the thing the work belongs to and with the feet on the ground, bodies
// that hold together in the formulas of the shader itself, and what it costs near and far
import assert from 'node:assert/strict';
import { CELL, FILM, PLANTING, treesNear } from '../public/nature/farmland-plan.js';
import { frame } from '../public/countryside/field/ground.js';
import * as field from '../public/countryside/field/index.js';
import { planting } from '../public/countryside/field/calendar.js';
import { graves, layPlot } from '../public/countryside/hill/graves-plan.js';
import { layout } from '../public/countryside/harbour/plan.js';
import * as stream from '../public/countryside/stream/index.js';
import * as village from '../public/countryside/village/index.js';
import { layYard } from '../public/countryside/yard/layout.js';
import { regionOf } from '../public/countryside/yard/regions.js';
import { spread } from '../public/countryside/yard/seasons.js';
import { setGameDay } from '../public/lib/game-day.js';
import { sunAt } from '../public/countryside/animals/calendar.js';
import { GROUND, TALL, TOOL } from '../public/countryside/people/body.js';
import { clockOf, diving, on, resting, schoolBus, strolling, tending, working } from '../public/countryside/people/calendar.js';
import { deckOf } from '../public/countryside/people/crews/banks.js';
import { cornerNear, lifting } from '../public/countryside/people/crews/fields.js';
import { cutDay } from '../public/countryside/people/crews/hills.js';
import { pickerOf } from '../public/countryside/people/crews/orchards.js';
import { laneOf } from '../public/countryside/people/crews/villages.js';
import { gardenWork, yardWork } from '../public/countryside/people/crews/yards.js';
import { OUTFITS, TONES } from '../public/countryside/people/dress.js';
import { FIGURES, FIGURE_NAMES, shapeOf } from '../public/countryside/people/figures.js';
import { TASKS, TASK_NAMES, posesOf } from '../public/countryside/people/poses.js';
import { CORNERS, FAR, LINES, PER_ROW, placeOf, shapeAt, shapeTexels, shapes } from '../public/countryside/people/shapes.js';
import { handAt, reachFor } from '../public/countryside/people/skeleton.js';
import { FINE, MOST, SEEN, choose, fill } from '../public/countryside/people/slots.js';
import { ROLES, person } from '../public/countryside/people/tasks.js';
import { FARAWAY, byKey, checkBodies, checkLooks, checkPoses, checkTools, checkWalks, farmsOf, feetOn, landOn, local, middle, pass, posed, visit, world } from './lib/country-people.mjs';
import { buildSite, villagesAt } from './lib/countryside.mjs';

const { abs, floor, hypot, max, min } = Math;

// ---- days and hours ----

const at = (when, hour, mode = 'clear') => clockOf({ hour, weather: { mode } }, Date.parse(when + 'T12:00:00+09:00'));
const sunOf = c => sunAt(40000, 200000, c.day);
const out = (rule, ...when) => { const c = at(...when); return rule(c, sunOf(c)); };

assert(out(working, '2027-05-25', 10) && !out(working, '2027-05-25', 12.4) && out(working, '2027-05-25', 15), 'morning, lunch, afternoon');
for (const when of ['2027-07-01', '2027-07-28', '2027-08-31']) {
  for (let hour = 12; hour < 17; hour += .5) assert(!out(working, when, hour), `${when}: work at ${hour} h in the heat`);
  assert(out(working, when, 8) && out(working, when, 18), `${when}: they come in the cool hours`);
  assert(out(resting, when, 14) === 1, 'and sit in the shade at noon');
}
for (const when of ['2027-02-07', '2027-09-15', '2028-01-27', '2028-10-03']) {
  assert(at(when, 10).festival, `${when} is a great festival`);
  for (const rule of [working, strolling, schoolBus, resting, diving]) assert(!out(rule, when, 10) && !out(rule, when, 15), `${when}: ${rule.name}`);
}
for (const mode of ['rain', 'snow', 'storm']) for (const rule of [working, strolling, resting, diving]) assert(!out(rule, '2027-06-08', 14.5, mode), `${rule.name} in ${mode}`);
for (let d = 0; d < 365; d += 9) {
  const t = new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10);
  for (let hour = 0; hour < 24; hour += .5) {
    const c = at(t, hour);
    const sun = sunOf(c);
    if (hour < sun.rise || hour > sun.set) for (const q of [0, .5, 1]) assert(!working(c, sun, q) && !strolling(c, sun) && !diving(c, sun), `${t} ${hour} h: work in the dark`);
  }
}
assert(out(schoolBus, '2027-04-14', 7.8) && !out(schoolBus, '2027-04-17', 7.8) && !out(schoolBus, '2027-08-04', 7.8) && !out(schoolBus, '2027-05-05', 7.8), 'no bus at weekends, in the holidays and on Children\'s Day');
assert(out(diving, '2027-04-14', 12) > out(diving, '2027-07-14', 12) && out(diving, '2027-07-14', 12) > 0, 'fewer divers while conch is protected');
for (const year of [2027, 2028]) {
  for (const [date, share] of [['05-31', .6], ['06-01', .25], ['08-31', .25], ['09-01', .6]]) {
    const when = year + '-' + date;
    assert.equal(out(diving, when, 11), share, 'Jeju conch season on ' + when);
  }
}

// All fixed-date rules use the same calendar in common and leap years.
// Keep daylight stable here, and leave the real ordinal for cutting grass.
const fixedSun = { rise: 6, set: 19 };
for (const year of [2027, 2028]) {
  const activity = (rule, date, hour) => rule(at(year + '-' + date, hour), fixedSun);
  for (const [date, heat] of [['06-30', false], ['07-01', true], ['08-31', true], ['09-01', false]]) {
    assert.equal(activity(working, date, 14), !heat);
    assert.equal(activity(strolling, date, 14), !heat);
    assert.equal(activity(resting, date, 12), heat ? 1 : 0);
  }
  for (const [date, winter] of [['02-28', true], ['03-01', false], ['11-20', false], ['11-21', true]]) {
    assert.equal(activity(working, date, 8), !winter);
    assert.equal(activity(strolling, date, 10), !winter);
  }
  for (const [date, share] of [['04-09', 0], ['04-10', .4], ['05-31', .4], ['06-01', 1],
    ['09-10', 1], ['09-11', .4], ['10-25', .4], ['10-26', 0]]) {
    assert.equal(activity(resting, date, 14), share);
  }
}
assert.equal(working(at('2028-02-29', 8), fixedSun), false);
assert.equal(strolling(at('2028-02-29', 10), fixedSun), false);
const leapCut = at('2028-09-10', 10);
assert.equal(leapCut.day, on(9, 10) + 1);
assert.equal(tending(leapCut, fixedSun, leapCut.day), true);
assert.equal(tending(leapCut, fixedSun, leapCut.day - 1), false);
assert(at('2027-09-01', 9).chuseok === 14 && at('2027-10-10', 9).chuseok === 60);
assert(!out((c, s) => tending(c, s, on(9, 1)), '2027-10-02', 10) && out((c, s) => tending(c, s, on(9, 1)), '2027-09-01', 10) && out((c, s) => tending(c, s, on(9, 1)), '2027-08-29', 10), 'the day of the family, or the Sunday before');

// ---- shapes ----

assert(MOST * CORNERS / 3 <= 9000 && CORNERS % (3 * FAR) === 0);
for (const { figure, near, corners } of shapes()) {
  assert(corners.length % 3 === 0 && corners.length <= CORNERS / (near ? 1 : FAR), `${figure}: ${corners.length / 3} triangles`);
  for (const c of corners) assert([...c.p, ...c.n].every(Number.isFinite) && abs(hypot(...c.n) - 1) < 1e-6 && c.part >= 0 && c.part <= GROUND + .5 && c.colour < TONES, figure);
  if (FIGURES[figure].bare) continue; // a ball, a cart
  const body = corners.filter(c => c.part < TOOL);
  const [lo, hi] = [min(...body.map(c => c.p[1])), max(...body.map(c => c.p[1]))];
  assert(abs(lo) < .035 && abs(hi - TALL) < .09, `${figure}: from ${lo.toFixed(2)} to ${hi.toFixed(2)} m`);
  const limbs = body.filter(c => floor(c.part) !== 1 && c.colour !== 10 && c.colour !== 7).map(c => c.p[0]);
  assert(abs(min(...limbs) + max(...limbs)) < 1e-6, `${figure}: lopsided`);
}
{
  const { data, width, height } = shapeTexels();
  assert(width * height * 4 === data.length && data.every(Number.isFinite) && data.byteLength < 2.2e6, `${data.byteLength} bytes`);
  const texel = (x, y) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
  assert(Array.from({ length: CORNERS / FAR }, (_, i) => texel(i, 0)).flat().every(v => v === 0), 'the place that nobody takes is empty');
  const expected = new Float32Array(width * LINES.outfits * 4);
  for (const { figure, near, corners } of shapes()) {
    const [pair, from] = shapeAt(figure, near);
    corners.forEach((c, i) => {
      const offset = (pair * 2 * width + from + i) * 4;
      expected.set([...c.p, c.part], offset);
      expected.set([...c.n, c.colour], offset + width * 4);
    });
    const last = corners.length - 1;
    assert.deepEqual(texel(from + last, pair * 2), [...corners[last].p, corners[last].part].map(Math.fround), `${figure}: lies elsewhere in the texture`);
  }
  assert(Buffer.from(data.buffer, 0, expected.byteLength).equals(Buffer.from(expected.buffer)), 'all near and far corners and empty slots match');
  const next = shapeTexels().data;
  assert.notEqual(next.buffer, data.buffer, 'visits have independent texture storage');
  assert(Buffer.from(next.buffer).equals(Buffer.from(data.buffer)), 'reentry preserves the entire texture');
  const [x, y] = placeOf(TASK_NAMES.length - 1);
  assert(y === LINES.all - 1 && abs(data[(y * width + x) * 4 + 1] - posesOf(TASK_NAMES.at(-1))[0].pBend) < 1e-6, 'the last task is where the shader looks for it');
  assert(Number.isInteger(PER_ROW) && LINES.tasks - LINES.outfits === Math.ceil(OUTFITS / PER_ROW) && PER_ROW * TONES === width, 'an outfit is broken at the end of a line');
}

// ---- poses, in the formulas of the shader ----

checkPoses();
checkBodies();
checkTools();
checkWalks();
checkLooks();

// ---- slots ----

{
  const many = Array.from({ length: 150 }, (_, i) => ({ figure: 'worker', x: i * 1.4, z: 0 }));
  for (const most of [MOST, MOST / 2]) {
    const chosen = choose(many, 0, 0, most);
    const { lines, slots } = fill(chosen);
    assert(slots.length <= most && lines.filter(Boolean).length === chosen.length && lines.length <= MOST * FAR);
    assert(chosen.filter(c => c.near).every(c => c.a.x < FINE) && chosen.some(c => !c.near) && chosen[0].near);
    assert(chosen.every(c => c.a.x <= SEEN));
  }
  const edge = { figure: 'worker', x: FINE * 1.08, z: 0 };
  assert(!choose([edge], 0, 0)[0].near && choose([{ ...edge, fine: true }], 0, 0)[0].near, 'nobody flickers at the edge');
}

// ---- what there is to do ----

{
  const region = regionOf({ sido: '전남', county: '구례군' });
  const kinds = new Set();
  for (let k = 0; k < 60; k++) {
    for (let day = 0; day < 365; day += 5) {
      const work = gardenWork(day, region, k / 60);
      if (work) kinds.add(work);
      if (work === 'picker') assert(day >= on(7, 20) && day <= on(10, 5), 'peppers are red in late summer');
      if (work === 'puller') assert(day > on(11, 1), 'cabbages are cut before kimjang');
      assert(!work || day > on(4, 10), 'nobody weeds in winter');
    }
  }
  assert.deepEqual([...kinds].sort(), ['picker', 'puller', 'weeder']);
  assert(lifting(on(6, 1), 35) && !lifting(on(6, 1), 36.5) && lifting(on(6, 10), 36.5) && !lifting(on(6, 20), 35));
  assert.equal(pickerOf(3, .1)[0], 'poler');
  assert.equal(pickerOf(0, .1)[0], 'climber');
  assert.equal(pickerOf(2, .1)[0], 'plucker');
}

// ---- on the land ----

const JEONNAM = [34.65, 127.3];
{
  // the shared place of a village is built first; then the old sit there on a summer afternoon
  const w = await world('2027-07-14', 15);
  // The 7 km survey can evict decoded villages before we arrive. Match the live site by its stable key.
  const build = v => {
    for (const s of village.sites(null, v.x, v.z, 60, w.env)) if (s.from && s.v.key === v.key && !s.place) buildSite(village, s, w.env);
  };
  const crews = await visit(w, JEONNAM, 'rest:', 6, build);
  for (const { plan, members } of crews) {
    assert(members.length <= 4);
    for (const a of members) {
      assert(hypot(a.x - plan.x, a.z - plan.z) < 1.5, `${a.role} sits beside the seat`);
      const h = a.y - w.env.H(a.x, a.z);
      assert(a.role === 'percher' ? abs(h) < .15 : h > .35 && h < 1.1, `${a.role} sits ${h.toFixed(2)} m up`);
    }
    for (const [i, a] of members.entries()) for (const b of members.slice(i + 1)) assert(hypot(a.x - b.x, a.z - b.z) > .5, 'two in one place');
  }
  assert(!w.all().some(a => ['weeder', 'picker', 'puller'].includes(a.role)), 'no work at three in the afternoon in July');
}
{
  // yards: every crew at its own thing, looking at it
  for (const [when, hour, kind, roles] of [['2027-09-08', 10, 'mat', ['stirrer']], ['2027-09-08', 10, 'patch', ['picker', 'weeder']], ['2027-12-15', 10.5, 'kimjang', ['cook']]]) {
    const w = await world(when, hour);
    const crews = await visit(w, JEONNAM, kind + ':', 3);
    for (const { plan, members } of crews) {
      const v = w.env.villages.near(plan.x, plan.z, 10).find(q => q.yards.some(y => y.x === plan.x && y.z === plan.z));
      const yard = v.yards.find(y => y.x === plan.x && y.z === plan.z);
      const town = w.env.villages.town(v);
      const things = layYard(yard, town);
      const work = yardWork(things, regionOf(town), Math.round(yard.x * 4) * 31 + Math.round(yard.z * 4), w.env.day);
      assert.equal(work.kind, kind);
      if (kind === 'mat') assert(spread(w.env.day, work.thing.draw), 'something dries there');
      const place = { x: yard.x + Math.cos(yard.yaw) * work.thing.x + Math.sin(yard.yaw) * work.thing.z, z: yard.z - Math.sin(yard.yaw) * work.thing.x + Math.cos(yard.yaw) * work.thing.z, yaw: yard.yaw + work.thing.yaw };
      for (const a of members) {
        assert(roles.includes(a.role), a.role);
        const [u, front] = local(place, a);
        assert(abs(u) < 2.4 && front > .4 && front < 2, `${a.role} is ${front.toFixed(2)} m before the ${kind}`);
        if (kind !== 'kimjang') assert(abs(Math.cos(a.yaw - place.yaw) + 1) < 1e-6, 'looks at it');
      }
      feetOn(w, members);
    }
  }
}
{
  // sweepers in the morning, at the side of the road at the entrance
  const w = await world('2027-05-11', 6.5);
  for (const { plan, members: [a] } of await visit(w, JEONNAM, 'sweep:', 3)) {
    assert(a.role === 'sweeper' && a.way > 1 && hypot(a.x - plan.x, a.z - plan.z) < 6);
    feetOn(w, [a]);
  }
  assert(!w.all().some(a => a.role === 'pupil'), 'the children come later');
  const bus = await world('2027-05-11', 7.8);
  for (const { members } of await visit(bus, JEONNAM, 'pupils:', 2)) assert(members.length <= 3 && members.every(a => a.role === 'pupil'));
}
{
  // the walk with the walker keeps to the edge of a narrow lane
  const pts = [[0, 0], [40, 0]];
  const over = { road: (x, z, r) => (abs(z) < r && x > -r && x < 40 + r ? { way: { pts, w: 4 }, d: abs(z) - 2 } : null) };
  const env = await landOn('2027-05-11', 10, over);
  const v = { x: 18, z: 4, r: 60, key: 'test' };
  const lane = laneOf(env, v);
  assert(abs(abs(lane.z) - 1.45) < 1e-9 && lane.x - lane.way > 0 && lane.x + lane.way < 40);
  assert.equal(laneOf(Object.create(env, { road: { value: () => ({ way: { pts, w: 9 }, d: 0 }) } }), v), null, 'not on the main road');
}

// ---- fields ----

{
  // seedlings: a helper at the mats and others in a paddy that is under water
  const when = '2027-06-08';
  const farms = farmsOf('rice');
  const level = { H: () => 12 };
  let [carriers, planters] = [0, 0];
  for (const start of [[0, 0], [900, 300], [2000, -800]]) {
    const w = await world(when, 10, { farms, over: level });
    const [x, z] = [middle[0] + start[0] * .2, middle[1] + start[1] * .2];
    await w.run(x, z, 12);
    for (const { plan, members } of byKey(w, 'field:planting')) {
      const site = field.sites(null, x, z, SEEN, w.env).find(s => 'field:' + s.crewKey === plan.key);
      assert.equal(site.kind, 'planting');
      assert.equal(site.k, field.follows + site.crewKey + ':1');
      assert.equal(site.was, field.follows + site.crewKey + ':0');
      assert(planting(w.env.day, 37.5665 - site.z / 110950));
      for (const a of members) {
        if (a.role === 'carrier') {
          const [u, v] = local(site, a);
          assert(u > .4 && u < 2 && v > .7 && v < 1.2, 'the helper stands before the mats');
          carriers++;
        } else {
          assert.equal(a.role, 'planter');
          assert(hypot(a.x - site.x, a.z - site.z) < 24);
          planters++;
        }
      }
      feetOn(w, members);
    }
  }
  assert(carriers >= 2 && planters >= 1, `${carriers} helpers, ${planters} planters`);
  const env = await landOn(when, 10, level);
  assert.equal(cornerNear(env, farms, ...middle, on(8, 1), 5), null, 'nobody sets rice in August');
}
{
  // garlic: a row of hands in the furrows
  const farms = farmsOf('film');
  const crews = [];
  for (const date of ['04', '05', '07', '08', '09']) {
    const w = await world(`2027-06-${date}`, 9.5, { farms });
    await w.run(...middle, 12);
    crews.push(...byKey(w, 'film:').map(c => ({ ...c, w })));
  }
  assert(crews.length >= 3 && crews.length <= 40, `${crews.length} crews in five days`);
  for (const { members, w } of crews) {
    assert(members.length >= 3 && members.length <= 6);
    for (const a of members) {
      const row = farms.blocks.get(`${floor(a.x / CELL)},${floor(a.z / CELL)}`).pieces.filter(p => p.kind === FILM).map(p => [p, local(p, a)]).filter(([p, [u]]) => abs(u) < p.l / 2);
      const nearest = min(...row.map(([, [, v]]) => abs(v)));
      assert(nearest > .8 && nearest < 1, `stands ${nearest.toFixed(2)} m from the middle of a row`);
    }
    feetOn(w, members);
  }
  const later = await world('2027-07-05', 9.5, { farms });
  await later.run(...middle, 12);
  assert.equal(byKey(later, 'film:').length, 0);
}
{
  // fruit
  for (const [when, fruit, role] of [['2027-10-20', 3, 'poler'], ['2027-10-04', 0, 'plucker']]) {
    let day = 0;
    let found = [];
    while (!found.length && day < 8) {
      const w = await world(when.slice(0, 8) + String(+when.slice(8) + day++).padStart(2, '0'), 10, { farms: farmsOf('orchard', fruit) });
      await w.run(...middle, 12);
      found = byKey(w, 'orchard:').flatMap(c => c.members);
      feetOn(w, found);
      if (found.length) {
        const [crew] = byKey(w, 'orchard:');
        const { key, x, z } = crew.plan;
        const address = key.slice('orchard:'.length);
        const blocks = w.scene.userData.farms.blocks;
        const previous = blocks.get(address);
        blocks.set(address, { ...previous, angle: 1.1 });
        await w.run(x, z, 4);
        const replacement = w.people.crews.get(key);
        assert.notEqual(replacement, crew, 'pickers follow the replanted rows');
        assert.equal(replacement.plan.block, blocks.get(address));
        assert(replacement.members.length > 0);
        feetOn(w, replacement.members);
      }
    }
    assert(found.length && found.some(a => a.role === role) || fruit === 0 && found.some(a => a.role === 'climber'), `no pickers: ${found.map(a => a.role)}`);
    for (const a of found) {
      const [i, j] = [floor(a.x / CELL), floor(a.z / CELL)];
      const tree = treesNear(i, j, fruit, .4, a.x, a.z, 5).sort((p, q) => hypot(p.x - a.x, p.z - a.z) - hypot(q.x - a.x, q.z - a.z))[0];
      const d = hypot(tree.x - a.x, tree.z - a.z);
      assert(d > 1 && d < 2, `${d.toFixed(2)} m from the trunk`);
      assert(PLANTING[fruit][0] / 2 >= 2 && (tree.x - a.x) * Math.sin(a.yaw) + (tree.z - a.z) * Math.cos(a.yaw) > .9 * d, 'looks at the tree');
    }
  }
}

// ---- hills, quays, banks ----

{
  // a slope to the south below the forest, near a village
  const env0 = await landOn('2027-08-29', 9.5);
  const v = (await villagesAt(env0, ...JEONNAM, 5000))[0];
  const over = { H: (x, z) => 300 - .1 * (z - v.z), cover: (x, z) => (abs((x + z) % 160) < 50 ? 1 : 2) };
  const all = [];
  for (const when of ['2027-08-29', '2027-09-05']) {
    const w = await world(when, 9.5, { over });
    await w.run(v.x + v.r + 150, v.z, 40);
    all.push(...byKey(w, 'grave:').map(c => ({ ...c, w, day: w.env.day })));
  }
  assert(all.length >= 1, 'no family at its grave');
  for (const { plan, members, w, day } of all) {
    const site = graves.near(plan.x, plan.z, 1, w.env, 0).find(s => 'grave:' + s.k === plan.key);
    const cut = cutDay(site.seed);
    assert(day <= cut && day >= cut - 3);
    const { mounds } = layPlot(site.style, site.seed);
    const f = frame(site.x, site.z, site.yaw);
    for (const a of members) {
      for (const m of mounds) { const [x, z] = f.at(m.u, m.v); assert(hypot(a.x - x, a.z - z) > m.r + .3, `${a.role} stands on the grave`); }
      assert(hypot(a.x - site.x, a.z - site.z) + a.way < site.r + 1, 'on the mown ground');
      assert(['mower', 'raker'].includes(a.role));
    }
    feetOn(w, members);
  }
}
{
  // a straight quay: land to the west of the place, sea to the east
  const quay = spot => {
    const [s, c] = [Math.sin(spot.yaw), Math.cos(spot.yaw)];
    const v = (x, z) => s * (x - spot.x) + c * (z - spot.z);
    return { H: (x, z) => (v(x, z) < 2 ? 1.6 : -2), cover: (x, z) => (v(x, z) < 3 ? 2 : 3) };
  };
  const { spots } = await (async () => {
    const env = await landOn('2027-04-14', 11);
    const { createSpots } = await import('../public/countryside/harbour/spots.js');
    return { spots: createSpots(await env.json('country/harbours.json')) };
  })();
  const { kindOf } = await import('../public/countryside/harbour/plan.js');
  const day = on(4, 14);
  const pickSpots = kind => spots.near(0, 0, 1e6).filter(s => kindOf(s, day) === kind);
  for (const [kind, key, roles] of [['bulteok', 'divers:', ['diver', 'sorter']], ['gear', 'nets:', ['mender']]]) {
    let crews = 0;
    for (const spot of pickSpots(kind).slice(0, 14)) {
      const w = await world('2027-04-14', 11, { over: quay(spot) });
      await w.run(spot.x - 60 * Math.sin(spot.yaw), spot.z - 60 * Math.cos(spot.yaw), 8);
      for (const { plan, members } of byKey(w, key)) {
        if (plan.x !== spot.x || plan.z !== spot.z) continue;
        crews++;
        const things = layout(spot, kind, day, 11).filter(p => ['heap', 'hung', 'tewak'].includes(p.shape));
        for (const a of members) {
          assert(roles.includes(a.role), a.role);
          const [u, v] = local(spot, a);
          assert(v < 2 && v > -14, `${a.role}: ${v.toFixed(1)} m towards the sea`);
          if (a.role !== 'diver') assert(things.some(p => hypot(p.u - u, p.v + 1 - v) < 3), `${a.role} sits at nothing`);
          else assert(w.env.cover(a.x, a.z) !== 3);
        }
        feetOn(w, members);
      }
    }
    assert(crews >= 2, `${key} ${crews}`);
  }
}

{
  // a reservoir: the angler sits on the very deck that the theme of the banks has built, with the chair under the hips and the eyes on the water
  const over = { H: (x, z) => (z < 0 ? 45.5 : 43.85), cover: (x, z) => (z < 0 ? 2 : 3), free: (x, z) => z < 0 };
  const env = await landOn('2027-05-11', 10, over);
  const bank = { x: 0, z: 0, yaw: 0, level: 45, width: 200, lake: true, crest: -1, rise: .5, at: (u, v) => [u, v] };
  const made = buildSite(stream, { kind: 'angling', bank, seed: 5, state: 'day' }, env);
  assert.equal(deckOf(env, bank), made.ways[0][2], 'the height of the deck');
  assert.equal(deckOf(Object.create(env, { road: { value: () => ({ d: 0 }) } }), bank), null, 'no deck, no angler');
  const a = person('angler', { x: 0, y: deckOf(env, bank), z: -1.1 }, bank.yaw, 5);
  const seat = shapeOf(a.figure, true).filter(c => floor(c.part) === 0).map(c => posed(a)(c, 0, ...FARAWAY).p);
  const low = min(...seat.map(p => p[1])) - deckOf(env, bank);
  assert(low > .38 && low < .5, `hips ${low.toFixed(2)} m over the deck, the chair has .43`);
}

// ---- running ----

{
  const w = await world('2027-05-25', 10);
  const [v] = await visit(w, JEONNAM, '', 1);
  await w.run(v.plan.x, v.plan.z + 25, 3);
  const m = w.mesh();
  const u = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  m.material.onBeforeCompile(u);
  const table = u.uniforms.uPnTable.value;
  assert(table.image.data.every(Number.isFinite) && !m.castShadow && w.people.stats.ms < 8);
  const { version } = table;
  for (let i = 0; i < 20; i++) { pass(16); m.onBeforeRender(); }
  assert.equal(table.version, version, 'a frame writes no person');
  assert(abs(u.uniforms.uPnMan.value.length()) < 30, 'it knows where the player is');
  // A saved date can jump without the hour, player or camera moving.
  try {
    setGameDay('2027-09-15', true);
    await w.run(v.plan.x, v.plan.z + 25, .5);
    assert.equal(w.all().length, 0, 'no crew survives the switch to Chuseok');
    assert.equal(w.mesh(), undefined);
    await w.run(v.plan.x, v.plan.z + 25, 4);
    assert.equal(w.all().length, 0, 'previous surveys cannot bring them back');
  } finally {
    setGameDay(null, true);
  }
  await w.run(v.plan.x, v.plan.z + 25, 6);
  assert.equal(w.mesh(), m, 'back to the workday, with the same mesh');
  // rain sends them home, but not before the eyes of the player
  const near = w.all().filter(a => hypot(a.x - v.plan.x, a.z - v.plan.z) < 5).length;
  __game.weather.mode = 'rain';
  await w.run(v.plan.x, v.plan.z + 25, 6);
  assert(near > 0 && w.all().some(a => hypot(a.x - v.plan.x, a.z - v.plan.z) < 5));
  await w.run(v.plan.x, v.plan.z + 90, 6);
  assert(!w.all().some(a => hypot(a.x - v.plan.x, a.z - v.plan.z) < 5), 'gone once nobody is near');
  __game.weather.mode = 'clear';
  await w.run(v.plan.x + 9000, v.plan.z + 1e6, 6);
  assert(w.people.stats.triangles === 0 && w.scene.children.length === 0, 'nothing where there is nobody');
  w.people.dispose();
}
for (const [when, hour] of [['2027-05-25', 1], ['2027-09-15', 10], ['2027-02-07', 14]]) {
  const w = await world(when, hour);
  for (const v of (await villagesAt(w.env, ...JEONNAM, 3000)).slice(0, 6)) assert.equal((await w.run(v.x, v.z, 6)).triangles, 0, `${when} ${hour} h`);
}
{
  const farms = farmsOf('film');
  const full = await world('2027-06-05', 9.5, { farms });
  await full.run(...middle, 12);
  const [crew] = byKey(full, 'film:');
  assert(crew);
  const { x, z, key } = crew.plan;
  const address = key.slice('film:'.length);
  const original = farms.blocks.get(address);
  const shifted = { ...original, pieces: original.pieces.map(p => ({ ...p, x: p.x + 8 })) };
  farms.blocks.set(address, shifted);
  await full.run(x, z, 4);
  const renewed = full.people.crews.get(key);
  assert.equal(renewed.plan.x, x + 8, 'same key, new film rows');
  assert(renewed.members.length && renewed.members.every(a => a.x > x + 2));
  farms.blocks.set(address, original);
  await full.run(...middle, 8);
  assert.equal(full.people.crews.get(key).plan.x, x);
  const weak = await world('2027-06-05', 9.5, { farms, over: { low: true } });
  const [a, b] = [{ ...await full.run(...middle, 12) }, { ...await weak.run(...middle, 12) }];
  assert(a.triangles <= 9000 && b.triangles <= 4500 && b.triangles > 0, JSON.stringify([a, b]));
}

// Two searches can yield between starts. Neither can borrow the caller's
// joint array or replace the first result when the other hand is solved.
{
  const pose = posesOf(TASK_NAMES[0])[0];
  const from = Object.freeze([.5, .15, .5]);
  const goal = Object.freeze([.28, 1.2, .35]);
  const finish = search => {
    let step;
    do step = search.next(); while (!step.done);
    return step.value;
  };
  const left = reachFor(pose, 1, goal, from);
  left.next();
  const right = finish(reachFor(pose, -1, goal, from));
  const first = finish(left);
  assert.deepEqual(first, finish(reachFor(pose, 1, goal, from)));
  for (const [side, result] of [[1, first], [-1, right]]) {
    const palm = handAt(pose, side, result.arm);
    assert.equal(result.off, Math.hypot(...palm.map((v, i) => v - goal[i])));
    assert.notEqual(result.arm, from);
  }
}

console.log(`[OK] countryside people: ${Object.keys(ROLES).length} roles, ${FIGURE_NAMES.length} figures, ${Object.keys(TASKS).length} tasks`);
