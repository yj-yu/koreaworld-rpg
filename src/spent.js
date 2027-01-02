// Memory given back at once. A finished array otherwise waits for the browser's next big clean up, and while the city loads 130 to
// 180 MB of such arrays pile up (2026-12-23, phone settings at City Hall).

// Empty an array nobody reads again. The caller made it and owns its whole buffer.
export const spent = a => { const b = a?.buffer; if (b instanceof ArrayBuffer && b.byteLength) b.transfer?.(0); };
// The same for an array from elsewhere: only when it does not share its buffer.
export const whole = a => !!a?.buffer && a.byteLength === a.buffer.byteLength;

// Wall packs of a near tile go to the card and are read once more for the parts on the facades (props-ext/facade-relief.js,
// tower-fins.js). Either can come first, so both sides tell when they are finished and the second one empties the arrays.
export const TILE = ['pos', 'detail', 'norm', 'col', 'uv', 'idx'];
const half = new WeakMap();
const finished = (pack, side) => {
  if (!pack) return;
  if ((half.get(pack) ?? side) === side) return void half.set(pack, side);
  half.delete(pack);
  drop(pack);
};
// A pack that no side will read any more: its tile was left before it was drawn.
export const drop = (pack, names = TILE) => { if (pack) for (const f of names) if (whole(pack[f])) spent(pack[f]); };
export const onCard = pack => finished(pack, 'card');
export const wasRead = pack => finished(pack, 'read');

// For a new shape whose arrays nobody else holds: public/lib/geometry-rest.js empties them once the graphics card and the disk have
// the numbers. Code that reads `attribute.array` before that gets the same array, and then it stays a normal one.
export const giveUp = g => {
  for (const a of [...Object.values(g.attributes), g.index]) if (a && '_a' in a) a._own = a._a;
  return g;
};

// The tree lists of one tile (16 numbers a tree). The steps that clear trees hand back the same list, a shorter view of it, a new
// list or none. `note` after a step remembers every buffer the tile has had, `end` empties those that no handle draws from.
// `held`: the lists that stay in use. Only for a tile whose lists nobody else holds (the worker's answer).
export function treeLists(built, names = ['trees0Mats', 'trees1Mats']) {
  const seen = new Set();
  const note = (...lists) => { for (const a of lists) if (a?.buffer instanceof ArrayBuffer) seen.add(a.buffer); };
  const step = () => note(...names.map(n => built[n]));
  step();
  return {
    note: step,
    end(all = [], held = []) {
      note(...all);
      for (const a of held) if (a?.length) seen.delete(a.buffer);
      for (const b of seen) if (b.byteLength) b.transfer?.(0);
      seen.clear();
    },
  };
}
// The tile is taken away: crown, trunk and distant trees drew from the same list, and all of them are detached by now.
export const treesGone = handles => { for (const h of handles || []) if (h.mine) { h.mine = false; spent(h.a); } };
