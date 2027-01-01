// Device-local practice notebook. No coins, player identity, movement or
// photo data are written. Store references and choices, not card wording.
import {subjects, synthetic, dayInKorea} from './itinerary.js';
import {provinces} from '../load.js';

export const STORAGE_KEY = 'seoulworld.journey.expeditions.v1';
const MAX_LENGTH = 1024 * 1024;
const known = id => provinces.some(p => p.id === id);
const safeString = (value, max) => typeof value === 'string' && value.length > 0 &&
  value.length <= max && !/[\u0000-\u001f<>]/.test(value);

function tripKey(key, province) {
  if (!safeString(key, 600)) return null;
  try {
    const parts = JSON.parse(key);
    if (!Array.isArray(parts) || !parts.every(p => safeString(p, 256))) return null;
    if (!parts[0]?.startsWith(province.ko + ' ')) return null;
    if (parts.length === 2 && !synthetic.has(parts[1])) return null;
    if (parts.length !== 2 && parts.length !== 3) return null;
    return JSON.stringify(parts) === key ? parts : null;
  } catch {
    return null;
  }
}

function readTrip(raw) {
  if (!raw || !known(raw.region) || !safeString(raw.seed, 100) ||
      typeof raw.en !== 'boolean' || typeof raw.extra !== 'boolean' ||
      !Number.isSafeInteger(raw.time) || raw.time < 0 || raw.time > 8640000000000000 ||
      !safeString(raw.revision, 80)) return null;
  const province = provinces.find(p => p.id === raw.region);
  const {keys, sizes, answers, pending} = raw;
  if (!Array.isArray(keys) || !keys.length || keys.length > 3 ||
      !keys.every(key => tripKey(key, province)) || new Set(keys).size !== keys.length ||
      !Array.isArray(sizes) || sizes.length !== keys.length ||
      !sizes.every(n => Number.isInteger(n) && n >= 3 && n <= 5) ||
      !Array.isArray(answers) || !answers.every(v => [0, 1, 2].includes(v)) ||
      typeof pending !== 'boolean' || (pending && !answers.length)) return null;
  const length = sizes.reduce((a, b) => a + b, 0);
  if (answers.length > length || (answers.length === length && !pending)) return null;
  return {
    region: raw.region, seed: raw.seed, time: raw.time, en: raw.en, extra: raw.extra,
    revision: raw.revision, keys, sizes, answers, pending,
  };
}

function readStamp(raw) {
  if (!raw || !known(raw.region) || typeof raw.kind !== 'string' || !Object.hasOwn(subjects, raw.kind)) return null;
  const province = provinces.find(p => p.id === raw.region);
  const parts = tripKey(raw.key, province);
  if (!parts || (parts.length === 2 ? raw.kind !== parts[1] : synthetic.has(raw.kind))) return null;
  const {correct, total, day, key, region, kind} = raw;
  if (!Number.isInteger(total) || total < 3 || total > 5 ||
      !Number.isInteger(correct) || correct < 0 || correct > total ||
      typeof day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day)) return null;
  const time = Date.parse(day + 'T00:00:00Z');
  if (!Number.isFinite(time) || dayInKorea(time) !== day) return null;
  return {region, cityId: parts[0], key, kind, correct, total, day};
}

function blank() {
  return {version: 1, stamps: [], active: null};
}

export function decode(text) {
  if (!text) return blank();
  if (typeof text !== 'string' || text.length > MAX_LENGTH) return null;
  let value;
  try { value = JSON.parse(text); } catch { return null; }
  if (value?.version !== 1 || !Array.isArray(value.stamps) || value.stamps.length > 5000) return null;
  const result = blank();
  result.active = readTrip(value.active);
  const seen = new Map();
  for (const item of value.stamps) {
    const stamp = readStamp(item);
    if (stamp) retain(result, stamp, seen);
  }
  return result;
}

// A later visit cannot lower a best result. A corrected replay is not
// submitted here. Keep one record for each activity at each source.
function retain(data, stamp, seen) {
  const prior = seen.get(stamp.key);
  if (!prior) {
    seen.set(stamp.key, stamp);
    data.stamps.push(stamp);
    return;
  }
  if (stamp.correct * prior.total > prior.correct * stamp.total) {
    prior.correct = stamp.correct;
    prior.total = stamp.total;
  }
  if (stamp.day > prior.day) prior.day = stamp.day;
}

export function stats(stamps) {
  const cities = new Set(), subjects = new Set(), regions = new Set();
  let perfect = 0;
  for (const stamp of stamps) {
    cities.add(stamp.cityId);
    subjects.add(stamp.kind);
    regions.add(stamp.region);
    if (stamp.correct === stamp.total) perfect++;
  }
  return {cities: cities.size, subjects: subjects.size, regions: regions.size, perfect, visits: stamps.length};
}

export function journal(storage) {
  let enabled = !!storage;
  function fetchNotebook() {
    try {
      const parsed = decode(storage?.getItem(STORAGE_KEY));
      if (parsed) return parsed;
    } catch { /* Browser privacy settings can deny even a read. */ }
    enabled = false;
    return blank();
  }
  let data = fetchNotebook();
  const seen = new Map(data.stamps.map(s => [s.key, s]));
  let original = JSON.stringify(data.active);

  function save() {
    if (!enabled) return;
    const latest = fetchNotebook();
    if (!enabled) return;
    for (const entry of latest.stamps) retain(data, entry, seen);
    // If a different tab started or finished a trip, never overwrite it.
    const changed = JSON.stringify(latest.active) !== original;
    const text = JSON.stringify({...data, active: changed ? latest.active : data.active});
    try {
      if (data.stamps.length > 5000 || text.length > MAX_LENGTH) throw Error('Notebook full');
      storage.setItem(STORAGE_KEY, text);
      if (changed) enabled = false;
      else original = JSON.stringify(data.active);
    } catch {
      enabled = false;
    }
  }

  function resume(meta, session) {
    const saved = readTrip({...meta, ...session.snapshot()});
    if (!saved) throw Error('Invalid trip snapshot');
    data.active = saved;
    save();
  }

  function finish(region, session, time) {
    const summary = session.summary();
    if (session.current() || summary.phase !== 'trip' || summary.answered !== summary.total) return false;
    const day = dayInKorea(time);
    const stamps = summary.visits.map(({stop, correct}) => readStamp({
      region, key: stop.key, kind: stop.kind, correct, total: stop.cards.length, day,
    }));
    if (!stamps.every(Boolean)) return false;
    for (const stamp of stamps) retain(data, stamp, seen);
    data.active = null;
    save();
    return true;
  }

  function discard() {
    data.active = null;
    save();
  }

  return {
    resume, finish, discard,
    get active() { return data.active; },
    get persistent() { return enabled; },
    get stamps() { return data.stamps; },
  };
}
