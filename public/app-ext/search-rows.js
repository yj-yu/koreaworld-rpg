// Keep references to existing names and rows, not a second string copy of every
// label, subtitle and projected coordinate. Only homonyms need an overflow list.
export function searchRows() {
  const db = [], first = new Map(), others = new Map();
  const same = (a, b) => a[3] === b[3] && a[4] === b[4] && a[2] === b[2] && (a[1] ?? '') === (b[1] ?? '');
  function enrich(existing, row) {
    if (row.en) existing.en = row.en;
  }
  // The atlas and journey list load in either order. Use the rail position
  // for the same station, retaining the atlas district for text searches.
  // A heritage station can be marked as a landmark a few metres away.
  const isRail = r => r[2] === 's' && r[1]?.includes('🚄');
  function mergeStation(existing, row) {
    if (!existing[0].endsWith('역')) return false;
    const rail = isRail(row) ? row : isRail(existing) ? existing : null;
    if (!rail) return false;
    const place = rail === row ? existing : row;
    // Wonju's platform and atlas station centre are 47 m apart.
    // Only two station pins may span the full concourse.
    const span = place[2] === 's' ? 60 : 25;
    if ((place[2] !== 's' && place[2] !== 'l') ||
        Math.hypot(place[3] - rail[3], place[4] - rail[4]) > span) return false;
    if (!isRail(place)) {
      const known = !place[1] || (', ' + rail[1] + ', ').includes(', ' + place[1] + ', ');
      existing[1] = known ? rail[1] : place[1] + ', ' + rail[1];
    }
    existing[2] = 's';
    existing[3] = rail[3];
    existing[4] = rail[4];
    // Earlier searches may have cached the old subtitle and location while
    // the second source was loading. Keep the name-only and English caches.
    delete existing.key;
    delete existing.cho;
    delete existing.rma;
    delete existing.north;
    return true;
  }
  function pushDb(row) {
    const name = row[0], prior = first.get(name);
    if (!prior) first.set(name, row);
    else {
      if (same(prior, row) || mergeStation(prior, row)) return enrich(prior, row);
      const list = others.get(name);
      if (list) {
        for (const other of list) if (same(other, row) || mergeStation(other, row)) return enrich(other, row);
        list.push(row);
      } else others.set(name, [row]);
    }
    db.push(row);
  }
  return { db, pushDb };
}

// An empty search or a short initial can match the whole national index.
// Keep a small stable prefix until distance-based deduplication has run.
// Do not deduplicate as rows arrive: A can hide B and B can hide C even
// when A and C are far enough apart to appear together.
export function firstPlaces(scan, appendUnique) {
  const limit = 14, capacity = 2 * limit;
  const rows = [], scores = [], results = [];
  let overflow = false;
  scan((row, score) => {
    let i = rows.length;
    if (i === capacity) {
      overflow = true;
      if (score >= scores[i - 1]) return;
      i--;
    }
    // Equal scores retain source order, including the last retained tie.
    while (i && score < scores[i - 1]) {
      scores[i] = scores[i - 1];
      rows[i] = rows[i - 1];
      i--;
    }
    scores[i] = score;
    rows[i] = row;
  });
  for (const row of rows) {
    appendUnique(results, row);
    if (results.length === limit) return results;
  }
  if (overflow) {
    // A cluster of namesakes consumed the prefix. Only this uncommon case
    // needs the full order. The scan is synchronous and uses the same rows.
    const all = [];
    scan((row, score) => all.push({ row, score }));
    all.sort((a, b) => a.score - b.score);
    for (let i = capacity; i < all.length && results.length < limit; i++) {
      appendUnique(results, all[i].row);
    }
  }
  return results;
}
