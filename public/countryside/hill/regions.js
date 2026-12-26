// What is made on the hills of which county: the share of suitable places, 0 to 1. A county that is not listed has the usual share.
// Sources: sap in Gurye, Gwangyang and Suncheon (Journal of Korean Society of Forest Science 87(3), 1998), Hamyang (Choi et al. 2010),
//   Hadong (koreascience CFKO202035438129340), Geoje and Ulleungdo (named in Moon and Kwon, J. Ecol. Field Biol. 29(3), 2006).
// ESTIMATED: every share; the second list of sap counties, and the counties known for shiitake, chestnuts, native bees and terraced fields, from general knowledge.
const list = (names, share) => names.split(' ').map(n => [n, share]);
const table = (usual, ...lists) => {
  const m = new Map(lists.flat());
  return name => m.get(name) ?? usual;
};

export const sapShare = table(0, list('구례군 광양시 순천시 함양군 하동군 거제시 울릉군', .22), list('산청군 남원시 장수군 무주군 진안군 거창군 장성군', .12));
export const logShare = table(.05, list('장흥군 부여군 청양군 공주시', .3), list('제주시 서귀포시 보성군 화순군 영암군 상주시 김천시 양양군 홍천군 산청군 함양군', .16));
export const hiveShare = table(.06, list('구례군 하동군 함양군 산청군 남원시 인제군 양양군 홍천군 정선군 평창군 영월군 봉화군', .35));
export const chestnutShare = table(.02, list('공주시 부여군', .45), list('청양군 광양시 하동군 산청군 진주시 충주시 합천군 순천시', .2));
export const terraceShare = table(0, list('남해군', .6), list('함양군 구례군 하동군 완도군 산청군', .25));

export const onJeju = name => name === '제주시' || name === '서귀포시';

const GARLIC = new Set(['남해군', '완도군']);
export const growsGarlic = name => GARLIC.has(name);
