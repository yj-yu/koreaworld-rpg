// Upstream schedules.json -> the compact per-city table (pure, no file access). Layout in schema.mjs.
// Nothing is inferred here except the grouping: upstream lists the departures of a station by where the train is
// bound, and trains bound for different stations the same way along the line share a platform face, so their
// counts add up and the earliest first and latest last train stand for that way. Rows naming the station itself
// (arrivals at a terminus) and rows bound for a depot are not departures a passenger can take and are left out.
const DAYS = ['wd', 'sat', 'hol'];

/** 'HH:MM' -> minutes from midnight. Hours run past 24 for trains after midnight, as upstream writes them. */
export function minutesOf(text) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!m || +m[2] > 59 || +m[1] > 29) throw new Error('bad time: ' + text);
  return m[1] * 60 + +m[2];
}

/** Stations in line order, from the links. The line has to be one simple chain once skip and cut are applied. */
export function chainOrder(edges, { skip = [], cut = [] } = {}) {
  const next = new Map(), off = new Set(skip), gone = new Set(cut.flatMap(k => [k, k.split('>').reverse().join('>')]));
  for (const key of Object.keys(edges)) {
    const [a, b] = key.split('>');
    if (gone.has(key) || off.has(a) || off.has(b)) continue;
    for (const [p, q] of [[a, b], [b, a]]) next.set(p, (next.get(p) || new Set()).add(q));
  }
  const ends = [...next].filter(([, n]) => n.size === 1).map(([k]) => k).sort();
  if (ends.length !== 2 || [...next.values()].some(n => n.size > 2)) throw new Error('not a simple chain: ends ' + ends.join(', '));
  const order = [ends[0]];
  for (let at = ends[0], from = null; ;) {
    const to = [...next.get(at)].find(n => n !== from);
    if (to === undefined) break;
    order.push(to); from = at; at = to;
  }
  if (order.length !== next.size) throw new Error('chain leaves stations out');
  return order;
}

/** One upstream line -> { key, name, st, aka?, run, wd, sat?, hol }, plus what was left out (for the bake log). */
export function lineTable(line, conf) {
  const st = chainOrder(line.edges, conf), at = new Map(st.map((n, i) => [n, i])), left = { depot: 0, self: 0, cut: (conf.cut || []).length };
  const tenth = v => { const t = Math.round(v * 10); if (!(t > 0) || Math.abs(t - v * 10) > 1e-6) throw new Error('bad link time ' + v); return t; };
  const link = (a, b) => (line.edges[a + '>' + b] == null ? -1 : tenth(line.edges[a + '>' + b]));
  const run = [st.slice(1).map((b, i) => link(st[i], b)), st.slice(1).map((b, i) => link(b, st[i]))];
  const out = { key: conf.key, name: conf.name, st, ...(conf.aka ? { aka: conf.aka } : {}), run };
  for (const [from, to] of Object.entries(conf.aka || {})) if (!at.has(to) || at.has(from)) throw new Error('bad alias ' + from);
  for (const day of DAYS) {
    if (!st.some(n => line.stations[n]?.[day])) continue;
    const rows = out[day] = new Array(st.length * 6).fill(-1);
    st.forEach((name, i) => {
      for (const [bound, first, last, count] of line.stations[name]?.[day] || []) {
        if (bound === name) { left.self++; continue; }
        if (!at.has(bound)) { if (!(conf.skip || []).includes(bound)) throw new Error('unknown terminus ' + bound); left.depot++; continue; }
        const o = i * 6 + (at.get(bound) > i ? 0 : 3), f = minutesOf(first), l = minutesOf(last);
        if (l < f || !(count >= 1)) throw new Error(`bad row ${name} ${bound}`);
        rows[o] = rows[o] < 0 ? f : Math.min(rows[o], f);
        rows[o + 1] = Math.max(rows[o + 1], l);
        rows[o + 2] = Math.max(rows[o + 2], 0) + count;
      }
    });
  }
  if (!out.wd || !out.hol) throw new Error('weekday or holiday table missing');
  return { table: out, left };
}

/** All lines of one city. */
export function cityTable(up, city, lines, pin) {
  if (up.source !== pin.sourceId) throw new Error('unexpected upstream source ' + up.source);
  const out = {
    v: 1, city, source: pin.attribution, license: pin.license, release: up.dataDate,
    upstream: { repo: pin.repo, commit: pin.commit, path: pin.files.schedules[0], built: up.builtAt },
    note: 'first, last: minutes from midnight (past 1440 after midnight); run: tenths of a minute per link; no headway by time of day upstream, only trains a day',
    lines: {},
  }, left = {};
  for (const [id, conf] of Object.entries(lines)) {
    if (!up.lines[id]) throw new Error('line missing upstream: ' + id);
    const r = lineTable(up.lines[id], conf);
    out.lines[id] = r.table; left[id] = r.left;
  }
  return { table: out, left };
}

/** One line a line, one day a line: small diffs, still compact. */
export function serialize(t) {
  const { lines, ...head } = t, body = Object.entries(lines).map(([id, l]) => {
    const { wd, sat, hol, ...rest } = l, days = Object.entries({ wd, sat, hol }).filter(e => e[1]).map(([d, a]) => `,\n"${d}":${JSON.stringify(a)}`).join('');
    return `"${id}":${JSON.stringify(rest).slice(0, -1)}${days}}`;
  });
  return `${JSON.stringify(head).slice(0, -1)},"lines":{\n${body.join(',\n')}\n}}\n`;
}
