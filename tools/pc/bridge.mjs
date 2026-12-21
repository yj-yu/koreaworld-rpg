// Offline process boundary for the PC prototype. Reuse game rules and codecs.
import { readFileSync } from 'node:fs';
import { seoulHour } from '../../src/session-time.js';
import { kstDate, isRestDay, isSchoolBreak, dayOfYearMs } from '../../public/lib/kr-holidays.js';
import { createPopulation, decodeCapacity, queryLocal, setTerm, stateAt, ACT, ROLE } from '../../public/npc/citizen-sim.js';
import { sunTimes } from '../../public/lib/sun-times.js';
import { sunPosition, moonPosition, moonFraction } from '../../src/sun-pos.js';
import { CORE_VERSION, WEEK_MS, runTo, indicators } from '../../public/economy/econ-core.js';
import { validate, encode, decode } from '../../public/journey/save-code.js';
import { checkHeader, checkTile, replaySite, version, worldId } from './site.mjs';

const read = path => readFileSync(new URL('../../' + path, import.meta.url));

function checkTime(ms) {
  if (!Number.isSafeInteger(ms) || !Number.isFinite(new Date(ms).getTime())) throw Error('invalid utcMs');
}

function validSetting(policy, key, value) {
  if (!Object.hasOwn(policy, key)) return false;
  if (key === 'autoRate') return typeof value === 'boolean' || value === 0 || value === 1;
  if (value === null) return key === 'rentCapPct' || key === 'commRentCapPct';
  return Number.isFinite(value);
}

// The experiment starts in week 1. Keep week zero and every later change
// except a competing minimum wage, including other fields in the same patch.
function wageTimeline(timeline, wage) {
  const changes = timeline.filter(entry => entry.week === 0);
  changes.push({ week: 1, patch: { minWage: wage } });
  for (const entry of timeline) {
    if (entry.week === 0) continue;
    const { minWage, ...patch } = entry.patch;
    if (Object.keys(patch).length) changes.push({ week: entry.week, patch });
  }
  return changes;
}

// Both the nationwide roster and the Seoul population sample consume the
// same replay. Display scale and PC quality never enter the economic model.
export function nationalEconomy(input) {
  checkHeader(input);
  const { utcMs, timeline = [] } = input;
  checkTime(utcMs);
  const base = JSON.parse(read('public/data/economy/national.json'));
  const epoch = Date.parse(base.bakedAt + 'T00:00:00+09:00');
  const week = Math.floor((utcMs - epoch) / WEEK_MS);
  if (week < 0 || week > 1040) throw Error('outside the economy replay window');
  if (!Array.isArray(timeline) || timeline.some((entry, i) => {
    if (!entry) return true;
    const { week, patch } = entry;
    return !Number.isInteger(week) || week < 0 || week > 1040 || (i && week < timeline[i - 1].week) ||
      !patch || Array.isArray(patch) || typeof patch !== 'object' ||
      Object.entries(patch).some(([k, v]) => !validSetting(base.policy0, k, v));
  }))
    throw Error('invalid policy timeline');
  function replay(changes) {
    const { st } = runTo(base, week, changes, 0, 'korea', epoch);
    const economy = indicators(base, st);
    if (!Object.values(economy).every(Number.isFinite)) throw Error('invalid economic indicators');
    return { st, economy };
  }
  const compareWage = wage => replay(wageTimeline(timeline, wage)).economy;
  return { base, week, ...replay(timeline), compareWage };
}

// Development only. Reconstruct a KST instant, independent of presentation
// quality and frame rate, using the local population model from npc-sim.
function session(input) {
  const { base, economy, compareWage } = nationalEconomy(input);
  const { utcMs, tile } = input;
  checkTile(tile);
  const data = read('public/data/citizens/capacity.bin');
  const cap = decodeCapacity(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
  const { y, m, d, key } = kstDate(utcMs), rest = isRestDay(utcMs);
  const day = (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5;
  const seed = 2026, count = 60000;
  const population = createPopulation(cap, { count, seed });
  const nearby = [];
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const i = population.idx.get((tile[0] + dx) + ',' + (tile[1] + dz));
    if (i !== undefined) nearby.push(i);
  }
  if (!nearby.length) throw Error('outside Seoul sample');
  setTerm((day, uni) => isSchoolBreak(dayOfYearMs(day, y), uni));
  const names = Object.fromEntries(Object.entries(ACT).map(([name, id]) => [id, name]));
  function sample(utcMs) {
    if (kstDate(utcMs).key !== key) throw Error('a daily sample cannot cross KST midnight');
    const hour = seoulHour(utcMs);
    const local = queryLocal(population, nearby, day, rest, hour, { sampleMax: 4096 });
    const citizens = local.sample.map(({ i, chunk, act, role, frac }) => ({
      id: 'sample:' + seed + ':' + i, tile: [cap.tx[chunk], cap.tz[chunk]], activity: names[act], role, progress: frac,
    })).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    return { schema: version, world: worldId, estimated: true, utcMs, kst: { date: key, hour },
      tile, population: { seed, count }, citizens, economyVersion: CORE_VERSION, bakedAt: base.bakedAt, economy };
  }
  return { sample, population, day, rest, names, compareWage };
}

export function snapshot(input) {
  return session(input).sample(input.utcMs);
}

// Run one KST day with the same population, rule modules and day memo as the
// web client. Only one national policy path changes. It has no effect on NPCs.
export function simulateDay(input, area, offset = 0, wage = 12000) {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(wage) || wage <= 0) throw Error('invalid day or wage');
  const { lat, lon } = replaySite(input, area);
  checkTime(input.utcMs);
  const start = input.utcMs - Math.round(seoulHour(input.utcMs) * 3600000) + offset * 86400000;
  const config = { ...input, utcMs: start };
  const { sample, population, day, rest, names, compareWage } = session(config);
  const samples = Array.from({ length: 48 }, (_, i) => sample(start + i * 1800000));
  const alternativeEconomy = compareWage(wage);
  const residents = [];
  const roles = Object.keys(ROLE);
  const home = population.idx.get(input.tile.join(','));
  const seg = new Float32Array(128);
  for (let i = 0; i < population.N && residents.length < roles.length; i++) {
    if (population.home[i] !== home) continue;
    const role = roles.find(k => ROLE[k] === population.role[i]);
    if (residents.some(row => row.role === role)) continue;
    const activity = samples.map(s => names[stateAt(population, i, day, rest, s.kst.hour, seg, [])[0]]);
    residents.push({ id: 'sample:' + samples[0].population.seed + ':' + i, role, activity });
  }
  // Altitude above the horizon and clockwise azimuth from true north.
  // Direction and phase use the same functions as the web sky at this instant.
  const track = samples.map(({ utcMs }) => ({
    sun: sunPosition(utcMs, lat, lon), moon: moonPosition(utcMs, lat, lon), phase: moonFraction(utcMs),
  }));
  const sun = { ...sunTimes(lat, lon, start), lat, lon, track };
  return { offset, wage, sun, samples, alternativeEconomy, residents };
}

function known({ data, dropped }) {
  if (dropped.length) throw Error('unsupported journey fields: ' + dropped.join(', '));
  return data;
}

export async function importJourney(code) {
  return { schema: version, world: worldId, journey: known(await decode(code)) };
}

export async function exportJourney(input) {
  checkHeader(input);
  const { schema, world, journey, ...unknown } = input;
  if (Object.keys(unknown).length) throw Error('unsupported journey envelope');
  // Check the original record before encoding can omit fields. Import uses
  // the same check on the decoder's report, including nested fields.
  const valid = known(validate(journey));
  const code = await encode(valid);
  await decode(code); // Also enforce the web reader's size limits.
  return code;
}

if (import.meta.main) {
  const mode = process.argv[2], raw = readFileSync(0, 'utf8');
  if (mode === 'snapshot') console.log(JSON.stringify(snapshot(JSON.parse(raw))));
  else if (mode === 'import-journey') console.log(JSON.stringify(await importJourney(raw)));
  else if (mode === 'export-journey') console.log(await exportJourney(JSON.parse(raw)));
  else throw Error('expected snapshot, import-journey or export-journey on stdin');
}
