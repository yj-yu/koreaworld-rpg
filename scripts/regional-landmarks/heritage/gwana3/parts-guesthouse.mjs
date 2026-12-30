// Guesthouses: a main hall under a higher gable roof with a lower wing at each side whose outer end is hipped.
import { headRow } from '../gwana-west/parts-heads.mjs';
import { ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { office } from './parts-office.mjs';

/**
 * main: { bx, H, B, rise }, west and east: { bx, H, B, rise, skip }, frame and roof: what all three share. pal: colours of the heads, which the wings may lack.
 * The wings stand against the main hall, whose verge covers their joint. Returns { M, W, E }, each with its frame f and its middle x.
 */
export function guesthouse(k, { main, west, east, frame, roof, over, pal, verge = 0.7, heads = {}, wingHeads = true, crest = 0.5 }) {
  const half = main.bx.reduce((a, b) => a + b, 0) / 2;
  const M = office(k, { ...frame, bx: main.bx, H: main.H, B: main.B }, { ...roof, ends: ['gable', 'gable'], out: [verge, verge], over: over + 0.1, rise: main.rise, tiles: 's' }, { crest: 0 });
  ridgeEnds(k, { EX: M.L, GX: M.L, eave: M.eave, rise: M.rise, lift: roof.lift ?? 0.4 }, { size: crest });
  headRow(k, M, { pal, sides: 's', corners: [], ...heads });
  const wing = (o, s) => {
    const x = s * (half + o.bx.reduce((a, b) => a + b, 0) / 2), f = k.at(x, 0), last = o.bx.length;
    const h = office(f, { ...frame, bx: o.bx, H: o.H, B: o.B, skipCol: i => i === (s > 0 ? 0 : last) }, { ...roof, ends: s > 0 ? ['joint', 'hip'] : ['hip', 'joint'], out: s > 0 ? [0.3, over] : [over, 0.3], over, rise: o.rise, tiles: s > 0 ? 'se' : 'sw' }, { crest: 0 });
    if (wingHeads) headRow(f, h, { pal, sides: 's', wings: 1, fine: false, reach: 0.38, corners: [[s, 1]] });
    return { ...h, f, x };
  };
  return { M: { ...M, f: k, x: 0 }, W: wing(west, -1), E: wing(east, 1) };
}
