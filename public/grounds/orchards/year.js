// The year of the orchards: blossom, leaves, bags, colour, harvest, bare wood. Pure rules. Days of the year, 0 to 365, for 36.5 degrees north.
// Sources
//   Full bloom: apple 18 to 24 April by variety, Fuji about the 20th (Rural Development Administration, rda.go.kr middlePopOpenPopNongsaroDBView.do?no=2038);
//     pear in Ulsan, Naju and Sangju in the week of 8 to 14 April 2024, apple in Geochang, Gunwi and Chungju in that of the 15th to 21st (National Institute of Horticultural
//     and Herbal Science, newsseoul.co.kr/news/view/1065583818441961); peach in Cheongdo 2 to 4 April 2024, 7 to 9 days early (kbmaeil.com/article/202403100387054).
//   Colour of late apples: leaves are picked off round the fruit from late September, a last time 5 to 7 days before the harvest (rda.go.kr, same page, no=1445).
//   Harvest of apple, pear, peach and persimmon: ripe() of public/nature/farmland-plan.js, which the pickers of public/countryside/people follow too.
//   Citrus: early satsumas are cut in November and December (Jeju agricultural service, agri.jeju.go.kr hardship.htm seq=53104). Yuja: 11 November to early
//     December (Wando, news.tf.co.kr/read/ogmeta/1980686.htm).
//   Grapes: ../plots/vines.js.
// ESTIMATED: all days not named here, four days later in spring and three earlier in autumn for each degree north, the days of bags, film and nets, that an orchard is picked in 16 days.

export const PICKED = 16;  // days from the first to the last picking of one orchard

// bloom: full bloom, leaf: from bud to full leaf, fall: from the first yellow leaf to the last, bags: from, to (or to the harvest), pick: first and last day of the season
export const YEAR = {
  apple: { bloom: 109, leaf: [100, 140], fall: [295, 325], pick: [255, 312] },
  pear: { bloom: 103, leaf: [102, 140], fall: [290, 322], bags: [152], pick: [245, 295] },
  peach: { bloom: 101, leaf: [104, 140], fall: [285, 316], bags: [148], pick: [185, 240] },
  persimmon: { leaf: [108, 146], fall: [295, 324], pick: [280, 335] },
  grape: { leaf: [106, 160], fall: [285, 320], bags: [168], pick: [225, 280] },
  citrus: { pick: [300, 392] },
  yuja: { pick: [311, 345] },
  chestnut: { bloom: 164, leaf: [106, 142], fall: [288, 326], pick: [248, 290] },
  plum: { bloom: 76, leaf: [92, 130], fall: [285, 318], pick: [150, 178] },
  jujube: { leaf: [122, 158], fall: [280, 308], pick: [265, 296] },
  mulberry: { leaf: [106, 142], fall: [292, 322], pick: [152, 176] },
  kiwi: { leaf: [104, 146], fall: [305, 330], pick: [290, 318] },
  fig: { leaf: [108, 146], fall: [298, 326], pick: [226, 300] },
  berry: { bloom: 112, leaf: [104, 138], fall: [290, 326], pick: [160, 205] },
};

/** First picking day in a tree orchard. Vines have their own sort calendar. */
export function treePickingDay(name, look) {
  const [from, to] = YEAR[name].pick;
  // most apples are Fuji, which is cut last, a few are sorts for Chuseok
  const draw = name === 'apple' ? (look < 4 ? look / 3 * .2 : .85 + (look - 4) / 11 * .15) : look / 15;
  return Math.round(from + draw * Math.max(0, to - from - PICKED));
}
