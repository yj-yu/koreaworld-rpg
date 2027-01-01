// The famous markets: [id, lat, lon, metres from there at which it wakes, module], as the rows of ../visit/places.js, which loads them.
// One module per market in this folder, each with its own files. Middles are read off the map (OpenStreetMap contributors, ODbL).
export const MARKETS = [
  ['market-gwangjang', 37.57020, 126.99982, 340, () => import('./gwangjang.js')], // Gwangjang
  ['market-busan-paldo', 35.1694653, 129.1169461, 265, () => import('./busan-paldo.js')],
  ['market-namdaemun', 37.55938, 126.97636, 400, () => import('./namdaemun.js')], // Namdaemun
  ['market-mangwon', 37.55704, 126.90581, 350, () => import('./mangwon.js')], // Mangwon and World Cup markets
  ['market-busan-yongho', 35.1169191, 129.1122202, 265, () => import('./busan-yongho.js')],
  ['market-noryangjin', 37.51481, 126.93782, 300, () => import('./noryangjin.js')], // Noryangjin fish market
  ['market-goraesa', 35.16251622, 129.15951310, 115, () => import('./goraesa.js')],
  ['market-osulloc', 35.16088215, 129.16080960, 115, () => import('./osulloc.js')],
  ['market-haeridan', 35.16478752, 129.15791513, 145, () => import('./haeridan.js')],
  ['market-gyeongdong', 37.58056, 127.03994, 440, () => import('./gyeongdong.js')], // Gyeongdong, herb market, Cheongnyangni
  ['market-busan-chungmu', 35.0947289, 129.0232556, 265, () => import('./busan-chungmu.js')],
  ['market-jungang', 37.56704, 127.01971, 310, () => import('./jungang.js')], // Seoul Jungang market in Sindang
  ['market-tongin', 37.58072, 126.96978, 240, () => import('./tongin.js')], // Tongin
  ['market-jangnim', 35.08233146, 128.96599080, 125, () => import('./jangnim.js')],
  ['market-dongmyo', 37.57263, 127.02180, 520, () => import('./dongmyo.js')], // Dongmyo flea market and Seoul Folk Flea Market
  ['market-majang', 37.56956, 127.03999, 380, () => import('./majang.js')], // Majang meat market
  ['market-jaesong', 35.18618905, 129.12513311, 125, () => import('./jaesong.js')],
  ['market-jungbu', 37.56668, 127.00038, 390, () => import('./jungbu.js')], // Jungbu dried fish and Bangsan markets
  ['market-dongdaemun', 37.57083, 127.01087, 540, () => import('./dongdaemun.js')], // Dongdaemun fabric market, toy street, shoe market
  ['market-kkangtong', 35.10203583, 129.02710096, 125, () => import('./kkangtong.js')],
  ['market-garak', 37.49169, 127.11060, 770, () => import('./garak.js')], // Garak wholesale market
  ['market-yeongcheon', 37.57042, 126.96157, 270, () => import('./yeongcheon.js')], // Yeongcheon
  ['market-gwanaksinsa', 37.48636, 126.91684, 260, () => import('./gwanaksinsa.js')], // Gwanak Sinsa
  ['market-yongmun', 37.53715, 126.96010, 260, () => import('./yongmun.js')], // Yongmun
  ['market-inheon', 37.47475, 126.96566, 260, () => import('./inheon.js')], // Inheon
  ['market-yeongdeungpo', 37.52017, 126.90728, 280, () => import('./yeongdeungpo.js')], // Yeongdeungpo
  ['market-usijang', 37.46686, 126.89604, 260, () => import('./usijang.js')], // Doksan Usijang
  ['market-nammun', 37.47386, 126.90078, 250, () => import('./nammun.js')], // Starlight Nam-Mun, Doksan-dong,
  ['market-taereung', 37.59851, 127.07736, 320, () => import('./taereung.js')], // Taereung
  ['market-gukje', 35.10262366, 129.02808354, 125, () => import('./gukje.js')],
  ['market-dongwon', 37.59007, 127.09178, 300, () => import('./dongwon.js')], // Dongwon market at Myeonmok station
];
