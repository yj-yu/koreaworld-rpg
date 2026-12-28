// The timetable snapshot is immutable. Use zero-copy views on little-endian
// devices. DataView handles uncommon big-endian hosts without an extra copy.
const nativeLE = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
export function decode(buffer, meta) {
  const data = new DataView(buffer);
  const count = data.getUint32(4, true);
  if (data.getUint32(0, false) !== 0x4b574931 || count !== meta.marker ||
      count > 65535 || data.getUint32(8 + count * 4, true) !== buffer.byteLength) {
    throw Error('Incompatible timetable');
  }
  const rows = [];
  let pos = 12 + 4 * count;
  const word = at => data.getUint16(at, true);
  const view = (at, length) => nativeLE ? new Uint16Array(buffer, at, length)
    : Uint16Array.from({ length }, (_, i) => word(at + i * 2));
  for (let r = 0; r < count; r++) {
    if (pos !== data.getUint32(8 + r * 4, true)) throw Error('Bad pattern');
    const line = meta.labels[word(pos)], mask = word(pos + 2);
    const n = word(pos + 4), k = word(pos + 6);
    const calls = view(pos + 8, 3 * n), runs = view(pos + 8 + 6 * n, k);
    if (!line || !(mask & 127) || n < 2 || !k) throw Error('Bad service');
    let end = 0;
    for (let j = 0; j < calls.length; j += 3) {
      if (calls[j] >= meta.size || calls[j + 1] < end || calls[j + 2] < calls[j + 1]) throw Error('Bad stop');
      end = calls[j + 2];
    }
    for (let j = 0; j < runs.length; j++) {
      if (runs[j] >= 2880 || (j && runs[j] <= runs[j - 1])) throw Error('Bad departure');
    }
    rows.push({ line, base: meta.base, days: mask & 127, flags: mask >> 8, calls, runs });
    pos += 8 + 6 * n + 2 * k;
  }
  if (pos !== buffer.byteLength) throw Error('Truncated timetable');
  return rows;
}

export function lowerBound(values, minute) {
  let lo = 0, hi = values.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (values[mid] < minute) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// The window is expressed in first-stop times. At a downstream platform
// a Friday 47:55 run can still be boarded early on Sunday. Intersect the
// window with each service day's actual first and last departures.
export function runsOn(days, weekday, day) {
  const index = (weekday + day) % 7;
  return days & (1 << (index < 0 ? index + 7 : index));
}

export function nextRun({ days, runs }, weekday, ready, limit) {
  if (limit < ready) return Infinity;
  const first = runs[0], last = runs[runs.length - 1];
  let result = Infinity;
  for (let day = Math.ceil((ready - last) / 1440); day * 1440 + first <= limit; day++) {
    const start = day * 1440;
    if (start + first >= result) break;
    if (!runsOn(days, weekday, day)) continue;
    const i = ready <= start + first ? 0 : lowerBound(runs, ready - start);
    result = Math.min(result, start + runs[i]);
  }
  return result <= limit ? result : Infinity;
}

// Latest scheduled origin within the inclusive window. A previous service
// day may have a later departure than today's first departures (24:xx).
export function previousRun({ days, runs }, weekday, ready, limit) {
  if (limit < ready) return -Infinity;
  const first = runs[0], last = runs[runs.length - 1];
  let result = -Infinity;
  for (let day = Math.floor((limit - first) / 1440); day * 1440 + last >= ready; day--) {
    const start = day * 1440;
    if (start + last <= result) break;
    if (!runsOn(days, weekday, day)) continue;
    const i = limit >= start + last ? runs.length - 1 : lowerBound(runs, limit - start + 1) - 1;
    result = Math.max(result, start + runs[i]);
  }
  return result >= ready ? result : -Infinity;
}
