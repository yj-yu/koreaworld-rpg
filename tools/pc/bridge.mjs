// Offline process boundary for the PC prototype. Reuse game rules and codecs.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seoulHour } from '../../src/session-time.js';
import { kstDate, isRestDay, isSchoolBreak, dayOfYearMs } from '../../public/lib/kr-holidays.js';
import { createPopulation, decodeCapacity, queryLocal, setTerm, stateAt, ACT, ROLE } from '../../public/npc/citizen-sim.js';
import { sunTimes } from '../../public/lib/sun-times.js';
import { sunPosition, moonPosition, moonFraction } from '../../src/sun-pos.js';
import { CORE_VERSION, WEEK_MS, runTo, indicators } from '../../public/economy/econ-core.js';
import { validate, encode, decode } from '../../public/journey/save-code.js';

const read = path => readFileSync(new URL('../../' + path, import.meta.url));
const world = JSON.parse(read('world.json'));
const version = 1;

function checkHeader(input) {
  if (input?.schema !== version || input.world !== world.id) throw Error('unknown world or schema');
}

// Development only. Reconstruct a KST instant, independent of presentation
// quality and frame rate, using the local population model from npc-sim.
function session(input) {
  checkHeader(input);
  const { utcMs, tile, timeline = [] } = input;
  const date = new Date(utcMs);
  if (!Number.isSafeInteger(utcMs) || !Number.isFinite(date.getTime())) throw Error('invalid utcMs');
  if (!Array.isArray(tile) || tile.length !== 2 || !tile.every(Number.isSafeInteger)) throw Error('invalid 500 m tile');
  const base = JSON.parse(read('public/data/economy/national.json'));
  const epoch = Date.parse(base.bakedAt + 'T00:00:00+09:00');
  const week = Math.floor((utcMs - epoch) / WEEK_MS);
  if (week < 0 || week > 1040) throw Error('outside the economy replay window');
  if (!Array.isArray(timeline) || timeline.some((entry, i) => {
    if (!entry) return true;
    const { week, patch } = entry;
    return !Number.isInteger(week) || week < 0 || week > 1040 || (i && week < timeline[i - 1].week) ||
      !patch || Array.isArray(patch) || typeof patch !== 'object' ||
      Object.entries(patch).some(([k, v]) => !Object.hasOwn(base.policy0, k) || !Number.isFinite(v));
  }))
    throw Error('invalid policy timeline');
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
  const { st } = runTo(base, week, timeline, 0, 'korea', epoch);
  const economy = indicators(base, st);
  if (!Object.values(economy).every(Number.isFinite)) throw Error('invalid economic indicators');
  const names = Object.fromEntries(Object.entries(ACT).map(([name, id]) => [id, name]));
  function sample(utcMs) {
    if (kstDate(utcMs).key !== key) throw Error('a daily sample cannot cross KST midnight');
    const hour = seoulHour(utcMs);
    const local = queryLocal(population, nearby, day, rest, hour, { sampleMax: 4096 });
    const citizens = local.sample.map(({ i, chunk, act, role, frac }) => ({
      id: 'sample:' + seed + ':' + i, tile: [cap.tx[chunk], cap.tz[chunk]], activity: names[act], role, progress: frac,
    })).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    return { schema: version, world: world.id, estimated: true, utcMs, kst: { date: key, hour },
      tile, population: { seed, count }, citizens, economyVersion: CORE_VERSION, bakedAt: base.bakedAt, economy };
  }
  return { sample, population, day, rest, names };
}

export function snapshot(input) {
  return session(input).sample(input.utcMs);
}

// Run one KST day with the same population, rule modules and day memo as the
// web client. Only one national policy path changes. It has no effect on NPCs.
export function simulateDay(input, area, offset = 0, wage = 12000) {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(wage) || wage <= 0) throw Error('invalid day or wage');
  const start = input.utcMs - Math.round(seoulHour(input.utcMs) * 3600000) + offset * 86400000;
  const config = { ...input, utcMs: start };
  const { sample, population, day, rest, names } = session(config);
  const samples = Array.from({ length: 48 }, (_, i) => sample(start + i * 1800000));
  const alternativeEconomy = snapshot({ ...config, timeline: [{ week: 1, patch: { minWage: wage } }] }).economy;
  const { anchor, origin } = area;
  const lat = origin.lat - (anchor[2] + 500) / origin.kz;
  const lon = origin.lon + (anchor[0] + 500) / origin.kx;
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
  return { schema: version, world: world.id, journey: known(await decode(code)) };
}

export async function exportJourney(input) {
  checkHeader(input);
  const { schema, world, journey, ...unknown } = input;
  if (Object.keys(unknown).length) throw Error('unsupported journey envelope');
  const valid = known(validate(journey));
  // The game fills optional defaults while reading. Never silently strip
  // new fields added by an editor when writing back an older web format.
  for (const [before, after] of [[journey.trips, valid.trips], [journey.tour, valid.tour],
    [journey.tour?.active, valid.tour?.active]]) {
    if (before && Object.keys(before).some(k => !Object.hasOwn(after, k))) throw Error('unsupported nested journey fields');
  }
  const code = await encode(valid);
  await decode(code); // Also enforce the web reader's size limits.
  return code;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2], raw = readFileSync(0, 'utf8');
  if (mode === 'snapshot') console.log(JSON.stringify(snapshot(JSON.parse(raw))));
  else if (mode === 'import-journey') console.log(JSON.stringify(await importJourney(raw)));
  else if (mode === 'export-journey') console.log(await exportJourney(JSON.parse(raw)));
  else throw Error('expected snapshot, import-journey or export-journey on stdin');
}
