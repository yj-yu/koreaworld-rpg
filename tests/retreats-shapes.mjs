// Every kind of piece in every state it can have: built twice alike, small enough for a phone, on the ground, inside its circle; seats and steam where they belong.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FIRE, STEAM } from '../public/industry/air.js';
import { momentOf } from '../public/retreats/calendar.js';
import { stateOf } from '../public/retreats/guests.js';
import { rising } from '../public/retreats/live/air.js';
import { sitters } from '../public/retreats/live/people.js';
import { seatsOf } from '../public/retreats/live/seats.js';
import { layout, SPECIES } from '../public/retreats/forest/stands.js';
import { rowsOf } from '../public/retreats/spring/signs.js';
import * as retreat from '../public/retreats/theme.js';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const env = await testEnv({ day: 200, hour: 20, cover: () => 1 });
const data = await retreat.load(env);
const all = data.places.all.flatMap(p => (data.places.near(p.x, p.z, 1), p.pieces));
const at = text => momentOf(Date.parse(text + '+09:00'));
const mild = { celsius: 18, humidity: .6, wind: 1 };
const frost = { celsius: -8, humidity: .6, wind: 1 };

// what a phone can carry: far parts are seen from 210 m, near ones from 46 m
const LIMIT = { stand: [1250, 400], cabin: [300, 260], lodge: [260, 370], pitch: [330, 760], bath: [160, 160] };
const seen = new Set();
for (const [text, air] of [['2026-10-17T20:30', mild], ['2026-10-17T23:30', mild], ['2026-08-01T13:00', mild], ['2026-12-26T20:30', frost], ['2026-10-13T11:00', mild], ['2026-10-14T11:00', mild]]) {
  const moment = at(text);
  const count = {};
  for (const piece of all) {
    if (piece.role === 'vent') continue;
    const state = stateOf(piece, moment, air);
    const kind = `${piece.role}:${state}`;
    if ((count[kind] = (count[kind] || 0) + 1) > 6) continue;
    seen.add(kind);
    const [far, near] = LIMIT[piece.role] || [200, 210];
    const here = { ...piece, x: 40, z: 30 }; // near the origin: 32 bit numbers are too coarse for thin things 200 km away
    const site = { k: kind, x: 40, z: 30, r: piece.r + 3.5, piece: here, state, moment };
    const built = checkSite(retreat, site, env, { far, near, high: 25, deep: 2.6 });
    for (const g of built.shapes) assert(outward(g) > .97, `${kind}: normals`);
    for (const [str] of built.texts) assert(!/undefined|null|NaN/.test(str), `${kind}: ${str}`);
  }
}
for (const kind of ['pitch:', 'pitch:fire', 'pitch:sleep', 'pitch:fire cold', 'deck:', 'cabin:lit cold', 'booth:open', 'board:1000', 'board:0', 'board:1000 closed', 'play:filled', 'play:', 'bath:open']) assert(seen.has(kind), `${kind} was not among ${[...seen].join(', ')}`);

// steep ground: a cabin stands on longer legs, a pitch is left out, nothing hangs in the air
const steep = await testEnv({ day: 200, hour: 20, cover: () => 1, H: x => x * .35 });
const first = role => all.find(p => p.role === role);
const place = (role, on) => buildSite(retreat, { piece: { ...first(role) }, state: '', moment: at('2026-10-14T11:00') }, on);
assert(place('cabin', steep).tris[0] > 100);
assert.equal(place('pitch', steep).tris[0], 0, 'nobody camps on a slope of 35 %');

// trees stand apart, as many as the most that is asked for, fewer on low settings
for (const species of Object.keys(SPECIES)) {
  const trees = layout(first('stand'), species);
  const [low, high] = SPECIES[species].high;
  for (const [i, a] of trees.entries()) {
    assert(a.high >= low && a.high <= high);
    for (const b of trees.slice(i + 1)) assert(Math.hypot(a.x - b.x, a.z - b.z) > 1, `${species}: two trees in one`);
  }
}
const stand = first('stand');
const planted = on => buildSite(retreat, { piece: stand, state: '', moment: at('2026-10-14T11:00') }, on).planted.length;
assert(planted(env) > planted(await testEnv({ low: true, cover: () => 1 })));

// seats: eight at a running bath, none at a shut one; the player's feet are in the water, over the floor of the basin
const bath = first('bath');
buildSite(retreat, { piece: bath, state: 'open', moment: at('2026-10-14T11:00') }, env);
bath.state = 'open';
const seats = seatsOf(bath);
assert.equal(seats.length, 8);
for (const s of seats) {
  const ahead = [s.x + Math.sin(s.yaw) * .7, s.z + Math.cos(s.yaw) * .7];
  assert(Math.hypot(ahead[0] - bath.spot.x, ahead[1] - bath.spot.z) < Math.hypot(s.x - bath.spot.x, s.z - bath.spot.z) + 1e-6, 'they look over the water');
}
bath.state = '';
assert.equal(seatsOf(bath).length, 0);

// air: white over the bath in frost, hardly anything on a warm day, flames only where fires are allowed and burn
const rise = (piece, state, air) => { const list = []; rising(piece, state, air, env.H, list); return list; };
const strength = list => list.filter(e => e[0] === STEAM).reduce((sum, e) => sum + e[5], 0);
assert(strength(rise(bath, 'open', frost)) > 5 * strength(rise(bath, 'open', { celsius: 31, humidity: .5, wind: 1 })));
assert.equal(rise(bath, '', frost).length, 0);
const camps = all.filter(p => p.role === 'pitch');
for (const fire of [true, false]) {
  const pitch = camps.find(p => p.place.fire === fire);
  buildSite(retreat, { piece: pitch, state: 'fire', moment: at('2026-10-17T20:30') }, env);
  assert.equal(rise(pitch, 'fire', mild).some(e => e[0] === FIRE), fire, `fires allowed: ${fire}`);
  assert.equal(rise(pitch, 'sleep', mild).some(e => e[0] === FIRE), false, 'quiet hours');
  pitch.state = 'fire';
  assert.equal(seatsOf(pitch).length, fire ? 1 : 0);
  assert.equal(sitters([pitch], 20, 200).length, 1);
}

// the board of a spring says what the register says, and no hours that nobody knows
const said = name => rowsOf(data.places.all.find(p => p.name === name), true).map(([t]) => t).join(' | ');
assert.match(said('동래온천'), /70.3℃ \| 깊이 207m {2}pH 7.76 \| Na-Cl \| 족욕장 10:00~17:00 월, 화 휴무/);
assert.doesNotMatch(said('백암온천'), /족욕/);
// The liveness check uses a separate process for explicit garbage collection.
execFileSync(process.execPath, ['--expose-gc', fileURLToPath(new URL('./lib/retreat-lifetime.mjs', import.meta.url))], { stdio: 'inherit' });
console.log(`retreats shapes: ${seen.size} kinds of pieces and states [OK]`);
