// Where the eleven towers of A-4 stand. Read from the snow-covered roofs in the Sentinel-2 image of 2026-12-22 and checked on images of
// September to November 2026: 10 m pixels, so expect 5 m of error and wings simplified to 12 m deep bars. Eleven towers, 9 to 20 storeys
// and 1,150 homes are published. The storeys of each tower are an estimate from the length of its shadow.
import { box } from './tower.mjs';

export const COURT = 73.05, EAST = 72.35, NORTH = 77.05;
const SAND = 0xb08a5e, BLUE = 0x5f7a8c, GREEN = 0x7f8f6a;
/** L plan: bar x0..x1, z0..z1 and a leg lx0..lx1 that reaches from the bar to z2 (south when z2 > z1). */
const L = (x0, x1, z0, z1, lx0, lx1, z2) => {
  const south = z2 > z1, west = lx0 === x0;
  const ring = south ? (west ? [[x0, z0], [x1, z0], [x1, z1], [lx1, z1], [lx1, z2], [x0, z2]] : [[x0, z0], [x1, z0], [x1, z2], [lx0, z2], [lx0, z1], [x0, z1]])
    : [[x0, z0], [lx0, z0], [lx0, z2], [lx1, z2], [lx1, z1], [x0, z1]];
  return { ring, parts: [box(x0, x1, z0, z1), south ? box(lx0, lx1, z1, z2) : box(lx0, lx1, z2, z0)] };
};
export const towers = [
  { lot: 'north', ...L(9496, 9553, 17538, 17550, 9496, 9509, 17561), floors: 13, ground: NORTH, accent: BLUE, core: box(9512, 9521, 17540, 17547), door: [9516, 17538], sun: [[9526, 17548], [9548, 17548]] },
  { lot: 'north', ...L(9514, 9548, 17580, 17592, 9514, 9527, 17605), floors: 17, ground: NORTH, accent: SAND, core: box(9529, 9537, 17582, 17589), door: [9533, 17580] },
  { lot: 'east', ...L(9484, 9542, 17636, 17648, 9484, 9497, 17656), floors: 10, ground: EAST, accent: GREEN, core: box(9500, 9509, 17638, 17645), door: [9505, 17636], sun: [[9514, 17646], [9538, 17646]] },
  { lot: 'middle', ...L(9404, 9452, 17656, 17668, 9439, 9452, 17682), floors: 18, ground: COURT, accent: SAND, core: box(9426, 9435, 17658, 17665), door: [9430, 17656], sun: [[9407, 17666], [9423, 17666]] },
  { lot: 'middle', ...L(9368, 9406, 17686, 17698, 9368, 9381, 17713), floors: 20, ground: COURT, accent: BLUE, core: box(9384, 9393, 17688, 17695), door: [9388, 17686] },
  { lot: 'south', ...L(9323, 9361, 17725, 17737, 9348, 9361, 17750), floors: 20, ground: COURT, accent: SAND, core: box(9336, 9345, 17727, 17734), door: [9340, 17725] },
  { lot: 'south', ...L(9279, 9317, 17748, 17760, 9279, 9292, 17776), floors: 19, ground: COURT, accent: BLUE, core: box(9295, 9304, 17750, 17757), door: [9299, 17748] },
  { lot: 'south', ring: box(9244, 9281, 17789, 17801), parts: [box(9244, 9281, 17789, 17801)], floors: 9, ground: COURT, accent: GREEN, core: box(9258, 9267, 17791, 17798), door: [9262, 17789], sun: [[9269, 17799], [9279, 17799]] },
  { lot: 'south', ...L(9337, 9386, 17787, 17799, 9374, 9386, 17756), floors: 12, ground: COURT, accent: GREEN, core: box(9361, 9370, 17789, 17796), door: [9356, 17787], sun: [[9340, 17797], [9358, 17797]] },
  { lot: 'south', ...L(9289, 9322, 17821, 17833, 9289, 9302, 17843), floors: 13, ground: COURT, accent: BLUE, core: box(9304, 9313, 17823, 17830), door: [9308, 17821] },
  { lot: 'south', ...L(9329, 9364, 17846, 17858, 9351, 9364, 17866), floors: 15, ground: COURT, accent: SAND, core: box(9340, 9349, 17848, 17855), door: [9344, 17846] },
];
/** Lots stay inside the building site on OpenStreetMap and clear of the kerbs of the game's roads. */
export const lots = {
  south: [[9280, 17722], [9318, 17714], [9364, 17718], [9396, 17730], [9389, 17772], [9384, 17808], [9372, 17846], [9355, 17878], [9290, 17845], [9222, 17798], [9250, 17762]],
  middle: [[9318, 17714], [9308, 17688], [9322, 17678], [9456, 17627], [9462, 17681], [9430, 17697], [9408, 17709], [9398, 17728], [9364, 17718]],
  east: [[9456, 17627], [9492, 17613], [9552, 17621], [9546, 17662], [9500, 17669], [9462, 17681]],
  north: [[9466, 17520], [9543, 17518], [9560, 17535], [9552, 17620], [9498, 17611], [9503, 17590], [9496, 17574], [9462, 17538]],
};
