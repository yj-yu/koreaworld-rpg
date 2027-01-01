// Columns follow the national register. Keep composite entries intact.
export const listed = n => typeof n === 'string' ? /[1-9]/.test(n) : n > 0;

export function validate(data) {
  if (data?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Wrong machine data version');
  }
  if (!Array.isArray(data.rows) || !data.rows.length || data.rows.length > 500) throw Error('Wrong machine list');
  const seen = new Set();
  for (const row of data.rows) {
    if (!Array.isArray(row) || row.length !== 5) throw Error('Wrong machine row');
    const [x, z, area, date, stock] = row;
    if (![x, z].every(n => Number.isInteger(n) && Math.abs(n) <= 600000) || seen.has(x + ',' + z) ||
        typeof area !== 'string' || !/^[가-힣]{2}\|[가-힣 ]{2,20}\|[가-힣0-9,]{2,20}$/.test(area) ||
        typeof date !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(date) ||
        new Date(date).toISOString().slice(0, 10) !== date ||
        !Array.isArray(stock) || stock.length !== 8 || !stock.some(listed) ||
        !stock.every(n => n === null || (Number.isInteger(n) && n >= 0 && n < 10000) ||
          (typeof n === 'string' && /^\d{1,4}\+\d{1,4}$/.test(n)))) throw Error('Invalid yard record');
    seen.add(x + ',' + z);
  }
  return data.rows;
}

export function nearest(rows, place, category) {
  const results = [];
  for (const [x, z, area, date, stock] of rows) {
    if (!listed(stock[category]) || x === place.x && z === place.z) continue;
    const d = Math.hypot(x - place.x, z - place.z);
    let i = results.findIndex(other => d < other.d);
    if (i < 0) i = results.length;
    if (i < 3) {
      results.splice(i, 0, { x, z, area, date, value:stock[category], d });
      if (results.length > 3) results.pop();
    }
  }
  return results;
}
