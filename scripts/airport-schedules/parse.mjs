// Upstream schedules.json to the domestic rows KO-OP keeps. Pure: no files, no network.
//   Upstream samples one weekday and one Saturday. DAILY means the flight flew on both, WD or WE on one.
//   Airline names are left out. The flight number is kept as published.
const DAYS = { DAILY: 3, WD: 1, WE: 2 };
const minutes = hhmm => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
  if (!m) throw Error('time ' + JSON.stringify(hhmm));
  return m[1] * 60 + +m[2];
};

/** { release, sampled: [weekday date, weekend date], flights: [[number, from, to, depart min, arrive min, days]] } */
export function parseDomestic(upstream, dataset) {
  const at = Object.fromEntries(upstream.flightFields.map((name, i) => [name, i]));
  for (const name of ['no', 'from', 'to', 'dep', 'arr', 'days', 'scope']) if (!(name in at)) throw Error('upstream lacks the field ' + name);
  const sample = upstream.sources?.domestic;
  if (sample?.id !== dataset) throw Error('domestic rows are no longer from ' + dataset);
  const iso = d => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
  const flights = upstream.flights.filter(f => f[at.scope] === 'domestic').map(f => {
    const days = DAYS[f[at.days]];
    if (!days) throw Error('days ' + JSON.stringify(f[at.days]));
    if (!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(f[at.no])) throw Error('flight number ' + JSON.stringify(f[at.no]));
    return [f[at.no], f[at.from], f[at.to], minutes(f[at.dep]), minutes(f[at.arr]), days];
  });
  const key = ([no, from, to, dep, , days]) => `${from} ${String(dep).padStart(4, '0')} ${to} ${no} ${days}`;
  flights.sort((a, b) => (key(a) < key(b) ? -1 : 1));
  return { release: upstream.builtAt, sampled: [iso(sample.sampleDates.wd), iso(sample.sampleDates.we)], flights };
}

/** Flights a week on each route, the way upstream counts them: a weekday row five times, a weekend row twice. Estimated. */
export function weeklyByRoute(flights) {
  const out = new Map();
  for (const [, from, to, , , days] of flights) out.set(from + '-' + to, (out.get(from + '-' + to) || 0) + (days & 1 ? 5 : 0) + (days & 2 ? 2 : 0));
  return out;
}
