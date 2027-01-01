import { readNotebook, combineBooks } from './alley/notebook.js';
import { readMoves, mergeMoves } from './move/record.js';
import { readCapsule, mergeCapsule } from './capsule-core.js';
// Optional SWJ1 fields. Keep the shape and merge rule together. Reading builds
// a detached copy, so a failed merge cannot change a running activity.
export function activityFields({ maxEntries, validKey, validString, invalid }) {
  const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const plain = v => validString(v) && !/[<>\u0000-\u001f]/.test(v);
  const key = v => validKey(v) && plain(v) && !Object.hasOwn(Object.prototype, v);
  const local = a => a;
  const earlier = (a, b) => a && b ? Math.min(a, b) : a || b;
  const laterDay = (a, b) => a > b ? a : b;
  const longer = (a, b) => b.length > a.length ? b : a;

  function value(valid, merge = local) {
    return { read(v, path) { if (!valid(v)) invalid(path); return Array.isArray(v) ? [...v] : v; }, merge };
  }
  const optional = rule => ({ ...rule, optional: true });
  const count = value(v => Number.isSafeInteger(v) && v >= 0, Math.max);
  const best = value(v => Number.isFinite(v) && v >= 0, Math.max);
  const stamp = value(v => Number.isFinite(v) && v >= 0, earlier);
  const name = value(v => plain(v) && v.length > 0);
  const day = value(v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v), laterDay);

  function combine(a, b, ruleFor) {
    const out = { ...a };
    for (const k of Object.keys(b)) {
      out[k] = Object.hasOwn(a, k) ? ruleFor(k).merge(a[k], b[k]) : b[k];
    }
    return out;
  }
  function record(fields, merge = (a, b) => combine(a, b, k => fields[k])) {
    return {
      read(v, path) {
        if (!object(v)) invalid(path);
        const out = {};
        for (const k of Object.keys(v)) {
          if (!Object.hasOwn(fields, k)) invalid(path + '.' + k);
          out[k] = fields[k].read(v[k], path + '.' + k);
        }
        for (const k of Object.keys(fields)) {
          if (!fields[k].optional && !Object.hasOwn(v, k)) invalid(path + '.' + k);
        }
        return out;
      },
      merge,
    };
  }
  function map(rule) {
    return {
      read(v, path) {
        if (!object(v) || Object.keys(v).length > maxEntries) invalid(path);
        const out = {};
        for (const k of Object.keys(v)) {
          if (!key(k)) invalid(path);
          out[k] = rule.read(v[k], path + '.' + k);
        }
        return out;
      },
      merge: (a, b) => combine(a, b, () => rule),
    };
  }
  function list(rule, limit, merge = longer, min = 0) {
    return {
      read(v, path) {
        if (!Array.isArray(v) || v.length < min || v.length > limit) invalid(path);
        return v.map((entry, i) => rule.read(entry, path + '[' + i + ']'));
      },
      merge,
    };
  }

  // A bounded collection keeps its display order and must not grow when the
  // same backup is imported twice. Ties prefer the entry on this device.
  function recent(rule, limit, id, compare, newestFirst = false) {
    return list(rule, limit, (a, b) => {
      const unique = new Map();
      for (const item of [...a, ...b]) {
        const k = id(item);
        if (!unique.has(k)) unique.set(k, item);
      }
      const items = [...unique.values()].sort(compare);
      return newestFirst ? items.slice(0, limit) : items.slice(-limit);
    });
  }
  const coordinate = value(v => Number.isFinite(v) && Math.abs(v) <= 1e7);
  const placed = { city: name, x: coordinate, z: coordinate, t: stamp };
  const radius = value(v => v > 0 && v <= 1 && Number.isFinite(v));
  const snowman = record({ ...placed, yaw: coordinate, r1: radius, r2: radius });
  const stone = value(v => Array.isArray(v) && v.length === 4 && v.every(Number.isFinite) &&
    Math.abs(v[0]) <= 12 && Math.abs(v[1]) <= 12 && v[2] > 0 && v[2] <= 1);
  const tower = record({ ...placed, s: list(stone, 12, longer, 3) });
  const location = item => JSON.stringify([item.city, item.x, item.z, item.t]);
  const byTime = (a, b) => a.t - b.t;
  const score = (metric, attempts) => record({
    cities: map(record({ [metric]: best, t: stamp })), [attempts]: count,
  });
  const first = (a, b) => b.t < a.t ? b : a;
  const catchRecord = record({ n: count, best, first: stamp, city: name }, (a, b) => ({
    ...(b.first < a.first ? b : a), n: Math.max(a.n, b.n), best: Math.max(a.best, b.best),
  }));
  const picture = record({ p: name, k: name, t: stamp, l: stamp, n: count }, (a, b) => ({
    ...first(a, b), l: Math.max(a.l, b.l), n: Math.max(a.n, b.n),
  }));
  const weather = record({
    snow: optional(stamp), rain: optional(stamp), done: optional(stamp),
    kind: optional(value(v => v === 'snow' || v === 'rain')),
  }, (a, b) => {
    const earlierStamp = b.done && (!a.done || b.done < a.done) ? b : a;
    const out = { ...earlierStamp };
    for (const k of ['rain', 'snow']) {
      if (a[k] != null || b[k] != null) out[k] = earlier(a[k] ?? 0, b[k] ?? 0);
    }
    return out;
  });

  // Keep one actual day's itinerary. Joining partial trips from two devices
  // could mark a challenge complete without a qualifying journey.
  const leg = value(v => Array.isArray(v) && v.length === 3 && plain(v[0]) && plain(v[1]) &&
    Number.isFinite(v[2]) && v[2] >= 0);
  const hop = record({
    day: optional(day), cities: optional(list(name, 6)), legs: optional(list(leg, 20)),
    days: optional(count), best: optional(count), badge: optional(stamp),
  }, (a, b) => {
    const useB = (b.day || '') > (a.day || '') || (a.day === b.day &&
      (b.cities?.length || 0) > (a.cities?.length || 0));
    const out = { ...(useB ? b : a) };
    for (const k of ['days', 'best']) {
      if (k in a || k in b) out[k] = Math.max(a[k] || 0, b[k] || 0);
    }
    if (a.badge || b.badge) out.badge = earlier(a.badge, b.badge);
    return out;
  });
  const deal = record({ m: name, icon: name, name, price: count, final: count, d: day });
  const biteRun = record({ id: name, day, k: value(v => Number.isInteger(v) && v >= 0 && v <= 4) },
    (a, b) => b.day > a.day || (a.day === b.day && a.id === b.id && b.k > a.k) ? b : a);
  // Classic postcards omit scene. Replace the complete record on merge so
  // a newer city stamp never inherits the previous photo's album lookup.
  const mail = record({ week: name, city: name, spot: name, name, msg: name, at: stamp,
    scene: optional(value(v => v === true)) },
    (a, b) => b.at > a.at ? b : a);

  // Transfer references only. A stop is resolved against the installed
  // catalogue before the regional pass can claim a map pin.
  const sections = new Set(['tourism', 'trails', 'bus', 'ferry', 'delivery']);
  const routeId = v => key(v) && /^[a-zA-Z0-9-]{1,96}$/.test(v);
  function routeIds(limit, min = 0) {
    return value(v => Array.isArray(v) && v.length >= min && v.length <= limit &&
      v.every(routeId) && new Set(v).size === v.length,
      (a, b) => [...new Set([...a, ...b])].slice(0, limit));
  }
  const passPlan = record({
    category: value(v => sections.has(v)),
    ids: routeIds(5, 1),
  }, local);
  const checkpoint = record({
    category: value(v => sections.has(v) || v === 'outings' || v === 'relay'),
    id: value(routeId),
    index: count,
  }, (a, b) => a.category === b.category && a.id === b.id && b.index > a.index ? b : a);

  const passTrip = {
    merge: checkpoint.merge,
    read(v, path) {
      const trip = checkpoint.read(v, path);
      // Market deliveries have one pickup and one drop-off. A stale
      // checkpoint past the drop-off would displace a valid pickup.
      if (trip.category === 'delivery' && trip.id.startsWith('cargo-') && trip.index >= 2) {
        invalid(path + '.index');
      }
      if (trip.category === 'outings') {
        // Reject an impossible winner before comparing checkpoints. Published
        // IDs end in their theme, checked against each pack in save-activities.
        // Leave new themes to the on-demand province loader.
        const local = /-(?:history|culture|market|green|local)$/.test(trip.id);
        if ((local && trip.index >= 3) || (trip.id.endsWith('-link') && trip.index >= 4)) {
          invalid(path + '.index');
        }
      }
      return trip;
    },
  };

  const busRide = record({
    version: count, status: value(v => v === 'idle' || v === 'active' || v === 'alighted'),
    routeId: optional(name), direction: optional(value(v => v === 1 || v === -1)),
    currentVisit: optional(count), reservedVisit: optional(count), alightedAt: optional(count),
    busKey: optional(name), updatedAt: stamp,
  }, (a, b) => (b.updatedAt || 0) >= (a.updatedAt || 0) ? b : a);

  return {
    movingHomes: {
      read(v, path) {
        const clean = readMoves(v);
        if (!clean) invalid(path);
        return clean;
      },
      merge: mergeMoves,
    },
    capsule: {
      read(v, path) {
        const clean = readCapsule(v);
        if (!clean) invalid(path);
        return clean;
      },
      merge: mergeCapsule,
    },
    alleyBook: {
      read(v, path) {
        const out = readNotebook(v);
        if (!out) invalid(path);
        return out;
      },
      merge: combineBooks,
    },
    passPlan, passTrip, busRide: optional(busRide), passFavorites: routeIds(100),
    passStamps: routeIds(500), passOutings: routeIds(500), passMail: routeIds(1200),
    railKm: record({ km: best, n: count }),
    busFare: map(count), hop,
    review: stamp, stars: stamp,
    cine: map(stamp), taste: map(stamp), bites: map(stamp), biteRun,
    album: map(picture), wx: map(weather),
    hero: map(value(v => Number.isInteger(v) && v >= 0 && v <= 3, Math.max)),
    // The trivia index wraps to zero, so a larger value need not be newer.
    trivia: map(value(v => Number.isSafeInteger(v) && v >= 0)),
    mail: {
      read: (v, path) => v === null ? null : mail.read(v, path),
      merge: (a, b) => a && b ? mail.merge(a, b) : a || b,
    },
    hag: map(record({ d: day, n: count })),
    marketPassport: map(value(v => v === 1 || v === 2, Math.max)),
    hagLog: recent(deal, 5, item => JSON.stringify([item.d, item.m]), (a, b) => b.d.localeCompare(a.d), true),
    finds: record({ snacks: map(stamp), nights: map(day) }),
    errands: record({ cities: map(count), day: map(day), done: count, best: optional(count) }),
    cats: record({ coats: map(stamp), cities: map(count) }),
    skips: record({ best: map(count), throws: count }),
    jegi: record({ best: map(count), rounds: count, goal: optional(stamp) }),
    yut: record({ cities: map(record({ w: count, p: count, t: stamp })), games: count }),
    pigeons: record({ cities: map(stamp) }),
    visit: record({ done: map(stamp), best: map(best) }),
    kite: record({ cities: map(stamp), flights: count }),
    fish: record({ log: map(catchRecord), casts: count }),
    clams: record({ log: map(record({ n: count, best, first: stamp })), digs: count }),
    busk: record({ cities: map(record({ t: stamp, title: name }, first)), heard: count, claps: count }),
    picnic: record({
      days: map(list(value(v => Number.isInteger(v) && v >= 0 && v < 5), 5)),
      done: map(stamp), prizes: map(count),
    }),
    snow: record({ cities: map(record({ t: stamp, h: count })), made: count, men: recent(snowman, 20, location, byTime) }),
    stones: record({ cities: map(record({ t: stamp, n: count })), made: count, towers: recent(tower, 30, location, byTime) }),
    fire: record({ sites: map(stamp), shows: count }),
    puddle: record({ cities: map(record({ n: count, best: count, t: stamp })), total: count }),
    bubble: score('d', 'puffs'), plane: score('d', 'throws'), boat: score('d', 'boats'),
    top: score('s', 'spins'), pinwheel: score('r', 'holds'), tuho: score('s', 'games'),
    echo: record({ cities: map(record({ d: best, n: count, t: stamp })), shouts: count }),
    meteor: record({ wishes: count, seen: count, showers: map(count) }),
    bell: record({ rings: count, temples: map(record({ n: count, best: count })) }),
  };
}
