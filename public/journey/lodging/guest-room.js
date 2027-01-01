// Playable approximation, not a surveyed floor plan. The 33 m² Deluxe
// at Grand Josun Busan has one bedroom and one bathroom.
// https://gjb.josunhotel.com/rooms/deluxe.do
import { createKit } from '../../interact/room-kit.js';

export function guestRoom({ THREE, fit, opt }) {
  const W = 5, D = 6.6, H = 2.7;
  const kit = createKit(THREE, { W, D, H, low: opt.low, hour: opt.hour,
    seed: fit.seed, grid: .35, floor: ['planks', '#b09476'], wall: ['paint', '#eee7dd'],
    ceil: ['paint', '#fffaf0'], level: 1.08, bounceTint: '#fff3e4' });
  const { box, glow } = kit, solid = [];
  const walnut = '#765340', brass = '#b39469', cotton = '#faf7ef';
  function block(x, z, w, h, d, color, surface = 'wood') {
    box(x, h / 2, z, w, h, d, color, surface);
    solid.push([x - w/2, z - d/2, x + w/2, z + d/2]);
  }
  // The door opens at the centre of the positive Z wall. Leave the
  // middle aisle clear between the wardrobe, bathroom and bed.
  block(-1.74, 2.39, 1.36, 2.36, .6, walnut);
  for (const x of [-1.46, -1.3]) box(x, 1.11, 2.07, .025, .3, .045, brass, 'metal');
  block(1.55, .58, 1.9, 2.55, .09, '#d5ccc0');
  block(.63, 2.54, .08, 2.55, 1.5, '#d5ccc0');
  box(1.56, .01, 1.97, 1.82, .02, 2.62, '#bcb6ad', 'tile', { cast:false });
  block(2.1, 1.16, .65, .82, .82, walnut);
  box(2.1, .86, 1.16, .69, .09, .84, cotton, 'stone');
  box(2.44, 1.48, 1.16, .035, .89, .8, '#a6c4c6', 'metal');
  block(1.88, 2.83, 1.04, .46, .74, cotton, 'stone');
  box(1.88, .47, 2.83, .86, .02, .58, '#b7d1d3', 'tile');
  block(-1.36, -1.48, 2.07, .32, 1.82, walnut);
  box(-1.36, .44, -1.48, 2.04, .25, 1.79, cotton, 'cloth');
  box(-2.41, .71, -1.48, .1, 1.36, 2.1, '#51686b', 'cloth');
  for (const z of [-1.92, -1.04]) box(-2.06, .64, z, .45, .15, .71, cotton, 'cloth');
  box(-.66, .58, -1.48, .52, .045, 1.8, '#7d9c98', 'cloth');
  block(-2.12, -.18, .58, .53, .51, walnut);
  box(-2.12, .72, -.18, .045, .38, .045, brass, 'metal');
  glow(-2.12, .95, -.18, .27, .26, .27, '#ffe1ac', 1.2);
  block(2.16, -1.35, .56, .73, 1.78, walnut);
  box(2.43, 1.43, -1.35, .06, .72, 1.27, '#242b35', 'metal');
  for (const x of [-2.12, 2.12]) box(x, 1.34, -3.19, .68, 2.57, .16, '#bda790', 'cloth');
  // Keep the right wall fixtures outside the doorway and the route to the tub.
  const chrome = '#a0a9aa';
  kit.tube([[2.3,.91,1.16],[2.3,1.09,1.16],[2.14,1.09,1.16],[2.14,1.05,1.16]],.018,chrome);
  box(2.11,.922,1.16,.33,.026,.46,'#c7d7d5','stone');
  kit.cyl(2.11,.937,1.16,.025,.005,chrome,'metal');
  block(2.32,1.97,.19,.73,.42,cotton,'stone');
  kit.lathe(2.06,0,1.97,[[.15,0],[.13,.17],[.21,.3],[.22,.41]],cotton,'stone');
  kit.cyl(2.06,.425,1.97,.2,.03,cotton,'stone');
  solid.push([1.84,1.75,2.28,2.19]);
  kit.tube([[1.1,1.41,.64],[1.1,1.41,.76],[1.67,1.41,.76],[1.67,1.41,.64]],.013,chrome);
  box(1.39,1.18,.76,.41,.46,.035,cotton,'cloth');
  box(1.39,1.02,.78,.41,.022,.006,'#51686b','cloth');
  glow(2.41,2.05,1.16,.04,.05,.64,'#fff3df',.85);
  // A folding luggage bench opposite the bed, not in the centre aisle.
  block(-1.92,.91,.84,.43,.54,walnut);
  for (const x of [-2.2,-1.92,-1.64]) box(x,.44,.91,.07,.02,.54,'#564539','leather');
  return { kit, W, D, H, c1:walnut, solid, seats:[], spots:[], counter:[], cast:[] };
}
