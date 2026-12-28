// The crops of the dry fields: when they are set out and cut, how they grow and what they look like.
// Days run from 0 (1 January). `set` and `cut` are [first, last] in the south and [first, last] in the north; `cut` counts on from the year of setting, so that a
// crop of the winter has more than 365. calendar.js draws the lines between south and north.
// Sources (RDA: Rural Development Administration):
//   Garlic: southern sorts are planted from the middle of September to early October and lifted from the middle of May to early June, the northern ones planted
//     in October and lifted in the middle of June (RDA monthly techniques 2048); northern garlic shows no leaves before the winter (1048).
//   Onion and garlic: the harvest is at its height in June (RDA webzine 2026-06).
//   Potato, sesame, perilla, maize: trial of JAKO202213759684176: potato 3 April to 3 July, sesame 5 May to 21 August, perilla set 8 July, cut 15 October,
//     maize 7 April to 23 July.
//   Soybean: sown in early June and cut in early and middle October in the middle of the country, ten days later in the south (RDA 2040).
//   Highland cabbage: above 800 m sown from the middle of May to the middle of June, cut from late August to the middle of September (nongsaro); set out on
//     Maebongsan from 15 June to early July (Seoul Shinmun 2015-07-01). Highland radish of Naemyeon: sown from the middle of June, sold from late August to
//     late October (Kyeongin Ilbo 1605597).
//   Kimchi cabbage: set out from the middle of August to 10 September (Ministry of Agriculture 2024-09-29, RDA webzine 2021-08), cut in Haenam from the middle of
//     November (The Fact 2144730). Winter cabbage of Haenam stands until February (CFKO200720549301674).
//   Spring onion of the winter: set out about May, sold from December to May (KREI 2023-12-04, Kyongbuk Maeil 2025-07-08).
//   Sweet potato: planted in May and June, dug in September and October.
//   Buckwheat of Bongpyeong: sown in July, in flower from late August to the middle of September (Bravo 7682), festival from 4 to 14 September.
//   Tea: picked from late April to late May (RDA webzine 2020-09).
// ESTIMATED: pepper, rapeseed and radish dates from common practice, all colours (linear, by eye), heights, distances of the rows, share of film.

const on = (month, date) => Math.round((Date.UTC(2026, month - 1, date) - Date.UTC(2026, 0, 1)) / 864e5);
const next = (month, date) => on(month, date) + 365;

/** Shapes of plants.js: blades as in the paddy, leafy plants, the same with flowers on top, open heads on the ground, clipped hedges and mats of vines */
export const BLADES = 0;
export const LEAFY = 1;
export const FLOWERS = 2;
export const HEADS = 3;
export const MOUND = 4;

const LEAF = [.085, .17, .04];
const YOUNG = [.13, .25, .055];
const CABBAGE = [.17, .3, .1];
export const STRAW = [.4, .31, .15];

/**
 * grow: days after setting between which the leaves close. cover: ground hidden when they have. low, tall: metres. pitch: metres between rows, gap: between plants.
 * turn: days before the harvest from which the leaves take the colour `ripe`, by `fade`. film: share of the ridges under black film while the crop stands.
 * winter: share of the leaves before the cold in the south and in the north; the rest grows in spring (in `spring` days). flower: days of the year, bloom: how much of the field it hides.
 */
export const CROPS = {
  garlic: {
    set: [on(9, 15), on(10, 8), on(10, 3), on(10, 25)], cut: [next(5, 16), next(6, 8), next(6, 12), next(6, 22)],
    winter: [.38, 0], cover: .8, low: .05, tall: .62, pitch: .3, gap: .12, shape: BLADES, young: [.12, .23, .07], leaf: [.095, .2, .06], ripe: [.33, .3, .11], turn: 26, fade: .6,
  },
  onion: {
    set: [on(10, 25), on(11, 15), on(10, 15), on(11, 5)], cut: [next(6, 1), next(6, 18), next(6, 10), next(6, 24)],
    winter: [.2, .1], cover: .78, low: .08, tall: .6, pitch: .3, gap: .12, shape: BLADES, young: [.12, .22, .07], leaf: [.075, .175, .06], ripe: [.3, .3, .11], turn: 16, fade: .6,
  },
  scallion: {
    set: [on(4, 25), on(5, 25), on(4, 28), on(5, 28)], cut: [on(12, 5), next(4, 5), on(11, 5), on(12, 1)],
    grow: [15, 130], cover: .72, low: .1, tall: .75, pitch: .9, gap: .1, shape: BLADES, young: YOUNG, leaf: [.075, .19, .075],
  },
  potato: {
    set: [on(3, 5), on(3, 25), on(3, 22), on(4, 10)], cut: [on(6, 5), on(6, 20), on(6, 20), on(7, 5)],
    grow: [22, 68], cover: .92, low: .03, tall: .55, pitch: .75, gap: .3, shape: LEAFY, young: YOUNG, leaf: [.075, .165, .038], ripe: [.3, .27, .09], turn: 16, fade: .65, film: .7,
  },
  highPotato: {
    set: [on(4, 22), on(5, 10), on(4, 22), on(5, 10)], cut: [on(8, 18), on(9, 20), on(8, 18), on(9, 20)],
    grow: [24, 72], cover: .94, low: .03, tall: .6, pitch: .75, gap: .3, shape: LEAFY, young: YOUNG, leaf: [.075, .165, .038], ripe: [.32, .27, .1], turn: 22, fade: .8,
    flower: [on(6, 22), on(7, 10)], petal: [.62, .6, .62], bloom: .16,
  },
  pepper: {
    set: [on(4, 25), on(5, 10), on(5, 3), on(5, 18)], cut: [on(9, 28), on(10, 20), on(9, 22), on(10, 10)],
    grow: [12, 72], cover: .82, low: .2, tall: 1.05, pitch: 1.1, gap: .4, shape: LEAFY, young: LEAF, leaf: [.058, .135, .032], ripe: [.15, .12, .035], turn: 55, fade: .55, film: .9,
  },
  sesame: {
    set: [on(5, 5), on(5, 25), on(5, 8), on(5, 26)], cut: [on(8, 14), on(9, 1), on(8, 18), on(9, 4)],
    grow: [14, 62], cover: .86, low: .03, tall: 1.25, pitch: .6, gap: .18, shape: LEAFY, young: YOUNG, leaf: [.09, .19, .045], ripe: [.27, .26, .08], turn: 18, fade: .7, film: .7,
  },
  soybean: {
    set: [on(6, 8), on(6, 22), on(6, 1), on(6, 12)], cut: [on(10, 12), on(10, 28), on(10, 2), on(10, 18)],
    grow: [12, 56], cover: .97, low: .03, tall: .72, pitch: .7, gap: .2, shape: LEAFY, young: YOUNG, leaf: [.082, .18, .036], ripe: [.4, .29, .08], turn: 30, fade: .95,
  },
  perilla: {
    set: [on(6, 25), on(7, 10), on(6, 20), on(7, 5)], cut: [on(10, 8), on(10, 22), on(10, 3), on(10, 16)],
    grow: [12, 55], cover: .94, low: .12, tall: 1.2, pitch: .7, gap: .25, shape: LEAFY, young: YOUNG, leaf: [.085, .175, .045], ripe: [.3, .24, .075], turn: 24, fade: .85,
  },
  sweetPotato: {
    set: [on(5, 10), on(6, 10), on(5, 12), on(6, 5)], cut: [on(9, 10), on(10, 25), on(9, 8), on(10, 12)],
    grow: [18, 66], cover: .97, low: .04, tall: .34, pitch: .8, gap: .3, shape: MOUND, wide: .8, young: [.11, .19, .05], leaf: [.07, .155, .036], ripe: [.13, .16, .045], turn: 25, fade: .5, film: .85,
  },
  cabbage: {
    set: [on(8, 25), on(9, 12), on(8, 18), on(9, 3)], cut: [on(11, 12), on(12, 6), on(11, 2), on(11, 22)],
    grow: [8, 52], cover: .88, low: .08, tall: .36, pitch: .65, gap: .42, shape: HEADS, young: YOUNG, leaf: CABBAGE, ripe: [.24, .31, .11], turn: 20, fade: .4, film: .5,
  },
  winterCabbage: {
    set: [on(9, 10), on(9, 26), on(9, 5), on(9, 15)], cut: [on(12, 26), next(2, 26), on(12, 10), on(12, 22)],
    grow: [8, 62], cover: .85, low: .08, tall: .35, pitch: .65, gap: .42, shape: HEADS, young: YOUNG, leaf: [.15, .26, .09], ripe: [.25, .29, .12], turn: 50, fade: .6,
  },
  radish: {
    set: [on(8, 22), on(9, 8), on(8, 14), on(8, 28)], cut: [on(11, 8), on(12, 2), on(10, 26), on(11, 15)],
    grow: [8, 48], cover: .9, low: .04, tall: .42, pitch: .6, gap: .3, shape: HEADS, young: YOUNG, leaf: [.085, .195, .04], ripe: [.13, .2, .05], turn: 14, fade: .5,
  },
  highCabbage: {
    set: [on(6, 12), on(7, 8), on(6, 12), on(7, 8)], cut: [on(8, 18), on(9, 18), on(8, 18), on(9, 18)],
    grow: [7, 45], cover: .92, low: .08, tall: .36, pitch: .62, gap: .42, shape: HEADS, young: YOUNG, leaf: CABBAGE,
  },
  highRadish: {
    set: [on(6, 14), on(7, 8), on(6, 14), on(7, 8)], cut: [on(8, 24), on(10, 5), on(8, 24), on(10, 5)],
    grow: [8, 46], cover: .92, low: .04, tall: .42, pitch: .6, gap: .3, shape: HEADS, young: YOUNG, leaf: [.085, .195, .04],
  },
  maize: {
    set: [on(4, 7), on(5, 1), on(4, 18), on(5, 12)], cut: [on(7, 16), on(8, 4), on(7, 24), on(8, 20)],
    grow: [18, 76], cover: .97, low: .03, tall: 2.15, pitch: .75, gap: .28, shape: LEAFY, young: YOUNG, leaf: [.082, .185, .034], ripe: [.24, .23, .075], turn: 18, fade: .5, film: .6,
  },
  buckwheat: {
    set: [on(7, 5), on(7, 24), on(7, 5), on(7, 22)], cut: [on(10, 3), on(10, 18), on(9, 30), on(10, 14)],
    grow: [6, 38], cover: .97, low: .03, tall: .68, pitch: .45, gap: .12, shape: LEAFY, young: YOUNG, leaf: [.12, .21, .06], ripe: [.26, .13, .06], turn: 18, fade: .9,
    flower: [on(8, 27), on(9, 22)], petal: [.7, .69, .64], bloom: .74,
  },
  rapeseed: {
    set: [on(9, 25), on(10, 15), on(9, 20), on(10, 8)], cut: [next(5, 16), next(6, 2), next(5, 22), next(6, 6)],
    winter: [.4, .3], spring: 45, cover: .97, low: .06, tall: 1, pitch: .45, gap: .15, shape: LEAFY, young: LEAF, leaf: [.1, .21, .05], ripe: [.27, .26, .09], turn: 16, fade: .7,
    flower: [on(4, 1), on(5, 3)], petal: [.68, .5, .02], bloom: .8,
  },
  tea: { cover: .74, tall: .78, pitch: 1.8, gap: .4, shape: MOUND, wide: .72, leaf: [.052, .118, .026], flush: [.15, .27, .045], cold: [.07, .1, .032] },
};

