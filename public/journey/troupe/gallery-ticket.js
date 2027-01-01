import { exhibits } from './gallery-calls.js';
import { retrace } from './exhibition.js';
import { inspectBox } from './box-rays.js';
import { beadPlays } from './bead-plays.js';
import { stencilOf } from './stencils.js';
import { lookup } from './venues.js';

// The tour record carries the actual work shown at each venue.
// Neither replay nor audience calculation reads the local collection.
export function galleryEntry(house, path, beads, screen) {
  return [house, path, beads || '-', screen || '-'].join('~');
}

export function checkEntry(text) {
  if (typeof text !== 'string' || text.length > 320) return null;
  const [house, path, beads, screen, extra] = text.split('~');
  const call = exhibits.get(house);
  if (!call || extra !== undefined || !beads || !screen) return null;
  const walk = retrace(call.plan, path);
  if (!walk?.complete) return null;
  if (screen !== '-' && stencilOf(screen)?.index !== call.screen) return null;
  if (beads !== '-' && !inspectBox(beadPlays[call.bead].box, beads)?.complete) return null;
  const both = beads !== '-' && screen !== '-';
  const pieces = Number(beads !== '-') + Number(screen !== '-');
  const efficient = walk.turns <= call.par;
  const stars = 1 + Number(efficient) + Number(both);
  return { call, walk, pieces, efficient, stars };
}

export function admission(state, text) {
  const event = checkEntry(text);
  if (!event || event.call.house !== state.at) return { error: 'unfinished' };
  if (state.log.some(row => row.gallery?.house === state.at)) return { error: 'exhibited' };
  const { walk, stars, pieces, efficient } = event;
  const venue = lookup.get(state.at);
  const size = Math.floor(walk.visited.size / 4);
  const guests = Math.min(venue.seats, 6 + size + pieces * 7 + (efficient ? 4 : 0) + Math.min(state.fame, 5));
  return {
    gallery: { house: state.at, turns: walk.turns, pieces, stars },
    income: guests - 5, guests, fame: stars, wear: 1 + Number(pieces === 2),
  };
}

export function galleryAwards(state) {
  const events = state.log.filter(row => row.gallery).map(row => row.gallery);
  return [
    { title: ['동네 해설사', 'Local docent'], value: events.length, target: 4 },
    { title: ['두 공방의 만남', 'Two workshops'], value: events.filter(row => row.pieces === 2).length, target: 2 },
    { title: ['빛을 잇는 길', 'A trail of light'], value: events.reduce((n, row) => n + row.stars, 0), target: 12 },
  ];
}

export function galleryNotebook(storage) {
  const pages = new Map();
  let previous, locked = false;
  const key = 'koop.shadow.galleries.v1';
  function read(text) {
    if (typeof text !== 'string' || text.length > 1400) return false;
    for (const row of text.split('|')) {
      const [house, path, tail] = row.split('~');
      const call = exhibits.get(house);
      if (!call || pages.has(house) || tail !== undefined) return false;
      const walk = retrace(call.plan, path);
      if (!walk) return false;
      pages.set(house, walk);
    }
    return true;
  }
  try {
    previous = storage.getItem(key);
    locked = previous !== null && !read(previous);
  } catch {
    locked = true;
  }
  if (locked) pages.clear();
  function save(house, path) {
    const walk = retrace(exhibits.get(house)?.plan, path);
    if (!walk) return false;
    pages.set(house, walk);
    if (locked) return true;
    try {
      if (storage.getItem(key) !== previous) {
        locked = true;
        return true;
      }
      const text = Array.from(pages, ([id, entry]) => id + '~' + entry.path).join('|');
      if (previous !== text) storage.setItem(key, text);
      previous = text;
    } catch {
      locked = true;
    }
    return true;
  }
  return {
    save,
    open(house) { return pages.get(house) ?? retrace(exhibits.get(house)?.plan, ''); },
    get locked() { return locked; },
  };
}
