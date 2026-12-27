// Raised parts on the walls of the larger buildings in 낙원동 and 경운동. Only used to bake
// worker table 20, so they join the near mesh of the tile and cost no draw (about 10,000 triangles in all, spread over two tiles). Each key is the
// `frontage` of an entry in data/jongno/nakwon.json, then an edge of its outline, whose length
// stands beside it. Photographs looked at are named there; all depths are estimates.
import { wall, rgb } from '../snu-station/upper-fronts.mjs';

const white = rgb('eceae3'), pale = rgb('d9d3c7'), cream = rgb('eadfca'), teal = rgb('55b4b8'), deep = rgb('23737c');
const dark = rgb('343a41'), taupe = rgb('978b80'), brown = rgb('6f5748'), rose = rgb('eec9cd'), sand = rgb('dccdb2');
const BOXED = 3;   // storeys whose parts are solid. Higher up a flat strip looks the same from the street.

// The storeys of the worker: they divide the wall below the parapet of 0.9 m.
const line = (height, floors, f) => (height - .9) * f / floors;
function start(width, height, floors) {
  const base = wall(width), at = f => line(height, floors, f), pitch = at(1);
  const strip = (f, a, b, colour, front) => base.band(a, b, colour, front, f <= BOXED ? -.015 : front);
  const uprights = (n, w, colour, front, foot = at(1) + .25) => {
    for (let i = 0; i <= n; i++) {
      const x = Math.max(w / 2, Math.min(width - w / 2, i * width / n));
      base.piece(x, w, foot, height, colour, front, -.015);
    }
  };
  return { ...base, at, pitch, strip, uprights };
}
// White strips between the rows of windows.
function banded(width, height, floors, colour, { front = .13, share = .42, from = 1 } = {}) {
  const s = start(width, height, floors), h = s.pitch * share;
  for (let f = from; f < floors; f++) s.strip(f, s.at(f) - h / 2 + .03, s.at(f) + h / 2, colour, front);
  s.band(height - .95, height + .12, colour, front + .05, -.1);
  return s.parts;
}
// Upright ribs in front of the windows, closed by a deep head.
function ribbed(width, height, floors, bays, colour, { w = .5, front = .3, head = 1.6 } = {}) {
  const s = start(width, height, floors);
  s.uprights(bays, w, colour, front);
  s.band(height - head, height + .1, colour, front, -.1);
  s.band(s.at(1) - .05, s.at(1) + .3, colour, front, -.015);
  return s.parts;
}
// Frame of ribs and strips round every window.
function grid(width, height, floors, bays, colour, { w = .4, front = .2 } = {}) {
  const s = start(width, height, floors);
  for (let f = 1; f < floors; f++) s.strip(f, s.at(f) - .16, s.at(f) + .3, colour, front - .03);
  s.uprights(bays, w, colour, front);
  s.band(height - .95, height + .15, colour, front + .04, -.1);
  return s.parts;
}
// Thin lying blades, three to a storey.
function blades(width, height, floors, colour) {
  const s = start(width, height, floors);
  for (let f = 1; f < floors; f++) for (const [d, h] of [[-.42, .3], [0, .34], [.42, .16]]) s.strip(f, s.at(f) + d - h / 2, s.at(f) + d + h / 2, colour, d ? .16 : .24);
  s.band(height - .95, height + .1, colour, .24, -.1);
  return s.parts;
}
// A closed skin over a stair or a round corner.
function skin(width, height, floors, colour, seam) {
  const s = start(width, height, floors);
  // A little wider than the facet, or the wall shows through between two of them.
  const strip = (a, b, c, front) => s.piece(width / 2, width + front * 1.2, a, b, c, front);
  strip(4.5, height + .2, colour, .14);
  for (let f = 3; f < floors; f += 3) strip(s.at(f) - .03, s.at(f) + .03, seam, .155);
  return s.parts;
}
const edges = (widths, make) => Object.fromEntries(Object.entries(widths).map(([i, w]) => [i, make(w)]));

// 930. Suun Hall: white walls with ribbons of windows between two round teal ends.
// A lighter teal is taken for glass by the wall shader and turns grey.
const ROUND = { 3: 1.5, 4: 1.7, 5: 1.3, 6: .8, 7: .4, 8: .6, 9: .4, 10: .3, 11: .5, 12: .2, 13: .7, 14: .3, 15: 2.1, 16: 1.9,
  24: 2.5, 25: 1.5, 26: .6, 27: .5, 28: .6, 29: .3, 30: .2, 31: .7, 32: 1.1, 33: .7, 34: .5, 35: 1.2, 36: 2.3 };
const suun = {
  ...edges(ROUND, w => skin(w, 55.1, 15, teal, deep)),
  ...edges({ 1: 5, 2: 6.8, 17: 7.2, 18: 5.4, 20: 21.4, 22: 5, 23: 7.6, 37: 7.4, 38: 4.6, 40: 22.4 }, w => banded(w, 55.1, 15, white)),
};
// 942. Two white belts and a white sill line under the green roof.
function belts(width) {
  const s = start(width, 14, 4);
  for (const f of [1, 3]) s.band(s.at(f) - .2, s.at(f) + .22, white, .09, -.015);
  s.band(13.05, 13.3, white, .16, -.015);
  return s.parts;
}
// 934. Green and yellow panels between the classroom windows.
function school(width, seed) {
  const s = start(width, 17.5, 4), n = Math.max(1, Math.round(width / 3.4)), step = width / n;
  const paint = [rgb('8fb24d'), rgb('e6bf4b'), rgb('b9cf7e')];
  for (let f = 1; f < 4; f++) for (let i = 0; i < n; i++) if ((i * 5 + f * 3 + seed) % 4 < 2)
    s.piece((i + .5) * step, step * .8, s.at(f) - .7, s.at(f) + .75, paint[(i + f + seed) % 3], .05);
  s.band(16.6, 17.6, cream, .12, -.1);
  return s.parts;
}
// 940. White frames in the pink plaster.
function pink(width) {
  const s = start(width, 17.5, 5), n = Math.max(1, Math.round(width / 2.6)), step = width / n;
  for (let f = 1; f < 5; f++) for (let i = 0; i < n; i++) {
    const low = s.at(f) + s.pitch * .23, high = s.at(f) + s.pitch * .8, w = step * .62;
    for (const y of [low - .12, high]) s.piece((i + .5) * step, w, y, y + .12, white, .07, -.015);
  }
  s.band(16.55, 16.85, rose, .12, -.015);
  return s.parts;
}

export const nakwonFronts = {
  930: suun,
  931: edges({ 0: 19.3, 1: 4.8, 3: 17.6, 5: 38.7, 8: 11.7, 9: 19, 10: 28.3, 11: 82.8 }, w => ribbed(w, 49.5, 13, Math.max(1, Math.round(w / 3.2)), white)),
  932: edges({ 0: 20.9, 1: 12.7, 2: 6.3, 3: 6.7, 4: 7.6, 5: 6.2, 6: 11.1, 7: 6, 9: 5.6, 10: 4.5 }, w => banded(w, 55.6, 14, white, { share: .5 })),
  933: edges({ 0: 47.2, 1: 29.3, 2: 47.1, 3: 29.2 }, w => grid(w, 49.6, 13, Math.round(w / 2.2), white, { w: .7, front: .24 })),
  934: { 0: school(28.2, 1), 1: school(6.1, 2), 10: school(58.2, 0), 11: school(19.8, 3) },
  935: edges({ 2: 26.5, 5: 5.6, 6: 7, 9: 26.9, 12: 5.3, 13: 7.6 }, w => grid(w, 35, 9, Math.max(1, Math.round(w / 2.8)), taupe)),
  // The south face carries the white strips, the other three only a thin one at each floor.
  936: { 0: banded(16, 38.5, 10, white, { share: .4 }), ...edges({ 1: 23.5, 2: 15.3, 3: 23 }, w => banded(w, 38.5, 10, dark, { share: .1, front: .07 })) },
  937: edges({ 0: 17.1, 1: 4, 3: 17, 4: 14.8, 5: 20.8 }, w => banded(w, 17.5, 5, sand, { share: .3, from: 2 })),
  938: edges({ 0: 9.1, 1: 18.5, 2: 5, 3: 13.8, 4: 6.7, 7: 4.1, 8: 4.3, 9: 3.7, 10: 3.3, 12: 6.1, 13: 39.7, 14: 9.7, 16: 22.4, 17: 10.2 },
    w => grid(w, 90.6, 24, Math.max(1, Math.round(w / 3)), cream, { w: .8, front: .22 })),
  939: edges({ 0: 18.4, 1: 8.8, 2: 9.8, 4: 3.3, 7: 11.2, 9: 4.7, 10: 11.1, 11: 9.1, 12: 3.6 }, w => blades(w, 40, 12, white)),
  940: edges({ 0: 4.9, 1: 9.5, 2: 10.4, 3: 7.8, 4: 5.4 }, pink),
  941: edges({ 0: 20.1, 2: 21.2, 3: 3, 4: 3.8, 5: 16.9 }, w => banded(w, 21, 6, brown, { share: .12, front: .1 })),
  942: edges({ 0: 14.8, 1: 7.5, 2: 14.5, 3: 4.6 }, belts),
};
