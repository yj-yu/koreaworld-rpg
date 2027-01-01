// Page side: loads the deck tiles around a chunk and picks what its worker needs. A tile that fails leaves the decks at
// their estimated height, as before, and is asked for again with a later chunk.
import { decodeDecks, deckIndex, handoffWindow, TILE, REACH } from './index.js';
const { floor } = Math, CHUNK = 500, AROUND = 1500; // a deck record is kept with its first point

export function createDeckSurvey({ assetUrl, tileFiles }) {
  const good = r => { if (!r.ok) throw Error('Missing deck tile'); return r; };
  const list = tileFiles(1, async (_, signal) => { const { size, tiles } = await good(await fetch(assetUrl('data/regional-decks/index.json'), { signal })).json(); if (size !== TILE) throw Error('Other deck tiles'); return new Set(tiles); });
  const files = tileFiles(12, async (k, signal) => deckIndex(decodeDecks(await good(await fetch(assetUrl(`data/regional-decks/${k}.bin`), { signal })).arrayBuffer())));
  const names = (tx, tz, has) => { const out = [], x = tx * CHUNK, z = tz * CHUNK, r = AROUND + REACH; for (let i = floor((x - r) / TILE); i <= floor((x + CHUNK + r) / TILE); i++) for (let j = floor((z - r) / TILE); j <= floor((z + CHUNK + r) / TILE); j++) if (has.has(i + '_' + j)) out.push(i + '_' + j); return out; };
  return {
    async ready(tx, tz) { const has = await list('all'); if (has) await Promise.all(names(tx, tz, has).map(k => files(k))); },
    of(tx, tz) {
      const has = list.peek('all'); if (!has) return null;
      const T = names(tx, tz, has).map(k => files.peek(k)).filter(Boolean), decks = T.flatMap(t => t.decks(tx, tz));
      if (!decks.length) return null;
      return handoffWindow(decks, T, tx, tz, Math.ceil(AROUND / CHUNK) + 1);
    },
  };
}
