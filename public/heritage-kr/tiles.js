// The heritage tiles near a place (public/data/heritage-kr, written by scripts/heritage-kr/bake.mjs). A tile is 16 km wide and holds a few
// kilobytes. Only the tiles under the circle of view are read, and those left behind are dropped, so memory does not grow on a long drive.
let table = null;
const base = 'heritage-kr/';

/** The list of tiles and names of the numbers in them, read once for all readers. */
export const catalogue = env => (table ||= env.json(base + 'index.json').catch(e => { table = null; throw e; }));

/** prefix: 's' for sites, 't' for trees. unpack(row, x, z, i) turns a row into a site; x and z are world metres. */
export function tileReader(index, prefix, unpack) {
  const known = new Set(index[prefix]), held = new Map(), size = index.tile, KEEP = 6;
  let turn = 0;
  const read = (env, key) => {
    const slot = { rows: [], turn }, [tx, tz] = key.split('_').map(Number);
    held.set(key, slot);
    slot.ready = env.json(`${base}${prefix}_${key}.json`).then(
      list => { slot.rows = list.map((row, i) => unpack(row, tx * size + row[1], tz * size + row[2], `${key}:${i}`)).filter(Boolean); },
      () => setTimeout(() => held.get(key) === slot && held.delete(key), 20000));
    return slot;
  };
  return {
    held,
    /** Sites within r of (x, z), into the list out. */
    near(env, x, z, r, out) {
      turn++;
      for (let tx = Math.floor((x - r) / size); tx <= Math.floor((x + r) / size); tx++) for (let tz = Math.floor((z - r) / size); tz <= Math.floor((z + r) / size); tz++) {
        const key = tx + '_' + tz;
        if (!known.has(key)) continue;
        const slot = held.get(key) || read(env, key);
        slot.turn = turn;
        for (const s of slot.rows) if (Math.abs(s.x - x) < r + s.r && Math.abs(s.z - z) < r + s.r) out.push(s);
      }
      if (held.size > KEEP) for (const [key, slot] of held) if (slot.turn !== turn) { held.delete(key); if (held.size <= KEEP) break; }
      return out;
    },
  };
}
