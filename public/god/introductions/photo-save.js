import { fingerprint } from './city-chain.js';
import { splitCase, developPair } from './photo-split.js';

export function filmSettings(index) {
  return { area: Math.floor(index / 9), length: 3 + Math.floor(index / 3) % 3, edition: index % 3 };
}

export function encodePicks(film, picks) {
  if (!developPair(film, picks) || film.sides.some(list => list.length > 31)) return null;
  return picks.map((ids, side) => ids.reduce((mask, id) => mask | (1 << film.sides[side].indexOf(id)), 0));
}

export function decodePicks(film, masks) {
  if (!Array.isArray(masks) || masks.length !== 2 || film.sides.some((list, i) =>
    list.length > 31 || !Number.isInteger(masks[i]) || masks[i] < 0 || masks[i] >= 2 ** list.length)) return null;
  return film.sides.map((ids, n) => ids.filter((_, i) => masks[n] & (1 << i)));
}

// Store only the chosen evidence. Never copy player identifiers, seats,
// counters or completion from a previous session.
export function filmSave(film, index, picks) {
  const masks = encodePicks(film, picks);
  if (!masks || !masks.some(Boolean) || !Number.isInteger(index) || index < 0 || index >= 225) return null;
  const { area, length, edition } = filmSettings(index);
  if (!film.key.startsWith([area, length, edition, ''].join('.'))) return null;
  const body = [index, fingerprint(film.key), ...masks].map(n => n.toString(36)).join('.');
  return 'ROLL1/' + body + '/' + fingerprint(body).toString(36);
}

export function filmRestore(graph, code) {
  if (typeof code !== 'string' || code.length > 60 || !/^ROLL1\/[0-9a-z.]+\/[0-9a-z]+$/.test(code)) return null;
  const [, body, check] = code.split('/');
  if (fingerprint(body).toString(36) !== check) return null;
  const [index, stamp, ...masks] = body.split('.').map(s => parseInt(s, 36));
  if (!Number.isInteger(index) || index < 0 || index >= 225) return null;
  const { area, length, edition } = filmSettings(index);
  const film = splitCase(graph, area, length, edition);
  if (!film || fingerprint(film.key) !== stamp) return null;
  const picks = decodePicks(film, masks);
  if (!picks || filmSave(film, index, picks) !== code) return null;
  return { film, index, picks, masks, code, ...developPair(film, picks) };
}

export function combineFilms(graph, first, second) {
  const a = filmRestore(graph, first);
  const b = filmRestore(graph, second);
  if (!a || !b || a.film.key !== b.film.key) return null;
  // Both devices may have sent a final clue before they lost contact.
  // The same receipt is billed once even if it is in both snapshots.
  const masks = a.masks.map((v, i) => v | b.masks[i]);
  const picks = decodePicks(a.film, masks);
  return filmRestore(graph, filmSave(a.film, a.index, picks));
}

export function filmShelf(capacity = 6) {
  const items = [];
  function keep(code) {
    if (!code) return;
    const existing = items.indexOf(code);
    if (existing >= 0) items.splice(existing, 1);
    items.unshift(code);
    if (items.length > capacity) items.pop();
  }
  return {
    keep, list: () => items.slice(),
    remove(code) {
      const i = items.indexOf(code);
      if (i < 0) return false;
      items.splice(i, 1);
      return true;
    },
  };
}
