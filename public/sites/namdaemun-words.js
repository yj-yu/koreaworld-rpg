// What the signs of Namdaemun's covered street say, by the goods below. Common words of the trade only, never a shop's name (the real boards carry
//   names). Faces, colours and lengths after Kakao road view of June 2026 and the city's pictures of November 2026 (looked at only); which board hangs
//   where is an estimate. Fonts: scripts/market-goods/fonts.py writes public/markets/fonts/ with the letters of this file only (SIL OFL 1.1).
/** faces on the game's letter sheet, 16 and up (src/sign-glyphs.js: letter of face n = character n + letter) */
export const FACES = ['heavy', 'dokdo', 'song', 'dohyeon', 'black', 'myeongjo', 'yeonsung', 'jua', 'kaisei'];
/** wooden boards over the shops: [words, face, size of the letters] */
export const BOARDS = {
  heap: [['보세의류', 'black'], ['옷 도매', 'heavy'], ['여성의류', 'dokdo']], rack: [['숙녀복', 'song'], ['여성복 도매', 'dohyeon'], ['코트 원피스', 'black'], ['婦人服', 'kaisei']],
  hats: [['모자', 'heavy'], ['모자 전문', 'yeonsung'], ['HAT & CAP', 'black']], socks: [['양말', 'jua'], ['양말 스타킹', 'black'], ['양말 도매', 'dokdo']],
  bags: [['가방', 'song'], ['가죽 가방', 'myeongjo'], ['カバン', 'kaisei'], ['BAG', 'heavy'], ['여행가방', 'black']], kids: [['아동복', 'jua'], ['아동복 도매', 'dohyeon'], ['유아복 내의', 'black']],
  ginseng: [['고려인삼', 'yeonsung'], ['高麗人蔘', 'kaisei'], ['인삼 홍삼', 'song']], gim: [['김 건어물', 'dokdo'], ['韓国のり', 'kaisei'], ['토산품', 'yeonsung']],
  kitchen: [['그릇', 'song'], ['주방용품', 'black'], ['그릇 도매', 'dokdo']], glasses: [['안경', 'black'], ['안경 콘택트', 'dohyeon'], ['OPTICAL', 'heavy'], ['안경 선글라스', 'black']],
  dolls: [['기념품', 'yeonsung'], ['민속공예', 'song'], ['GIFT SHOP', 'myeongjo'], ['土産品', 'kaisei']], camera: [['카메라', 'heavy'], ['카메라 수리', 'black']],
  scarf: [['스카프', 'song'], ['스카프 손수건', 'myeongjo'], ['머플러', 'yeonsung']], shoes: [['구두', 'dokdo'], ['수제화', 'song'], ['SHOES', 'heavy'], ['くつ 靴', 'kaisei'], ['신발 도매', 'black']],
  snack: [['떡볶이', 'dokdo'], ['튀김 순대', 'jua'], ['호떡', 'song']], toys: [['완구', 'jua'], ['장난감', 'dohyeon'], ['인형 완구', 'heavy']],
};
/** printed signs under the canopy: [big line, small line, ground, letters, small letters, face] */
export const PRINTS = {
  heap: [['균일가 5,000원', '골라 골라', '#f6d92c', '#c5211f', '#1c2b6b', 'black'], ['여성의류 할인', '한 장도 도매가', '#f4f3ee', '#c5211f', '#30343a', 'dohyeon']],
  rack: [['숙녀복 도소매', '신상품 입고', '#f4f3ee', '#7a2458', '#54565c', 'myeongjo'], ['코트 신상품', '사이즈 다양', '#23262c', '#f3efe4', '#d8b25a', 'song']],
  hats: [['국산 모자 전문점', 'MADE IN KOREA', '#c9dc2e', '#1b1c1e', '#c5211f', 'black'], ['모자 도매', '등산 모자 비니', '#1f4f9e', '#ffffff', '#ffe04a', 'dohyeon']],
  socks: [['양말 10켤레 10,000원', '국산 양말', '#f6d92c', '#c5211f', '#1c1c1e', 'black']],
  bags: [['가방 (カバン)', '여행가방 백팩', '#dfe8f4', '#1e2f6e', '#1e2f6e', 'dohyeon'], ['가죽 가방 전문', '수리 됩니다', '#f4f3ee', '#5a2f1a', '#444444', 'song'], ['배낭 여행가방', '도매 소매', '#1f4f9e', '#ffffff', '#ffe04a', 'black']],
  kids: [['아동복 도소매', '3세부터 13세까지', '#f7c9d6', '#8b1f55', '#4a4a4a', 'jua'], ['아동 한복', '돌복 대여', '#f4f3ee', '#b7203a', '#1f5a8a', 'yeonsung']],
  ginseng: [['南大門 人蔘', 'Korean Ginseng & Souvenirs', '#a51f33', '#fbf3df', '#f2cf63', 'kaisei'], ['홍삼 인삼', '선물 포장', '#7c1420', '#f2d587', '#fbf3df', 'song']],
  gim: [['韓国のり 김', '택배 됩니다', '#e8413b', '#ffffff', '#ffe97a', 'kaisei'], ['김 멸치 건어물', '맛보고 사세요', '#17573a', '#ffffff', '#ffe04a', 'black']],
  kitchen: [['그릇 도매', '업소용 주방용품', '#f4f3ee', '#b5231f', '#1f3a72', 'black'], ['스텐 냄비', '공장 직영', '#1f4f9e', '#ffffff', '#ffe04a', 'dohyeon']],
  glasses: [['안경 선글라스', 'OPTICAL', '#2aa3c9', '#ffffff', '#fff7a8', 'black'], ['콘택트렌즈 전문', '20분 완성', '#f6d92c', '#1d3c8c', '#c5211f', 'dohyeon']],
  dolls: [['기념품 선물', 'GIFT & SOUVENIR', '#f4f3ee', '#a8272c', '#35527e', 'yeonsung'], ['민속공예품', '열쇠고리 자석', '#8c1f2b', '#fbf3df', '#f2cf63', 'song']],
  camera: [['카메라 렌즈', '매입 수리', '#1b1c1f', '#f4f3ee', '#f0b53a', 'black']], scarf: [['스카프 손수건', '2장 5,000원', '#f6d92c', '#c5211f', '#1c1c1e', 'black'], ['스카프 머플러', '도매 전문', '#f4f3ee', '#7a2458', '#444444', 'song']],
  shoes: [['신발 도매', '남녀 구두 운동화', '#f4f3ee', '#22252b', '#6b3fa0', 'dohyeon'], ['수제화 전문', '발 편한 신발', '#3b2a22', '#f3e6cd', '#e0b15a', 'song']],
  snack: [['떡볶이 튀김 순대', '어묵 국물', '#d8321f', '#ffffff', '#ffe04a', 'dokdo'], ['꿀호떡', '1개 2,000원', '#f6d92c', '#a8321c', '#1c1c1e', 'jua']], toys: [['인형 완구 도매', '문구 팬시', '#ef7fb0', '#ffffff', '#fff3a0', 'jua'], ['말랑이 인형', '신상품 계속 입고', '#f6d92c', '#c5211f', '#1c1c1e', 'jua']],
};
/** orange plates on the posts and the coloured guides to the halls */
export const PLATES = ['안경', '가방', '수입상가', '아동복', '人蔘', '구두', 'カバン', '모자', '그릇', '액세서리'];
export const GUIDES = [['C', '#c5262c'], ['1층 의류', '#1d8a56'], ['2층 잡화', '#e07c1f'], ['3층 그릇', '#6b3f8f'], ['지하 수입', '#1f56a3']];
export const NAMES = ['남대문시장', 'Namdaemun Market'];
/** upright signs on the fronts outside the roof, by part of the market: words and [ground, letters] */
export const BLADES = { north: ['인삼', '기념품', '카메라', '수입'], mid: ['모자', '가방', '양말', '구두'], south: ['그릇', '안경', '완구', '인삼'], cross: ['카메라', '그릇', '수입', '가방'] };
export const BLADE_INK = [['#b0252c', '#ffffff'], ['#f3f1ea', '#1c3f8f'], ['#f0c92f', '#a51f22'], ['#1d6a4a', '#ffffff'], ['#24509a', '#ffffff']];
