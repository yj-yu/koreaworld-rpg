// Plain weave samples for the existing floor looms. The stripes are game
// exercises, not reproductions of historic textiles or museum programmes.
export const studios = [
  { name: '한산모시관', yarn: 'ramie', warp: '00000000', rows: '00110011' },
  { name: '동자북마을', yarn: 'ramie', warp: '00110011', rows: '01002010' },
  { name: '안동포마을', yarn: 'hemp', warp: '00100010', rows: '110020020011' },
  { name: '치목삼베마을', yarn: 'hemp', warp: '01020102', rows: '012210012210' },
  { name: '함창명주박물관', yarn: 'loom', warp: '01102210', rows: '0121021101120120' },
];

export const fibres = { ramie: '모시', hemp: '삼베', loom: '명주' };
export const threads = ['바탕실', '쪽빛 실', '꼭두서니빛 실'];
export const colours = { ramie: '#eee8cf', hemp: '#ccad75', loom: '#fff5e2' };
export const studioFor = place => studios.find(s => s.name === place.name && place.crafts.includes(s.yarn));

// A pass alternates the shed. Undoing one pass also reverses the shuttle.
export const threadAt = (studio, rows, x, y) =>
  (x + y) % 2 ? rows[y] : studio.warp[x % studio.warp.length];

export function swatch(studio, rows = '', free = false) {
  if (typeof rows !== 'string' || rows.length > studio.rows.length || /[^012]/.test(rows)) return null;
  if (!free && !studio.rows.startsWith(rows)) return null;
  const done = rows.length === studio.rows.length;
  return { rows, free, done, right: rows.length % 2 === 0, next: free || done ? null : Number(studio.rows[rows.length]) };
}

export function pass(studio, work, colour) {
  if (work.done || !Number.isInteger(colour) || colour < 0 || colour >= threads.length) return null;
  return swatch(studio, work.rows + colour, work.free);
}

export function undo(studio, work) {
  return swatch(studio, work.rows.slice(0, -1), work.free);
}

export function clothAt(kept, studio) {
  const rows = kept[studio.name]?.cloth;
  return swatch(studio, rows, true)?.done ? rows : null;
}

// A finished guide unlocks free weaving here. A free design replaces
// only this hall's sample, preserving day, vessel and other visit progress.
export function keepCloth(kept, studio, work) {
  if (!swatch(studio, work.rows, work.free)?.done) return false;
  if (work.free && !clothAt(kept, studio)) return false;
  (kept[studio.name] ||= {}).cloth = work.rows;
  return true;
}
