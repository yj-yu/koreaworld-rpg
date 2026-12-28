import { lowerBound, runsOn } from './service.js';

const DAY = 1440;

// Compare the journey a passenger can board. Distinct branches with identical
// numbers and start minutes must survive. Compare relative calls in place,
// including dwell, before allocating any objects for the final display.
function compare(a, b) {
  if (a.depart !== b.depart) return a.depart - b.depart;
  if (a.row.line !== b.row.line) return a.row.line < b.row.line ? -1 : 1;
  const x = a.row.calls, y = b.row.calls;
  let i = a.at + 3, j = b.at + 3;
  for (; i < x.length && j < y.length; i += 3, j += 3) {
    const delta = a.row.base + x[i] - (b.row.base + y[j])
      || (a.start + x[i + 1]) - (b.start + y[j + 1])
      || (a.start + x[i + 2]) - (b.start + y[j + 2]);
    if (delta) return delta;
  }
  return (x.length - i) - (y.length - j);
}

function insert(best, option, limit) {
  let lo = 0, hi = best.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1, order = compare(best[mid], option);
    if (order === 0) {
      // The same clock time may be listed as both 24:xx and 00:xx.
      if (option.quality > best[mid].quality) best[mid] = option;
      return;
    }
    if (order < 0) lo = mid + 1;
    else hi = mid;
  }
  if (lo === limit) return;
  if (best.length === limit) best.pop();
  best.splice(lo, 0, option);
}

function display({ row, at, start, depart, estimated, departureEstimated }) {
  const calls = [];
  for (let j = at + 3; j < row.calls.length; j += 3) {
    calls.push({ id: row.base + row.calls[j], arrive: start + row.calls[j + 1], depart: start + row.calls[j + 2] });
  }
  return { depart, line: row.line, departureEstimated, estimated, headsign: calls.at(-1).id, calls };
}

// The board uses today's midnight as zero. Include departures over the
// next 24 hours, but always report the actual last departure today and
// the first tomorrow, even when a screenful of earlier buses hides them.
export function departures(rows, { id, weekday, minute, limit = 20, destination = null }) {
  for (const [value, max] of [[id, Number.MAX_SAFE_INTEGER], [weekday, 6], [minute, DAY - 1], [limit, 100]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw RangeError('Invalid departure search');
  }
  if (destination !== null && (!Number.isSafeInteger(destination) || destination < 0)) {
    throw RangeError('Invalid departure destination');
  }
  const best = [];
  let lastToday = null, nextDay = null;
  let lastEstimated = false, nextEstimated = false;
  for (const row of rows) {
    const { base, calls, runs, days, flags } = row;
    const local = id - base;
    if (local < 0) continue;
    // A destination must occur strictly after this visit to the platform.
    // Filtering at the last occurrence also supports loops back to origin.
    let end = calls.length - 3;
    if (destination !== null) {
      while (end > 0 && base + calls[end] !== destination) end -= 3;
    }
    for (let at = 0; at < end; at += 3) {
      if (calls[at] !== local) continue;
      const elapsed = calls[at + 2], estimated = !!(flags & 1);
      const departureEstimated = !!(flags & 2) || (at > 0 && estimated);
      const quality = Number(!departureEstimated) * 2 + Number(!estimated);
      // Use the departure at the boarding platform, not the first stop.
      // A 25:00 origin can arrive downstream on another calendar day.
      const first = -Math.floor((elapsed + runs.at(-1)) / DAY);
      const last = 1 - Math.floor((elapsed + runs[0]) / DAY);
      for (let day = first; day <= last; day++) {
        if (!runsOn(days, weekday, day)) continue;
        const shift = day * DAY + elapsed;
        const split = lowerBound(runs, DAY - shift);
        if (split > 0) {
          const time = runs[split - 1] + shift;
          // A published departure at the same minute confirms that time even
          // if another service reaching the platform then was interpolated.
          if (time >= 0 && (lastToday === null || time > lastToday || (time === lastToday && lastEstimated))) {
            lastToday = time;
            lastEstimated = departureEstimated;
          }
        }
        if (split < runs.length) {
          const time = runs[split] + shift;
          if (time < 2 * DAY && (nextDay === null || time < nextDay || (time === nextDay && nextEstimated))) {
            nextDay = time;
            nextEstimated = departureEstimated;
          }
        }
        if (!limit) continue;
        for (let i = lowerBound(runs, minute - shift); i < runs.length; i++) {
          const depart = runs[i] + shift;
          if (depart >= minute + DAY || (best.length === limit && depart > best.at(-1).depart)) break;
          insert(best, { row, at, depart, start: depart - elapsed, estimated, departureEstimated, quality }, limit);
        }
      }
    }
  }
  return { items: best.map(display), lastToday, nextDay, lastEstimated, nextEstimated };
}
