// Winter flocks: season and hours, places on water and paddies, groups, pecking and taking off, and the cost
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as plan from '../public/nature/winter-birds-plan.js';
import { LINES, MOST as TEAL, drawn } from '../public/nature/bird-flocks.js';
import { HEAD as FLOCK_HEAD, LINE, PLACE as FLOCK_PLACE, flock } from '../public/nature/bird-flock-shader.js';
import { MOST, SEEN } from '../public/nature/field-birds.js';
import { palette, shapes } from '../public/nature/field-bird-shape.js';

const { AWAY_S, CELL, GOOSE, HOODED, RED_CROWNED, SITES, cellsRound, feeding, flight, graze, groupAt, lines, openFields, season, sunHours, teal, wary } = plan;
const xz = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];

// ---- the year and the day ----

assert(season(359) === 1 && season(20) === 1 && season(200) === 0 && season(120) === 0, 'winter visitors');
assert(season(306) > 0 && season(306) < .6, 'they gather through November');
const sun = sunHours(SITES[0].field, Date.parse('2026-12-26T12:00:00+09:00'));
assert(sun.set > 17.2 && sun.set < 17.7 && sun.rise > 7.4 && sun.rise < 7.9, JSON.stringify(sun));
assert.deepEqual(teal(13, sun), { fly: 0, gone: 0, here: true }, 'on the water by day');
assert(teal(sun.set + .2, sun).fly === 1 && teal(sun.set + .2, sun).gone === 0, 'over the lake after sunset');
assert(!teal(sun.set + 1, sun).here && !teal(3, sun).here && !teal(23, sun).here, 'in the fields at night');
assert(teal(sun.rise - .3, sun).fly === 1 && teal(sun.rise + .1, sun).fly === 0, 'back before sunrise');
let before = teal(0, sun);
for (let h = 0; h < 24; h += .01) {
  const now = teal(h, sun);
  if (now.here && before.here) assert(Math.abs(now.fly - before.fly) < .4 && Math.abs(now.gone - before.gone) < .15, `a jump at ${h}`);
  if (now.here !== before.here) assert((now.here ? now : before).gone > .9, 'they come and go far off');
  assert(!(feeding(h, sun) && lines(h, sun)), `feeding and in the air at ${h}`);
  before = now;
}
assert(lines(sun.set, sun) === 1 && lines(sun.rise, sun) === -1 && lines(13, sun) === 0);

// ---- places on the land cover of the game ----

const files = new Map();
function cover(x, z) {
  const f = `public/korea/lc_${Math.floor(x / 16e3)}_${Math.floor(z / 16e3)}.bin`;
  if (!files.has(f)) files.set(f, existsSync(f) ? new Uint8Array(inflateRawSync(readFileSync(f))) : null);
  const t = files.get(f);
  return t ? t[8 + Math.floor((z - Math.floor(z / 16e3) * 16e3) / 40) * 400 + Math.floor((x - Math.floor(x / 16e3) * 16e3) / 40)] : -1;
}
for (const { name, lake, field } of SITES) {
  if (lake) {
    const [x, z] = xz(lake[0], lake[1]);
    for (let a = 0; a < 16; a++) {
      const c = cover(x + lake[2] * Math.cos(a * Math.PI / 8), z + lake[2] * Math.sin(a * Math.PI / 8));
      assert(c === 13 || c === 255, `${name}: the raft lies on land`);
    }
  }
  const [x, z] = xz(field[0], field[1]);
  let paddy = 0;
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) paddy += cover(x + i * 80, z + j * 80) === 11;
  assert(paddy > 121 * .75, `${name}: ${paddy} of 121 points are farmland`);
}
const open = openFields(xz);
assert(open(...xz(34.8812, 127.4891)) && !open(0, 0), 'no orchards where the cranes feed');

// ---- groups ----

const suncheon = SITES.find(s => s.name === 'Suncheon Bay');
const centre = xz(suncheon.field[0], suncheon.field[1]);
function census(site, day, share, at = xz(site.field[0], site.field[1])) {
  const n = [0, 0, 0, 0];
  for (const [i, j] of cellsRound(...at, 700)) {
    const g = groupAt(i, j, site, xz(site.field[0], site.field[1]), day, share);
    if (!g) continue;
    n[g.kind] += g.birds.length;
    for (const b of g.birds) assert(Math.hypot(b.x - g.x, b.z - g.z) < 8);
    assert(g.kind === GOOSE ? g.birds.length >= 7 : g.birds.length <= 4, 'families of cranes, flocks of geese');
    assert.deepEqual(groupAt(i, j, site, centre, day, share)?.kind ?? g.kind, g.kind);
  }
  return n;
}
const full = census(suncheon, 359, 1);
assert(full[HOODED] > 100 && full[RED_CROWNED] === 0, `Suncheon: ${full}`);
const early = census(suncheon, 359, .3);
assert(early.reduce((a, b) => a + b) < full.reduce((a, b) => a + b) * .6, 'fewer early in the season');
const cheorwon = census(SITES.find(s => s.name.startsWith('Cheorwon')), 359, 1);
assert(cheorwon[RED_CROWNED] > 40 && cheorwon[HOODED] === 0, `Cheorwon: ${cheorwon}`);
assert.deepEqual(census(suncheon, 359, 1, xz(37.5, 127)), [0, 0, 0, 0], 'none far from the site');
assert(wary(HOODED) > wary(GOOSE) && wary(HOODED) < SEEN);
assert(CELL > 16);

// Early rejection must keep the full original probability at the centre,
// the edge of every feeding site and the two ends of the migration season.
for (const site of SITES) for (const day of [20, 80, 310, 359]) {
  const centre = xz(...site.field), share = season(day);
  for (const at of [centre, [centre[0] + site.field[2] * .9, centre[1]], [centre[0] + site.field[2] * 1.2, centre[1]]]) {
    for (const [i, j] of cellsRound(...at, SEEN)) {
      const x = (i + .2 + .6 * plan.chance(i, j, day + 1)) * CELL;
      const z = (j + .2 + .6 * plan.chance(i, j, day + 2)) * CELL;
      const u = Math.max(0, Math.min(1, (Math.hypot(x - centre[0], z - centre[1]) / site.field[2] - .55) / (1 - .55)));
      const patch = .5 + .5 * Math.sin(x / 71 + day) * Math.sin(z / 83 - day * .7);
      const present = plan.chance(i, j, day + 3) <= .8 * share * patch * (1 - u * u * (3 - 2 * u));
      assert.equal(!!groupAt(i, j, site, centre, day, share), present);
    }
  }
}

// ---- one bird ----

let last = graze(.37, 0);
let fed = 0;
for (let t = .1; t < 300; t += .1) {
  const p = graze(.37, t);
  assert(Math.hypot(p.dx - last.dx, p.dz - last.dz) < .12, 'no jump while it walks');
  assert(p.feed >= 0 && p.feed <= 1 && Math.hypot(p.dx, p.dz) < 1.2);
  fed += p.feed > .5;
  last = p;
}
assert(fed > 600 && fed < 2400, `head down ${fed} of 3000 moments`);
for (const seed of [0, .5, 1]) {
  assert.equal(flight(seed, 0).up, 0);
  const end = flight(seed, AWAY_S);
  assert(end.gone === 1 && end.along > 120 && end.up > 25 && end.open === 1);
}

// ---- cost ----

const S = shapes();
for (const kind of ['crane', 'goose']) for (const pose of ['stand', 'feed', 'fly']) {
  assert.equal(S[kind][pose].length, S.triangles * 9, `${kind} ${pose} has the same corners`);
  assert(S[kind][pose].every(Number.isFinite));
}
const tall = Math.max(...S.crane.stand.filter((_, k) => k % 3 === 1));
assert(tall > 1 && tall < 1.25, `a hooded crane is about a metre tall: ${tall}`);
assert(Math.max(...S.goose.stand.filter((_, k) => k % 3 === 1)) < .75);
assert(S.zone.every(z => z >= 0 && z < 10) && palette().length === 4 * 10 * 3);
const dayCost = MOST * S.triangles + TEAL * 2;
const duskCost = (TEAL + LINES * LINE) * 2;
assert(dayCost <= 20000 && duskCost <= 20000, `${dayCost} by day, ${duskCost} at dusk`);
assert(drawn(355, 1, false) === TEAL && drawn(60, 1, false) < TEAL && drawn(355, 1, true) === TEAL / 2 && drawn(355, 0, false) === 0);
const F = flock(50);
assert(F.index.every(v => v < 200) && TEAL * 4 < 65536);
assert(new Set(Array.from({ length: 50 }, (_, k) => F.bird[k * 16])).size > 45, 'every bird has a place of its own');
for (const name of ['aBird', 'aSlot']) assert(FLOCK_HEAD.includes(name) && (FLOCK_HEAD + FLOCK_PLACE).split(name).length > 2);
console.log(`[OK] ${SITES.length} sites, Suncheon ${full.join('/')}, ${dayCost} triangles by day, ${duskCost} at dusk`);

// Reproduce the whole visit. The last tick in Gunsan used to call teal(0)
// without a flight plan and fail before removing either flock.
{
  const { createWinterBirds } = await import('../public/nature/winter-birds.js');
  const THREE = await import('../src/three-ns.js');
  const saved = ['__game', 'requestAnimationFrame', 'cancelAnimationFrame'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis,k)]);
  const realNow = Date.now;
  const pos = { x: 0, z: 0 }, scene = new THREE.Scene(), frames = new Map(), live = new Set();
  const game = { st: { mode: 'walk', pos }, hour: 13 };
  let reads = 0, sequence = 0, releases = 0;
  scene.addEventListener('childadded', ({ child }) => {
    for (const a of [child.geometry, child.material, ...(child.isInstancedMesh ? [child] : [])]) {
      if (live.has(a)) continue;
      live.add(a);
      a.addEventListener('dispose', () => { assert(live.delete(a)); releases++; });
    }
  });
  const env = { THREE, xz, H() { reads++; return 3; }, cover: () => 11, free: () => true };
  const near = xz(35.9813332,126.73647318), far = xz(34.72738328,127.895978292);
  try {
    globalThis.__game = game;
    globalThis.requestAnimationFrame = f => { frames.set(++sequence, f); return sequence; };
    globalThis.cancelAnimationFrame = id => frames.delete(id);
    Date.now = () => Date.parse('2026-12-26T13:00:00+09:00');
    const birds = createWinterBirds(env,scene);
    const stats = birds.stats.fields;
    const move = ([x,z]) => { Object.assign(pos,{x,z}); birds.tick(x,z); };
    const empty = () => {
      assert.deepEqual([scene.children.length,live.size,frames.size],[0,0,0]);
      assert.deepEqual([birds.stats.site,birds.stats.teal,birds.stats.lines,birds.stats.fly],['',0,0,0]);
      assert.equal(stats,birds.stats.fields);
      assert.deepEqual(stats,{birds:0,groups:0,flying:0});
    };
    for (let i=0; i<24; i++) move(far);
    empty();
    assert.equal(reads,0);
    move(near);
    move(far);
    await Promise.all([import('../public/nature/bird-flocks.js'),import('../public/nature/field-birds.js')]);
    await new Promise(resolve => setImmediate(resolve));
    empty();
    const idle=(await import('../public/nature/bird-flocks.js')).createBirdFlocks(env,scene);
    idle.teal(0);
    idle.lines(0);
    idle.dispose();
    assert.equal(reads,0,'the import alone does no work at a site already left');
    for (let i=0; i<3; i++) {
      move(near);
      const raft = scene.getObjectByName('teal-flock');
      assert.equal(birds.stats.site,'Geumgang Lake');
      assert(raft && birds.stats.teal === TEAL);
      move(near);
      assert.equal(scene.getObjectByName('teal-flock'),raft);
      move(far);
      empty();
    }
    assert.equal(releases,6);
    delete game.hour;
    game.clockH = () => 1;
    move(near);
    assert.equal(scene.children.length,0,'birds are in the fields after dark in solo play');
    game.clockH = () => sun.set;
    move(near);
    assert(scene.getObjectByName('bird-lines'),'the solo clock reaches sunset');
    move(far);
    empty();
    for (const s of SITES) {
      const field=xz(...s.field);
      game.hour=sunHours(s.field,Date.now()).set;
      move(field);
      assert.equal(birds.stats.site,s.name);
      assert(scene.getObjectByName('bird-lines'));
      game.hour=13;
      move(field);
      assert.equal(frames.size,1,s.name);
      const [[id,frame]]=frames;
      frames.delete(id);
      frame(1000);
      assert(stats.birds && scene.getObjectByName('field-birds'));
      game.st.metro={};
      move(field);
      empty();
      game.st.metro=null;
    }
    move(near);
    move(centre);
    assert.equal(birds.stats.site,suncheon.name);
    assert.equal(frames.size,1);
    birds.dispose();
    birds.dispose();
    move(near);
    empty();
    Date.now = () => Date.parse('2026-07-01T13:00:00+09:00');
    const summer=createWinterBirds(env,scene);
    const before=reads;
    summer.tick(...near);
    summer.dispose();
    assert.equal(reads,before);
    empty();
    console.log('[PASS] Gunsan departures, late import, fields, metro and summer',releases);
  } finally {
    Date.now=realNow;
    for (const [name,old] of saved) {
      if (old) Object.defineProperty(globalThis,name,old);
      else delete globalThis[name];
    }
  }
}
