// What Korean street stalls sell and for how much (street-stalls.js, stall-pictures.js, sites/street-food.js).
//   Prices: street food in Seoul in 2026 (blog.namanecard.com/en/korean-street-food-guide-2026: rice cakes 3,000 to 5,000 won, fish cake
//   1,500 to 3,000, spiral potato 3,000 to 4,000, egg bread 2,000 to 3,000, sweet pancake 2,000 to 3,000, fish bread 1,000 to 2,000 for two or
//   three), cup rice 4,000 to 5,000 (mediahub.seoul.go.kr/archives/2004807). The others and all goods are estimates.
/** [name, picture for the button, [what is sold, won, bites, warm, shape in the hand]...] */
export const SELLS = {
  tteok: ['떡볶이 어묵', '🍢', [['떡볶이', 4000, 6, 1, 'cup'], ['어묵 꼬치', 1500, 3, 1, 'stick'], ['모둠 튀김', 4000, 5, 1, 'cup']]],
  chicken: ['닭꼬치', '🍢', [['닭꼬치 매운맛', 4000, 5, 1, 'stick'], ['닭꼬치 소금구이', 4000, 5, 1, 'stick']]],
  hotteok: ['호떡', '🥞', [['씨앗호떡', 2000, 4, 1, 'round'], ['꿀호떡', 2000, 4, 1, 'round']]],
  bung: ['붕어빵', '🐟', [['팥 붕어빵 3개', 2000, 6, 1, 'round'], ['슈크림 붕어빵 3개', 2000, 6, 1, 'round']]],
  egg: ['계란빵', '🥚', [['계란빵', 2500, 4, 1, 'round']]],
  potato: ['회오리감자', '🍟', [['회오리감자', 4000, 6, 1, 'stick'], ['치즈 회오리감자', 4000, 6, 1, 'stick']]],
  fruit: ['과일 탕후루', '🍓', [['딸기 탕후루', 4000, 5, 0, 'stick'], ['샤인머스캣 탕후루', 4000, 5, 0, 'stick']]],
  tako: ['타코야키', '🐙', [['타코야키 8알', 5000, 8, 1, 'cup']]],
  rice: ['컵밥', '🍚', [['삼겹살 컵밥', 5000, 8, 1, 'cup'], ['햄 김치 컵밥', 4500, 8, 1, 'cup'], ['제육 컵밥', 5000, 8, 1, 'cup']]],
  sundae: ['순대 떡볶이', '🍢', [['순대', 5000, 6, 1, 'cup'], ['떡볶이', 4000, 6, 1, 'cup'], ['어묵 꼬치', 1500, 3, 1, 'stick']]],
  gear: ['귀걸이 반지', '💍', [['귀걸이', 3000], ['은색 반지', 5000], ['팔찌', 5000]]],
  socks: ['양말', '🧦', [['양말 한 켤레', 1000], ['수면 양말', 3000]]],
  hats: ['모자 비니', '🧢', [['비니', 10000], ['볼캡', 12000]]],
  tent: ['포장마차', '🏮', []],
};
export const FOODS_SOLD = Object.keys(SELLS).filter(k => SELLS[k][2][0]?.length > 2);
/** words on the hand written card: what and how much */
export const PRICE = { tteok: ['떡볶이', '4,000원'], chicken: ['닭꼬치', '4,000원'], hotteok: ['씨앗호떡', '2,000원'], bung: ['붕어빵', '3개 2,000'], egg: ['계란빵', '2,500원'], potato: ['회오리', '4,000원'], fruit: ['탕후루', '4,000원'], tako: ['8알', '5,000원'], rice: ['컵밥', '5,000원'], sundae: ['순대', '5,000원'], gear: ['귀걸이', '3,000원'], socks: ['한 켤레', '1,000원'], hats: ['비니', '10,000원'], tent: ['안주', '우동'] };
/** the banner: big words, small words */
export const BANNER = { tteok: ['떡볶이  튀김', '어묵  순대'], chicken: ['숯불 닭꼬치', '매운맛  소금구이'], hotteok: ['씨앗호떡', '꿀이 가득'], bung: ['붕어빵', '팥  슈크림'], egg: ['계란빵', '따끈따끈'], potato: ['회오리감자', '즉석에서 튀겨요'], fruit: ['과일 탕후루', '딸기  샤인머스캣'], tako: ['타코야키', '겉은 바삭'], rice: ['컵밥', '삼겹살  제육  햄'], sundae: ['순대  떡볶이', '어묵  김밥'], gear: ['귀걸이  반지', '전 품목 할인'], socks: ['양말 천 원', '남녀 공용'], hats: ['모자  비니', '겨울 신상'], tent: ['우동  꼼장어', '닭발  오뎅탕  계란말이'] };
