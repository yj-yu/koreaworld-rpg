// The heritage tiles near a place (public/data/heritage-kr, written by scripts/heritage-kr/bake.mjs). A tile is 16 km wide and holds a few
// kilobytes. Only the tiles under the circle of view are read, and those left behind are dropped, so memory does not grow on a long drive.
let table = null;
const base = 'heritage-kr/';
const RETRY_MS = 20000, MAX_RETRY_MS = 120000;

/** The list of tiles and names of the numbers in them, read once for all readers. */
export const catalogue = env => (table ||= env.json(base + 'index.json').catch(e => { table = null; throw e; }));

/** prefix: 's' for sites, 't' for trees. unpack(row, x, z, i) turns a row into a site; x and z are world metres. */
export function tileReader(index, prefix, unpack) {
  const known = new Set(index[prefix]), held = new Map(), size = index.tile, KEEP = 6;
  let turn = 0, listening = false;
  const read = async (env, key, tx, tz, slot) => {
    slot.retryAt = 0;
    try {
      const list = await env.json(`${base}${prefix}_${key}.json`, env.signal);
      // Travelling out and back can give the same key a different slot.
      if (held.get(key) !== slot) return;
      if (!Array.isArray(list)) throw Error('Invalid heritage tile');
      const rows = [];
      for (let i = 0; i < list.length; i++) {
        const row = list[i];
        if (!Array.isArray(row) || !Number.isFinite(row[1]) || !Number.isFinite(row[2])) {
          throw Error('Invalid heritage position');
        }
        const site = unpack(row, tx * size + row[1], tz * size + row[2], `${key}:${i}`);
        if (site) rows.push(site);
      }
      slot.rows = rows;
    } catch {
      if (held.get(key) !== slot) return;
      // Retry only on a later visit. Eviction also discards the deadline,
      // so no timer retains a departed tile or wakes an idle browser.
      slot.delay = Math.min(MAX_RETRY_MS, slot.delay ? slot.delay * 2 : RETRY_MS);
      slot.retryAt = performance.now() + slot.delay;
    }
  };
  return {
    held,
    /** Sites within r of (x, z), into the list out. */
    near(env, x, z, r, out) {
      // Each scene owns its readers. The catalogue above is shared and must
      // stay usable when an earlier scene closes during the index request.
      if (env.signal?.aborted) return out;
      if (env.signal && !listening) {
        listening = true;
        env.signal.addEventListener('abort', () => held.clear(), { once: true });
      }
      turn++;
      for (let tx = Math.floor((x - r) / size); tx <= Math.floor((x + r) / size); tx++) for (let tz = Math.floor((z - r) / size); tz <= Math.floor((z + r) / size); tz++) {
        const key = tx + '_' + tz;
        if (!known.has(key)) continue;
        let slot = held.get(key);
        if (!slot) {
          slot = { rows: [], turn };
          held.set(key, slot);
          slot.ready = read(env, key, tx, tz, slot);
        } else if (slot.retryAt && performance.now() >= slot.retryAt) {
          slot.ready = read(env, key, tx, tz, slot);
        }
        slot.turn = turn;
        for (const s of slot.rows) if (Math.abs(s.x - x) < r + s.r && Math.abs(s.z - z) < r + s.r) out.push(s);
      }
      if (held.size > KEEP) for (const [key, slot] of held) if (slot.turn !== turn) { held.delete(key); if (held.size <= KEEP) break; }
      return out;
    },
  };
}
