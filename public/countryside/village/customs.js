// What a village has at its entrance and at its shared place: pure rules by region, size and a fixed draw per village.
// Sources
//   Trees: protected trees of the country by species, zelkova 7,253 (54.6 %), hackberry 1,297 (9.8 %), pine 1,209 (9.1 %), ginkgo 769 (5.8 %) and in Gangwon
//     zelkova 29 %, pine 24 %, elm 11 %, ginkgo 5 % (Korean Institute of Traditional Landscape Architecture, autumn meeting 2012 and journal 28-1, 2010).
//   Mojeong, the open farmers' pavilion of Honam: found in 162 of 198 myeon of Jeonnam surveyed in 1994, hardly any elsewhere. 2 by 1 bays 56.8 %, 2 by 2 17.9 %,
//     3 by 2 7.4 %, 11 with six and 2 with eight sides; hipped roof about 60 %, hip and gable 24 % (Jeon Bong-hee, koreascience.kr JAKO199471663776038).
//   Jangseung: some 540 known in 1999 in the whole country, in pairs, often with a sotdae (Encyclopedia of Korean Culture E0048619).
//   Cairns: on Jeju 49 old bangsatap were left in 2022 (Wikipedia, Bangsatap); on the mainland many villages of Okcheon have one (hangyo.com 66473).
// ESTIMATED: how the shares differ between the other provinces, the counties with many cairns beside Okcheon, everything in SHARES but the numbers above,
//   and that larger villages have more things of a village hall. Which village has what is a draw, not a survey. An elm is drawn as a zelkova, its relative.
import { hash } from '../../nature/kit.js';

const REGION = {
  경기: 'gyeonggi', 인천: 'gyeonggi', 서울: 'gyeonggi', 강원: 'gangwon', 충북: 'chungcheong', 충남: 'chungcheong', 대전: 'chungcheong', 세종: 'chungcheong',
  전북: 'honam', 전남: 'honam', 광주: 'honam', 경북: 'yeongnam', 경남: 'yeongnam', 대구: 'yeongnam', 부산: 'yeongnam', 울산: 'yeongnam', 제주: 'jeju',
};
export const regionOf = sido => REGION[sido] || 'gyeonggi';

/** Shares of the species: zelkova, hackberry, ginkgo, pine */
const TREES = {
  gyeonggi: { zelkova: .66, hackberry: .02, ginkgo: .22, pine: .1 },
  gangwon: { zelkova: .58, hackberry: 0, ginkgo: .07, pine: .35 },
  chungcheong: { zelkova: .77, hackberry: .03, ginkgo: .09, pine: .11 },
  honam: { zelkova: .68, hackberry: .17, ginkgo: .07, pine: .08 },
  yeongnam: { zelkova: .6, hackberry: .15, ginkgo: .08, pine: .17 },
  jeju: { zelkova: 0, hackberry: .87, ginkgo: 0, pine: .13 },
};

/** Share of the villages with a pavilion, guardian posts, a lone bird pole, a cairn, and of the trees that wear a rope */
const SHARES = {
  gyeonggi: { pavilion: .3, guardians: .012, bird: .004, cairn: .002, rope: .03 },
  gangwon: { pavilion: .28, guardians: .008, bird: .016, cairn: .006, rope: .07 },
  chungcheong: { pavilion: .32, guardians: .035, bird: .012, cairn: .02, rope: .07 },
  honam: { pavilion: .62, guardians: .024, bird: .016, cairn: .012, rope: .1 },
  yeongnam: { pavilion: .3, guardians: .009, bird: .004, cairn: .005, rope: .08 },
  jeju: { pavilion: .24, guardians: 0, bird: 0, cairn: .05, rope: .02 },
};
/** Counties on the upper Geum river, where most of the cairns of the mainland stand */
const CAIRN_COUNTIES = new Map([['옥천군', .22], ['금산군', .16], ['진안군', .14], ['무주군', .12], ['영동군', .08]]);

/** One of the keys of { key: share }, drawn with q from 0 to 1 */
export function choose(shares, q) {
  let sum = 0;
  for (const k in shares) sum += shares[k];
  let left = q * sum;
  let last = null;
  for (const k in shares) {
    if (!shares[k]) continue;
    last = k;
    if (left < shares[k]) return k;
    left -= shares[k];
  }
  return last;
}

function pavilionOf(region, draw) {
  if (region === 'honam') {
    const plan = choose({ '2x1': .568, '2x2': .179, '3x2': .074, hex: .068 }, draw(21));
    if (plan === 'hex') return { style: 'round', sides: 6 };
    const [bays, deep] = plan.split('x').map(Number);
    return { style: 'mojeong', bays, deep, roof: choose({ hip: .6, hipgable: .24, gable: .16 }, draw(22)), rail: bays < 3 && draw(23) < .15 };
  }
  // elsewhere: the raised pavilion of a family or a school in the south east, and everywhere the timber kits of the last decades
  if (region === 'yeongnam' && draw(21) < .35) return { style: 'jeongja', bays: 2, deep: draw(22) < .5 ? 2 : 1, roof: 'hipgable', rail: true };
  return { style: 'round', sides: draw(21) < .45 ? 4 : 6 };
}

/** Offices that serve several dong together have names no stone would carry */
const PLAIN = /^[가-힣]{2,6}$/;

/** The things of a village hall, the most common first. A village has as many as its size allows */
const HALL = { speaker: .62, board: .58, bins: .55, flags: .45, exercise: .34, bicycle: .4 };

export function customsOf(village, town) {
  const sx = Math.round(village.x);
  const sz = Math.round(village.z);
  const draw = n => hash(sx, sz, n);
  const region = regionOf(town.sido);
  const share = SHARES[region];
  const size = village.houses < 14 ? 0 : village.houses < 32 ? 1 : 2;

  const rare = draw(1);
  const cairnShare = CAIRN_COUNTIES.get(town.county) || share.cairn;
  let gate = null;
  if (rare < share.guardians) gate = { kind: 'guardians', stone: ['honam', 'yeongnam'].includes(region) && draw(2) < .4, birds: draw(3) < .6 ? 1 + Math.floor(draw(4) * 3) : 0 };
  else if (rare < share.guardians + share.bird) gate = { kind: 'birds', birds: 1 + Math.floor(draw(4) * 3) };
  else if (rare < share.guardians + share.bird + cairnShare) gate = { kind: region === 'jeju' ? 'bangsatap' : 'cairn', figure: draw(5) < .5 };
  else if (PLAIN.test(town.town) && draw(6) < .3 + .14 * size) gate = { kind: 'stone', shape: choose(region === 'jeju' ? { upright: .6, wide: .4 } : { upright: .45, wide: .35, pillar: .2 }, draw(7)), basalt: region === 'jeju' };

  let tree = null;
  if (draw(8) < .56 + .1 * size) {
    const species = choose(TREES[region], draw(9));
    tree = { species, age: draw(10), rope: species !== 'ginkgo' && draw(11) < share.rope, seat: choose({ platform: .5, ring: region === 'jeju' ? .6 : .3, none: .2 }, draw(12)) };
  }
  const pavilion = draw(13) < share.pavilion + (size - 1) * .06 ? pavilionOf(region, draw) : null;

  // tree and pavilion together leave less room in front of the hall, and a pavilion of a family stands by itself
  const most = 1 + size - (tree && pavilion ? 1 : 0) - (pavilion?.style === 'jeongja' ? 1 : 0);
  const hall = Object.keys(HALL).filter((k, i) => draw(14 + i) < HALL[k]).slice(0, Math.max(0, most));
  if (!tree && !pavilion && hall[0] === 'bicycle') hall.pop(); // nobody leaves one where nothing else is
  return { region, size, gate, tree, pavilion, hall, byHall: draw(24) < .4, mirror: draw(25) < .5 };
}
