// No scene or DOM access. Times are minutes on a Korean service day (03:00 to 26:59).
// Pattern indices are built once per day. Arrival times include intermediate dwell.
import { capitalPlan } from './capital-transit.js';

const distance = (a, b) => Math.hypot((a.lat - b.lat) * 111.2, (a.lon - b.lon) * 111.2 * Math.cos((a.lat + b.lat) * Math.PI / 360));
const pair = (a, b) => a < b ? a + '/' + b : b + '/' + a;
const via = (l, a, b, c) => l + '/' + b + '/' + pair(a, c);
const arc = (l, a, b) => l + '/' + a + '/' + b;
// Summing segments from different boarding stops can give the same bus
// slightly different arrival times. Break ties within a millisecond by transfers.
const earlier = (a, b, metric) => (metric === 'fewest' ? a.changes - b.changes : 0)
  || Math.round(a.at * 60000) - Math.round(b.at * 60000) || a.changes - b.changes;
function heap(metric) {
  const q = [];
  const before = (a, b) => earlier(a, b, metric) < 0;
  return {
    push(item) {
      let i = q.length;
      while (i && before(item, q[(i - 1) >> 1])) {
        q[i] = q[(i - 1) >> 1]; i = (i - 1) >> 1;
      }
      q[i] = item;
    },
    pop() {
      const first = q[0], tail = q.pop();
      if (q.length) {
        let i = 0;
        while (i * 2 + 1 < q.length) {
          let child = i * 2 + 1;
          if (child + 1 < q.length && before(q[child + 1], q[child])) child++;
          if (!before(q[child], tail)) break;
          q[i] = q[child]; i = child;
        }
        q[i] = tail;
      }
      return first;
    },
  };
}

function nextTrain(trips, i, ready) {
  let lo = 0, hi = trips.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (trips[mid][i] < ready) lo = mid + 1;
    else hi = mid;
  }
  return trips[lo];
}

function waitAt(edge, at, day) {
  const weekday = day === 1, h = at / 60;
  const rush = weekday && ((h >= 7.5 && h < 9) || (h >= 18 && h < 20));
  // Outside timetable coverage, use a representative half-headway, never a live ETA.
  const [originFirst, originLast, regular, peak] = edge.hours?.[day - 1] ||
    (edge.bus ? [360, 1320, 30, 25] : [330, edge.seoul && weekday ? 1470 : 1430, edge.seoul ? weekday ? 5.5 : 7 : 10, edge.seoul ? 3 : 5]);
  const first = originFirst + edge.offset, last = originLast + edge.offset;
  // Once the route opens, show its first bus even at distant downstream stops.
  if (at < originFirst - 30 || at > last) return Infinity;
  if (first >= at) return first - at;
  return Math.min(last - at, ((rush && peak) || regular) / 2);
}

// Incheon also has a stand-alone regional dataset. Resolve by line and position
// so similarly named stops and stations on different lines stay separate.
export function capitalMatch(stations, stop) {
  let match = null;
  for (const s of stations) {
    if (!(distance(stop, s) <= .25) || !stop.lines.every(l => s.lines.includes(l))) continue;
    if (match) return null;
    match = s;
  }
  return match;
}

export function createTransitRouter(seoul, regional = null, timetable = null) {
  if (seoul?.services && !seoul.seconds && seoul.lines?.['GTX-A']) seoul = capitalPlan(seoul);
  const stations = new Map(), lines = new Map(), adj = new Map(), branches = new Set(), turns = new Set();
  const aliases = new Map();
  const resolve = id => aliases.get(id) || id;
  const arcs = new Map(), covered = new Set(), days = new Map();
  for (const data of [seoul, regional]) if (data) {
    for (const s of data.stations) {
      if (data === regional && s.region === 'incheon' && seoul?.lines?.['인천1']) {
        const st = capitalMatch(seoul.stations, s);
        if (st) {
          aliases.set(s.id, st.id);
          stations.set(st.id, { ...st, region: s.region });
          continue;
        }
      }
      stations.set(s.id, s); adj.set(s.id, []);
    }
    for (const [l, line] of Object.entries(data.lines)) if (!lines.has(l)) lines.set(l, line);
    for (const [l, pairs] of Object.entries(data.links)) {
      const info = data.lines[l], bus = info.mode === 'bus';
      // The first end of a shuttle edge is the junction. Riding past the
      // first local stop on the branch must not require changing trains.
      for (const [a, b] of data.branch?.[l] || []) branches.add(arc(l, a, b));
      for (const [a, b, c] of data.turnback?.[l] || []) turns.add(via(l, a, b, c));
      let elapsed = 0;
      function connect(a, b, i) {
        a = resolve(a); b = resolve(b);
        const from = stations.get(a), to = stations.get(b);
        if (!from || !to) return;
        const km = distance(from, to), sec = data.seconds?.[l]?.[i];
        const existing = arcs.get(arc(l, a, b));
        if (existing) {
          // Keep the platform graph and its service masks, but retain the
          // operating window and timings from the regional source as well.
          if (data === regional) {
            if (info.hours) existing.hours = info.hours;
            if (sec > 0 && !existing.timed) existing.time = sec / 60;
          }
          return;
        }
        const time = sec > 0 ? sec / 60 + (data === seoul ? .5 : 0) :
          Math.max(1, km * 60 / (bus ? 25 : l === 'GTX-A' ? 115 : 32));
        const offset = bus && info.stops?.[i] === a ? elapsed : 0;
        const entry = { from: a, to: b, line: l, km, time, timed: sec > 0, bus, hours: info.hours, offset, seoul: data === seoul, services: 0 };
        if (bus && info.stops?.[i] === a) elapsed += time;
        adj.get(a).push(entry);
        arcs.set(arc(l, a, b), entry);
      }
      pairs.forEach(([a, b], i) => {
        connect(a, b, i);
        if (!data.oneWay?.[l]?.some(([x, y]) => x === a && y === b)) connect(b, a, i);
      });
    }
    for (const [x, y] of data.walks || []) {
      const a = resolve(x), b = resolve(y);
      if (!stations.has(a) || !stations.has(b)) continue;
      const km = distance(stations.get(a), stations.get(b)) * 1.25;
      for (const [from, to] of [[a, b], [b, a]]) adj.get(from).push({ from, to, line: null, km, time: 1 + km * 60 / 4.5 });
    }
  }
  // A shared trunk is not proof of a through train. Intersect one bit per
  // service on this line as the rider passes successive branches.
  const counts = new Map();
  for (const { line, stops } of seoul?.services || []) {
    const n = counts.get(line) || 0;
    if (n >= 31) throw new Error('Too many service patterns on ' + line);
    counts.set(line, n + 1);
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i];
      const forward = arcs.get(arc(line, a, b)), reverse = arcs.get(arc(line, b, a));
      if (forward) forward.services |= 1 << n;
      if (reverse) reverse.services |= 1 << n;
    }
  }
  for (const run of timetable?.runs || []) {
    const { line, day, path } = run;
    if (!days.has(day)) days.set(day, new Map());
    const index = days.get(day);
    const pathEdges = path.slice(1).map((id, i) => arcs.get(arc(line, path[i], id)));
    if (pathEdges.some(e => !e)) continue; // stale local file during an update
    const services = pathEdges.reduce((mask, edge) => mask & edge.services, -1);
    pathEdges.forEach((edge, i) => {
      covered.add(edge);
      if (!index.has(edge.from)) index.set(edge.from, []);
      index.get(edge.from).push({ run, i, pathEdges, services });
    });
  }
  const boundaryIds = new Set();
  for (const e of covered) {
    if (adj.get(e.to).some(other => other.line === e.line && !covered.has(other))) boundaryIds.add(e.to);
  }
  const changesAt = (p, edge, services = edge.services) => {
    if (!p.prev || !edge.line || (!p.line && !p.prev.prev)) return false;
    if (p.line !== edge.line || p.last === edge.to) return true;
    if (p.services && services && !(p.services & services)) return true;
    const l = edge.line;
    return branches.has(arc(l, p.id, p.last)) || branches.has(arc(l, p.id, edge.to))
      || turns.has(via(l, p.last, p.id, edge.to));
  };
  function route(from, to, { minute = 720, day = 1, mode = 'fast', ignoreHours = false } = {}) {
    from = resolve(from); to = resolve(to);
    if (!stations.has(from) || !stations.has(to) || !Number.isFinite(minute) || minute < 0 || minute >= 1620 || ![1, 2, 3].includes(day)) return null;
    const start = minute < 180 ? minute + 1440 : minute;
    const q = heap(mode), labels = new Map(), boarded = new Map(), patterns = ignoreHours ? null : days.get(day);
    // Keep earlier arrivals with more changes when a later, simpler connection
    // might miss the last train. Estimated branch traversal depends on the incoming edge.
    function offer(p) {
      const key = p.scheduled && !p.loop && !boundaryIds.has(p.id) ? p.id : arc(p.line, p.last, p.id) + '/' + (p.services || 0);
      const old = labels.get(key) || [];
      if (old.some(x => x.at <= p.at && x.changes <= p.changes)) return;
      const keep = old.filter(x => {
        if (p.at > x.at || p.changes > x.changes) return true;
        x.stale = true;
        return false;
      });
      keep.push(p); labels.set(key, keep); q.push(p);
    }
    offer({ id: from, at: start, changes: 0, prev: null });
    for (let p; (p = q.pop());) {
      if (p.stale) continue;
      if (p.id === to) return itinerary(p, start);
      for (const { run, i, pathEdges, services } of patterns?.get(p.id) || []) {
        // Staying on one train is a single expansion, even on a branch.
        // Line 2 changes train numbers at the cut in its circular timetable.
        // Continuing around the loop isn't a transfer to the shuttle branch.
        const through = p.loop && p.line === run.line && i === 0 && run.path[1] !== p.last && !changesAt(p, pathEdges[i]);
        const transfer = !through && (!!p.scheduled || changesAt(p, pathEdges[i], services));
        const ready = p.at + (transfer && p.line ? 4 : 0);
        if (ready < run.trips[0][i] - 30 && ready < 330) continue;
        const trip = nextTrain(run.trips, i, ready);
        if (!trip) continue;
        // Trips in a pattern never overtake. A train already explored from an
        // earlier stop at no greater transfer cost covers this suffix as well.
        const changes = p.changes + Number(transfer);
        const active = !transfer && p.services ? p.services & services : services;
        const seen = boarded.get(run) || [];
        if (seen.some(b => b.active === active && b.i <= i && b.changes <= changes && b.trip[i] <= trip[i])) continue;
        seen.push({ i, trip, changes, active });
        boarded.set(run, seen);
        for (let k = i + 1; k < run.path.length; k++) {
          const id = run.path[k], loop = id === run.path[0] && run.line === '2';
          offer({ prev: p, id, loop, last: run.path[k - 1], line: run.line,
            changes, at: trip[k], departure: trip[i],
            scheduled: true, pathEdges, trip, i, k, transfer, services: active });
        }
      }
      for (const edge of adj.get(p.id)) {
        if (!ignoreHours && covered.has(edge)) continue;
        if (!edge.line && p.line === null) continue;
        const transfer = changesAt(p, edge);
        const ready = p.at + (transfer && p.line ? 4 : 0);
        const wait = edge.line && (!p.line || transfer) ? waitAt(edge, ignoreHours ? 720 : ready, day) : 0;
        if (!Number.isFinite(wait)) continue;
        offer({ prev: p, id: edge.to, last: p.id, line: edge.line, edge, transfer,
          services: !transfer && p.services ? p.services & edge.services : edge.services,
          changes: p.changes + Number(transfer), at: ready + wait + edge.time, departure: ready + wait });
      }
    }
    return null;
  }
  function itinerary(end, start) {
    const parts = [], legs = [];
    let first = end;
    for (; first.prev; first = first.prev) parts.push(first);
    const ids = [first.id];
    for (const p of parts.reverse()) {
      const edges = p.scheduled ? p.pathEdges.slice(p.i, p.k) : [p.edge];
      let leg = legs.at(-1);
      if (!leg || leg.line !== p.line || p.transfer) {
        leg = { line: p.line, ids: [p.prev.id], offsets: [0], km: 0, departure: p.departure, wait: p.departure - p.prev.at, scheduled: !!p.scheduled };
        legs.push(leg);
      }
      edges.forEach((e, i) => {
        leg.ids.push(e.to); ids.push(e.to); leg.km += e.km;
        leg.offsets.push((p.scheduled ? p.trip[p.i + i + 1] : p.at) - leg.departure);
      });
      leg.scheduled &&= !!p.scheduled;
      leg.arrival = p.at;
      leg.minutes = p.at - leg.departure;
    }
    return { ids, legs, minutes: end.at - start, transfers: end.changes, km: legs.reduce((n, a) => n + a.km, 0), arrival: end.at, estimated: true };
  }
  function near(lat, lon, limit = 3, radiusM = 2500) {
    const result = [];
    for (const station of stations.values()) {
      const m = distance(station, { lat, lon }) * 1000;
      if (m <= radiusM) result.push({ station, m });
    }
    return result.sort((a, b) => a.m - b.m).slice(0, limit);
  }
  // Stop boards for regional services with aggregate headways. Use the same
  // directed edges and elapsed minutes as the planner, including after midnight.
  function regionalDepartures(id, minute, day) {
    const at = minute < 180 ? minute + 1440 : minute;
    return (adj.get(resolve(id)) || []).filter(e => e.hours).map(e => {
      const wait = waitAt(e, at, day);
      return { line: e.line, to: e.to, wait: Number.isFinite(wait) ? Math.round(wait) : null };
    }).sort((a, b) => (a.wait ?? Infinity) - (b.wait ?? Infinity));
  }
  return { stations, lines, route, near, regionalDepartures, resolve };
}
