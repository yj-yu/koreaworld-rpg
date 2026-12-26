// The kinds of old trees that stand in and round Korean villages: name, which tree of the game gives twigs and leaves, bark, usual build.
// pool: the drawn trees of the streamer (ginkgo, zelkova, pine) lend their crowns, so an old tree loses its leaves and turns yellow with all the others.
//   Evergreens use the pine; the low junipers have no drawn relative and get cushions of our own (tufts).
// tall, stout: usual height and girth in metres where the heritage service gives none. Crown shares, barks and blossom days are ESTIMATED.
export const SPECIES = {
  ginkgo: { ko: '은행나무', pool: 'gink', bark: [.4, .365, .32], tall: 24, stout: 9 },
  zelkova: { ko: '느티나무', pool: 'zelk', bark: [.4, .365, .32], tall: 19, stout: 8 },
  hackberry: { ko: '팽나무', pool: 'zelk', bark: [.43, .41, .38], tall: 14, stout: 6 },
  aphananthe: { ko: '푸조나무', pool: 'zelk', bark: [.45, .42, .37], tall: 18, stout: 7 },
  pagoda: { ko: '회화나무', pool: 'zelk', bark: [.35, .33, .3], tall: 19, stout: 6 },
  kalopanax: { ko: '음나무', pool: 'zelk', bark: [.33, .31, .28], tall: 15, stout: 5.5 },
  willow: { ko: '왕버들', pool: 'zelk', bark: [.34, .31, .27], tall: 13, stout: 7 },
  oak: { ko: '참나무', pool: 'zelk', bark: [.36, .33, .3], tall: 19, stout: 5 },
  ash: { ko: '물푸레나무', pool: 'zelk', bark: [.47, .46, .43], tall: 11, stout: 4 },
  walnut: { ko: '호두나무', pool: 'zelk', bark: [.46, .44, .41], tall: 18, stout: 3 },
  chestnut: { ko: '밤나무', pool: 'zelk', bark: [.34, .31, .28], tall: 16, stout: 5 },
  persimmon: { ko: '감나무', pool: 'zelk', bark: [.3, .28, .26], tall: 14, stout: 4 },
  pear: { ko: '산돌배나무', pool: 'zelk', bark: [.36, .34, .31], tall: 20, stout: 4, bloom: [106, 118] },
  quince: { ko: '모과나무', pool: 'zelk', bark: [.47, .42, .33], tall: 10, stout: 3 },
  catalpa: { ko: '개오동나무', pool: 'zelk', bark: [.41, .38, .34], tall: 10, stout: 2 },
  chinaberry: { ko: '멀구슬나무', pool: 'zelk', bark: [.36, .31, .27], tall: 18, stout: 4 },
  // the fringe tree stands white for two weeks in May
  fringe: { ko: '이팝나무', pool: 'zelk', bark: [.45, .42, .37], tall: 12, stout: 4, bloom: [125, 143] },
  pine: { ko: '소나무', pool: 'pine', bark: [.4, .32, .265], tall: 14, stout: 4 },
  whitepine: { ko: '백송', pool: 'pine', bark: [.68, .67, .61], tall: 12, stout: 2 },
  fir: { ko: '전나무', pool: 'pine', bark: [.38, .35, .32], tall: 30, stout: 6 },
  torreya: { ko: '비자나무', pool: 'pine', bark: [.42, .35, .28], tall: 12, stout: 5 },
  machilus: { ko: '후박나무', pool: 'pine', bark: [.48, .45, .4], tall: 11, stout: 4 },
  juniper: { ko: '향나무', pool: null, bark: [.43, .32, .24], leaf: [.17, .25, .13], tall: 10, stout: 3.5 },
};

/** Green of the dense inner crown of an evergreen, behind the drawn needles */
export const INNER = [.2, .28, .15];

/** Width of the crown as a share of the height of the tree, by form. ESTIMATED from the trees whose crown was measured */
const WIDE = { round: 1.15, tall: .7, twin: .85, broken: .9, droop: 1.25, umbrella: 1.05, parasol: 1.35, fan: .8, flat: 3.4, lean: 1.1, spire: .4 };

/** The numbers a tree is drawn with: measured ones where there are any. x, z: half the crown east to west and north to south */
export function measures(tree) {
  const kind = SPECIES[tree.sp];
  const h = tree.h ?? kind.tall;
  const girth = tree.girth ?? kind.stout;
  const wide = h * WIDE[tree.form];
  const [ew, ns] = tree.crown || [wide, wide];
  return { h, r: girth / 2 / Math.PI, x: ew / 2, z: ns / 2 };
}

/** Whether a tree stands in blossom. day: of the year, 1 to 366; lat: spring comes about three days a degree earlier in the south */
export function inBloom(sp, day, lat) {
  const days = SPECIES[sp].bloom;
  if (!days) return false;
  const early = (37.5 - lat) * 3;
  return day >= days[0] - early && day <= days[1] - early;
}
