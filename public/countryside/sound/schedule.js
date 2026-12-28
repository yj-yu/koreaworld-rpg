// What may be heard here and now, as data: a list of { voice, key, x, y, z, d, strength, level }, the loudest first. Pure: places from places.js, a moment and an ear.
//   moment: { day, hour, month, sun: { rise, set }, rain, wet: 0 to 1, humid: 0 to 1 or null, tempC or null, wind: m/s }   ear: { x, y, z }
// ESTIMATED: the shares of places that have a cuckoo, an owl and so on, and how far apart they sit.
import { hash } from '../../nature/kit.js';
import { FIELD, SEASONS, placeAt, present } from '../birds/calendar.js';
import { BARLEY } from '../paddy/calendar.js';
import { KEEN, chimeHour } from './calendar.js';
import { floorOf, levelAt } from './hearing.js';
import { VOICES } from './voices.js';

const { floor, hypot, max } = Math;

/** Birds and cicadas in the woods: [seed, share of the square kilometres that have one, metres within which it is, whether it moves on every half hour] */
const PERCHED = {
  cuckoo: [11, .5, 420, true], lessercuckoo: [12, .4, 420, true], scopsowl: [13, .5, 420, true], hawkowl: [14, .35, 420, true], dove: [15, .8, 300, true],
  pheasant: [16, .7, 420, true], minmin: [17, 1, 130, false], opalifera: [18, 1, 130, false], platypleura: [19, 1, 90, false],
};
/** Insects in the grass: [seed, share of the places] */
const LOW = { bellcricket: [21, .7], treecricket: [22, .7], bushcricket: [23, .4] };

/** How much water stands in a paddy, 0 to 1. It is drained in midsummer, 40 to 30 days before the ears, and for good before the harvest */
export function water({ stage, year }, day) {
  if (stage === 'water') return 1;
  if (stage !== 'rice') return 0;
  const left = year.heading - day;
  return left > 40 ? 1 : left > 30 ? .15 : left > -30 ? .6 : 0;
}

/** Whether somebody ploughs or puddles a paddy on a day */
const tilled = ({ stage, age, year }, day) => stage === 'soil' && age < 1.5 && day > 60 && day < 200 || stage === 'water' && day > year.plant - 4;
/** Cut today, or the day before: the combine is then at work beside it */
const reaped = ({ year }, day) => day - floor(year.harvest) === 0 || day - floor(year.harvest) === 1;
const mown = p => p.mown && p.stage === 'rice' && p.age > 20 && p.age < 85;

const byDistance = (list, ear) => list.map(p => ({ ...p, d: hypot(p.x - ear.x, (p.y ?? ear.y) - ear.y, p.z - ear.z) })).sort((a, b) => a.d - b.d);

/** The nearest places, no two of them closer to each other than `apart` */
function spread(list, ear, n, apart) {
  const out = [];
  for (const p of byDistance(list, ear)) {
    if (out.length >= n) break;
    if (out.every(q => hypot(q.x - p.x, q.z - p.z) > apart)) out.push(p);
  }
  return out;
}

/** One tree of the woods around, the same for everybody who looks from near by: the one with the smallest draw */
function perch(woods, ear, [seed, share, within, moves], m) {
  const when = m.day * 48 + (moves ? floor(m.hour * 2) : 0);
  let best = null;
  let least = 2;
  for (const w of woods) {
    if (hypot(w.x - ear.x, w.z - ear.z) > within) continue;
    if (hash(floor(w.x / 1000), floor(w.z / 1000), seed * 1000 + m.day) >= share) continue;
    const q = hash(w.i, w.j, seed * 20000 + when);
    if (q < least) [best, least] = [w, q];
  }
  return best;
}

/** The places of every voice, before it is asked who can be heard. Each entry: { x, y, z, key, strength? } */
function* sources(found, m, ear) {
  const wet = found.paddies.map(p => ({ ...p, strength: water(p, m.day) })).filter(p => p.strength > .1);
  for (const p of spread(wet, ear, 2, 70)) yield ['treefrog', p];
  for (const p of spread(wet.filter(p => hash(floor(p.x / 48), floor(p.z / 48), 30) < .4), ear, 1, 0)) yield ['pondfrog', p];
  for (const p of spread(wet.filter(p => hash(floor(p.x / 700), floor(p.z / 700), 31) < .3), ear, 1, 0)) yield ['narrowmouth', p];

  // cicadas sit in the shade tree of a village as well
  const trees = [...found.woods, ...found.trees];
  for (const [id, rule] of Object.entries(PERCHED)) {
    const p = KEEN[id](m) > 0 && perch(rule[3] ? found.woods : trees, ear, rule, m);
    if (p) yield [id, p];
  }
  // more than one min-min cicada where there is a wood
  if (KEEN.minmin(m) > 0) {
    const second = perch(trees, ear, [24, 1, 200, false], m);
    if (second) yield ['minmin', second];
  }
  // the lowland cicada: trees by the fields, 7 to 42 m above the sea
  for (const p of spread(trees.filter(w => w.y < 50 && hash(w.i, w.j, 25) < .2), ear, 1, 0)) yield ['mongolica', p];
  for (const [id, [seed, share]] of Object.entries(LOW)) {
    if (KEEN[id](m) > 0) for (const p of spread(found.grass.filter(g => hash(g.i, g.j, seed) < share), ear, 1, 0)) yield [id, p];
  }

  const barley = found.paddies.filter(p => p.crop === BARLEY && p.stage === 'winter');
  for (const p of spread(barley, ear, 1, 0)) yield ['skylark', { ...p, y: p.y + 45 }];
  for (const f of found.geese) {
    const here = present(SEASONS[f.kind], m.month);
    const side = placeAt('geese', f.q, m.hour, m.sun);
    const [x, z] = f.spots[side];
    if (here > 0) yield ['geese', { x, z, key: `${f.spots[0]},${side === FIELD}`, strength: here * Math.min(1, f.n / 20) }];
  }

  for (const p of byDistance(found.cocks, ear).slice(0, 3)) yield ['rooster', p];
  for (const p of byDistance(found.dogs, ear).slice(0, 2)) yield ['dog', p];
  for (const p of byDistance(found.sheds, ear).slice(0, 2)) yield ['cow', p];

  for (const p of spread(found.paddies.filter(p => tilled(p, m.day)), ear, 1, 0)) yield ['tiller', p];
  for (const p of spread(found.paddies.filter(p => reaped(p, m.day)), ear, 1, 0)) yield ['combine', p];
  for (const p of spread([...found.graves, ...found.paddies.filter(mown)].map(p => ({ ...p, key: `${floor(p.x)},${floor(p.z)}` })), ear, 1, 0)) yield ['grasscutter', p];

  for (const s of found.speakers) {
    const at = chimeHour(m.day, n => hash(s.i + m.day * 7, s.j, 40 + n));
    if (at !== null && m.hour >= at && m.hour < at + .1) yield ['chime', { ...s, key: s.key + '@' + m.day }];
  }
  for (const p of byDistance(found.temples, ear).slice(0, 1)) yield ['windbell', p];
  for (const g of found.groves) yield ['bamboo', { ...g, d: max(0, hypot(g.x - ear.x, g.z - ear.z) - g.r) }];
}

/** skip: names of voices that something else in the game plays already */
export function schedule(found, m, ear, skip = new Set()) {
  const floorLevel = floorOf(m);
  const out = [];
  for (const [id, p] of sources(found, m, ear)) {
    if (skip.has(id)) continue;
    const strength = KEEN[id](m) * (p.strength ?? 1);
    if (!(strength > .03)) continue;
    const voice = VOICES[id];
    const d = p.d ?? hypot(p.x - ear.x, (p.y ?? ear.y) - ear.y, p.z - ear.z);
    // a chorus gets thinner. A single animal calls as loud as ever, only less often
    const level = levelAt(voice, d, voice.bed ? strength : 1);
    const key = `${id}:${p.key}`;
    if (level > floorLevel && !out.some(o => o.key === key)) out.push({ voice, key, x: p.x, y: p.y, z: p.z, d, strength, level });
  }
  return out.sort((a, b) => b.level - a.level);
}
