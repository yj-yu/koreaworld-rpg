// M Tower and the two corners on its east side. See data/moran/food.json.
// Edge numbers follow m_0_0 tile 26,29. Keep all trim above the shop doors.
import { wall, rgb } from '../snu-station/upper-fronts.mjs';

function tower() {
  const { band, piece, parts } = wall(32);
  const frame = rgb('292829');
  band(4.25, 4.48, frame, .17, -.01);
  band(6.79, 7.85, rgb('e3e0df'), .21, -.01);
  band(7.85, 7.94, frame, .23, -.01);
  // Dark mullions below the continuous light fascia.
  for (let i = 1; i < 16; i++) piece(i * 2, .085, 4.48, 6.79, frame, .11, -.01);
  return parts;
}

function florist(width) {
  const { band, piece, parts } = wall(width);
  band(4.24, 4.39, rgb('eec20d'), .23, -.01);
  band(5.91, 6.62, rgb('ac7950'), .18, -.01);
  for (let i = 1; i < width; i++)
    piece(i, .045, 5.91, 6.62, rgb('805537'), .19);
  band(6.62, 6.7, rgb('362f2b'), .21, -.01);
  return parts;
}

function barbecue(width) {
  const { band, piece, parts } = wall(width);
  const pine = rgb('294939'), ivory = rgb('eeeae1'), red = rgb('c63746');
  band(4.22, 4.36, rgb('92132a'), .11, -.01);
  band(6.22, 7.14, ivory, .13, -.01);
  // The white upstairs board ends with green and red vertical stripes.
  for (let i = 0; i < 5; i++) {
    const x = .16 + i * .23;
    piece(x, .18, 6.22, 7.14, red, .144);
    piece(width - x, .18, 6.22, 7.14, pine, .144);
  }
  band(7.14, 7.34, pine, .34, -.01);
  band(9.91, 10.1, pine, .14, -.01);
  return parts;
}

export const moranFronts = {
  950: { 3: tower() },
  951: { 1: florist(11), 2: florist(16) },
  952: { 2: barbecue(17), 3: barbecue(11) },
};
