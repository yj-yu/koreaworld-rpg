// Students of the universities of Seoul (public/people/campus.js): every school can be drawn, stands where it is, and its jacket is
// seen round its own campus, in the right weather, on the right people.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setNpcTemplates } from '../public/npc/core.js';
import { SCHOOLS, SITES, around, holidays, pull, reachOf, schoolAt, schoolOf, strongest, students, wearing } from '../public/people/campus.js';
import { campusJacket } from '../public/people/street.js';
import { campusPlan, student } from '../public/people/walkers.js';

const root = new URL('../', import.meta.url), json = f => JSON.parse(readFileSync(new URL(f, root), 'utf8')), SEOUL = [37.42, 37.71, 126.76, 127.19];
setNpcTemplates(json('public/data/npc/templates.json'));

// 1. the list: one row a school, every campus in Seoul, colours that can be read, and a picture for every jacket and no other
assert.ok(SCHOOLS.length >= 55); assert.equal(new Set(SCHOOLS.map(s => s.id)).size, SCHOOLS.length);
const light = h => { const [r, g, b] = [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2); return .21 * r + .72 * g + .07 * b; };
for (const s of SCHOOLS) {
  assert.match(s.id, /^[a-z]+$/); assert.match(s.back + s.under + s.chest, /^[A-Z' -]+$/, s.id); assert.ok(s.at.length, s.id);
  for (const [lat, lon, r] of s.at) assert.ok(lat > SEOUL[0] && lat < SEOUL[1] && lon > SEOUL[2] && lon < SEOUL[3] && r >= 80 && r <= 700, `${s.id} ${lat} ${lon}`);
  const [dark, bright] = [light(s.ink) + .05, light(s.body) + .05].sort((a, b) => a - b); assert.ok(bright / dark > 3, `${s.id}: the letters do not stand out`);
}
// every colour has a line that says where it comes from: a page to look at
const lines = readFileSync(new URL('scripts/people/campus-colours.md', root), 'utf8').split('\n').filter(l => /^\| [a-z]+ \|.*`#/.test(l)).map(l => l.split('|').map(c => c.trim()));
assert.deepEqual(lines.map(l => l[1]), SCHOOLS.map(s => s.id), 'campus-colours.md has one line for every school');
for (const [i, l] of lines.entries()) { assert.equal(l[4], `\`${SCHOOLS[i].body}\``, `${l[1]}: the page and the jacket differ`); assert.match(l[6], /^<https?:/, `${l[1]}: no source`); }
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/people/campus-jackets.mjs', root)), '--check'], { stdio: 'pipe' });

// 2. where: all of a campus is its own, the pull ends, and far from all of them there is nobody's jacket
for (const s of SITES) { assert.equal(pull(s, s.x, s.z), s.k); assert.ok(s.k > 0 && s.k <= 1); assert.equal(pull(s, s.x + s.r + reachOf(s) + 1, s.z), 0); assert.ok(around(s.x, s.z).some(o => o.school === s.school) || around(s.x, s.z).length === 3); }
const at = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950], sinchon = at(37.5592, 126.9420), suwon = at(37.2636, 127.0286);
assert.equal(schoolAt(...at(37.4812, 126.9527), false, .5).id, 'snu', 'the station of Seoul National'); assert.equal(strongest(...suwon), 0); assert.deepEqual(around(...suwon), []); assert.equal(schoolAt(...suwon, true, .5), null);
const mix = f => { const n = {}; for (let i = 0; i < 400; i++) { const s = schoolAt(...sinchon, f, i / 400); n[s.id] = (n[s.id] || 0) + 1; } return n; }, women = mix(true), men = mix(false);
assert.ok(women.yonsei && women.ewha, 'both schools are seen in Sinchon'); assert.ok(men.yonsei && !men.ewha, 'no man wears the jacket of a college for women');

// 3. when: most in spring and autumn, none in the heat, fewer students in the holidays, at night and at weekends
assert.ok(wearing({ temp: 12 }) > wearing({ temp: 0 }) && wearing({ temp: 0 }) > wearing({ temp: -10 })); assert.equal(wearing({ temp: 28 }), 0); assert.equal(wearing({ season: 's' }), 0);
assert.ok(holidays(1, 10) && holidays(8, 1) && holidays(12, 25) && !holidays(4, 1) && !holidays(10, 14));
assert.ok(students(1, { hour: 13 }) <= 1 && students(1, { hour: 13 }) > students(1, { hour: 3 })); assert.ok(students(1, { hour: 13 }) > students(1, { hour: 13, weekend: true })); assert.ok(students(1, { hour: 13 }) > students(1, { hour: 13, off: true })); assert.equal(students(0), 0);

// 4. the places kept in the far crowd
const [yonsei, ewha, korea] = ['yonsei', 'ewha', 'korea'].map(schoolOf);
assert.deepEqual(campusPlan([], 12), []);
for (const list of [[yonsei], [ewha], [yonsei, ewha], [ewha, yonsei, korea]]) for (const n of [6, 12]) {
  const plan = campusPlan(list.map(school => ({ school })), n); assert.equal(plan.length, n); assert.ok(plan.every(([s, f]) => list.includes(s) && (f || !s.women)));
  assert.ok(list.every(s => plan.some(p => p[0] === s))); assert.ok(plan.filter(p => p[0] === list[0]).length >= n / 3);
}

// 5. every student of every school is dressed: the jacket as painted, trousers or a skirt, never a tie, and more than one kind of person
for (const s of SCHOOLS) for (const female of s.women ? [true] : [true, false]) for (const season of ['m', 'w']) {
  const m = student(s, female, 3, { season }), names = m.look.wear.map(w => w.name), coat = m.look.wear.at(-1);
  assert.equal(coat.name, 'jacket-varsity'); assert.equal(coat.print, s.id); assert.deepEqual(coat.tint, [1, 1, 1]); assert.equal(m.look.dye.top, ''); assert.ok(names.length >= 3, names.join()); assert.equal(m.look.sex, female ? 'f' : 'm'); assert.ok(m.age >= 19 && m.age <= 26);
  assert.ok(!m.look.props.some(p => p.name === 'tie'));
}
assert.ok(new Set(Array.from({ length: 12 }, (_, n) => JSON.stringify([student(yonsei, true, n, { season: 'm' }).look.hair, n]))).size > 6);

// 6. citizens close by: students of the right age, not at work, not indoors, not in summer
const spot = { x: sinchon[0], z: sinchon[1] }, wear = (a, age, when = { temp: 14, season: 'm' }) => { let n = 0; for (let i = 0; i < 400; i++) { const { look } = student(yonsei, i % 2 === 0, 1, { season: 'm' }); if (campusJacket(look, { ...spot, npc: {}, ...a }, 'c' + i, age, when)) n++; } return n / 400; };
const share = wear({}, 22); assert.ok(share > .15 && share < .4, `share ${share}`);
assert.equal(wear({}, 45), 0); assert.equal(wear({ duty: 'police' }, 22), 0); assert.equal(wear({ inside: 'home' }, 22), 0); assert.equal(wear({ npc: { occupation: '요리사' } }, 22), 0); assert.equal(wear({ x: suwon[0], z: suwon[1] }, 22), 0); assert.equal(wear({}, 22, { temp: 30, season: 's' }), 0);
console.log(`campus students ok: ${SCHOOLS.length} schools, ${SITES.length} places`);
