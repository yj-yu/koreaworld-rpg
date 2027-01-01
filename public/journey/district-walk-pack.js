// Literal URLs let the public asset versioner update each province independently.
const files = {
  '경기': new URL('../data/walk-local/gg.json', import.meta.url),
  '강원': new URL('../data/walk-local/gw.json', import.meta.url),
  '충북': new URL('../data/walk-local/cb.json', import.meta.url),
  '충남': new URL('../data/walk-local/cn.json', import.meta.url),
  '전북': new URL('../data/walk-local/jb.json', import.meta.url),
  '전남': new URL('../data/walk-local/jn.json', import.meta.url),
  '경북': new URL('../data/walk-local/gb.json', import.meta.url),
  '경남': new URL('../data/walk-local/gn.json', import.meta.url),
  '제주': new URL('../data/walk-local/jeju.json', import.meta.url),
};

export function incompatible() {
  globalThis.dispatchEvent?.(new Event('koop:skew'));
  throw Error('Unexpected walk catalogue');
}

// Preserve original catalogue indices without allocating arrays up to the highest ID.
export async function readWalkPack(province, fetchData, signal) {
  if (!Object.hasOwn(files, province)) return incompatible();
  const response = await fetchData(files[province], { signal });
  if (signal?.aborted) return;
  if (!response.ok) throw Error('Walk data ' + response.status);
  const data = await response.json();
  if (signal?.aborted) return;
  if (data?.province !== province || data.v !== 1 || !Array.isArray(data.rows) ||
      !data.rows.length || data.rows.length > 128) return incompatible();
  const trees = Object.create(null), heritage = Object.create(null), photos = Object.create(null);
  const sources = [trees, heritage, photos];
  for (const pair of data.rows) {
    if (!Array.isArray(pair) || pair.length !== 2) return incompatible();
    const [ref, row] = pair;
    if (!Number.isSafeInteger(ref) || ref < 0 || !Array.isArray(row)) return incompatible();
    const table = sources[ref % 3], index = Math.floor(ref / 3);
    if (Object.hasOwn(table, index)) return incompatible();
    table[index] = row;
  }
  return { trees, heritage, photos };
}
