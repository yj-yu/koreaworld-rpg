// The famous markets of Seoul: [id, lat, lon, metres from there at which it wakes, module], as the rows of ../visit/places.js, which loads them.
// One module per market in this folder, each with its own files. Middles are read off the map (OpenStreetMap contributors, ODbL).
export const MARKETS = [
  ['market-gwangjang', 37.57020, 126.99982, 340, () => import('./gwangjang.js')], // Gwangjang
  ['market-namdaemun', 37.55938, 126.97636, 400, () => import('./namdaemun.js')], // Namdaemun
  ['market-mangwon', 37.55704, 126.90581, 350, () => import('./mangwon.js')], // Mangwon and World Cup markets
  ['market-noryangjin', 37.51481, 126.93782, 300, () => import('./noryangjin.js')], // Noryangjin fish market
  ['market-gyeongdong', 37.58056, 127.03994, 440, () => import('./gyeongdong.js')], // Gyeongdong, herb market, Cheongnyangni
  ['market-jungang', 37.56704, 127.01971, 310, () => import('./jungang.js')], // Seoul Jungang market in Sindang
  ['market-tongin', 37.58072, 126.96978, 240, () => import('./tongin.js')], // Tongin
  ['market-dongmyo', 37.57263, 127.02180, 520, () => import('./dongmyo.js')], // Dongmyo flea market and Seoul Folk Flea Market
  ['market-majang', 37.56956, 127.03999, 380, () => import('./majang.js')], // Majang meat market
  ['market-jungbu', 37.56668, 127.00038, 390, () => import('./jungbu.js')], // Jungbu dried fish and Bangsan markets
  ['market-dongdaemun', 37.57083, 127.01087, 540, () => import('./dongdaemun.js')], // Dongdaemun fabric market, toy street, shoe market
  ['market-garak', 37.49169, 127.11060, 770, () => import('./garak.js')], // Garak wholesale market
  ['market-yeongcheon', 37.57042, 126.96157, 270, () => import('./yeongcheon.js')], // Yeongcheon
  ['market-yeongdeungpo', 37.52017, 126.90728, 280, () => import('./yeongdeungpo.js')], // Yeongdeungpo
];
