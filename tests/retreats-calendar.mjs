// When a recreational forest is shut, what it costs, who camps in which night, when a foot bath runs and when steam is seen over it.
import assert from 'node:assert/strict';
import { bathOpen, boothOpen, doing, feeToday, momentOf, share, shut, taken } from '../public/retreats/calendar.js';
import { callers } from '../public/retreats/live/voices.js';
import { excess, inMain, saturation, steam } from '../public/retreats/vapour.js';

const at = (text, more) => momentOf(Date.parse(text + '+09:00'), more);
const national = { national: true, fee: 1000 };

// Tuesday is the day off, not in July and August, and not when Tuesday or Wednesday is a holiday
assert.equal(shut(at('2026-10-13T11:00')), true);
assert.equal(shut(at('2026-10-14T11:00')), false, 'a Wednesday');
assert.equal(shut(at('2026-07-28T11:00')), false, 'high season');
assert.equal(shut(at('2026-02-17T11:00')), false, 'Seollal is a Tuesday');
assert.equal(shut(at('2027-05-04T11:00')), false, 'the eve of Children\'s Day');

assert.equal(feeToday(national, at('2026-10-14T11:00')), 1000);
assert.equal(feeToday(national, at('2026-12-27T11:00')), 0, 'free from December to March');
assert.equal(feeToday({ fee: 2000 }, at('2026-12-27T11:00')), 2000, 'a county forest has its own price');
assert.equal(feeToday({}, at('2026-10-14T11:00')), null, 'an unknown price stays unknown');
assert.equal(boothOpen(national, at('2026-10-14T08:59')), false);
assert.equal(boothOpen(national, at('2026-10-14T17:59')), true);
assert.equal(boothOpen(national, at('2026-10-13T12:00')), false, 'nobody in the booth on the day off');

// 500 pitches over a week of October: Friday evening fills them, Sunday noon empties them
const N = 500;
const draws = Array.from({ length: N }, (_, i) => [(i + .5) / N, (i * .618) % 1]);
const full = (text, more, months) => draws.filter(([d, l]) => taken(at(text, more), d, l, months)).length / N;
const friday = [14, 17, 19, 22].map(h => full(`2026-10-16T${h}:00`));
for (let i = 1; i < 4; i++) assert(friday[i] > friday[i - 1], `they arrive through the evening: ${friday}`);
assert(friday[0] < .2 && friday[3] > .6);
assert(full('2026-10-17T21:00') >= friday[3], 'Saturday is the fullest night');
assert(full('2026-10-18T08:00') > .9);
assert(full('2026-10-18T12:30') === 0, 'everybody has left by Sunday noon');
assert(full('2026-10-20T21:00') < .25, 'a weekday night');
assert(full('2026-08-04T21:00') > .5, 'summer holidays fill the week');
assert(full('2026-01-17T21:00') < full('2026-10-17T21:00') / 2, 'few camp in January');
assert(full('2026-10-17T21:00', { rain: true }) < .7, 'rain keeps some at home');
assert.equal(full('2026-01-17T21:00', {}, [4, 11]), 0, 'shut for the winter');
assert(full('2026-10-02T21:00') > .5 && full('2026-10-04T21:00') > .5, 'the night before the substitute holiday of 5 October is no Sunday night');
assert(share(at('2026-10-17T12:00')) <= 1);
assert.deepEqual(['2026-10-17T23:00', '2026-10-17T06:00', '2026-10-17T20:00', '2026-10-17T08:00', '2026-10-17T13:00'].map(t => doing(at(t))), ['sleep', 'sleep', 'fire', 'morning', 'day']);

// foot baths
const dongnae = { hours: [10, 17], closed: 'mon tue holiday', months: [1, 12] };
assert.equal(bathOpen(dongnae, at('2026-12-27T12:00')), true);
assert.equal(bathOpen(dongnae, at('2026-12-28T12:00')), false, 'a Monday');
assert.equal(bathOpen(dongnae, at('2027-02-07T12:00')), false, 'Seollal');
assert.equal(bathOpen(dongnae, at('2026-12-27T17:00')), false);
const cheoksan = { hours: [10, 17.5], closed: '', months: [3, 11] };
assert.equal(bathOpen(cheoksan, at('2026-12-27T12:00')), false, 'closed in winter');
assert.equal(bathOpen(cheoksan, at('2026-11-28T17:15')), true);

// steam: known values of the saturation pressure (WMO tables), and what everybody has seen over a hot bath
assert(Math.abs(saturation(20) - 23.4) < .2 && Math.abs(saturation(0) - 6.11) < .02 && Math.abs(saturation(40) - 73.8) < .8);
const seen = [30, 20, 10, 0, -10].map(c => steam(41, c));
for (let i = 1; i < seen.length; i++) assert(seen[i] >= seen[i - 1], `colder air, more steam: ${seen}`);
assert(seen[0] < .1 && seen[4] > .6, `${seen}`);
assert(steam(41, 0, { humidity: .95 }) > steam(41, 0, { humidity: .3 }), 'damp air');
assert(steam(41, 0, { wind: 8 }) < steam(41, 0, { wind: 1 }), 'wind');
assert.equal(excess(10, 25), 0, 'no steam over cold water in summer');
assert(inMain(78) < 78 && inMain(78) > 60 && inMain(25) === 25);

// who calls at night
assert.deepEqual(callers({ day: 150, dark: false, rain: false, hour: 12 }), []);
assert.deepEqual(callers({ day: 150, dark: true, rain: true, hour: 23 }), []);
assert(callers({ day: 150, dark: true, rain: false, hour: 23 }).includes('scops'));
assert(!callers({ day: 20, dark: true, rain: false, hour: 23 }).includes('scops'), 'the scops owl calls from April to September');
console.log('retreats calendar: day off, fees, nights, foot baths, steam and owls [OK]');
