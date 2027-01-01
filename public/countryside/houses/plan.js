// What stands in a yard and where: u to the right along the wall behind, v to the front, in metres from the middle. Every thing keeps to its rectangle w by d and
// the rectangles do not touch, so each is a site for itself. ESTIMATED: all of it, by the usual look of such farms.
import { hash } from '../../nature/kit.js';

const piece = (shape, u, v, w, d, more) => ({ shape, u, v, w, d, ...more });

const PLANS = {
  glass: () => [
    piece('glasshouse', -4.5, 0, 21, 24, { bays: 3 }),
    piece('boiler', 11.5, -10.4, 5, 4),
    piece('heatTank', 11.5, -5.2, 4, 4),
    piece('gasTank', 11.5, -.8, 5, 2.4),
    piece('waterTanks', 11.5, 3.6, 5, 2.6),
    piece('crates', 11.5, 8, 2.8, 1.8),
  ],
  bay2: () => [
    piece('glasshouse', -4, 0, 14, 20, { bays: 2 }),
    piece('boiler', 7.6, -8.6, 5, 4),
    piece('heatTank', 7.6, -3.6, 4, 4),
    piece('waterTanks', 7.6, 1, 5, 2.6),
    piece('crates', 7.6, 5.4, 2.8, 1.8),
  ],
  berry: () => [
    piece('berryHouse', -4.4, -1, 8, 17),
    piece('fuelTank', 2.6, -7.6, 2.4, 1.6),
    piece('waterTanks', 6, -3.4, 5, 2.6),
    piece('berryStand', 5, 5.6, 5, 3.6),
  ],
  shroom: () => [
    piece('mushroomHouse', -5.4, -1, 6.4, 12),
    piece('mushroomHouse', 1.9, -1, 6.4, 12, { second: true }),
    piece('bagHeap', 7.2, -2.6, 2.8, 5),
    piece('crates', 7.2, 3.2, 2.8, 1.8),
  ],
  logs: () => [
    piece('logRows', -2.2, 0, 9, 9),
    piece('logPile', 4.9, -2.8, 3.2, 3),
    piece('soakTub', 4.9, 1.8, 2.8, 1.6),
  ],
  quilt: () => [
    piece('quiltTunnel', -3.8, -.5, 5.8, 11),
    piece('filmRolls', 3, -4.4, 3.2, 2.4),
    piece('hoops', 5.6, 1.6, 1.4, 6),
    piece('fuelTank', 2.4, 1.6, 2.4, 1.6),
  ],
  flower: () => [
    piece('potBeds', -3.8, 0, 6.6, 8),
    piece('packing', 3.6, -2.2, 5.4, 4.2),
    piece('trolleys', 3.6, 3, 4, 1.4),
  ],
  cattle: p => [
    piece('bales', -10, -4, 6.6, 5),
    piece('compostShed', -.8, -3.9, 9, 6.6),
    piece('feedBin', 6.6, -5.2, 3.2, 3.2),
    piece('entrance', 10.8, 3.4, 5.6, 8),
    piece('loader', -7 + 6 * hash(p.seed, 1, 21), 4, 2.4, 6),
  ],
  calf: () => [
    piece('bales', -6.2, -3, 6.6, 5),
    piece('feedBin', -.9, -4, 3.2, 3.2),
    piece('compostShed', 5.4, -2.6, 9, 6.6),
  ],
};

/** [{ shape, u, v, w, d, ... }] of a yard { kind, seed } */
export const layout = p => PLANS[p.kind](p);
export const SHAPE_NAMES = [...new Set(Object.values(PLANS).flatMap(f => f({ seed: 0 })).map(p => p.shape))];
