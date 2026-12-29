// The small register is loaded on demand. Districts own one board each and
// pairs of [crop index, count of distinct certificates] in source order.
export function validate(data) {
  if (data?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown crop format');
  }
  const { date, labels, english, rows } = data;
  if (date !== '2026-09-14' || !Array.isArray(labels) || !labels.length || labels.length > 300 ||
      new Set(labels).size !== labels.length ||
      !Array.isArray(english) || english.length !== labels.length ||
      !english.every(name => typeof name === 'string' && /^[a-zA-Z '-]{1,45}$/.test(name)) ||
      !labels.every(name => typeof name === 'string' && /^[가-힣0-9() ]{1,25}$/.test(name)) ||
      !Array.isArray(rows) || !rows.length || rows.length > 250) throw Error('Invalid crop page');
  const areas = new Set(), points = new Set(), totals = new Uint16Array(labels.length);
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 5) throw Error('Invalid board');
    const [area,town,x,z,pairs] = row;
    if (typeof area !== 'string' || !/^[가-힣]{2} [가-힣]{1,9}[시군구]$/.test(area) ||
        typeof town !== 'string' || !/^[가-힣0-9,]{1,15}[읍면]$/.test(town) || areas.has(area) ||
        ![x,z].every(n => Number.isInteger(n) && Math.abs(n) <= 600000) || points.has(x + ',' + z) ||
        !Array.isArray(pairs) || !pairs.length || pairs.length % 2) throw Error('Invalid district');
    areas.add(area);
    points.add(x + ',' + z);
    let previous = -1;
    for (let i=0; i<pairs.length; i+=2) {
      const id = pairs[i], count = pairs[i+1];
      if (!Number.isInteger(id) || id <= previous || id >= labels.length ||
          !Number.isInteger(count) || count < 3 || count > 100000) throw Error('Invalid certificate count');
      totals[id]++;
      previous = id;
    }
  }
  if (totals.includes(0)) throw Error('Unused crop');
  return totals;
}

export function countAt(row, crop) {
  const pairs = row[4];
  for (let i=0; i<pairs.length; i+=2) if (pairs[i] === crop) return pairs[i+1];
  return 0;
}

// A fresh dialog owns these rows. Keep one row per district and reuse its
// certificates, completion key and saved preference. On an older client,
// a pending rural scene or an older register, retain the original pins.
export function localBoards(data, position, boards) {
  const { rows, corrections } = data;
  if (typeof boards !== 'function' || !Array.isArray(corrections) || corrections.length > 64 ||
      !Number.isFinite(position?.x) || !Number.isFinite(position?.z)) return;
  for (const fix of corrections) {
    if (!Array.isArray(fix) || fix.length !== 3 || !Number.isSafeInteger(fix[0]) || !Number.isSafeInteger(fix[1]) ||
        !(fix[2] === null || typeof fix[2] === 'string' && /^[가-힣0-9,]{1,15}[읍면]$/.test(fix[2]))) return;
  }
  const areas = new Map();
  for (const row of rows) areas.set(row[0].replace(' ', '|'), row);
  const { x, z } = position;
  // Signs are grouped by district. Only split a new district key when
  // the prefix changes. A city may include a gu: '경기|용인시 처인구|양지면'.
  let prefix, row, best;
  boards((key, u, v) => {
    if (!prefix || !key.startsWith(prefix)) {
      const space = key.indexOf(' ');
      prefix = key.slice(0, (space < 0 ? key.lastIndexOf('|') : space) + 1);
      row = areas.get(prefix.slice(0,-1));
      best = row && (row[2] - x) ** 2 + (row[3] - z) ** 2;
    }
    const distance = (u - x) ** 2 + (v - z) ** 2;
    if (!row || !(distance < best)) return;
    let town = key.slice(key.lastIndexOf('|') + 1);
    for (const fix of corrections) {
      if (fix[0] === u && fix[1] === v) town = fix[2];
    }
    if (!town) return;
    best = distance;
    row[1] = town;
    row[2] = u;
    row[3] = v;
  });
}

export function ranked(rows, crop, position, visited, preferred) {
  const found = [];
  for (const row of rows) {
    const count = countAt(row, crop);
    if (!count) continue;
    const [area, ,x,z] = row;
    found.push({ row, count, seen:visited.includes(area), d:Math.hypot(position.x-x, position.z-z) });
  }
  return found.sort((a,b) => a.seen - b.seen ||
    Number(b.row[0] === preferred) - Number(a.row[0] === preferred) || a.d - b.d);
}
