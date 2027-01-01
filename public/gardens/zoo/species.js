// The animals of the public zoos: which breed of the game each name in data/gardens/zoos.csv is, how many are shown, and what their enclosure needs.
// Species are those the zoos name, see data/gardens/README.md. ESTIMATED: how many are out at a time (far fewer than live there) and the least temperature for
// kinds that the source does not list.
// Cold: the children's zoo of Seoul keeps elephants in below 5 degrees, zebras and hyenas below 0 (sisul.or.kr, rules for winter visitors). African and South Asian
// animals follow these two; animals of the north stay out.

/** ko: name on the board, herd: [[breed, how many]], wall: 'mesh' (high: metres) for climbers and hunters, 'ditch' for the heavy ones, 'rails' for grazers,
 *  cold: least degrees outdoors, pool: a basin to bathe in, logs: something to climb */
export const ANIMALS = {
  tiger: { ko: '호랑이', herd: [['tiger', 2]], wall: 'mesh', high: 4.2, pool: true, logs: true },
  lion: { ko: '사자', herd: [['lion', 1], ['lioness', 1]], wall: 'mesh', high: 4.2, cold: 0, logs: true },
  leopard: { ko: '표범', herd: [['leopard', 1]], wall: 'mesh', high: 4.2, cold: 0, logs: true },
  wolf: { ko: '늑대', herd: [['wolf', 4]], wall: 'mesh', high: 3, logs: true },
  redFox: { ko: '붉은여우', herd: [['redFox', 2]], wall: 'mesh', high: 3, logs: true },
  brownBear: { ko: '불곰', herd: [['brownBear', 2]], wall: 'mesh', high: 3.6, pool: true, logs: true },
  ezoBear: { ko: '에조불곰', herd: [['brownBear', 2]], wall: 'mesh', high: 3.6, pool: true, logs: true },
  blackBear: { ko: '반달가슴곰', herd: [['blackBear', 2]], wall: 'mesh', high: 3.6, pool: true, logs: true },
  elephant: { ko: '코끼리', herd: [['elephant', 2]], wall: 'ditch', cold: 5, pool: true },
  giraffe: { ko: '기린', herd: [['giraffe', 2]], wall: 'ditch', cold: 5 },
  zebra: { ko: '얼룩말', herd: [['zebra', 3]], wall: 'rails', cold: 0 },
  camel: { ko: '낙타', herd: [['camel', 2]], wall: 'rails' },
  bison: { ko: '아메리카들소', herd: [['bison', 3]], wall: 'rails' },
  llama: { ko: '라마', herd: [['llama', 3]], wall: 'rails' },
  pony: { ko: '조랑말', herd: [['pony', 2]], wall: 'rails' },
  sikaDeer: { ko: '꽃사슴', herd: [['sikaDeer', 5]], wall: 'rails' },
  redDeer: { ko: '붉은사슴', herd: [['redDeer', 3]], wall: 'rails' },
  goral: { ko: '산양', herd: [['goral', 2]], wall: 'rails', logs: true },
  barbary: { ko: '바바리양', herd: [['barbary', 4]], wall: 'rails', logs: true },
  ostrich: { ko: '타조', herd: [['ostrich', 3]], wall: 'rails', cold: 0 },
};
