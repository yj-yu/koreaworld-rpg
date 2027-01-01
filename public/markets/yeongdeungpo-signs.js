// The signs of Yeongdeungpo market: one line for each shop bay (the bays themselves: yeongdeungpo-plan.js).
// The shops. Names marked P were read off their signs on the photographs of February 2023, one by one; the others are the names of the shop register in this
//   game (public/chunks/s_-13_10.json) that stand on the same side of the same street. The register gives a house, not a door, so the bay itself is an estimate.
//   Bays that no source names get no sign at all: some are open, some have the shutter down. What a shop sells follows its name; where the name says nothing it is an estimate.
//   [name on the board ("/": where the cube sign breaks the line), goods, 'P' or 'D' (register), what else]
const P = 'P', D = 'D', open = t => [null, t];
export const down = [null, null];
export const SHOPS = {
  mainR0: ['대현/수산', 'fish', P, 'pollack'], mainR1: ['충주/상회', 'fish', P], mainR2: [null, null, P, 'inn'], mainR3: ['늘푸른/주방', 'kitchen', P], mainR4: ['형제/상회', 'dried', D], mainR5: ['푸주간/유통', 'meat', D], mainR6: down,
  mainR7: ['바다수산/식품', 'fish', D], mainR8: ['영암/건채', 'dried', D], mainR9: ['형제김', 'dried', D], mainR10: ['시장/식당', 'meal', D], mainR11: ['봉닭', 'chicken', D], mainR12: open('greens'), mainR13: down, mainR14: ['열이네/마늘생강', 'dried', D],
  mainR15: ['동남축산/유통', 'meat', D], mainR16: ['충남/수산', 'fish', D], mainR17: ['원산/정육점', 'meat', D], mainR18: ['한우촌', 'meat', D], mainR19: ['동남비니루/상사', 'kitchen', D], mainR20: ['경주/상회', 'greens', D], mainR21: ['달성/상회', 'dried', D],
  mainR22: down, mainR23: open('cloth'), mainR24: open('bedding'), mainR25: down, mainR26: open('dried'),
  mainL0: ['서산/칼국수', 'meal', P], mainL1: ['대성/수산', 'fish', P], mainL2: ['안양닭오리/유통', 'chicken', P, 'chicken'], mainL3: ['동조네/건어물', 'dried', D], mainL4: ['반석/수삼', 'dried', D], mainL5: ['민속/떡집', 'rice', D], mainL6: ['영진/식품', 'greens', D], mainL7: open('fish'),
  mainL8: ['미도/식품', 'greens', D], mainL9: ['삼대/떡집', 'rice', D], mainL10: ['중앙/식품', 'greens', D], mainL11: ['금산/인삼', 'dried', D], mainL12: ['목천/상회', 'dried', P],
  mainL13: ['천안/식당', 'meal', P], mainL14: ['호박집', 'sundae', P], mainL15: down, mainL16: ['영등포/상회', 'dried', D], mainL17: ['계절포차/동해', 'fish', D],
  xR0: ['아우내/장터', 'sundae', D], xR1: ['진양/센타', 'cloth', D], xR2: ['정식당', 'meal', D], xR3: down, xR4: open('dried'), xR5: ['진이네', 'greens', D], xR6: ['축복/유통', 'greens', D], xR7: ['거창/상회', 'dried', P], xR8: ['아주/상회', 'cloth', P],
  xL0: ['파로호올갱이/해장국', 'meal', D], xL1: down, xL2: ['예산/식당', 'meal', D], xL3: open('rice'), xL4: ['영등포/아바이순대', 'sundae', D], xL5: down, xL6: ['대림/주방', 'kitchen', P], xL7: ['옛날/칼국수', 'meal', P], xL8: ['오복이네/맛집', 'meal', P, 'obok'],
  xeR0: open('cloth'), xeR1: open('bedding'), xeR2: ['부안/회집', 'fish', D], xeR3: ['조흥/상회', 'cloth', D], xeR4: ['현민/종합상사', 'cloth', D], xeL0: open('cloth'), xeL1: open('cloth'), xeL2: down, xeL3: open('cloth'), xeL4: down,
  dR0: open('sundae'), dR1: ['만수/유통', 'jokbal', D], dR2: ['몽땅/상회', 'sundae', D], dR3: down, dR4: ['서울/떡집', 'rice', P], dR5: open('jokbal'), dR6: down, dR7: ['현대/상회', 'sundae', D], dR8: ['한마음/유통', 'sundae', D], dR9: ['칠성집', 'sundae', P],
  dL0: open('sundae'), dL1: down, dL2: open('sundae'), dL3: ['조가네/식당', 'jokbal', D], dL4: ['진성/상회', 'sundae', D], dL5: ['경기/상회', 'sundae', D], dL6: down, dL7: ['영진/상회', 'sundae', D], dL8: open('sundae'),
};
/** the eating house (register: this side of the alley, 18 m from its north end) */
export const HOUSE_NAME = '토종바로순대', HOUSE_CUBE = '토종바로/순대';

// The older west part under the cream tent: here every shop has a sign of its own kind. For each side of a lane the fronts in walking order: [goods, source, sign, look]
//   sign: name, bg, ink, face ('b' gothic, 'r' round, 's' serif), gap (between letters), sub [words, ink], foot [colour, words], ends (colour of both ends), round [bg, inks, lines] a round sign on an arm (two inks for one line: half each),
//   hang [bg, ink, words] an upright one, big [bg, ink, lines] a painted board that hangs across; h, up: height and lift of the board. No sign (null): none is known here, so there is no board either but what look says.
//   look: 'awning' [colour, second stripe], 'door' a house door, 'wall' plain house wall, 'passage' the way into the arcade, 'pole' a barber's pole, 'shut' a shutter
//   P: read on the photographs (Kyunghyang weekly, March 2020; city of Seoul, February 2023), layout and colours too. Where along the row it hangs is an estimate, except at gate 1 and at the corner of that alley.
//   D: a name of the register within 45 m of this lane; door, side of the lane, board and, where the name says nothing, the goods are estimates.
const W = 'yeongdeungpo-w', G1 = 'yeongdeungpo-g1', G2 = 'yeongdeungpo-g2', NAVY = 0x22347a, RED = 0xb3282c, GREEN = 0x1f6b43;
const awn = (...awning) => ({ awning }), none = null;
export const WEST = {
  [W]: {
    [-1]: [
      ['dried', D, { name: '호진상사', bg: 0xe9e6dc, ink: 0x23262b, face: 'b', h: .86 }],
      ['cloth', D, { name: '미림사', bg: 0x23563a, ink: 0xf3f0e4, face: 's', gap: .35 }, awn(0x7a2f2c)],
      ['dried', D, { name: '동남상회', bg: 0xf0ede2, ink: NAVY, face: 'b', foot: [NAVY, ''], h: 1.15 }],
      [none, D, { name: null, hang: [0xf0f0ec, RED, '대지여인숙'] }, { door: 1 }],
      [none, null, null, { wall: 1 }],
      ['diner', D, { name: '불난집', bg: 0x9c1f1c, ink: 0xffe08a, face: 'r', gap: .12, h: 1.2 }],
      ['diner', D, { name: '서울찻집', bg: 0x4a3524, ink: 0xf0e3c4, face: 's', gap: .3, h: .8, up: .12 }],
      ['greens', P, { name: '태환농산', bg: 0xf0c72c, ink: NAVY, face: 'b', ends: RED, round: [0xe9d9a0, [0x7a2a20], ['태환농산']], big: [0xe8b21e, [0x8a2a1c, NAVY], ['도소매', '태환농산']] }],
      ['greens', null, null, awn(0xd9d6cc)],
      ['meat', P, { name: null, big: [0x9fae8e, [RED], ['한국축산']] }, awn(0x8f2a26, 0xe9e4d8)],
      ['bedding', D, { name: '남서울상가', bg: 0x2a4f9a, ink: 0xf4f6fa, face: 'b', gap: .2, h: .9 }],
      ['diner', D, { name: '강구식당', bg: 0xf1efe6, ink: 0x1f5a3a, face: 's', gap: .15, foot: [GREEN, ''] }],
      ['toys', P, { name: '하나체육사', bg: 0xf1f2f2, ink: 0x233f8f, face: 'r', gap: .08, h: 1.1 }],
      ['diner', D, { name: '풍미정', bg: 0x2b2a2c, ink: 0xf2d27a, face: 's', gap: .4, h: .95 }],
      ['toys', P, { name: '중앙문구', bg: 0xddd2b4, ink: 0x2a3f86, face: 'b', gap: .75, h: 1.35 }],
      ['cloth', null, null, awn(0x2f4f86, 0xe6e6e0)],
      ['cloth', null, null, awn(0x3f6b57)],
    ],
    1: [
      ['diner', D, { name: '로타리식당', bg: 0xf2c12e, ink: 0x9c1f1c, face: 'b', h: 1.1 }],
      ['diner', D, { name: '바다분식', bg: 0x1f6fa8, ink: 0xffffff, face: 'r', gap: .1, h: .85 }],
      ['diner', D, { name: '홍어집', bg: 0xefece2, ink: 0x8a1f2a, face: 's', gap: .5, h: 1.25 }],
      ['cloth', null, null, awn(0x6b3440)],
      ['cloth', D, { name: '현주네', bg: 0xd9688a, ink: 0xffffff, face: 'r', gap: .3 }],
      ['bedding', null, null, awn(0x2d6a8a, 0xe9ece8)],
      ['diner', D, { name: '사랑방', bg: 0x5a3a26, ink: 0xf4e4b8, face: 's', gap: .45, h: .8, up: .1 }],
      ['bedding', null, null, awn(0x55606a)],
      ['fish', P, { name: null, round: [0x1b2360, [[0x3fa88c, 0xd8403a], 0xe0685e], ['달성수산', '냉동수산물일체']] }, awn(0x1f4f8f)],
      ['bedding', P, { name: '모기장방석전문점', bg: 0xd8a428, ink: 0x1f1a16, face: 'b', round: [0xe8551f, [0x7fe0dc, 0xffffff, 0x4a50c8], ['이불', '할인매장', '아름나라']], hang: [0xd3dc5a, 0xa8281f, '이불전문'] }],
      ['bedding', P, { name: null, round: [0xc8202a, [0xffffff, 0x8fe8a8], ['이불', '도소매']] }, awn(0xb23a34, 0xefe9dc)],
      ['cloth', D, { name: '대원모자', bg: 0xe8e8e4, ink: RED, face: 'r', h: .9 }],
      ['diner', D, { name: '영신식당', bg: 0x1f6b43, ink: 0xfdf6d8, face: 'b', gap: .12, h: 1.15 }],
      ['office', D, { name: '노벨의료기', bg: 0xf2f4f4, ink: 0x1f66a8, face: 'b', foot: [0x1f66a8, ''] }],
      ['cloth', null, null, awn(0x3a4a7a)],
      ['cloth', P, { name: '남성토탈패션', bg: 0xf0c52a, ink: 0xc02a24, face: 'b', gap: .06, sub: ['화성상회', 0x22347a], h: 1.1 }],
      ['cloth', P, { name: '미진상회', bg: 0xefede8, ink: 0x22306a, face: 's', gap: .5, sub: ['고급여성복전문', 0xb3282c], round: [0xf1efea, [0x22306a, 0xb3282c], ['미진상회', '숙녀복전문']], h: 1.15 }],
      [none, P, null, { passage: 1, pole: 1 }],
    ],
  },
  [G1]: {
    [-1]: [
      ['diner', D, { name: '맛나식당', bg: 0xe9572b, ink: 0xffffff, face: 'r', gap: .1, h: .95 }],
      ['cloth', D, { name: '만석꾼', bg: 0xe9e6dc, ink: 0x5a2a1c, face: 's', gap: .4 }],
      ['dried', D, { name: '신광', bg: 0xe9e6dc, ink: NAVY, face: 'b', gap: .6, h: .85 }],
      ['meat', D, { name: '대화정육점', bg: 0xb3282c, ink: 0xffffff, face: 'b', h: 1.1 }],
      ['sundae', D, { name: '우가네순대국', bg: 0xf0c52a, ink: 0x8a1f1a, face: 's' }],
      ['greens', D, { name: '대영', bg: 0x2c6b3c, ink: 0xf4f2e4, face: 'b', gap: .6, h: .8 }],
      ['fish', P, { name: '입구수산', bg: 0x1f49a8, ink: 0xf4f6fa, face: 'b', gap: .1, lit: 1, hang: [0xf1f2f0, 0x1f49a8, '입구수산', '수산물 도소매 납품전문'] }],
    ],
    1: [
      ['office', D, { name: '천우약국', bg: 0xf4f6f4, ink: GREEN, face: 'b', gap: .15, ends: GREEN }],
      ['fruit', null, null, awn(0x2f7d57, 0xeeeae0)],
      ['greens', D, { name: '원진유통', bg: 0xf0eee6, ink: 0x1d4f8f, face: 'b', foot: [0xd8402c, ''], h: .9 }],
      ['diner', D, { name: '보성식당', bg: 0x26407a, ink: 0xffffff, face: 's', gap: .2 }],
      [none, null, null, { wall: 1 }],
      ['dried', D, { name: '충남', bg: 0xf2c12e, ink: 0x2a2320, face: 'b', gap: .8, h: 1.1 }],
      ['fruit', null, null, awn(0xb84a2c)],
    ],
  },
  [G2]: {
    [-1]: [
      ['cloth', D, { name: '무궁화', bg: 0xf0e8ea, ink: 0xa82a5a, face: 's', gap: .4 }],
      [none, null, null, { wall: 1 }],
      ['dried', D, { name: '금강물산', bg: 0x23563a, ink: 0xf6f2e0, face: 'b', gap: .1, h: .9 }],
      ['cloth', null, null, awn(0x5a4a78)],
      ['office', D, { name: '영등포복사', bg: 0xf0f0ec, ink: 0x2a2a30, face: 'b', foot: [0x2a62b8, ''], h: .85 }],
      [none, null, null, { shut: 1 }],
    ],
    1: [
      ['office', D, { name: '오희헤어', bg: 0x2b2a2c, ink: 0xf3c9d6, face: 'r', gap: .2 }, { pole: 1 }],
      ['dried', null, null, awn(0x86633a, 0xe8e0cc)],
      ['diner', D, { name: '영등포점다원', bg: 0x6a7f4a, ink: 0xfaf6e4, face: 's', gap: .08, h: 1.05 }],
      ['bedding', null, null, awn(0x8a3a4c)],
      [none, null, null, { shut: 1 }],
      ['greens', null, null, awn(0x2d6a55)],
    ],
  },
};
/** other writing: read by scripts/markets/yeongdeungpo-letters.py, too. b: heavy gothic, r: round, s: the brush like serif of the shop signs */
export const TEXT = { name: '영등포', year: '1956', kind: ['전통', '시장'], latin: 'Yeongdeungpo Traditional Market', south: '남문', east: '동문', alley: '순대골목', poleL: '청춘만남', poleR: '북적북적', pole2: '야시장', pole3: '입구', way: '순대골목 가는 길', banner: ['모바일 온누리상품권', '영등포 전통시장 10% 할인'], pollack: ['동태포', '대구포', '전문'], inn: ['아랑/여인숙', '반석/교회'], chicken: ['닭', '안양닭 오리 유통'], obok: ['탕', '전문', '오복맛집', '아침 식사됩니다'], arcade: ['영신상가', '남서울상가'], pane: ['순대국', '머리고기', '술국', '왕순대', '포장'], price: ['5,000', '10,000', '3,000', '7,000', '2,000', '1근', '1팩', '3개'], smoke: '금연',
  // the way into the arcade beside gate 1: directory board and the signs over the stairs (February 2023; two lines that cannot be read are left out), the two boards at its left, the blue banner over the lane (March 2020, without the name of the payment service)
  floors: [['1층', '주단, 포목, 침구, 커텐, 의류, 아동복, 내의, 양말, 화장품'], ['2층', '여성의류, 남성의류, 이용원, 콜라텍, 이용학원'], ['3층', '고시원, 직업소개소, 쉼터, 철학관'], ['4층', '백악관카바레, 관리사무실'], ['지하', '인삼도매상가, 꽃도매상가, 식당']], down: ['선일커텐', '인삼꽃도매', '한복이불', '남서울게임랜드', '봉화식당', '영신고시원'], ginseng: ['고려', '인삼도매', '영신상가1층'], baduk: '영신기원', across: ['소득공제 40%, 결제수수료 0%', '모두에게 좋다!'],
  // on the glass of the eating houses there (추정)
  diner: ['백반', '찌개', '식사', '국밥'] };
