import { walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';
import { foyer } from '../regional-highrises/foyer.mjs';
import { apartments } from './windows.mjs';
import { roof } from './roof.mjs';

const porcelain = 0xe2e1dd, stone = 0xb4bcc4, steel = 0x5a7287, navy = 0x2f4356;

// Long glass elevations alternate with short white end walls. The
// recess between the arms carries narrow strips of service windows.
// The two outer edges continue into the louvres above the last floor.
export function tower(materials, site) {
  const L = apartments(materials, site);
  const { b, d, room, rows } = L, { plan, top, number } = site;
  const deck = 11.81, peak = top - 10, step = (peak - deck) / rows;
  const south = number > 107;
  walls(plan, (e, i) => {
    const { len, bar, quad } = e;
    const wide = i === 0 || i === 5;
    const narrow = i === 6 || i === 7;
    const end = i === 1 || i === 4;
    const bays = wide ? 6 : narrow ? 2 : end ? 4 : 3;
    foyer(L, e, i, { ...site, form: 'unjeong' }, deck);
    // The brook side has a staggered white base and charcoal belt.
    if (i === 3 || i === 4 || i === 5) {
      bar(b, 0, len, 5.04, 5.87, .12, .58, porcelain);
      quad(b, 0, len, 8.72, 9.49, .29, navy);
    }
    const dark = end && i === (south ? 1 : 4);
    const apartment = number <= 103;
    const base = dark || narrow ? navy : wide || end ? porcelain : stone;
    quad(b, 0, len, deck, peak, 0, base);
    for (let j = 0; j < bays; j++) {
      const x = len * j / bays, y = len * (j + 1) / bays;
      const outer = j === 0 || j === bays - 1;
      const blue = dark || (end && !outer) || narrow;
      const blade = wide && ((south ? 2 : 3) === j || (number % 3 === 1 && j === 4));
      const w = narrow ? 1.46 : blade ? .95 : wide ? .52 : dark ? .29 : !end && outer ? 1.08 : .64;
      const tint = blue ? 0xb4d4ea : 0xf4fbff;
      const left = x + w, right = y - w;
      room(b, e, i * 9 + j, left, right, deck, peak, tint, blue ? .17 : .115);
      if ((wide && !blade) || end && !outer) {
        const mid = (x + y) / 2;
        quad(d, mid - .08, mid + .08, deck, peak, .247, blue ? steel : porcelain);
      }
      const major = j === 0 || wide && (j === 1 || j === 5) || end && j === 2;
      if (major) bar(b, x, x + .35, deck, peak, 0, blue ? .44 : .62, dark && j ? steel : porcelain);
      else quad(b, x, x + .14, deck, peak, .34, blue ? steel : porcelain);
      if (blade || apartment && wide && outer) {
        bar(b, x + .03, x + .86, deck, peak, .09, .965, porcelain);
        quad(b, y - .52, y - .09, deck, peak, .645, stone);
        quad(d, x + .67, x + .79, deck, peak, .989, steel);
      }
      if (end && outer && !dark) {
        const a = j === 0 ? left : right - .73;
        quad(b, a, a + .73, deck, peak, .28, porcelain);
      }
      // Individual spandrels are baked in the apartment map. The
      // projected lintels cast a second shadow near the ground.
      for (let k = 1; k < rows; k++) {
        if (k > 8 && k < rows - 4 && (!end || dark || k % 3)) continue;
        const y0 = deck + k * step;
        quad(d, left, right, y0 - .21, y0 + .31, .25, blue ? steel : porcelain);
      }
    }
    const blank = Math.floor(rows * .47);
    const cut = deck + blank * step;
    quad(b, .36, len, cut, cut + step * .88, .376, dark ? steel : navy);
    quad(d, .36, len, cut + step * .61, cut + step * .75, .412, steel);
    if (wide) {
      for (let j = 7; j < rows - 1; j += 7) {
        const y = deck + j * step;
        quad(b, .18, len, y - .36, y + .43, .384, porcelain);
        quad(d, .18, len, y - .52, y - .36, .457, steel);
      }
    }
    quad(b, 0, len, deck - .17, deck + .21, .67, stone);
    quad(b, 0, len, peak - .62, peak, .44, dark ? steel : porcelain);
    if (wide || end) {
      L.light(b, panel(e, .061, .33, deck + .6, peak - .6, 1),
        number === 106 || number === 108 ? 'blue' : 'white', 0xe8edf0);
    }
  });
  return roof(L, site);
}
