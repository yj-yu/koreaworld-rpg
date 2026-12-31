// A club can leave one show in preparation per region. No money, player
// coordinates or real venue bookings are touched by these local records.
import {advance, keyFor, levels, signature, stages, themeIds, total} from './programme.js';
import {validItems} from './collection-artifacts.js';

const maxBytes = 196608;
const int = n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
const blank = () => ({v:1, active:null, history:[]});

function copyDraft(payload) {
  if (payload == null) return null;
  if (typeof payload !== 'object' || Array.isArray(payload)) return null;
  try {
    const body = JSON.stringify(payload);
    if (body.length > 2048) return null;
    return JSON.parse(body);
  } catch {
    return null;
  }
}

function parseRun(raw, sites, complete, version) {
  if (!raw || !sites.has(raw.venue) || !themeIds.includes(raw.theme) ||
      !levels.includes(raw.level) || !int(raw.seed) || !int(raw.version) ||
      !Array.isArray(raw.scores) || !raw.scores.every(s => levels.includes(s))) return null;
  if (complete ? raw.scores.length !== stages.length : raw.scores.length >= stages.length) return null;
  if (raw.scores.length && !validItems(raw.items,raw.theme)) return null;
  const run = {
    venue:raw.venue, theme:raw.theme, level:raw.level,
    scores:raw.scores.slice(), items:raw.scores.length ? raw.items.slice() : [],
    seed:raw.seed, version:raw.version, saved:null,
  };
  if (complete) {
    run.district = sites.get(raw.venue).district;
    if (!int(raw.visits) || raw.visits < 1) return null;
    run.visits = raw.visits;
  } else if (run.version === version) run.saved = copyDraft(raw.saved);
  return run;
}

export function decode(raw, sites, version) {
  if (raw === null) return blank();
  if (typeof raw !== 'string' || raw.length > maxBytes) return null;
  let value;
  try { value = JSON.parse(raw); } catch { return null; }
  if (value?.v !== 1 || !Array.isArray(value.history) || value.history.length > 512) return null;
  const result = blank();
  const seen = new Set();
  result.active = parseRun(value.active, sites, false, version);
  for (const data of value.history) {
    const run = parseRun(data, sites, true, version);
    if (!run || seen.has(keyFor(run))) continue;
    result.history.push(run);
    seen.add(keyFor(run));
  }
  return result;
}

function device() {
  try { return globalThis.localStorage; } catch { return null; }
}

export function notebook(region, hosts, storage = device()) {
  const key = 'seoulworld-rpg.exhibitions.v1.' + region;
  const sites = new Map(hosts.map(site => [site.id, site]));
  const version = signature(hosts);
  let persistent = !!storage;
  let original = null;
  let data;
  try {
    original = storage?.getItem(key) ?? null;
    data = decode(original, sites, version);
  } catch { persistent = false; }
  if (!data) {
    persistent = false;
    data = blank();
  }

  function write() {
    if (!persistent) return;
    try {
      // A different window may have opened a new tour. Preserve its
      // work and continue this copy in memory rather than roll it back.
      if (storage.getItem(key) !== original) {
        persistent = false;
        return;
      }
      const next = JSON.stringify(data);
      if (next.length > maxBytes) {
        persistent = false;
        return;
      }
      storage.setItem(key,next);
      original = next;
    } catch { persistent = false; }
  }

  function begin(candidate) {
    const run = parseRun(candidate, sites, false, version);
    if (!run || run.scores.length || run.version !== version) return false;
    data.active = run;
    write();
    return true;
  }

  function save(run, state) {
    if (run !== data.active || !run || run.version !== version) return false;
    const saved = copyDraft(state);
    if (!saved) return false;
    run.saved = saved;
    write();
    return true;
  }

  function finish(run, result) {
    if (!run || run !== data.active || run.version !== version) return null;
    const next = advance(run, result, validItems);
    if (!next) return null;
    if (next.scores.length < stages.length) {
      data.active = next;
    } else {
      data.active = null;
      const prior = data.history.find(entry => keyFor(entry) === keyFor(next));
      const best = prior && total(prior) > total(next) ? prior : next;
      const entry = {...best, district:sites.get(next.venue).district,
        visits:Math.min(0xffffffff,(prior?.visits || 0) + 1)};
      data.history = [entry, ...data.history.filter(r => r !== prior)].slice(0,512);
    }
    write();
    return next;
  }

  return {
    begin, finish, save, version,
    discard() { data.active = null; write(); },
    get persistent() { return persistent; },
    get active() { return data.active; },
    get history() { return data.history; },
  };
}
