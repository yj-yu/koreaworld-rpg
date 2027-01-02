import { ticket, resumeTour } from './circuit.js';
import { souvenir, souvenirs } from './residence-book.js';
import { seasons } from './residencies.js';

const key = 'koop.shadow.souvenirs.v1';
export const souvenirId = card => card.id + '.' + card.ending;

function outranks(card, prior) {
  if (!prior) return true;
  if (card.score !== prior.score) return card.score > prior.score;
  return card.stops.at(-1).day < prior.stops.at(-1).day;
}

// A placard is just a pointer into a verified ticket. The ticket is
// saved with it so that replay survives a fresh tour or an undo. Do not
// overwrite a newer browser tab or a record that cannot be read.
export function souvenirRack(storage) {
  const cards = new Map();
  let prior, locked = false;
  function unpack(text) {
    if (typeof text !== 'string' || text.length > 350000) return false;
    const rows = JSON.parse(text);
    if (!Array.isArray(rows) || rows.length > seasons.size * 3) return false;
    for (const row of rows) {
      if (!Array.isArray(row) || row.length !== 2) return false;
      const [name, proof] = row;
      if (typeof name !== 'string' || cards.has(name)) return false;
      const story = seasons.get(name.split('.')[0]);
      if (!story) return false;
      const run = resumeTour(proof);
      if (!run) return false;
      const card = souvenir(run, story);
      if (!card || souvenirId(card) !== name) return false;
      cards.set(name, { card, proof });
    }
    return true;
  }
  try {
    prior = storage.getItem(key);
    locked = prior !== null && !unpack(prior);
  } catch {
    locked = true;
  }
  if (locked) cards.clear();
  function persist() {
    if (locked) return;
    try {
      if (storage.getItem(key) !== prior) {
        locked = true;
        return;
      }
      const text = JSON.stringify(Array.from(cards, ([name, record]) => [name, record.proof]));
      storage.setItem(key, text);
      prior = text;
    } catch {
      locked = true;
    }
  }
  function remember(state) {
    if (!state?.log.some(row => row.stamp?.index === 2)) return 0;
    const code = ticket(state);
    const tested = resumeTour(code);
    if (!tested) return 0;
    let changed = 0;
    for (const card of souvenirs(tested)) {
      const name = souvenirId(card);
      if (!outranks(card, cards.get(name)?.card)) continue;
      cards.set(name, { card, proof: code });
      changed++;
    }
    if (changed) persist();
    return changed;
  }
  return {
    remember,
    get size() { return cards.size; },
    get locked() { return locked; },
    records() { return Array.from(cards.values(), row => structuredClone(row)); },
  };
}
