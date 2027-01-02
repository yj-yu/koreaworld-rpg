// Coats of the zoo animals: main, underside, dark parts, extra (antlers, mane, bare skin, legs) and tail, sRGB 0 to 1. ESTIMATED: the colour values.
import { SPOTS } from '../safari/coats.js';

/** White spots along the sides of a sika deer, drawn by ../safari/pelts.js */
export const DAPPLE = 7;

/** coat: the maker of ../coats.js */
export const zooCoats = coat => ({
  deer: coat([.6, .38, .21], [.78, .66, .52], [.2, .14, .1], [.88, .83, .74], DAPPLE),
  llamaBrown: coat([.55, .37, .23], [.8, .7, .56], [.23, .16, .12], [.55, .37, .23]),
  llamaWhite: coat([.87, .82, .72], [.9, .86, .78], [.35, .28, .22], [.87, .82, .72]),
  bison: coat([.4, .27, .17], [.35, .23, .15], [.14, .1, .08], [.23, .15, .1]),
  donkey: coat([.5, .45, .4], [.78, .74, .68], [.2, .17, .15], [.24, .2, .18]),
  leopard: coat([.8, .61, .34], [.9, .85, .75], [.12, .09, .07], [.8, .61, .34], SPOTS),
  jaguar: coat([.76, .52, .24], [.88, .8, .66], [.11, .08, .06], [.76, .52, .24], SPOTS),
  lynx: coat([.6, .49, .37], [.86, .82, .75], [.1, .08, .07], [.8, .75, .67], SPOTS),
  wolf: coat([.52, .47, .4], [.78, .73, .65], [.17, .15, .13], [.29, .26, .23]),
  macaque: coat([.53, .45, .36], [.66, .59, .5], [.27, .21, .17], [.8, .4, .34]),
  stork: coat([.92, .91, .88], [.86, .85, .82], [.09, .09, .1], [.74, .2, .16]),
  crane: coat([.93, .92, .9], [.88, .87, .85], [.12, .12, .13], [.25, .25, .26]),
  ostrich: coat([.13, .12, .12], [.8, .78, .74], [.78, .72, .66], [.7, .55, .47]),
});

/** Which coat a breed has, as in CHOICE of ../coats.js */
export const ZOO_CHOICE = {
  deer: [[0, 'deer']], buck: [[0, 'deer']],
  llama: [[0, 'llamaBrown'], [.55, 'llamaWhite']],
  bison: [[0, 'bison']], donkey: [[0, 'donkey']],
  pony: [[0, 'chestnut'], [.5, 'dun'], [.8, 'bay']],
  leopard: [[0, 'leopard']], jaguar: [[0, 'jaguar']], lynx: [[0, 'lynx']], wolf: [[0, 'wolf']], macaque: [[0, 'macaque']],
  stork: [[0, 'stork']], crane: [[0, 'crane']], ostrich: [[0, 'ostrich']],
};
