// The timetable snapshot is immutable. Use zero-copy views on little-endian
// devices. DataView handles uncommon big-endian hosts without an extra copy.
const nativeLE = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
export function decode(buffer, meta, board, compact = false) {
  const data = new DataView(buffer);
  const count = data.getUint32(4, true);
  if (data.getUint32(0, false) !== 0x4b574931 || count !== meta.marker ||
      count > 65535 || data.getUint32(8 + count * 4, true) !== buffer.byteLength) {
    throw Error('Incompatible timetable');
  }
  // For routing, index all validated patterns without materialising their
  // individual views. Boards already select just the desired services.
  const packed = compact && !board && nativeLE;
  const rows = [];
  let pos = 12 + 4 * count;
  const word = at => data.getUint16(at, true);
  const view = (at, length) => nativeLE ? new Uint16Array(buffer, at, length)
    : Uint16Array.from({ length }, (_, i) => word(at + i * 2));
  for (let r = 0; r < count; r++) {
    if (pos !== data.getUint32(8 + r * 4, true)) throw Error('Bad pattern');
    const line = meta.labels[word(pos)], mask = word(pos + 2);
    const n = word(pos + 4), k = word(pos + 6);
    if (!line || !(mask & 127) || n < 2 || !k) throw Error('Bad service');
    const first = pos + 8, times = first + 6 * n;
    // Validate every pattern, including those not shown. A departure
    // board only needs views for lines the passenger can actually board.
    // The requested destination must occur strictly after that visit.
    let end = 0, seen = false, keep = !board;
    for (let at = first; at < times; at += 6) {
      const stop = word(at), arrive = word(at + 2), depart = word(at + 4);
      if (stop >= meta.size || arrive < end || depart < arrive) throw Error('Bad stop');
      end = depart;
      if (!keep) {
        const id = meta.base + stop;
        if (seen && (board.destination == null || board.destination === id)) keep = true;
        if (id === board.id) seen = true;
      }
    }
    let previous = -1;
    for (let j = 0; j < k; j++) {
      const run = word(times + 2 * j);
      if (run >= 2880 || run <= previous) throw Error('Bad departure');
      previous = run;
    }
    if (keep && !packed) rows.push({ line, base: meta.base, days: mask & 127, flags: mask >> 8,
      calls: view(first, 3 * n), runs: view(times, k) });
    pos = times + 2 * k;
  }
  if (pos !== buffer.byteLength) throw Error('Truncated timetable');
  if (!packed) return rows;
  return { words: new Uint16Array(buffer), offsets: new Uint32Array(buffer, 8, count),
    base: meta.base, labels: meta.labels };
}

// Preserve table and service order, including omitted modes. Directory
// lookups and deadline searches index opposite ends of the same calls.
export function patterns(tables) {
  const starts = [];
  let count = 0;
  for (const table of tables) {
    starts.push(count);
    count += table.offsets?.length ?? table.length;
  }
  const rows = new Array(count);
  function visit(shift, add) {
    let id = 0;
    for (const table of tables) {
      const { words, offsets, base } = table;
      if (words) {
        for (let i = 0; i < offsets.length; i++, id++) {
          const head = offsets[i] / 2, size = 3 * (words[head + 2] - 1);
          for (let j = 0; j < size; j += 3) add(base + words[head + 4 + j + shift], id, j + shift);
        }
      } else {
        for (const row of table) {
          rows[id] = row;
          for (let i = 0; i + 3 < row.calls.length; i += 3) add(row.base + row.calls[i + shift], id, i + shift);
          id++;
        }
      }
    }
  }
  // Each search owns its cache. Only services at reached platforms need
  // a pair of views, even for a transfer or a nearby-station retry.
  function rowAt(id) {
    if (rows[id]) return rows[id];
    let t = starts.length - 1;
    while (id < starts[t]) t--;
    const { words, offsets, base, labels } = tables[t], i = id - starts[t];
    const head = offsets[i] / 2, mask = words[head + 1];
    const first = head + 4, times = first + 3 * words[head + 2];
    return rows[id] = { line: labels[words[head]], base, days: mask & 127, flags: mask >> 8,
      calls: new Uint16Array(words.buffer, first * 2, times - first),
      runs: new Uint16Array(words.buffer, times * 2, words[head + 3]) };
  }
  return { visit, rowAt, rows };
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
