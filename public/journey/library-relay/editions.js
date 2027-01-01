import { libraryAreas } from '../reading-areas.js';

// Each area has four contributors. Each book is earned once regardless
// of the branch or number of deliveries. Keep the small publication record
// independent of the journal's rolling list of best times.
export const chapters = ['exchange', 'collection', 'circuit', 'festival'];
const areas = new Set(libraryAreas.map(([name]) => name));

export function contribute(books, region, mode) {
  const index = chapters.indexOf(mode);
  if (!areas.has(region) || index < 0) return books;
  const old = books[region] || { found:0, edited:0 };
  const found = old.found | (1 << index);
  if (found === old.found) return books;
  return { ...books, [region]:{ found, edited:old.edited } };
}

export function restoreEditions(input, records) {
  let result = {};
  for (const key of areas) {
    const part = input?.[key];
    if (!Number.isInteger(part?.found) || part.found < 1 || part.found > 15) continue;
    const edited = Number.isInteger(part.edited) && part.edited >= 0 &&
      part.edited <= 4 && part.found === 15 ? part.edited : 0;
    result[key] = { found:part.found, edited };
  }
  for (const {region,mode} of records) result = contribute(result,region,mode);
  return result;
}

export function turnPage(books, region, page) {
  if (!areas.has(region) || !Number.isInteger(page) || page < 0 || page >= 4) return null;
  const book = books[region];
  if (book?.found !== 15 || book.edited !== page) return null;
  return { ...books, [region]:{ found:15, edited:page+1 } };
}
