// Keep the exact build key of each regional tile without serializing the
// province-independent path and JSON object slot for every coordinate.
// Single-axis pages such as cycle roads use the directory as the column.
// Sparse columns and unrelated data keep the ordinary lookup.
const tile = /^(data\/[a-z0-9-]+\/(?:(?:[a-z]+_)?(?:0|-?[1-9]\d{0,3})_)?)(0|-?[1-9]\d{0,3})\.json$/;
const empty = '......';

export function pageKeys(data) {
  const direct = {}, columns = new Map(), packed = {};
  for (const [path, key] of Object.entries(data)) {
    const match = tile.exec(path);
    if (!match || !/^[\w-]{6}$/.test(key)) {
      direct[path] = key;
      continue;
    }
    const [, prefix, z] = match;
    if (!columns.has(prefix)) columns.set(prefix, []);
    columns.get(prefix).push([Number(z), key]);
  }
  for (const [prefix, rows] of columns) {
    rows.sort((a, b) => a[0] - b[0]);
    const start = rows[0][0], count = rows.at(-1)[0] - start + 1;
    if (rows.length < 4 || count > 2 * rows.length) {
      for (const [z, key] of rows) direct[prefix + z + '.json'] = key;
      continue;
    }
    const slots = Array(count).fill(empty);
    for (const [z, key] of rows) slots[z - start] = key;
    packed[prefix] = [start, slots.join('')];
  }
  return { direct, packed };
}

// Look up one slot only when requested. Never expand the table at startup.
// Exact decimal spelling excludes aliases like -0 and padded coordinates.
export function lookupSource(data) {
  const { direct, packed } = pageKeys(data);
  return 'const V=' + JSON.stringify(direct) + ',G=' + JSON.stringify(packed) + `;
const key=p=>{if(Object.hasOwn(V,p))return V[p];if(!p.startsWith('data/'))return;
const m=${tile}.exec(p),r=m&&G[m[1]];if(!r)return;
const i=(+m[2]-r[0])*6;if(i>=0&&i<r[1].length&&r[1][i]!=='.')return r[1].slice(i,i+6)};`;
}
