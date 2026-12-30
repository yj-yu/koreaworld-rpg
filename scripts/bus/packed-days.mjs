import { minutes } from './lib.mjs';

function day(d) {
  if (!d) return 0;
  if (typeof d[2] === 'number') return [minutes(d[0]), minutes(d[1]), d[2]];
  if (d.length > 3) return d.map(minutes);
  // Distinguish three exact departures from a first/last/count interval.
  if (d.length === 3) return [...d.map(minutes), -1];
  return [minutes(d[0]), minutes(d.at(-1)), d.length];
}

function exceptSame(value, fallback) {
  return value && value.length === fallback?.length && value.every((v, i) => v === fallback[i])
    ? 0 : value;
}

// In bus-net.dayOf, zero inherits the preceding timetable. A Sunday
// with weekday service still needs its own row if Saturday differs.
// A no-service interval [first, last, 0] is a real timetable.
export function packedDays(route, region) {
  const wd = day(route.wd), sat = day(route.sat), sun = day(route.sun);
  if (region === 'seoul') return [wd, sat, sun];
  return [wd, exceptSame(sat, wd), exceptSame(sun, sat || wd)];
}
