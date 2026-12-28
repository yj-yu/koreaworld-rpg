// What a county is known for and brings to its market. Pure data.
// Sources: registered geographical indications of farm goods (National Agricultural Products Quality Management Service, table of 27 February 2026 on mafra.go.kr 595216 and
//   of 11 November 2021 on 251299); Wonju, Yeongcheon and Sancheong herbs, Hansan ramie, Gangjin and Yeoju pots and Damyang bamboo are not on it and marked here.
//   Fruit and vegetables at the road side: public/countryside/roadside/crops.js, which the fruit stalls use.
import { cropsOf } from '../countryside/roadside/crops.js';

/** kind of stall -> counties whose registered good it sells */
const REGISTERED = {
  pepper: '영양 괴산 청양 영월 영광',      // 영양고춧가루, 괴산고추, 괴산고춧가루, 청양고추, 청양고춧가루, 영월고추, 영광고춧가루
  garlic: '의성 남해 단양 창녕 무안 사천', // 의성마늘, 남해마늘, 단양마늘, 창녕양파, 무안양파, 사천풋마늘
  herbs: '정선 평창 금산',                // 정선황기, 진부당귀, 고려수삼
  grain: '철원 이천 여주 영광 홍천 정선',  // 철원쌀, 이천쌀, 여주쌀, 영광찰쌀보리쌀, 홍천찰옥수수, 정선찰옥수수
  sauce: '순창 예천',                     // 순창전통고추장, 예천참기름
  greens: '해남 진도 여수 청도 고양',      // 해남겨울배추, 진도대파, 여수돌산갓, 청도한재미나리, 일산열무
  cakes: '의령',                          // 의령망개떡
};
/** The same for goods without a registration, by common knowledge */
const KNOWN = {
  herbs: '영천 산청 함양 제천 진안',
  pots: '강진 여주 이천',
  baskets: '담양 강화 서천',
  dried: '포항 남해 완도 여수 고성 속초 영덕 울진 보령',
  jeotgal: '논산 홍성 부안 강화 목포 신안',
};

const lists = [REGISTERED, KNOWN].map(all => Object.fromEntries(Object.entries(all).map(([kind, words]) => [kind, new Set(words.split(' '))])));
export const shortCounty = county => { const c = county.split(' ')[0]; return c.length > 2 ? c.replace(/[시군]$/, '') : c; };

/** How much more often a county has a kind of stall than others */
export function fame(kind, { county }) {
  const c = shortCounty(county);
  if (lists[0][kind]?.has(c)) return 3;
  return lists[1][kind]?.has(c) ? 2 : 1;
}

/** The fruit a county grows, first those it is known for */
export const fruitOf = region => cropsOf({ sido: region.sido, county: region.county.split(' ')[0] });

/** Counties at the sea sell fish of the day, those inland salted and frozen fish */
const COAST = new Set(('강릉 동해 삼척 속초 고성 양양 울진 영덕 포항 경주 남해 하동 사천 통영 거제 창원 밀양 김해 여수 순천 광양 고흥 보성 장흥 강진 해남 완도 진도 영암 무안 함평 영광 신안 목포'
  + ' 고창 부안 군산 서천 보령 홍성 태안 서산 당진 아산 화성 평택 강화 김포 제주시 서귀포').split(' '));
export const atSea = ({ sido, county }) => sido === '제주' || COAST.has(shortCounty(county));
