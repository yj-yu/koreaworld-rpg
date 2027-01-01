import { PAGE_BYTES, MAX_ROWS, MAX_PAGES } from '../../public/app-ext/regional/indexing.js';

// One small directory per province points into the existing spatial index.
// A leaf straddling district boundaries is referenced by each relevant area.
// Only categories that can exceed the page budget need local bounding boxes.
export function districtDirectory(names) {
  if (names[0] !== '' || new Set(names).size !== names.length) throw Error('Bad district names');
  const provinces = new Map();
  const areas = names.map((name, id) => {
    if (!id) return null;
    if (!/^[가-힣 ]+$/.test(name)) throw Error('Invalid district name');
    const province = name.split(' ')[0];
    if (!provinces.has(province)) provinces.set(province, []);
    provinces.get(province).push(id);
    return new Map();
  });
  const next = new Map();

  function add(kind, page, rows) {
    if (!/^[a-z]+$/.test(kind) || page !== (next.get(kind) ?? 0)) throw Error('Unexpected district leaf');
    next.set(kind, page + 1);
    for (const [, x, z, type, id] of rows) {
      if (type !== kind || !Number.isInteger(id) || id < 0 || id >= areas.length ||
          !Number.isFinite(x) || !Number.isFinite(z)) {
        throw Error('Invalid district row');
      }
      if (!id) continue;
      const district = areas[id];
      if (!district.has(kind)) district.set(kind, [kind, 0, [], []]);
      const entry = district.get(kind);
      entry[1]++;
      const [, , pages, bounds] = entry;
      if (pages.at(-1) !== page) {
        pages.push(page);
        bounds.push([x, z, x, z]);
      } else {
        const box = bounds.at(-1);
        box[0] = Math.min(box[0], x);
        box[1] = Math.min(box[1], z);
        box[2] = Math.max(box[2], x);
        box[3] = Math.max(box[3], z);
      }
    }
  }

  function finish(write) {
    const result = [];
    for (const [province, ids] of provinces) {
      let total = 0;
      const rows = ids.map(id => {
        const entries = [...areas[id].values()].map(entry =>
          entry[2].length > MAX_PAGES ? entry : entry.slice(0, 3));
        const count = entries.reduce((n, entry) => n + entry[1], 0);
        total += count;
        return [id, count, entries];
      });
      if (rows.length > MAX_ROWS || Buffer.byteLength(JSON.stringify(rows)) + 1 > PAGE_BYTES) {
        throw Error('District directory too large for ' + province);
      }
      result.push([province, total, write(rows)]);
    }
    return result;
  }
  return { add, finish };
}
