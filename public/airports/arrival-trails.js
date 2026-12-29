// Curated stops in travel order. Coordinates mark landmark centres on the map,
// not spawn points. Keep this small so arrival needs no model or dictionary fetch.
// tests/airport-arrival-trails.mjs checks the names and positions against game data.
const trails = {
  CJU: [
    ["jeju-gwandeokjeong", "제주 관덕정", "Gwandeokjeong Pavilion, Jeju", -40283, 449698],
    ["jeju-dongmun-market", "제주 동문재래시장", "Jeju Dongmun Traditional Market", -39686, 449789],
    ["jeju-sarabong-lighthouse", "제주 사라봉 산지등대", "Jeju Sarabong Sanji Lighthouse", -38136, 448813],
  ],
  PUS: [
    ["gimhae-daeseongdong-tumuli", "김해 대성동 고분군 공원", "Gimhae Daeseong-dong Tumuli Park", 167156, 258409],
    ["gimhae-national-museum", "국립김해박물관", "Gimhae National Museum", 167252, 257806],
    ["tomb-gimhae-suro-queen", "김해 수로왕비릉", "Gimhae Tomb of Queen Heo Hwang-ok", 167626, 257687],
  ],
  CJJ: [
    ["jeungpyeong-namhari-pagoda", "증평 남하리사지 삼층석탑", "Three-story Stone Pagoda at Temple Site in Namha-ri, Jeungpyeong", 54424, 90270],
    ["astro-jeungpyeong-jwagusan", "증평 좌구산천문대", "Jeungpyeong Jwagusan Observatory", 59564, 95722],
    ["goesan-boansa-pagoda", "괴산 보안사 삼층석탑", "Three-story Stone Pagoda of Boansa Temple, Goesan", 59768, 89781],
  ],
  TAE: [
    ["npark-palgongsan-donghwasa", "팔공산 국립공원 동화사 탐방안내소", "Palgongsan National Park Donghwasa Entrance", 151880, 175483],
    ["daegu-biroam-pagoda", "대구 동화사 비로암 삼층석탑", "Three-story Stone Pagoda at Biroam Hermitage of Donghwasa Temple, Daegu", 152189, 174700],
    ["fort-chilgok-gasan", "칠곡 가산산성", "Chilgok Gasansanseong Mountain Fortress", 142198, 171604],
  ],
  KWJ: [
    ["garden-gwangju-hwanbyeokdang", "광주 환벽당 원림", "Gwangju Hwanbyeokdang Garden Pavilion", 2224, 264139],
    ["garden-damyang-sigyeongjeong", "담양 식영정 원림", "Damyang Sigyeongjeong Garden Pavilion", 2135, 263828],
    ["damyang-soswaewon", "담양 소쇄원 대나무 정원", "Damyang Soswaewon Classical Bamboo Garden", 3016, 264379],
  ],
  RSU: [
    ["eco-suncheonman-nature", "순천만 자연생태관", "Suncheon Bay Eco Museum", 46913, 297453],
    ["rural-suncheon-garden-east", "순천만 국가정원 동문광장", "Suncheonman National Garden East Gate Plaza", 46907, 292541],
    ["suncheon-dream-bridge", "순천만국가정원 꿈의다리", "Suncheon Bay National Garden Bridge of Dreams", 46345, 292777],
  ],
  KPO: [
    ["fort-pohang-janggi-eupseong", "포항 장기읍성", "Pohang Janggi Eupseong Fortress", 221548, 185308],
    ["fport-pohang-guryongpo", "포항 구룡포항", "Pohang Guryongpo Port", 227449, 174976],
    ["pohang-homigot-lighthouse", "포항 호미곶 등대", "Homigot Lighthouse, Pohang", 228638, 165223],
  ],
  USN: [
    ["ulsan-bangudae-petroglyphs", "울산 반구천 반구대 암각화 전망공원", "Ulsan Bangucheon Bangudae Petroglyphs Observatory Park", 194018, 217718],
    ["ancient-ulsan-cheonjeonri", "울산 천전리 명문과 암각화", "Ulsan Cheonjeonri Inscriptions and Petroglyphs", 193784, 216581],
    ["fort-ulsan-eonyang-eupseong", "울산 언양읍성", "Ulsan Eonyang Eupseong Fortress", 189234, 221918],
  ],
  HIN: [
    ["sacheon-heungsari-maehyangbi", "사천 흥사리 매향비", "Maehyangbi Stele of Heungsa-ri, Sacheon", 91497, 275147],
    ["fort-sacheon-seonjinri", "사천 선진리성", "Sacheon Seonjinri Fortress", 93852, 279845],
    ["cablecar-sacheon-sea", "사천 바다케이블카", "Sacheon Sea Cablecar", 94873, 292093],
  ],
  YNY: [
    ["beach-yangyang-naksan", "양양 낙산 해수욕장 광장", "Yangyang Naksan Beach Plaza", 146227, -60889],
    ["yangyang-naksansa-uisangdae", "양양 낙산사 의상대", "Yangyang Naksansa Uisangdae Pavilion", 145833, -62015],
    ["ruin-yangyang-jinjeonsaji", "양양 진전사지 삼층석탑", "Yangyang Jinjeonsa Site Three-Story Stone Pagoda", 138686, -61532],
  ],
  WJU: [
    ["hoengseong-euphari-pagoda", "횡성 읍하리 삼층석탑", "Three-story Stone Pagoda in Euphari, Hoengseong", 88883, 8235],
    ["npark-chiaksan-guryong", "치악산 국립공원 구룡 탐방지원센터", "Chiaksan National Park Guryong Visitor Center", 94228, 17839],
    ["lit-wonju-parkkyongni", "원주 박경리문학공원", "Wonju Park Kyong-ni Literature Park", 86609, 27095],
  ],
  KUV: [
    ["gunsan-old-customs-house", "구 군산세관 본관", "Former Gunsan Customs House", -23540, 174793],
    ["aqua-seocheon-mabik", "서천 국립해양생물자원관", "National Marine Biodiversity Institute, Seocheon", -27184, 171787],
    ["eco-seocheon-ecorium", "서천 국립생태원 에코리움", "National Institute of Ecology Ecorium, Seocheon", -22756, 169668],
  ],
  MWX: [
    ["muan-mokwooam-lantern", "무안 목우암 석등", "Mokwooam Stone Lantern, Muan", -46185, 293888],
    ["mokpo-cablecar-north", "목포해상케이블카 북항승강장", "Mokpo Marine Cable Car North Station", -53644, 307008],
    ["fport-mokpo-bukhang", "목포 북항", "Mokpo North Port", -54650, 306906],
  ],
};

export function arrivalTrail(code) {
  if (typeof code !== 'string' || !Object.prototype.hasOwnProperty.call(trails, code)) return [];
  return trails[code].map(([id, name, en, x, z]) => ({ id, name, en, x, z }));
}
