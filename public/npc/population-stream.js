import { clock, codeBlock, decodeCodes, decodeTile, localRows, tileKey } from './population-clock.js';

export async function readPopulation(key) {
  const r = await fetch(new URL('../population-v1/' + key + '.bin', import.meta.url));
  if (!r.ok) throw Error('Census tile ' + r.status);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

// Coalesce requests while travelling. Only the most recent neighbourhood is posted.
export function populationStream(send, load = readPopulation) {
  let sim, meta, pending, busy = false;
  const cache = new Map();
  let block, blockKey;
  async function tile(key) {
    let t = cache.get(key);
    if (!t) {
      const want = codeBlock(key), near = sim.head && (blockKey === want ? block : load(want).then(decodeCodes));
      const [bytes, codes] = await Promise.all([load(key), near]);
      t = decodeTile(bytes, meta);
      if (codes) { sim.put(t.index, codes.get(key)); block = codes; blockKey = want; }
    }
    cache.delete(key);
    cache.set(key,t);
    if (cache.size > 8) cache.delete(cache.keys().next().value);
    return t;
  }
  return async request => {
    pending = request;
    if (busy) return;
    busy = true;
    try {
      if (!sim) {
        const idx = await load('index');
        meta = JSON.parse(new TextDecoder().decode(idx));
        const bytes = meta.clock ? Uint8Array.from(atob(meta.clock), c => c.charCodeAt(0)) : await load('clock');
        meta.tiles = new Set(meta.tiles);
        sim = clock(new Uint8Array(bytes), meta.walks);
      }
      while (pending) {
        const m = pending;
        pending = null;
        const stats = sim.advance(m), rows = {};
        const groups = new Map();
        for (const [x,z] of m.tiles) {
          const k = tileKey(x,z);
          if (!meta.tiles.has(k)) continue;
          if (!groups.has(k)) groups.set(k,new Set());
          groups.get(k).add(x+','+z);
        }
        for (const [k,chunks] of groups) {
          const t = await tile(k);
          if (pending) break;
          localRows(t,meta,sim,chunks,rows);
        }
        if (pending) continue;
        // Put relatives next to one another before the street's visibility cap.
        // Hash the household to avoid always favouring low NPC identifiers.
        if (stats.weekend) for (const list of Object.values(rows)) {
          list.sort((a,b) => Math.imul(a.household,2654435761)-Math.imul(b.household,2654435761));
        }
        send({t:'census',key:m.key,stats,rows});
      }
    } catch (e) {
      send({t:'census',error:String(e)});
    } finally {
      busy = false;
    }
  };
}
