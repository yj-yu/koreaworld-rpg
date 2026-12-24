// Places whose raised roads and the ground under them were fitted and tested one by one: [x, z, to x, to z] in metres.
// build-deck-profiles keeps their deck heights, grade-road-terrain leaves the ground under their decks.
// 하나씩 맞추고 시험한 고가 자리: 상판 높이와 그 아래 땅을 그대로 둔다.
export const settled = [
  [4000, 2500, 6000, 5000], // Seongsu interchange and the Dongho fork
  [100, 6700, 300, 7020], // Dongjak south
  [-8000, 370, -7700, 670], // World Cup north
  [-7500, 490, -7030, 720], // its east ramp
  [-6290, 3560, -5810, 4040], // Yeouiharyu
  [-3250, 3150, -3000, 3450], // Mapo
  [-3260, 5230, -3110, 5460], // Yeouido south ramp
  [-2420, 5600, -1950, 5900], // Nodeul landing of Hangang-daegyo
];
// Nodeul island, the wider Mapo junction and the Banpo underpass, the ramps west of Dongjak, north of Wonhyo and Gwangjin
// and south of Cheonho: only the ground
export const settledGround = [...settled, [12100, 2600, 12600, 3100], [-2250, 4450, -1950, 4700], [11000, 1300, 12000, 2950], [-150, 6700, 400, 7300], [1760, 6180, 1930, 6470], [-2100, 5000, -1200, 5900], [-3700, 2650, -2950, 3550]];
export const isIn = (list, x, z) => list.some(([a, b, c, d]) => x > a && z > b && x < c && z < d);
