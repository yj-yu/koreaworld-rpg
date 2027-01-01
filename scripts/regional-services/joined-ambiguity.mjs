import { compact } from '../../public/app-ext/regional/indexing.js';
import { joinedKey, joinedServices } from '../../public/app-ext/regional/district/query.js';

// Scan actual names rather than enumerate combinations of province aliases,
// optional administrative suffixes and service spellings. A longer literal
// name also matters, e.g. 영양군산 is a prefix of 영양군산촌생활박물관.
export function joinedTable(rows, index) {
  const overlaps = new Set();
  for (const [name] of rows) {
    const key = compact(name);
    const start = key.search(/[시군구]/);
    if (start < 0) continue;
    for (let end = Math.max(3, start + 2); end <= key.length; end++) {
      const prefix = key.slice(0, end);
      if (joinedServices(index, prefix)) overlaps.add(joinedKey(prefix));
    }
  }
  return ',' + [...overlaps].sort().join(',') + ',';
}
