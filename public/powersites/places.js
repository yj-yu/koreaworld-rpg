// The power stations outside Seoul: [id, x, z, reach, folder of their data], metres in the game's plane. All that is read before a player comes near one.
//   Written by scripts/bake-powersites.mjs from data/power/stations.json.
export const STATIONS = [
  ['boryeong', -42900, 129100, 900, 'powersites'],
  ['sinboryeong', -43300, 129950, 600, 'powersites'],
  ['taean', -65700, 73450, 1300, 'powersites'],
  ['hadong', 74450, 290150, 1000, 'powersites'],
  ['samcheonpo', 99800, 294800, 1000, 'powersites'],
  ['samcheokgreen', 208450, 42350, 900, 'powersites'],
  ['seocheon', -42500, 158650, 700, 'powersites'],
  ['dangjin', -41200, 56500, 1200, 'powersites'],
  ['yeongheung', -47700, 36000, 1500, 'powersites'],
  ['bukpyeong', 191800, 9650, 500, 'powersites'],
  ['donghae', 191450, 8850, 600, 'powersites'],
  ['yeongdong', 176650, -19120, 500, 'powersites'],
  ['busan', 178900, 275750, 600, 'powersites'],
  ['yulchon', 54300, 294500, 600, 'powersites'],
  ['bugok', -17250, 67550, 500, 'powersites'],
  ['gunsan', -21870, 175650, 350, 'powersites'],
  ['yeongwol', 133720, 44770, 350, 'powersites'],
  ['pocheon', 17100, -42250, 600, 'powersites'],
  ['dongducheon', 9980, -37150, 450, 'powersites'],
  ['sejong', 23800, 121780, 350, 'powersites'],
  ['oseong', 2050, 60060, 400, 'powersites'],
  ['pyeongtaek', -16350, 62350, 900, 'powersites'],
  ['hanbit', -49500, 239000, 1200, 'powersites'],
  ['hanul', 212100, 52600, 1500, 'powersites'],
  ['kori', 204800, 248400, 1500, 'powersites'],
  ['wolsong', 220600, 205000, 1500, 'powersites'],
  ['sihwa', -32250, 28040, 500, 'powersites'],
];
/** Whether (x, z) lies on the ground of one: public/props/industry.js leaves out the chimneys it would guess there */
export const onStation = (x, z) => STATIONS.some(([, a, b, r]) => Math.hypot(x - a, z - b) < r * 0.8);
