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
