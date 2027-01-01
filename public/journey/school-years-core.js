// The selector uses the same IDs as City stamps. A stamp records a region
// visit, never a school visit. Do not add school coordinates to this directory.
export function albumIndex(data, current, visited) {
  const regions = new Map(), collected = new Set();
  let start, count = 0;
  if (data?.version !== 1 || !Array.isArray(data.regions) || data.regions.length !== 9) {
    throw Error('Unexpected school index');
  }
  for (const [province, page, towns] of data.regions) {
    if (!/^[가-힣]{2}$/.test(province) || regions.has(province) ||
        !/^[a-f0-9]{20}$/.test(page) || !Array.isArray(towns) ||
        !towns.length || towns.length > 32 || new Set(towns).size !== towns.length) {
      throw Error('Unexpected school province');
    }
    regions.set(province, { province, page, towns });
    for (const town of towns) {
      if (!/^[가-힣]{2,8}[시군]$/.test(town)) throw Error('Unexpected school district');
      const id = province + ' ' + town;
      count++;
      if (visited?.[id]) collected.add(id);
      if (id === current || !start) start = { province, town };
    }
  }
  return { regions, start, count, collected };
}

export function schoolPage(source, region) {
  const [province, dates, records] = source;
  if (province !== region.province || !Array.isArray(dates) || !dates.length || dates.length > 64 ||
      !Array.isArray(records) || records.length !== region.towns.length) throw Error('Stale school page');
  for (const date of dates) {
    if (!/^202[56]-\d\d-\d\d$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date) {
      throw Error('Invalid registration date');
    }
  }
  const towns = new Map();
  records.forEach(([district, entries], i) => {
    if (district !== region.towns[i] || !Array.isArray(entries) || !entries.length || entries.length > 100) {
      throw Error('Unexpected school list');
    }
    const names = new Set();
    let previous = 0;
    for (const [year, name, level, ref] of entries) {
      if (!Number.isInteger(ref) || !dates[ref] || !Number.isInteger(year) || year < 1900 ||
          year > Number(dates[ref].slice(0, 4)) || year < previous || names.has(name) ||
          typeof name !== 'string' || !/^[가-힣AB() ,]{2,36}$/.test(name) || ![0,1,2].includes(level)) {
        throw Error('Invalid school entry');
      }
      names.add(name);
      previous = year;
    }
    towns.set(district, entries);
  });
  return { dates, towns };
}

export function filterYears(rows, decade, level) {
  return rows.filter(([year, , grade]) =>
    (!decade || (year >= decade && year < decade + 10)) && (level < 0 || level === grade));
}

// Present at most three names from different years. Keep the archive ordered
// and omit the activity if it could have more than one correct answer.
export function yearChoices(rows, random = Math.random) {
  const years = new Set(), result = [];
  const pool = rows.slice();
  while (pool.length && result.length < 3) {
    const [row] = pool.splice(Math.floor(random() * pool.length), 1);
    if (!years.has(row[0])) result.push(row);
    years.add(row[0]);
  }
  return result.length >= 2 ? result : [];
}
