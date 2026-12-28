// When craft halls are open, what the season lets their people do, and the round of a wood kiln.
import assert from 'node:assert/strict';
import { clock, dyeJars, hanging, inBrine, indigo, lidsOpen, mejuHangs, open, roundOfStill, sogokju, steaming, working } from '../public/workshops-kr/calendar.js';
import { KILNS, chamberHeat, firingAt, glow, lasts, shine } from '../public/workshops-kr/fire/firing.js';
import { blue } from '../public/workshops-kr/cloth/dye.js';

const at = (date, hour = 11, rain = false) => clock(hour, rain, Date.parse(date + 'T12:00:00+09:00'));
const hall = (more = {}) => ({ name: '', crafts: [], hours: null, winter: null, closed: null, ...more });

// opening hours
assert(open(hall(), at('2026-10-14')) && !open(hall(), at('2026-10-14', 8.9)) && !open(hall(), at('2026-10-14', 18)));
assert(!open(hall(), at('2026-10-12')), 'a Monday');
assert(open(hall(), at('2026-10-05')) && !open(hall(), at('2026-10-06')), 'a holiday on a Monday moves the day off');
const hansan = hall({ hours: [10, 18], winter: [10, 17], closed: ['feast'] });
assert(open(hansan, at('2026-10-12', 17.5)) && !open(hansan, at('2026-12-14', 17.5)), 'winter hours');
assert(!open(hansan, at('2027-02-07')) && !open(hansan, at('2027-09-15')) && open(hansan, at('2027-02-08')), 'Seollal and Chuseok');
assert(!open(hall({ closed: ['sun', 'holiday'] }), at('2026-10-11')) && !open(hall({ closed: ['sun', 'holiday'] }), at('2026-10-09')) && open(hall({ closed: ['none'] }), at('2026-10-11')));
assert(!working(hall(), at('2026-10-14', 12.5)) && !working(hall(), at('2026-10-14', 17.7)) && working(hall(), at('2026-10-14', 14)));

// a year of fibres and jars
const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
const months = rule => new Set(days.filter(rule).map(d => +d.slice(5, 7)));
const paper = hall({ crafts: ['paper'] });
const hemp = hall({ crafts: ['hemp'] });
assert.deepEqual([...months(d => steaming(paper, at(d)) === 'steam')], [1, 2, 12], 'mulberry is steamed in winter');
assert.deepEqual([...months(d => steaming(hemp, at(d)) === 'steam')], [6, 7], 'hemp at its harvest');
assert.deepEqual([...months(d => hanging(hall({ crafts: ['ramie'] }), at(d)))], [5, 6, 8, 9, 10, 11], 'three cuts of ramie');
assert.equal(hanging(paper, at('2027-01-13', 11, true)), '', 'nothing hangs in the rain');
assert.equal(steaming(paper, at(days.find(d => steaming(paper, at(d, 14.9))), 15.1)), 'peel', 'eight hours');
for (let i = 1; i < 215; i++) assert(indigo(i) >= indigo(i - 1), 'indigo grows until it is cut');
assert(indigo(215) >= .6 && indigo(215) <= .7 && indigo(217) < .2 && indigo(330) === 0, 'cut early in August at 60 to 70 cm');
assert.deepEqual(['2027-08-04', '2027-08-06', '2027-08-07', '2027-08-12', '2027-08-20'].map(d => dyeJars(at(d).day)), ['dye', 'steep', 'lime', 'froth', 'dye']);
const gochujang = hall({ ware: 'gochujang' });
assert(mejuHangs(gochujang, at('2027-09-10')) && !mejuHangs(hall(), at('2027-09-10')) && mejuHangs(hall(), at('2027-01-10')) && !mejuHangs(gochujang, at('2027-06-10')));
const brine = days.filter(d => inBrine(at(d))).length;
assert(brine >= 40 && brine <= 60, `${brine} days in the brine`);
assert(lidsOpen(at('2027-05-10', 12)) && !lidsOpen(at('2027-05-10', 12, true)) && !lidsOpen(at('2027-05-10', 20)));
const sealed = days.filter(d => sogokju(at(d)) === 'sealed').length;
assert(sealed >= 45 && sealed <= 110, `${sealed} sealed days in the calendar year`);
assert.equal(sogokju(at('2026-11-20')), 'brew', 'the tenth lunar month');
for (const [i, d] of days.entries()) if (i > 3 && roundOfStill(at(d)) === 'distil') assert.equal(roundOfStill(at(days[i - 3])), 'rice', 'two days of mash before the still');
const lightness = [0, 1, 4, 8, 15].map(n => blue(n).reduce((a, b) => a + b));
for (let i = 1; i < lightness.length; i++) assert(lightness[i] < lightness[i - 1], 'every dip is deeper');

// the round of a kiln
const HOUR = 36e5;
for (const kind of ['kiln', 'onggi']) {
  const k = KILNS[kind];
  const start = Date.parse('2027-01-01T00:00:00+09:00');
  let lit = start;
  while (!(firingAt(kind, 7, lit).phase === 'fire' && firingAt(kind, 7, lit - HOUR).phase !== 'fire')) lit += HOUR;
  assert.equal((lit + 9 * HOUR) / HOUR % 24, 10, 'lit at ten in the morning');
  const seen = [];
  let last = 0;
  for (let h = 0; h < k.cycle * 24; h++) {
    const f = firingAt(kind, 7, lit + h * HOUR);
    if (seen.at(-1) !== f.phase) seen.push(f.phase);
    assert(Math.abs(f.hours - h) < 1e-6);
    if (f.phase === 'fire') {
      assert(f.heat >= last, `${kind}: colder after ${h} hours`);
      last = f.heat;
      assert(f.chamber <= k.chambers && (h < k.front) === (f.chamber === 0));
      // the fire climbs: never hotter in a higher chamber
      for (let c = 2; c <= k.chambers; c++) assert(chamberHeat(kind, f, c) <= chamberHeat(kind, f, c - 1) + 1e-9);
    }
    if (f.phase === 'open') assert(f.heat < 60, 'cool enough for hands');
  }
  assert.deepEqual(seen, ['fire', 'cool', 'open', 'make', 'load'], kind);
  assert(last > k.top - 10 && last <= k.top, `${kind}: ${last} degrees in the last hour`);
}
assert.equal(lasts('kiln'), 40);
assert.equal(lasts('onggi'), 168);
assert.equal(firingAt('kiln', 7, Date.now()).phase, firingAt('kiln', 7, Date.now() + 28 * 24 * HOUR).phase);
const red = heat => glow(heat)[1] / glow(heat)[0];
assert(red(700) < red(1000) && red(1000) < red(1300) && shine(400) === 0 && shine(1300) === 1);
console.log('workshops-kr rules: hours, seasons, jars, the round of the kilns [OK]');
