import { validDraft } from './parcel-logic.js';
import { cardAccess, restoreCards, validImpression } from './impressions.js';
import { betterPreserved } from './conservation.js';
import { pressOrder, pressChange, pressRecord } from './press.js';
import { chapters, restoreEditions, contribute, turnPage } from './editions.js';
import { libraryAreas } from '../reading-areas.js';
import { dispatch, pin, shifts } from './dispatch.js';
import { packRun, resumeRun, terminal } from './run.js';

// One active courier and the best itinerary for each of the last 64 routes.
// Store the handoffs, never caller-provided distances or inventory counts.
export const RECORD_LIMIT = 64;
const regions = new Set(libraryAreas.map(([name]) => name));

export function routeFromKey(key) {
  if (typeof key !== 'string' || key.length > 128) return null;
  const [mode, ...pins] = key.split('/');
  if (!Object.hasOwn(shifts, mode) || pins.length !== shifts[mode].stops) return null;
  const stops = [];
  for (const name of pins) {
    if (!/^-?\d{1,6},-?\d{1,6}$/.test(name)) return null;
    const [x, z] = name.split(',').map(Number);
    stops.push({ name, x, z });
  }
  // Restore the historical route without fetching an inactive province.
  // dispatch also checks the stable stop ordering and minimum spacing.
  const route = dispatch(stops, stops[0], mode);
  return route?.key === key ? route : null;
}

function validShelf(text, route) {
  if (typeof text !== 'string' || text.length !== route.orders.length) return false;
  return [...text].sort().join('') === route.orders.map(o => o.index).join('');
}

// A rehearsal can guide a live trip, but never becomes proof of delivery.
// A different pickup or a damaged plan drops guidance only.
function matchingPlan(route, state, plan) {
  if (!plan || !Array.isArray(plan.log) || plan.log[0]?.[0] !== 0) return null;
  const end = resumeRun(route, plan);
  if (!end || !terminal(route,end) || end.log.length <= state.log.length) return null;
  for (const [i, [at,take]] of state.log.entries()) {
    if (end.log[i][0] !== at || end.log[i][1] !== take) return null;
  }
  return packRun(route,end);
}

function replay(entry) {
  if (!regions.has(entry?.region)) return null;
  const route = routeFromKey(entry.run?.key);
  if (!route) return null;
  const state = resumeRun(route, entry.run);
  if (!state) return null;
  const { region } = entry;
  const run = packRun(route,state);
  const preserved = terminal(route,state) ? betterPreserved(route,run,entry.preserved) : null;
  return {
    region,
    shelf: terminal(route, state) && validShelf(entry.shelf, route) ? entry.shelf : null,
    preserved: preserved && preserved !== run ? packRun(route,preserved) : preserved,
    plan: matchingPlan(route, state, entry.plan),
    run,
    home: pin(route.stops[0]),
    complete: terminal(route, state),
    result: {
      region, key: route.key, mode: route.mode,
      metres: state.metres, visits: state.log.length
    }
  };
}

function sameTrip(a, b) {
  return a.region === b.region && a.run.key === b.run.key;
}

// Most recently finished first. A slower repeat refreshes recency but keeps
// the previous best. Ties in length prefer fewer counter visits.
function archive(records, entry) {
  const other = records.find(r => sameTrip(r, entry));
  if (other) {
    const preserved = betterPreserved(routeFromKey(entry.run.key),entry.preserved,other.preserved);
    if (!entry.shelf) entry.shelf = other.shelf;
    const delta = entry.result.metres - other.result.metres;
    if (delta > 1e-6 || (Math.abs(delta) <= 1e-6 && entry.result.visits >= other.result.visits))
      entry = { ...other };
    entry.preserved = preserved;
  }
  return [entry, ...records.filter(r => !sameTrip(r, entry))].slice(0, RECORD_LIMIT);
}

function extendsRun(previous, next) {
  return sameTrip(previous, next) && previous.run.log.every(([at, take], i) =>
    next.run.log[i]?.[0] === at && next.run.log[i][1] === take);
}

function encode(entry) {
  if (!entry) return null;
  const row = { region: entry.region, run: entry.run };
  if (entry.preserved && entry.preserved !== entry.run) row.preserved = entry.preserved;
  if (entry.plan) row.plan = entry.plan;
  if (entry.shelf) row.shelf = entry.shelf;
  return row;
}

// A newer courier may extend an individual trip without replacing the
// envelope version. Repacking a log would silently erase those additions.
// Ordinary malformed handoffs can still be ignored by replay().
function needsNewReader(entry) {
  if (!entry || typeof entry !== 'object') return false;
  if (Object.keys(entry).some(k => k !== 'region' && k !== 'run' && k !== 'shelf' && k !== 'plan' && k !== 'preserved')) return true;
  return [entry.run, entry.plan, entry.preserved].some(run => !!run && typeof run === 'object' && (
    (run.v != null && run.v !== 1) ||
    Object.keys(run).some(k => k !== 'v' && k !== 'key' && k !== 'log')
  ));
}

// A newer client can add shows or attach notes to a book without
// changing the save version. Carry these fields through without making
// them playable here. Never spread a broken string or list as a map.
function fields(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

// read returns parsed JSON, or null for an empty slot. Both callbacks are
// synchronous. The old slot remains usable when storage is full or unavailable.
export function createJournal(read, write) {
  let editions = {};
  let stages = {};
  let bindings = {};
  let cards = {};
  let manifests = {};
  const showIds = new Set(['sky','tide','gate','echo','bus']);
  const manifestSize = id=>id==='final' ? 5 : showIds.has(id) ? 3 : 0;
  let active = null, records = [], revision = 0, expected, blocked = false;
  try {
    const data = read();
    expected = JSON.stringify(data);
    if (data != null) {
      // Never overwrite a newer save format with an empty older journal.
      if (data.v !== 1) blocked = true;
      else {
        // Keep existing known records readable, even when we cannot write.
        blocked = needsNewReader(data.active) || (Array.isArray(data.records) &&
          (data.records.length > RECORD_LIMIT || data.records.some(needsNewReader)));
        if (Number.isSafeInteger(data.revision) && data.revision >= 0) revision = data.revision;
        if (Array.isArray(data.records)) {
          for (const row of data.records.slice(0, RECORD_LIMIT).reverse()) {
            const record = replay(row);
            if (record?.complete) records = archive(records, record);
          }
        }
        const trip = replay(data.active);
        if (trip?.complete) records = archive(records, trip);
        else active = trip;
        for (const id of showIds) {
          const offsets = data.stages?.[id];
          if (typeof offsets === 'string' && /^[0-7]{3}$/.test(offsets)) stages[id] = offsets;
        }
        if (data.mail != null) {
          const drafts = data.mail.drafts;
          if (data.mail.v !== 1 || !drafts || typeof drafts!=='object' || Array.isArray(drafts)) blocked = true;
          else for (const [id,value] of Object.entries(drafts)) {
            const size = manifestSize(id);
            if (!size) blocked = true;
            else if (validDraft(size,value)) manifests[id] = value;
          }
        }
        if (data.cards != null) {
          if (data.cards.v !== 1) blocked = true;
          else cards = restoreCards(data.cards.boards,regions);
        }
        if (data.bindings != null) {
          if (data.bindings.v !== 1) blocked = true;
          else bindings = fields(data.bindings.books);
        }
        editions = restoreEditions(data.editions, records.map(r=>r.result));
      }
    }
  } catch {
    blocked = true;
  }

  function commit(trip,nextRecords,changes={}) {
    const { nextEditions=editions, nextStages=stages, nextBindings=bindings,
      nextCards=cards, nextManifests=manifests } = changes;
    if (blocked || revision === Number.MAX_SAFE_INTEGER) return false;
    try {
      // A tab that slept through a different trip must refresh first.
      // This detects stale snapshots, not simultaneous cross-tab writes.
      const current = read();
      if (JSON.stringify(current) !== expected) return false;
      // Only known chapters participate in play. Keep unrecognized regions
      // and per-book notes when serializing a reader's new progress.
      const books = { ...fields(current?.editions) };
      for (const [region, progress] of Object.entries(nextEditions))
        books[region] = { ...fields(books[region]), ...progress };
      const data = {
        ...current, v: 1, revision: revision + 1,
        stages: { ...fields(current?.stages), ...nextStages }, editions: books,
        active: encode(trip), records: nextRecords.map(encode)
      };
      if (Object.keys(nextBindings).length) data.bindings = { ...current?.bindings, v:1, books:nextBindings };
      if (Object.keys(nextCards).length) data.cards = {
        ...current?.cards, v:1, boards:{ ...fields(current?.cards?.boards), ...nextCards }
      };
      if (Object.keys(nextManifests).length) data.mail = { ...current?.mail, v:1, drafts:nextManifests };
      const text = JSON.stringify(data);
      if (write(JSON.parse(text), expected) === false) return false;
      expected = text;
      revision = data.revision;
      active = trip;
      records = nextRecords;
      editions = nextEditions;
      stages = nextStages;
      bindings = nextBindings;
      cards = nextCards;
      manifests = nextManifests;
      return true;
    } catch {
      return false;
    }
  }

  function save(region, route, state) {
    // Replay before packing so an incorrectly shaped log cannot be normalized
    // into an apparently legal handoff.
    const next = replay({ region, run: { v: 1, key: route?.key, log: state?.log } });
    if (!next || next.result.mode !== route.mode) return false;
    if (active && !extendsRun(active, next)) return false;
    if (next.complete) {
      if (!active) return false;
      return commit(null, archive(records, next), {nextEditions:contribute(editions, region, route.mode)});
    }
    if (active?.plan) next.plan = matchingPlan(route,next.run,active.plan);
    return commit(next, records);
  }

  function binding(region,mode) {
    const job = pressOrder(region,mode);
    if (!job || !(editions[region]?.found & (1 << chapters.indexOf(mode)))) return null;
    return pressRecord(job,bindings[region]?.[mode]);
  }

  return {
    manifest(id) {
      return manifestSize(id) ? manifests[id] ?? null : null;
    },
    fileManifest(id,value) {
      if (!validDraft(manifestSize(id),value)) return false;
      return commit(active,records,{nextManifests:{...manifests,[id]:value}});
    },
    binding,
    card(region,side) {
      if (!regions.has(region) || !cardAccess(binding,region,side)) return null;
      return cards[region]?.[side] ?? '';
    },
    stamp(region,side,board) {
      if (!regions.has(region) || !validImpression(side,board) ||
          !cardAccess(binding,region,side)) return false;
      const pair = cards[region]?.slice() || [null,null];
      pair[side] = board;
      return commit(active,records,{nextCards:{ ...cards,[region]:pair }});
    },
    bind(region,mode,move) {
      const job = pressOrder(region,mode);
      if (!job || !(editions[region]?.found & (1 << chapters.indexOf(mode)))) return false;
      const next = pressChange(job,bindings[region]?.[mode],move);
      if (!next) return false;
      return commit(active,records,{nextBindings:{
        ...bindings, [region]:{
          ...fields(bindings[region]), [mode]:{ ...fields(bindings[region]?.[mode]), ...next }
        }
      }});
    },
    stage(id) {
      return showIds.has(id) ? stages[id] : undefined;
    },
    turn(id,offsets) {
      if (!showIds.has(id) || typeof offsets !== 'string' || !/^[0-7]{3}$/.test(offsets)) return false;
      return commit(active,records,{nextStages:{ ...stages, [id]:offsets }});
    },
    edition(region) {
      return Object.hasOwn(editions, region) ? { ...editions[region] } : { found:0, edited:0 };
    },
    publish(region, page) {
      const next = turnPage(editions,region,page);
      return !!next && commit(active,records,{nextEditions:next});
    },
    plan(route) {
      if (!active?.plan || active.run.key !== route?.key) return null;
      return resumeRun(route,active.plan);
    },
    guide(region, route, start, plan) {
      const entry = replay({ region, run:packRun(route,start), plan });
      if (!entry?.plan || entry.complete) return false;
      if (active ? (!extendsRun(active,entry) || active.run.log.length !== entry.run.log.length)
        : entry.run.log.length !== 0) return false;
      return commit(entry,records);
    },
    unguided() {
      return !!active?.plan && commit({ ...active, plan:null },records);
    },
    active() {
      return active && { region: active.region, mode: active.result.mode, home: active.home };
    },
    shelf(region, key) {
      return records.find(r => r.region === region && r.run.key === key)?.shelf ?? null;
    },
    arrange(region, key, shelf) {
      const entry = records.find(r => r.region === region && r.run.key === key);
      if (!entry || !validShelf(shelf, routeFromKey(key))) return false;
      return commit(active, records.map(r => r === entry ? { ...r, shelf } : r));
    },
    preserved(region,key) {
      const entry = records.find(r=>r.region === region && r.run.key === key);
      return entry?.preserved ? packRun(routeFromKey(key),entry.preserved) : null;
    },
    best(region,key) {
      const record = records.find(r=>r.region === region && r.run.key === key);
      return record ? packRun(routeFromKey(key),record.run) : null;
    },
    records: () => records.map(entry => ({ ...entry.result })),
    resume(route) {
      if (!active || route?.key !== active.run.key) return null;
      return resumeRun(route, active.run);
    },
    save,
    cancel(route) {
      return !!active && route?.key === active.run.key && commit(null, records);
    },
    // Explicitly confirmed abandonment after a catalogue update removes a
    // stop. No route reconstruction from the current directory is required.
    discard: () => !!active && commit(null, records)
  };
}
