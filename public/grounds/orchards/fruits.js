// What grows in the orchards: how each fruit is planted, trained and coloured. The order is part of the format of the tiles: new ones go to the end.
// Sources of the spacing (metres from row to row, from tree to tree) and the height
//   apple, pear, peach, persimmon: PLANTING of public/nature/farmland-plan.js. Apples on M.9 stand 4 x 2 m in Jangsu and are kept 3 to 3.5 m high as slender
//   spindles (JAKO201431057371140, JAKO200914035211945), on posts and wires. Grapes: ../plots/vines.js.
// ESTIMATED: spacing and size of all others, the width of the crowns, every colour.
import { PLANTING } from '../../nature/farmland-plan.js';
import { PITCH } from '../plots/format.js';

const planted = i => ({ pitch: PLANTING[i][0], step: PLANTING[i][1], tall: PLANTING[i][2] });

/**
 * form   spindle: slim cone on a wire; trellis: flat canopy at the height of a raised arm; vase: open bowl on three or four limbs; round: bush down to the ground;
 *        crown: a tree as it grows; roofed: vines under narrow roofs of film
 * wide   metres across a crown      leaf, autumn, bloom, fruit: colours     evergreen: keeps its leaves     size: radius of a fruit in metres, drawn a little large
 */
export const FRUITS = [
  { name: 'apple', form: 'spindle', ...planted(0), wide: 1.7, leaf: [.27, .37, .18], autumn: [.55, .47, .21], bloom: [.9, .82, .82], fruit: [.66, .16, .13], size: .055 },
  { name: 'pear', form: 'trellis', ...planted(1), wide: 5.4, leaf: [.29, .4, .19], autumn: [.56, .33, .18], bloom: [.93, .93, .9], fruit: [.72, .57, .32], size: .065 },
  { name: 'peach', form: 'vase', ...planted(2), wide: 3.9, leaf: [.33, .43, .2], autumn: [.62, .52, .24], bloom: [.86, .56, .68], fruit: [.86, .56, .45], size: .055 },
  { name: 'persimmon', form: 'vase', ...planted(3), wide: 4.2, leaf: [.26, .37, .17], autumn: [.66, .36, .16], bloom: null, fruit: [.86, .42, .1], size: .055 },
  { name: 'grape', form: 'roofed', pitch: PITCH.vines, step: 2.7, tall: 2.5, wide: 2.1, leaf: [.27, .42, .19], autumn: [.64, .55, .24], bloom: null, fruit: [.3, .2, .35], size: .06 },
  { name: 'citrus', form: 'round', pitch: 4.5, step: 3, tall: 2.1, wide: 2.8, leaf: [.2, .32, .15], bloom: null, fruit: [.9, .5, .1], size: .05, evergreen: true },
  { name: 'yuja', form: 'round', pitch: 5, step: 4, tall: 3.1, wide: 3.5, leaf: [.23, .34, .16], bloom: null, fruit: [.9, .74, .2], size: .055, evergreen: true },
  { name: 'chestnut', form: 'crown', pitch: 8, step: 8, tall: 6.4, wide: 6.6, leaf: [.28, .38, .18], autumn: [.6, .47, .22], bloom: [.77, .76, .53], fruit: [.5, .54, .25], size: .06 },
  { name: 'plum', form: 'vase', pitch: 6, step: 4.8, tall: 3.3, wide: 4.1, leaf: [.31, .42, .2], autumn: [.61, .51, .24], bloom: [.92, .87, .88], fruit: [.55, .63, .28], size: .04 }, // Prunus mume, maesil
  { name: 'jujube', form: 'vase', pitch: 5, step: 3, tall: 3.3, wide: 2.5, leaf: [.34, .46, .2], autumn: [.68, .6, .26], bloom: null, fruit: [.55, .22, .13], size: .035 },
  { name: 'mulberry', form: 'round', pitch: 4, step: 3, tall: 2.3, wide: 2.5, leaf: [.3, .44, .18], autumn: [.68, .61, .25], bloom: null, fruit: [.24, .11, .19], size: .03 },
  { name: 'kiwi', form: 'trellis', pitch: 5, step: 4.8, tall: 2.1, wide: 4.6, leaf: [.28, .4, .18], autumn: [.5, .45, .22], bloom: null, fruit: [.45, .35, .22], size: .045 },
  { name: 'fig', form: 'vase', pitch: 4, step: 3, tall: 2.2, wide: 2.6, leaf: [.3, .42, .2], autumn: [.6, .54, .25], bloom: null, fruit: [.45, .24, .28], size: .04 },
  { name: 'berry', form: 'round', pitch: 3, step: 1.6, tall: 1.4, wide: 1.4, leaf: [.29, .41, .22], autumn: [.6, .25, .18], bloom: [.86, .85, .8], fruit: [.24, .28, .45], size: .025 },
];
export const fruitOf = name => FRUITS.findIndex(f => f.name === name);

/** Metres of a patch along its rows, a whole number of trees (fewer metres where they stand close), and its rows. Vines are laid as those of the vineyards are: two rows of some 11 m */
export const lengthOf = fruit => (fruit.form === 'roofed' ? 4 : Math.max(2, Math.round((fruit.form === 'spindle' ? 18 : 24) / fruit.step))) * fruit.step;
export const rowsOf = fruit => (fruit.form === 'roofed' ? 2 : Math.max(2, Math.floor(18 / fruit.pitch)));
/** Metres to either side of a row that have to be free */
export const besideRow = fruit => Math.min(fruit.pitch / 2, fruit.wide / 2);
