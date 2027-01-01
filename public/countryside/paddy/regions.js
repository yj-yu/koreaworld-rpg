// Which paddies carry a second crop in winter, by county.
// Sources: the country grew 17,830 ha of barley in 2024 (Gangwon province, state.gwd.go.kr) after 43,719 ha in 2019 (RDA webzine 2020-05); Italian ryegrass
//   covered 68,000 ha in 2020, 82 % of all winter forage (JAKO202219659881388), nearly all of it on paddies of the south. Gimje alone cut 1,549 ha of green
//   barley and 1,230 ha of ryegrass in 2011 (Jeonbuk Ilbo 2011-07-10).
// ESTIMATED: the share of every county. They are set higher where barley is a known landscape (Jinbong in Gimje, Gunsan, Buan, Yeonggwang, Haenam).

const JEONBUK = new Set(['고창군', '군산시', '김제시', '남원시', '무주군', '부안군', '순창군', '완주군', '익산시', '임실군', '장수군', '전주시', '정읍시', '진안군']);
const JEONNAM = new Set(['강진군', '고흥군', '곡성군', '광산구', '광양시', '구례군', '나주시', '담양군', '목포시', '무안군', '보성군', '순천시', '신안군', '여수시', '영광군',
  '영암군', '완도군', '장성군', '장흥군', '진도군', '함평군', '해남군', '화순군']);
const BARLEY = {
  김제시: .2, 군산시: .2, 부안군: .15, 고창군: .12, 정읍시: .06, 익산시: .06,
  영광군: .26, 해남군: .2, 강진군: .1, 장흥군: .1, 보성군: .1, 진도군: .08, 함평군: .08, 영암군: .08, 신안군: .06, 나주시: .05, 무안군: .05, 순천시: .05,
  사천시: .07, 하동군: .04, 함안군: .04,
};
const HIGH = new Set(['무주군', '진안군', '장수군', '임실군']); // too cold for ryegrass on any scale

/** Share of the paddies of a county under { barley, grass } from late autumn to May. lat: degrees north */
export function secondCrops(county, lat) {
  const barley = BARLEY[county] || 0;
  if (HIGH.has(county)) return { barley, grass: .02 };
  if (JEONNAM.has(county)) return { barley, grass: .2 };
  if (JEONBUK.has(county)) return { barley, grass: .15 };
  return { barley, grass: lat < 35.7 ? .1 : lat < 36.9 ? .05 : lat < 37.2 ? .02 : 0 };
}
